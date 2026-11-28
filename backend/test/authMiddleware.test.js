// test/authMiddleware.test.js
// Who is allowed through the login guard and the admin guard.
// The database and the JWT library are replaced with simple fakes, so these
// tests check the middleware's own decisions and need no running database.

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

const secondsOf = (isoDate) => Math.floor(new Date(isoDate).getTime() / 1000);

// --- Fakes -----------------------------------------------------------------
const TOKENS = {
  good: { id: 'u1', iat: secondsOf('2026-03-01T12:00:00Z') },
  stale: { id: 'u2', iat: secondsOf('2026-03-01T10:00:00Z') }, // issued before the password change
  ghost: { id: 'nobody', iat: secondsOf('2026-03-01T12:00:00Z') } // user was deleted
};
const USERS = {
  u1: { _id: 'u1', fullName: 'Valid User', isAdmin: false, passwordChangedAt: new Date('2026-03-01T11:00:00Z') },
  u2: { _id: 'u2', fullName: 'Changed Password', isAdmin: false, passwordChangedAt: new Date('2026-03-01T11:00:00Z') }
};

const fakeJwt = {
  verify(token) {
    if (!TOKENS[token]) throw new Error('jwt malformed');
    return TOKENS[token];
  }
};
const fakeUserModel = {
  findById(id) {
    return { select: async () => USERS[id] || null };
  }
};

// Load the middleware once with the fakes in place, then restore normal loading
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'jsonwebtoken') return fakeJwt;
  if (request === '../models/User') return fakeUserModel;
  return originalLoad.call(this, request, ...rest);
};
const { protect, adminOnly } = require('../middleware/authMiddleware');
Module._load = originalLoad;

// --- Helpers ---------------------------------------------------------------
const makeRes = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  }
});

const call = async (middleware, req) => {
  const res = makeRes();
  let nextCalled = false;
  await middleware(req, res, () => {
    nextCalled = true;
  });
  return { res, nextCalled };
};

// The middleware logs a line for every rejected token; keep the test output clean
const quietly = async (fn) => {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
};

// --- protect ---------------------------------------------------------------
test('protect: a request with no token is rejected', async () => {
  const { res, nextCalled } = await call(protect, { headers: {} });
  assert.equal(res.statusCode, 401);
  assert.match(res.body.message, /no token/i);
  assert.equal(nextCalled, false);
});

test('protect: a malformed token is rejected and marked as an invalid session', async () => {
  const { res, nextCalled } = await quietly(() =>
    call(protect, { headers: { authorization: 'Bearer not-a-real-token' } })
  );
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'TOKEN_INVALID');
  assert.equal(nextCalled, false);
});

test('protect: a valid token lets the request through and attaches the user', async () => {
  const req = { headers: { authorization: 'Bearer good' } };
  const { res, nextCalled } = await call(protect, req);
  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
  assert.equal(req.user.fullName, 'Valid User');
});

test('protect: a token for a deleted user is rejected', async () => {
  const { res, nextCalled } = await call(protect, { headers: { authorization: 'Bearer ghost' } });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'TOKEN_INVALID');
  assert.equal(nextCalled, false);
});

test('protect: a token issued before a password change is rejected', async () => {
  const { res, nextCalled } = await call(protect, { headers: { authorization: 'Bearer stale' } });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'TOKEN_INVALID');
  assert.match(res.body.message, /password was changed/i);
  assert.equal(nextCalled, false);
});

// --- adminOnly -------------------------------------------------------------
test('adminOnly: an administrator is allowed through', async () => {
  const { res, nextCalled } = await call(adminOnly, { user: { isAdmin: true } });
  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
});

test('adminOnly: a normal user is refused with 403', async () => {
  const { res, nextCalled } = await call(adminOnly, { user: { isAdmin: false } });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});

test('adminOnly: a request with no user at all is refused with 403', async () => {
  const { res, nextCalled } = await call(adminOnly, {});
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
