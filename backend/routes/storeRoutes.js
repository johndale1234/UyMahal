import { Router } from 'express';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { logActivity } from '../activityService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const db = await initDatabase();
    const rows = await db.all(
      `SELECT
         pr.store_name AS name,
         pr.location,
         COUNT(DISTINCT pr.product_id) AS product_count,
         MIN(pr.price) AS lowest_price,
         MAX(pr.created_at) AS updated_at
       FROM prices pr
       WHERE pr.status = 'approved'
         AND pr.store_name IS NOT NULL
         AND TRIM(pr.store_name) <> ''
       GROUP BY pr.store_name, pr.location
       ORDER BY pr.store_name ASC, pr.location ASC`
    );

    res.json({
      stores: rows.map(row => ({
        name: row.name,
        location: row.location || '',
        productCount: row.product_count,
        lowestPrice: row.lowest_price,
        updatedAt: row.updated_at,
      })),
    });
  } catch (err) {
    console.error('Get stores error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/', requireAuth, requireAdmin, async (req, res) => {
  const { oldName, oldLocation, name, location } = req.body;
  const previousName = typeof oldName === 'string' ? oldName.trim() : '';
  const previousLocation = typeof oldLocation === 'string' ? oldLocation.trim() : '';
  const nextName = typeof name === 'string' ? name.trim() : '';
  const nextLocation = typeof location === 'string' ? location.trim() : '';

  if (!previousName || !nextName || !nextLocation) {
    return res.status(400).json({
      message: 'Please enter the current store name, new name, and location.',
    });
  }

  let db;
  try {
    db = await initDatabase();
    await db.exec('BEGIN IMMEDIATE');

    const priceResult = await db.run(
      `UPDATE prices SET store_name = ?, location = ?
       WHERE store_name = ? AND (? = '' OR location = ?)`,
      [nextName, nextLocation, previousName, previousLocation, previousLocation]
    );
    const submissionResult = await db.run(
      `UPDATE price_submissions SET store_name = ?, location = ?
       WHERE store_name = ? AND (? = '' OR location = ?)`,
      [nextName, nextLocation, previousName, previousLocation, previousLocation]
    );
    const productSubmissionResult = await db.run(
      `UPDATE product_submissions SET store = ?, location = ?
       WHERE store = ? AND (? = '' OR location = ?)`,
      [nextName, nextLocation, previousName, previousLocation, previousLocation]
    );

    const changed = priceResult.changes + submissionResult.changes + productSubmissionResult.changes;
    if (changed === 0) {
      await db.exec('ROLLBACK');
      return res.status(404).json({ message: "We couldn't find a matching store." });
    }

    await db.exec('COMMIT');
    await logActivity(
      req.session.user.id,
      'UPDATE_STORE',
      `Updated store ${previousName} to ${nextName} (${nextLocation})`
    );
    res.json({
      success: true,
      updatedRecords: changed,
    });
  } catch (err) {
    if (db) {
      try {
        await db.exec('ROLLBACK');
      } catch (rollbackError) {
        console.error('Rollback store update error:', rollbackError);
      }
    }
    console.error('Update store error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
