import api from '../../../api/axios';

async function apiGet(path, params = {}) {
  try {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const response = await api.get(path, { params: cleanParams });
    return response.data;
  } catch (err) {
    const payload = err.response?.data;
    const detail =
      payload?.detail ||
      payload?.message ||
      payload?.title ||
      err.message ||
      `Request failed (${err.response?.status || 'Network Error'})`;
    throw new Error(detail);
  }
}

function normalizePaged(data) {
  if (Array.isArray(data)) {
    return { items: data, total: data.length };
  }
  const items = Array.isArray(data?.items) ? data.items : [];
  const total = typeof data?.total === 'number' ? data.total : items.length;
  return { items, total };
}

export const patientPortalApi = {
  // Patient profile & own chart (auto-stop banner if applicable)
  getMyProfile: (userId) => apiGet(`/patients/${userId}`),
  getMyChart: (userId) => apiGet(`/patients/${userId}/chart`),

  // /me endpoints (Role: P - read-only)
  getMyAppointments: async (params = { page: 1, page_size: 100 }) =>
    normalizePaged(await apiGet('/me/appointments', params)),

  getMyReports: async (params = { page: 1, page_size: 100 }) => {
    const res = normalizePaged(await apiGet('/me/reports', params));
    // Strict safety rule: patients ONLY ever see signed reports
    const signedOnly = res.items.filter(
      (r) => !r.status || String(r.status).toLowerCase() === 'signed'
    );
    return { items: signedOnly, total: signedOnly.length };
  },

  getSignedReportById: async (reportId) => {
    const report = await apiGet(`/reports/${reportId}`);
    if (report?.status && String(report.status).toLowerCase() !== 'signed') {
      throw new Error('This report is not signed and cannot be viewed.');
    }
    return report;
  },

  getMyStudies: async (params = { page: 1, page_size: 100 }) => {
    const res = normalizePaged(await apiGet('/me/studies', params));
    // Strict safety rule: patients ONLY ever see reported scans
    const reportedOnly = res.items.filter(
      (s) => !s.status || String(s.status).toLowerCase() === 'reported'
    );
    return { items: reportedOnly, total: reportedOnly.length };
  },

  getMyInvoices: async (params = { page: 1, page_size: 100 }) =>
    normalizePaged(await apiGet('/me/invoices', params)),

  getMyDialysis: async (params = { page: 1, page_size: 100 }) => {
    const raw = await apiGet('/me/dialysis', params);
    const paged = normalizePaged(raw);
    return {
      ...paged,
      plan: raw?.plan || raw?.active_plan || null,
    };
  },

  getMyPrescriptions: async (params = { page: 1, page_size: 100 }) =>
    normalizePaged(await apiGet('/me/prescriptions', params)),
};

export function formatCairoDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCairoDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatEgp(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '0.00 EGP';
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} EGP`;
}