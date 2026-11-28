// src/api/authApi.js

import axiosInstance from './axiosInstance';

export const fetchMyProfile = async () => {
  const { data } = await axiosInstance.get('/auth/me');
  return data;
};

export const updateMyProfile = async (payload) => {
  const { data } = await axiosInstance.patch('/auth/profile', payload);
  return data;
};

// Returns { message, token }. The password change logs out every older session,
// so the caller must store the new token to keep this device logged in.
export const changeMyPassword = async (currentPassword, newPassword) => {
  const { data } = await axiosInstance.patch('/auth/change-password', {
    currentPassword,
    newPassword
  });
  return data;
};

// Permanently deletes the logged-in user's own account (password confirms it)
export const deleteMyAccount = async (password) => {
  const { data } = await axiosInstance.delete('/auth/me', { data: { password } });
  return data;
};
