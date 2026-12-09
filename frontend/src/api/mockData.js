import { parseEgyptianNationalId } from '../shared/utils/egyptianNationalId';
export const MOCK_USERS = {
  admin: {
    id: '11111111-1111-1111-1111-111111111111',
    phone: '01000000001',
    role: 'admin',
    full_name: 'Eng. Basma (Admin)',
    must_change_password: false,
  },
  doctor: {
    id: '22222222-2222-2222-2222-222222222222',
    phone: '01000000002',
    role: 'doctor',
    full_name: 'Dr. Ahmed Mansour',
    must_change_password: false,
  },
  nurse: {
    id: '33333333-3333-3333-3333-333333333333',
    phone: '01000000003',
    role: 'nurse',
    full_name: 'Nurse Sara Ali',
    must_change_password: false,
  },
  receptionist: {
    id: '44444444-4444-4444-4444-444444444444',
    phone: '01000000004',
    role: 'receptionist',
    full_name: 'Mona Hassan (Reception)',
    must_change_password: false,
  },
  patient: {
    id: '55555555-5555-5555-5555-555555555555',
    phone: '01000000005',
    role: 'patient',
    full_name: 'Mahmoud Ibrahim',
    must_change_password:false,
  },
};

export const MOCK_DOCTORS = [
  { user_id: '22222222-2222-2222-2222-222222222222', full_name: 'Dr. Ahmed Mansour' },
  { user_id: '22222222-2222-2222-2222-222222222223', full_name: 'Dr. Nour El-Din Khaled' },
  { user_id: '22222222-2222-2222-2222-222222222224', full_name: 'Dr. Salma Youssef' },
];

export const MOCK_PATIENTS = [
  {
    user_id: '55555555-5555-5555-5555-555555555555',
    national_id: '29005140101234',
    full_name: 'Mahmoud Ibrahim',
    phone: '01000000005',
    date_of_birth: '1990-05-14',
    gender: 'male',
    vascular_access: 'AVF',
    infection_status: 'none',
    insurance_provider: 'Misr Insurance',
    is_active: true,
  },
  {
    user_id: '55555555-5555-5555-5555-555555555556',
    national_id: '28511202105678',
    full_name: 'Fatma Abdelrahman',
    phone: '01112223344',
    date_of_birth: '1985-11-20',
    gender: 'female',
    vascular_access: 'AVG',
    infection_status: 'HCV',
    insurance_provider: 'AXA Egypt',
    is_active: true,
  },
  {
    user_id: '55555555-5555-5555-5555-555555555557',
    national_id: '29503080109911',
    full_name: 'Omar Tarek',
    phone: '01223334455',
    date_of_birth: '1995-03-08',
    gender: 'male',
    vascular_access: 'CVC',
    infection_status: 'HBV',
    insurance_provider: null,
    is_active: true,
  },
];

// ===== FE-2 Admin Mock Data =====
let mockUsers = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Eng. Basma (Admin)', phone: '+201000000001', role: 'admin', is_active: true, must_change_password: false },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Dr. Ahmed Mansour', phone: '+201000000002', role: 'doctor', is_active: true, must_change_password: false },
  { id: '33333333-3333-3333-3333-333333333333', name: 'Nurse Sara Ali', phone: '+201000000003', role: 'nurse', is_active: true, must_change_password: false },
  { id: '44444444-4444-4444-4444-444444444444', name: 'Mona Hassan (Reception)', phone: '+201000000004', role: 'receptionist', is_active: true, must_change_password: true },
];

const mockAuditLogs = [
  { id: 101, user_id: '11111111-1111-1111-1111-111111111111', action: 'create', entity: 'station', entity_id: 3, details: { code: 'ST-03', isolation: 'HBV' }, created_at: '2026-11-19T09:15:00Z' },
  { id: 102, user_id: null, action: 'status_change', entity: 'appointment', entity_id: 45, details: { reason: 'Midnight auto no-show job' }, created_at: '2026-11-19T00:05:00Z' },
  { id: 103, user_id: '22222222-2222-2222-2222-222222222222', action: 'read', entity: 'patient', entity_id: 12, details: { section: 'full_chart' }, created_at: '2026-11-19T10:30:00Z' },
];

let mockStations = [
  { id: 1, code: 'ST-01', machine_serial: 'FRES-4008S-01', isolation: 'none', status: 'available' },
  { id: 2, code: 'ST-02', machine_serial: 'FRES-4008S-02', isolation: 'none', status: 'available' },
  { id: 3, code: 'ST-03', machine_serial: 'FRES-5008-03', isolation: 'HBV', status: 'available' },
  { id: 4, code: 'ST-04', machine_serial: 'BAX-ARTIS-04', isolation: 'HCV', status: 'maintenance' },
];

let mockServices = [
  { id: 1, name: 'Nephrology Consultation', category: 'consultation', price_egp: 350 },
  { id: 2, name: 'Follow-up Consultation', category: 'consultation', price_egp: 200 },
  { id: 3, name: 'Abdominal & Renal CT Read', category: 'ct_read', price_egp: 600 },
  { id: 4, name: 'Standard Hemodialysis Session', category: 'dialysis', price_egp: 1200 },
];

