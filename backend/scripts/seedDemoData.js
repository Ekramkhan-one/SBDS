// scripts/seedDemoData.js
// Fills the database with clearly fake demo data so the system can be shown
// properly (search results, matching, notifications, reports).
//
//   npm run seed          create (or refresh) the demo data
//   npm run seed:clear    remove ONLY the demo data
//
// Safety:
//   - Demo users all have an email ending in @demo.sbds.invalid (a reserved,
//     undeliverable domain), fake phone numbers and fake CNICs, so they can
//     never be mistaken for real people and are easy to remove.
//   - Demo emergency requests are marked with [DEMO] in their notes.
//   - Real accounts and real requests are never modified or deleted.
//   - Refuses to run when NODE_ENV=production unless --force is given.
//
// Every demo account has the password:  Demo@12345

const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const EmergencyRequest = require('../models/EmergencyRequest');
const Notification = require('../models/Notification');
const { notifyMatchingDonors } = require('../utils/notifyDonors');
const { PESHAWAR_AREAS, BRT_STATIONS } = User;

const DEMO_EMAIL_DOMAIN = 'demo.sbds.invalid';
const DEMO_EMAIL_PATTERN = new RegExp(`@${DEMO_EMAIL_DOMAIN.replace(/\./g, '\\.')}$`);
const DEMO_NOTE = '[DEMO]';
const DEMO_PASSWORD = 'Demo@12345';
const DAY_MS = 24 * 60 * 60 * 1000;

const args = process.argv.slice(2);
const wantClear = args.includes('--clear');
const force = args.includes('--force');

// Fictional people: first name, family name, blood group
const PEOPLE = [
  ['Ali', 'Khan', 'O+'], ['Bilal', 'Afridi', 'A+'], ['Hamza', 'Yousafzai', 'B+'],
  ['Usman', 'Shinwari', 'O-'], ['Zain', 'Khattak', 'AB+'], ['Faisal', 'Mohmand', 'A-'],
  ['Imran', 'Bangash', 'B-'], ['Saad', 'Orakzai', 'O+'], ['Danish', 'Wazir', 'A+'],
  ['Kamran', 'Tareen', 'AB-'], ['Waqas', 'Durrani', 'O+'], ['Shahid', 'Marwat', 'B+'],
  ['Adnan', 'Daudzai', 'A+'], ['Noman', 'Mehsud', 'O-'], ['Tariq', 'Swati', 'B+'],
  ['Junaid', 'Gandapur', 'A+'], ['Rizwan', 'Jadoon', 'O+'], ['Fahad', 'Kakar', 'AB+'],
  ['Sana', 'Yousafzai', 'O+'], ['Ayesha', 'Khan', 'A+'], ['Maryam', 'Afridi', 'B+'],
  ['Hira', 'Shah', 'O-'], ['Nadia', 'Khattak', 'A-'], ['Sidra', 'Bangash', 'B+']
];

const pad = (n, width) => String(n).padStart(width, '0');

const buildDonor = ([first, last, bloodGroup], index) => ({
  fullName: `${first} ${last}`,
  email: `${first}.${last}.${pad(index + 1, 2)}@${DEMO_EMAIL_DOMAIN}`.toLowerCase(),
  password: DEMO_PASSWORD,
  // 03 + 000000 + three digits = 11-digit fake mobile number
  phoneNumber: `03000000${pad(index + 1, 3)}`,
  // CNICs starting with 9 do not exist in Pakistan, so these can never be real
  cnicNumber: `9990000000${pad(index + 1, 3)}`,
  role: 'donor',
  bloodGroup,
  area: PESHAWAR_AREAS[index % PESHAWAR_AREAS.length],
  preferredBrtStation: index % 3 === 0 ? null : BRT_STATIONS[index % BRT_STATIONS.length],
  availabilityStatus: 'Available',
  isVerified: index % 2 === 0, // every second donor is verified
  lastDonationDate: null
});

