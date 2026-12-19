import { createContext, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  getCurrentUserRequest,
  loginRequest,
} from '../services/api';

/*
 * Security Note (Demo vs Production):
 * This demo stores the short-lived JWT access token in sessionStorage so it is
 * automatically cleared when the browser tab closes. However, sessionStorage is
 * readable by JavaScript, which makes it vulnerable to XSS attacks if malicious
 * scripts ever run on the page. Production applications should consider secure,
 * HttpOnly, SameSite cookie-based authentication paired with CSRF protection.
 */

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY)));
  const [authNotice, setAuthNotice] = useState('');

  // Verify existing token on initial load by calling GET /api/auth/me
  useEffect(() => {
    const storedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      return;
    }

    let isMounted = true;

    getCurrentUserRequest()
      .then((res) => {
        if (!isMounted) return;
        const freshUser = res?.data?.user || null;
        if (freshUser) {
          sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser));
          setUser(freshUser);
        } else {
          sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          sessionStorage.removeItem(USER_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        sessionStorage.removeItem(USER_STORAGE_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Listen for 401 events dispatched by the Axios response interceptor
  useEffect(() => {
    function handleUnauthorized(event) {
      setToken(null);
      setUser(null);
      setAuthNotice(
        event.detail?.message || 'Your session has expired. Please log in again.'
      );
    }

    window.addEventListener('lms:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lms:unauthorized', handleUnauthorized);
  }, []);

  async function login(email, password) {
    const res = await loginRequest(email, password);
    const nextToken = res?.data?.token;
    const nextUser = res?.data?.user;

    if (!nextToken || !nextUser) {
      throw new Error('Unexpected response from login server.');
    }

    sessionStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));

    setToken(nextToken);
    setUser(nextUser);
    setAuthNotice('');

    return nextUser;
  }

  function logout(notice = '') {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setAuthNotice(notice);
  }

  function clearAuthNotice() {
    setAuthNotice('');
  }

  const value = {
    token,
    user,
    loading,
    isAuthenticated: Boolean(token && user),
    authNotice,
    login,
    logout,
    clearAuthNotice,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
