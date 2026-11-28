// middleware/optionalAuth.js
// Like `protect`, but does NOT reject the request if no/invalid token is present.
// Used on routes that should work for both logged-in and anonymous users
// (e.g., posting an emergency request), while still attaching req.user when possible.

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { wasIssuedBeforePasswordChange } = require('../utils/tokenFreshness');

const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (header && header.startsWith('Bearer')) {
    try {
      const token = header.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password +passwordChangedAt');

      // A token from before a password change is treated as no token at all
      req.user =
        user && !wasIssuedBeforePasswordChange(decoded.iat, user.passwordChangedAt) ? user : null;
    } catch (error) {
      // Silently ignore invalid/expired tokens here - just proceed as anonymous
      req.user = null;
    }
  }

  next();
};

module.exports = optionalAuth;
