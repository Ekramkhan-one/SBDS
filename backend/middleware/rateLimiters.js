// middleware/rateLimiters.js
// Request limits that protect the API from brute-force and spam.
// Limits are per client IP address. Messages use the same { message } shape as
// every other error, so the frontend shows them without special handling.
//
// Note: on serverless hosting each server instance counts separately, so these
// limits are a strong deterrent rather than a perfect guarantee.

const rateLimit = require('express-rate-limit');

const makeLimiter = ({ minutes, limit, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: { message }
  });

module.exports = {
  // Every /api request: a generous ceiling against floods
  apiLimiter: makeLimiter({
    minutes: 15,
    limit: 300,
    message: 'Too many requests. Please wait a few minutes and try again.'
  }),

  // Login, register, change password, delete account: only FAILED attempts
  // count, so normal use is never blocked but password guessing is
  authLimiter: makeLimiter({
    minutes: 15,
    limit: 20,
    skipSuccessfulRequests: true,
    message: 'Too many failed attempts. Please try again in 15 minutes.'
  }),

  // Forgot password: stops inbox flooding
  passwordResetLimiter: makeLimiter({
    minutes: 60,
    limit: 5,
    message: 'Too many password reset requests. Please try again in an hour.'
  }),

  // Public contact form: stops spam
  contactLimiter: makeLimiter({
    minutes: 60,
    limit: 5,
    message: 'You have sent several messages already. Please try again later.'
  }),

  // Anonymous emergency posts each notify up to 30 donors, so they are limited
  emergencyLimiter: makeLimiter({
    minutes: 60,
    limit: 10,
    message: 'Too many emergency requests from this connection. Please try again later.'
  })
};
