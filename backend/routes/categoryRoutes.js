import { Router } from 'express';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { logActivity } from '../activityService.js';

const router = Router();

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const categories = await db.all(
      `SELECT category AS name, COUNT(*) AS productCount
       FROM products
      WHERE status = 'Approved' AND category IS NOT NULL AND TRIM(category) <> ''
       GROUP BY category
       ORDER BY category COLLATE NOCASE`
    );
    res.json({ categories });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/:name', requireAuth, requireAdmin, async (req, res) => {
  try {
    const oldName = req.params.name.trim();
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!oldName || !name) {
      return res.status(400).json({ message: 'Please enter both the current and new category names.' });
    }

    const db = await initDatabase();
    const result = await db.run(
      'UPDATE products SET category = ? WHERE category = ?',
      [name, oldName]
    );
    if (result.changes === 0) {
      return res.status(404).json({ message: "We couldn't find that category." });
    }

    await logActivity(
      req.session.user.id,
      'UPDATE_CATEGORY',
      `Renamed category ${oldName} to ${name}`
    );
    res.json({ success: true, updatedProducts: result.changes });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
