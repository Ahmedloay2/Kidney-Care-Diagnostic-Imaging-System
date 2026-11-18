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
import MainLayout from './app/MainLayout';
import LoginPage from './features/auth/pages/LoginPage';
import ChangePasswordPage from './features/auth/pages/ChangePasswordPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role, mustChangePassword } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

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

function PlaceholderPage({ title, issueCode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <span className="inline-block rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
        {issueCode}
      </span>
      <h2 className="mt-2 text-xl font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">
        This page is wired into the App Shell and ready for implementation.
      </p>
    </div>
  );
}

export default function App() {
  return (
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
            {/* Admin Routes (FE-2 - Rehab) */}
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PlaceholderPage title="Staff & Users Management" issueCode="FE-2" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stations"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PlaceholderPage title="Dialysis Stations" issueCode="FE-2" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/services"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PlaceholderPage title="Services & Price List" issueCode="FE-2" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-log"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PlaceholderPage title="System Audit Log" issueCode="FE-2" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/hl7"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <PlaceholderPage title="HL7 Message Monitor" issueCode="FE-2" />
                </ProtectedRoute>
              }
            />

            {/* Doctor Routes (FE-4 - Rehab) */}
            <Route
              path="/doctor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <PlaceholderPage title="Doctor Daily Appointments" issueCode="FE-4" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/dialysis-plans"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <PlaceholderPage title="Hemodialysis Plans" issueCode="FE-4" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor/reports"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <PlaceholderPage title="Medical & Radiology Reports" issueCode="FE-4" />
                </ProtectedRoute>
              }
            />

            {/* Nurse Routes (FE-6 - Rehab) */}
            <Route
              path="/nurse/floor-board"
              element={
                <ProtectedRoute allowedRoles={['nurse']}>
                  <PlaceholderPage title="Dialysis Floor Board" issueCode="FE-6" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/nurse/sessions"
              element={
                <ProtectedRoute allowedRoles={['nurse']}>
                  <PlaceholderPage title="Today's Dialysis Sessions" issueCode="FE-6" />
                </ProtectedRoute>
              }
            />

            {/* Receptionist Routes (FE-3 - Basma) */}
            <Route
              path="/reception/patients"
              element={
                <ProtectedRoute allowedRoles={['receptionist']}>
                  <PlaceholderPage title="Patients Directory & Registration" issueCode="FE-3" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reception/appointments"
              element={
                <ProtectedRoute allowedRoles={['receptionist']}>
                  <PlaceholderPage title="Appointments Booking & Check-In" issueCode="FE-3" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reception/billing"
              element={
                <ProtectedRoute allowedRoles={['receptionist']}>
                  <PlaceholderPage title="Billing & Invoices" issueCode="FE-3" />
                </ProtectedRoute>
              }
            />

            {/* Patient Route (FE-7 - Basma) */}
            <Route
              path="/patient/portal"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PlaceholderPage title="Patient Health Portal" issueCode="FE-7" />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}