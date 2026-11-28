// server.js
// Entry point for the Smart Blood Donation System API.
// Works in two modes:
//   1. Locally / on a normal host: `node server.js` starts an HTTP server.
//   2. On Vercel (serverless): api/index.js imports this file and uses the
//      exported Express app directly - no app.listen() is called.

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// Load environment variables from .env before anything else touches process.env
dotenv.config();

const { apiLimiter } = require('./middleware/rateLimiters');

const app = express();

// Vercel (and most hosts) put one proxy in front of the app. Trusting it lets
// the rate limiter see each visitor's real IP instead of the proxy's.
app.set('trust proxy', 1);

// --- Global Middleware ---

// Standard security headers (disables X-Powered-By, adds nosniff, etc.).
// cross-origin is required because the React app is served from another origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// In production only the configured frontend may call the API from a browser.
// CLIENT_URL can hold several comma-separated addresses; trailing slashes are
// stripped because browsers send the Origin header without one.
// In development all origins are allowed for convenience.
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin))
        : '*'
  })
);

app.use(express.json({ limit: '10kb' })); // parse JSON request bodies (small: no uploads here)

// Overall request ceiling for the whole API (stricter limits sit on specific
// routes). It runs before the database step so floods are rejected cheaply.
app.use('/api', apiLimiter);

// Make sure MongoDB is connected before handling any request.
// The connection is cached, so this is only slow on the first request
// (a cold start on serverless hosts).
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    res.status(503).json({ message: 'Database connection failed' });
  }
});

// --- Routes ---
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/donors', require('./routes/donorRoutes'));
app.use('/api/emergency', require('./routes/emergencyRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/contact', require('./routes/contactRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));

// Simple health check route - useful for confirming the API is alive
// after deploying
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'SBDS API is running' });
});

// --- 404 handler for unmatched routes ---
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// --- Global error handler (catches anything thrown/passed to next()) ---
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Oversized or malformed JSON bodies are the client's mistake, not a server fault
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request is too large' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

// Only start a listening server when run directly (npm start / npm run dev).
// When imported by Vercel, this block is skipped.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;

  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      });
    })
    .catch(() => {
      // The app is useless without the DB locally, so fail fast and loud
      process.exit(1);
    });
}

module.exports = app;
