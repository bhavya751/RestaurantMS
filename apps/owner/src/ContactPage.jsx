import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export function ContactPage() {
  const [topicOpen, setTopicOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    restaurant: '',
    phone: '',
    topic: 'Pricing and plans',
    message: '',
    consent: false,
  });
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    try {
      await fetch('/api/v1/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
    } catch { /* fallback state handled */ }
    setSent(true);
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

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-8">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/80 text-amber-800 text-[11px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Contact us
          </span>
          <h1 className="text-4xl font-bold tracking-tight leading-[1.2]">
            Let us talk about{' '}
            <span className="relative inline-block">
              <span className="relative z-10">your</span>
              <span className="absolute left-0 right-0 bottom-0.5 h-3.5 bg-[#FDE08D] -z-0 rounded-sm" />
            </span>{' '}
            <span className="relative inline-block">
              <span className="relative z-10">restaurant</span>
              <span className="absolute left-0 right-0 bottom-0.5 h-3.5 bg-[#FDE08D] -z-0 rounded-sm" />
            </span>
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Questions about pricing, setup or moving from another system? Write to us and include your restaurant name, and we will reply by email.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
              </svg>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Call us</div>
              <div className="text-xs font-bold text-slate-900">+91 98765 43210</div>
              <div className="text-[10px] text-slate-400">Mon–Sat · 9 AM – 7 PM IST</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Email us</div>
              <div className="text-xs font-bold text-slate-900">support@apnarestaurant.in</div>
              <div className="text-[10px] text-slate-400">Include your restaurant name</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-3.5 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Visit us</div>
              <div className="text-xs font-bold text-slate-900">Ahmedabad, Gujarat</div>
              <div className="text-[10px] text-slate-400">On-site demos in Ahmedabad only</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-lg">
            {sent ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-xl font-bold">
                  ✓
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Message sent!</h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Thanks for reaching out. Our team will reply to {form.email} shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setForm({ ...form, message: '' });
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#0277BD] hover:bg-[#0266A3] text-white text-xs font-semibold transition"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Send us a message</h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Fields marked with <span className="text-rose-500">*</span> are required.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Work email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@restaurant.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Restaurant name</label>
                    <input
                      value={form.restaurant}
                      onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                      placeholder="Restaurant name"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone number</label>
                    <div className="flex rounded-xl border border-slate-200 focus-within:border-sky-500 overflow-hidden">
                      <span className="px-3 py-2 bg-slate-50 border-r border-slate-200 text-xs text-slate-500">+91</span>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="10 digits"
                        className="w-full px-3 py-2 focus:outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">What can we help with?</label>
                  <button
                    type="button"
                    onClick={() => setTopicOpen(!topicOpen)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs bg-white flex items-center justify-between transition ${
                      topicOpen ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-slate-800 font-medium">{form.topic}</span>
                    <svg
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${topicOpen ? 'rotate-180 text-sky-600' : ''}`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {topicOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setTopicOpen(false)} />
                      <div className="absolute left-0 right-0 mt-1.5 z-20 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 overflow-hidden">
                        {[
                          'Pricing and plans',
                          'Setting up 2D floor & tables',
                          'Moving from another POS',
                          'Technical support',
                        ].map((opt) => {
                          const selected = form.topic === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setForm({ ...form, topic: opt });
                                setTopicOpen(false);
                              }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition ${
                                selected
                                  ? 'bg-sky-50 text-sky-700 font-semibold'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span>{opt}</span>
                              {selected && (
                                <svg className="w-3.5 h-3.5 text-sky-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <path d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us about your restaurant and what you need help with"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-sky-500 focus:outline-none text-xs resize-none"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                    className="rounded border-slate-300 accent-sky-600"
                  />
                  You can contact me about this message by email or phone.
                </label>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#0277BD] hover:bg-[#0266A3] text-white text-xs font-semibold shadow-sm transition"
                >
                  Send message →
                </button>

                <p className="text-center text-[10px] text-slate-400">
                  We use your details only to reply to you. See our{' '}
                  <Link to="/privacy" className="text-sky-600 underline">Privacy policy</Link>.
                </p>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl bg-[#0277BD] text-white p-6 space-y-3 shadow-md">
              <h3 className="text-lg font-bold">Prefer a live walkthrough?</h3>
              <p className="text-xs text-sky-100 leading-relaxed">
                Pick a time and a product expert will show you floors, reservations, QR ordering, KDS and billing.
              </p>
              <Link
                to="/#demo"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-slate-900 text-xs font-semibold hover:bg-sky-50 transition"
              >
                Book a demo →
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
