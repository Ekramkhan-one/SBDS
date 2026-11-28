// controllers/donorController.js
// Donor directory, search/filtering, availability toggle, and admin verification.

const User = require('../models/User');
const { DAY_MS, eligibleClause, nextEligibleDate } = require('../utils/eligibility');
const { cleanString, isValidFilter, parsePagination } = require('../utils/sanitize');

const { BLOOD_GROUPS, PESHAWAR_AREAS, BRT_STATIONS } = User;

// @desc    Get donors with optional filters (blood group, area)
// @route   GET /api/donors?bloodGroup=A+&area=Hayatabad
// @access  Private (logged-in users only - the listing includes phone numbers)
const getDonors = async (req, res) => {
  try {
    const { verifiedOnly } = req.query;

    // Query values come from the URL, so make sure they are plain strings and
    // (for the dropdown filters) one of the allowed values. This blocks operator
    // tricks such as ?bloodGroup[$ne]=x from reaching the database query.
    const bloodGroup = cleanString(req.query.bloodGroup);
    const area = cleanString(req.query.area);
    const brtStation = cleanString(req.query.brtStation);
    const q = cleanString(req.query.q);

    if (
      !isValidFilter(bloodGroup, BLOOD_GROUPS) ||
      !isValidFilter(area, PESHAWAR_AREAS) ||
      !isValidFilter(brtStation, BRT_STATIONS) ||
      q === null
    ) {
      return res.status(400).json({ message: 'Invalid search filter' });
    }

    // Build a dynamic filter object based on which query params were sent.
    // Always restrict to role: 'donor', Available status, and donors who are
    // not in their post-donation waiting period, since a "directory" should
    // show people who can actually donate right now. The eligibility clause is
    // wrapped in $and so it cannot clash with the free-text $or search below.
    const filter = {
      role: 'donor',
      availabilityStatus: 'Available',
      $and: [eligibleClause()]
    };

    if (bloodGroup) {
      filter.bloodGroup = bloodGroup;
    }

    if (area) {
      filter.area = area;
    }

    if (brtStation) {
      filter.preferredBrtStation = brtStation;
    }

    if (verifiedOnly === 'true') {
      filter.isVerified = true;
    }

    // Free-text search (e.g. from the top-bar search box): matches a typed
    // word like "O+", "Hayatabad" or a donor's name against several fields
    // at once, so the person doesn't need to know which dropdown it belongs in.
    if (q) {
      // Escape regex special characters so a search like "A+" is treated literally
      const safeQuery = q.slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(safeQuery, 'i');
      filter.$or = [
        { fullName: pattern },
        { bloodGroup: pattern },
        { area: pattern },
        { preferredBrtStation: pattern }
      ];
    }

    // Never return password/cnicNumber in a public listing - CNIC is sensitive PII,
    // only needed internally for admin verification, not shown to other users.
    // The list is paged (12 donors by default, never more than 50) so the page
    // stays fast however many donors register. _id is a final tie-breaker so
    // donors never jump between pages.
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });

    const [donors, total] = await Promise.all([
      User.find(filter)
        .select('-password -cnicNumber')
        .sort({ isVerified: -1, createdAt: -1, _id: -1 }) // verified donors surface first
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter)
    ]);

    res.status(200).json({
      count: donors.length,
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
      donors
    });
  } catch (error) {
    console.error('Get donors error:', error.message);
    res.status(500).json({ message: 'Server error fetching donors' });
  }
};

// @desc    Get a single donor's profile
// @route   GET /api/donors/:id
// @access  Private
const getDonorById = async (req, res) => {
  try {
    const donor = await User.findOne({ _id: req.params.id, role: 'donor' }).select(
      '-password -cnicNumber'
    );

    if (!donor) {
      return res.status(404).json({ message: 'Donor not found' });
    }

    res.status(200).json(donor);
  } catch (error) {
    // Handles malformed ObjectId gracefully instead of a raw 500 crash
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid donor ID' });
    }
    console.error('Get donor by id error:', error.message);
    res.status(500).json({ message: 'Server error fetching donor' });
  }
};

// @desc    Toggle logged-in donor's own availability status
// @route   PATCH /api/donors/availability
// @access  Private (donor only)
const toggleAvailability = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can toggle availability' });
    }

    // Flip current status rather than requiring the client to send the new value -
    // avoids a race condition where the client's idea of "current status" is stale
    req.user.availabilityStatus =
      req.user.availabilityStatus === 'Available' ? 'Not Available' : 'Available';

    await req.user.save();

    res.status(200).json({
      message: 'Availability updated',
      availabilityStatus: req.user.availabilityStatus
    });
  } catch (error) {
    console.error('Toggle availability error:', error.message);
    res.status(500).json({ message: 'Server error updating availability' });
  }
};

