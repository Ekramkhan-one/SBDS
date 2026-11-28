// utils/manageToken.js
// Anonymous emergency posts have no account, so nobody could close their own
// request. Instead the poster receives a random "manage code" once, when the
// request is created. Only its SHA-256 hash is stored, the same idea as the
// password-reset token, so a database leak does not expose working codes.

const crypto = require('crypto');

const generateManageToken = () => crypto.randomBytes(16).toString('hex');

const hashManageToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// Constant-time comparison so response timing reveals nothing about the hash.
const verifyManageToken = (rawToken, storedHash) => {
  if (typeof rawToken !== 'string' || typeof storedHash !== 'string' || !storedHash) return false;
  const a = Buffer.from(hashManageToken(rawToken));
  const b = Buffer.from(storedHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

module.exports = { generateManageToken, hashManageToken, verifyManageToken };
