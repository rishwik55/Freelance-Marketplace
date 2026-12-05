import React, { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';

const AuthContext = createContext(null);

export const BACKEND_URL = 'http://localhost:5000';
const CACHED_USER_KEY = 'user';
const PROACTIVE_REFRESH_BUFFER_MS = 60 * 1000;
const DEFAULT_PROACTIVE_REFRESH_MS = 13 * 60 * 1000;

const readCachedUser = () => {
  try {
    const raw = localStorage.getItem(CACHED_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeCachedUser = (userData) => {
  try {
    if (userData) {
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(userData));
    } else {
      localStorage.removeItem(CACHED_USER_KEY);
    }
  } catch {
    // Ignore storage quota / serialization errors
  }
};

const getTokenRefreshDelayMs = (jwtToken) => {
  try {
    const payloadPart = jwtToken.split('.')[1];
    if (!payloadPart) return DEFAULT_PROACTIVE_REFRESH_MS;
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded.exp !== 'number') return DEFAULT_PROACTIVE_REFRESH_MS;
    const msUntilRefresh = (decoded.exp * 1000) - Date.now() - PROACTIVE_REFRESH_BUFFER_MS;
    return Math.max(msUntilRefresh, 10 * 1000);
  } catch {
    return DEFAULT_PROACTIVE_REFRESH_MS;
  }
};

const isAuthFailureStatus = (status) => status === 401 || status === 403;

export const AuthProvider = ({ children }) => {
  const initialToken = localStorage.getItem('token') || null;
  const [token, setToken] = useState(initialToken);
  const [user, setUser] = useState(() => (initialToken ? readCachedUser() : null));
  const [loading, setLoading] = useState(Boolean(initialToken));
  const [error, setError] = useState(null);
  const [sessionError, setSessionError] = useState(null);

  const refreshPromiseRef = useRef(null);
  const skipVerifyTokenRef = useRef(null);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const clearLocalSession = useCallback(() => {
    localStorage.removeItem('token');
    writeCachedUser(null);
    skipVerifyTokenRef.current = null;
    setToken(null);
    setUser(null);
    setSessionError(null);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('token', nextToken);
    writeCachedUser(nextUser);
    skipVerifyTokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    setSessionError(null);
  }, []);

  const refreshAccessToken = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const requestPromise = (async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (response.ok && data?.status === 'success' && data.token) {
          persistSession(data.token, data.user);
          return { ok: true, token: data.token, user: data.user };
        }

        if (isAuthFailureStatus(response.status)) {
          clearLocalSession();
          return { ok: false, authInvalid: true, status: response.status };
        }

        // Preserve session on 5xx / transient server errors
        setSessionError('Temporary server error while refreshing session.');
        return { ok: false, transient: true, status: response.status };
      } catch (err) {
        console.error('Session refresh network error:', err);
        setSessionError('Unable to reach server. Preserving current session.');
        return { ok: false, transient: true, error: err };
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = requestPromise;
    return requestPromise;
  }, [clearLocalSession, persistSession]);

  const verifySession = useCallback(async (activeToken) => {
    if (!activeToken) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        }
      });

      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok && data?.status === 'success') {
        writeCachedUser(data.user);
        setUser(data.user);
        setSessionError(null);
        return;
      }

      if (isAuthFailureStatus(response.status)) {
        const refreshed = await refreshAccessToken();
        if (!refreshed.ok && refreshed.transient) {
          setUser((prev) => prev || readCachedUser());
        }
        return;
      }

      // Non-auth server error (e.g., 5xx): keep existing token and cached user
      setSessionError('Temporary server error while verifying session.');
      setUser((prev) => prev || readCachedUser());
    } catch (err) {
      console.error('Session verification network error:', err);
      setSessionError('Network unavailable. Preserving current session.');
      setUser((prev) => prev || readCachedUser());
    } finally {
      setLoading(false);
    }
  }, [refreshAccessToken]);

  // Verify initial/updated token (skip duplicate check right after login/register/refresh)
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    if (skipVerifyTokenRef.current === token) {
      skipVerifyTokenRef.current = null;
      setLoading(false);
      return;
    }

    verifySession(token);
  }, [token, verifySession]);

  // Proactively refresh short-lived access token before expiry while active
  useEffect(() => {
    if (!token) return undefined;

    const delayMs = getTokenRefreshDelayMs(token);
    const timerId = setTimeout(() => {
      if (tokenRef.current) {
        refreshAccessToken();
      }
    }, delayMs);

    return () => clearTimeout(timerId);
  }, [token, refreshAccessToken]);

  // Login handler
  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      persistSession(data.token, data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const register = async (name, email, password, confirmPassword, role) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password, confirmPassword, role })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // Auto-login upon successful registration (UX choice)
      persistSession(data.token, data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logout = useCallback(async () => {
    const activeToken = tokenRef.current;
    try {
      await fetch(`${BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: activeToken
          ? {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeToken}`
            }
          : { 'Content-Type': 'application/json' }
      });
    } catch (err) {
      console.error('Logout request failed:', err);
    } finally {
      clearLocalSession();
      setError(null);
    }
  }, [clearLocalSession]);

  const value = {
    user,
    token,
    loading,
    error,
    sessionError,
    login,
    register,
    logout,
    refreshAccessToken,
    setError
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
