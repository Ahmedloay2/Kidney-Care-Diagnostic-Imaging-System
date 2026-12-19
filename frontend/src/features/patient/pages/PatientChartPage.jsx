import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  KeyRound,
  UserX,
  UserCheck,
  AlertOctagon,
  CalendarPlus,
  Receipt,
  Activity,
} from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import { calculateAge } from '../../../shared/utils/egyptianNationalId';

// Role-based tab definitions: Reception sees only operational tabs; FE-4 / FE-6 plug in for Doctor/Nurse
const ROLE_TABS = {
  receptionist: [
    { id: 'appointments', label: 'Appointments' },
    { id: 'studies', label: 'Study Status' },
    { id: 'invoices', label: 'Invoices' },
  ],
  doctor: [
    { id: 'appointments', label: 'Appointments' },
    { id: 'clinical', label: 'Clinical & Prescriptions' },
    { id: 'dialysis', label: 'Dialysis Plan' },
    { id: 'studies', label: 'CT Studies & Reports' },
  ],
  nurse: [
    { id: 'dialysis', label: 'Dialysis Sessions' },
    { id: 'prescriptions', label: 'Prescriptions (Read-Only)' },
  ],
};

export default function PatientChartPage() {
  const { userId } = useParams();
  const { role } = useAuth();
  const toast = useToast();

  const availableTabs = ROLE_TABS[role] || ROLE_TABS.receptionist;
  const [activeTab, setActiveTab] = useState(availableTabs[0]?.id || 'appointments');

  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionDialog, setActionDialog] = useState(null); // 'reset-password' | 'deactivate' | 'reactivate'
  const [actionLoading, setActionLoading] = useState(false);
  const [blockingReasons, setBlockingReasons] = useState([]);

  const loadChart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/patients/${userId}/chart`);
      setChart(res.data);
    } catch {
      setChart(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadChart();
  }, [loadChart]);

  useEffect(() => {
    if (!availableTabs.some((t) => t.id === activeTab)) {
      setActiveTab(availableTabs[0]?.id || 'appointments');
    }
  }, [availableTabs, activeTab]);

  const handleConfirmAction = async () => {
    if (!actionDialog) return;
    setActionLoading(true);
    setBlockingReasons([]);
    try {
      await api.post(`/patients/${userId}/${actionDialog}`);
      const msgs = {
        'reset-password': 'Patient password reset to default (must change on next login).',
        deactivate: 'Patient account deactivated.',
        reactivate: 'Patient account reactivated.',
      };
      toast.success(msgs[actionDialog]);
      setActionDialog(null);
      await loadChart();
    } catch (err) {
      const data = err.response?.data;
      if (data?.blocking_reasons?.length) {
        setBlockingReasons(data.blocking_reasons);
      }
      toast.error(data?.detail || 'Action could not be completed.');
      setActionDialog(null);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading patient chart...</div>;
  }

  if (!chart?.patient) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-semibold text-slate-800">Patient record not found.</p>
        <Link to="/patients" className="mt-3 inline-block text-sm text-teal-700 underline">
          Return to Patients Directory
        </Link>
      </div>
    );
  }

  const { patient, active_plan, auto_stop_banner, appointments = [], studies = [], invoices = [] } = chart;
  const age = calculateAge(patient.date_of_birth);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patients</span>
        </Link>
      </div>

      {/* Auto-Stop Banner */}
      {auto_stop_banner?.triggered && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-900 shadow-sm">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="text-sm font-bold">Dialysis Plan Auto-Stopped</p>
            <p className="mt-0.5 text-xs text-rose-800">
              {auto_stop_banner.message ||
                'This patient’s dialysis plan was automatically stopped after 3 consecutive missed sessions.'}
            </p>
          </div>
        </div>
      )}

      {/* Deactivation Blocking Reasons Alert */}
      {blockingReasons.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-bold">Account Deactivation Blocked:</p>
          <ul className="mt-1 list-inside list-disc text-xs">
            {blockingReasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Shared Chart Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{patient.full_name}</h1>
              <StatusBadge status={patient.is_active ? 'active' : 'stopped'} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                Infection: <StatusBadge status={patient.infection_status} />
              </span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
              <span>
                <strong>National ID:</strong>{' '}
                <span className="font-mono">{patient.national_id}</span>
              </span>
              <span>
                <strong>Age / Gender:</strong>{' '}
                <span className="capitalize">
                  {age !== null ? `${age} yrs` : '—'} ({patient.gender})
                </span>
              </span>
              <span>
                <strong>DOB:</strong> <span className="font-mono">{patient.date_of_birth}</span>
              </span>
              <span>
                <strong>Phone:</strong> <span className="font-mono">{patient.phone}</span>
              </span>
              <span>
                <strong>Insurance:</strong> {patient.insurance_provider || 'Self-pay'}
              </span>
              {patient.vascular_access && (
                <span>
                  <strong>Access:</strong> {patient.vascular_access}
                </span>
              )}
            </div>

            {/* Active Plan Summary Pill */}
            <div className="pt-1">
              {active_plan ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-900">
                  <Activity className="h-4 w-4 text-teal-600" />
                  <span>
                    Active Dialysis Plan: <strong>{active_plan.day_pattern}</strong> ·{' '}
                    <span className="capitalize">{active_plan.shift}</span> shift
                  </span>
                </div>
              ) : (
                <span className="inline-block rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  No active dialysis plan
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {(role === 'receptionist' || role === 'doctor') && (
              <Link
                to={`/patients/${userId}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Info</span>
              </Link>
            )}

            {role === 'receptionist' && (
              <>
                <button
                  type="button"
                  onClick={() => setActionDialog('reset-password')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Reset Password</span>
                </button>

                {patient.is_active ? (
                  <button
                    type="button"
                    onClick={() => setActionDialog('deactivate')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    <span>Deactivate</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActionDialog('reactivate')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Reactivate</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Role-Based Tabs Navigation */}
      <div className="border-b border-slate-200">
        <nav className="-mb-px flex gap-6 overflow-x-auto">
          {availableTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition ${
                  active
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'appointments' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Patient Appointments</h2>
            {role === 'receptionist' && patient.is_active && (
              <Link
                to={`/appointments/new?patientId=${userId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Book Appointment</span>
              </Link>
            )}
          </div>

          {appointments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No appointments recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((appt) => (
                    <tr key={appt.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">
                        {appt.scheduled_at.replace('T', ' ').slice(0, 16)}
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-800">
                        {appt.type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{appt.doctor?.full_name}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/appointments/${appt.id}`}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'studies' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Imaging Studies (Status)</h2>
              <p className="text-xs text-slate-500">
                Operational study tracking only. Clinical findings and DICOM images are restricted to physicians.
              </p>
            </div>
          </div>

          {studies.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No CT studies linked to this patient.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Study UID</th>
                    <th className="px-4 py-3">Study Date</th>
                    <th className="px-4 py-3">Processing Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studies.map((st) => (
                    <tr key={st.study_uid}>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">{st.study_uid}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{st.study_date}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={st.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Billing &amp; Invoices</h2>
            {role === 'receptionist' && (
              <Link
                to={`/billing/invoices/new?patientId=${userId}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>Generate Invoice</span>
              </Link>
            )}
          </div>

          {invoices.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No invoices issued for this patient.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Issued Date</th>
                    <th className="px-4 py-3">Total (EGP)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.invoice_number} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {inv.invoice_number}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {inv.issued_at.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {Number(inv.total_egp).toLocaleString()} EGP
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/billing/invoices/${inv.invoice_number}`}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          View Invoice
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Plug-in slots for FE-4 (Doctor) and FE-6 (Nurse) */}
      {(activeTab === 'clinical' || activeTab === 'dialysis' || activeTab === 'prescriptions') && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Clinical Module Slot ({activeTab.toUpperCase()})
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Reserved for FE-4 (Doctor Clinical &amp; Plans) and FE-6 (Nurse Dialysis Sessions).
          </p>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmDialog
        open={Boolean(actionDialog)}
        loading={actionLoading}
        variant={actionDialog === 'reactivate' ? 'primary' : 'danger'}
        title={
          actionDialog === 'reset-password'
            ? 'Reset Patient Password?'
            : actionDialog === 'deactivate'
            ? 'Deactivate Patient Account?'
            : 'Reactivate Patient Account?'
        }
        message={
          actionDialog === 'reset-password'
            ? `This will reset ${patient.full_name}'s password to the clinic default and require a password change on next login.`
            : actionDialog === 'deactivate'
            ? `Deactivating ${patient.full_name} will revoke portal access. Blocked if the patient has an active dialysis plan or open appointments.`
            : `Restore portal and clinic booking access for ${patient.full_name}?`
        }
        confirmLabel={
          actionDialog === 'reset-password'
            ? 'Reset Password'
            : actionDialog === 'deactivate'
            ? 'Deactivate'
            : 'Reactivate'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setActionDialog(null)}
      />
    </div>
  );
}