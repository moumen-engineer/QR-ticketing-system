const HISTORY_KEY = 'qr-ticketing-validation-history';

export function getValidationHistory() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    window.localStorage.removeItem(HISTORY_KEY);
    return [];
  }
}

export function saveValidation(record) {
  const history = [record, ...getValidationHistory()].slice(0, 50);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}
