const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

const USERNAME_RE = /^[a-zA-Z0-9_]+$/;
const BCRYPT_ROUNDS = 10;
const TOKEN_TTL = '7d';

// Auth routes expose only these fields (never the password hash).
function toAuthUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    streak: user.streak,
  };
}

// JWT payload is { id }, expiring in 7 days.
function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL });
}

// POST /api/auth/signup
router.post('/signup', async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};
    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Username, email and password are required' });
    }

    // Normalize the same way the schema does, so validation and lookups agree.
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanUsername.length < 3 ||
      cleanUsername.length > 20 ||
      !USERNAME_RE.test(cleanUsername)
    ) {
      return res
        .status(400)
        .json({ message: 'Username must be 3-20 characters using only letters, numbers or underscores' });
    }
    if (!cleanEmail.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (existing) {
      // When both are taken, report the email clash first.
      const message = existing.email === cleanEmail ? 'Email already in use' : 'Username already taken';
      return res.status(409).json({ message });
    }

    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ username: cleanUsername, email: cleanEmail, password: hash });

    return res.status(201).json({ token: signToken(user), user: toAuthUser(user) });
  } catch (err) {
    // Unique-index race: a concurrent signup inserted the same email/username first.
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0];
      const message = field === 'username' ? 'Username already taken' : 'Email already in use';
      return res.status(409).json({ message });
    }
    return next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      // Missing credentials are a malformed request, not a wrong-password attempt.
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const valid = user && user.password ? await bcrypt.compare(password, user.password) : false;

    // Same message for unknown email and wrong password so accounts cannot be enumerated.
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({ token: signToken(user), user: toAuthUser(user) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res, next) => {
  try {
    return res.json({ user: toAuthUser(req.user) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
