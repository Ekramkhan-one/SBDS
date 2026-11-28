// utils/identityRules.js
// Sanity checks for phone numbers and CNICs. They reject numbers that cannot be
// real (wrong network code, all the same digit, simple sequences such as
// 1234567). They do NOT prove that a number belongs to the person: that needs
// an SMS code (which costs money) or the national database. The administrator's
// CNIC Verified badge covers trust instead.

const MOBILE_FORMAT = /^03\d{9}$/;

// Pakistani mobile network codes: 0300-0349 (Jazz, Zong, Ufone, Telenor) and 0355 (SCOM)
const hasValidMobilePrefix = (phone) => {
  const code = Number(phone.slice(1, 4)); // the three digits after the leading 0
  return (code >= 300 && code <= 349) || code === 355;
};

const allSameDigit = (digits) => /^(\d)\1+$/.test(digits);

// 1234567, 7654321, 8901234 ... (each digit one more, or one less, than the last)
const isSequence = (digits) => {
  if (digits.length < 4) return false;
  let ascending = true;
  let descending = true;
  for (let i = 1; i < digits.length; i += 1) {
    const step = (Number(digits[i]) - Number(digits[i - 1]) + 10) % 10;
    if (step !== 1) ascending = false;
    if (step !== 9) descending = false;
  }
  return ascending || descending;
};

const isTrivialDigits = (digits) => allSameDigit(digits) || isSequence(digits);

// Returns an error message, or null when the number is acceptable
const validateMobile = (phone, label = 'Phone number') => {
  const value = String(phone || '').trim();

  if (!MOBILE_FORMAT.test(value)) return `${label} must be in the format 03XXXXXXXXX`;
  if (!hasValidMobilePrefix(value)) return `${label} does not start with a valid Pakistani mobile code`;
  // The last seven digits are the subscriber number
  if (isTrivialDigits(value.slice(4))) return `${label} does not look like a real mobile number`;
  return null;
};

// CNIC: 13 digits. The first digit is the region code, so it cannot be 0 or 9.
const validateCnic = (cnic) => {
  const value = String(cnic || '').trim();

  if (!/^\d{13}$/.test(value)) return 'CNIC must be exactly 13 digits, no dashes';
  if (!/^[1-8]/.test(value)) return 'This CNIC does not look valid. Please check the number.';
  if (isTrivialDigits(value) || allSameDigit(value.slice(1))) {
    return 'This CNIC does not look valid. Please check the number.';
  }
  return null;
};

module.exports = { validateMobile, validateCnic, isTrivialDigits };
