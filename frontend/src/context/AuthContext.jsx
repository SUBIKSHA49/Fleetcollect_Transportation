import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authAPI, vehicleAPI } from '../services/api';
import { toInputDateValue } from '../utils/calculations';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('vc_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const syncActiveTripOnSession = useCallback(async () => {
    try {
      const todayIso = toInputDateValue(new Date());
      const { data } = await vehicleAPI.getActiveTrip(todayIso);
      if (data.hasActiveTrip && data.data) {
        localStorage.setItem('vc_active_vehicle_id', data.data.recordId);
      } else {
        // Keep activeVehicleId only if already created for another date in this session,
        // or on fresh login clear it (handled in login/register).
      }
      window.dispatchEvent(new Event('vc:trip-changed'));
    } catch {
      // ignore
    }
  }, []);

  const verifySession = useCallback(async () => {
    const token = localStorage.getItem('vc_auth_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.me();
      setUser(data.user);
      localStorage.setItem('vc_auth_user', JSON.stringify(data.user));
      await syncActiveTripOnSession();
    } catch {
      localStorage.removeItem('vc_auth_token');
      localStorage.removeItem('vc_auth_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [syncActiveTripOnSession]);

  useEffect(() => {
    verifySession();
    const handleUnauthorized = () => {
      setUser(null);
      localStorage.removeItem('vc_active_vehicle_id');
      localStorage.removeItem('vc_active_collection_id');
      window.dispatchEvent(new Event('vc:trip-changed'));
    };
    window.addEventListener('vc:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vc:unauthorized', handleUnauthorized);
  }, [verifySession]);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('vc_auth_token', data.token);
    localStorage.setItem('vc_auth_user', JSON.stringify(data.user));
    localStorage.removeItem('vc_active_vehicle_id');
    localStorage.removeItem('vc_active_collection_id');
    setUser(data.user);

    // Check if an active trip is already locked for today; otherwise only Trip Registration & Masters are accessible
    try {
      const todayIso = toInputDateValue(new Date());
      const activeRes = await vehicleAPI.getActiveTrip(todayIso);
      if (activeRes.data?.hasActiveTrip && activeRes.data?.data) {
        localStorage.setItem('vc_active_vehicle_id', activeRes.data.data.recordId);
      }
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event('vc:trip-changed'));
    return data;
  };

  const register = async (name, email, password) => {
    const { data } = await authAPI.register({ name, email, password });
    localStorage.setItem('vc_auth_token', data.token);
    localStorage.setItem('vc_auth_user', JSON.stringify(data.user));
    localStorage.removeItem('vc_active_vehicle_id');
    localStorage.removeItem('vc_active_collection_id');
    setUser(data.user);
    window.dispatchEvent(new Event('vc:trip-changed'));
    return data;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Proceed with local session clear even if server unreachable
    }
    localStorage.removeItem('vc_auth_token');
    localStorage.removeItem('vc_auth_user');
    localStorage.removeItem('vc_active_vehicle_id');
    localStorage.removeItem('vc_active_collection_id');
    window.dispatchEvent(new Event('vc:trip-changed'));
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
