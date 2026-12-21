import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [staffProfile, setStaffProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('gh_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authApi.getProfile();
      setUser(data.user);
      setStaffProfile(data.staffProfile || null);
    } catch {
      localStorage.removeItem('gh_token');
      setUser(null);
      setStaffProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem('gh_token', data.token);
    setUser(data.user);
    setStaffProfile(data.staffProfile || null);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem('gh_token', data.token);
    setUser(data.user);
    setStaffProfile(null);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('gh_token');
    setUser(null);
    setStaffProfile(null);
  };

  const refreshProfile = async () => {
    const data = await authApi.getProfile();
    setUser(data.user);
    setStaffProfile(data.staffProfile || null);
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
