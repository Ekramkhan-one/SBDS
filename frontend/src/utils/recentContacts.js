// src/utils/recentContacts.js
// "Recent Contacts" history for the Communication page.
//
// Privacy by design: the list is kept ONLY in this browser (localStorage) and
// is never sent to the server, so nobody else can see who you contacted.
// It is stored per user, so two people sharing a device keep separate lists.

const MAX_CONTACTS = 10;
const keyFor = (userId) => `sbds_recent_contacts_${userId}`;

export function getRecentContacts(userId) {
  if (!userId) return [];
  try {
    const list = JSON.parse(localStorage.getItem(keyFor(userId)) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// Remembers the donor most recently contacted; a repeat contact moves to the top
export function addRecentContact(userId, donor) {
  if (!userId || !donor?._id) return;
  const entry = {
    _id: donor._id,
    fullName: donor.fullName,
    bloodGroup: donor.bloodGroup,
    area: donor.area,
    phoneNumber: donor.phoneNumber,
    contactedAt: new Date().toISOString()
  };
  const rest = getRecentContacts(userId).filter((item) => item._id !== entry._id);
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify([entry, ...rest].slice(0, MAX_CONTACTS)));
  } catch {
    // Storage full or blocked: the feature simply does nothing, nothing breaks
  }
}

export function clearRecentContacts(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(keyFor(userId));
  } catch {
    // ignore
  }
}
