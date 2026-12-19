import axios from 'axios';

// All requests share the API base URL from client/.env.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// Attach the stored JWT (if any) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hue_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A failed login/signup is a form error, not an expired session, so it must not redirect.
const AUTH_ATTEMPTS = ['/auth/login', '/auth/signup'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthAttempt = AUTH_ATTEMPTS.some((path) => url.startsWith(path));

    // Any other 401 means the session is gone: drop the token and go to /login.
    if (error.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem('hue_token');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
