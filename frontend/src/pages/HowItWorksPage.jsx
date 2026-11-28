// src/pages/HowItWorksPage.jsx
// Plain-language explanation of the whole process. The matching description
// mirrors backend/utils/matchingRules.js and eligibility.js - update both
// together if the rules ever change.

import { Link } from 'react-router-dom';
import LegalLayout, { LegalSection, LegalList } from '../components/LegalLayout';

function Steps({ items }) {
  return (
    <ol className="list-decimal pl-5 space-y-1.5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ol>
  );
}

export default function HowItWorksPage() {
  return (
    <LegalLayout
      title="How It Works"
      subtitle="From registration to a notified donor: what happens, step by step."
    >
      <LegalSection title="If you want to donate">
        <Steps
          items={[
            'Create a free account as a donor. Enter your blood group, your area in Peshawar and, if you like, a BRT station that is convenient for you.',
            'Keep your availability up to date in My Profile. Only available donors are shown to others and alerted.',
            'When an emergency request needs your blood group, you receive an alert under the bell icon. You decide whether to respond.',
            'After you give blood, record the date in My Profile. You then rest for 90 days: you are hidden from search and receive no alerts until you are eligible again.',
            'Ask an administrator to check your CNIC details to earn the Verified badge, which helps recipients trust your profile.'
          ]}
        />
      </LegalSection>

      <LegalSection title="If you or your family need blood">
        <Steps
          items={[
            'Create a free account or log in. Donor details and emergency requests are private and shown only to registered users.',
            'Search donors by blood group, area and BRT station.',
            'Open a chat with a donor through the WhatsApp button. A message is already written for you.',
            'If you cannot find a donor quickly, post an emergency request with the blood group, hospital and a contact number.',
            'Matching donors are alerted automatically. Mark the request as fulfilled once you have the blood you need.'
          ]}
        />
      </LegalSection>

      <LegalSection title="How donors are matched to a request">
        <p>When an emergency request is posted, the system works in three stages:</p>
        <Steps
          items={[
            'Compatibility: only donors whose blood group can safely be given to the patient are considered. For example, O- donors can help every patient, but a patient with a negative blood group is never matched with a positive donor.',
            'Eligibility: the donor must be marked Available and must not be within 90 days of their last donation. The person who posted the request is never alerted.',
            'Ranking: eligible donors are scored, with points for a verified CNIC, living in the same area, having the exact blood group, and having donated before. The best-scoring donors, up to 30, receive the alert.'
          ]}
        />
      </LegalSection>

      <LegalSection title="What the Verified badge means">
        <p>
          An administrator has reviewed the donor&apos;s CNIC details. It is a sign of trust, not an
          official identity check and not a medical clearance.
        </p>
      </LegalSection>

      <LegalSection title="Staying safe">
        <LegalList
          items={[
            'Donate only at a hospital or blood bank, where donors are screened and blood is tested.',
            'Never pay for blood. Donation must stay voluntary.',
            'Meet in public places such as hospitals or BRT stations.',
            'Report anything suspicious through the Contact page.'
          ]}
        />
      </LegalSection>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          to="/register"
          className="bg-brand-red hover:bg-brand-red-dark text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
        >
          Become a Donor
        </Link>
        <Link
          to="/login"
          className="border border-brand-red/40 text-brand-red hover:bg-brand-red/5 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
        >
          Log In
        </Link>
      </div>
    </LegalLayout>
  );
}
