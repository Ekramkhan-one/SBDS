// src/pages/SearchDonorsPage.jsx
// Donor search/directory page with a free-text search box plus Blood Group,
// Area, and BRT Station filters. Reads initial filters from the URL query
// string so links from the homepage search bar, the top-bar search box, or a
// shared link land with filters already applied.

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, MessageCircle, ShieldCheck, MapPin, Bus } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StationSelect from '../components/StationSelect';
import Pagination from '../components/Pagination';
import { fetchDonors } from '../api/donorApi';
import { buildWhatsAppLink } from '../utils/whatsapp';
import { addRecentContact } from '../utils/recentContacts';
import { useAuth } from '../context/AuthContext';
import { BLOOD_GROUPS, PESHAWAR_AREAS } from '../data/peshawarData';

export default function SearchDonorsPage() {
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [bloodGroup, setBloodGroup] = useState(searchParams.get('bloodGroup') || '');
  const [area, setArea] = useState(searchParams.get('area') || '');
  const [brtStation, setBrtStation] = useState(searchParams.get('brtStation') || '');
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  // The filters of the last search, so Previous/Next page through THAT search
  // even if the person has since edited the form without pressing Search
  const [applied, setApplied] = useState({});
  const [pageInfo, setPageInfo] = useState({ page: 1, pages: 1, total: 0 });
  const { user } = useAuth();

  const runSearch = useCallback(async (filters, page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDonors({ ...filters, page });
      setDonors(data.donors);
      setApplied(filters);
      setPageInfo({ page: data.page || 1, pages: data.pages || 1, total: data.total ?? data.donors.length });
    } catch (err) {
      console.error('Donor search failed:', err);
      setDonors([]);
      setPageInfo({ page: 1, pages: 1, total: 0 });
      setError('The search could not be completed. Please check your connection and try again.');
    } finally {
      setLoading(false);
      setHasSearched(true);
    }
  }, []);

  // Run search on mount, honoring any filters that arrived via the URL
  // (e.g. from the homepage's quick search bar or the top-bar search box).
  useEffect(() => {
    runSearch({
      q: searchParams.get('q') || '',
      bloodGroup: searchParams.get('bloodGroup') || '',
      area: searchParams.get('area') || '',
      brtStation: searchParams.get('brtStation') || ''
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch({ q: query, bloodGroup, area, brtStation });
  };

  const handleReset = () => {
    setQuery('');
    setBloodGroup('');
    setArea('');
    setBrtStation('');
    runSearch({});
  };

  const handlePageChange = (page) => {
    runSearch(applied, page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <DashboardLayout>
      <div className="space-y-5 animate-fade-up">
        <div>
          <h1 className="text-xl font-display font-bold text-brand-dark">Search Donors</h1>
          <p className="text-sm text-gray-500">
            Search by name, blood group, area or BRT station — or narrow it down with the filters.
          </p>
        </div>

        {/* Filter bar */}
        <form
          onSubmit={handleSearch}
          className="bg-white border border-gray-100 shadow-soft rounded-2xl p-4 space-y-3"
        >
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, blood group (e.g. O+), area or BRT station..."
              className="field pl-9"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="field"
            >
              <option value="">Blood Group</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>

            <select value={area} onChange={(e) => setArea(e.target.value)} className="field">
              <option value="">Area in Peshawar</option>
              {PESHAWAR_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <StationSelect
              name="brtStation"
              value={brtStation}
              onChange={(e) => setBrtStation(e.target.value)}
              area={area}
              placeholder="BRT Station"
              className="field"
            />

            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 !py-2.5">
                <Search size={15} /> Search
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Reset filters"
                className="px-3 border border-gray-200 rounded-xl hover:bg-gray-50"
              >
                <RotateCcw size={15} className="text-gray-500" />
              </button>
            </div>
          </div>
        </form>

        {/* Result count */}
        {hasSearched && !loading && !error && (
          <div className="bg-brand-blush text-brand-red text-sm font-medium px-4 py-2 rounded-lg inline-block">
            {pageInfo.total} donor{pageInfo.total !== 1 ? 's' : ''} found
          </div>
        )}

        {/* Results grid */}
        {loading ? (
          <p className="text-center text-gray-400 py-10">Searching...</p>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl p-6 text-center">
            {error}
          </div>
        ) : donors.length === 0 ? (
          <div className="bg-white border border-gray-100 shadow-soft rounded-2xl p-10 text-center text-gray-400">
            No donors match these filters yet. Try broadening your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {donors.map((donor, index) => (
              <div
                key={donor._id}
                style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
                className="animate-fade-up bg-white border border-gray-100 shadow-soft hover:-translate-y-1 hover:shadow-lift rounded-2xl p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-brand-maroon to-brand-maroon-dark text-white flex items-center justify-center font-semibold">
                    {donor.fullName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-brand-dark flex items-center gap-1">
                      {donor.fullName}
                      {donor.isVerified && (
                        <ShieldCheck size={14} className="text-status-available" />
                      )}
                    </p>
                    <p className="text-brand-red font-bold text-sm">{donor.bloodGroup}</p>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-gray-500">
                  <p className="flex items-center gap-1.5">
                    <MapPin size={12} /> {donor.area}
                  </p>
                  {donor.preferredBrtStation && (
                    <p className="flex items-center gap-1.5">
                      <Bus size={12} /> {donor.preferredBrtStation} BRT
                    </p>
                  )}
                  <p className="text-status-available font-medium">
                    &#9679; {donor.availabilityStatus}
                  </p>
                </div>

                <a
                  href={buildWhatsAppLink(donor.phoneNumber, donor.fullName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => addRecentContact(user?._id, donor)}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 bg-status-available hover:opacity-90 text-white text-xs font-medium py-2 rounded-lg"
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && (
          <Pagination
            page={pageInfo.page}
            pages={pageInfo.pages}
            total={pageInfo.total}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
