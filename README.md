# Smart Blood Donation System (SBDS) for Peshawar

A web application that helps patients and their families in Peshawar find blood donors quickly.
Donors register with their blood group, area and availability. Anyone can post an emergency
request, and the system automatically alerts the most suitable donors.

Developed as a BS Computer Science final year project, University of Peshawar.

Live demo: add your deployed frontend address here.

## Features

- **Private application** - only the landing pages (home, about, contact, how it works, privacy, terms) and the login, register and password-reset pages are public. Everything else, in the website and in the API, needs an account
- **Donor directory** - search by name, blood group, area or BRT station
- **Emergency board** - logged-in users post urgent requests, each linked to their account; requests close automatically after their deadline
- **Smart matching** - blood-group compatibility, availability and a 90-day donation waiting period, then a ranking score (verified +40, same area +25, exact group +20, donated before +15); the top 30 donors are alerted
- **Donation history** - donors record when they gave blood; they are hidden and not alerted during the waiting period
- **CNIC Verified badge** - set by an administrator; the CNIC itself is never shown to other users
- **WhatsApp contact** - pre-filled click-to-chat links; a "recent contacts" list is kept only in the user's own browser
- **Accounts** - register, login, profile, change password (logs out other devices), password reset by email, delete account
- **Administrator panel** - donor management, verification queue, all emergency requests, reports with charts, contact-message inbox
- **Security** - bcrypt password hashing, JWT sessions, role-based access, rate limiting, security headers, input validation
- **Local focus** - 15 Peshawar areas, 9 Zu Peshawar BRT stations, 5 major hospitals

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Security | bcryptjs, jsonwebtoken, helmet, express-rate-limit |
| Email | Nodemailer (SMTP), used for password reset |
| Hosting | Vercel (frontend and serverless backend) |

## Project structure

```
backend/    Express API: config, models, controllers, routes, middleware, utils, scripts, test
frontend/   React app: src/pages, components, api, context, data, utils
```

## Running it locally

You need Node.js 18 or newer and a free MongoDB Atlas database.

**1. Backend**

```
cd backend
npm install
copy .env.example .env        (macOS/Linux: cp .env.example .env)
```

Open `.env` and set `MONGO_URI` and `JWT_SECRET`. Then:

```
npm run dev
```

The API runs on http://localhost:5000. Check http://localhost:5000/api/health.

**2. Frontend** (in a second terminal)

```
cd frontend
npm install
copy .env.example .env        (macOS/Linux: cp .env.example .env)
npm run dev
```

Open http://localhost:5173.

## Useful commands (run inside `backend`)

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests |
| `npm run seed` | Creates clearly fake demo donors, recipients and requests |
| `npm run seed:clear` | Removes only the demo data |
| `node scripts/makeAdmin.js you@example.com` | Makes an existing account an administrator |
| `node scripts/resetPassword.js you@example.com NewPass123` | Sets a new password from the server side |

Demo accounts created by `npm run seed` use the email domain `demo.sbds.invalid` and the password
`Demo@12345`. The seed script refuses to run in production.

## Environment variables

Backend (`backend/.env`, see `.env.example` for details):

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string (required) |
| `JWT_SECRET` | Secret used to sign login tokens (required) |
| `JWT_EXPIRES_IN` | Token lifetime, for example `30d` |
| `CLIENT_URL` | Frontend address, used for CORS and in reset-password links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Email for password reset |
| `DONATION_COOLDOWN_DAYS` | Waiting period between donations (default 90) |
| `MAX_NOTIFIED_DONORS` | Donors alerted per request (default 30) |
| `REQUEST_MAX_AGE_DAYS` | Days before a request with no deadline expires (default 7) |

Frontend (`frontend/.env`):

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend API address, ending in `/api` |
| `VITE_SUPPORT_EMAIL`, `VITE_SUPPORT_PHONE` | Optional contact details shown to visitors |

Never commit a real `.env` file. Both `.gitignore` files already exclude it.

## Deploying on Vercel

Create two Vercel projects from the same repository: one with the root directory set to `backend`
and one set to `frontend`. Add the backend environment variables in the backend project, and set
`VITE_API_URL` in the frontend project. Set the backend's `CLIENT_URL` to the frontend address and
`NODE_ENV` to `production`.

## Known limitations

- CNIC verification is manual. It is not checked against a national database.
- Alerts appear inside the app and refresh about once a minute. There is no SMS or push delivery yet.
- Eligibility checks only availability and the waiting period. The system is not medical screening.
- Rate limits are counted per server instance on serverless hosting.
