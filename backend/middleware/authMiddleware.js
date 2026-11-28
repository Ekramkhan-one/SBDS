// middleware/authMiddleware.js
// Verifies JWT on protected routes and attaches the user to req.user.
// Also provides an "admin only" gate for administrator actions.

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { wasIssuedBeforePasswordChange } = require('../utils/tokenFreshness');

// 401 replies that mean "your login token is no longer usable" carry
// code: 'TOKEN_INVALID'. The frontend uses it to log the user out cleanly,
// without confusing it with other 401s such as "current password is incorrect".
const rejectToken = (res, message) =>
  res.status(401).json({ code: 'TOKEN_INVALID', message });

// Main auth guard - use on any route that requires a logged-in user
const protect = async (req, res, next) => {
  const header = req.headers.authorization;

  // Expect header format: "Authorization: Bearer <token>"
  if (!header || !header.startsWith('Bearer')) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // password is excluded; passwordChangedAt is hidden by default so ask for it explicitly
    const user = await User.findById(decoded.id).select('-password +passwordChangedAt');

    if (!user) {
      return rejectToken(res, 'User not found, authorization denied');
    }

    if (wasIssuedBeforePasswordChange(decoded.iat, user.passwordChangedAt)) {
      return rejectToken(res, 'Your password was changed. Please log in again.');
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error('JWT verification failed:', error.message);
    return rejectToken(res, 'Not authorized, token invalid or expired');
  }
};

// Admin-only guard - chain AFTER `protect` on routes like CNIC verification
// Usage: router.patch('/verify/:id', protect, adminOnly, verifyController)
const adminOnly = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as an admin' });
};

module.exports = { protect, adminOnly };
