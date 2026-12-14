import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import TicketCard from '../components/TicketCard';
import api from '../services/api';

/* Decorative QR-style pattern for the sample boarding pass */
function MiniQr() {
  const size = 17;
  const cells = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inFinder = (x < 8 && y < 8) || (x > 8 && y < 8) || (x < 8 && y > 8);
      if (!inFinder && (x * 5 + y * 11 + x * y) % 3 === 0) {
        cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
      }
    }
  }
  const finder = (x, y) => (
    <g key={`f${x}${y}`}>
      <rect x={x + 0.5} y={y + 0.5} width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );
  return (
    <svg className="pass-qr" viewBox={`0 0 ${size} ${size}`} fill="currentColor" aria-hidden="true">
      {cells}
      {finder(0, 0)}
      {finder(10, 0)}
      {finder(0, 10)}
    </svg>
  );
}

function BoardingPass() {
  return (
    <div className="pass-wrap" aria-hidden="true">
      <div className="pass">
        <div className="pass-top">
          <div className="pass-head">
            <strong>Wayfare</strong>
            <span className="pass-chip">Ready to board</span>
          </div>
          <div className="pass-route">
            <div><small>From</small><strong>Algiers</strong></div>
            <span className="route-line" />
            <div><small>To</small><strong>Oran</strong></div>
          </div>
          <div className="pass-meta">
            <div><small>Date</small><strong>12 Dec</strong></div>
            <div><small>Departs</small><strong>08:30</strong></div>
            <div><small>Seat</small><strong>14B</strong></div>
          </div>
        </div>
        <div className="pass-bottom">
          <MiniQr />
          <p><strong>One scan, one ride.</strong>Your code works once, then it’s done.</p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { title: 'Find a trip', text: 'Search by city and date, or browse every upcoming departure.' },
  { title: 'Book your seat', text: 'Sign in, confirm the trip and your seat is reserved.' },
  { title: 'Get your QR ticket', text: 'Your ticket and its code are saved in My tickets.' },
  { title: 'Board', text: 'Staff validate your code at the door. It works once.' },
];

function Home() {
  const [filters, setFilters] = useState({ origin: '', destination: '', date: '' });
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState({});

  useEffect(() => {
    let active = true;
    api.listTrips(search)
      .then((results) => {
        if (active) setTrips(Array.isArray(results) ? results : results.results || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search]);

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function submitSearch(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSearch({ ...filters });
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">A better way to get there</span>
            <h1>Your next journey starts with a seat.</h1>
            <p>Find a route, book in a few taps, and keep your QR ticket ready for boarding.</p>
          </div>
          <BoardingPass />
        </div>
        <div className="container">
          <form className="search-panel" onSubmit={submitSearch}>
            <div className="field">
              <label htmlFor="origin">From</label>
              <input id="origin" name="origin" placeholder="Departure city" value={filters.origin} onChange={updateFilter} />
            </div>
            <div className="field">
              <label htmlFor="destination">To</label>
              <input id="destination" name="destination" placeholder="Where are you going?" value={filters.destination} onChange={updateFilter} />
            </div>
            <div className="field">
              <label htmlFor="date">Travel date</label>
              <input id="date" name="date" type="date" value={filters.date} onChange={updateFilter} />
            </div>
            <button className="button" type="submit">Search trips</button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Ready when you are</span>
              <h2>{Object.values(search).some(Boolean) ? 'Trips for your search' : 'Upcoming trips'}</h2>
              <p>Choose your route and reserve your seat.</p>
            </div>
            <Link className="button-secondary" to="/booking">Browse all trips</Link>
          </div>
          {loading && <div className="loading" role="status">Finding available trips…</div>}
          {!loading && error && (
            <div className="empty-state" role="alert">
              <h3>Trips are temporarily unavailable</h3>
              <p>{error}</p>
              <button className="button-secondary" onClick={() => setSearch({ ...search })} type="button">Try again</button>
            </div>
          )}
          {!loading && !error && trips.length === 0 && (
            <div className="empty-state">
              <h3>No trips match your search</h3>
              <p>Try another city or travel date.</p>
            </div>
          )}
          {!loading && !error && trips.length > 0 && (
            <div className="trip-grid">
              {trips.slice(0, 6).map((trip) => <TicketCard key={trip.id} trip={trip} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section steps-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">How it works</span>
              <h2>From search to seat in four steps</h2>
            </div>
          </div>
          <ol className="steps">
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

export default Home;