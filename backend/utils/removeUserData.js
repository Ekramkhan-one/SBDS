// utils/removeUserData.js
// One place that deletes an account together with the data that belongs to it,
// used by both "delete my account" and the admin delete, so they cannot drift apart.

const Notification = require('../models/Notification');
const EmergencyRequest = require('../models/EmergencyRequest');

// Removes the person's alerts, and detaches (but keeps) any emergency requests
// they posted so an active request is not silently pulled from the board.
const removeUserAndData = async (user) => {
  await Notification.deleteMany({ user: user._id });
  await EmergencyRequest.updateMany({ postedBy: user._id }, { $set: { postedBy: null } });
  await user.deleteOne();
};

module.exports = { removeUserAndData };
