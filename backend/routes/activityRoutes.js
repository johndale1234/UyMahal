import { Router } from 'express';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const logs = await db.all(
      `SELECT al.*, u.full_name, u.username
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 100`
    );
    res.json({
      activity: logs.map(log => ({
        id: log.id,
        action: log.action.toLowerCase(),
        details: log.details || '',
        userName: log.full_name || log.username || 'System',
        createdAt: log.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/event', requireAuth, async (req, res) => {
  try {
    const db = await initDatabase();
    const action = String(req.body.action || '').trim();
    if (!action) return res.status(400).json({ message: 'Activity action is required.' });
    const details = req.body.query || req.body.productId
      ? JSON.stringify(req.body)
      : String(req.body.details || '');
    await db.run(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.session.user.id, action.toUpperCase(), details]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/presence', requireAuth, async (req, res) => {
  try {
    const db = await initDatabase();
    await db.run(
      'UPDATE users SET is_online = 1, last_seen = CURRENT_TIMESTAMP WHERE id = ?',
      [req.session.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/stream', requireAuth, requireAdmin, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write('event: ready\ndata: {}\n\n');

  const keepAlive = setInterval(() => res.write(': keep-alive\n\n'), 25000);
  req.on('close', () => clearInterval(keepAlive));
});

export default router;