// controllers/authController.js
// Registration, login, profile, password change/reset and account deletion
// for both Donors and Recipients.

const crypto = require('crypto');
const User = require('../models/User');
const Notification = require('../models/Notification');
const EmergencyRequest = require('../models/EmergencyRequest');
const generateToken = require('../utils/generateToken');
const { sendEmail } = require('../utils/mailer');
const { nextEligibleDate } = require('../utils/eligibility');
const { checkEmail } = require('../utils/emailPolicy');
const { validateMobile, validateCnic } = require('../utils/identityRules');

// How long an emailed password-reset link stays valid
const RESET_TOKEN_MINUTES = 30;

// Only the SHA-256 hash of a token is stored in the database;
// the raw token exists only in the emailed link.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Names are user-supplied, so escape them before placing them in HTML email
const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// CLIENT_URL may hold several comma-separated addresses; use the first, without a trailing slash
const getClientUrl = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');

// The one shape in which a user is sent to the browser (never includes the
// password, reset fields or internal security timestamps).
const userPayload = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  phoneNumber: user.phoneNumber,
  cnicNumber: user.cnicNumber,
  role: user.role,
  bloodGroup: user.bloodGroup,
  area: user.area,
  preferredBrtStation: user.preferredBrtStation,
  availabilityStatus: user.availabilityStatus,
  isVerified: user.isVerified,
  isAdmin: user.isAdmin,
  lastDonationDate: user.lastDonationDate,
  nextEligibleDate: nextEligibleDate(user.lastDonationDate)
});

// Builds the plain-text and HTML versions of a "click this link" email
const buildLinkEmail = ({ name, heading, intro, buttonText, link, validity }) => {
  const text =
    `Hello ${name},\n\n${intro}\n` +
    `Open the link below. It is valid for ${validity}:\n\n${link}\n\n` +
    `If you did not ask for this, you can ignore this email.\n\n` +
    `Smart Blood Donation System for Peshawar`;

  const html =
    `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#222">` +
    `<h2 style="color:#b91c1c">${heading}</h2>` +
    `<p>Hello ${escapeHtml(name)},</p>` +
    `<p>${intro} This link is valid for ${validity}.</p>` +
    `<p><a href="${link}" style="display:inline-block;background:#b91c1c;color:#fff;` +
    `padding:10px 20px;border-radius:8px;text-decoration:none">${buttonText}</a></p>` +
    `<p style="font-size:12px;color:#666">If the button does not work, copy this link into your browser:<br>${link}</p>` +
    `<p style="font-size:12px;color:#666">If you did not ask for this, you can ignore this email.</p>` +
    `</div>`;

  return { text, html };
};