let mockHl7Messages = [
  {
    id: 1,
    message_control_id: 'NC-20261119-001',
    message_type: 'ORU^R01',
    direction: 'outbound',
    processing_status: 'error',
    ack_code: 'AE',
    error_detail: 'Remote PACS/HIS endpoint connection timed out',
    patient: { id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim' },
    created_at: '2026-11-19T11:10:00Z',
    raw_payload: 'MSH|^~\\&|NEPHROCARE|CLINIC|HIS|HOSP|20261119111000||ORU^R01|NC-20261119-001|P|2.5\rPID|1||29005140101234||Ibrahim^Mahmoud||19900514|M\rOBR|1||REP-8821|CT_RENAL|||20261119110900||||||||||F\rOBX|1|TX|IMP||Left renal cyst 1.4 ml, no solid mass.||||||F',
  },
  {
    id: 2,
    message_control_id: 'EXT-994821',
    message_type: 'ADT^A04',
    direction: 'inbound',
    processing_status: 'processed',
    ack_code: 'AA',
    error_detail: null,
    patient: { id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim' },
    created_at: '2026-11-18T14:20:00Z',
    raw_payload: 'MSH|^~\\&|HIS|HOSP|NEPHROCARE|CLINIC|20261118142000||ADT^A04|EXT-994821|P|2.5\rPID|1||29005140101234||Ibrahim^Mahmoud||19900514|M|||Cairo||01000000005\rIN1|1||INS-01|Misr Insurance',
  },
];



// ===== FE-4 Doctor Clinical Work Mock Data =====
let mockExaminations = [
  {
    id: 'exam-aaaa4444-4444-4444-4444-444444444444',
    appointment_id: 'aaaa4444-4444-4444-4444-444444444444',
    findings: 'Mild bilateral pedal edema (+1). AVF thrill palpable and strong. Advised strict phosphate binder adherence.',
    icd10_code: 'N18.9',
    examined_at: '2026-11-17T10:25:00Z',
  },
];

let mockCdssResults = {
  '1.2.840.113619.2.55.3.604688119.868.17318002': {
    id: 1,
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17318002',
    model_version: '3d-unet-v1.2',
    status: 'done',
    left_kidney_volume_ml: 118.4,
    right_kidney_volume_ml: 124.9,
    tumor_detected: false,
    tumor_volume_ml: 0.0,
    review_status: 'accepted',
    reviewed_by: '22222222-2222-2222-2222-222222222222',
    reviewed_at: '2026-11-16T15:00:00Z',
  },
  '1.2.840.113619.2.55.3.604688119.868.17319001': {
    id: 2,
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17319001',
    model_version: '3d-unet-v1.2',
    status: 'done',
    left_kidney_volume_ml: 132.0,
    right_kidney_volume_ml: 129.5,
    tumor_detected: true,
    tumor_volume_ml: 2.3,
    review_status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
  },
};

function handleDoctorMock(method, url, body = {}, params = {}) {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  // Examinations
  const examMatch = url.match(/^\/appointments\/([^/]+)\/examination$/);
  if (examMatch) {
    const apptId = examMatch[1];
    const appt = mockAppointments.find((a) => a.id === apptId);
    if (!appt) mockProblem(404, 'Not Found', 'Appointment not found.');

    const existingIdx = mockExaminations.findIndex((ex) => ex.appointment_id === apptId);
    if (method === 'get') {
      if (existingIdx === -1) mockProblem(404, 'Not Found', 'Examination not recorded yet.');
      return { data: mockExaminations[existingIdx], status: 200 };
    }
    if (method === 'post') {
      if (existingIdx !== -1) mockProblem(409, 'Conflict', 'Examination already exists.');
      if (appt.status !== 'checked_in' || appt.type !== 'consultation') {
        mockProblem(409, 'Conflict', 'Appointment must be a checked-in consultation.');
      }
      if (!body.findings?.trim() || !body.icd10_code) {
        mockProblem(422, 'Validation Error', 'Findings and ICD-10 code are required.');
      }
      const created = {
        id: `exam-${apptId}`,
        appointment_id: apptId,
        findings: body.findings.trim(),
        icd10_code: body.icd10_code,
        examined_at: new Date().toISOString(),
      };
      mockExaminations.push(created);
      appt.status = 'completed';
      appt.examination_icd10 = body.icd10_code;
      return { data: created, status: 201 };
    }
    if (method === 'patch') {
      if (existingIdx === -1) mockProblem(404, 'Not Found', 'Examination not found.');
      const signedRep = mockReports.find(
        (r) => r.examination_id === mockExaminations[existingIdx].id && r.status === 'signed'
      );
      if (signedRep) {
        mockProblem(409, 'Conflict', 'Cannot edit examination after its report is signed.');
      }
      mockExaminations[existingIdx] = {
        ...mockExaminations[existingIdx],
        ...(body.findings !== undefined ? { findings: body.findings.trim() } : {}),
        ...(body.icd10_code !== undefined ? { icd10_code: body.icd10_code } : {}),
      };
      if (body.icd10_code) appt.examination_icd10 = body.icd10_code;
      return { data: mockExaminations[existingIdx], status: 200 };
    }
  }

  // Prescriptions (Doctor)
  const patientRxMatch = url.match(/^\/patients\/([^/]+)\/prescriptions$/);
  if (patientRxMatch && method === 'get') {
    const items = mockPrescriptions.filter((rx) => rx.patient_id === patientRxMatch[1]);
    return { data: items, status: 200 };
  }
  if (patientRxMatch && method === 'post') {
    if (!body.drug_name?.trim() || !body.dose?.trim() || !body.frequency?.trim() || !body.start_date) {
      mockProblem(422, 'Validation Error', 'Drug name, dose, frequency, and start date are required.');
    }
    const created = {
      id: `rx-${Date.now()}`,
      patient_id: patientRxMatch[1],
      examination_id: null,
      drug_name: body.drug_name.trim(),
      dose: body.dose.trim(),
      frequency: body.frequency.trim(),
      start_date: body.start_date,
      end_date: body.end_date || null,
      doctor: {
        user_id: currentUser?.id || '22222222-2222-2222-2222-222222222222',
        full_name: currentUser?.full_name || 'Dr. Ahmed Mansour',
      },
    };
    mockPrescriptions.unshift(created);
    return { data: created, status: 201 };
  }

  const apptRxMatch = url.match(/^\/appointments\/([^/]+)\/prescriptions$/);
  if (apptRxMatch && method === 'post') {
    const appt = mockAppointments.find((a) => a.id === apptRxMatch[1]);
    if (!appt) mockProblem(404, 'Not Found', 'Appointment not found.');
    const created = {
      id: `rx-${Date.now()}`,
      patient_id: appt.patient.user_id,
      examination_id: `exam-${appt.id}`,
      drug_name: body.drug_name.trim(),
      dose: body.dose.trim(),
      frequency: body.frequency.trim(),
      start_date: body.start_date,
      end_date: body.end_date || null,
      doctor: {
        user_id: currentUser?.id || '22222222-2222-2222-2222-222222222222',
        full_name: currentUser?.full_name || 'Dr. Ahmed Mansour',
      },
    };
    mockPrescriptions.unshift(created);
    return { data: created, status: 201 };
  }

  const patchRxMatch = url.match(/^\/prescriptions\/([^/]+)$/);
  if (patchRxMatch && method === 'patch') {
    const rx = mockPrescriptions.find((r) => String(r.id) === patchRxMatch[1]);
    if (!rx) mockProblem(404, 'Not Found', 'Prescription not found.');
    Object.assign(rx, body);
    return { data: { ...rx }, status: 200 };
  }

  // Dialysis Plans Create, Detail, Patch, Stop, Generate
  if (url === '/dialysis-plans' && method === 'post') {
    const patient = MOCK_PATIENTS.find((p) => p.user_id === body.patient_id);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');
    if (patient.infection_status === 'unknown') {
      mockProblem(422, 'Validation Error', 'Cannot create a dialysis plan while patient infection status is unknown.');
    }
    if (mockDialysisPlans.some((pl) => pl.patient_id === patient.user_id && pl.status === 'active')) {
      mockProblem(409, 'Conflict', 'Patient already has an active dialysis plan.');
    }
    const newPlan = {
      id: crypto.randomUUID(),
      patient_id: patient.user_id,
      patient_name: patient.full_name,
      doctor_name: currentUser?.full_name || 'Dr. Ahmed Mansour',
      day_pattern: body.day_pattern,
      shift: body.shift,
      duration_min: body.duration_min,
      target_uf_ml: body.target_uf_ml,
      dry_weight_kg: body.dry_weight_kg,
      start_date: body.start_date,
      end_date: body.end_date || null,
      status: 'active',
      auto_stopped: false,
    };
    mockDialysisPlans.unshift(newPlan);
    const createdSession = {
      id: crypto.randomUUID(),
      plan_id: newPlan.id,
      patient: {
        user_id: patient.user_id,
        full_name: patient.full_name,
        infection_status: patient.infection_status,
      },
      station_id: 1,
      station_code: 'ST-01',
      session_date: body.start_date,
      shift: body.shift,
      status: 'scheduled',
      flags: [],
    };
    mockDialysisSessions.push(createdSession);
    return {
      data: {
        plan: newPlan,
        created_sessions: [createdSession],
        unplaced_dates: [],
      },
      status: 201,
    };
  }

  const planDetailMatch = url.match(/^\/dialysis-plans\/([^/]+)$/);
  if (planDetailMatch && method === 'get') {
    const plan = mockDialysisPlans.find((pl) => pl.id === planDetailMatch[1]);
    if (!plan) mockProblem(404, 'Not Found', 'Dialysis plan not found.');
    const sessions = mockDialysisSessions.filter((s) => s.plan_id === plan.id);
    return {
      data: {
        plan,
        sessions,
        unplaced_dates: plan.status === 'active' ? ['2026-11-28'] : [],
      },
      status: 200,
    };
  }
  if (planDetailMatch && method === 'patch') {
    const plan = mockDialysisPlans.find((pl) => pl.id === planDetailMatch[1]);
    if (!plan) mockProblem(404, 'Not Found', 'Dialysis plan not found.');
    if (plan.status === 'stopped') mockProblem(409, 'Conflict', 'Cannot edit a stopped plan.');
    Object.assign(plan, body);
    return { data: { ...plan }, status: 200 };
  }

  const planStopMatch = url.match(/^\/dialysis-plans\/([^/]+)\/stop$/);
  if (planStopMatch && method === 'post') {
    const plan = mockDialysisPlans.find((pl) => pl.id === planStopMatch[1]);
    if (!plan) mockProblem(404, 'Not Found', 'Dialysis plan not found.');
    if (plan.status === 'stopped') mockProblem(409, 'Conflict', 'Plan is already stopped.');
    plan.status = 'stopped';
    mockDialysisSessions.forEach((s) => {
      if (s.plan_id === plan.id && s.status === 'scheduled') s.status = 'cancelled';
    });
    return { data: { ...plan }, status: 200 };
  }

  const planGenMatch = url.match(/^\/dialysis-plans\/([^/]+)\/generate-sessions$/);
  if (planGenMatch && method === 'post') {
    const plan = mockDialysisPlans.find((pl) => pl.id === planGenMatch[1]);
    if (!plan) mockProblem(404, 'Not Found', 'Dialysis plan not found.');
    if (plan.status === 'stopped') mockProblem(409, 'Conflict', 'Plan is stopped.');
    return { data: { created: ['2026-11-25'], unplaced: ['2026-11-28'] }, status: 200 };
  }

  const sessionViewMatch = url.match(/^\/dialysis-sessions\/([^/]+)$/);
  if (sessionViewMatch && method === 'get') {
    const sess = mockDialysisSessions.find((s) => s.id === sessionViewMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    return {
      data: {
        pre_weight_kg: sess.status === 'completed' ? 74.8 : null,
        post_weight_kg: sess.status === 'completed' ? 72.5 : null,
        pre_bp_sys: sess.status === 'completed' ? 138 : null,
        pre_bp_dia: sess.status === 'completed' ? 86 : null,
        post_bp_sys: sess.status === 'completed' ? 124 : null,
        post_bp_dia: sess.status === 'completed' ? 78 : null,
        missed_reason: null,
        ...sess,
      },
      status: 200,
    };
  }

  // Patient Studies & AI CDSS
  const patientStudiesMatch = url.match(/^\/patients\/([^/]+)\/studies$/);
  if (patientStudiesMatch && method === 'get') {
    return {
      data: mockStudies.filter((s) => s.patient.user_id === patientStudiesMatch[1]),
      status: 200,
    };
  }

  const cdssMatch = url.match(/^\/studies\/([^/]+)\/cdss$/);
  if (cdssMatch && method === 'get') {
    const res = mockCdssResults[cdssMatch[1]];
    if (!res) mockProblem(404, 'Not Found', 'No AI CDSS result for this study.');
    return { data: res, status: 200 };
  }

  const cdssReviewMatch = url.match(/^\/studies\/([^/]+)\/cdss\/review$/);
  if (cdssReviewMatch && method === 'post') {
    const res = mockCdssResults[cdssReviewMatch[1]];
    if (!res) mockProblem(404, 'Not Found', 'CDSS result not found.');
    res.review_status = body.decision;
    res.reviewed_by = currentUser?.id || '22222222-2222-2222-2222-222222222222';
    res.reviewed_at = new Date().toISOString();
    return { data: { ...res }, status: 200 };
  }

  // Reports (List, Create, Edit, Sign, Void)
  if (url === '/reports' && method === 'get') {
    let items = [...mockReports];
    if (params.patient) items = items.filter((r) => r.patient.user_id === params.patient);
    if (params.type) items = items.filter((r) => r.type === params.type);
    if (params.status) items = items.filter((r) => r.status === params.status);
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/reports' && method === 'post') {
    const patient = MOCK_PATIENTS.find((p) => p.user_id === body.patient_id);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');
    const autoSummary =
      body.type === 'dialysis_summary'
        ? `Hemodialysis Summary (${body.date_from} to ${body.date_to}):\n- Completed Sessions: 6 | Missed: 0 | Cancelled: 0\n- Average Interdialytic Weight Gain: 2.1 kg\n- Average Pre-BP: 136/84 mmHg | Post-BP: 122/76 mmHg`
        : '';
    const created = {
      id: `rep-${Date.now()}`,
      type: body.type,
      status: 'draft',
      patient: {
        user_id: patient.user_id,
        full_name: patient.full_name,
        national_id: patient.national_id,
      },
      author: {
        user_id: currentUser?.id || '22222222-2222-2222-2222-222222222222',
        full_name: currentUser?.full_name || 'Dr. Ahmed Mansour',
      },
      doctor: {
        user_id: currentUser?.id || '22222222-2222-2222-2222-222222222222',
        full_name: currentUser?.full_name || 'Dr. Ahmed Mansour',
      },
      study_uid: body.study_uid || null,
      examination_id: body.examination_id || null,
      impression: body.impression || autoSummary || '',
      signed_at: null,
    };
    mockReports.unshift(created);
    return { data: created, status: 201 };
  }

  const patientReportsMatch = url.match(/^\/patients\/([^/]+)\/reports$/);
  if (patientReportsMatch && method === 'get') {
    return {
      data: mockReports.filter((r) => r.patient.user_id === patientReportsMatch[1]),
      status: 200,
    };
  }

  const reportPatchMatch = url.match(/^\/reports\/([^/]+)$/);
  if (reportPatchMatch && method === 'patch') {
    const rep = mockReports.find((r) => r.id === reportPatchMatch[1]);
    if (!rep) mockProblem(404, 'Not Found', 'Report not found.');
    const authorId = rep.author?.user_id || rep.doctor?.user_id;
    if (currentUser?.id && String(currentUser.id) !== String(authorId)) {
      mockProblem(403, 'Forbidden', 'Only the report author can edit this report.');
    }
    if (rep.status !== 'draft') mockProblem(409, 'Conflict', 'Only draft reports can be edited.');
    rep.impression = body.impression ?? rep.impression;
    return { data: { ...rep }, status: 200 };
  }

  const reportSignMatch = url.match(/^\/reports\/([^/]+)\/sign$/);
  if (reportSignMatch && method === 'post') {
    const rep = mockReports.find((r) => r.id === reportSignMatch[1]);
    if (!rep) mockProblem(404, 'Not Found', 'Report not found.');
    const authorId = rep.author?.user_id || rep.doctor?.user_id;
    if (currentUser?.id && String(currentUser.id) !== String(authorId)) {
      mockProblem(403, 'Forbidden', 'Only the report author can sign this report.');
    }
    if (rep.status !== 'draft') mockProblem(409, 'Conflict', 'Report is not a draft.');
    rep.status = 'signed';
    rep.signed_at = new Date().toISOString();
    if (rep.type === 'radiology' && rep.study_uid) {
      const st = mockStudies.find((s) => s.study_uid === rep.study_uid);
      if (st) st.status = 'reported';
    }
    return { data: { ...rep }, status: 200 };
  }

  const reportVoidMatch = url.match(/^\/reports\/([^/]+)\/void$/);
  if (reportVoidMatch && method === 'post') {
    const rep = mockReports.find((r) => r.id === reportVoidMatch[1]);
    if (!rep) mockProblem(404, 'Not Found', 'Report not found.');
    const authorId = rep.author?.user_id || rep.doctor?.user_id;
    if (currentUser?.id && String(currentUser.id) !== String(authorId)) {
      mockProblem(403, 'Forbidden', 'Only the report author can void this report.');
    }
    if (rep.status === 'voided') mockProblem(409, 'Conflict', 'Report is already voided.');
    rep.status = 'voided';
    return { data: { ...rep }, status: 200 };
  }

  return null;
}

// ===== Nurse Dialysis Floor Work Mock Handlers =====
function handleNurseMock(method, url, body = {}, params = {}) {
  // Today's worklist
  if (url === '/dialysis-sessions/today' && method === 'get') {
    const targetDate = params.date || '2026-11-20';
    const items = mockDialysisSessions.filter((s) => s.session_date === targetDate);
    return { data: items.length > 0 ? items : mockDialysisSessions, status: 200 };
  }

  // Filterable dialysis sessions list
  if (url === '/dialysis-sessions' && method === 'get') {
    let items = [...mockDialysisSessions];
    if (params.date) items = items.filter((s) => s.session_date === params.date);
    if (params.shift) items = items.filter((s) => s.shift === params.shift);
    return { data: items, status: 200 };
  }

  // Dialysis stations list
  if (url === '/dialysis-stations' && method === 'get') {
    return {
      data: [
        { id: 1, code: 'ST-01', isolation_type: 'standard', is_active: true },
        { id: 2, code: 'ST-02', isolation_type: 'standard', is_active: true },
        { id: 3, code: 'ST-03', isolation_type: 'hbv', is_active: true },
        { id: 4, code: 'ST-04', isolation_type: 'hcv', is_active: true },
        { id: 5, code: 'ST-05', isolation_type: 'standard', is_active: false },
      ],
      status: 200,
    };
  }

  // Start session (blocked if flagged)
  const startMatch = url.match(/^\/dialysis-sessions\/([^/]+)\/start$/);
  if (startMatch && method === 'post') {
    const sess = mockDialysisSessions.find((s) => s.id === startMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    if ((sess.flags || []).length > 0) {
      mockProblem(409, 'Conflict', 'Flagged session cannot be started until flags are resolved.');
    }
    if (sess.status !== 'scheduled') {
      mockProblem(409, 'Conflict', 'Only scheduled sessions can be started.');
    }
    sess.status = 'in_progress';
    return { data: { ...sess }, status: 200 };
  }

  // Save / correct vitals
  const patchSessMatch = url.match(/^\/dialysis-sessions\/([^/]+)$/);
  if (patchSessMatch && method === 'patch') {
    const sess = mockDialysisSessions.find((s) => s.id === patchSessMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    Object.assign(sess, body);
    return { data: { ...sess }, status: 200 };
  }

  // Complete session (blocked without all 4 values)
  const completeMatch = url.match(/^\/dialysis-sessions\/([^/]+)\/complete$/);
  if (completeMatch && method === 'post') {
    const sess = mockDialysisSessions.find((s) => s.id === completeMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    const merged = { ...sess, ...body };
    const hasAllFour =
      merged.pre_weight_kg != null &&
      merged.post_weight_kg != null &&
      merged.pre_bp_sys != null &&
      merged.pre_bp_dia != null &&
      merged.post_bp_sys != null &&
      merged.post_bp_dia != null;
    if (!hasAllFour) {
      mockProblem(
        422,
        'Validation Error',
        'All four values (pre-weight, post-weight, pre-BP, and post-BP) are required before completing a session.'
      );
    }
    Object.assign(sess, body, { status: 'completed' });
    return { data: { ...sess }, status: 200 };
  }

  // Mark missed with reason
  const missMatch = url.match(/^\/dialysis-sessions\/([^/]+)\/miss$/);
  if (missMatch && method === 'post') {
    const sess = mockDialysisSessions.find((s) => s.id === missMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    if (!body.missed_reason?.trim()) {
      mockProblem(422, 'Validation Error', 'Missed reason is required.');
    }
    sess.status = 'missed';
    sess.missed_reason = body.missed_reason.trim();
    return { data: { ...sess }, status: 200 };
  }

  // Move to another free station
  const moveMatch = url.match(/^\/dialysis-sessions\/([^/]+)\/move-station$/);
  if (moveMatch && method === 'post') {
    const sess = mockDialysisSessions.find((s) => s.id === moveMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    sess.station_id = Number(body.station_id);
    sess.station_code = `ST-0${body.station_id}`;
    sess.flags = (sess.flags || []).filter(
      (f) => f !== 'station_inactive' && f !== 'infection_mismatch' && f !== 'no_station_assigned'
    );
    return { data: { ...sess }, status: 200 };
  }

  return null;
}

// ===== FE-3 Reception & Shared Chart Mock Data =====
const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

const MOCK_ICD10 = [
  { code: 'N18.6', description: 'End stage renal disease' },
  { code: 'N18.9', description: 'Chronic kidney disease, unspecified' },
  { code: 'N17.9', description: 'Acute kidney failure, unspecified' },
  { code: 'N20.0', description: 'Calculus of kidney' },
  { code: 'N28.1', description: 'Cyst of kidney, acquired' },
  { code: 'C64.9', description: 'Malignant neoplasm of kidney, except renal pelvis' },
  { code: 'I12.9', description: 'Hypertensive chronic kidney disease with stage 1 through stage 4 CKD' },
];

let mockAppointments = [
  {
    id: 'aaaa1111-1111-1111-1111-111111111111',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234', phone: '01000000005' },
    doctor: { user_id: '22222222-2222-2222-2222-222222222222', full_name: 'Dr. Ahmed Mansour' },
    type: 'consultation',
    scheduled_at: `${todayStr}T09:00:00`,
    status: 'booked',
    has_linked_study: false,
    examination_icd10: null,
  },
  {
    id: 'aaaa2222-2222-2222-2222-222222222222',
    patient: { user_id: '55555555-5555-5555-5555-555555555556', full_name: 'Fatma Abdelrahman', national_id: '28511202105678', phone: '01112223344' },
    doctor: { user_id: '22222222-2222-2222-2222-222222222222', full_name: 'Dr. Ahmed Mansour' },
    type: 'ct_read',
    scheduled_at: `${todayStr}T11:30:00`,
    status: 'checked_in',
    has_linked_study: true,
    examination_icd10: null,
  },
  {
    id: 'aaaa3333-3333-3333-3333-333333333333',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234', phone: '01000000005' },
    doctor: { user_id: '22222222-2222-2222-2222-222222222223', full_name: 'Dr. Nour El-Din Khaled' },
    type: 'consultation',
    scheduled_at: `${todayStr}T20:00:00`,
    status: 'booked',
    has_linked_study: false,
    examination_icd10: null,
  },
  {
    id: 'aaaa4444-4444-4444-4444-444444444444',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234', phone: '01000000005' },
    doctor: { user_id: '22222222-2222-2222-2222-222222222222', full_name: 'Dr. Ahmed Mansour' },
    type: 'consultation',
    scheduled_at: '2026-11-17T10:00:00',
    status: 'completed',
    has_linked_study: false,
    examination_icd10: 'N18.9',
  },
  {
    id: 'aaaa5555-5555-5555-5555-555555555555',
    patient: { user_id: '55555555-5555-5555-5555-555555555556', full_name: 'Fatma Abdelrahman', national_id: '28511202105678', phone: '01112223344' },
    doctor: { user_id: '22222222-2222-2222-2222-222222222224', full_name: 'Dr. Salma Youssef' },
    type: 'ct_read',
    scheduled_at: '2026-11-18T14:00:00',
    status: 'completed',
    has_linked_study: true,
    examination_icd10: null,
  },
];

let mockStudies = [
  {
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17319001',
    patient: { user_id: '55555555-5555-5555-5555-555555555556', full_name: 'Fatma Abdelrahman', national_id: '28511202105678' },
    appointment: { id: 'aaaa2222-2222-2222-2222-222222222222', scheduled_at: `${todayStr}T11:30:00` },
    study_date: todayStr,
    status: 'received',
  },
  {
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17318002',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234' },
    appointment: { id: 'aaaa4444-4444-4444-4444-444444444444', scheduled_at: '2026-11-16T12:00:00' },
    study_date: '2026-11-16',
    status: 'reported',
  },
];
let syncDone = false;

let mockDialysisPlans = [
  {
    id: 'dddd1111-1111-1111-1111-111111111111',
    patient_id: '55555555-5555-5555-5555-555555555555',
    patient_name: 'Mahmoud Ibrahim',
    doctor_name: 'Dr. Ahmed Mansour',
    day_pattern: 'SMW',
    shift: 'morning',
    duration_min: 240,
    target_uf_ml: 2500,
    dry_weight_kg: 72.5,
    start_date: '2026-11-01',
    end_date: null,
    status: 'active',
    auto_stopped: false,
  },
  {
    id: 'dddd2222-2222-2222-2222-222222222222',
    patient_id: '55555555-5555-5555-5555-555555555556',
    patient_name: 'Fatma Abdelrahman',
    doctor_name: 'Dr. Ahmed Mansour',
    day_pattern: 'STT',
    shift: 'afternoon',
    duration_min: 240,
    target_uf_ml: 2000,
    dry_weight_kg: 64.0,
    start_date: '2026-10-15',
    end_date: '2026-11-15',
    status: 'stopped',
    auto_stopped: true,
    auto_stop_reason: 'Plan automatically stopped after 3 consecutive missed dialysis sessions.',
  },
];

let mockDialysisSessions = [
  {
    id: 'ssss1111-1111-1111-1111-111111111111',
    plan_id: 'dddd1111-1111-1111-1111-111111111111',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', infection_status: 'none' },
    station_id: 1,
    station_code: 'ST-01',
    session_date: todayStr,
    shift: 'morning',
    status: 'scheduled',
    flags: [],
  },
  {
    id: 'ssss2222-2222-2222-2222-222222222222',
    plan_id: 'dddd1111-1111-1111-1111-111111111111',
    patient: { user_id: '55555555-5555-5555-5555-555555555557', full_name: 'Omar Tarek', infection_status: 'HBV' },
    station_id: 3,
    station_code: 'ST-03',
    session_date: todayStr,
    shift: 'morning',
    status: 'in_progress',
    flags: [],
  },
  {
    id: 'ssss3333-3333-3333-3333-333333333333',
    plan_id: 'dddd2222-2222-2222-2222-222222222222',
    patient: { user_id: '55555555-5555-5555-5555-555555555556', full_name: 'Fatma Abdelrahman', infection_status: 'HCV' },
    station_id: 4,
    station_code: 'ST-04',
    session_date: todayStr,
    shift: 'afternoon',
    status: 'scheduled',
    flags: ['Station in maintenance'],
  },
  {
    id: 'ssss4444-4444-4444-4444-444444444444',
    plan_id: 'dddd1111-1111-1111-1111-111111111111',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', infection_status: 'none' },
    station_id: 1,
    station_code: 'ST-01',
    session_date: '2026-11-16',
    shift: 'morning',
    status: 'completed',
    flags: [],
  },
];

let mockInvoices = [
  {
    invoice_number: 'INV-2026-000001',
    patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234' },
    issued_at: '2026-11-15T13:00:00Z',
    status: 'paid',
    total_egp: 1200,
    payment_method: 'card',
    payment_reference: 'PAY-849201',
    paid_at: '2026-11-15T13:05:00Z',
    items: [
      {
        id: 1,
        service: { id: 4, name: 'Standard Hemodialysis Session', category: 'dialysis' },
        icd10_code: 'N18.6',
        session_id: 'ssss0000-0000-0000-0000-000000000000',
        appointment_id: null,
        quantity: 1,
        unit_price_egp: 1200,
        amount_egp: 1200,
      },
    ],
  },
  {
    invoice_number: 'INV-2026-000002',
    patient: { user_id: '55555555-5555-5555-5555-555555555556', full_name: 'Fatma Abdelrahman', national_id: '28511202105678' },
    issued_at: '2026-11-18T15:30:00Z',
    status: 'unpaid',
    total_egp: 600,
    payment_method: null,
    payment_reference: null,
    paid_at: null,
    items: [
      {
        id: 2,
        service: { id: 3, name: 'Abdominal & Renal CT Read', category: 'ct_read' },
        icd10_code: 'N28.1',
        appointment_id: 'aaaa5555-5555-5555-5555-555555555555',
        session_id: null,
        quantity: 1,
        unit_price_egp: 600,
        amount_egp: 600,
      },
    ],
  },
];

const idempotencyStore = new Map();

const mockProblem = (status, title, detail, extra = {}) => {
  const err = new Error(detail);
  err.response = { status, data: { status, title, detail, ...extra } };
  throw err;
};

function getHeader(headers, key) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(key);
  const foundKey = Object.keys(headers).find((k) => k.toLowerCase() === key.toLowerCase());
  return foundKey ? headers[foundKey] : null;
}

function getUnbilledItemsForPatient(userId) {
  const activeBilledApptIds = new Set();
  const activeBilledSessionIds = new Set();

  for (const inv of mockInvoices) {
    if (inv.status === 'unpaid' || inv.status === 'paid') {
      for (const item of inv.items) {
        if (item.appointment_id) activeBilledApptIds.add(item.appointment_id);
        if (item.session_id) activeBilledSessionIds.add(item.session_id);
      }
    }
  }

  const unbilledAppts = mockAppointments
    .filter(
      (a) =>
        a.patient.user_id === userId &&
        a.status === 'completed' &&
        !activeBilledApptIds.has(a.id)
    )
    .map((a) => ({
      item_key: `appt:${a.id}`,
      appointment_id: a.id,
      session_id: null,
      category: a.type, // 'consultation' | 'ct_read'
      label: `${a.type === 'ct_read' ? 'CT Read' : 'Consultation'} with ${a.doctor.full_name}`,
      occurred_at: a.scheduled_at,
      default_icd10: a.examination_icd10 || '',
    }));

  const unbilledSessions = mockDialysisSessions
    .filter(
      (s) =>
        s.patient.user_id === userId &&
        s.status === 'completed' &&
        !activeBilledSessionIds.has(s.id)
    )
    .map((s) => ({
      item_key: `sess:${s.id}`,
      appointment_id: null,
      session_id: s.id,
      category: 'dialysis',
      label: `Hemodialysis Session (${s.shift} · Station ${s.station_code})`,
      occurred_at: s.session_date,
      default_icd10: 'N18.6',
    }));

  return [...unbilledAppts, ...unbilledSessions];
}

function handleAdminMock(method, url, body = {}, params = {}) {
  // 1. USERS
  if (url === '/users' && method === 'get') {
    let items = [...mockUsers];
    if (params.role) items = items.filter((u) => u.role === params.role);
    if (params.active !== undefined && params.active !== '') {
      const flag = String(params.active) === 'true';
      items = items.filter((u) => u.is_active === flag);
    }
    if (params.q) {
      const q = params.q.toLowerCase();
      items = items.filter((u) => u.name.toLowerCase().includes(q) || u.phone.includes(q));
    }
    return { data: { items, total: items.length }, status: 200 };
  }
  if (url === '/users' && method === 'post') {
    if (!body.name?.trim() || !body.phone?.trim() || !['admin', 'doctor', 'nurse', 'receptionist'].includes(body.role)) {
      mockProblem(422, 'Validation Error', 'Invalid name, phone, or staff role.');
    }
    if (mockUsers.some((u) => u.phone === body.phone.trim())) {
      mockProblem(409, 'Conflict', 'Phone number already exists.');
    }
    const created = {
      id: crypto.randomUUID(),
      name: body.name.trim(),
      phone: body.phone.trim(),
      role: body.role,
      is_active: true,
      must_change_password: true,
    };
    mockUsers = [created, ...mockUsers];
    return { data: created, status: 201 };
  }
  const userPatchMatch = url.match(/^\/users\/([^/]+)$/);
  if (userPatchMatch && method === 'patch') {
    const idx = mockUsers.findIndex((u) => u.id === userPatchMatch[1]);
    if (idx === -1) mockProblem(404, 'Not Found', 'User not found.');
    if (body.role) mockProblem(422, 'Validation Error', 'Role cannot be changed.');
    if (body.phone && mockUsers.some((u, i) => i !== idx && u.phone === body.phone.trim())) {
      mockProblem(409, 'Conflict', 'Phone already used by another account.');
    }
    mockUsers[idx] = {
      ...mockUsers[idx],
      ...(body.name ? { name: body.name.trim() } : {}),
      ...(body.phone ? { phone: body.phone.trim() } : {}),
    };
    return { data: mockUsers[idx], status: 200 };
  }
  const userActionMatch = url.match(/^\/users\/([^/]+)\/(deactivate|reactivate|reset-password)$/);
  if (userActionMatch && method === 'post') {
    const [, userId, action] = userActionMatch;
    const user = mockUsers.find((u) => u.id === userId);
    if (!user) mockProblem(404, 'Not Found', 'User not found.');
    if (action === 'deactivate') {
      if (user.role === 'admin' && mockUsers.filter((u) => u.role === 'admin' && u.is_active).length <= 1) {
        mockProblem(409, 'Deactivation Blocked', 'Cannot deactivate user due to active responsibilities.', {
          blocking_reasons: ['Cannot deactivate the last active admin account'],
        });
      }
      if (user.role === 'doctor') {
        mockProblem(409, 'Deactivation Blocked', 'Doctor has pending clinical commitments.', {
          blocking_reasons: ['Doctor has 2 future scheduled appointments', 'Doctor supervises 1 active dialysis plan'],
        });
      }
      user.is_active = false;
      return { data: { id: user.id, is_active: false }, status: 200 };
    }
    if (action === 'reactivate') {
      user.is_active = true;
      return { data: { id: user.id, is_active: true }, status: 200 };
    }
    if (action === 'reset-password') {
      user.must_change_password = true;
      return { data: { id: user.id, password_reset: true, must_change_password: true }, status: 200 };
    }
  }

  // 2. AUDIT LOGS
  if (url === '/audit-logs' && method === 'get') {
    let items = [...mockAuditLogs];
    if (params.user_id) items = items.filter((l) => (l.user_id || 'system').toLowerCase().includes(params.user_id.toLowerCase()));
    if (params.action) items = items.filter((l) => l.action === params.action);
    if (params.entity) items = items.filter((l) => l.entity === params.entity);
    if (params.from) items = items.filter((l) => new Date(l.created_at) >= new Date(params.from));
    if (params.to) items = items.filter((l) => new Date(l.created_at) <= new Date(params.to));
    return { data: { items, total: items.length }, status: 200 };
  }

  // 3. STATIONS
  if (url === '/stations' && method === 'get') return { data: [...mockStations], status: 200 };
  if (url === '/stations' && method === 'post') {
    if (mockStations.some((s) => s.code.toLowerCase() === body.code?.trim().toLowerCase() || s.machine_serial.toLowerCase() === body.machine_serial?.trim().toLowerCase())) {
      mockProblem(409, 'Conflict', 'Duplicate station code or machine serial.');
    }
    const created = {
      id: mockStations.length + 1,
      code: body.code.trim(),
      machine_serial: body.machine_serial.trim(),
      isolation: body.isolation || 'none',
      status: body.status || 'available',
    };
    mockStations = [...mockStations, created];
    return { data: created, status: 201 };
  }
  const stationMatch = url.match(/^\/stations\/(\d+)$/);
  if (stationMatch && method === 'patch') {
    const id = Number(stationMatch[1]);
    const idx = mockStations.findIndex((s) => s.id === id);
    if (idx === -1) mockProblem(404, 'Not Found', 'Station not found.');
    if (mockStations.some((s) => s.id !== id && (s.code === body.code || s.machine_serial === body.machine_serial))) {
      mockProblem(409, 'Conflict', 'Duplicate station code or machine serial.');
    }
    const prev = mockStations[idx];
    mockStations[idx] = { ...prev, ...body };
    const statusOrIsoChanged = (body.status && body.status !== prev.status) || (body.isolation && body.isolation !== prev.isolation);
    return {
      data: {
        station: mockStations[idx],
        moved_sessions: statusOrIsoChanged ? [{ session_id: 'sess-901', patient_name: 'Mahmoud Ibrahim', session_date: '2026-11-20', new_station_code: 'ST-02' }] : [],
        flagged_sessions: statusOrIsoChanged && mockStations[idx].isolation !== 'none' ? [{ session_id: 'sess-905', patient_name: 'Fatma Abdelrahman', session_date: '2026-11-21', reason: 'No matching free isolation station' }] : [],
      },
      status: 200,
    };
  }

  // 4. SERVICES
  if (url === '/services' && method === 'get') return { data: [...mockServices], status: 200 };
  if (url === '/services' && method === 'post') {
    if (!body.name?.trim() || Number(body.price_egp) <= 0) mockProblem(422, 'Validation Error', 'Name is required and price must be above 0.');
    if (mockServices.some((s) => s.category === body.category && s.name.toLowerCase() === body.name.trim().toLowerCase())) {
      mockProblem(409, 'Conflict', 'A service with this name already exists in the selected category.');
    }
    const created = { id: mockServices.length + 1, name: body.name.trim(), category: body.category, price_egp: Number(body.price_egp) };
    mockServices = [...mockServices, created];
    return { data: created, status: 201 };
  }
  const serviceMatch = url.match(/^\/services\/(\d+)$/);
  if (serviceMatch && method === 'patch') {
    const id = Number(serviceMatch[1]);
    const idx = mockServices.findIndex((s) => s.id === id);
    if (idx === -1) mockProblem(404, 'Not Found', 'Service not found.');
    if (body.price_egp !== undefined && Number(body.price_egp) <= 0) mockProblem(422, 'Validation Error', 'Price must be above zero.');
    mockServices[idx] = {
      ...mockServices[idx],
      ...(body.name ? { name: body.name.trim() } : {}),
      ...(body.price_egp !== undefined ? { price_egp: Number(body.price_egp) } : {}),
    };
    return { data: mockServices[idx], status: 200 };
  }

  // 5. HL7 MESSAGES
  if (url === '/hl7/messages' && method === 'get') {
    let items = [...mockHl7Messages];
    if (params.type) items = items.filter((m) => m.message_type.toLowerCase().includes(params.type.toLowerCase()));
    if (params.direction) items = items.filter((m) => m.direction === params.direction);
    if (params.status) items = items.filter((m) => m.processing_status === params.status);
    if (params.date) items = items.filter((m) => m.created_at.startsWith(params.date));
    return { data: { items, total: items.length }, status: 200 };
  }
  const hl7DetailMatch = url.match(/^\/hl7\/messages\/(\d+)$/);
  if (hl7DetailMatch && method === 'get') {
    const msg = mockHl7Messages.find((m) => m.id === Number(hl7DetailMatch[1]));
    if (!msg) mockProblem(404, 'Not Found', 'HL7 message not found.');
    return { data: msg, status: 200 };
  }
  const hl7ResendMatch = url.match(/^\/hl7\/messages\/(\d+)\/resend$/);
  if (hl7ResendMatch && method === 'post') {
    const msg = mockHl7Messages.find((m) => m.id === Number(hl7ResendMatch[1]));
    if (!msg) mockProblem(404, 'Not Found', 'HL7 message not found.');
    if (msg.direction !== 'outbound' || msg.processing_status !== 'error') {
      mockProblem(409, 'Conflict', 'Resend is only allowed for outbound messages in error status.');
    }
    msg.processing_status = 'processed';
    msg.ack_code = 'AA';
    msg.error_detail = null;
    return { data: { ...msg }, status: 200 };
  }

  return null;
}

function handleReceptionMock(method, url, body = {}, params = {}, headers = {}) {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  // 1. PATIENTS LIST & CREATE
  if (url === '/patients' && method === 'get') {
    const q = (params.q || '').trim().toLowerCase();
    const filtered = q
      ? MOCK_PATIENTS.filter(
          (p) =>
            p.full_name.toLowerCase().includes(q) ||
            p.national_id.includes(q) ||
            p.phone.includes(q)
        )
      : MOCK_PATIENTS;
    return { data: { items: filtered, total: filtered.length }, status: 200 };
  }

  if (url === '/patients' && method === 'post') {
    const parsed = parseEgyptianNationalId(body.national_id);
    if (!parsed.valid) {
      mockProblem(422, 'Validation Error', parsed.error || 'Invalid 14-digit National ID.');
    }
    if (!body.full_name?.trim() || !body.phone?.trim()) {
      mockProblem(422, 'Validation Error', 'Full name and phone number are required.');
    }
    if (MOCK_PATIENTS.some((p) => p.national_id === body.national_id.trim())) {
      mockProblem(409, 'Conflict', 'A patient with this National ID already exists.');
    }
    if (MOCK_PATIENTS.some((p) => p.phone === body.phone.trim())) {
      mockProblem(409, 'Conflict', 'Phone number is already registered to another account.');
    }
    const created = {
      user_id: crypto.randomUUID(),
      national_id: body.national_id.trim(),
      full_name: body.full_name.trim(),
      phone: body.phone.trim(),
      date_of_birth: parsed.date_of_birth,
      gender: parsed.gender,
      vascular_access: body.vascular_access || null,
      infection_status: 'unknown',
      insurance_provider: body.insurance_provider?.trim() || null,
      is_active: true,
    };
    MOCK_PATIENTS.unshift(created);
    return { data: created, status: 201 };
  }

  // PATIENT DETAIL & PATCH
  const patientMatch = url.match(/^\/patients\/([^/]+)$/);
  if (patientMatch) {
    const patient = MOCK_PATIENTS.find((p) => p.user_id === patientMatch[1]);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');

    if (method === 'get') {
      return { data: { ...patient }, status: 200 };
    }
    if (method === 'patch') {
      if (body.national_id || body.date_of_birth || body.gender) {
        mockProblem(422, 'Validation Error', 'National ID, date of birth, and gender cannot be modified.');
      }
      if (
        currentUser?.role === 'receptionist' &&
        (body.vascular_access !== undefined || body.infection_status !== undefined)
      ) {
        mockProblem(403, 'Forbidden', 'Receptionists cannot modify clinical vascular access or infection status.');
      }
      if (
        body.phone &&
        MOCK_PATIENTS.some((p) => p.user_id !== patient.user_id && p.phone === body.phone.trim())
      ) {
        mockProblem(409, 'Conflict', 'Phone number already used.');
      }
      if (body.full_name !== undefined) patient.full_name = body.full_name.trim();
      if (body.phone !== undefined) patient.phone = body.phone.trim();
      if (body.insurance_provider !== undefined) {
        patient.insurance_provider = body.insurance_provider?.trim() || null;
      }
      if (body.vascular_access !== undefined) patient.vascular_access = body.vascular_access || null;
      if (body.infection_status !== undefined) patient.infection_status = body.infection_status;
      return { data: { ...patient }, status: 200 };
    }
  }

  // PATIENT ACCOUNT ACTIONS
  const patientActionMatch = url.match(/^\/patients\/([^/]+)\/(reset-password|deactivate|reactivate)$/);
  if (patientActionMatch && method === 'post') {
    const [, userId, action] = patientActionMatch;
    const patient = MOCK_PATIENTS.find((p) => p.user_id === userId);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');

    if (action === 'reset-password') {
      return { data: { id: userId, password_reset: true, must_change_password: true }, status: 200 };
    }
    if (action === 'deactivate') {
      const reasons = [];
      const hasActivePlan = mockDialysisPlans.some((pl) => pl.patient_id === userId && pl.status === 'active');
      const openAppts = mockAppointments.filter(
        (a) => a.patient.user_id === userId && ['booked', 'checked_in'].includes(a.status)
      );
      if (hasActivePlan) reasons.push('Patient has an active hemodialysis plan');
      if (openAppts.length > 0) reasons.push(`Patient has ${openAppts.length} open appointment(s)`);
      if (reasons.length > 0) {
        mockProblem(409, 'Deactivation Blocked', 'Cannot deactivate patient with active plan or open appointments.', {
          blocking_reasons: reasons,
        });
      }
      patient.is_active = false;
      return { data: { id: userId, is_active: false }, status: 200 };
    }
    if (action === 'reactivate') {
      patient.is_active = true;
      return { data: { id: userId, is_active: true }, status: 200 };
    }
  }

  // SHARED PATIENT CHART
  const chartMatch = url.match(/^\/patients\/([^/]+)\/chart$/);
  if (chartMatch && method === 'get') {
    const userId = chartMatch[1];
    const patient = MOCK_PATIENTS.find((p) => p.user_id === userId);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');

    const activePlan = mockDialysisPlans.find((pl) => pl.patient_id === userId && pl.status === 'active') || null;
    const stoppedPlanWithBanner = mockDialysisPlans.find(
      (pl) => pl.patient_id === userId && pl.status === 'stopped' && pl.auto_stopped
    );
    const patientAppointments = mockAppointments.filter((a) => a.patient.user_id === userId);
    const patientStudies = mockStudies
      .filter((s) => s.patient.user_id === userId)
      .map(({ study_uid, study_date, status, appointment }) => ({
        study_uid,
        study_date,
        status,
        appointment_id: appointment?.id || null,
      }));
    const patientInvoices = mockInvoices.filter((inv) => inv.patient.user_id === userId);

    return {
      data: {
        patient,
        active_plan: activePlan,
        auto_stop_banner: stoppedPlanWithBanner
          ? {
              triggered: true,
              message: stoppedPlanWithBanner.auto_stop_reason,
              plan_id: stoppedPlanWithBanner.id,
            }
          : null,
        appointments: patientAppointments,
        studies: patientStudies,
        invoices: patientInvoices,
      },
      status: 200,
    };
  }

  // 2. DOCTOR SLOTS & APPOINTMENTS
  const slotsMatch = url.match(/^\/doctors\/([^/]+)\/slots$/);
  if (slotsMatch && method === 'get') {
    const doctorId = slotsMatch[1];
    const date = params.date;
    if (!date) mockProblem(422, 'Validation Error', 'Date parameter is required.');
    const dayOfWeek = new Date(`${date}T12:00:00`).getDay();
    // Friday = 5 (weekly off-day)
    if (dayOfWeek === 5 || date < todayStr) {
      return { data: { date, slots: [] }, status: 200 };
    }
    const times = [
      '09:00:00', '09:30:00', '10:00:00', '10:30:00',
      '11:00:00', '11:30:00', '12:00:00', '12:30:00',
      '13:00:00', '13:30:00', '14:00:00', '14:30:00',
      '15:00:00', '15:30:00', '19:30:00', '20:00:00', '20:30:00',
    ];
    const slots = times.map((t) => {
      const starts_at = `${date}T${t}`;
      const taken = mockAppointments.some(
        (a) =>
          a.doctor.user_id === doctorId &&
          a.scheduled_at === starts_at &&
          ['booked', 'checked_in', 'completed'].includes(a.status)
      );
      return { starts_at, available: !taken };
    });
    return { data: { date, slots }, status: 200 };
  }

  if (url === '/appointments' && method === 'get') {
    let items = [...mockAppointments];
    if (params.date) items = items.filter((a) => a.scheduled_at.startsWith(params.date));
    if (params.doctor) items = items.filter((a) => a.doctor.user_id === params.doctor);
    if (params.status) items = items.filter((a) => a.status === params.status);
    if (params.patient) items = items.filter((a) => a.patient.user_id === params.patient);
    items.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/appointments' && method === 'post') {
    const patient = MOCK_PATIENTS.find((p) => p.user_id === body.patient_id);
    const doctor = MOCK_DOCTORS.find((d) => d.user_id === body.doctor_id);
    if (!patient || !doctor) mockProblem(404, 'Not Found', 'Patient or doctor not found.');
    if (!patient.is_active) mockProblem(422, 'Validation Error', 'Cannot book an appointment for an inactive patient.');
    if (!body.scheduled_at || !['consultation', 'ct_read'].includes(body.type)) {
      mockProblem(422, 'Validation Error', 'Invalid appointment type or time slot.');
    }
    const conflict = mockAppointments.some(
      (a) =>
        a.doctor.user_id === body.doctor_id &&
        a.scheduled_at === body.scheduled_at &&
        ['booked', 'checked_in', 'completed'].includes(a.status)
    );
    if (conflict) mockProblem(409, 'Conflict', 'Selected slot is already booked for this doctor.');

    const created = {
      id: crypto.randomUUID(),
      patient: {
        user_id: patient.user_id,
        full_name: patient.full_name,
        national_id: patient.national_id,
        phone: patient.phone,
      },
      doctor: { user_id: doctor.user_id, full_name: doctor.full_name },
      type: body.type,
      scheduled_at: body.scheduled_at,
      status: 'booked',
      has_linked_study: false,
      examination_icd10: null,
    };
    mockAppointments.push(created);
    return { data: created, status: 201 };
  }

  const apptDetailMatch = url.match(/^\/appointments\/([^/]+)$/);
  if (apptDetailMatch && method === 'get') {
    const appt = mockAppointments.find((a) => a.id === apptDetailMatch[1]);
    if (!appt) mockProblem(404, 'Not Found', 'Appointment not found.');
    return { data: { ...appt }, status: 200 };
  }

  const apptActionMatch = url.match(/^\/appointments\/([^/]+)\/(reschedule|check-in|cancel|no-show)$/);
  if (apptActionMatch && method === 'post') {
    const [, apptId, action] = apptActionMatch;
    const appt = mockAppointments.find((a) => a.id === apptId);
    if (!appt) mockProblem(404, 'Not Found', 'Appointment not found.');

    if (action === 'reschedule') {
      if (appt.status !== 'booked') mockProblem(409, 'Conflict', 'Only booked appointments can be rescheduled.');
      if (!body.scheduled_at) mockProblem(422, 'Validation Error', 'New slot time is required.');
      const conflict = mockAppointments.some(
        (a) =>
          a.id !== appt.id &&
          a.doctor.user_id === appt.doctor.user_id &&
          a.scheduled_at === body.scheduled_at &&
          ['booked', 'checked_in', 'completed'].includes(a.status)
      );
      if (conflict) mockProblem(409, 'Conflict', 'Target slot is already booked.');
      appt.scheduled_at = body.scheduled_at;
      return { data: { ...appt }, status: 200 };
    }

    if (action === 'check-in') {
      if (appt.status !== 'booked') mockProblem(409, 'Conflict', 'Only booked appointments can be checked in.');
      if (!appt.scheduled_at.startsWith(todayStr)) {
        mockProblem(422, 'Validation Error', 'Check-in is only allowed on the day of the appointment.');
      }
      appt.status = 'checked_in';
      return { data: { ...appt }, status: 200 };
    }

    if (action === 'cancel') {
      if (!['booked', 'checked_in'].includes(appt.status)) {
        mockProblem(409, 'Conflict', 'Only booked or checked-in appointments can be cancelled.');
      }
      if (appt.type === 'ct_read' && appt.has_linked_study) {
        mockProblem(409, 'Conflict', 'Cannot cancel a CT read appointment that already has a linked imaging study.');
      }
      appt.status = 'cancelled';
      return { data: { ...appt }, status: 200 };
    }

    if (action === 'no-show') {
      if (appt.status !== 'booked') mockProblem(409, 'Conflict', 'Only booked appointments can be marked no-show.');
      if (appt.type === 'ct_read' && appt.has_linked_study) {
        mockProblem(409, 'Conflict', 'Cannot mark no-show on a CT read with a linked study.');
      }
      if (new Date(appt.scheduled_at) > new Date()) {
        mockProblem(422, 'Validation Error', 'Cannot mark no-show before the scheduled appointment time.');
      }
      appt.status = 'no_show';
      return { data: { ...appt }, status: 200 };
    }
  }

  // 3. IMAGING STUDIES & SYNC
  if (url === '/studies' && method === 'get') {
    let items = [...mockStudies];
    if (params.patient) {
      const q = params.patient.toLowerCase();
      items = items.filter(
        (s) =>
          s.patient.user_id === params.patient ||
          s.patient.full_name.toLowerCase().includes(q) ||
          s.patient.national_id.includes(q)
      );
    }
    if (params.status) items = items.filter((s) => s.status === params.status);
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/studies/sync' && method === 'post') {
    if (!syncDone) {
      syncDone = true;
      mockStudies.unshift({
        study_uid: '1.2.840.113619.2.55.3.604688119.868.17319999',
        patient: { user_id: '55555555-5555-5555-5555-555555555555', full_name: 'Mahmoud Ibrahim', national_id: '29005140101234' },
        appointment: { id: 'aaaa1111-1111-1111-1111-111111111111', scheduled_at: `${todayStr}T09:00:00` },
        study_date: todayStr,
        status: 'received',
      });
      return { data: { imported: 1, skipped: 2 }, status: 200 };
    }
    return { data: { imported: 0, skipped: 2 }, status: 200 };
  }

  // 4. ICD-10 & BILLING
  if (url === '/icd10' && method === 'get') {
    const q = (params.q || '').trim().toLowerCase();
    const list = q
      ? MOCK_ICD10.filter(
          (c) => c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
        )
      : MOCK_ICD10;
    return { data: list, status: 200 };
  }

  const unbilledMatch = url.match(/^\/patients\/([^/]+)\/unbilled-items$/);
  if (unbilledMatch && method === 'get') {
    const patient = MOCK_PATIENTS.find((p) => p.user_id === unbilledMatch[1]);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');
    return { data: getUnbilledItemsForPatient(patient.user_id), status: 200 };
  }

  if (url === '/invoices' && method === 'get') {
    let items = [...mockInvoices];
    if (params.patient) {
      const q = params.patient.toLowerCase();
      items = items.filter(
        (inv) =>
          inv.patient.user_id === params.patient ||
          inv.patient.full_name.toLowerCase().includes(q) ||
          inv.patient.national_id.includes(q) ||
          inv.invoice_number.toLowerCase().includes(q)
      );
    }
    if (params.status) items = items.filter((inv) => inv.status === params.status);
    if (params.date) items = items.filter((inv) => inv.issued_at.startsWith(params.date));
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/invoices' && method === 'post') {
    const idempKey = getHeader(headers, 'Idempotency-Key');
    if (!idempKey) {
      mockProblem(422, 'Validation Error', 'Missing required Idempotency-Key header.');
    }

    const requestHash = JSON.stringify(body);
    if (idempotencyStore.has(idempKey)) {
      const saved = idempotencyStore.get(idempKey);
      if (saved.hash !== requestHash) {
        mockProblem(409, 'Idempotency Conflict', 'This Idempotency-Key was already used with a different request payload.');
      }
      return { data: saved.invoice, status: 200 };
    }

    const patient = MOCK_PATIENTS.find((p) => p.user_id === body.patient_id);
    if (!patient) mockProblem(404, 'Not Found', 'Patient not found.');
    if (!Array.isArray(body.items) || body.items.length === 0) {
      mockProblem(422, 'Validation Error', 'At least one unbilled item is required.');
    }

    const unbilled = getUnbilledItemsForPatient(patient.user_id);
    const builtLines = body.items.map((line, idx) => {
      const matchedUnbilled = unbilled.find(
        (u) =>
          (line.appointment_id && u.appointment_id === line.appointment_id) ||
          (line.session_id && u.session_id === line.session_id)
      );
      if (!matchedUnbilled) {
        mockProblem(409, 'Conflict', 'One or more selected items are already billed or not completed.');
      }
      const svc = mockServices.find((s) => s.id === Number(line.service_id));
      if (!svc || svc.category !== matchedUnbilled.category) {
        mockProblem(422, 'Validation Error', 'Selected service does not match item category.');
      }
      if (!line.icd10_code || !MOCK_ICD10.some((c) => c.code === line.icd10_code)) {
        mockProblem(422, 'Validation Error', 'Valid ICD-10 diagnosis code is required per line.');
      }
      return {
        id: Date.now() + idx,
        service: { id: svc.id, name: svc.name, category: svc.category },
        icd10_code: line.icd10_code,
        appointment_id: line.appointment_id || null,
        session_id: line.session_id || null,
        quantity: 1,
        unit_price_egp: svc.price_egp,
        amount_egp: svc.price_egp,
      };
    });

    const total_egp = builtLines.reduce((sum, l) => sum + l.amount_egp, 0);
    const seq = String(mockInvoices.length + 1).padStart(6, '0');
    const createdInvoice = {
      invoice_number: `INV-2026-${seq}`,
      patient: {
        user_id: patient.user_id,
        full_name: patient.full_name,
        national_id: patient.national_id,
      },
      issued_at: new Date().toISOString(),
      status: 'unpaid',
      total_egp,
      payment_method: null,
      payment_reference: null,
      paid_at: null,
      items: builtLines,
    };

    mockInvoices.unshift(createdInvoice);
    idempotencyStore.set(idempKey, { hash: requestHash, invoice: createdInvoice });
    return { data: createdInvoice, status: 201 };
  }

  const invoiceDetailMatch = url.match(/^\/invoices\/([^/]+)$/);
  if (invoiceDetailMatch && method === 'get') {
    const inv = mockInvoices.find((i) => i.invoice_number === invoiceDetailMatch[1]);
    if (!inv) mockProblem(404, 'Not Found', 'Invoice not found.');
    return { data: { ...inv }, status: 200 };
  }

  const invoicePayMatch = url.match(/^\/invoices\/([^/]+)\/pay$/);
  if (invoicePayMatch && method === 'post') {
    const inv = mockInvoices.find((i) => i.invoice_number === invoicePayMatch[1]);
    if (!inv) mockProblem(404, 'Not Found', 'Invoice not found.');
    if (inv.status !== 'unpaid') mockProblem(409, 'Conflict', 'Only unpaid invoices can be paid.');
    if (!['cash', 'card', 'insurance', 'mobile_wallet'].includes(body.payment_method)) {
      mockProblem(422, 'Validation Error', 'Invalid payment method.');
    }
    inv.status = 'paid';
    inv.payment_method = body.payment_method;
    inv.paid_at = new Date().toISOString();
    inv.payment_reference = `PAY-${Math.floor(100000 + Math.random() * 900000)}`;
    return { data: { ...inv }, status: 200 };
  }

  const invoiceCancelMatch = url.match(/^\/invoices\/([^/]+)\/cancel$/);
  if (invoiceCancelMatch && method === 'post') {
    const inv = mockInvoices.find((i) => i.invoice_number === invoiceCancelMatch[1]);
    if (!inv) mockProblem(404, 'Not Found', 'Invoice not found.');
    if (inv.status !== 'unpaid') mockProblem(409, 'Conflict', 'Only unpaid invoices can be cancelled.');
    inv.status = 'cancelled';
    return { data: { ...inv }, status: 200 };
  }

  // 5. DIALYSIS PLANS, SESSIONS & FLOOR BOARD
  if (url === '/dialysis-plans' && method === 'get') {
    let items = [...mockDialysisPlans];
    if (params.patient) items = items.filter((p) => p.patient_id === params.patient);
    if (params.status) items = items.filter((p) => p.status === params.status);
    return { data: { items, total: items.length }, status: 200 };
  }

  const makeupSessionMatch = url.match(/^\/dialysis-plans\/([^/]+)\/sessions$/);
  if (makeupSessionMatch && method === 'post') {
    const plan = mockDialysisPlans.find((p) => p.id === makeupSessionMatch[1]);
    if (!plan) mockProblem(404, 'Not Found', 'Dialysis plan not found.');
    if (plan.status !== 'active') mockProblem(409, 'Conflict', 'Cannot add a make-up session to a stopped plan.');
    if (!body.session_date || body.session_date < todayStr) {
      mockProblem(422, 'Validation Error', 'Make-up session date must be today or in the future.');
    }
    const alreadyExists = mockDialysisSessions.some(
      (s) => s.plan_id === plan.id && s.session_date === body.session_date
    );
    if (alreadyExists) {
      mockProblem(409, 'Conflict', 'A session already exists for this plan on the selected date.');
    }
    const patient = MOCK_PATIENTS.find((p) => p.user_id === plan.patient_id);
    const matchingStation = mockStations.find(
      (st) =>
        st.status === 'available' &&
        st.isolation === (patient?.infection_status || 'none') &&
        !mockDialysisSessions.some(
          (s) =>
            s.station_id === st.id &&
            s.session_date === body.session_date &&
            s.shift === plan.shift &&
            s.status !== 'cancelled'
        )
    );
    if (!matchingStation) {
      mockProblem(422, 'Validation Error', 'No free matching isolation station available on that date and shift.');
    }
    const createdSession = {
      id: crypto.randomUUID(),
      plan_id: plan.id,
      patient: {
        user_id: patient.user_id,
        full_name: patient.full_name,
        infection_status: patient.infection_status,
      },
      station_id: matchingStation.id,
      station_code: matchingStation.code,
      session_date: body.session_date,
      shift: plan.shift,
      status: 'scheduled',
      is_makeup: true,
      flags: [],
    };
    mockDialysisSessions.push(createdSession);
    return { data: createdSession, status: 201 };
  }

  const cancelSessionMatch = url.match(/^\/dialysis-sessions\/([^/]+)\/cancel$/);
  if (cancelSessionMatch && method === 'post') {
    const sess = mockDialysisSessions.find((s) => s.id === cancelSessionMatch[1]);
    if (!sess) mockProblem(404, 'Not Found', 'Dialysis session not found.');
    if (sess.status !== 'scheduled') {
      mockProblem(409, 'Conflict', 'Only scheduled sessions can be cancelled.');
    }
    if (!body.reason?.trim()) {
      mockProblem(422, 'Validation Error', 'Cancellation reason is required.');
    }
    sess.status = 'cancelled';
    sess.cancel_reason = body.reason.trim();
    return { data: { id: sess.id, status: 'cancelled' }, status: 200 };
  }

  if (url === '/dialysis/floor-board' && method === 'get') {
    const date = params.date || todayStr;
    const shifts = ['morning', 'afternoon', 'evening'];
    const board = shifts.map((shift) => ({
      shift,
      stations: mockStations.map((st) => {
        const liveSession = mockDialysisSessions.find(
          (s) =>
            s.station_id === st.id &&
            s.session_date === date &&
            s.shift === shift &&
            s.status !== 'cancelled'
        );
        return {
          station_id: st.id,
          code: st.code,
          machine_serial: st.machine_serial,
          isolation: st.isolation,
          station_status: st.status,
          session: liveSession
            ? {
                id: liveSession.id,
                plan_id: liveSession.plan_id,
                patient: liveSession.patient,
                status: liveSession.status,
                is_makeup: !!liveSession.is_makeup,
                flags: liveSession.flags || [],
              }
            : null,
        };
      }),
    }));
    return { data: { date, shifts: board }, status: 200 };
  }

  return null;
}
// ===== FE-7 Patient Portal Mock Data =====
const mockReports = [
  {
    id: 'rep-2026-001',
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17318002',
    appointment_id: 'aaaa4444-4444-4444-4444-444444444444',
    patient: {
      user_id: '55555555-5555-5555-5555-555555555555',
      full_name: 'Mahmoud Ibrahim',
      national_id: '29005140101234',
    },
    doctor: {
      user_id: '22222222-2222-2222-2222-222222222222',
      full_name: 'Dr. Ahmed Mansour',
    },
    modality: 'CT',
    exam_type: 'Abdominal & Renal CT (Non-Contrast)',
    study_date: '2026-11-16',
    signed_at: '2026-11-16T16:30:00Z',
    status: 'signed',
    findings:
      'Both kidneys show mildly reduced cortical thickness consistent with chronic parenchymal disease. A simple cortical cyst measuring 1.4 cm is noted in the mid-pole of the left kidney. No hydronephrosis, obstructing calculi, or solid renal mass detected.',
    impression:
      '1. Bilateral chronic renal parenchymal changes.\n2. Small uncomplicated left renal cortical cyst (Bosniak I).\n3. No acute obstructive uropathy.',
    recommendation: 'Correlate with serum creatinine and continue routine nephrology follow-up.',
  },
  {
    id: 'rep-2026-002',
    study_uid: '1.2.840.113619.2.55.3.604688119.868.17317009',
    appointment_id: null,
    patient: {
      user_id: '55555555-5555-5555-5555-555555555555',
      full_name: 'Mahmoud Ibrahim',
      national_id: '29005140101234',
    },
    doctor: {
      user_id: '22222222-2222-2222-2222-222222222224',
      full_name: 'Dr. Salma Youssef',
    },
    modality: 'CT',
    exam_type: 'Renal Doppler & Pelvis CT Follow-up',
    study_date: '2026-10-12',
    signed_at: '2026-10-12T18:00:00Z',
    status: 'signed',
    findings: 'Patent left radiocephalic AVF with good flow velocity. No perinephric fluid collection.',
    impression: 'Stable baseline study without acute complications.',
    recommendation: 'Routine monitoring.',
  },
];

const mockPrescriptions = [
  {
    id: 'rx-2026-001',
    patient_id: '55555555-5555-5555-5555-555555555555',
    drug_name: 'Sevelamer Carbonate 800 mg',
    dose: '1 tablet with meals',
    frequency: '3 times daily',
    start_date: '2026-11-17',
    end_date: '2026-12-17',
    doctor: {
      user_id: '22222222-2222-2222-2222-222222222222',
      full_name: 'Dr. Ahmed Mansour',
    },
  },
  {
    id: 'rx-2026-002',
    patient_id: '55555555-5555-5555-5555-555555555555',
    drug_name: 'Alfacalcidol 0.25 mcg',
    dose: '1 capsule',
    frequency: 'Once daily (evening)',
    start_date: '2026-11-17',
    end_date: null,
    doctor: {
      user_id: '22222222-2222-2222-2222-222222222222',
      full_name: 'Dr. Ahmed Mansour',
    },
  },
  {
    id: 'rx-2026-003',
    patient_id: '55555555-5555-5555-5555-555555555555',
    drug_name: 'Epoetin Alfa 4000 IU',
    dose: '4000 IU (post-dialysis)',
    frequency: 'Twice weekly',
    start_date: '2026-10-01',
    end_date: '2026-11-01',
    doctor: {
      user_id: '22222222-2222-2222-2222-222222222224',
      full_name: 'Dr. Salma Youssef',
    },
  },
];

function handlePatientPortalMock(method, url, params = {}) {
  if (method !== 'get') return null;

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const patientId =
    currentUser?.role === 'patient'
      ? currentUser.id
      : '55555555-5555-5555-5555-555555555555';

  if (url === '/me/appointments') {
    let items = mockAppointments.filter((a) => a.patient.user_id === patientId);
    if (params.status) items = items.filter((a) => a.status === params.status);
    items.sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at));
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/me/dialysis') {
    const activePlan =
      mockDialysisPlans.find((pl) => pl.patient_id === patientId && pl.status === 'active') ||
      mockDialysisPlans.find((pl) => pl.patient_id === patientId) ||
      null;
    const sessions = mockDialysisSessions
      .filter((s) => s.patient.user_id === patientId)
      .sort((a, b) => b.session_date.localeCompare(a.session_date));
    return {
      data: {
        plan: activePlan,
        active_plan: activePlan,
        items: sessions,
        total: sessions.length,
      },
      status: 200,
    };
  }

  if (url === '/me/prescriptions') {
    const items = mockPrescriptions.filter((rx) => rx.patient_id === patientId);
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/me/reports') {
    const items = mockReports.filter(
      (r) => r.patient.user_id === patientId && r.status === 'signed'
    );
    return { data: { items, total: items.length }, status: 200 };
  }

  const reportDetailMatch = url.match(/^\/reports\/([^/]+)$/);
  if (reportDetailMatch) {
    const report = mockReports.find((r) => r.id === reportDetailMatch[1]);
    if (!report) mockProblem(404, 'Not Found', 'Report not found.');
    return { data: { ...report }, status: 200 };
  }

  if (url === '/me/studies') {
    const items = mockStudies.filter(
      (s) => s.patient.user_id === patientId && s.status === 'reported'
    );
    return { data: { items, total: items.length }, status: 200 };
  }

  if (url === '/me/invoices') {
    const items = mockInvoices.filter((inv) => inv.patient.user_id === patientId);
    return { data: { items, total: items.length }, status: 200 };
  }

  return null;
}
const wrap = (data, message = 'OK', status_code = 200) => ({
  data: { success: true, status_code, message, data },
  status: status_code,
  statusText: message,
  headers: {},
});
// ===== FE-5 Imaging Viewer & AI CDSS Polling Simulator =====
const mockCdssJobs = new Map();

function handleImagingViewerMock(method, url, body = {}) {
  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  // 1. GET /studies/{uid}
  const studyDetailMatch = url.match(/^\/studies\/([^/]+)$/);
  if (studyDetailMatch && method === 'get') {
    const uid = decodeURIComponent(studyDetailMatch[1]);
    const study = mockStudies.find((s) => s.study_uid === uid);
    if (!study) mockProblem(404, 'Not Found', 'Imaging study not found.');

    if (currentUser?.role === 'patient') {
      if (study.patient.user_id !== currentUser.id || study.status !== 'reported') {
        mockProblem(404, 'Not Found', 'Study is not available or not yet reported.');
      }
    }

    const signedReport = mockReports.find(
      (r) => r.study_uid === uid && r.type === 'radiology' && r.status === 'signed'
    );

    return {
      data: {
        ...study,
        modality: 'CT',
        series_description: 'Abdomen/Pelvis Renal Protocol 2.0mm',
        slice_count: 64,
        has_signed_report: Boolean(signedReport),
        signed_report_id: signedReport?.id || null,
      },
      status: 200,
    };
  }

  // 2. POST /studies/{uid}/cdss (Start on first open or return saved)
  const cdssStartMatch = url.match(/^\/studies\/([^/]+)\/cdss$/);
  if (cdssStartMatch && method === 'post') {
    const uid = decodeURIComponent(cdssStartMatch[1]);
    const study = mockStudies.find((s) => s.study_uid === uid);
    if (!study) mockProblem(404, 'Not Found', 'Study not found.');

    if (mockCdssResults[uid] && mockCdssResults[uid].status !== 'failed') {
      return { data: { ...mockCdssResults[uid] }, status: 200 };
    }

    const runningRow = {
      id: Date.now(),
      study_uid: uid,
      model_version: '3d-unet-v1.2',
      status: 'running',
      stage: 'queued',
      percent: 5,
      error: null,
      started_at: new Date().toISOString(),
      finished_at: null,
      left_kidney_volume_ml: null,
      right_kidney_volume_ml: null,
      tumor_detected: null,
      tumor_volume_ml: null,
      review_status: 'pending',
      reviewed_by: null,
      reviewed_at: null,
    };
    mockCdssResults[uid] = runningRow;
    mockCdssJobs.set(uid, { startedAt: Date.now(), forceFail: false });
    return { data: { ...runningRow }, status: 202 };
  }

  // 3. GET /studies/{uid}/cdss (Polling stages once per second)
  if (cdssStartMatch && method === 'get') {
    const uid = decodeURIComponent(cdssStartMatch[1]);
    const row = mockCdssResults[uid];
    if (!row) mockProblem(404, 'Not Found', 'No AI CDSS result for this study.');

    if (row.status === 'running') {
      const job = mockCdssJobs.get(uid) || { startedAt: Date.now() };
      const elapsedSec = (Date.now() - job.startedAt) / 1000;

      if (elapsedSec < 1.5) {
        row.stage = 'queued';
        row.percent = 10;
      } else if (elapsedSec < 3.0) {
        row.stage = 'reading CT from Orthanc';
        row.percent = 25;
      } else if (elapsedSec < 4.5) {
        row.stage = 'building the volume';
        row.percent = 42;
      } else if (elapsedSec < 7.0) {
        row.stage = 'running the model';
        row.percent = Math.min(82, Math.round(45 + (elapsedSec - 4.5) * 15));
      } else if (elapsedSec < 8.5) {
        row.stage = 'computing volumes';
        row.percent = 90;
      } else if (elapsedSec < 9.5) {
        row.stage = 'saving the mask';
        row.percent = 96;
      } else {
        row.status = 'done';
        row.stage = 'done';
        row.percent = 100;
        row.finished_at = new Date().toISOString();
        row.left_kidney_volume_ml = 134.6;
        row.right_kidney_volume_ml = 128.2;
        row.tumor_detected = true;
        row.tumor_volume_ml = 2.4;
        const st = mockStudies.find((s) => s.study_uid === uid);
        if (st && st.status === 'received') st.status = 'ai_processed';
      }
    }
    return { data: { ...row }, status: 200 };
  }

  // 4. POST /studies/{uid}/cdss/rerun
  const cdssRerunMatch = url.match(/^\/studies\/([^/]+)\/cdss\/rerun$/);
  if (cdssRerunMatch && method === 'post') {
    const uid = decodeURIComponent(cdssRerunMatch[1]);
    const signedReport = mockReports.find(
      (r) => r.study_uid === uid && r.type === 'radiology' && r.status === 'signed'
    );
    if (signedReport) {
      mockProblem(409, 'Conflict', 'AI result is frozen because a signed radiology report exists.');
    }
    const row = mockCdssResults[uid];
    if (row?.status === 'running') {
      mockProblem(409, 'Conflict', 'Segmentation run is already in progress.');
    }

    const rerunRow = {
      id: Date.now(),
      study_uid: uid,
      model_version: '3d-unet-v1.2',
      status: 'running',
      stage: 'queued',
      percent: 5,
      error: null,
      started_at: new Date().toISOString(),
      finished_at: null,
      left_kidney_volume_ml: null,
      right_kidney_volume_ml: null,
      tumor_detected: null,
      tumor_volume_ml: null,
      review_status: 'pending',
      reviewed_by: null,
      reviewed_at: null,
    };
    mockCdssResults[uid] = rerunRow;
    mockCdssJobs.set(uid, { startedAt: Date.now() });
    return { data: { ...rerunRow }, status: 202 };
  }

  // 5. POST /studies/{uid}/cdss/review (Accept / Reject)
  const cdssReviewMatch = url.match(/^\/studies\/([^/]+)\/cdss\/review$/);
  if (cdssReviewMatch && method === 'post') {
    const uid = decodeURIComponent(cdssReviewMatch[1]);
    const signedReport = mockReports.find(
      (r) => r.study_uid === uid && r.type === 'radiology' && r.status === 'signed'
    );
    if (signedReport) {
      mockProblem(409, 'Conflict', 'AI review is frozen because a signed radiology report exists.');
    }
    const row = mockCdssResults[uid];
    if (!row || row.status !== 'done') {
      mockProblem(409, 'Conflict', 'Cannot review an incomplete AI result.');
    }
    if (!['accepted', 'rejected'].includes(body.decision)) {
      mockProblem(422, 'Validation Error', 'Decision must be accepted or rejected.');
    }
    row.review_status = body.decision;
    row.reviewed_by = currentUser?.id || '22222222-2222-2222-2222-222222222222';
    row.reviewed_at = new Date().toISOString();
    return { data: { ...row }, status: 200 };
  }

  return null;
}
export async function mockAdapter(config) {
  await new Promise((r) => setTimeout(r, 250));
  const method = (config.method || 'get').toLowerCase();
  const url = config.url || '';

  const [rawPath, queryString] = url.split('?');
  const cleanUrl =
    rawPath
      .replace(/^https?:\/\/[^/]+/, '')
      .replace(/^\/api(\/v\d+)?/, '')
      .replace(/\/+$/, '') || '/';

  const urlParams = queryString ? Object.fromEntries(new URLSearchParams(queryString)) : {};
  const params = { ...urlParams, ...(config.params || {}) };
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {};
  
  const nurseRes = handleNurseMock(method, cleanUrl, body, params);
  if (nurseRes) {
    return wrap(nurseRes.data, 'OK', nurseRes.status);
  }

  // Auth endpoints
  if (method === 'post' && cleanUrl.endsWith('/auth/login')) {
    const matched =
      Object.values(MOCK_USERS).find((u) => u.phone === body.phone) ||
      MOCK_USERS.admin;
    return wrap({
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      must_change_password: matched.must_change_password,
      user: matched,
    });
  }

  if (method === 'post' && cleanUrl.endsWith('/auth/change-password')) {
    return wrap({}, 'Password updated');
  }

  if (method === 'post' && cleanUrl.endsWith('/auth/logout')) {
    return wrap({}, 'Logged out');
  }

  if (method === 'get' && cleanUrl.endsWith('/auth/me')) {
    const saved = localStorage.getItem('user');
    return wrap(saved ? JSON.parse(saved) : MOCK_USERS.admin);
  }

  // Doctors picker endpoint
  if (method === 'get' && cleanUrl === '/doctors') {
    return wrap(MOCK_DOCTORS);
  }

  // Admin endpoints (FE-2)
  const adminRes = handleAdminMock(method, cleanUrl, body, params);
  if (adminRes) {
    return wrap(adminRes.data, 'OK', adminRes.status);
  }

  // Reception & Shared Chart endpoints (FE-3)
  const receptionRes = handleReceptionMock(method, cleanUrl, body, params, config.headers);
  if (receptionRes) {
    return wrap(receptionRes.data, 'OK', receptionRes.status);
  }
// Imaging Viewer & AI CDSS Polling (FE-5)
  const viewerRes = handleImagingViewerMock(method, cleanUrl, body);
  if (viewerRes) {
    return wrap(viewerRes.data, 'OK', viewerRes.status);
  }
  // Doctor Clinical endpoints (FE-4)
  const doctorRes = handleDoctorMock(method, cleanUrl, body, params);
  if (doctorRes) {
    return wrap(doctorRes.data, 'OK', doctorRes.status);
  }

  // Patient Portal endpoints (FE-7)
  const patientRes = handlePatientPortalMock(method, cleanUrl, params);
  if (patientRes) {
    return wrap(patientRes.data, 'OK', patientRes.status);
  }

  // Default empty paginated list
  return wrap({ items: [], total: 0 });
}