const clearDemoData = async () => {
  const demoUsers = await User.find({ email: DEMO_EMAIL_PATTERN }).select('_id');
  const ids = demoUsers.map((u) => u._id);

  const demoRequests = await EmergencyRequest.find({ additionalNotes: new RegExp(`^\\${DEMO_NOTE}`) }).select('_id');
  const requestIds = demoRequests.map((r) => r._id);

  const notes = await Notification.deleteMany({
    $or: [{ user: { $in: ids } }, { emergencyRequest: { $in: requestIds } }]
  });
  const requests = await EmergencyRequest.deleteMany({ _id: { $in: requestIds } });
  const users = await User.deleteMany({ _id: { $in: ids } });

  console.log(`Removed ${users.deletedCount} demo users, ${requests.deletedCount} demo requests, ${notes.deletedCount} notifications.`);
};

const createDemoData = async () => {
  const donors = [];

  // Create one by one so the password hashing hook runs for each user
  for (let i = 0; i < PEOPLE.length; i += 1) {
    const data = buildDonor(PEOPLE[i], i);

    // The last three people are recipients, the rest are donors
    if (i >= PEOPLE.length - 3) {
      data.role = 'recipient';
      data.isVerified = false;
    }
    // Show the cooldown rule at work: one donor gave blood 20 days ago
    if (i === 1) data.lastDonationDate = new Date(Date.now() - 20 * DAY_MS);
    // An experienced donor whose waiting period is over
    if (i === 3) data.lastDonationDate = new Date(Date.now() - 200 * DAY_MS);
    // Two donors who switched themselves to "Not Available"
    if (i === 5 || i === 11) data.availabilityStatus = 'Not Available';

    donors.push(await User.create(data));
  }

  // Demo emergency requests. notifyMatchingDonors then creates the in-app
  // alerts exactly as it does for a real request.
  const requests = [
    { patientName: 'Demo Patient One', requiredBloodGroup: 'O+', hospital: 'Lady Reading Hospital (LRH)', area: 'Saddar', urgencyLevel: 'Critical', unitsNeeded: 2, contactInfo: '03000000901' },
    { patientName: 'Demo Patient Two', requiredBloodGroup: 'A+', hospital: 'Hayatabad Medical Complex (HMC)', area: null, urgencyLevel: 'High', unitsNeeded: 1, contactInfo: '03000000902' },
    { patientName: 'Demo Patient Three', requiredBloodGroup: 'B+', hospital: 'Khyber Teaching Hospital (KTH)', area: null, urgencyLevel: 'High', unitsNeeded: 3, contactInfo: '03000000903' },
    { patientName: 'Demo Patient Four', requiredBloodGroup: 'AB-', hospital: 'Rehman Medical Institute (RMI)', area: 'Hayatabad', urgencyLevel: 'Moderate', unitsNeeded: 1, contactInfo: '03000000904' }
  ];

  let alerts = 0;
  for (const data of requests) {
    const request = await EmergencyRequest.create({
      ...data,
      requiredBy: new Date(Date.now() + 3 * DAY_MS),
      additionalNotes: `${DEMO_NOTE} Sample request created by the seed script.`
    });
    alerts += await notifyMatchingDonors(request);
  }

  const donorCount = donors.filter((d) => d.role === 'donor').length;
  console.log(`Created ${donorCount} demo donors, ${donors.length - donorCount} demo recipients, ${requests.length} demo requests and ${alerts} alerts.`);
  console.log(`Log in as any demo user, for example ${donors[0].email}  /  password: ${DEMO_PASSWORD}`);
};

const run = async () => {
  if (process.env.NODE_ENV === 'production' && !force) {
    console.error('Refusing to seed demo data while NODE_ENV=production. Use --force if you are sure.');
    process.exit(1);
  }

  await connectDB();

  // Always start clean so running the seed twice never creates duplicates
  await clearDemoData();
  if (!wantClear) {
    await createDemoData();
  }

  await mongoose.connection.close();
};

run().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
