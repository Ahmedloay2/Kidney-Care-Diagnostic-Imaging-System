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
import UsersPage from './features/admin/pages/UsersPage';
import AuditLogPage from './features/admin/pages/AuditLogPage';
import StationsPage from './features/admin/pages/StationsPage';
import ServicesPriceListPage from './features/admin/pages/ServicesPriceListPage';
import Hl7MonitorPage from './features/admin/pages/Hl7MonitorPage';

// FE-3 Pages (Reception & Shared Chart)
import PatientsListPage from './features/patient/pages/PatientsListPage';
import PatientCreatePage from './features/patient/pages/PatientCreatePage';
import PatientChartPage from './features/patient/pages/PatientChartPage';
import PatientEditPage from './features/patient/pages/PatientEditPage';
import AppointmentsListPage from './features/appointment/pages/AppointmentsListPage';
import AppointmentCreatePage from './features/appointment/pages/AppointmentCreatePage';
import AppointmentDetailPage from './features/appointment/pages/AppointmentDetailPage';
import StudiesListPage from './features/imaging/pages/StudiesListPage';
import InvoicesListPage from './features/billing/pages/InvoicesListPage';
import InvoiceCreatePage from './features/billing/pages/InvoiceCreatePage';
import InvoiceDetailPage from './features/billing/pages/InvoiceDetailPage';
import FloorBoardPage from './features/dialysis/pages/FloorBoardPage';

// FE-7 Pages (Patient Portal - Basma)
import PatientDashboardPage from './features/patient-portal/pages/PatientDashboardPage';
import MyAppointmentsPage from './features/patient-portal/pages/MyAppointmentsPage';
import MyDialysisPage from './features/patient-portal/pages/MyDialysisPage';
import MyPrescriptionsPage from './features/patient-portal/pages/MyPrescriptionsPage';
import MyReportsPage from './features/patient-portal/pages/MyReportsPage';
import PatientReportDetailPage from './features/patient-portal/pages/PatientReportDetailPage';
import MyScansPage from './features/patient-portal/pages/MyScansPage';
import MyInvoicesPage from './features/patient-portal/pages/MyInvoicesPage';

// FE-4 Pages (Doctor Clinical Work)
import DoctorAppointmentsPage from './features/doctor/pages/DoctorAppointmentsPage';
import ExaminationPage from './features/doctor/pages/ExaminationPage';
import EditPatientClinicalPage from './features/doctor/pages/EditPatientClinicalPage';
import DoctorPrescriptionsPage from './features/doctor/pages/DoctorPrescriptionsPage';
import DoctorPatientChartPage from './features/doctor/pages/DoctorPatientChartPage';
import DialysisPlansPage from './features/doctor/pages/DialysisPlansPage';
import DialysisPlanNewPage from './features/doctor/pages/DialysisPlanNewPage';
import DialysisPlanDetailPage from './features/doctor/pages/DialysisPlanDetailPage';
import DialysisSessionViewPage from './features/doctor/pages/DialysisSessionViewPage';
import ReportsListPage from './features/doctor/pages/ReportsListPage';
import ReportNewPage from './features/doctor/pages/ReportNewPage';
import ReportDetailPage from './features/doctor/pages/ReportDetailPage';
import DoctorStudiesPage from './features/doctor/pages/DoctorStudiesPage';

// FE-6 Pages (Nurse Dialysis Floor Work) - فكّي الكومنت لما رحاب تعمل الملفات
// import NurseTodayWorklistPage from './features/nurse/pages/NurseTodayWorklistPage';
// import NurseDialysisSessionPage from './features/nurse/pages/NurseDialysisSessionPage';
// import NurseDialysisPlansPage from './features/nurse/pages/NurseDialysisPlansPage';
// import NurseDialysisPlanDetailPage from './features/nurse/pages/NurseDialysisPlanDetailPage';
// import NursePatientChartPage from './features/nurse/pages/NursePatientChartPage';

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

