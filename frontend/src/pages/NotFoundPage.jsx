// src/pages/NotFoundPage.jsx
// Shown for any address that does not exist (the catch-all route in App.jsx),
// so a mistyped or outdated link never ends in a blank screen.

import { Link } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <PublicNavbar />
      <div className="flex-1 flex flex-col items-center justify-center text-center py-32 px-6">
        <Droplet size={44} className="text-brand-red mb-4" />
        <p className="text-sm font-semibold text-brand-red tracking-widest mb-1">ERROR 404</p>
        <h1 className="text-2xl font-bold text-brand-dark mb-2">Page not found</h1>
        <p className="text-gray-500 mb-6 max-w-md">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/"
            className="bg-brand-red hover:bg-brand-red-dark text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
          >
            Back to Home
          </Link>
          <Link to="/login" className="text-brand-red text-sm font-medium hover:underline">
            Log in
          </Link>
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
