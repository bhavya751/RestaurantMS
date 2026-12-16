import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const POLICIES = {
  terms: {
    id: 'terms',
    badge: 'Legal',
    title: 'Terms and conditions',
    updated: 'Last updated: December 2026',
    summary: 'Clear, plain-language terms for restaurants using Apna Restaurant.',
    sections: [
      {
        heading: '1. Account & Restaurant Ownership',
        body: 'You are responsible for maintaining the security of your Owner account, staff invitations, and branch permissions. Only authorised staff should be granted Manager, Cashier, or Kitchen access.',
      },
      {
        heading: '2. 14-Day Free Trial & Subscriptions',
        body: 'Every new restaurant starts with a 14-day free trial with full access to 2D Floor Designer, Reservations, QR Ordering, KDS, and Billing. After the trial, you may choose Standard, Smooth, or Booster.',
      },
      {
        heading: '3. Acceptable Use',
        body: 'You agree to use Apna Restaurant for lawful restaurant operations, accurate GST invoicing, and genuine guest bookings. Automated scraping or abuse of APIs is not permitted.',
      },
    ],
  },
  privacy: {
    id: 'privacy',
    badge: 'Privacy-first',
    title: 'Privacy policy',
    updated: 'Last updated: December 2026',
    summary: 'How we protect your restaurant, staff, and guest data.',
    sections: [
      {
        heading: '1. Data We Collect',
        body: 'We collect only what is needed to run your restaurant: branch details, floor layouts, menu items, staff roles, guest reservations, and billing records.',
      },
      {
        heading: '2. Encryption & Role-Based Access',
        body: 'Sensitive fields like GSTIN, bank account details, and staff records are encrypted at rest and masked in the UI. Every view of private details is recorded in your audit log.',
      },
      {
        heading: '3. No Third-Party Selling',
        body: 'We never sell or rent your restaurant data, guest phone numbers, or sales analytics to advertisers or third parties.',
      },
    ],
  },
  refund: {
    id: 'refund',
    badge: 'Billing',
    title: 'Refund and cancellation',
    updated: 'Last updated: December 2026',
    summary: 'Simple cancellation with zero lock-in and fair refund rules.',
    sections: [
      {
        heading: '1. Cancel Anytime',
        body: 'You can cancel or switch your subscription plan anytime from Owner Settings → Billing before your next renewal date. There are no cancellation fees.',
      },
      {
        heading: '2. Refund Eligibility',
        body: 'If you were charged by mistake or experienced a verified billing error, write to support@apnarestaurant.in within 7 days of the charge for a full refund.',
      },
      {
        heading: '3. Your Data After Cancellation',
        body: 'Your floor plans, menus, and past GST invoices remain exportable in CSV/PDF format for 30 days after cancellation.',
      },
    ],
  },
  delivery: {
    id: 'delivery',
    badge: 'Onboarding',
    title: 'Service delivery',
    updated: 'Last updated: December 2026',
    summary: 'Instant cloud access plus guided onboarding for your team.',
    sections: [
      {
        heading: '1. Instant Cloud Activation',
        body: 'Apna Restaurant is a cloud-based platform. Your Owner Portal, QR Ordering, and KDS screens are activated immediately upon sign-up.',
      },
      {
        heading: '2. Guided Setup & Training',
        body: 'We offer live video/phone onboarding across India and on-site floor setup in Ahmedabad to help your staff get comfortable before service hours.',
      },
      {
        heading: '3. Uptime & Support',
        body: 'We target 99.9% uptime with 24/7 support via email (support@apnarestaurant.in) and phone during peak dining hours.',
      },
    ],
  },
};

const TABS = [
  { id: 'terms', label: 'Terms & Conditions', path: '/terms' },
  { id: 'privacy', label: 'Privacy Policy', path: '/privacy' },
  { id: 'refund', label: 'Refund & Cancellation', path: '/refund' },
  { id: 'delivery', label: 'Service Delivery', path: '/service-delivery' },
];

export function PoliciesPage({ initialTab = 'terms' }) {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [initialTab]);

  const policy = POLICIES[activeTab] || POLICIES.terms;

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-900">
      <style>{`
        @keyframes policyFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <header className="sticky top-0 z-20 pt-4 px-6">
        <div className="max-w-7xl mx-auto w-full rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 shadow-sm border border-slate-200/80 bg-white/95 backdrop-blur-md">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-base sm:text-lg shrink-0">
            <span className="w-8 h-8 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              A
            </span>
            <span>
              <span className="text-xl sm:text-2xl">A</span>pna <span className="text-sky-600">Restaurant</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link to="/" className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:bg-slate-100 transition">
              Back to Home
            </Link>
            <Link to="/contact" className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">
              Contact us
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <Link
                key={t.id}
                to={t.path}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition ${
                  active
                    ? 'bg-[#0277BD] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>

        <div key={policy.id} className="space-y-6" style={{ animation: 'policyFadeUp 300ms ease-out both' }}>
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
              {policy.badge}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{policy.title}</h1>
            <p className="text-sm text-slate-600">{policy.summary}</p>
            <div className="text-[11px] text-slate-400">{policy.updated}</div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {policy.sections.map((sec, idx) => (
              <div
                key={sec.heading}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-2"
                style={{ animation: `policyFadeUp 320ms ease-out ${80 + idx * 70}ms both` }}
              >
                <h2 className="text-base font-bold text-slate-900">{sec.heading}</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{sec.body}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
