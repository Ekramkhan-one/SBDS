// test/identityRules.test.js
// Phone and CNIC sanity checks.

const test = require('node:test');
const assert = require('node:assert/strict');

const { validateMobile, validateCnic, isTrivialDigits } = require('../utils/identityRules');

// --- Phone numbers ---------------------------------------------------------
test('phone: a normal Pakistani mobile number is accepted', () => {
  ['03459876012', '03331234890', '03159870642', '03551478260'].forEach((phone) => {
    assert.equal(validateMobile(phone), null, `${phone} should be accepted`);
  });
});

test('phone: the wrong length or format is rejected', () => {
  ['0345987601', '034598760123', '3459876012', '0345-9876012', 'abcdefghijk', ''].forEach((phone) => {
    assert.match(validateMobile(phone), /03XXXXXXXXX/, `${phone} should be rejected`);
  });
});

test('phone: network codes that do not exist are rejected', () => {
  ['03509876012', '03609876012', '03999876012', '03899876012'].forEach((phone) => {
    assert.match(validateMobile(phone), /valid Pakistani mobile code/, `${phone} should be rejected`);
  });
});

test('phone: 0300 to 0349 and 0355 are valid network codes', () => {
  assert.equal(validateMobile('03001478260'), null);
  assert.equal(validateMobile('03491478260'), null);
  assert.equal(validateMobile('03551478260'), null);
  assert.match(validateMobile('03501478260'), /valid Pakistani mobile code/);
});

test('phone: all-the-same-digit subscriber numbers are rejected', () => {
  ['03000000000', '03111111111', '03459999999', '03340000000'].forEach((phone) => {
    assert.match(validateMobile(phone), /real mobile number/, `${phone} should be rejected`);
  });
});

test('phone: simple sequences are rejected', () => {
  ['03001234567', '03457654321', '03458901234'].forEach((phone) => {
    assert.match(validateMobile(phone), /real mobile number/, `${phone} should be rejected`);
  });
});

test('phone: the label is used in the message', () => {
  assert.match(validateMobile('123', 'Contact number'), /^Contact number must be/);
});

// --- CNIC ------------------------------------------------------------------
test('cnic: a plausible 13-digit CNIC is accepted', () => {
  ['1730198765432', '2150412398761', '3520276543210'].forEach((cnic) => {
    assert.equal(validateCnic(cnic), null, `${cnic} should be accepted`);
  });
});

test('cnic: anything but exactly 13 digits is rejected', () => {
  ['173019876543', '17301987654321', '17301-9876543-2', 'abcdefghijklm', ''].forEach((cnic) => {
    assert.match(validateCnic(cnic), /13 digits/, `${cnic} should be rejected`);
  });
});

test('cnic: a first digit of 0 or 9 is rejected', () => {
  assert.match(validateCnic('0730198765432'), /does not look valid/);
  assert.match(validateCnic('9990000000001'), /does not look valid/);
});

test('cnic: repeated digits and sequences are rejected', () => {
  ['1111111111111', '1234567890123', '3333333333333', '1222222222222'].forEach((cnic) => {
    assert.match(validateCnic(cnic), /does not look valid/, `${cnic} should be rejected`);
  });
});

// --- helper ----------------------------------------------------------------
test('isTrivialDigits: detects repeats and sequences, not ordinary numbers', () => {
  assert.equal(isTrivialDigits('0000000'), true);
  assert.equal(isTrivialDigits('1234567'), true);
  assert.equal(isTrivialDigits('9876543'), true);
  assert.equal(isTrivialDigits('9876012'), false);
  assert.equal(isTrivialDigits('1478260'), false);
});
