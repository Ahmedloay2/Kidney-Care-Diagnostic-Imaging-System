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
  const body = config.data ? JSON.parse(config.data) : {};
  const params = config.params || {};

  // Auth endpoints
  if (method === 'post' && url.endsWith('/auth/login')) {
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

  if (method === 'post' && url.endsWith('/auth/change-password')) {
    return wrap({}, 'Password updated');
  }

  if (method === 'post' && url.endsWith('/auth/logout')) {
    return wrap({}, 'Logged out');
  }

  if (method === 'get' && url.endsWith('/auth/me')) {
    const saved = localStorage.getItem('user');
    return wrap(saved ? JSON.parse(saved) : MOCK_USERS.admin);
  }

  // Shared Pickers endpoints
  if (method === 'get' && url.endsWith('/doctors')) {
    return wrap(MOCK_DOCTORS);
  }

  if (method === 'get' && url.endsWith('/patients')) {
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

  // Default empty paginated list or object for unimplemented pages
  return wrap({ items: [], total: 0 });
}