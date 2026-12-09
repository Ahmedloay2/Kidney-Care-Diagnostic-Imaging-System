import api from '../../../api/axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

/**
 * Ensures a valid Bearer token is available during long Cornerstone3D reading sessions.
 * Used by Cornerstone3D WADO-RS / DICOMweb proxy requests.
 */
export async function getFreshAccessToken() {
  const token = localStorage.getItem('access_token');
  if (!token) return null;

  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      const nowSec = Math.floor(Date.now() / 1000);
      // Refresh proactively if less than 60 seconds remain
      if (payload.exp && payload.exp - nowSec < 60) {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          if (res.ok) {
            const json = await res.json();
            const tokenData = json.data || json;
            localStorage.setItem('access_token', tokenData.access_token);
            if (tokenData.refresh_token) {
              localStorage.setItem('refresh_token', tokenData.refresh_token);
            }
            return tokenData.access_token;
          }
        }
      }
    }
  } catch {
    // Mock tokens are not JWTs; return as-is
  }
  return token;
}

export function getDicomWebBaseUrl() {
  return `${API_BASE_URL}/dicomweb`;
}

export const imagingViewerApi = {
  async getStudy(uid) {
    const res = await api.get(`/studies/${encodeURIComponent(uid)}`);
    return res.data;
  },

  // AI-01: First open starts segmentation if no result exists, otherwise returns saved
  async startOrGetCdss(uid) {
    const res = await api.post(`/studies/${encodeURIComponent(uid)}/cdss`);
    return res.data;
  },

  // AI-08: Poll progress (stage & percent) without starting a new job
  async pollCdss(uid) {
    const res = await api.get(`/studies/${encodeURIComponent(uid)}/cdss`);
    return res.data;
  },

  // AI-06: Re-run segmentation on demand
  async rerunCdss(uid) {
    const res = await api.post(`/studies/${encodeURIComponent(uid)}/cdss/rerun`);
    return res.data;
  },

  // AI-05: Accept or reject AI results
  async reviewCdss(uid, decision) {
    const res = await api.post(`/studies/${encodeURIComponent(uid)}/cdss/review`, {
      decision,
    });
    return res.data;
  },

  // AI-04: Stream NIfTI mask (.nii.gz) when connected to real backend
  async fetchCdssMaskBuffer(uid) {
    const res = await api.get(`/studies/${encodeURIComponent(uid)}/cdss/mask`, {
      responseType: 'arraybuffer',
    });
    return res.data;
  },
};