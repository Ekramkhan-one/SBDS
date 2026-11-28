// models/User.js
// Core user schema for both Donors and Recipients.
// A single schema with a "role" field is simpler than two separate collections
// since donors and recipients share almost all fields (name, contact, area, etc.)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { PESHAWAR_AREAS, BRT_STATIONS, LEGACY_BRT_STATIONS } = require('../data/peshawarPlaces');

// Peshawar-specific blood groups - kept here for reference,
// actual dropdown values enforced via enum below
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// The localities and Zu Peshawar (BRT) stations live in data/peshawarPlaces.js,
// together with the link between each station and its locality.

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 3,
      maxlength: 100
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false // never return password field by default in queries
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      // Pakistani mobile format: 03XXXXXXXXX (11 digits) - used to build WhatsApp links later
      match: [/^03\d{9}$/, 'Phone number must be in the format 03XXXXXXXXX']
    },
    cnicNumber: {
      type: String,
      required: [true, 'CNIC number is required'],
      unique: true,
      trim: true,
      // Pakistani CNIC format: 13 digits, e.g. 1234512345671
      match: [/^\d{13}$/, 'CNIC must be exactly 13 digits, no dashes']
    },
    role: {
      type: String,
      enum: ['donor', 'recipient'],
      required: [true, 'Role is required'],
      default: 'donor'
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: [true, 'Blood group is required']
    },
    area: {
      type: String,
      enum: PESHAWAR_AREAS,
      required: [true, 'Area is required']
    },
    preferredBrtStation: {
      // Optional meetup point - not every donor may be near a BRT corridor,
      // so this stays optional rather than required like area/bloodGroup.
      // Older accounts may still hold a legacy value, which stays valid.
      type: String,
      enum: [...BRT_STATIONS, ...LEGACY_BRT_STATIONS],
      default: null
    },
    availabilityStatus: {
      // Only meaningful for donors, but harmless to have on all users
      type: String,
      enum: ['Available', 'Not Available'],
      default: 'Available'
    },
    isVerified: {
      // CNIC verification badge - set to true by admin after manual/automated check
      type: Boolean,
      default: false
    },
    isAdmin: {
      // Simple flag for admin accounts that can verify CNICs
      type: Boolean,
      default: false
    },
    lastDonationDate: {
      // Optional - helps recipients see how "fresh" a donor is
      type: Date,
      default: null
    },
    // --- Password reset (only set while a reset link is active) ---
    // The raw token is emailed to the user; only its SHA-256 hash is stored,
    // so a database leak cannot be used to reset anyone's password.
    passwordResetToken: {
      type: String,
      select: false
    },
    passwordResetExpires: {
      type: Date,
      select: false
    },
    // Set whenever an existing user's password changes (change or reset).
    // Login tokens issued before this moment are rejected by the auth middleware.
    passwordChangedAt: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true // adds createdAt / updatedAt automatically
  }
);

// --- Mongoose Middleware ---

// Hash password before saving, but only if it was modified
// (prevents re-hashing an already-hashed password on unrelated updates)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  // Record the change (not for a brand-new account). Backdated by one second so
  // a token issued in the same second as the change is not wrongly rejected.
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
  next();
});

// --- Instance Methods ---

// Compare a plaintext password (login attempt) against the hashed one in DB
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Export constants too so controllers/routes can validate against the same list
module.exports = mongoose.model('User', userSchema);
module.exports.BLOOD_GROUPS = BLOOD_GROUPS;
module.exports.PESHAWAR_AREAS = PESHAWAR_AREAS;
module.exports.BRT_STATIONS = BRT_STATIONS;
