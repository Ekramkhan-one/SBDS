# SBDS Backend (API)

Node.js and Express REST API for the Smart Blood Donation System, using MongoDB through Mongoose.
For setup instructions and environment variables, see the README in the project root.

```
config/        database connection (cached, for serverless hosting)
models/        User, EmergencyRequest, Notification, ContactMessage, Station
controllers/   business logic
routes/        URL to controller mapping
middleware/    authMiddleware (protect, adminOnly), optionalAuth, rateLimiters
utils/         matching rules, eligibility (cooldown), notifications, expiry, mailer, tokens
scripts/       makeAdmin, resetPassword, seedDemoData
test/          automated tests (npm test)
api/index.js   entry point used by Vercel
```

## Endpoints

Access: **Public** = anyone, **Private** = logged-in user, **Admin** = logged-in administrator.
Only six routes are public (register, login, forgot password, reset password, the totals shown on
the landing page, and the contact form); every other route needs a login. A test enforces this.
Errors are always `{ "message": "..." }`.

### Auth - `/api/auth`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/register` | Public | Create an account (donor or recipient) |
| POST | `/login` | Public | Log in and receive a token |
| POST | `/forgot-password` | Public | Email a reset link (same reply whether or not the account exists) |
| POST | `/reset-password/:token` | Public | Set a new password using the emailed token |
| GET | `/me` | Private | Current user |
| PATCH | `/profile` | Private | Update own profile |
| PATCH | `/change-password` | Private | Change password; returns a fresh token and logs out other devices |
| DELETE | `/me` | Private | Delete own account (needs the password) |

### Donors - `/api/donors`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/stats/summary` | Public | Totals only, no personal data |
| GET | `/` | Private | Search available, eligible donors |
| GET | `/recent` | Private | Recently registered donors |
| GET | `/:id` | Private | One donor |
| PATCH | `/availability` | Private | Toggle own availability |
| PATCH | `/donated` | Private (donor) | Record a donation; starts the waiting period |
| DELETE | `/donated` | Private (donor) | Undo a recorded donation |
| PATCH | `/:id/verify` | Admin | Award the Verified badge |

### Emergency requests - `/api/emergency`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/` | Private | Post a request; alerts matching donors (limited to 10 per hour per connection) |
| GET | `/` | Private | List requests (expired ones are closed first) |
| PATCH | `/:id/status` | Private | Mark Fulfilled or Expired (poster or admin) |

### Notifications - `/api/notifications` (Private)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Own alerts and unread count |
| PATCH | `/read-all` | Mark all as read |
| PATCH | `/:id/read` | Mark one as read |

### Contact - `/api/contact`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/` | Public | Send a message (limited to 5 per hour per connection) |
| GET | `/` | Admin | List messages |
| PATCH | `/:id/read` | Admin | Mark as read |

### Admin - `/api/admin` (Admin only)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/stats` | Dashboard numbers and verification queue |
| GET, POST | `/donors` | List or create donors |
| PATCH, DELETE | `/donors/:id` | Edit or delete a donor |
| PATCH | `/donors/:id/verify`, `/donors/:id/unverify` | Award or remove the badge |
| GET | `/emergency` | All requests, including closed ones |
| GET | `/reports` | Aggregated data for the charts |

## Rules worth knowing

- **Cooldown:** a donor who has given blood is hidden and not alerted for `DONATION_COOLDOWN_DAYS` (default 90). The rule lives in `utils/eligibility.js`.
- **Matching:** compatibility table and scoring in `utils/matchingRules.js`; the database query in `utils/donorMatching.js`.
- **Expiry:** active requests close one day after their required-by date, or after `REQUEST_MAX_AGE_DAYS` (default 7) if they have none. This runs when requests are read (`utils/expireRequests.js`), because serverless hosting has no background jobs.
- **Sessions:** changing or resetting a password invalidates every older login token.
- **Rate limits:** 300 requests per 15 minutes overall, 20 failed logins per 15 minutes, 5 password-reset requests per hour.

## Tests

```
npm test
```

Uses Node's built-in test runner, so there is nothing extra to install. The tests cover the
compatibility table, scoring, cooldown rule, token freshness, the login and admin guards, the
access policy of every route, and the data validation rules. They need no running database.
