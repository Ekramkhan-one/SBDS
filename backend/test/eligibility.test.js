// test/eligibility.test.js
// The donation cooldown rule: who may donate again, and from when.

const test = require('node:test');
const assert = require('node:assert/strict');

// Make the test independent of any DONATION_COOLDOWN_DAYS set on this machine
delete process.env.DONATION_COOLDOWN_DAYS;
const {
  DAY_MS,
  COOLDOWN_DAYS,
  cooldownCutoff,
  eligibleClause,
  nextEligibleDate,
  isInCooldown
} = require('../utils/eligibility');

const NOW = new Date('2026-06-01T12:00:00Z').getTime();

test('the default waiting period is 90 days', () => {
  assert.equal(COOLDOWN_DAYS, 90);
});

test('a donor who never donated is not in cooldown', () => {
  assert.equal(isInCooldown(null, NOW), false);
  assert.equal(isInCooldown(undefined, NOW), false);
});

test('a donor who gave blood 10 days ago is in cooldown', () => {
  const tenDaysAgo = new Date(NOW - 10 * DAY_MS);
  assert.equal(isInCooldown(tenDaysAgo, NOW), true);
});

test('a donor who gave blood 89 days ago is still in cooldown', () => {
  assert.equal(isInCooldown(new Date(NOW - 89 * DAY_MS), NOW), true);
});

test('a donor who gave blood 91 days ago is eligible again', () => {
  assert.equal(isInCooldown(new Date(NOW - 91 * DAY_MS), NOW), false);
});

test('the next eligible date is exactly the cooldown after the last donation', () => {
  const last = new Date('2026-01-01T00:00:00Z');
  const next = nextEligibleDate(last);
  assert.equal(next.getTime() - last.getTime(), COOLDOWN_DAYS * DAY_MS);
  assert.equal(nextEligibleDate(null), null);
});

test('the cutoff is the cooldown length before "now"', () => {
  assert.equal(cooldownCutoff(NOW).getTime(), NOW - COOLDOWN_DAYS * DAY_MS);
});

test('the database clause accepts "never donated" or "donated before the cutoff"', () => {
  const clause = eligibleClause(NOW);
  assert.equal(clause.$or.length, 2);
  assert.deepEqual(clause.$or[0], { lastDonationDate: null });
  assert.deepEqual(clause.$or[1], { lastDonationDate: { $lte: cooldownCutoff(NOW) } });
});
