import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'gh_token';
const USER_KEY = 'gh_user';

const readStoredToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const readStoredUser = () => {
  try {
    const raw = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const persistSession = (token, user) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_KEY, token);
    }
    if (user) {
      const serialized = JSON.stringify(user);
      sessionStorage.setItem(USER_KEY, serialized);
      localStorage.setItem(USER_KEY, serialized);
    }
  } catch {
    // ignore storage errors
  }
};

const clearSession = () => {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => (readStoredToken() ? readStoredUser() : null));
  const [staffProfile, setStaffProfile] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(readStoredToken()));

  const loadUser = useCallback(async () => {
    const token = readStoredToken();
    if (!token) {
      setUser(null);
      setStaffProfile(null);
      setLoading(false);
      return;
    }
    // Pin this tab's token in sessionStorage so opening/logging into another tab never switches this tab on refresh
    try {
      if (!sessionStorage.getItem(TOKEN_KEY)) {
        sessionStorage.setItem(TOKEN_KEY, token);
        const cachedUser = localStorage.getItem(USER_KEY);
        if (cachedUser) sessionStorage.setItem(USER_KEY, cachedUser);
      }
    } catch {
      // ignore
    }

    try {
      const data = await authApi.getProfile();
      setUser(data.user);
      setStaffProfile(data.staffProfile || null);
      try {
        sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
        // Only mirror into localStorage if it still holds the same token
        if (localStorage.getItem(TOKEN_KEY) === token) {
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        }
      } catch {
        // ignore
      }
    } catch (err) {
      // Only log out on real auth rejection (401/403), not on transient network/server errors
      if (err.status === 401 || err.status === 403) {
        clearSession();
        setUser(null);
        setStaffProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    persistSession(data.token, data.user);
    setUser(data.user);
    setStaffProfile(data.staffProfile || null);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    persistSession(data.token, data.user);
    setUser(data.user);
    setStaffProfile(null);
    return data.user;
  };

  const logout = () => {
    clearSession();
    setUser(null);
    setStaffProfile(null);
  };

  const refreshProfile = async () => {
    const data = await authApi.getProfile();
    setUser(data.user);
    setStaffProfile(data.staffProfile || null);
    try {
      const serialized = JSON.stringify(data.user);
      sessionStorage.setItem(USER_KEY, serialized);
      if (localStorage.getItem(TOKEN_KEY) === sessionStorage.getItem(TOKEN_KEY)) {
        localStorage.setItem(USER_KEY, serialized);
      }
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        staffProfile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
