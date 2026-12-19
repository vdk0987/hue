const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

// Requires a valid `Authorization: Bearer <jwt>` header; sets req.user (no password).
async function auth(req, res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      // Bad signature or expired token.
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // A token signed with a non-ObjectId id can never match a user.
    if (!mongoose.isValidObjectId(payload.id)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      // Token is valid but the account no longer exists.
      return res.status(401).json({ message: 'Unauthorized' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = auth;
