// src/pages/ResetPasswordPage.jsx
// Step 2 of the password reset flow: opened from the link in the reset email
// (/reset-password/:token). The user chooses a new password, which is sent to
// the backend together with the token from the URL.

import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react';
import axiosInstance from '../api/axiosInstance';
import AuthBackdrop from '../components/AuthBackdrop';
import AuthHeader from '../components/AuthHeader';
import PublicNavbar from '../components/PublicNavbar';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      await axiosInstance.post(`/auth/reset-password/${token}`, { password });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset the password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <PublicNavbar />
      <div className="relative flex-1 flex items-center justify-center py-12 px-4">
        <AuthBackdrop />

        <div className="w-full max-w-md animate-fade-up">
          <AuthHeader />

          <div className="bg-white rounded-2xl shadow-xl p-7">
            <h2 className="text-xl font-bold text-brand-dark text-center">Choose a New Password</h2>
            <p className="text-sm text-gray-500 text-center mt-1 mb-6">
              Enter a new password for your account
            </p>

            {done ? (
              <div className="text-center space-y-4">
                <div className="bg-green-50 border border-green-200 text-status-available text-sm px-4 py-3 rounded-lg flex items-center justify-center gap-2">
                  <CheckCircle size={16} /> Password reset successful. You can now log in.
                </div>
                <Link
                  to="/login"
                  className="inline-block w-full bg-brand-red hover:bg-brand-red-dark text-white font-medium py-2.5 rounded-lg transition-colors"
                >
                  Go to Login
                </Link>
              </div>
            ) : (
              <>
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-lg mb-4">
                    {error}{' '}
                    {error.toLowerCase().includes('expired') && (
                      <Link to="/forgot-password" className="font-semibold underline">
                        Request a new link
                      </Link>
                    )}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="New password"
                      className="w-full border border-gray-300 rounded-lg pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>

                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Confirm new password"
                      className="w-full border border-gray-300 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors"
                  >
                    {isSubmitting ? 'Saving...' : 'Reset Password'}
                  </button>
                </form>
              </>
            )}

            <Link
              to="/login"
              className="flex items-center justify-center gap-1.5 text-sm text-gray-500 hover:text-brand-red mt-5"
            >
              <ArrowLeft size={14} /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
