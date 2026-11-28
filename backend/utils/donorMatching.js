// utils/donorMatching.js
// Finds the best donors for an emergency request.
//
// A donor must pass three filters:
//   1. Blood compatibility - their group can safely be given to the patient
//   2. Availability        - marked "Available" on their profile
//   3. Eligibility         - not within the cooldown period after their last donation
//
// Matching donors are then ranked by the score in matchingRules.js.

const User = require('../models/User');
const { eligibleClause, COOLDOWN_DAYS } = require('./eligibility');
const { COMPATIBLE_DONORS, MAX_NOTIFIED, scoreDonor, resolveTargetArea } = require('./matchingRules');

const findMatchingDonors = async (request) => {
  const compatibleGroups = COMPATIBLE_DONORS[request.requiredBloodGroup] || [];
  if (compatibleGroups.length === 0) return [];

  const filter = {
    role: 'donor',
    availabilityStatus: 'Available',
    bloodGroup: { $in: compatibleGroups },
    ...eligibleClause()
  };

  // Never notify the person who posted the request
  if (request.postedBy) filter._id = { $ne: request.postedBy };

  const donors = await User.find(filter).select(
    'fullName email area bloodGroup isVerified lastDonationDate'
  );

  const targetArea = resolveTargetArea(request);

  return donors
    .map((donor) => ({ donor, score: scoreDonor(donor, request, targetArea) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_NOTIFIED)
    .map((entry) => entry.donor);
};

module.exports = { findMatchingDonors, COMPATIBLE_DONORS, COOLDOWN_DAYS };
