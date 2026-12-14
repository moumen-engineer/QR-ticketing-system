const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const ACCESS_TOKEN_KEY = 'qr-ticketing-access';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === 'string') return data.detail;
  if (typeof data?.message === 'string') return data.message;
  if (data && typeof data === 'object') {
    const firstError = Object.values(data).flat(Infinity).find((value) => typeof value === 'string');
    if (firstError) return firstError;
  }
  return fallback;
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body) headers.set('Content-Type', 'application/json');

  const token = window.localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('Could not reach the service. Check your connection and try again.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;
  if (!response.ok) {
    throw new ApiError(getErrorMessage(data, `Request failed (${response.status}).`), response.status);
  }
  return data;
}

const api = {
  listTrips(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    const query = params.toString();
    return request(`/trips/${query ? `?${query}` : ''}`);
  },
  getTrip(id) {
    return request(`/trips/${encodeURIComponent(id)}/`);
  },
  register(payload) {
    return request('/auth/register/', { method: 'POST', body: JSON.stringify(payload) });
  },
  login(payload) {
    return request('/auth/login/', { method: 'POST', body: JSON.stringify(payload) });
  },
  listBookings() {
    return request('/bookings/');
  },
  createBooking(tripId) {
    return request('/bookings/', {
      method: 'POST',
      body: JSON.stringify({ trip: Number(tripId) }),
    });
  },
  validateTicket(ticketCode) {
    return request('/validate/', {
      method: 'POST',
      body: JSON.stringify({ ticket_code: ticketCode }),
    });
  },
};

export { ACCESS_TOKEN_KEY };
export default api;
