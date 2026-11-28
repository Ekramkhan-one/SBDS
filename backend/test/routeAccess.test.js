// test/routeAccess.test.js
// The access policy of the whole API, checked automatically:
//
//   - A visitor who is not logged in may call ONLY the six routes listed below.
//   - Every other route must sit behind the `protect` login guard.
//   - Administrator routes must also sit behind `adminOnly`.
//
// The test reads the real Express routers, so if someone later adds a route and
// forgets the login guard, this test fails and says which route it was.

const test = require('node:test');
const assert = require('node:assert/strict');

const { protect, adminOnly } = require('../middleware/authMiddleware');

// Must match the mount points in server.js
const ROUTERS = {
  '/api/auth': require('../routes/authRoutes'),
  '/api/donors': require('../routes/donorRoutes'),
  '/api/emergency': require('../routes/emergencyRoutes'),
  '/api/admin': require('../routes/adminRoutes'),
  '/api/contact': require('../routes/contactRoutes'),
  '/api/notifications': require('../routes/notificationRoutes')
};

// The ONLY routes open to visitors who are not logged in
const PUBLIC_ROUTES = [
  'POST /api/auth/register',
  'POST /api/auth/login',
  'POST /api/auth/forgot-password',
  'POST /api/auth/reset-password/:token',
  'GET /api/donors/stats/summary', // totals only (no personal data), shown on the landing page
  'POST /api/contact' // the public contact form
];

// Routes that need an administrator as well as a login
const ADMIN_ROUTES = [
  'PATCH /api/donors/:id/verify',
  'GET /api/contact',
  'PATCH /api/contact/:id/read'
];

// Walks every router and records, for each route, whether the login guard and
// the admin guard apply. Guards can be attached to a single route
// (router.get('/x', protect, handler)) or to the whole router
// (router.use(protect, adminOnly)), so both forms are detected.
const collectRoutes = () => {
  const routes = [];

  for (const [mount, router] of Object.entries(ROUTERS)) {
    let routerHasProtect = false;
    let routerHasAdminOnly = false;

    for (const layer of router.stack) {
      if (!layer.route) {
        // A router-level middleware: it protects every route declared after it
        if (layer.handle === protect) routerHasProtect = true;
        if (layer.handle === adminOnly) routerHasAdminOnly = true;
        continue;
      }

      const handlers = layer.route.stack.map((item) => item.handle);
      const path = mount + (layer.route.path === '/' ? '' : layer.route.path);

      for (const method of Object.keys(layer.route.methods)) {
        routes.push({
          key: `${method.toUpperCase()} ${path}`,
          protected: routerHasProtect || handlers.includes(protect),
          adminOnly: routerHasAdminOnly || handlers.includes(adminOnly)
        });
      }
    }
  }

  return routes;
};

const ROUTES = collectRoutes();

test('the test found the API routes (guards against a silently empty check)', () => {
  assert.ok(ROUTES.length > 20, `expected more than 20 routes, found ${ROUTES.length}`);
});

test('every route except the six public ones requires a login', () => {
  const unprotected = ROUTES.filter((r) => !r.protected && !PUBLIC_ROUTES.includes(r.key)).map((r) => r.key);
  assert.deepEqual(unprotected, [], `These routes are reachable without logging in: ${unprotected.join(', ')}`);
});

test('every route in the public list really exists (no stale entries)', () => {
  const existing = ROUTES.map((r) => r.key);
  PUBLIC_ROUTES.forEach((key) => assert.ok(existing.includes(key), `${key} is listed as public but does not exist`));
});

test('administrator routes require the administrator guard as well', () => {
  const adminKeys = ROUTES.filter((r) => r.key.includes('/api/admin') || ADMIN_ROUTES.includes(r.key));
  assert.ok(adminKeys.length > 0);
  const missing = adminKeys.filter((r) => !(r.protected && r.adminOnly)).map((r) => r.key);
  assert.deepEqual(missing, [], `These routes are missing the admin guard: ${missing.join(', ')}`);
});
