import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { initDatabase } from '../config/database.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { logActivity } from '../activityService.js';

const router = Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { full_name, fullName, name, username, email, password } = req.body;
    const resolvedFullName = (full_name || fullName || name || '').trim();

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a username, email address, and password.',
      });
    }

    const db = await initDatabase();
    const hashedPassword = await bcrypt.hash(password, 10);

    let result;
    try {
      result = await db.run(
        'INSERT INTO users (full_name, username, email, password) VALUES (?, ?, ?, ?)',
        [resolvedFullName, username.trim(), email.trim(), hashedPassword]
      );
    } catch (dbErr) {
    
      if (dbErr.message && dbErr.message.includes('no such column: full_name')) {
        result = await db.run(
          'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
          [username.trim(), email.trim(), hashedPassword]
        );
      } else {
        throw dbErr;
      }
    }

    const createdUser = {
      id: result.lastID,
      full_name: resolvedFullName,
      fullName: resolvedFullName,
      username: username.trim(),
      email: email.trim(),
      role: 'user',
    };

    req.session.user = createdUser;
    await logActivity(
      result.lastID,
      'USER_REGISTER',
      `New user registered: ${username.trim()}`
    );

    res.status(201).json({
      success: true,
      message: 'Your account is ready.',
      userId: result.lastID,
      user: createdUser,
    });
  } catch (err) {
    console.error('Register error:', err);
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({
        success: false,
        message: 'That username or email is already in use.',
      });
    }
    res.status(400).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
});


router.post('/login', async (req, res) => {
  try {
    const loginValue = (req.body.identity || req.body.email || req.body.username || '').trim();
    const { password } = req.body;

    if (!loginValue || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your username or email and password.',
      });
    }

    const db = await initDatabase();
    const user = await db.get(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [loginValue, loginValue]
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "That username/email and password don't match.",
      });
    }

    if ((user.account_status || 'active') === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This account is currently suspended. Please contact support.',
      });
    }

    const safeUser = {
      id: user.id,
      full_name: user.full_name || '',
      fullName: user.full_name || '',
      username: user.username,
      email: user.email,
      role: user.role,
    };

    req.session.user = safeUser;
    await logActivity(user.id, 'USER_LOGIN', `User logged in: ${user.username}`);
    res.json({ success: true, message: 'Welcome back!', user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({
      success: false,
      error: err.message,
      message: err.message,
    });
  }
});


router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: "We couldn't sign you out. Please try again." });
    }
    res.clearCookie('connect.sid');
    res.json({ success: true, message: "You're signed out." });
  });
});


router.get('/me', (req, res) => {
  res.json({ user: req.session?.user || null });
});

router.get('/admin-list', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    const users = await db.all(
      'SELECT id, full_name, username, email, role, account_status, is_online, last_seen, created_at FROM users'
    );
    res.json({
      users: users.map(user => ({
        id: user.id,
        fullName: user.full_name || user.username,
        username: user.username,
        email: user.email,
        role: user.role,
        accountStatus: user.account_status || 'active',
        isOnline: Boolean(user.is_online),
        createdAt: user.created_at,
      })),
    });
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.patch('/admin-list/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ message: 'Choose active or suspended for the account status.' });
    }

    const db = await initDatabase();
    const result = await db.run(
      'UPDATE users SET account_status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if (result.changes === 0) {
      return res.status(404).json({ message: "We couldn't find that account." });
    }
    await logActivity(req.session.user.id, 'UPDATE_USER_STATUS', `Set user ID ${req.params.id} status to ${status}`);
    res.json({ success: true, status });
  } catch (err) {
    console.error('Update user status error:', err);
    res.status(500).json({ error: err.message });
  }
});


router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = await initDatabase();
    await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
    await logActivity(
      req.session.user.id,
      'DELETE_USER',
      `Deleted user ID ${req.params.id}`
    );
    res.json({ success: true, message: 'User account deleted.' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: err.message });
  }
});

export default router;