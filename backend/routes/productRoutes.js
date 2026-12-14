import { Router } from 'express';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { logActivity } from '../activityService.js';

const router = Router();

function displaySubmissionStatus(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'pending' || normalized === 'pending approval') return 'Pending';
  if (normalized === 'approved') return 'Approved';
  if (normalized === 'rejected') return 'Rejected';
  return status;
}

router.get('/', async (req, res) => {
  try {
    const db = await initDatabase();
    const products = await db.all("SELECT * FROM products WHERE status = 'Approved' ORDER BY id ASC");
    const result = [];
    for (const product of products) {
      const rows = await db.all(
        `SELECT MIN(pr.id) AS id, pr.store_name AS store, pr.location, pr.price,
                MAX(pr.created_at) AS updatedAt
         FROM prices pr
         WHERE pr.product_id = ? AND pr.status = 'approved'
         GROUP BY pr.store_name, pr.location, pr.price
         ORDER BY pr.price ASC`,
        [product.id]
      );
      const submission = await db.get(
        `SELECT ps.store AS store, ps.location, ps.price, ps.image
         FROM product_submissions ps
         WHERE ps.approved_product_id = ? AND LOWER(ps.status) = 'approved'
         LIMIT 1`,
        [product.id]
      );
      result.push({
        ...product,
        image: submission?.image || '',
        store: submission?.store || rows[0]?.store || '',
        location: submission?.location || rows[0]?.location || '',
        price: rows[0]?.price ?? submission?.price ?? null,
        status: 'Approved',
        prices: rows.map(row => ({
          id: row.id,
          store: row.store,
          location: row.location,
          price: row.price,
          updatedAt: row.updatedAt,
        })),
      });
    }
    res.json({ products: result });
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/submissions', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const rows = await db.all(
      `SELECT ps.*, u.username AS submitted_by
       FROM product_submissions ps
       LEFT JOIN users u ON ps.user_id = u.id
       ORDER BY ps.created_at DESC, ps.id DESC`
    );
    res.json({
      submissions: rows.map(row => ({
        id: row.id,
        name: row.name,
        category: row.category,
        unit: row.unit,
        image: row.image || '',
        store: row.store,
        location: row.location,
        price: row.price,
        status: displaySubmissionStatus(row.status),
        submittedBy: row.submitted_by || 'Unknown',
        createdAt: row.created_at,
        deletedAt: row.deleted_at,
      })),
    });
  } catch (err) {
    console.error('Get product submissions error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.get('/my-submissions', requireAuth, async (req, res) => {
  try {
    const db = await initDatabase();
    const rows = await db.all(
      'SELECT * FROM product_submissions WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [req.session.user.id]
    );
    res.json({
      submissions: rows.map(row => ({
        id: row.id,
        name: row.name,
        category: row.category,
        unit: row.unit,
        image: row.image || '',
        store: row.store,
        location: row.location,
        price: row.price,
        status: displaySubmissionStatus(row.status),
        createdAt: row.created_at,
        deletedAt: row.deleted_at,
      })),
    });
  } catch (err) {
    console.error('Get my product submissions error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.post('/submissions', requireAuth, async (req, res) => {
  try {
    const { name, category, unit, description = '', image = '', store, location, price } = req.body;
    const normalizedCategory = typeof category === 'string' && category.trim()
      ? category.trim()
      : 'Other';
    const normalizedUnit = typeof unit === 'string' && unit.trim()
      ? unit.trim()
      : '1 unit';
    const normalizedLocation = typeof location === 'string' && location.trim()
      ? location.trim()
      : 'Estancia, Kalibo, Aklan';
    const numericPrice = Number(price);
    if (!name || !store || !numericPrice || numericPrice <= 0) {
      return res.status(400).json({
        message: 'Please enter a product name, store, and a price above zero.',
      });
    }
    const db = await initDatabase();
    const result = await db.run(
      `INSERT INTO product_submissions
       (user_id, name, category, unit, description, image, store, location, price, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        req.session.user.id,
        name.trim(),
        normalizedCategory,
        normalizedUnit,
        String(description ?? '').trim(),
        String(image ?? ''),
        store.trim(),
        normalizedLocation,
        numericPrice,
      ]
    );
    await logActivity(req.session.user.id, 'SUBMIT_PRODUCT', `Submitted product proposal: ${name.trim()}`);
    res.status(201).json({ success: true, submissionId: result.lastID });
  } catch (err) {
    console.error('Create product submission error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.patch('/submissions/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const statusMap = {
      Approved: 'approved',
      approved: 'approved',
      Rejected: 'rejected',
      rejected: 'rejected',
      Pending: 'pending',
      pending: 'pending',
      'Pending Approval': 'pending',
    };
    const status = statusMap[req.body.status];
    if (!status) return res.status(400).json({ message: 'Please choose a valid review status.' });

    const db = await initDatabase();
    const submission = await db.get('SELECT * FROM product_submissions WHERE id = ?', [req.params.id]);
    if (!submission) return res.status(404).json({ message: "We couldn't find that product suggestion." });

    let approvedProductId = submission.approved_product_id;
    if (status === 'approved') {
      let product = approvedProductId
        ? await db.get('SELECT id FROM products WHERE id = ?', [approvedProductId])
        : await db.get(
          "SELECT id FROM products WHERE name = ? COLLATE NOCASE AND status = 'Approved'",
          [submission.name]
        );
      if (!product) {
        const created = await db.run(
          "INSERT INTO products (name, category, unit, description, status) VALUES (?, ?, ?, ?, 'Approved')",
          [submission.name, submission.category, submission.unit, submission.description || '']
        );
        product = { id: created.lastID };
      }
      await db.run("UPDATE products SET status = 'Approved' WHERE id = ?", [product.id]);
      approvedProductId = product.id;
      await db.run(
        `INSERT INTO prices (product_id, user_id, store_name, location, price, status)
         VALUES (?, ?, ?, ?, ?, 'approved')`,
        [product.id, submission.user_id, submission.store, submission.location, submission.price]
      );
      if (submission.price_submission_id) {
        await db.run(
          "UPDATE price_submissions SET status = 'Verified' WHERE id = ? AND status IN ('Pending', 'Pending Approval')",
          [submission.price_submission_id]
        );
      }
    }

    await db.run(
      'UPDATE product_submissions SET status = ?, approved_product_id = ? WHERE id = ?',
      [status, approvedProductId, req.params.id]
    );
    const displayStatus = displaySubmissionStatus(status);
    await logActivity(req.session.user.id, 'REVIEW_PRODUCT_SUBMISSION', `Set product submission ID ${req.params.id} status to ${displayStatus}`);
    res.json({ success: true, status: displayStatus });
  } catch (err) {
    console.error('Review product submission error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.delete('/my-submissions/:id', requireAuth, async (req, res) => {
  try {
    const db = await initDatabase();
    const submission = await db.get(
      'SELECT * FROM product_submissions WHERE id = ? AND user_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (!submission) return res.status(404).json({ message: "We couldn't find that submission." });
    await db.run(
      'UPDATE product_submissions SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?',
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Delete product submission error:', err);
    res.status(500).json({ message: err.message });
  }
});

// GET single product by ID
router.get('/:id', async (req, res) => {
  try {
    const db = await initDatabase();
    const product = await db.get(
      "SELECT * FROM products WHERE id = ? AND status = 'Approved'",
      [req.params.id]
    );
    if (!product) {
      return res.status(404).json({ message: "We couldn't find that product." });
    }
    const prices = await db.all(
      `SELECT id, store_name AS store, location, price, created_at AS updatedAt
       FROM prices
       WHERE product_id = ? AND status = 'approved'
       ORDER BY price ASC, created_at DESC`,
      [req.params.id]
    );
    const submission = await db.get(
      `SELECT store, location, price, image
       FROM product_submissions
       WHERE approved_product_id = ? AND status = 'Approved'
       LIMIT 1`,
      [req.params.id]
    );
    res.json({
      product: {
        ...product,
        image: submission?.image || '',
        prices,
      },
    });
  } catch (err) {
    console.error('Get product error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST create a product (Admin)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, category, unit } = req.body;
    if (!name || !category || !unit) {
      return res.status(400).json({ message: 'Please enter the product name, category, and unit.' });
    }

    const db = await initDatabase();
    const result = await db.run(
      'INSERT INTO products (name, category, unit) VALUES (?, ?, ?)',
      [name.trim(), category.trim(), unit.trim()]
    );

    const created = await db.get('SELECT * FROM products WHERE id = ?', [result.lastID]);
    await logActivity(req.session.user.id, 'CREATE_PRODUCT', `Created product: ${name.trim()}`);
    res.status(201).json(created);
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT update a product by ID (Admin)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const existing = await db.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ message: "We couldn't find that product." });
    }

    const name = (req.body.name ?? existing.name).trim();
    const category = (req.body.category ?? existing.category).trim();
    const unit = (req.body.unit ?? existing.unit).trim();

    await db.run(
      'UPDATE products SET name = ?, category = ?, unit = ? WHERE id = ?',
      [name, category, unit, req.params.id]
    );

    const updated = await db.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    await logActivity(req.session.user.id, 'UPDATE_PRODUCT', `Updated product ID ${req.params.id}`);
    res.json(updated);
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const product = await db.get('SELECT id, name FROM products WHERE id = ?', [req.params.id]);
    if (!product) {
      return res.status(404).json({ message: "We couldn't find that product." });
    }

    await db.run('DELETE FROM products WHERE id = ?', [req.params.id]);
    await logActivity(
      req.session.user.id,
      'DELETE_PRODUCT',
      `Deleted product: ${product.name}`
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;