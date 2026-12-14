import { useMemo, useState } from 'react';

import api, { ACCESS_TOKEN_KEY } from '../services/api';
import AuthContext from './auth-context';

const USER_KEY = 'qr-ticketing-user';

function readStoredUser() {
  try {
    const stored = window.localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    window.localStorage.removeItem(USER_KEY);
    return null;
  }
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  function saveSession(session) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, session.access);
    window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    setUser(session.user);
  }

  async function login(credentials) {
    const session = await api.login(credentials);
    saveSession(session);
    return session.user;
  }

  async function register(details) {
    await api.register(details);
    return login({ email: details.email, password: details.password });
  }

  function logout() {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    setUser(null);
  }

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user && window.localStorage.getItem(ACCESS_TOKEN_KEY)),
    login,
    register,
    logout,
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
