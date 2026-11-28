// src/pages/TermsPage.jsx
// Terms of use. Written in plain language; keep in step with how the
// system really behaves (verification meaning, auto-expiry, account removal).

import { Link } from 'react-router-dom';
import LegalLayout, { LegalSection, LegalList } from '../components/LegalLayout';
import { SITE } from '../data/siteInfo';

export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms & Conditions"
      subtitle="Please read these terms before using the Smart Blood Donation System for Peshawar."
      updated={SITE.legalUpdated}
    >
      <LegalSection title="1. Acceptance">
        <p>
          By creating an account or using SBDS you agree to these terms and to the{' '}
          <Link to="/privacy-policy" className="text-brand-red font-medium hover:underline">
            Privacy Policy
          </Link>
          . If you do not agree, please do not use the service.
        </p>
      </LegalSection>

      <LegalSection title="2. What SBDS is, and what it is not">
        <p>
          SBDS is an information platform that helps donors and recipients in Peshawar find each other.
          It is not a hospital, a blood bank or a medical service, and it does not give medical advice.
          The service was built as a university final year project and is provided on an &quot;as
          available&quot; basis.
        </p>
      </LegalSection>

      <LegalSection title="3. Accounts">
        <LegalList
          items={[
            'You must be at least 18 years old.',
            'The information you give, especially your blood group, phone number and CNIC, must be true and kept up to date.',
            'You may hold only one account, and you must keep your password secret. You are responsible for activity under your account.',
            'Do not use another person\u2019s identity or details.'
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Blood donation must stay voluntary">
        <p>
          Blood must never be bought or sold through SBDS. Do not ask for, offer or accept payment for a
          donation. Donors give voluntarily and may decline any request.
        </p>
      </LegalSection>

      <LegalSection title="5. Medical safety">
        <LegalList
          items={[
            'Every donation and transfusion should take place at a hospital or blood bank, where the donor is screened and the blood is tested and cross-matched.',
            'A matching blood group shown by SBDS is not a medical clearance. Always confirm with the treating doctor.',
            'The waiting period of 90 days between donations is a general safeguard. Follow the advice of medical staff, which may differ.',
            'Meet in safe, public places such as hospitals and BRT stations.'
          ]}
        />
      </LegalSection>

      <LegalSection title="6. The Verified badge">
        <p>
          The badge means that an administrator reviewed the CNIC details given by the donor. It is not
          an official identity check by a government body and it is not a statement about the
          donor&apos;s health or suitability to donate.
        </p>
      </LegalSection>

      <LegalSection title="7. Emergency requests">
        <p>
          Post a request only for a real patient, and give accurate details. Requests are visible to every logged-in user.
          Active requests are closed automatically after their required-by date, or after about a week
          if no date was given. Please mark a request as fulfilled once it has been met.
        </p>
      </LegalSection>

      <LegalSection title="8. Acceptable use">
        <p>You agree not to:</p>
        <LegalList
          items={[
            'post fake or misleading requests, or send spam;',
            'harass, threaten or pressure donors or recipients;',
            'collect donor details to resell them or to use them for marketing;',
            'try to break into the system, overload it or interfere with other users.'
          ]}
        />
      </LegalSection>

      <LegalSection title="9. Suspension and removal">
        <p>
          Administrators may suspend or remove accounts and requests that break these terms or that put
          others at risk. You can delete your own account at any time in Settings.
        </p>
      </LegalSection>

      <LegalSection title="10. Limits of responsibility">
        <p>
          We do our best to keep the information accurate and the service available, but we cannot
          guarantee that a donor will be found, that a donor will respond, or that the service will
          never be interrupted. To the extent allowed by law, SBDS and its developer are not liable for
          losses arising from the use of the platform or from arrangements made between users.
        </p>
      </LegalSection>

      <LegalSection title="11. Changes and governing law">
        <p>
          These terms may be updated, and the date at the top of the page will change when they are.
          They are governed by the laws of Pakistan. Questions can be sent through the{' '}
          <Link to="/contact" className="text-brand-red font-medium hover:underline">
            Contact page
          </Link>
          .
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
