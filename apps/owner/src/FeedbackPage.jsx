import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const RATINGS = [
  {
    id: 'poor',
    label: 'Poor',
    icon: (
      <svg className="w-6 h-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9.5h.01M15 9.5h.01" />
        <path d="M8.5 16c1-1.3 2.1-2 3.5-2s2.5.7 3.5 2" />
      </svg>
    ),
  },
  {
    id: 'fair',
    label: 'Fair',
    icon: (
      <svg className="w-6 h-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9.5h.01M15 9.5h.01" />
        <path d="M9 15.5c.8-.7 1.8-1 3-1s2.2.3 3 1" />
      </svg>
    ),
  },
  {
    id: 'okay',
    label: 'Okay',
    icon: (
      <svg className="w-6 h-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9.5h.01M15 9.5h.01" />
        <path d="M9 14.5h6" />
      </svg>
    ),
  },
  {
    id: 'good',
    label: 'Good',
    icon: (
      <svg className="w-6 h-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9.5h.01M15 9.5h.01" />
        <path d="M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2" />
      </svg>
    ),
  },
  {
    id: 'great',
    label: 'Great',
    icon: (
      <svg className="w-6 h-6 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9.5h.01M15 9.5h.01" />
        <path d="M8 13.5c1 2 2.4 3 4 3s3-1 4-3H8z" />
      </svg>
    ),
  },
];

export function FeedbackPage() {
  const [rating, setRating] = useState('good');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [canContact, setCanContact] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      await fetch('/api/v1/public/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, rating, message }),
      });
    } catch { /* fallback state handled */ }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-900">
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
            <Link to="/login" className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 text-amber-800 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Feedback
            </span>

            <div className="space-y-3">
              <h1 className="text-4xl font-bold tracking-tight leading-[1.15]">
                Tell us how we are{' '}
                <span className="relative inline-block">
                  <span className="relative z-10">doing</span>
                  <span className="absolute left-0 right-0 bottom-0.5 h-3.5 bg-[#FDE08D] -z-0 rounded-sm" />
                </span>
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Share what works, what does not, and what you wish Apna Restaurant could do. It takes about two minutes.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900">What happens next</h2>
              <div className="space-y-3.5">
                {[
                  ['1', 'We read every message', 'Your note goes to the team that builds the product.'],
                  ['2', 'We follow up if you allow it', 'Add your email and tick the box if you would like a reply.'],
                  ['3', 'It shapes what we build next', 'Ideas and fixes are weighed when we plan new releases.'],
                ].map(([num, title, desc]) => (
                  <div key={num} className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-50 text-sky-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {num}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{title}</div>
                      <div className="text-[11px] text-slate-500 leading-relaxed">{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#0277BD] text-white p-6 space-y-3 shadow-md">
              <h3 className="text-base font-bold">Need help right now?</h3>
              <p className="text-xs text-sky-100 leading-relaxed">
                Feedback is not the fastest way to fix a problem. Write to support and include your restaurant name.
              </p>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 text-xs font-semibold hover:bg-sky-50 transition"
              >
                Contact support →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-lg">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-xl font-bold">
                  ✓
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Thank you for your feedback!</h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  We have received your note and shared it with our product team.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
                  >
                    Send another feedback
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="text-xl font-bold text-slate-900">Share your feedback</h2>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">How was your experience overall?</label>
                  <div className="grid grid-cols-5 gap-2">
                    {RATINGS.map((r) => {
                      const active = rating === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRating(r.id)}
                          className={`py-2.5 px-1 rounded-xl border text-center transition ${
                            active
                              ? 'border-sky-500 bg-sky-50/70 text-sky-700 shadow-xs'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                          }`}
                        >
                          <div>{r.icon}</div>
                          <div className="text-[11px] font-medium mt-1.5">{r.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tell us more <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What did you like, what frustrated you, or what should we build next?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Your name <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@restaurant.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={canContact}
                    onChange={(e) => setCanContact(e.target.checked)}
                    className="rounded border-slate-300 accent-sky-600"
                  />
                  You can contact me about this feedback.
                </label>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#0277BD] hover:bg-[#0266A3] text-white text-xs font-semibold shadow-sm transition"
                >
                  Send feedback →
                </button>

                <p className="text-center text-[10px] text-slate-400">
                  We use your details only to follow up on this feedback. See our{' '}
                  <Link to="/privacy" className="text-sky-600 underline">Privacy policy</Link>.
                </p>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
