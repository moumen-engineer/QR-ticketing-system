import { Link } from 'react-router-dom';

function formatDate(value) {
  if (!value) return 'Date to be confirmed';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`));
}

function formatTime(value) {
  if (!value) return '--:--';
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(`1970-01-01T${value}`));
}

function TicketCard({ trip }) {
  const seatsLeft = Number(trip.seats_left ?? 0);
  return (
    <article className="trip-card">
      <div className="trip-main">
        <div className="trip-meta">
          <span>{formatDate(trip.departure_date)}</span>
        </div>
        <div className="trip-route">
          <span className="city">{trip.origin}</span>
          <span className="route-line" aria-hidden="true" />
          <span className="route-arrow" aria-hidden="true">→</span>
          <span className="city">{trip.destination}</span>
        </div>
        <div className="trip-time">
          <span>Departs {formatTime(trip.departure_time)}</span>
          <span>Arrives {formatTime(trip.arrival_time)}</span>
        </div>
      </div>
      <div className="trip-stub">
        <span className="price">{Number(trip.price).toFixed(2)} <small>per seat</small></span>
        <span className={`seats${seatsLeft > 0 && seatsLeft <= 5 ? ' low' : ''}`}>
          {seatsLeft > 0 ? `${seatsLeft} seats left` : 'Sold out'}
        </span>
        {seatsLeft > 0 ? (
          <Link className="button" to={`/booking?trip=${trip.id}`}>Choose trip</Link>
        ) : (
          <button className="button-secondary" disabled type="button">Full</button>
        )}
      </div>
    </article>
  );
}

export default TicketCard;