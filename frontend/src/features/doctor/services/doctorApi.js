import api from '../../../api/axios';

async function request(fn) {
  try {
    const res = await fn();
    return res.data;
  } catch (err) {
    const payload = err.response?.data;
    const detail =
      payload?.detail ||
      payload?.message ||
      payload?.title ||
      err.message ||
      'Request failed';
    const error = new Error(detail);
    error.status = err.response?.status;
    error.data = payload;
    throw error;
  }
}

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && v !== ''
    )
  );
}

export const doctorApi = {
  // Patients & Clinical Edit
  searchPatients: (q = '') =>
    request(() => api.get('/patients', { params: cleanParams({ q, page_size: 50 }) })),
  getPatient: (userId) =>
    request(() => api.get(`/patients/${userId}`)),
  updatePatientClinical: (userId, payload) =>
    request(() => api.patch(`/patients/${userId}`, payload)),
  getPatientChart: (userId) =>
    request(() => api.get(`/patients/${userId}/chart`)),

  // Appointments & Examination
  getAppointments: (params = {}) =>
    request(() => api.get('/appointments', { params: cleanParams(params) })),
  getAppointmentById: (id) =>
    request(() => api.get(`/appointments/${id}`)),
  getExamination: (appointmentId) =>
    request(() => api.get(`/appointments/${appointmentId}/examination`)),
  createExamination: (appointmentId, payload) =>
    request(() => api.post(`/appointments/${appointmentId}/examination`, payload)),
  updateExamination: (appointmentId, payload) =>
    request(() => api.patch(`/appointments/${appointmentId}/examination`, payload)),
  searchIcd10: (q = '') =>
    request(() => api.get('/icd10', { params: cleanParams({ q }) })),

  // Prescriptions
  getPatientPrescriptions: (userId) =>
    request(() => api.get(`/patients/${userId}/prescriptions`)),
  createAppointmentPrescription: (appointmentId, payload) =>
    request(() => api.post(`/appointments/${appointmentId}/prescriptions`, payload)),
  createDirectPrescription: (userId, payload) =>
    request(() => api.post(`/patients/${userId}/prescriptions`, payload)),
  updatePrescription: (prescriptionId, payload) =>
    request(() => api.patch(`/prescriptions/${prescriptionId}`, payload)),

  // Hemodialysis Plans & Sessions
  getDialysisPlans: (params = {}) =>
    request(() => api.get('/dialysis-plans', { params: cleanParams(params) })),
  createDialysisPlan: (payload) =>
    request(() => api.post('/dialysis-plans', payload)),
  getDialysisPlanById: (planId) =>
    request(() => api.get(`/dialysis-plans/${planId}`)),
  updateDialysisPlan: (planId, payload) =>
    request(() => api.patch(`/dialysis-plans/${planId}`, payload)),
  stopDialysisPlan: (planId) =>
    request(() => api.post(`/dialysis-plans/${planId}/stop`)),
  generatePlanSessions: (planId) =>
    request(() => api.post(`/dialysis-plans/${planId}/generate-sessions`)),
  addMakeupSession: (planId, session_date) =>
    request(() => api.post(`/dialysis-plans/${planId}/sessions`, { session_date })),
  getDialysisSessionById: (sessionId) =>
    request(() => api.get(`/dialysis-sessions/${sessionId}`)),
  getPatientDialysisSummary: (userId) =>
    request(() => api.get(`/patients/${userId}/dialysis-summary`)),

  // Studies & AI CDSS
  getStudies: (params = {}) =>
    request(() => api.get('/studies', { params: cleanParams(params) })),
  syncStudies: () =>
    request(() => api.post('/studies/sync')),
  getPatientStudies: (userId) =>
    request(() => api.get(`/patients/${userId}/studies`)),
  getStudyCdss: (studyUid) =>
    request(() => api.get(`/studies/${studyUid}/cdss`)),
  reviewStudyCdss: (studyUid, decision) =>
    request(() => api.post(`/studies/${studyUid}/cdss/review`, { decision })),

  // Reports
  getReports: (params = {}) =>
    request(() => api.get('/reports', { params: cleanParams(params) })),
  getReportById: (reportId) =>
    request(() => api.get(`/reports/${reportId}`)),
  createReport: (payload) =>
    request(() => api.post('/reports', payload)),
  updateReport: (reportId, payload) =>
    request(() => api.patch(`/reports/${reportId}`, payload)),
  signReport: (reportId) =>
    request(() => api.post(`/reports/${reportId}/sign`)),
  voidReport: (reportId) =>
    request(() => api.post(`/reports/${reportId}/void`)),
  getPatientReports: (userId) =>
    request(() => api.get(`/patients/${userId}/reports`)),
};

export function formatDoctorName(name) {
  if (!name) return '—';
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`;
}

export function formatCairoDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCairoDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}