function RoleSwitch({ map, fallback = null }) {
  const { role } = useAuth();
  return map[role] || fallback;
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

function ReportDetailGate() {
  const { role } = useAuth();
  if (role === 'patient') {
    return <PatientReportDetailPage />;
  }
  return (
    <PlaceholderPage
      title="Report Editor & Viewer"
      issueCode="FE-4"
      route="/reports/:id"
    />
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
              <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><UsersPage /></ProtectedRoute>} />
              <Route path="/admin/audit-log" element={<ProtectedRoute allowedRoles={['admin']}><AuditLogPage /></ProtectedRoute>} />
              <Route path="/admin/hl7" element={<ProtectedRoute allowedRoles={['admin']}><Hl7MonitorPage /></ProtectedRoute>} />
              <Route path="/billing/services" element={<ProtectedRoute allowedRoles={['admin']}><ServicesPriceListPage /></ProtectedRoute>} />
              <Route path="/stations" element={<ProtectedRoute allowedRoles={['admin', 'doctor', 'nurse', 'receptionist']}><StationsPage /></ProtectedRoute>} />

              {/* Patients (FE-3 Receptionist / FE-4 Doctor / FE-6 Nurse) */}
              <Route path="/patients" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor', 'nurse']}><PatientsListPage /></ProtectedRoute>} />
              <Route path="/patients/new" element={<ProtectedRoute allowedRoles={['receptionist']}><PatientCreatePage /></ProtectedRoute>} />
              <Route
                path="/patients/:userId"
                element={
                  <ProtectedRoute allowedRoles={['receptionist', 'doctor', 'nurse']}>
                    <RoleSwitch
                      map={{
                        doctor: <DoctorPatientChartPage />,
                        nurse: <PatientChartPage />,
                        receptionist: <PatientChartPage />,
                      }}
                      fallback={<PatientChartPage />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/patients/:userId/edit"
                element={
                  <ProtectedRoute allowedRoles={['receptionist', 'doctor']}>
                    <RoleSwitch
                      map={{
                        doctor: <EditPatientClinicalPage />,
                        receptionist: <PatientEditPage />,
                      }}
                      fallback={<PatientEditPage />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="/patients/:userId/prescriptions" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPrescriptionsPage /></ProtectedRoute>} />
              <Route path="/prescriptions" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPrescriptionsPage /></ProtectedRoute>} />

              {/* Appointments & Clinical (FE-3 Reception / FE-4 Doctor) */}
              <Route
                path="/appointments"
                element={
                  <ProtectedRoute allowedRoles={['receptionist', 'doctor']}>
                    <RoleSwitch
                      map={{
                        doctor: <DoctorAppointmentsPage />,
                        receptionist: <AppointmentsListPage />,
                      }}
                      fallback={<AppointmentsListPage />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="/appointments/new" element={<ProtectedRoute allowedRoles={['receptionist']}><AppointmentCreatePage /></ProtectedRoute>} />
              <Route path="/appointments/:id" element={<ProtectedRoute allowedRoles={['receptionist', 'doctor']}><AppointmentDetailPage /></ProtectedRoute>} />
              <Route path="/appointments/:id/examination" element={<ProtectedRoute allowedRoles={['doctor']}><ExaminationPage /></ProtectedRoute>} />

              {/* Hemodialysis (FE-4 Doctor / FE-6 Nurse / FE-3 Floor Board) */}
              <Route
                path="/dialysis/plans"
                element={
                  <ProtectedRoute allowedRoles={['doctor', 'nurse', 'receptionist']}>
                    <RoleSwitch
                      map={{
                        doctor: <DialysisPlansPage />,
                        nurse: <PlaceholderPage title="Dialysis Plans (Read-Only)" issueCode="FE-6" route="/dialysis/plans" />,
                        receptionist: <PlaceholderPage title="Dialysis Plans" issueCode="FE-4" route="/dialysis/plans" />,
                      }}
                      fallback={<PlaceholderPage title="Dialysis Plans" issueCode="FE-4" route="/dialysis/plans" />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="/dialysis/plans/new" element={<ProtectedRoute allowedRoles={['doctor']}><DialysisPlanNewPage /></ProtectedRoute>} />
              <Route
                path="/dialysis/plans/:id"
                element={
                  <ProtectedRoute allowedRoles={['doctor', 'nurse']}>
                    <RoleSwitch
                      map={{
                        doctor: <DialysisPlanDetailPage />,
                        nurse: <PlaceholderPage title="Dialysis Plan & Sessions" issueCode="FE-6" route="/dialysis/plans/:id" />,
                      }}
                      fallback={<PlaceholderPage title="Dialysis Plan & Sessions" issueCode="FE-6" route="/dialysis/plans/:id" />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dialysis/today"
                element={
                  <ProtectedRoute allowedRoles={['nurse']}>
                    <PlaceholderPage title="Nurse Today's Sessions" issueCode="FE-6" route="/dialysis/today" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dialysis/sessions/:id"
                element={
                  <ProtectedRoute allowedRoles={['nurse', 'doctor']}>
                    <RoleSwitch
                      map={{
                        nurse: <PlaceholderPage title="Run Dialysis Session" issueCode="FE-6" route="/dialysis/sessions/:id" />,
                        doctor: <DialysisSessionViewPage />,
                      }}
                      fallback={<DialysisSessionViewPage />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="/dialysis/floor-board" element={<ProtectedRoute allowedRoles={['admin', 'doctor', 'nurse', 'receptionist']}><FloorBoardPage /></ProtectedRoute>} />

              {/* Imaging & AI (FE-3 Receptionist / FE-4 Doctor / FE-5 Viewer) */}
              <Route
                path="/studies"
                element={
                  <ProtectedRoute allowedRoles={['doctor', 'receptionist']}>
                    <RoleSwitch
                      map={{
                        doctor: <DoctorStudiesPage />,
                        receptionist: <StudiesListPage />,
                      }}
                      fallback={<StudiesListPage />}
                    />
                  </ProtectedRoute>
                }
              />
              <Route path="/studies/upload" element={<ProtectedRoute allowedRoles={['doctor', 'receptionist']}><PlaceholderPage title="Upload DICOM Study" issueCode="FE-5" route="/studies/upload" /></ProtectedRoute>} />
              <Route path="/studies/:uid/viewer" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><PlaceholderPage title="Cornerstone3D Viewer & AI CDSS" issueCode="FE-5" route="/studies/:uid/viewer" /></ProtectedRoute>} />

              {/* Reports (FE-4 - Rehab) */}
              <Route path="/reports" element={<ProtectedRoute allowedRoles={['doctor']}><ReportsListPage /></ProtectedRoute>} />
              <Route path="/reports/new" element={<ProtectedRoute allowedRoles={['doctor']}><ReportNewPage /></ProtectedRoute>} />
              <Route path="/reports/:id" element={<ProtectedRoute allowedRoles={['doctor', 'patient']}><ReportDetailPage /></ProtectedRoute>} />

              {/* Billing (FE-3 - Basma) */}
              <Route path="/billing/invoices" element={<ProtectedRoute allowedRoles={['receptionist', 'admin']}><InvoicesListPage /></ProtectedRoute>} />
              <Route path="/billing/invoices/new" element={<ProtectedRoute allowedRoles={['receptionist']}><InvoiceCreatePage /></ProtectedRoute>} />
              <Route path="/billing/invoices/:number" element={<ProtectedRoute allowedRoles={['receptionist', 'admin', 'patient']}><InvoiceDetailPage /></ProtectedRoute>} />

              {/* Patient Portal (FE-7 - Basma) */}
              <Route path="/me" element={<ProtectedRoute allowedRoles={['patient']}><PatientDashboardPage /></ProtectedRoute>} />
              <Route path="/me/appointments" element={<ProtectedRoute allowedRoles={['patient']}><MyAppointmentsPage /></ProtectedRoute>} />
              <Route path="/me/dialysis" element={<ProtectedRoute allowedRoles={['patient']}><MyDialysisPage /></ProtectedRoute>} />
              <Route path="/me/prescriptions" element={<ProtectedRoute allowedRoles={['patient']}><MyPrescriptionsPage /></ProtectedRoute>} />
              <Route path="/me/reports" element={<ProtectedRoute allowedRoles={['patient']}><MyReportsPage /></ProtectedRoute>} />
              <Route path="/me/scans" element={<ProtectedRoute allowedRoles={['patient']}><MyScansPage /></ProtectedRoute>} />
              <Route path="/me/invoices" element={<ProtectedRoute allowedRoles={['patient']}><MyInvoicesPage /></ProtectedRoute>} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}