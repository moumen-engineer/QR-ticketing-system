import { useState } from 'react';

import api from '../services/api';
import { saveValidation } from '../services/validationHistory';

function Scanner() {
  const [ticketCode, setTicketCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      const record = await api.validateTicket(ticketCode.trim());
      setResult(record);
      saveValidation(record);
      setTicketCode('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const accepted = result?.status === 'VALID';

  return (
    <section className="page-section">
      <div className="container">
        <div className="panel scanner-panel">
          <span className="eyebrow">Boarding desk</span>
          <h1 className="page-title">Validate a ticket</h1>
          <p className="page-intro">Enter the ticket code shown below its QR image. Validation checks the booking and marks a valid ticket as used.</p>
          <form className="form-grid" onSubmit={submit} style={{ marginTop: 24 }}>
            <div className="field">
              <label htmlFor="ticket_code">Ticket code</label>
              <input id="ticket_code" autoComplete="off" placeholder="Paste or type the UUID" required value={ticketCode} onChange={(event) => setTicketCode(event.target.value)} />
            </div>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button" disabled={submitting || !ticketCode.trim()} type="submit">
              {submitting ? 'Checking ticket…' : 'Validate ticket'}
            </button>
          </form>
          {result && (
            <div className={`scanner-result ${accepted ? 'valid' : 'invalid'}`} role="status">
              <h3>{accepted ? 'Ticket valid' : result.status === 'ALREADY_USED' ? 'Ticket already used' : 'Ticket not valid'}</h3>
              <p>{result.ticket_code} · {new Date(result.checked_at).toLocaleString()}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default Scanner;