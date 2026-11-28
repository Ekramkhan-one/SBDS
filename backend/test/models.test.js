// test/models.test.js
// Data validation rules in the database schemas. Mongoose validates a document
// in memory with validateSync(), so no database connection is needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const EmergencyRequest = require('../models/EmergencyRequest');

const validUser = (overrides = {}) => ({
  fullName: 'Test Donor',
  email: 'test.donor@example.com',
  password: 'secret123',
  phoneNumber: '03001234567',
  cnicNumber: '1234512345671',
  role: 'donor',
  bloodGroup: 'O+',
  area: 'Saddar',
  ...overrides
});

const validRequest = (overrides = {}) => ({
  patientName: 'Test Patient',
  requiredBloodGroup: 'A+',
  hospital: 'Lady Reading Hospital (LRH)',
  contactInfo: '03001234567',
  ...overrides
});

// --- User ------------------------------------------------------------------
test('User: a correctly filled account passes validation', () => {
  assert.equal(new User(validUser()).validateSync(), undefined);
});

test('User: a phone number not in the 03XXXXXXXXX format is rejected', () => {
  const error = new User(validUser({ phoneNumber: '0300123456' })).validateSync();
  assert.ok(error.errors.phoneNumber);
});

test('User: a CNIC that is not exactly 13 digits is rejected', () => {
  assert.ok(new User(validUser({ cnicNumber: '123451234567' })).validateSync().errors.cnicNumber);
  assert.ok(new User(validUser({ cnicNumber: '12345-1234567-1' })).validateSync().errors.cnicNumber);
});

test('User: an unknown blood group is rejected', () => {
  assert.ok(new User(validUser({ bloodGroup: 'X+' })).validateSync().errors.bloodGroup);
});

test('User: an area outside the Peshawar list is rejected', () => {
  assert.ok(new User(validUser({ area: 'Atlantis' })).validateSync().errors.area);
});

test('User: an invalid email address is rejected', () => {
  assert.ok(new User(validUser({ email: 'not-an-email' })).validateSync().errors.email);
});

test('User: a role other than donor or recipient is rejected', () => {
  assert.ok(new User(validUser({ role: 'admin' })).validateSync().errors.role);
});

test('User: a name shorter than three characters is rejected', () => {
  assert.ok(new User(validUser({ fullName: 'Al' })).validateSync().errors.fullName);
});

test('User: new accounts are available, unverified and not administrators', () => {
  const user = new User(validUser());
  assert.equal(user.availabilityStatus, 'Available');
  assert.equal(user.isVerified, false);
  assert.equal(user.isAdmin, false);
  assert.equal(user.lastDonationDate, null);
});

test('User: the password and reset fields are hidden from normal queries', () => {
  ['password', 'passwordResetToken', 'passwordResetExpires', 'passwordChangedAt'].forEach((field) => {
    assert.equal(User.schema.path(field).options.select, false, `${field} should be select:false`);
  });
});

test('User: matchPassword accepts the right password and rejects a wrong one', async () => {
  const user = new User(validUser());
  user.password = await bcrypt.hash('secret123', 4); // low cost keeps the test fast
  assert.equal(await user.matchPassword('secret123'), true);
  assert.equal(await user.matchPassword('wrong-password'), false);
});

// --- EmergencyRequest ------------------------------------------------------
test('EmergencyRequest: a correctly filled request passes validation', () => {
  assert.equal(new EmergencyRequest(validRequest()).validateSync(), undefined);
});

test('EmergencyRequest: the patient name is required', () => {
  assert.ok(new EmergencyRequest(validRequest({ patientName: '' })).validateSync().errors.patientName);
});

test('EmergencyRequest: a badly formatted contact number is rejected', () => {
  assert.ok(new EmergencyRequest(validRequest({ contactInfo: '12345' })).validateSync().errors.contactInfo);
});

test('EmergencyRequest: an unknown urgency level is rejected', () => {
  assert.ok(new EmergencyRequest(validRequest({ urgencyLevel: 'Extreme' })).validateSync().errors.urgencyLevel);
});

test('EmergencyRequest: at least one unit must be requested', () => {
  assert.ok(new EmergencyRequest(validRequest({ unitsNeeded: 0 })).validateSync().errors.unitsNeeded);
});

test('EmergencyRequest: new requests start Active with High urgency and one unit', () => {
  const request = new EmergencyRequest(validRequest());
  assert.equal(request.status, 'Active');
  assert.equal(request.urgencyLevel, 'High');
  assert.equal(request.unitsNeeded, 1);
});
