import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import {
  AuthProvider,
  useAuth,
  ROLE_HOME_ROUTES,
} from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import MainLayout from './app/MainLayout';
import LoginPage from './features/auth/pages/LoginPage';
import ChangePasswordPage from './features/auth/pages/ChangePasswordPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role, mustChangePassword } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={ROLE_HOME_ROUTES[role] || '/login'} replace />;
  }

  return children;
}

function RootRedirect() {
  const { isAuthenticated, role, mustChangePassword } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (mustChangePassword) return <Navigate to="/change-password" replace />;
  return <Navigate to={ROLE_HOME_ROUTES[role] || '/login'} replace />;
}

function PlaceholderPage({ title, issueCode, route }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
          {issueCode}
        </span>
        <span className="font-mono text-xs text-slate-400">{route}</span>
      </div>
      <h2 className="mt-2 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">
        Route and role guard are ready. Replace PlaceholderPage with the page component.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/change-password"
              element={
                <ProtectedRoute>
                  <ChangePasswordPage />
                </ProtectedRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              {/* Admin (FE-2 - Rehab) */}
              <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><PlaceholderPage title="Staff & Users Management" issueCode="FE-2" route="/admin/users" /></ProtectedRoute>} />
              <Route path="/admin/audit-log" element={<ProtectedRoute allowedRoles={['admin']}><PlaceholderPage title="System Audit Log" issueCode="FE-2" route="/admin/audit-log" /></ProtectedRoute>} />
              <Route path="/admin/hl7" element={<ProtectedRoute allowedRoles={['admin']}><PlaceholderPage title="HL7 Interoperability Monitor" issueCode="FE-2" route="/admin/hl7" /></ProtectedRoute>} />
              <Route path="/billing/services" element={<ProtectedRoute allowedRoles={['admin']}><PlaceholderPage title="Services & Price List" issueCode="FE-2" route="/billing/services" /></ProtectedRoute>} />
              <Route path="/stations" element={<ProtectedRoute allowedRoles={['admin', 'doctor', 'nurse', 'receptionist']}><PlaceholderPage title="Dialysis Stations" issueCode="FE-2" route="/stations" /></ProtectedRoute>} />

              {/* Patients (FE-3 - Basma) */}
              <Route path="/patients" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor', 'nurse']}><PlaceholderPage title="Patients Directory" issueCode="FE-3" route="/patients" /></ProtectedRoute>} />
              <Route path="/patients/new" element={<ProtectedRoute allowedRoles={['receptionist']}><PlaceholderPage title="Register New Patient" issueCode="FE-3" route="/patients/new" /></ProtectedRoute>} />
              <Route path="/patients/:userId" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor', 'nurse']}><PlaceholderPage title="One-Page Patient Chart" issueCode="FE-3" route="/patients/:userId" /></ProtectedRoute>} />
              <Route path="/patients/:userId/edit" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor']}><PlaceholderPage title="Edit Patient Demographics" issueCode="FE-3" route="/patients/:userId/edit" /></ProtectedRoute>} />

              {/* Appointments & Clinical (FE-3 Reception / FE-4 Doctor) */}
              <Route path="/appointments" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor']}><PlaceholderPage title="Daily Appointments" issueCode="FE-3 / FE-4" route="/appointments" /></ProtectedRoute>} />
              <Route path="/appointments/new" element={<ProtectedRoute allowedRoles={['receptionist']}><PlaceholderPage title="Book Appointment" issueCode="FE-3" route="/appointments/new" /></ProtectedRoute>} />
              <Route path="/appointments/:id" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor']}><PlaceholderPage title="Appointment Details" issueCode="FE-3 / FE-4" route="/appointments/:id" /></ProtectedRoute>} />
              <Route path="/appointments/:id/examination" element={<ProtectedRoute allowedRoles={['doctor']}><PlaceholderPage title="Patient Examination & Prescriptions" issueCode="FE-4" route="/appointments/:id/examination" /></ProtectedRoute>} />

              {/* Hemodialysis (FE-4 Doctor / FE-6 Nurse) */}
              <Route path="/dialysis/plans" element={<ProtectedRoute allowedRoles={['doctor', 'nurse', 'receptionist']}><PlaceholderPage title="Dialysis Plans" issueCode="FE-4" route="/dialysis/plans" /></ProtectedRoute>} />
              <Route path="/dialysis/plans/new" element={<ProtectedRoute allowedRoles={['doctor']}><PlaceholderPage title="Create Dialysis Plan" issueCode="FE-4" route="/dialysis/plans/new" /></ProtectedRoute>} />
              <Route path="/dialysis/plans/:id" element={<ProtectedRoute allowedRoles={['doctor', 'nurse']}><PlaceholderPage title="Dialysis Plan & Sessions" issueCode="FE-4" route="/dialysis/plans/:id" /></ProtectedRoute>} />
              <Route path="/dialysis/today" element={<ProtectedRoute allowedRoles={['nurse']}><PlaceholderPage title="Nurse Today's Sessions" issueCode="FE-6" route="/dialysis/today" /></ProtectedRoute>} />
              <Route path="/dialysis/sessions/:id" element={<ProtectedRoute allowedRoles={['nurse']}><PlaceholderPage title="Run Dialysis Session" issueCode="FE-6" route="/dialysis/sessions/:id" /></ProtectedRoute>} />
              <Route path="/dialysis/floor-board" element={<ProtectedRoute allowedRoles={['admin', 'doctor', 'nurse', 'receptionist']}><PlaceholderPage title="Dialysis Unit Floor Board" issueCode="FE-6" route="/dialysis/floor-board" /></ProtectedRoute>} />

              {/* Imaging & AI (FE-5) */}
              <Route path="/studies" element={<ProtectedRoute allowedRoles={['doctor', 'receptionist']}><PlaceholderPage title="CT Imaging Studies" issueCode="FE-5" route="/studies" /></ProtectedRoute>} />
              <Route path="/studies/upload" element={<ProtectedRoute allowedRoles={['doctor', 'receptionist']}><PlaceholderPage title="Upload DICOM Study" issueCode="FE-5" route="/studies/upload" /></ProtectedRoute>} />
              <Route path="/studies/:uid/viewer" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><PlaceholderPage title="Cornerstone3D Viewer & AI CDSS" issueCode="FE-5" route="/studies/:uid/viewer" /></ProtectedRoute>} />

              {/* Reports (FE-4 - Rehab) */}
              <Route path="/reports" element={<ProtectedRoute allowedRoles={['doctor']}><PlaceholderPage title="Medical Reports" issueCode="FE-4" route="/reports" /></ProtectedRoute>} />
              <Route path="/reports/new" element={<ProtectedRoute allowedRoles={['doctor']}><PlaceholderPage title="Create Draft Report" issueCode="FE-4" route="/reports/new" /></ProtectedRoute>} />
              <Route path="/reports/:id" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><PlaceholderPage title="Report Editor & Viewer" issueCode="FE-4" route="/reports/:id" /></ProtectedRoute>} />

              {/* Billing (FE-3 - Basma) */}
              <Route path="/billing/invoices" element={<ProtectedRoute allowedRoles={['receptionist', 'admin']}><PlaceholderPage title="Invoices List" issueCode="FE-3" route="/billing/invoices" /></ProtectedRoute>} />
              <Route path="/billing/invoices/new" element={<ProtectedRoute allowedRoles={['receptionist']}><PlaceholderPage title="Generate Invoice" issueCode="FE-3" route="/billing/invoices/new" /></ProtectedRoute>} />
              <Route path="/billing/invoices/:number" element={<ProtectedRoute allowedRoles={['receptionist', 'admin', 'patient']}><PlaceholderPage title="Invoice Details & Payment" issueCode="FE-3" route="/billing/invoices/:number" /></ProtectedRoute>} />

              {/* Patient Portal (FE-7 - Basma) */}
              <Route path="/me" element={<ProtectedRoute allowedRoles={['patient']}><PlaceholderPage title="Patient Home Portal" issueCode="FE-7" route="/me" /></ProtectedRoute>} />
              <Route path="/me/appointments" element={<ProtectedRoute allowedRoles={['patient']}><PlaceholderPage title="My Appointments" issueCode="FE-7" route="/me/appointments" /></ProtectedRoute>} />
              <Route path="/me/reports" element={<ProtectedRoute allowedRoles={['patient']}><PlaceholderPage title="My Signed Reports" issueCode="FE-7" route="/me/reports" /></ProtectedRoute>} />
              <Route path="/me/scans" element={<ProtectedRoute allowedRoles={['patient']}><PlaceholderPage title="My CT Scans" issueCode="FE-7" route="/me/scans" /></ProtectedRoute>} />
              <Route path="/me/invoices" element={<ProtectedRoute allowedRoles={['patient']}><PlaceholderPage title="My Invoices" issueCode="FE-7" route="/me/invoices" /></ProtectedRoute>} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}