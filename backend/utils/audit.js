// utils/audit.js
// Records an administrator action. Never throws: a failure to write the log
// must not undo or block the action the admin just performed.

const AuditLog = require('../models/AuditLog');

const logAdminAction = async (req, action, target, details = '') => {
  try {
    await AuditLog.create({
      admin: req.user?._id || null,
      adminName: req.user?.fullName || '',
      action,
      targetUser: target?._id || null,
      targetName: target?.fullName || '',
      details: String(details).slice(0, 300)
    });
  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
};

module.exports = { logAdminAction };
