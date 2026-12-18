import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './contextInstances';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('homevilla-token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('homevilla-token')));

  const fetchCurrentUser = useCallback(async () => {
    const stored = localStorage.getItem('homevilla-token');
    if (!stored) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      setToken(stored);
      const { data } = await api.get('/auth/me');
      setUser(data.data);
      return data.data;
    } catch {
      localStorage.removeItem('homevilla-token');
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const stored = localStorage.getItem('homevilla-token');
    if (!stored) return undefined;
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) setUser(res.data.data);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem('homevilla-token');
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      localStorage.removeItem('homevilla-token');
      setToken(null);
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('homevilla:unauthorized', onUnauthorized);
    return () => window.removeEventListener('homevilla:unauthorized', onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { token: nextToken, user: loggedInUser } = data.data;
    localStorage.setItem('homevilla-token', nextToken);
    setToken(nextToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = () => {
    localStorage.removeItem('homevilla-token');
    setToken(null);
    setUser(null);
  };

  const hasPermission = useCallback(
    (...required) => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;
      if (!required.length) return true;
      const perms = new Set(user.permissions || []);
      return required.some((p) => perms.has(p));
    },
    [user]
  );

  const hasAllPermissions = useCallback(
    (...required) => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;
      if (!required.length) return true;
      const perms = new Set(user.permissions || []);
      return required.every((p) => perms.has(p));
    },
    [user]
  );

  const getHomePath = useCallback(() => {
    if (!user) return '/login';
    return user.role === 'FIELD_AGENT' ? '/field' : '/admin';
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        logout,
        hasPermission,
        hasAllPermissions,
        getHomePath,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
