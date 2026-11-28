// test/matchingRules.test.js
// The blood compatibility table and the donor scoring rules.
// These are the rules a medical reviewer would want to check, so they are
// tested against known facts about blood transfusion, not against themselves.

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  COMPATIBLE_DONORS,
  SCORE_WEIGHTS,
  scoreDonor,
  resolveTargetArea
} = require('../utils/matchingRules');

const ALL_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

test('the table covers all eight blood groups', () => {
  assert.deepEqual(Object.keys(COMPATIBLE_DONORS).sort(), [...ALL_GROUPS].sort());
});

test('every patient can receive their own blood group', () => {
  ALL_GROUPS.forEach((group) => {
    assert.ok(COMPATIBLE_DONORS[group].includes(group), `${group} should accept ${group}`);
  });
});

test('O- is the universal donor: it is accepted by every patient', () => {
  ALL_GROUPS.forEach((group) => {
    assert.ok(COMPATIBLE_DONORS[group].includes('O-'), `${group} should accept O-`);
  });
});

test('AB+ is the universal recipient: it accepts all eight groups', () => {
  assert.deepEqual([...COMPATIBLE_DONORS['AB+']].sort(), [...ALL_GROUPS].sort());
});

test('an Rh-negative patient is never matched with an Rh-positive donor', () => {
  ALL_GROUPS.filter((g) => g.endsWith('-')).forEach((patient) => {
    COMPATIBLE_DONORS[patient].forEach((donor) => {
      assert.ok(donor.endsWith('-'), `${patient} must not receive ${donor}`);
    });
  });
});

test('a patient never receives a donor group carrying an antigen they lack', () => {
  // ABO antigens: "AB" carries A and B, "O" carries none
  const abo = (group) => {
    const base = group.replace(/[+-]$/, '');
    return base === 'O' ? [] : base.split('');
  };
  ALL_GROUPS.forEach((patient) => {
    COMPATIBLE_DONORS[patient].forEach((donor) => {
      abo(donor).forEach((antigen) => {
        assert.ok(abo(patient).includes(antigen), `${patient} must not receive ${donor}`);
      });
    });
  });
});

test('a fully matching donor scores 100 points', () => {
  const donor = { isVerified: true, area: 'Saddar', bloodGroup: 'O+', lastDonationDate: new Date() };
  const request = { requiredBloodGroup: 'O+' };
  assert.equal(scoreDonor(donor, request, 'Saddar'), 100);
});

test('an unverified, distant donor with a compatible group and no history scores 0', () => {
  const donor = { isVerified: false, area: 'Ring Road', bloodGroup: 'O-', lastDonationDate: null };
  const request = { requiredBloodGroup: 'A+' };
  assert.equal(scoreDonor(donor, request, 'Saddar'), 0);
});

test('verification outranks living nearby', () => {
  const request = { requiredBloodGroup: 'A+' };
  const verifiedFar = { isVerified: true, area: 'Ring Road', bloodGroup: 'O+', lastDonationDate: null };
  const unverifiedNear = { isVerified: false, area: 'Saddar', bloodGroup: 'O+', lastDonationDate: null };
  assert.ok(scoreDonor(verifiedFar, request, 'Saddar') > scoreDonor(unverifiedNear, request, 'Saddar'));
  assert.equal(SCORE_WEIGHTS.verified, 40);
});

test('an exact blood group is preferred over a merely compatible one', () => {
  const request = { requiredBloodGroup: 'A+' };
  const exact = { isVerified: false, area: 'x', bloodGroup: 'A+', lastDonationDate: null };
  const compatible = { isVerified: false, area: 'x', bloodGroup: 'O+', lastDonationDate: null };
  assert.ok(scoreDonor(exact, request, null) > scoreDonor(compatible, request, null));
});

test('the request area wins over the hospital when choosing the target area', () => {
  assert.equal(resolveTargetArea({ area: 'Saddar', hospital: 'Hayatabad Medical Complex (HMC)' }), 'Saddar');
});

test('the target area is inferred from a known hospital when the request has none', () => {
  assert.equal(resolveTargetArea({ area: null, hospital: 'Hayatabad Medical Complex (HMC)' }), 'Hayatabad');
});

test('the target area is null for an unknown hospital', () => {
  assert.equal(resolveTargetArea({ area: null, hospital: 'Other' }), null);
});
