// utils/matchingRules.js
// The pure (database-free) rules behind donor matching, kept separate from
// donorMatching.js so they can be unit-tested without a database.
//
// Matching donors are ranked by a trust/relevance score (highest first):
//   - CNIC verified ........ +40
//   - Same area ............ +25
//   - Exact blood group .... +20  (preferred over a merely compatible group)
//   - Has donated before ... +15

// Which donor blood groups can give to each patient blood group (red cell compatibility)
const COMPATIBLE_DONORS = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-']
};

// How many donors to notify at most per request
const MAX_NOTIFIED = parseInt(process.env.MAX_NOTIFIED_DONORS, 10) || 30;

// Used only when the request has no area of its own.
// Verify these against the real hospital locations.
const HOSPITAL_AREA = {
  'Hayatabad Medical Complex (HMC)': 'Hayatabad',
  'Rehman Medical Institute (RMI)': 'Hayatabad',
  'Khyber Teaching Hospital (KTH)': 'University Road'
};

const SCORE_WEIGHTS = { verified: 40, sameArea: 25, exactGroup: 20, donatedBefore: 15 };

const scoreDonor = (donor, request, targetArea) => {
  let score = 0;
  if (donor.isVerified) score += SCORE_WEIGHTS.verified;
  if (targetArea && donor.area === targetArea) score += SCORE_WEIGHTS.sameArea;
  if (donor.bloodGroup === request.requiredBloodGroup) score += SCORE_WEIGHTS.exactGroup;
  if (donor.lastDonationDate) score += SCORE_WEIGHTS.donatedBefore;
  return score;
};

// The request's own area wins; otherwise infer it from the hospital when known
const resolveTargetArea = (request) => request.area || HOSPITAL_AREA[request.hospital] || null;

module.exports = {
  COMPATIBLE_DONORS,
  MAX_NOTIFIED,
  HOSPITAL_AREA,
  SCORE_WEIGHTS,
  scoreDonor,
  resolveTargetArea
};
