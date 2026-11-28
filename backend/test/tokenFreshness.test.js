// test/tokenFreshness.test.js
// Old login tokens must stop working after a password change.

const test = require('node:test');
const assert = require('node:assert/strict');

const { wasIssuedBeforePasswordChange } = require('../utils/tokenFreshness');

const secondsOf = (isoDate) => Math.floor(new Date(isoDate).getTime() / 1000);

test('a token issued before the password change is rejected', () => {
  const issuedAt = secondsOf('2026-03-01T10:00:00Z');
  const changedAt = new Date('2026-03-01T11:00:00Z');
  assert.equal(wasIssuedBeforePasswordChange(issuedAt, changedAt), true);
});

test('a token issued after the password change is accepted', () => {
  const issuedAt = secondsOf('2026-03-01T12:00:00Z');
  const changedAt = new Date('2026-03-01T11:00:00Z');
  assert.equal(wasIssuedBeforePasswordChange(issuedAt, changedAt), false);
});

test('a token issued in the same second as the change is accepted', () => {
  const changedAt = new Date('2026-03-01T11:00:00.400Z');
  const issuedAt = secondsOf('2026-03-01T11:00:00Z');
  assert.equal(wasIssuedBeforePasswordChange(issuedAt, changedAt), false);
});

test('a user who never changed their password is never affected', () => {
  assert.equal(wasIssuedBeforePasswordChange(secondsOf('2026-03-01T10:00:00Z'), null), false);
  assert.equal(wasIssuedBeforePasswordChange(secondsOf('2026-03-01T10:00:00Z'), undefined), false);
});

test('a token with no issue time is not rejected by this check', () => {
  assert.equal(wasIssuedBeforePasswordChange(undefined, new Date()), false);
});
