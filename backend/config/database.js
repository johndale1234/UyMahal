import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db;

export async function initDatabase() {
  if (db) return db;

  db = await open({
    filename: path.join(__dirname, '..', 'uymahal.db'),
    driver: sqlite3.Database,
  });

  await db.exec('PRAGMA foreign_keys = ON;');

  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await db.exec(schema);
  }

  const productColumns = await db.all('PRAGMA table_info(products)');
  if (!productColumns.some(column => column.name === 'status')) {
    await db.exec("ALTER TABLE products ADD COLUMN status TEXT NOT NULL DEFAULT 'Approved'");
  }
  if (!productColumns.some(column => column.name === 'description')) {
    await db.exec("ALTER TABLE products ADD COLUMN description TEXT DEFAULT ''");
  }

  const productSubmissionColumns = await db.all('PRAGMA table_info(product_submissions)');
  if (!productSubmissionColumns.some(column => column.name === 'price_submission_id')) {
    await db.exec('ALTER TABLE product_submissions ADD COLUMN price_submission_id INTEGER');
  }
  if (!productSubmissionColumns.some(column => column.name === 'description')) {
    await db.exec("ALTER TABLE product_submissions ADD COLUMN description TEXT DEFAULT ''");
  }

  const userColumns = await db.all('PRAGMA table_info(users)');
  const existingUserColumns = new Set(userColumns.map(column => column.name));
  if (!existingUserColumns.has('full_name')) {
    await db.exec('ALTER TABLE users ADD COLUMN full_name TEXT');
  }
  if (!existingUserColumns.has('account_status')) {
    await db.exec("ALTER TABLE users ADD COLUMN account_status TEXT DEFAULT 'active'");
  }
  if (!existingUserColumns.has('is_online')) {
    await db.exec('ALTER TABLE users ADD COLUMN is_online INTEGER DEFAULT 0');
  }
  if (!existingUserColumns.has('last_seen')) {
    await db.exec('ALTER TABLE users ADD COLUMN last_seen DATETIME');
  }

  const seedPath = path.join(__dirname, '..', 'seed.sql');
  if (fs.existsSync(seedPath)) {
    const seed = fs.readFileSync(seedPath, 'utf8');
    await db.exec(seed);
  }

  const adminUsername = process.env.ADMIN_USERNAME?.trim();
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const hasAdminConfig = Boolean(adminUsername || adminEmail || adminPassword);

  if (hasAdminConfig) {
    if (!adminUsername || !adminEmail || !adminPassword) {
      throw new Error('ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD must all be configured.');
    }

    const [usernameMatch, emailMatch] = await Promise.all([
      db.get('SELECT id FROM users WHERE username = ?', [adminUsername]),
      db.get('SELECT id FROM users WHERE email = ?', [adminEmail]),
    ]);

    if (usernameMatch && emailMatch && usernameMatch.id !== emailMatch.id) {
      throw new Error('ADMIN_USERNAME and ADMIN_EMAIL belong to different accounts.');
    }

    const passwordHash = await bcrypt.hash(adminPassword, 10);
    const existingAdmin = usernameMatch || emailMatch;
    if (existingAdmin) {
      await db.run(
        `UPDATE users
         SET username = ?, email = ?, password = ?, role = 'admin', account_status = 'active'
         WHERE id = ?`,
        [adminUsername, adminEmail, passwordHash, existingAdmin.id]
      );
    } else {
      await db.run(
        `INSERT INTO users (full_name, username, email, password, role)
         VALUES ('Administrator', ?, ?, ?, 'admin')`,
        [adminUsername, adminEmail, passwordHash]
      );
    }
  }

  console.log('Connected to SQLite database (uymahal.db)');
  return db;
}