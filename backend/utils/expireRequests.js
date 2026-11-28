// utils/expireRequests.js
// Emergency requests must not stay "Active" forever. This marks stale ones as
// Expired so the bulletin board, the dashboards and the reports stay accurate.
//
// Rules:
//   - A request with a required-by date expires one day after that date.
//   - A request with no required-by date expires after REQUEST_MAX_AGE_DAYS
//     (default 7) since it was posted.
//
// There is no background job: serverless hosting (Vercel) has no always-on
// process, so this runs lazily whenever requests are read. It is throttled to
// at most once a minute per server instance so it adds almost no load.

const EmergencyRequest = require('../models/EmergencyRequest');
const { DAY_MS } = require('./eligibility');

const NO_DEADLINE_MAX_AGE_DAYS = parseInt(process.env.REQUEST_MAX_AGE_DAYS, 10) || 7;
const THROTTLE_MS = 60 * 1000;

let lastRun = 0;

// Never throws: a failure here must not break the page that called it.
const expireStaleRequests = async ({ force = false } = {}) => {
  const now = Date.now();
  if (!force && now - lastRun < THROTTLE_MS) return 0;
  lastRun = now;

  try {
    const result = await EmergencyRequest.updateMany(
      {
        status: 'Active',
        $or: [
          { requiredBy: { $lt: new Date(now - DAY_MS) } },
          { requiredBy: null, createdAt: { $lt: new Date(now - NO_DEADLINE_MAX_AGE_DAYS * DAY_MS) } }
        ]
      },
      { $set: { status: 'Expired' } }
    );
    return result.modifiedCount || 0;
  } catch (error) {
    console.error('Expire stale requests failed:', error.message);
    return 0;
  }
};

module.exports = { expireStaleRequests, NO_DEADLINE_MAX_AGE_DAYS };
