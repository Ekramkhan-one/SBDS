// utils/sanitize.js
// Small helpers that make sure values coming from the URL or request body are
// plain strings before they are used in a database query.
//
// Why: Express turns ?bloodGroup[$ne]=x into the object { $ne: 'x' }. If that
// object were put straight into a MongoDB filter it would be treated as a query
// operator instead of text ("NoSQL injection"). Checking the type first stops it.

// Returns the trimmed string, '' when the value was not sent at all, or null
// when the value is not a plain string (for example an injected object/array).
const cleanString = (value) => {
  if (value === undefined) return '';
  return typeof value === 'string' ? value.trim() : null;
};

// A filter is valid when it was left out ('') or is exactly one of the allowed values.
const isValidFilter = (value, allowed) =>
  value === '' || (value !== null && allowed.includes(value));

// True when every listed value is a plain string (used for register/create forms).
const allStrings = (...values) => values.every((v) => typeof v === 'string');

// Reads ?page= and ?limit= safely. Anything that is not a positive whole number
// falls back to the default, and the limit can never exceed maxLimit, so a
// visitor cannot ask the database for the whole collection in one request.
const parsePagination = (query = {}, { defaultLimit = 50, maxLimit = 200 } = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

module.exports = { cleanString, isValidFilter, allStrings, parsePagination };
