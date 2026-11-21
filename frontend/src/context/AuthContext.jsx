import { createContext, useContext, useState } from 'react';
import api from '../api/axios';
import { MOCK_USERS } from '../api/mockData';

const AuthContext = createContext(null);

export const ROLE_HOME_ROUTES = {
  admin: '/admin/users',
  doctor: '/appointments',
  nurse: '/dialysis/floor-board',
  receptionist: '/patients',
  patient: '/me',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (phone, password) => {
    const response = await api.post('/auth/login', { phone, password });
    const {
      access_token,
      refresh_token,
      must_change_password,
      user: userData,
    } = response.data;

    const mergedUser = {
      ...userData,
      must_change_password: Boolean(
        must_change_password ?? userData?.must_change_password
      ),
    };

    localStorage.setItem('access_token', access_token);
    if (refresh_token) {
      localStorage.setItem('refresh_token', refresh_token);
    }
    localStorage.setItem('user', JSON.stringify(mergedUser));
    setUser(mergedUser);
    return mergedUser;
  };

  const loginAsDemoRole = (demoRole) => {
    const demoUser = MOCK_USERS[demoRole] || {
      id: 'demo-user-1',
      full_name: `Demo ${demoRole}`,
      phone: '01000000000',
      role: demoRole,
      must_change_password: false,
    };
    localStorage.setItem('access_token', 'mock-access-token');
    localStorage.setItem('refresh_token', 'mock-refresh-token');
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
      if (refreshToken && refreshToken !== 'mock-refresh-token') {
        await api.post('/auth/logout', { refresh_token: refreshToken });
      }
    } catch {
      // Clear local session regardless of network state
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