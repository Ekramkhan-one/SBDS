// src/data/siteInfo.js
// Public details about the service, used by the footer, Help, Contact and
// legal pages. Contact details are read from frontend/.env so that real values
// are set in ONE place and nothing fake is ever shown to visitors.
// If a value is not set, the pages simply leave that line out.
//
//   VITE_SUPPORT_EMAIL=someone@example.com
//   VITE_SUPPORT_PHONE=03XXXXXXXXX

export const SITE = {
  name: 'Smart Blood Donation System',
  fullName: 'Smart Blood Donation System for Peshawar',
  location: 'Peshawar, Khyber Pakhtunkhwa, Pakistan',
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL || '').trim(),
  supportPhone: (import.meta.env.VITE_SUPPORT_PHONE || '').trim(),
  // Update this date whenever the Privacy Policy or Terms are changed
  legalUpdated: '14 November 2026'
};
