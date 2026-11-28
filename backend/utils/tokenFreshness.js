// utils/tokenFreshness.js
// After a password change or reset, every login token issued BEFORE that
// moment must stop working, otherwise someone who stole an old token would
// stay logged in even after the real owner changed the password.
//
// JWTs store their issue time ("iat") in whole seconds.

const wasIssuedBeforePasswordChange = (issuedAtSeconds, passwordChangedAt) => {
  if (!passwordChangedAt || !issuedAtSeconds) return false;
  return issuedAtSeconds < Math.floor(new Date(passwordChangedAt).getTime() / 1000);
};

module.exports = { wasIssuedBeforePasswordChange };
