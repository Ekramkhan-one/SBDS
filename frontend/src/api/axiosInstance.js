// src/api/axiosInstance.js
// Centralized Axios instance so we configure the base URL and auth header
// injection in exactly one place, instead of repeating it in every API call.

import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

// Attach the JWT token (if present in localStorage) to every outgoing request.
// This runs before each request, so we don't have to manually pass the header
// every time we call the API from a component.
axiosInstance.interceptors.request.use((config) => {
  const storedUser = localStorage.getItem('sbds_user');
  if (storedUser) {
    const { token } = JSON.parse(storedUser);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// If the backend says the login is no longer valid (expired token, deleted
// account, or the password was changed on another device), clear the stored
// session and send the user to the login page instead of leaving them on a
// page full of failing requests. Only TOKEN_INVALID triggers this; other 401s
// (for example "current password is incorrect") are left for the page to show.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_INVALID') {
      localStorage.removeItem('sbds_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
