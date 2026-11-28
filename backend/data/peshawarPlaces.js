// data/peshawarPlaces.js
// The single backend source of truth for Peshawar localities and Zu Peshawar
// (BRT) stations, and for which locality each station serves.
//
// frontend/src/data/peshawarData.js holds a copy for the dropdowns. A test
// (test/placesSync.test.js) fails if the two copies ever disagree.
//
// Sources: station names follow public listings of the Zu Peshawar corridor
// (east to west, Chamkani to Karkhano) plus stops that were already in this
// project. The station-to-locality links are approximate ("which locality is
// this station in or beside"). Please check them against the real map, and fix
// any entry here AND in the frontend copy.

const PESHAWAR_AREAS = [
  'Hayatabad',
  'University Road',
  'Saddar',
  'Gulberg',
  'Tehkal',
  'Chamkani',
  'Warsak Road',
  'Pajjagi Road',
  'Faqirabad',
  'Board Bazaar',
  'Regi Model Town',
  'Charsadda Road',
  'Ring Road',
  'Danishabad',
  'Karkhano Market',
  // Localities along the BRT corridor (added so stations can be tied to a place)
  'Sethi Town',
  'Sikandar Town',
  'Gulbahar',
  'Hashtnagri',
  'Bala Hissar',
  'Khyber Bazaar',
  'Dabgari Gardens'
];

// Station -> the locality it serves (null where it does not clearly belong to one)
const BRT_STATION_AREAS = {
  // East end, GT Road
  'Chamkani': 'Chamkani',
  'Chughal Pura': 'Chamkani',
  'Zareef Memorial School': 'Sethi Town',
  'Sethi Town': 'Sethi Town',
  'Sikandar Town': 'Sikandar Town',
  'Gulbahar': 'Gulbahar',
  'Hashtnagri': 'Hashtnagri',
  // City centre
  'Bala Hissar Fort': 'Bala Hissar',
  'Hospital Road': null,
  'Khyber Bazaar': 'Khyber Bazaar',
  'Soekarno Square': null,
  'Dabgari Gardens': 'Dabgari Gardens',
  'Malik Saad Shaheed': null,
  'Bacha Khan Chowk': 'Charsadda Road',
  'Firdous': null,
  // Cantonment / Saddar
  'Peshawar Railway Station': 'Saddar',
  'State Bank of Pakistan': 'Saddar',
  'Saddar Bazaar': 'Saddar',
  'Mall Road': 'Saddar',
  'Khyber Road Airport': 'Saddar',
  'Gora Qabristan': 'Saddar',
  // University belt
  'Tehkal': 'Tehkal',
  'Tambuwaan': 'Tehkal',
  'Abdara Road': 'University Road',
  'University Town': 'University Road',
  'University of Peshawar': 'University Road',
  'Khyber Teaching Hospital (KTH)': 'University Road',
  'Islamia College': 'University Road',
  // West end, Hayatabad and Karkhano
  'Board Bazaar': 'Board Bazaar',
  'Hayatabad Model School': 'Hayatabad',
  'Tatara Park': 'Hayatabad',
  'PDA Hayatabad': 'Hayatabad',
  'Cancer Hospital': 'Hayatabad',
  'Karkhano Market': 'Karkhano Market'
};

// The stations offered in dropdowns, in order along the corridor
const BRT_STATIONS = Object.keys(BRT_STATION_AREAS);

// Older values that existing accounts may already hold. They stay valid so no
// saved profile breaks, but they are not offered to new users.
const LEGACY_BRT_STATIONS = ['Hayatabad'];

const stationsForArea = (area) => BRT_STATIONS.filter((station) => BRT_STATION_AREAS[station] === area);

module.exports = {
  PESHAWAR_AREAS,
  BRT_STATION_AREAS,
  BRT_STATIONS,
  LEGACY_BRT_STATIONS,
  stationsForArea
};