// Sends a link email. If SMTP is not configured (or the send fails) the link is
// printed to the server console outside production, so the flow can still be
// tested locally.
const deliverLinkEmail = async (user, subject, content, link, what) => {
  const sent = await sendEmail({ to: user.email, subject, text: content.text, html: content.html });
  if (!sent) {
    console.warn(`${what} email for ${user.email} was not sent (SMTP not configured or failed).`);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV ONLY] ${what} link for ${user.email}: ${link}`);
    }
  }
  return sent;
};

// @desc    Register a new user (donor or recipient)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { fullName, email, password, phoneNumber, cnicNumber, role, bloodGroup, area, preferredBrtStation } = req.body;

    // Basic presence check - Mongoose schema validation will catch format issues,
    // but we check here first to fail fast with a clean error before hitting the DB
    if (!fullName || !email || !password || !phoneNumber || !cnicNumber || !bloodGroup || !area) {
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }

    const normalisedEmail = String(email).trim().toLowerCase();

    // Reject emails, phone numbers and CNICs that cannot be real
    const emailCheck = await checkEmail(normalisedEmail);
    if (!emailCheck.ok) {
      return res.status(400).json({ message: emailCheck.message });
    }
    const identityError = validateMobile(phoneNumber) || validateCnic(cnicNumber);
    if (identityError) {
      return res.status(400).json({ message: identityError });
    }

    // Check for existing user by email OR CNIC (both must be unique)
    const existingUser = await User.findOne({
      $or: [{ email: normalisedEmail }, { cnicNumber }]
    });

    if (existingUser) {
      const conflictField = existingUser.email === normalisedEmail ? 'email' : 'CNIC number';
      return res.status(409).json({ message: `An account with this ${conflictField} already exists` });
    }

    // Password hashing happens automatically via the pre('save') hook in User model
    const user = await User.create({
      fullName,
      email: normalisedEmail,
      password,
      phoneNumber,
      cnicNumber,
      role: role || 'donor',
      bloodGroup,
      area,
      // preferredBrtStation is optional and its enum validator rejects an empty
      // string, so an unselected dropdown (sent as '') must become null here.
      preferredBrtStation: preferredBrtStation || null
    });

    res.status(201).json({ ...userPayload(user), token: generateToken(user._id) });
  } catch (error) {
    // Handle Mongoose validation errors with a readable message
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    console.error('Register error:', error.message);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Explicitly select password since schema has select: false on it
    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      // Deliberately vague message - don't reveal whether email exists or password was wrong
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.status(200).json({ ...userPayload(user), token: generateToken(user._id) });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// @desc    Get currently logged-in user's profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  // req.user is set by the `protect` middleware
  const me = req.user.toObject();
  delete me.passwordChangedAt; // internal security detail, not for the browser
  res.status(200).json({ ...me, nextEligibleDate: nextEligibleDate(me.lastDonationDate) });
};

// @desc    Update the logged-in user's own profile
// @route   PATCH /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { fullName, phoneNumber, bloodGroup, area, preferredBrtStation } = req.body;

    // CNIC and email are intentionally NOT editable here:
    // - CNIC is the identity anchor behind the "Verified" badge, so letting
    //   a user change it post-verification would undermine the whole trust
    //   mechanism the badge is meant to signal.
    // - Email changes would normally require re-verification (e.g. a
    //   confirmation link) which is out of scope for this project, so for
    //   now email stays fixed to avoid a half-built, insecure flow.
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check the number only when it is being CHANGED. An account that already
    // holds an older number must still be able to save its other details.
    if (phoneNumber && phoneNumber !== user.phoneNumber) {
      const phoneError = validateMobile(phoneNumber);
      if (phoneError) return res.status(400).json({ message: phoneError });
    }

    if (fullName) user.fullName = fullName;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (bloodGroup) user.bloodGroup = bloodGroup;
    if (area) user.area = area;
    // preferredBrtStation can be intentionally cleared, so check for the key
    // being present rather than truthiness (empty string -> null, same rule
    // as registration).
    if ('preferredBrtStation' in req.body) {
      user.preferredBrtStation = preferredBrtStation || null;
    }

    await user.save();

    res.status(200).json(userPayload(user));
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    console.error('Update profile error:', error.message);
    res.status(500).json({ message: 'Server error updating profile' });
  }
};

// @desc    Change the logged-in user's own password
// @route   PATCH /api/auth/change-password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    // Explicitly select password since schema has select: false on it
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword; // pre('save') hook hashes this automatically
    await user.save();

    // The password change invalidates every older token (see passwordChangedAt),
    // including the one used for this request, so hand back a fresh one. All
    // OTHER devices and sessions are logged out, which is the point.
    res.status(200).json({
      message: 'Password changed successfully',
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('Change password error:', error.message);
    res.status(500).json({ message: 'Server error changing password' });
  }
};

// @desc    Permanently delete the logged-in user's own account
// @route   DELETE /api/auth/me
// @access  Private
const deleteMyAccount = async (req, res) => {
  try {
    const { password } = req.body || {};

    if (!password) {
      return res.status(400).json({ message: 'Please enter your password to confirm' });
    }

    const user = await User.findById(req.user._id).select('+password');

    // Administrator accounts run the platform; removing one must be a
    // deliberate, server-side action rather than a button click.
    if (user.isAdmin) {
      return res.status(403).json({ message: 'Administrator accounts cannot be deleted from the app' });
    }

    if (!(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Password is incorrect' });
    }

    // Remove the person's alerts, and detach (but keep) any emergency requests
    // they posted so an active request is not silently pulled from the board.
    await Notification.deleteMany({ user: user._id });
    await EmergencyRequest.updateMany({ postedBy: user._id }, { $set: { postedBy: null } });
    await user.deleteOne();

    res.status(200).json({ message: 'Your account has been deleted' });
  } catch (error) {
    console.error('Delete account error:', error.message);
    res.status(500).json({ message: 'Server error deleting account' });
  }
};

// @desc    Request a password reset link by email
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  // The same reply is sent whether or not the email exists, so this endpoint
  // cannot be used to find out which emails are registered.
  const genericResponse = {
    message: 'If an account with that email exists, a password reset link has been sent.'
  };

  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Please provide your email address' });
    }

    const user = await User.findOne({ email }).select('+passwordResetExpires');
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    // Cooldown: if a link was issued in the last minute, do not send another.
    // This stops the form from being used to flood someone's inbox.
    const msLeft = user.passwordResetExpires ? user.passwordResetExpires.getTime() - Date.now() : 0;
    if (msLeft > (RESET_TOKEN_MINUTES - 1) * 60 * 1000) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const link = `${getClientUrl()}/reset-password/${rawToken}`;
    const content = buildLinkEmail({
      name: user.fullName,
      heading: 'Reset your password',
      intro: 'We received a request to reset the password for your Smart Blood Donation System account.',
      buttonText: 'Choose a new password',
      link,
      validity: `${RESET_TOKEN_MINUTES} minutes`
    });
    await deliverLinkEmail(user, 'Reset your SBDS password', content, link, 'Password reset');

    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error('Forgot password error:', error.message);
    res.status(500).json({ message: 'Server error while requesting a password reset' });
  }
};

// @desc    Set a new password using the emailed reset token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Find the user whose stored hash matches this token and whose link has not expired
    const user = await User.findOne({
      passwordResetToken: hashToken(req.params.token),
      passwordResetExpires: { $gt: new Date() }
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      return res
        .status(400)
        .json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    user.password = password; // pre('save') hook hashes this and logs out older sessions
    // A used link must never work twice
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.status(200).json({ message: 'Password reset successful. You can now log in with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error.message);
    res.status(500).json({ message: 'Server error while resetting password' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  deleteMyAccount,
  forgotPassword,
  resetPassword
};
