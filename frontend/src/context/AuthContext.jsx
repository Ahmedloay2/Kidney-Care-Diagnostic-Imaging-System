import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const ROLE_HOME_ROUTES = {
  admin: '/admin/users',
  doctor: '/doctor/dashboard',
  nurse: '/nurse/floor-board',
  receptionist: '/reception/patients',
  patient: '/patient/portal',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (phone, password) => {
    const response = await api.post('/auth/login', { phone, password });
    const { access_token, refresh_token, user: userData } = response.data;

    localStorage.setItem('access_token', access_token);
    if (refresh_token) {
      localStorage.setItem('refresh_token', refresh_token);
    }
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const loginAsDemoRole = (demoRole) => {
    const demoUser = {
      id: 'demo-user-1',
      full_name: `Demo ${demoRole.charAt(0).toUpperCase() + demoRole.slice(1)}`,
      phone: '01000000000',
      role: demoRole,
      must_change_password: false,
    };
    localStorage.setItem('access_token', 'demo-token');
    localStorage.setItem('user', JSON.stringify(demoUser));
    setUser(demoUser);
    return demoUser;
  };

  const markPasswordChanged = () => {
    if (!user) return;
    const updatedUser = { ...user, must_change_password: false };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken && refreshToken !== 'demo-token') {
        await api.post('/auth/logout', { refresh_token: refreshToken });
      }
    } catch {
      // Ignore network error on logout and clear local session
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  const normalizedRole = user?.role?.toLowerCase() || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role: normalizedRole,
        isAuthenticated: !!user,
        mustChangePassword: Boolean(user?.must_change_password),
        login,
        loginAsDemoRole,
        logout,
        markPasswordChanged,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}