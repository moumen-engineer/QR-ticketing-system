import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '../context/useAuth';

function Account() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, login, register } = useAuth();
  const [mode, setMode] = useState(searchParams.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (mode === 'register') await register(form);
      else await login({ email: form.email, password: form.password });
      const requestedPath = searchParams.get('next');
      const destination = requestedPath?.startsWith('/') && !requestedPath.startsWith('//') ? requestedPath : '/tickets';
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (isAuthenticated) {
    return (
      <section className="page-section">
        <div className="container empty-state">
          <h3>You’re signed in</h3><p>Your bookings and tickets are ready whenever you are.</p>
          <Link className="button" to="/tickets">View my tickets</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="container">
        <div className="panel form-panel">
          <span className="eyebrow">{mode === 'register' ? 'Start travelling' : 'Welcome back'}</span>
          <h1 className="page-title">{mode === 'register' ? 'Create your account' : 'Sign in'}</h1>
          <p className="page-intro">{mode === 'register' ? 'Create an account to book trips and access your QR tickets.' : 'Sign in to see your bookings and travel tickets.'}</p>
          <form className="form-grid" onSubmit={submit} style={{ marginTop: 24 }}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label htmlFor="full_name">Full name</label>
                  <input id="full_name" name="full_name" autoComplete="name" required value={form.full_name} onChange={update} />
                </div>
                <div className="field">
                  <label htmlFor="phone">Phone (optional)</label>
                  <input id="phone" name="phone" autoComplete="tel" value={form.phone} onChange={update} />
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={update} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={8} required value={form.password} onChange={update} />
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button" disabled={submitting} type="submit">
              {submitting ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
            </button>
          </form>
          <p className="form-note" style={{ marginTop: 20 }}>
            {mode === 'register' ? 'Already have an account? ' : 'New to Wayfare? '}
            <button className="inline-link" onClick={() => { setError(''); setMode(mode === 'register' ? 'login' : 'register'); }} type="button" style={{ border: 0, padding: 0, background: 'none' }}>
              {mode === 'register' ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}

export default Account;
