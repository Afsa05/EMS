import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_KEY } from '../api/axios';
import { getMeApi, loginApi } from '../api/authApi';
import { getLeaveSummaryApi } from '../api/leaveApi';
import { hasPermission as checkPermission } from '../utils/permissions';
import { ToastContext } from './ToastContext';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useContext(ToastContext);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [appName, setAppName] = useState('TeamHub');
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setPendingLeaveCount(0);
  }, []);

  const refreshLeaveSummary = useCallback(async (targetUser = null) => {
    const activeUser = targetUser || user;
    if (!activeUser) {
      setPendingLeaveCount(0);
      return;
    }
    if (
      checkPermission(activeUser, 'leaves', 'view') &&
      checkPermission(activeUser, 'leaves', 'edit')
    ) {
      try {
        const res = await getLeaveSummaryApi();
        setPendingLeaveCount(res.data?.teamPendingCount || 0);
      } catch {
        // ignore if leaves disabled
      }
    } else {
      setPendingLeaveCount(0);
    }
  }, [user]);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setPendingLeaveCount(0);
      setLoading(false);
      return null;
    }

    try {
      const res = await getMeApi();
      const loadedUser = res.data?.user || null;
      setUser(loadedUser);
      await refreshLeaveSummary(loadedUser);
      return loadedUser;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession, refreshLeaveSummary]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      const msg = event.detail?.message || 'Session expired, please log in again.';
      clearSession();
      toast?.error(msg);
    };

    const handleForbidden = () => {
      refreshUser();
    };

    window.addEventListener('teamhub:unauthorized', handleUnauthorized);
    window.addEventListener('teamhub:forbidden', handleForbidden);
    return () => {
      window.removeEventListener('teamhub:unauthorized', handleUnauthorized);
      window.removeEventListener('teamhub:forbidden', handleForbidden);
    };
  }, [clearSession, refreshUser, toast]);

  const login = useCallback(
    async (credentials) => {
      const res = await loginApi(credentials);
      const { token, user: loggedInUser } = res.data;
      localStorage.setItem(TOKEN_KEY, token);
      setUser(loggedInUser);
      await refreshLeaveSummary(loggedInUser);
      return loggedInUser;
    },
    [refreshLeaveSummary]
  );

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
        pendingLeaveCount,
        refreshLeaveSummary,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
