import { spawn } from 'child_process';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import SQLiteStoreFactory from 'connect-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { initDatabase } from './config/database.js';
import userRoutes from './routes/userRoutes.js';
import productRoutes from './routes/productRoutes.js';
import priceRoutes from './routes/priceRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import storeRoutes from './routes/storeRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import { requireAuth, requireAdmin } from './middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const SQLiteStore = SQLiteStoreFactory(session);
const app = express();
const PORT = process.env.PORT || 5000;
const openChromeOnStart = process.argv.includes('--open-chrome');

function openChrome(url) {
  if (process.platform !== 'win32') {
    console.error(`Automatic Chrome launch is only configured for Windows. Open ${url} manually.`);
    return;
  }

  const chromePaths = [
    process.env.PROGRAMFILES,
    process.env['PROGRAMFILES(X86)'],
    process.env.LOCALAPPDATA,
  ]
    .filter(Boolean)
    .map(directory => path.join(directory, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  chromePaths.push(
    ...(process.env.PATH || '')
      .split(path.delimiter)
      .filter(Boolean)
      .map(directory => path.join(directory, 'chrome.exe'))
  );

  const chromePath = chromePaths.find(candidate => fs.existsSync(candidate));
  if (!chromePath) {
    console.error(`Chrome was not found. Open ${url} manually.`);
    return;
  }

  const chromeProcess = spawn(chromePath, [url], { detached: true, stdio: 'ignore' });
  chromeProcess.once('error', error => {
    console.error(`Failed to open Chrome: ${error.message}`);
  });
  chromeProcess.unref();
}

app.use(
  cors({
    origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.use(
  session({
    store: new SQLiteStore({
      db: 'sessions.db',
      dir: __dirname,
    }),
    secret: process.env.SESSION_SECRET || 'uymahal_session_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24, // 1 day
    },
  })
);

// Routes
app.use('/api/users', userRoutes);
app.use('/api/auth', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/prices', priceRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/activity', activityRoutes);

app.get(['/admin-console', '/admin-console/'], (req, res) => {
  if (!req.session?.user) {
    return res.redirect('/login?next=%2Fadmin-console');
  }
  if (req.session.user.role !== 'admin') {
    return res.status(403).send('Administrator access required.');
  }
  res.redirect('/admin/dashboard');
});

app.get('/api/reports', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const [products, approvedPrices, pendingPrices, pendingProducts, users, activities] =
      await Promise.all([
        db.get("SELECT COUNT(*) AS count FROM products WHERE status = 'Approved'"),
        db.get("SELECT COUNT(*) AS count FROM prices WHERE status = 'approved'"),
        db.get("SELECT COUNT(*) AS count FROM price_submissions WHERE status IN ('Pending', 'Pending Approval')"),
        db.get("SELECT COUNT(*) AS count FROM product_submissions WHERE LOWER(status) IN ('pending', 'pending approval')"),
        db.get('SELECT COUNT(*) AS count FROM users'),
        db.all(
          `SELECT al.id, al.action, al.details, al.created_at,
                  u.full_name, u.username
           FROM activity_logs al
           LEFT JOIN users u ON al.user_id = u.id
           ORDER BY al.created_at DESC
           LIMIT 50`
        ),
      ]);

    res.json({
      summary: {
        products: products.count,
        approvedPrices: approvedPrices.count,
        pendingPriceSubmissions: pendingPrices.count,
        pendingProductSubmissions: pendingProducts.count,
        users: users.count,
        orders: 0,
        unitsSold: 0,
        revenue: 0,
      },
      products: [],
      recentSales: [],
      activity: activities.map(activity => ({
        id: activity.id,
        action: activity.action,
        details: activity.details,
        userName: activity.full_name || activity.username || 'System',
        createdAt: activity.created_at,
      })),
    });
  } catch (err) {
    console.error('Get reports error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/sales', (req, res) => {
  res.redirect(307, '/api/reports');
});

const frontendDist = path.resolve(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.get('/', (req, res) => {
  res.json({ message: 'UyMahal Backend API is running!' });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      if (openChromeOnStart) openChrome(`http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
  });