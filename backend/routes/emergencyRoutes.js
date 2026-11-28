// routes/emergencyRoutes.js
// The emergency board is part of the private application: every route needs a
// logged-in user, so each request is linked to a real account.
const express = require('express');
const router = express.Router();
const {
  createEmergencyRequest,
  getEmergencyRequests,
  updateRequestStatus
} = require('../controllers/emergencyController');
const { protect } = require('../middleware/authMiddleware');
const { emergencyLimiter } = require('../middleware/rateLimiters');

router.post('/', protect, emergencyLimiter, createEmergencyRequest);
router.get('/', protect, getEmergencyRequests);
router.patch('/:id/status', protect, updateRequestStatus);

module.exports = router;
