// src/pages/CommunicationPage.jsx
// WhatsApp Quick Contact: browse available donors and message them directly.
// "Recent Contacts" lists the donors this user opened a chat with. The list is
// kept only in this browser (see utils/recentContacts.js), never on the server.

import { useState, useEffect, useCallback } from 'react';
import { MessageCircle, Phone, ShieldCheck, Clock, Trash2 } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { fetchDonors } from '../api/donorApi';
import { buildWhatsAppLink } from '../utils/whatsapp';
import { getRecentContacts, addRecentContact, clearRecentContacts } from '../utils/recentContacts';

const formatContactTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });

export default function CommunicationPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('quick'); // 'quick' | 'recent'
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recent, setRecent] = useState(() => getRecentContacts(user?._id));
  const [pageInfo, setPageInfo] = useState({ page: 1, pages: 1, total: 0 });

  const loadDonors = useCallback(async (page = 1) => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchDonors({ page });
      setDonors(data.donors);
      setPageInfo({ page: data.page || 1, pages: data.pages || 1, total: data.total ?? data.donors.length });
    } catch (err) {
      console.error('Failed to load donors:', err);
      setLoadError('Could not load donors. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDonors(1);
  }, [loadDonors]);

  // Remember the donor when a chat is opened (the link itself opens WhatsApp)
  const handleChat = (donor) => {
    addRecentContact(user?._id, donor);
    setRecent(getRecentContacts(user?._id));
  };

  const handleClearHistory = () => {
    if (!window.confirm('Clear your recent contacts from this device?')) return;
    clearRecentContacts(user?._id);
    setRecent([]);
  };

  return (
    <DashboardLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-brand-dark">Communication</h1>
        <p className="text-sm text-gray-500">Quickly connect with donors.</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setActiveTab('quick')}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'quick'
                ? 'border-brand-red text-brand-red'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            WhatsApp Quick Contact
          </button>
          <button
            onClick={() => setActiveTab('recent')}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'recent'
                ? 'border-brand-red text-brand-red'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Recent Contacts{recent.length > 0 ? ` (${recent.length})` : ''}
          </button>
        </div>

        <div className="p-5">
          {activeTab === 'quick' ? (
            loading ? (
              <p className="text-sm text-gray-400 text-center py-10">Loading donors...</p>
            ) : loadError ? (
              <p className="text-sm text-red-600 text-center py-10">{loadError}</p>
            ) : donors.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-10">No available donors yet.</p>
            ) : (
              <>
                <div className="space-y-2">
                  {donors.map((donor) => (
                    <DonorRow
                      key={donor._id}
                      donor={donor}
                      verified={donor.isVerified}
                      onChat={() => handleChat(donor)}
                    />
                  ))}
                </div>
                <Pagination
                  page={pageInfo.page}
                  pages={pageInfo.pages}
                  total={pageInfo.total}
                  disabled={loading}
                  onPageChange={loadDonors}
                />
              </>
            )
          ) : recent.length === 0 ? (
            <div className="text-center py-14 text-gray-400">
              <Clock size={28} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No recent contacts yet.</p>
              <p className="text-xs mt-1">Donors you message will appear here.</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {recent.map((contact) => (
                  <DonorRow
                    key={contact._id}
                    donor={contact}
                    note={`Contacted ${formatContactTime(contact.contactedAt)}`}
                    chatLabel="Chat again"
                    onChat={() => handleChat(contact)}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between mt-4 text-xs text-gray-400">
                <span>Saved only on this device. Nobody else can see this list.</span>
                <button
                  onClick={handleClearHistory}
                  className="flex items-center gap-1 text-gray-500 hover:text-red-600"
                >
                  <Trash2 size={12} /> Clear history
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 text-xs text-blue-700 px-4 py-2.5 rounded-lg mt-4 text-center">
        Click on the WhatsApp button to start a conversation instantly.
      </div>
    </DashboardLayout>
  );
}

// One donor in either tab: avatar, details, phone and a WhatsApp button
function DonorRow({ donor, verified = false, note, chatLabel = 'Chat on WhatsApp', onChat }) {
  return (
    <div className="flex items-center justify-between border border-gray-100 rounded-lg px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-brand-maroon text-white flex items-center justify-center font-semibold text-sm">
          {donor.fullName.charAt(0)}
        </div>
        <div>
          <p className="text-sm font-medium text-brand-dark flex items-center gap-1.5">
            {donor.fullName}
            {verified && <ShieldCheck size={13} className="text-status-available" />}
          </p>
          <p className="text-xs text-gray-400">
            <span className="text-brand-red font-semibold">{donor.bloodGroup}</span> | {donor.area}
            {note && <span> | {note}</span>}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-xs text-gray-400 hidden sm:flex items-center gap-1">
          <Phone size={11} /> {donor.phoneNumber}
        </span>
        <a
          href={buildWhatsAppLink(donor.phoneNumber, donor.fullName)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onChat}
          className="flex items-center gap-1.5 bg-status-available hover:opacity-90 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-opacity whitespace-nowrap"
        >
          <MessageCircle size={13} /> {chatLabel}
        </a>
      </div>
    </div>
  );
}
