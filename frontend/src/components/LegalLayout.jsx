// src/components/LegalLayout.jsx
// Shared page layout for the text-heavy public pages
// (Privacy Policy, Terms & Conditions, How It Works).

import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';

export default function LegalLayout({ title, subtitle, updated, children }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <PublicNavbar />
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-12">
        <article className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-10">
          <h1 className="font-display text-3xl font-extrabold text-brand-dark">{title}</h1>
          {subtitle && <p className="text-gray-500 mt-2">{subtitle}</p>}
          {updated && <p className="text-xs text-gray-400 mt-3">Last updated: {updated}</p>}
          <div className="mt-8 space-y-8">{children}</div>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}

// One titled block of text inside a LegalLayout
export function LegalSection({ title, children }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-brand-dark mb-2">{title}</h2>
      <div className="text-sm text-gray-600 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

// Bulleted list styled for use inside a LegalSection
export function LegalList({ items }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
