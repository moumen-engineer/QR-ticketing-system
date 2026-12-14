import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useAuth } from '../context/useAuth';
import api from '../services/api';

function TicketDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    let active = true;
    api.listBookings()
      .then((results) => {
        const bookings = Array.isArray(results) ? results : results.results || [];
        const match = bookings.find((booking) => String(booking.id) === id);
        if (active && match) setTicket(match);
        else if (active) setError('Ticket not found in your account.');
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, isAuthenticated]);

  if (loading) return <section className="page-section"><div className="container loading">Loading your ticket…</div></section>;

  return (
    <section className="page-section">
      <div className="container">
        {!isAuthenticated ? (
          <div className="empty-state"><h3>Sign in to view this ticket</h3><p>Tickets are private to the account that booked them.</p><Link className="button" to="/account">Sign in</Link></div>
        ) : error ? (
          <div className="empty-state" role="alert"><h3>Ticket unavailable</h3><p>{error}</p><Link className="button" to="/tickets">Back to my tickets</Link></div>
        ) : ticket && (
          <>
            <div className="page-heading page-heading-row">
              <div><span className="eyebrow">Booking confirmed</span><h1 className="page-title">Your ticket</h1></div>
              <Link className="button-secondary" to="/tickets">All tickets</Link>
            </div>
            <div className="ticket-detail-layout">
              <article className="panel">
                <div className="ticket-top" style={{ padding: '0 0 18px' }}>
                  <strong>Wayfare boarding pass</strong>
                  <span className={`ticket-status${ticket.is_used ? ' used' : ''}`}>{ticket.is_used ? 'Used' : 'Ready to board'}</span>
                </div>
                <div className="detail-list">
                  <div className="detail-row"><span><small>From</small><strong>{ticket.origin}</strong></span><strong>→</strong><span><small>To</small><strong>{ticket.destination}</strong></span></div>
                  <div className="detail-row"><span><small>Travel date</small><strong>{ticket.departure_date}</strong></span><span><small>Departure</small><strong>{ticket.departure_time}</strong></span></div>
                  <div className="detail-row"><span><small>Arrival</small><strong>{ticket.arrival_time}</strong></span><span><small>Fare</small><strong>{ticket.price}</strong></span></div>
                  <div className="detail-row"><span><small>Ticket code</small><strong className="ticket-code">{ticket.ticket_code}</strong></span></div>
                </div>
              </article>
              <aside className="panel qr-panel">
                {ticket.qr_code && <img src={ticket.qr_code} alt={`QR code for ticket ${ticket.ticket_code}`} />}
                <h3>Show this code at boarding</h3>
                <p>Keep this QR code ready. Each ticket can be validated once.</p>
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default TicketDetails;