import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_KEY } from '../api/axios';
import { getMeApi, loginApi } from '../api/authApi';
import { hasPermission as checkPermission } from '../utils/permissions';
import { ToastContext } from './ToastContext';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useContext(ToastContext);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appName, setAppName] = useState('TeamHub');

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await getMeApi();
      const loadedUser = res.data?.user || null;
      setUser(loadedUser);
      return loadedUser;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      const msg = event.detail?.message || 'Session expired. Please log in again.';
      clearSession();
      toast?.error(msg);
    };

    window.addEventListener('teamhub:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('teamhub:unauthorized', handleUnauthorized);
  }, [clearSession, toast]);

  const login = useCallback(async (credentials) => {
    const res = await loginApi(credentials);
    const { token, user: loggedInUser } = res.data;
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const hasPermission = useCallback(
    (moduleName, action = 'view') => checkPermission(user, moduleName, action),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser,
        setUser,
        hasPermission,
        appName,
        setAppName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
