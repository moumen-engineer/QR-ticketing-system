import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../context/useAuth';
import api from '../services/api';

function formatDate(value) {
  if (!value) return 'Date to be confirmed';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`));
}

function MyTickets() {
  const { isAuthenticated } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    let active = true;
    api.listBookings()
      .then((results) => {
        if (active) setTickets(Array.isArray(results) ? results : results.results || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [isAuthenticated]);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading page-heading-row">
          <div>
            <span className="eyebrow">Your travel wallet</span>
            <h1 className="page-title">My tickets</h1>
            <p className="page-intro">Your bookings and boarding QR codes, all in one place.</p>
          </div>
          <Link className="button" to="/booking">Book a trip</Link>
        </div>
        {!isAuthenticated && (
          <div className="empty-state">
            <h3>Sign in to see your tickets</h3>
            <p>Your bookings are linked to your account.</p>
            <Link className="button" to="/account">Sign in</Link>
          </div>
        )}
        {loading && <div className="loading" role="status">Loading your tickets…</div>}
        {!loading && error && <div className="form-error" role="alert">{error}</div>}
        {!loading && !error && isAuthenticated && tickets.length === 0 && (
          <div className="empty-state">
            <h3>No bookings yet</h3>
            <p>Find a trip and your ticket will appear here after booking.</p>
            <Link className="button" to="/">Explore trips</Link>
          </div>
        )}
        {!loading && !error && tickets.length > 0 && (
          <div className="ticket-grid">
            {tickets.map((ticket) => (
              <article className="ticket-card" key={ticket.id}>
                <div className="ticket-top">
                  <strong>Wayfare ticket</strong>
                  <span className={`ticket-status${ticket.is_used ? ' used' : ''}`}>{ticket.is_used ? 'Used' : 'Ready'}</span>
                </div>
                <div className="ticket-route">
                  <div><small>From</small><strong>{ticket.origin}</strong></div>
                  <span className="route-arrow" aria-hidden="true">→</span>
                  <div><small>To</small><strong>{ticket.destination}</strong></div>
                </div>
                <div className="ticket-foot">
                  <span>{formatDate(ticket.departure_date)} · {ticket.departure_time}</span>
                  <Link className="inline-link" to={`/tickets/${ticket.id}`}>Open ticket</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default MyTickets;