// @desc    Record that the logged-in donor has given blood (starts the waiting period)
// @route   PATCH /api/donors/donated
// @access  Private (donor only)
// Body (optional): { donationDate: 'YYYY-MM-DD' } - defaults to now
const markDonated = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can record a donation' });
    }

    let donationDate = new Date();

    if (req.body && req.body.donationDate) {
      donationDate = new Date(req.body.donationDate);

      if (Number.isNaN(donationDate.getTime())) {
        return res.status(400).json({ message: 'Please provide a valid donation date' });
      }
      // One minute of tolerance for clock differences between devices
      if (donationDate.getTime() > Date.now() + 60 * 1000) {
        return res.status(400).json({ message: 'The donation date cannot be in the future' });
      }
      if (donationDate.getTime() < Date.now() - 365 * DAY_MS) {
        return res.status(400).json({ message: 'The donation date must be within the last year' });
      }
    }

    req.user.lastDonationDate = donationDate;
    await req.user.save();

    res.status(200).json({
      message: 'Thank you for donating! Your waiting period has started.',
      lastDonationDate: req.user.lastDonationDate,
      nextEligibleDate: nextEligibleDate(req.user.lastDonationDate)
    });
  } catch (error) {
    console.error('Mark donated error:', error.message);
    res.status(500).json({ message: 'Server error recording donation' });
  }
};

// @desc    Undo a donation recorded by mistake
// @route   DELETE /api/donors/donated
// @access  Private (donor only)
const undoDonation = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can change donation records' });
    }

    req.user.lastDonationDate = null;
    await req.user.save();

    res.status(200).json({
      message: 'Donation record removed',
      lastDonationDate: null,
      nextEligibleDate: null
    });
  } catch (error) {
    console.error('Undo donation error:', error.message);
    res.status(500).json({ message: 'Server error updating donation record' });
  }
};

// @desc    Admin: verify a donor's CNIC (issues the "Verified" badge)
// @route   PATCH /api/donors/:id/verify
// @access  Private/Admin
const verifyDonor = async (req, res) => {
  try {
    // Only donor accounts can carry the verified badge
    const donor = await User.findOne({ _id: req.params.id, role: 'donor' });

    if (!donor) {
      return res.status(404).json({ message: 'Donor not found' });
    }

    donor.isVerified = true;
    await donor.save();

    res.status(200).json({ message: `${donor.fullName} has been verified`, isVerified: true });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid donor ID' });
    }
    console.error('Verify donor error:', error.message);
    res.status(500).json({ message: 'Server error verifying donor' });
  }
};

// @desc    Get aggregate stats for the dashboard (totals, availability breakdown)
// @route   GET /api/donors/stats/summary
// @access  Public
const getDashboardStats = async (req, res) => {
  try {
    const [totalDonors, availableCount, verifiedCount, distinctAreas] = await Promise.all([
      User.countDocuments({ role: 'donor' }),
      // "Available" means able to donate now: marked available AND not in the waiting period
      User.countDocuments({ role: 'donor', availabilityStatus: 'Available', ...eligibleClause() }),
      User.countDocuments({ role: 'donor', isVerified: true }),
      User.distinct('area', { role: 'donor' })
    ]);

    const notAvailableCount = totalDonors - availableCount;

    res.status(200).json({
      totalDonors,
      areasCovered: distinctAreas.length,
      verifiedDonors: verifiedCount,
      availability: {
        available: availableCount,
        notAvailable: notAvailableCount
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error.message);
    res.status(500).json({ message: 'Server error fetching dashboard stats' });
  }
};

// @desc    Get most recently registered donors (for "Recent Donors" table)
// @route   GET /api/donors/recent?limit=4
// @access  Private
const getRecentDonors = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 5, 20); // cap at 20 to prevent abuse

    const donors = await User.find({ role: 'donor' })
      .select('-password -cnicNumber')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({ count: donors.length, donors });
  } catch (error) {
    console.error('Get recent donors error:', error.message);
    res.status(500).json({ message: 'Server error fetching recent donors' });
  }
};

module.exports = {
  getDonors,
  getDonorById,
  toggleAvailability,
  markDonated,
  undoDonation,
  verifyDonor,
  getDashboardStats,
  getRecentDonors
};
