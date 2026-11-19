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
    must_change_password: false,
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

const mockProblem = (status, title, detail, extra = {}) => {
  const err = new Error(detail);
  err.response = { status, data: { status, title, detail, ...extra } };
  throw err;
};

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

const wrap = (data, message = 'OK', status_code = 200) => ({
  data: { success: true, status_code, message, data },
  status: status_code,
  statusText: message,
  headers: {},
});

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

  // Shared Pickers endpoints
  if (method === 'get' && cleanUrl.endsWith('/doctors')) {
    return wrap(MOCK_DOCTORS);
  }

  if (method === 'get' && cleanUrl.endsWith('/patients')) {
    const q = (params.q || '').trim().toLowerCase();
    const filtered = q
      ? MOCK_PATIENTS.filter(
          (p) =>
            p.full_name.toLowerCase().includes(q) ||
            p.national_id.includes(q) ||
            p.phone.includes(q)
        )
      : MOCK_PATIENTS;
    return wrap({ items: filtered, total: filtered.length });
  }

  // Admin endpoints (FE-2)
  const adminRes = handleAdminMock(method, cleanUrl, body, params);
  if (adminRes) {
    return wrap(adminRes.data, 'OK', adminRes.status);
  }

  // Default empty paginated list or object for unimplemented pages
  return wrap({ items: [], total: 0 });
}