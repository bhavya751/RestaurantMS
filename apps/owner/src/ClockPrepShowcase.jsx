import React, { useEffect, useState } from 'react';

const TIMELINE = [
  {
    time: '9:00 AM',
    hourDeg: 270,
    minDeg: 0,
    progress: 0,
    title: 'Opening & staff check-in',
    desc: 'Kitchen and floor staff check in on the app; daily prep checklist starts.',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    time: '11:30 AM',
    hourDeg: 345,
    minDeg: 180,
    progress: 18,
    title: '2D floor & reservations',
    desc: 'Tables open on the live board; lunch bookings and 10-minute holds lock in.',
    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  },
  {
    time: '1:30 PM',
    hourDeg: 45,
    minDeg: 180,
    progress: 36,
    title: 'QR ordering & live KDS',
    desc: 'Guests scan table QR codes; orders route straight to the kitchen display.',
    icon: 'M3 4h7v7H3V4zm11 0h7v7h-7V4zM3 14h7v7H3v-7zm11 3h3m4 0h-1m-3-3v6',
  },
  {
    time: '4:00 PM',
    hourDeg: 120,
    minDeg: 0,
    progress: 55,
    title: 'Inventory & low-stock alert',
    desc: 'Recipe-linked stock deducts automatically and flags low ingredients.',
    icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10',
  },
  {
    time: '8:30 PM',
    hourDeg: 255,
    minDeg: 180,
    progress: 80,
    title: 'Dinner rush & GST billing',
    desc: 'Split bills, UPI payments, and GST invoices settle in seconds.',
    icon: 'M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z',
  },
  {
    time: '11:00 PM',
    hourDeg: 330,
    minDeg: 0,
    progress: 100,
    title: 'Owner reviews the day',
    desc: 'The owner checks daily sales, estimated profit, and staff performance.',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
];

export default function ClockPrepShowcase({ dark }) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % TIMELINE.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  const current = TIMELINE[activeIdx];

  return (
    <section className="max-w-5xl mx-auto py-8">
      <div className="mb-8 space-y-2">
        <span className="inline-block px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-[11px] font-semibold">
          • A DAY
        </span>
        <h2 className={`text-3xl font-bold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
          A day with Apna Restaurant
        </h2>
        <p className={`text-sm ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          From opening prep to the owner&apos;s closing review, all in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Analog Clock */}
        <div className="md:col-span-4 md:sticky md:top-24">
          <div className="p-2 flex flex-col items-center">
            <svg className="w-48 h-48" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r="56"
                fill={dark ? '#0f172a' : '#ffffff'}
                stroke="currentColor"
                strokeWidth="1.5"
                className={dark ? 'text-slate-700' : 'text-slate-200'}
              />
              {/* 1 to 12 clock numbers */}
              {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
                const angle = (idx * 30 - 90) * (Math.PI / 180);
                const x = 60 + 44 * Math.cos(angle);
                const y = 60 + 44 * Math.sin(angle);
                return (
                  <text
                    key={num}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="8.5"
                    fontWeight="600"
                    fill={dark ? '#94a3b8' : '#475569'}
                  >
                    {num}
                  </text>
                );
              })}

              {/* Hour hand */}
              <line
                x1="60"
                y1="60"
                x2="60"
                y2="34"
                stroke={dark ? '#e2e8f0' : '#0f172a'}
                strokeWidth="3.2"
                strokeLinecap="round"
                style={{
                  transformOrigin: '60px 60px',
                  transform: `rotate(${current.hourDeg}deg)`,
                  transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              {/* Minute hand */}
              <line
                x1="60"
                y1="60"
                x2="60"
                y2="22"
                stroke="#0284c7"
                strokeWidth="2.2"
                strokeLinecap="round"
                style={{
                  transformOrigin: '60px 60px',
                  transform: `rotate(${current.minDeg}deg)`,
                  transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
              <circle cx="60" cy="60" r="3.5" fill="#0284c7" />
            </svg>

            <div className={`mt-4 text-xl font-bold tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
              {current.time}
            </div>

            <div className="w-full mt-5">
              <div className={`w-full h-1 rounded-full overflow-hidden ${dark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                <div
                  className="h-full bg-sky-600 transition-all duration-500"
                  style={{ width: `${current.progress}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1.5 font-medium">
                <span>9 AM</span>
                <span>11 PM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Timeline */}
        <div className="md:col-span-8 relative pl-6">
          <div
            className={`absolute left-[46px] top-6 bottom-6 w-px ${
              dark ? 'bg-slate-800' : 'bg-slate-200'
            }`}
          />
          <div className="space-y-5">
            {TIMELINE.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.time}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="w-full text-left flex items-start gap-4 group"
                >
                  <div
                    className={`relative z-10 w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                      active
                        ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25 scale-105'
                        : dark
                          ? 'bg-slate-900 border border-slate-800 text-slate-400 group-hover:border-slate-700'
                          : 'bg-white border border-slate-200 text-slate-500 group-hover:border-sky-200'
                    }`}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={item.icon} />
                    </svg>
                  </div>
                  <div className="pt-0.5">
                    <div className={`text-[11px] font-semibold ${active ? 'text-sky-600' : 'text-slate-400'}`}>
                      {item.time}
                    </div>
                    <div className={`text-sm font-bold mt-0.5 ${dark ? 'text-white' : 'text-slate-900'}`}>
                      {item.title}
                    </div>
                    <div className={`text-xs mt-0.5 leading-relaxed ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
