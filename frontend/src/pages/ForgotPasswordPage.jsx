// src/pages/ForgotPasswordPage.jsx
// Step 1 of the password reset flow: the user enters their email and the
// backend emails them a time-limited reset link (see ResetPasswordPage for step 2).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import axiosInstance from '../api/axiosInstance';
import AuthBackdrop from '../components/AuthBackdrop';
import AuthHeader from '../components/AuthHeader';
import PublicNavbar from '../components/PublicNavbar';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { data } = await axiosInstance.post('/auth/forgot-password', { email });
      setMessage(data.message);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send the reset link. Please try again.');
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
          <h2 className="text-xl font-bold text-brand-dark text-center">Reset Password</h2>
          <p className="text-sm text-gray-500 text-center mt-1 mb-6">
            Enter your email and we&apos;ll send you a reset link
          </p>

          {submitted ? (
            <div className="bg-green-50 border border-green-200 text-status-available text-sm px-4 py-3 rounded-lg text-center space-y-2">
              <p>{message}</p>
              <p className="text-xs text-gray-500">
                The link is valid for 30 minutes. Please also check your spam folder.
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5 rounded-lg mb-4">
                  {error}
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Your email address"
                    className="w-full border border-gray-300 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg transition-colors"
                >
                  {isSubmitting ? 'Sending...' : 'Send Reset Link'}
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
