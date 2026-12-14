import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import TicketCard from '../components/TicketCard';
import { useAuth } from '../context/useAuth';
import api from '../services/api';

function Booking() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tripId = searchParams.get('trip');
  const [trip, setTrip] = useState(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadTrips = tripId ? api.getTrip(tripId).then((result) => {
      if (active) setTrip(result);
    }) : api.listTrips().then((result) => {
      if (active) setTrips(Array.isArray(result) ? result : result.results || []);
    });
    loadTrips.catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [tripId]);

  async function bookSeat() {
    if (!isAuthenticated) {
      navigate(`/account?next=${encodeURIComponent(`/booking?trip=${trip.id}`)}`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const booking = await api.createBooking(trip.id);
      navigate(`/tickets/${booking.id}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <section className="page-section"><div className="container loading">Loading trip details…</div></section>;
  if (error && !trip && !trips.length) {
    return (
      <section className="page-section">
        <div className="container empty-state" role="alert">
          <h3>We couldn’t load the trip</h3><p>{error}</p><Link className="button" to="/">Search again</Link>
        </div>
      </section>
    );
  }

  if (!tripId) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="page-heading">
            <span className="eyebrow">Choose your ride</span>
            <h1 className="page-title">Book a trip</h1>
            <p className="page-intro">Select an available departure to reserve your seat.</p>
          </div>
          {trips.length ? <div className="trip-grid">{trips.map((item) => <TicketCard key={item.id} trip={item} />)}</div> : (
            <div className="empty-state"><h3>No trips are available</h3><p>Check back soon or try another date.</p><Link className="button" to="/">Back to search</Link></div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">One more step</span>
          <h1 className="page-title">Confirm your seat</h1>
          <p className="page-intro">Review your trip before completing the booking.</p>
        </div>
        {trip && (
          <div className="panel" style={{ maxWidth: 650 }}>
            <div className="trip-meta"><span>{trip.departure_date}</span><span>{trip.seats_left} seats left</span></div>
            <div className="trip-route">
              <span className="city">{trip.origin}</span><span className="route-line" /><span className="route-arrow">→</span><span className="city">{trip.destination}</span>
            </div>
            <p className="form-note">Departure {trip.departure_time} · Arrival {trip.arrival_time}</p>
            <div className="trip-card-footer">
              <span className="price">{Number(trip.price).toFixed(2)} <small>per seat</small></span>
              {isAuthenticated ? (
                <button className="button" disabled={submitting || Number(trip.seats_left) <= 0} onClick={bookSeat} type="button">
                  {submitting ? 'Booking…' : 'Confirm booking'}
                </button>
              ) : (
                <button className="button" onClick={bookSeat} type="button">Sign in to continue</button>
              )}
            </div>
            {!isAuthenticated && <p className="form-note" style={{ marginTop: 16 }}>Sign in or create an account to finish your booking.</p>}
            {error && <p className="form-error" role="alert" style={{ marginTop: 16 }}>{error}</p>}
          </div>
        )}
        {error && trip && <p className="form-error" role="alert" style={{ maxWidth: 650, marginTop: 16 }}>{error}</p>}
      </div>
    </section>
  );
}

export default Booking;