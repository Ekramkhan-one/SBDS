// src/data/peshawarData.js
// Static datasets for Peshawar-specific dropdowns across the app.
// Kept in one file so adding areas, stations or hospitals only happens here.
//
// The localities and stations below are a COPY of backend/data/peshawarPlaces.js.
// A backend test fails if the two copies ever disagree, so change both together.

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const PESHAWAR_AREAS = [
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

// Zu Peshawar BRT stations, in order along the corridor (east to west), each
// linked to the locality it serves (null where it does not clearly belong to one).
// The links are approximate: please check them against the real map.
export const BRT_STATION_AREAS = {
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

export const BRT_STATIONS = Object.keys(BRT_STATION_AREAS);

// Stations that serve a given locality (empty when none does)
export const stationsForArea = (area) =>
  BRT_STATIONS.filter((station) => BRT_STATION_AREAS[station] === area);

// What to show in a dropdown: the station, plus its locality when that differs
// from the station's own name, e.g. "Tambuwaan - Tehkal".
export const stationLabel = (station) => {
  const area = BRT_STATION_AREAS[station];
  return area && area !== station ? `${station} - ${area}` : station;
};

// Must stay in sync with backend/models/EmergencyRequest.js HOSPITALS list
export const HOSPITALS = [
  'Lady Reading Hospital (LRH)',
  'Khyber Teaching Hospital (KTH)',
  'Hayatabad Medical Complex (HMC)',
  'Rehman Medical Institute (RMI)',
  'Northwest General Hospital',
  'Other'
];

export const URGENCY_LEVELS = ['Critical', 'High', 'Moderate'];
