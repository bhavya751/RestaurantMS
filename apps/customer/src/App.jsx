import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DigitalMenu } from './DigitalMenu.jsx';

function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    fetch('/api/v1/public/search').then((r) => r.json()).then((d) => setFeatured(d.branches || []));
  }, []);

  return (
    <div className="space-y-10 pb-12">
      <section className="bg-slate-900 text-white py-14 px-4 text-center space-y-5">
        <h1 className="text-3xl sm:text-5xl font-bold">Discover & Book Great Restaurants</h1>
        <form onSubmit={(e) => { e.preventDefault(); navigate(`/search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}`); }} className="flex flex-col sm:flex-row gap-2 max-w-xl mx-auto">
          <select value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-2.5 rounded-lg text-slate-900 bg-white">
            <option value="Bengaluru">Bengaluru</option>
            <option value="All">All Cities</option>
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search restaurant..." className="flex-1 px-3 py-2.5 rounded-lg text-slate-900" />
          <button className="px-5 py-2.5 bg-orange-600 rounded-lg font-semibold">Search</button>
        </form>
      </section>

      <section className="max-w-6xl mx-auto px-4">
        <h2 className="text-xl font-bold mb-4">Featured Restaurants</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featured.map((b) => (
            <Link key={b._id} to={`/restaurant/${b.restaurant?.slug}`} className="bg-white rounded-xl border p-4 hover:shadow">
              <div className="font-bold text-lg">{b.restaurant?.name}</div>
              <div className="text-sm text-slate-500">{b.name} • {b.city}</div>
              <div className="text-xs text-orange-600 mt-1">{b.restaurant?.cuisines?.join(', ')}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Search() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  const [city, setCity] = useState(sp.get('city') || '');
  const [cuisine, setCuisine] = useState(sp.get('cuisine') || '');
  const [priceRange, setPriceRange] = useState('All');
  const [minRating, setMinRating] = useState('0');
  const [openNow, setOpenNow] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [results, setResults] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (city) params.set('city', city);
    if (cuisine) params.set('cuisine', cuisine);
    fetch(`/api/v1/public/search?${params}`).then((r) => r.json()).then((d) => setResults(d.branches || []));
  }, [q, city, cuisine]);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-4">
      <h1 className="text-2xl font-bold">Search Restaurants</h1>
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name..." className="px-3 py-2 border rounded-lg bg-white text-sm" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City..." className="px-3 py-2 border rounded-lg bg-white text-sm" />
        <input value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Cuisine..." className="px-3 py-2 border rounded-lg bg-white text-sm" />
        <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
          <option value="All">All Prices</option>
          <option value="₹">₹ Budget</option>
          <option value="₹₹">₹₹ Mid</option>
          <option value="₹₹₹">₹₹₹ Fine</option>
        </select>
        <select value={minRating} onChange={(e) => setMinRating(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
          <option value="0">Any Rating</option>
          <option value="4">4.0+ ★</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
          <option value="relevance">Relevance</option>
          <option value="distance">Distance</option>
          <option value="rating">Rating</option>
        </select>
      </div>
      <label className="inline-flex items-center gap-2 text-xs">
        <input type="checkbox" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} /> Open Now
      </label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {results.map((b) => (
          <Link key={b._id} to={`/restaurant/${b.restaurant?.slug}`} className="p-4 bg-white rounded-xl border hover:shadow">
            <div className="font-bold">{b.restaurant?.name}</div>
            <div className="text-sm text-slate-500">{b.name} • {b.city}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function RestaurantPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch(`/api/v1/public/restaurants/${slug}`).then((r) => r.json()).then(setData);
  }, [slug]);

  if (!data?.restaurant) return <div className="p-8">Loading...</div>;
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="p-6 bg-orange-600 text-white rounded-2xl flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">{data.restaurant.name}</h1>
          <p className="text-sm mt-1">{data.restaurant.cuisines?.join(' • ')}</p>
        </div>
        <Link to={`/book/${data.restaurant.slug}`} className="px-4 py-2 bg-white text-orange-600 font-semibold rounded-lg text-sm">Book a Table</Link>
      </div>
      <div>
        <h2 className="font-bold text-lg mb-2">Opening Hours & Gallery</h2>
        <p className="text-sm text-slate-600 mb-3">Open Daily: 11:00 AM – 11:00 PM</p>
        <div className="grid grid-cols-3 gap-2">
          <div className="h-24 bg-slate-200 rounded-lg" />
          <div className="h-24 bg-slate-200 rounded-lg" />
          <div className="h-24 bg-slate-200 rounded-lg" />
        </div>
      </div>
      <div>
        <h2 className="font-bold text-lg mb-2">Menu ({data.items?.length || 0} items)</h2>
        <DigitalMenu items={data.items || []} />
      </div>
    </div>
  );
}

function BookTablePage() {
  const { slug } = useParams();
  const [restData, setRestData] = useState(null);
  const [branchId, setBranchId] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [slotStart, setSlotStart] = useState(() => new Date(Date.now() + 3600000).toISOString().slice(0, 16));
  const [availCount, setAvailCount] = useState(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/v1/public/restaurants/${slug}`).then((r) => r.json()).then((d) => {
      setRestData(d);
      if (d.branches?.[0]) setBranchId(d.branches[0]._id);
    });
  }, [slug]);

  const checkAvail = async () => {
    if (!branchId) return;
    const res = await fetch(`/api/v1/bookings/availability?branchId=${branchId}&partySize=${partySize}&slotStart=${new Date(slotStart).toISOString()}`);
    const d = await res.json();
    setAvailCount(d.availableCount ?? 0);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        restaurantId: restData.restaurant._id,
        branchId,
        guestName,
        guestPhone,
        partySize: Number(partySize),
        slotStart: new Date(slotStart).toISOString(),
        specialRequest,
      }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || 'Booking failed');
    setConfirmed(d.booking);
  };

  if (confirmed) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white rounded-xl border border-emerald-200 space-y-2">
        <h1 className="text-xl font-bold text-emerald-700">Booking {confirmed.status}!</h1>
        <p className="text-sm text-slate-600">Booking ID: <code>{confirmed._id}</code></p>
        <p className="text-sm text-slate-600">{confirmed.guestName} • {confirmed.partySize} guests</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-md mx-auto my-10 p-6 bg-white rounded-xl border space-y-3">
      <h1 className="text-xl font-bold">Book a Table ({restData?.restaurant?.name || slug})</h1>
      {error && <div className="p-2 bg-red-50 text-red-700 text-xs rounded">{error}</div>}
      <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
        {restData?.branches?.map((b) => <option key={b._id} value={b._id}>{b.name} ({b.city})</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" min={1} max={20} value={partySize} onChange={(e) => setPartySize(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
        <input type="datetime-local" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
      </div>
      <button type="button" onClick={checkAvail} className="w-full py-1.5 border rounded-lg text-xs">
        Check Availability {availCount !== null ? `(${availCount} tables free)` : ''}
      </button>
      <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your Name" className="w-full px-3 py-2 border rounded-lg text-sm" />
      <input required value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="Phone" className="w-full px-3 py-2 border rounded-lg text-sm" />
      <input value={specialRequest} onChange={(e) => setSpecialRequest(e.target.value)} placeholder="Special request (optional)" className="w-full px-3 py-2 border rounded-lg text-sm" />
      <button className="w-full py-2.5 bg-orange-600 text-white rounded-lg font-medium">Confirm Booking</button>
    </form>
  );
}

function CustomerLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error || 'Login failed');
    navigate(data.redirectTo || '/account');
  };

  return (
    <div className="max-w-md mx-auto my-12 p-6 bg-white rounded-xl shadow border">
      <h1 className="text-2xl font-bold mb-1">Customer Sign In</h1>
      {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
      <form onSubmit={submit} className="space-y-3">
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full px-3 py-2 border rounded-lg" />
        <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full px-3 py-2 border rounded-lg" />
        <button className="w-full py-2.5 bg-orange-600 text-white rounded-lg font-medium">Sign In</button>
      </form>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <header className="bg-white border-b px-6 h-16 flex items-center justify-between">
          <Link to="/" className="font-bold text-xl text-orange-600">XYZ Customer</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/search">Discover</Link>
            <Link to="/login">Login</Link>
            <a href="http://localhost:5001/owner/onboarding" className="px-3 py-1.5 bg-orange-600 text-white rounded-lg">Register your restaurant</a>
          </nav>
        </header>
        <main className="flex-1 max-w-7xl mx-auto w-full">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/restaurant/:slug" element={<RestaurantPage />} />
            <Route path="/restaurant/:slug/branch/:branchSlug" element={<RestaurantPage />} />
            <Route path="/book/:slug" element={<BookTablePage />} />
            <Route path="/login" element={<CustomerLogin />} />
            <Route path="/forgot-password" element={<div className="max-w-md mx-auto my-12 p-6 bg-white rounded-xl border"><h1 className="text-xl font-bold mb-2">Forgot Password (Mock Mode)</h1><p className="text-sm text-slate-500">Reset link sent to your email.</p></div>} />
            <Route path="/verify-email" element={<div className="max-w-md mx-auto my-12 p-6 bg-white rounded-xl border"><h1 className="text-xl font-bold mb-2">Email Verified (Mock Mode)</h1></div>} />
            <Route path="/account" element={<div className="p-8 text-2xl font-bold">Customer Account</div>} />
            <Route path="/help" element={<div className="p-8">Help & FAQ</div>} />
            <Route path="/terms" element={<div className="p-8">Terms of Service</div>} />
            <Route path="/privacy" element={<div className="p-8">Privacy Policy</div>} />
            <Route path="/refund-policy" element={<div className="p-8">Cancellation & Refund Policy</div>} />
          </Routes>
        </main>
        <footer className="bg-white border-t py-6 text-center text-xs text-slate-500 space-x-4">
          <Link to="/help">Help/FAQ</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/refund-policy">Refund Policy</Link>
          <a href="http://localhost:5001/">Staff Login</a>
          <a href="http://localhost:5002/">Admin Login</a>
        </footer>
      </div>
    </BrowserRouter>
  );
}
