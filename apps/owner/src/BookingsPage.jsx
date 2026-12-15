import React, { useState } from 'react';

const STATUSES = ['Confirmed', 'Checked In', 'Seated', 'Completed', 'Cancelled', 'No Show'];

export function BookingsPage() {
  const [bookings, setBookings] = useState([
    { _id: 'b1', guestName: 'Demo Customer', partySize: 4, slotStart: new Date(Date.now() + 3600000).toISOString(), status: 'Confirmed' },
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reservations & Waitlist</h1>
      {bookings.map((b) => (
        <div key={b._id} className="p-4 bg-white rounded-xl border flex flex-wrap justify-between items-center gap-2">
          <div>
            <div className="font-semibold">{b.guestName} ({b.partySize} guests)</div>
            <div className="text-xs text-slate-500">{new Date(b.slotStart).toLocaleString()} • <strong className="text-orange-600">{b.status}</strong></div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STATUSES.map((st) => (
              <button key={st} onClick={() => setBookings(bookings.map((x) => x._id === b._id ? { ...x, status: st } : x))} className="px-2.5 py-1 border rounded text-xs">
                {st}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
