// src/pages/PrivacyPolicyPage.jsx
// States exactly what the system stores and who can see it. Keep this in step
// with the backend (models, routes) whenever data handling changes.

import { Link } from 'react-router-dom';
import LegalLayout, { LegalSection, LegalList } from '../components/LegalLayout';
import { SITE } from '../data/siteInfo';

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="How the Smart Blood Donation System for Peshawar collects, uses and protects your information."
      updated={SITE.legalUpdated}
    >
      <LegalSection title="1. Who we are">
        <p>
          The Smart Blood Donation System (SBDS) is a web platform that helps people in Peshawar find
          blood donors. It was developed as a BS Computer Science final year project at the University
          of Peshawar. It is not operated by a hospital or a blood bank.
        </p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <LegalList
          items={[
            'Account details: your full name, email address, mobile number, CNIC number and password. The password is stored only as a one-way hash, so nobody, including the administrators, can read it.',
            'Donor details: blood group, area, preferred BRT station, availability, and the date of your last donation if you record one.',
            'Emergency requests: the patient name, blood group, hospital, contact number and any notes that you enter.',
            'Messages you send through the Contact page.',
            'Alerts created for you when an emergency request matches your blood group.',
            'Your login token, kept in your browser so that you stay logged in. A short list of people you recently contacted may also be kept in your browser; it never leaves your device.'
          ]}
        />
      </LegalSection>

      <LegalSection title="3. How we use it">
        <LegalList
          items={[
            'To show donors to logged-in users and let recipients contact them.',
            'To match emergency requests with suitable donors and send them an in-app alert.',
            'To let administrators check CNIC details and award the Verified badge.',
            'To reply to your messages and to send password reset emails.',
            'To keep the service secure and to prevent misuse.'
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Who can see what">
        <LegalList
          items={[
            'CNIC number: only you and the administrators. It is never shown to other users.',
            'Name, blood group, area, availability and mobile number: visible to logged-in users in the donor search and communication pages, so that a recipient can reach a donor. Visitors who are not logged in cannot see donors, requests or phone numbers.',
            'Emergency requests: shown on the emergency board to logged-in users, including the contact number given for the request. Only enter a number that you are happy to share with them, and do not put sensitive medical details in the notes.',
            'Verified badge: shows only that an administrator has reviewed your CNIC details. It does not reveal the number.'
          ]}
        />
      </LegalSection>

      <LegalSection title="5. WhatsApp">
        <p>
          Contact buttons open WhatsApp with a ready-made message. The conversation then takes place in
          WhatsApp and is covered by WhatsApp&apos;s own privacy policy. SBDS does not see or store those
          conversations.
        </p>
      </LegalSection>

      <LegalSection title="6. Sharing">
        <p>
          We do not sell your data or share it for advertising. The service relies on providers that
          process data on our behalf: web hosting (Vercel), the database (MongoDB Atlas) and an email
          service used to send password reset links.
        </p>
      </LegalSection>

      <LegalSection title="7. Security">
        <p>
          Passwords are hashed with bcrypt, login tokens are signed and expire, administrator functions
          are restricted to administrator accounts, and the API limits repeated login and request
          attempts. Changing your password logs you out of every other device. No online system is
          completely secure, so please choose a strong password that you do not use anywhere else.
        </p>
      </LegalSection>

      <LegalSection title="8. Your choices and your data">
        <LegalList
          items={[
            'Update your name, phone number, blood group, area and preferred station at any time in My Profile.',
            'Switch your availability off whenever you do not want to be contacted.',
            'Delete your account in Settings. This removes your profile and alerts. Emergency requests you posted stay on the board until they expire, but are no longer linked to you.',
            'Your email and CNIC cannot be edited by you, because they support account recovery and the Verified badge. Contact us if one of them is wrong.',
            'Messages sent through the Contact page are kept so that administrators can answer them.'
          ]}
        />
      </LegalSection>

      <LegalSection title="9. Children">
        <p>SBDS is intended for adults. Please do not register if you are under 18.</p>
      </LegalSection>

      <LegalSection title="10. Changes and questions">
        <p>
          If this policy changes, the date at the top of this page will change too. For any question
          about your data, please use the{' '}
          <Link to="/contact" className="text-brand-red font-medium hover:underline">
            Contact page
          </Link>
          .
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
