import { initDatabase } from './config/database.js';

export async function logActivity(userId, action, details = '') {
  try {
    const db = await initDatabase();
    await db.run(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [userId || null, action, details]
    );
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}