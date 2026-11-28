// utils/emailPolicy.js
// Rejects emails that cannot be real, using only free checks:
//   1. Format          - something@domain.tld, sensible lengths
//   2. Reserved names  - example.com, *.invalid, *.test and similar can never receive mail
//   3. Disposable      - well-known throwaway inbox services (mailinator, yopmail, ...)
//   4. DNS             - the domain must exist and be able to receive mail
//                        (an MX record, or failing that an A record)
//
// None of these proves that the mailbox itself exists. That is what the
// verification email is for: only the real owner can click its link.

const dns = require('dns').promises;

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Domains and top-level names reserved so they can never be real mailboxes
const RESERVED_DOMAINS = new Set(['example.com', 'example.org', 'example.net', 'test.com', 'test.org', 'localhost']);
const RESERVED_TLDS = new Set(['invalid', 'test', 'example', 'localhost', 'local']);

// Well-known disposable (throwaway) email services. Not exhaustive: it stops the
// common ones, and email verification stops the rest.
const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', 'anonbox.net', 'burnermail.io',
  'discard.email', 'discardmail.com', 'dispostable.com', 'emailfake.com', 'emailondeck.com',
  'fakeinbox.com', 'fakemail.net', 'fakermail.com', 'getairmail.com', 'getnada.com',
  'grr.la', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamail.de', 'guerrillamail.net',
  'guerrillamail.org', 'guerrillamailblock.com', 'harakirimail.com', 'inboxkitten.com',
  'maildrop.cc', 'mailcatch.com', 'mailinator.com', 'mailnesia.com', 'mailnull.com',
  'mailpoof.com', 'minuteinbox.com', 'mintemail.com', 'moakt.com', 'mohmal.com',
  'mytemp.email', 'nada.email', 'sharklasers.com', 'spam4.me', 'spambox.us',
  'spamgourmet.com', 'temp-mail.io', 'temp-mail.org', 'temp-mail.ru', 'tempail.com',
  'tempinbox.com', 'tempmail.com', 'tempmail.net', 'tempmailaddress.com', 'tempmailo.com',
  'tempr.email', 'throwawaymail.com', 'tmpmail.net', 'tmpmail.org', 'trash-mail.com',
  'trashmail.com', 'trashmail.net', 'yopmail.com', 'yopmail.fr', 'yopmail.net'
]);

// True for a disposable domain or any subdomain of one (x.mailinator.com)
const isDisposableDomain = (domain) => {
  const parts = String(domain).toLowerCase().split('.');
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (DISPOSABLE_DOMAINS.has(parts.slice(i).join('.'))) return true;
  }
  return false;
};

const INVALID = { ok: false, message: 'Please enter a valid email address' };

// Offline checks only (no network). Returns { ok, message? }.
const checkEmailRules = (email) => {
  const value = String(email || '').trim().toLowerCase();

  if (value.length > 254 || !EMAIL_FORMAT.test(value)) return INVALID;

  const at = value.lastIndexOf('@');
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);

  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return INVALID;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return INVALID;

  const tld = domain.split('.').pop();
  if (RESERVED_TLDS.has(tld) || RESERVED_DOMAINS.has(domain)) {
    return { ok: false, message: 'Please use a real email address that you can open' };
  }
  if (isDisposableDomain(domain)) {
    return { ok: false, message: 'Disposable email addresses are not allowed. Please use your real email address.' };
  }
  return { ok: true };
};

const NOT_FOUND_CODES = ['ENOTFOUND', 'ENODATA'];

// Can this domain receive mail at all? True if it has an MX record, or an A
// record (mail servers fall back to it). If DNS itself is unreachable or slow,
// the answer is "yes": a DNS outage must never stop a real person registering.
const domainCanReceiveEmail = async (domain, { resolver = dns, timeoutMs = 3000 } = {}) => {
  const withTimeout = (promise) => {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error('DNS timeout'), { code: 'ETIMEOUT' })), timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  };

  try {
    const records = await withTimeout(resolver.resolveMx(domain));
    if (records && records.length > 0) return true;
  } catch (error) {
    if (!NOT_FOUND_CODES.includes(error.code)) return true; // timeout or DNS outage: fail open
  }

  try {
    const addresses = await withTimeout(resolver.resolve4(domain));
    return addresses.length > 0;
  } catch (error) {
    return !NOT_FOUND_CODES.includes(error.code);
  }
};

// The full check used at registration: offline rules first, then DNS
const checkEmail = async (email, options) => {
  const rules = checkEmailRules(email);
  if (!rules.ok) return rules;

  const domain = String(email).trim().toLowerCase().split('@').pop();
  if (!(await domainCanReceiveEmail(domain, options))) {
    return { ok: false, message: 'That email domain does not exist or cannot receive mail. Please check the spelling.' };
  }
  return { ok: true };
};

module.exports = { checkEmailRules, domainCanReceiveEmail, checkEmail, isDisposableDomain };
