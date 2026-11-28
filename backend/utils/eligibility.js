// utils/eligibility.js
// Single source of truth for the donation cooldown rule.
//
// A donor who has given blood must wait COOLDOWN_DAYS before donating again.
// During that time they are hidden from search results and are not sent
// emergency alerts. Everything that needs the rule (matching, the donor
// directory, dashboard counts, the profile page) uses this file, so the
// number of days can only ever disagree with itself in one place.

const DAY_MS = 24 * 60 * 60 * 1000;

// Minimum days between donations. Override with DONATION_COOLDOWN_DAYS in .env
// to follow your local medical guidelines.
const COOLDOWN_DAYS = parseInt(process.env.DONATION_COOLDOWN_DAYS, 10) || 90;

// Donations on or before this moment are old enough for the donor to be eligible again
const cooldownCutoff = (now = Date.now()) => new Date(now - COOLDOWN_DAYS * DAY_MS);

// MongoDB query fragment: "has never donated OR donated before the cutoff".
// Spread it into a filter: { role: 'donor', ...eligibleClause() }
const eligibleClause = (now = Date.now()) => ({
  $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: cooldownCutoff(now) } }]
});

// The date from which a donor may give blood again (null if they never have)
const nextEligibleDate = (lastDonationDate) => {
  if (!lastDonationDate) return null;
  return new Date(new Date(lastDonationDate).getTime() + COOLDOWN_DAYS * DAY_MS);
};

// True while the donor is still inside the waiting period
const isInCooldown = (lastDonationDate, now = Date.now()) => {
  if (!lastDonationDate) return false;
  return new Date(lastDonationDate).getTime() > cooldownCutoff(now).getTime();
};

module.exports = { DAY_MS, COOLDOWN_DAYS, cooldownCutoff, eligibleClause, nextEligibleDate, isInCooldown };
