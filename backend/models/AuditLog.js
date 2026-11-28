// models/AuditLog.js
// A permanent record of what administrators did (verify, edit, delete...).
// Names are copied into the entry so the record still makes sense after the
// admin or the target account has been deleted.

const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'donor_created',
  'donor_updated',
  'donor_deleted',
  'donor_verified',
  'donor_unverified'
];

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    adminName: { type: String, default: '', maxlength: 100 },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, default: null },
    targetName: { type: String, default: '', maxlength: 100 },
    details: { type: String, default: '', maxlength: 300 }
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
AuditLog.AUDIT_ACTIONS = AUDIT_ACTIONS;

module.exports = AuditLog;
