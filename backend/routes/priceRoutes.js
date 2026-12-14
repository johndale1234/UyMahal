import { Router } from 'express';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { logActivity } from '../activityService.js';

const router = Router();

router.get('/submissions', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const rows = await db.all(
      `SELECT ps.*, p.name AS product_name, u.username AS submitted_by
       FROM price_submissions ps
       JOIN products p ON ps.product_id = p.id
       LEFT JOIN users u ON ps.user_id = u.id
       WHERE p.status = 'Approved'
       ORDER BY ps.created_at DESC, ps.id DESC`
    );
    res.json({
      submissions: rows.map(row => ({
        id: row.id,
        productId: row.product_id,
        product: row.product_name,
        store: row.store_name,
        location: row.location,
        price: row.price,
        submittedBy: row.submitted_by || 'Unknown',
        updated: row.created_at,
        status: row.status,
      })),
    });
  } catch (err) {
    console.error('Get price submissions error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/submissions', requireAuth, async (req, res) => {
  try {
    const productId = Number(req.body.productId ?? req.body.product_id);
    const store = req.body.store ?? req.body.store_name;
    const location = req.body.location;
    const numericPrice = Number(req.body.price);
    if (!productId || !store || !location || !numericPrice || numericPrice <= 0) {
      return res.status(400).json({ message: 'Please choose a product and enter the store, location, and a price above zero.' });
    }
    const db = await initDatabase();
    const product = await db.get(
      "SELECT id FROM products WHERE id = ? AND status = 'Approved'",
      [productId]
    );
    if (!product) return res.status(404).json({ message: "We couldn't find that product." });
    const result = await db.run(
      `INSERT INTO price_submissions (product_id, user_id, store_name, location, price, status)
       VALUES (?, ?, ?, ?, ?, 'Pending Approval')`,
      [productId, req.session.user.id, store.trim(), location.trim(), numericPrice]
    );
    await logActivity(req.session.user.id, 'SUBMIT_PRICE', `Submitted price ${numericPrice} for product ID ${productId}`);
    res.status(201).json({ success: true, submissionId: result.lastID });
  } catch (err) {
    console.error('Create price submission error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/submissions/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const statusMap = {
      Pending: 'Pending Approval',
      'Pending Approval': 'Pending Approval',
      Verified: 'Verified',
      Rejected: 'Rejected',
    };
    const status = statusMap[req.body.status];
    if (!status) return res.status(400).json({ message: 'Please choose a valid review status.' });
    const db = await initDatabase();
    const submission = await db.get('SELECT * FROM price_submissions WHERE id = ?', [req.params.id]);
    if (!submission) return res.status(404).json({ message: "We couldn't find that price update." });

    await db.run(
      'UPDATE price_submissions SET status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if (status === 'Verified') {
      await db.run(
        `INSERT INTO prices (product_id, user_id, store_name, location, price, status)
         VALUES (?, ?, ?, ?, ?, 'approved')`,
        [submission.product_id, submission.user_id, submission.store_name, submission.location, submission.price]
      );
    }
    await logActivity(req.session.user.id, 'REVIEW_PRICE_SUBMISSION', `Set price submission ID ${req.params.id} status to ${status}`);
    res.json({ success: true, status });
  } catch (err) {
    console.error('Review price submission error:', err);
    res.status(500).json({ error: err.message });
  }
});


router.get('/', async (req, res) => {
  try {
    const db = await initDatabase();
    const { product_id, location } = req.query;
    let sql = `
      SELECT MIN(pr.id) AS id, pr.product_id, pr.store_name AS store, pr.location,
             pr.price, pr.status, MAX(pr.created_at) AS created_at,
             p.name AS product_name, p.category, p.unit,
             u.username AS submitted_by
      FROM prices pr
      JOIN products p ON pr.product_id = p.id
      LEFT JOIN users u ON pr.user_id = u.id
      WHERE pr.status = 'approved'
    `;
    const params = [];
    if (product_id) {
      sql += ' AND pr.product_id = ?';
      params.push(product_id);
    }
    if (location) {
      sql += ' AND pr.location LIKE ?';
      params.push(`%${location}%`);
    }
    sql += ' GROUP BY pr.product_id, pr.store_name, pr.location, pr.price, pr.status';
    sql += ' ORDER BY pr.price ASC, pr.created_at DESC';
    const rows = await db.all(sql, params);
    res.json({
      prices: rows.map(row => ({
        id: row.id,
        productId: row.product_id,
        product: row.product_name,
        category: row.category,
        unit: row.unit,
        store: row.store,
        location: row.location,
        price: row.price,
        status: row.status,
        submittedBy: row.submitted_by || 'Unknown',
        updatedAt: row.created_at,
      })),
    });
  } catch (err) {
    console.error('Get prices error:', err);
    res.status(500).json({ error: err.message });
  }
});


router.post('/', requireAuth, async (req, res) => {
  try {
    const product_id = req.body.product_id ?? req.body.productId;
    const store_name = req.body.store_name ?? req.body.store;
    const { location, price } = req.body;
    const numericPrice = Number(price);

    if (!product_id || !store_name || !location || Number.isNaN(numericPrice)) {
      return res.status(400).json({
        message: 'Please choose a product and enter the store, location, and a price above zero.',
      });
    }

    const db = await initDatabase();
    const product = await db.get('SELECT id, name FROM products WHERE id = ?', [product_id]);
    if (!product) {
      return res.status(404).json({ message: "We couldn't find that product." });
    }

    const result = await db.run(
      `INSERT INTO prices (product_id, user_id, store_name, location, price, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [product_id, req.session.user.id, store_name.trim(), location.trim(), numericPrice,
       req.session.user.role === 'admin' ? 'approved' : 'pending']
    );

    const created = await db.get('SELECT * FROM prices WHERE id = ?', [result.lastID]);
    await logActivity(
      req.session.user.id,
      'SUBMIT_PRICE',
      `Submitted price ${numericPrice} for ${product.name} at ${store_name.trim()}`
    );
    res.status(201).json(created);
  } catch (err) {
    console.error('Create price error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT update a price entry or its approval status
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const db = await initDatabase();
    const existing = await db.get('SELECT * FROM prices WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ message: "We couldn't find that price." });
    }

    const isAdmin = req.session.user?.role === 'admin';
    const isOwner = existing.user_id === req.session.user?.id;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: "You don't have permission to change this price." });
    }

    const rawStoreName = req.body.store_name ?? req.body.store ?? existing.store_name;
    const rawLocation = req.body.location ?? existing.location;
    if (typeof rawStoreName !== 'string' || typeof rawLocation !== 'string') {
      return res.status(400).json({ message: 'Please enter a store name and location.' });
    }
    const storeName = rawStoreName.trim();
    const location = rawLocation.trim();
    const nextPrice =
      req.body.price !== undefined ? Number(req.body.price) : existing.price;

    if (!storeName || !location || !Number.isFinite(nextPrice) || nextPrice <= 0) {
      return res.status(400).json({ message: 'Please enter a store, location, and a price above zero.' });
    }

    let nextStatus = existing.status;
    if (req.body.status) {
      if (!isAdmin) {
        return res.status(403).json({ message: 'Only admins can update a price review status.' });
      }
      if (!['pending', 'approved', 'rejected'].includes(req.body.status)) {
        return res.status(400).json({ message: 'Please choose a valid price status.' });
      }
      nextStatus = req.body.status;
    }

    const updateResult = isAdmin
      ? await db.run(
          `UPDATE prices
           SET store_name = ?, location = ?, price = ?, status = ?
           WHERE product_id = ? AND store_name = ? AND location = ?
             AND price = ? AND status = ?`,
          [
            storeName, location, nextPrice, nextStatus,
            existing.product_id, existing.store_name, existing.location,
            existing.price, existing.status,
          ]
        )
      : await db.run(
          `UPDATE prices
           SET store_name = ?, location = ?, price = ?, status = ?
           WHERE id = ?`,
          [storeName, location, nextPrice, nextStatus, req.params.id]
        );

    const updated = await db.get('SELECT * FROM prices WHERE id = ?', [req.params.id]);
    await logActivity(
      req.session.user.id,
      'UPDATE_PRICE',
      `Updated price ID ${req.params.id} (status: ${nextStatus})`
    );
    res.json({ ...updated, updatedRecords: updateResult.changes });
  } catch (err) {
    console.error('Update price error:', err);
    res.status(500).json({ error: err.message });
  }
});


router.put('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(String(status).toLowerCase())) {
      return res.status(400).json({ message: 'Choose pending, approved, or rejected.' });
    }
    const normalizedStatus = String(status).toLowerCase();

    const db = await initDatabase();
    const existing = await db.get('SELECT * FROM prices WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ message: "We couldn't find that price." });
    }

    await db.run(
      `UPDATE prices SET status = ?
       WHERE product_id = ? AND store_name = ? AND location = ?
         AND price = ? AND status = ?`,
      [
        normalizedStatus, existing.product_id, existing.store_name,
        existing.location, existing.price, existing.status,
      ]
    );
    const updated = await db.get('SELECT * FROM prices WHERE id = ?', [req.params.id]);
    await logActivity(
      req.session.user.id,
      'UPDATE_PRICE_STATUS',
      `Set price ID ${req.params.id} status to ${normalizedStatus}`
    );
    res.json(updated);
  } catch (err) {
    console.error('Update price status error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const existing = await db.get('SELECT * FROM prices WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ message: "We couldn't find that price." });
    }

    await db.run(
      `DELETE FROM prices
       WHERE product_id = ? AND store_name = ? AND location = ?
         AND price = ? AND status = ?`,
      [
        existing.product_id, existing.store_name, existing.location,
        existing.price, existing.status,
      ]
    );
    await logActivity(req.session.user.id, 'DELETE_PRICE', `Deleted price ID ${req.params.id}`);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete price error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;