import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from the stored token on first load.
  useEffect(() => {
    async function restoreSession() {
      try {
        if (!localStorage.getItem('hue_token')) return;
        const { data } = await api.get('/auth/me');
        setUser(data.user);
      } catch {
        // A 401 is already handled by the api interceptor (token removed, redirect to /login).
      } finally {
        setLoading(false);
      }
    }
    restoreSession();
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('hue_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function signup(username, email, password) {
    const { data } = await api.post('/auth/signup', { username, email, password });
    localStorage.setItem('hue_token', data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('hue_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, login, signup, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// The hook lives beside its provider; fast refresh only warns, so silence the lint rule here.
// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
