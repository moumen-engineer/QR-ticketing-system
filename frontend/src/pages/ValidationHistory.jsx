import { useState } from 'react';

import { getValidationHistory } from '../services/validationHistory';

function ValidationHistory() {
  const [history] = useState(getValidationHistory);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">Recent checks</span>
          <h1 className="page-title">Validation history</h1>
          <p className="page-intro">Recent ticket checks saved in this browser (up to 50 entries).</p>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <h3>No ticket checks yet</h3>
            <p>After you validate a ticket, the result will show up here on this device.</p>
          </div>
        ) : (
          <div className="history-list">
            {history.map((record) => (
              <article className="history-item" key={record.id}>
                <span className="ticket-code">{record.ticket_code}</span>
                <span className={`ticket-status${record.status === 'VALID' ? '' : ' used'}`}>{record.status.replace('_', ' ')}</span>
                <time dateTime={record.checked_at}>{new Date(record.checked_at).toLocaleString()}</time>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default ValidationHistory;