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

export const nurseApi = {
  // Worklist & Sessions
  getTodaySessions: (date) =>
    request(() => api.get('/dialysis-sessions/today', { params: cleanParams({ date }) })),
  getDialysisSessions: (params = {}) =>
    request(() => api.get('/dialysis-sessions', { params: cleanParams(params) })),
  getSessionById: (sessionId) =>
    request(() => api.get(`/dialysis-sessions/${sessionId}`)),
  startSession: (sessionId) =>
    request(() => api.post(`/dialysis-sessions/${sessionId}/start`)),
  updateSessionVitals: (sessionId, payload) =>
    request(() => api.patch(`/dialysis-sessions/${sessionId}`, payload)),
  completeSession: (sessionId, payload = {}) =>
    request(() => api.post(`/dialysis-sessions/${sessionId}/complete`, payload)),
  markSessionMissed: (sessionId, missed_reason) =>
    request(() => api.post(`/dialysis-sessions/${sessionId}/miss`, { missed_reason })),
  moveSessionStation: (sessionId, station_id) =>
    request(() => api.post(`/dialysis-sessions/${sessionId}/move-station`, { station_id })),

  // Floor Board & Stations
  getStations: () =>
    request(() => api.get('/dialysis-stations')),
  getFloorBoard: (params = {}) =>
    request(() => api.get('/dialysis-floor-board', { params: cleanParams(params) })),

  // Read-only Plans & Patient Chart for Nurse
  getDialysisPlans: (params = {}) =>
    request(() => api.get('/dialysis-plans', { params: cleanParams(params) })),
  getDialysisPlanById: (planId) =>
    request(() => api.get(`/dialysis-plans/${planId}`)),
  getPatientChart: (userId) =>
    request(() => api.get(`/patients/${userId}/chart`)),
  getPatientPrescriptions: (userId) =>
    request(() => api.get(`/patients/${userId}/prescriptions`)),
  getPatientDialysisSummary: (userId) =>
    request(() => api.get(`/patients/${userId}/dialysis-summary`)),
};

export const FLAG_REASONS = {
  plan_auto_stopped:
    'The patient’s dialysis plan was automatically stopped (e.g., missed 3 consecutive sessions). A doctor must review and issue a new active plan before starting.',
  infection_mismatch:
    'Station isolation type does not match the patient’s current infection status (HBV/HCV/None). Move the session to a matching isolation station first.',
  station_inactive:
    'The assigned dialysis station is currently out of service / under maintenance. Move the session to an active free station.',
  no_station_assigned:
    'No dialysis station is currently assigned to this session. Assign a free matching station before starting.',
  infection_unknown:
    'Patient infection status is unknown. A doctor must verify serology before dialysis can proceed.',
};

export function describeSessionFlag(flag) {
  if (!flag) return 'Session has an unresolved safety flag.';
  if (typeof flag === 'object') {
    return flag.reason || FLAG_REASONS[flag.code] || flag.code || 'Unresolved clinical safety flag.';
  }
  return FLAG_REASONS[flag] || `Flag: ${String(flag).replace(/_/g, ' ')}`;
}

export function validateVitalsRanges(values) {
  const errors = {};
  const checkNum = (val, min, max, label) => {
    if (val === '' || val === null || val === undefined) return;
    const n = Number(val);
    if (Number.isNaN(n) || n < min || n > max) {
      errors[label] = `${label} must be between ${min} and ${max}.`;
    }
  };

  checkNum(values.pre_weight_kg, 20, 300, 'Pre-dialysis weight (kg)');
  checkNum(values.post_weight_kg, 20, 300, 'Post-dialysis weight (kg)');
  checkNum(values.pre_bp_sys, 50, 260, 'Pre-dialysis systolic BP (mmHg)');
  checkNum(values.pre_bp_dia, 30, 160, 'Pre-dialysis diastolic BP (mmHg)');
  checkNum(values.post_bp_sys, 50, 260, 'Post-dialysis systolic BP (mmHg)');
  checkNum(values.post_bp_dia, 30, 160, 'Post-dialysis diastolic BP (mmHg)');

  if (
    values.pre_bp_sys !== '' &&
    values.pre_bp_dia !== '' &&
    Number(values.pre_bp_sys) <= Number(values.pre_bp_dia)
  ) {
    errors.pre_bp = 'Pre-dialysis systolic BP must be greater than diastolic BP.';
  }
  if (
    values.post_bp_sys !== '' &&
    values.post_bp_dia !== '' &&
    Number(values.post_bp_sys) <= Number(values.post_bp_dia)
  ) {
    errors.post_bp = 'Post-dialysis systolic BP must be greater than diastolic BP.';
  }

  return errors;
}

export function checkAllFourVitalsPresent(values) {
  const missing = [];
  if (values.pre_weight_kg === '' || values.pre_weight_kg === null || values.pre_weight_kg === undefined) {
    missing.push('Pre-Dialysis Weight');
  }
  if (values.post_weight_kg === '' || values.post_weight_kg === null || values.post_weight_kg === undefined) {
    missing.push('Post-Dialysis Weight');
  }
  if (
    values.pre_bp_sys === '' ||
    values.pre_bp_sys === null ||
    values.pre_bp_dia === '' ||
    values.pre_bp_dia === null
  ) {
    missing.push('Pre-Dialysis Blood Pressure (Sys & Dia)');
  }
  if (
    values.post_bp_sys === '' ||
    values.post_bp_sys === null ||
    values.post_bp_dia === '' ||
    values.post_bp_dia === null
  ) {
    missing.push('Post-Dialysis Blood Pressure (Sys & Dia)');
  }
  return missing;
}

export function getTodayCairo() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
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

export function formatDoctorName(name) {
  if (!name) return '—';
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`;
}