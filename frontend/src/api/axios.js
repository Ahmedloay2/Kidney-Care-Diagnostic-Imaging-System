import axios from 'axios';
import { mockAdapter } from './mockData';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export function emitGlobalToast(type, message) {
  window.dispatchEvent(
    new CustomEvent('nephrocare:toast', { detail: { type, message } })
  );
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  ...(USE_MOCK ? { adapter: mockAdapter } : {}),
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    // Unwrap backend envelope { success, status_code, message, data }
    const payload = response.data;
    if (
      payload &&
      typeof payload === 'object' &&
      'success' in payload &&
      'data' in payload
    ) {
      response.envelopeMessage = payload.message;
      response.data = payload.data;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    // 401: Try refreshing token once (except on login/refresh itself)
    if (
      status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          });
          const tokenData = res.data?.data || res.data;
          localStorage.setItem('access_token', tokenData.access_token);
          if (tokenData.refresh_token) {
            localStorage.setItem('refresh_token', tokenData.refresh_token);
          }
          originalRequest.headers.Authorization = `Bearer ${tokenData.access_token}`;
          return api(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }
    }

    // Global 403 / 404 / 5xx handling (ProblemDetails)
    const detail = error.response?.data?.detail;
    if (status === 403) {
      emitGlobalToast(
        'error',
        detail || 'Access denied: you do not have permission for this action.'
      );
    } else if (status === 404) {
      emitGlobalToast('warning', detail || 'Requested record was not found.');
    } else if (status >= 500) {
      emitGlobalToast(
        'error',
        detail || 'Server error occurred. Please try again later.'
      );
    }

    return Promise.reject(error);
  }
);

export default api;