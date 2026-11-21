import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  HeartPulse,
  FileText,
  Activity,
  CreditCard,
  Pill,
  AlertTriangle,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  patientPortalApi,
  formatCairoDate,
  formatCairoDateTime,
} from '../services/patientPortalApi';

function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const styles = {
    booked: 'bg-sky-50 text-sky-700 border-sky-200',
    checked_in: 'bg-amber-50 text-amber-700 border-amber-200',
    scheduled: 'bg-teal-50 text-teal-700 border-teal-200',
    in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    missed: 'bg-rose-50 text-rose-700 border-rose-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    no_show: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[normalized] || 'bg-slate-50 text-slate-700 border-slate-200'
      }`}
    >
      {normalized.replace('_', ' ') || '—'}
    </span>
  );
}

function formatDoctorName(appt) {
  const rawName =
    appt.doctor?.full_name || appt.doctor_name || 'Assigned Nephrologist';
  return /^dr\.?\s/i.test(rawName) ? rawName : `Dr. ${rawName}`;
}

export default function PatientDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [chart, setChart] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [dialysisSessions, setDialysisSessions] = useState([]);
  const [counts, setCounts] = useState({
    reports: 0,
    scans: 0,
    invoices: 0,
    prescriptions: 0,
  });

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [
          profileRes,
          chartRes,
          apptsRes,
          dialysisRes,
          reportsRes,
          scansRes,
          invoicesRes,
          rxRes,
        ] = await Promise.allSettled([
          user?.id ? patientPortalApi.getMyProfile(user.id) : Promise.resolve(null),
          user?.id ? patientPortalApi.getMyChart(user.id) : Promise.resolve(null),
          patientPortalApi.getMyAppointments({ page: 1, page_size: 50 }),
          patientPortalApi.getMyDialysis({ page: 1, page_size: 50 }),
          patientPortalApi.getMyReports({ page: 1, page_size: 20 }),
          patientPortalApi.getMyStudies({ page: 1, page_size: 20 }),
          patientPortalApi.getMyInvoices({ page: 1, page_size: 20 }),
          patientPortalApi.getMyPrescriptions({ page: 1, page_size: 20 }),
        ]);

        if (!active) return;

        if (profileRes.status === 'fulfilled') setProfile(profileRes.value);
        if (chartRes.status === 'fulfilled') setChart(chartRes.value);

        const apptItems =
          apptsRes.status === 'fulfilled' ? apptsRes.value.items : [];
        const sessionItems =
          dialysisRes.status === 'fulfilled' ? dialysisRes.value.items : [];

        const upcomingAppts = apptItems
          .filter((a) =>
            ['booked', 'checked_in'].includes(String(a.status).toLowerCase())
          )
          .sort(
            (a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)
          );

        const nextSessions = sessionItems
          .filter((s) =>
            ['scheduled', 'in_progress'].includes(String(s.status).toLowerCase())
          )
          .sort(
            (a, b) => new Date(a.session_date) - new Date(b.session_date)
          );

        setAppointments(upcomingAppts.slice(0, 5));
        setDialysisSessions(nextSessions.slice(0, 5));
        setCounts({
          reports: reportsRes.status === 'fulfilled' ? reportsRes.value.total : 0,
          scans: scansRes.status === 'fulfilled' ? scansRes.value.total : 0,
          invoices: invoicesRes.status === 'fulfilled' ? invoicesRes.value.total : 0,
          prescriptions: rxRes.status === 'fulfilled' ? rxRes.value.total : 0,
        });

        if (
          apptsRes.status === 'rejected' &&
          dialysisRes.status === 'rejected'
        ) {
          setError(apptsRes.reason?.message || 'Unable to load portal summary.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const autoStopBanner =
    chart?.auto_stop_banner ||
    chart?.dialysis_auto_stopped ||
    chart?.plan?.status === 'stopped';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-600">
            <ShieldCheck className="h-4 w-4" />
            <span>Patient Read-Only Portal</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome, {profile?.full_name || user?.full_name || 'Patient'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View your upcoming clinic appointments, hemodialysis schedule, prescriptions, signed medical reports, reported CT scans, and invoices.
          </p>
        </div>

        {profile && (
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-xs">
            <div>
              <span className="text-slate-400">National ID</span>
              <p className="font-mono font-semibold text-slate-700">
                {profile.national_id || '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Vascular Access</span>
              <p className="font-semibold text-slate-700">
                {profile.vascular_access || 'Not set'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Gender / DOB</span>
              <p className="font-medium capitalize text-slate-700">
                {profile.gender || '—'} · {formatCairoDate(profile.date_of_birth)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Insurance</span>
              <p className="font-medium text-slate-700">
                {profile.insurance_provider || 'Self-pay / None'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Auto-stop Dialysis Banner if triggered */}
      {autoStopBanner && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 shadow-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p className="font-semibold">Hemodialysis Plan Notice</p>
            <p className="mt-0.5 text-amber-800">
              {typeof autoStopBanner === 'string'
                ? autoStopBanner
                : autoStopBanner?.message ||
                  'Your hemodialysis plan is currently stopped. Please contact the clinic reception or your nephrologist for review.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Quick Navigation Summary Cards (Links only — zero action buttons) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link
          to="/me/prescriptions"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-teal-50 p-2 text-teal-600">
              <Pill className="h-5 w-5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : counts.prescriptions}
          </p>
          <p className="text-xs font-medium text-slate-500">Prescriptions</p>
        </Link>

        <Link
          to="/me/reports"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <FileText className="h-5 w-5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : counts.reports}
          </p>
          <p className="text-xs font-medium text-slate-500">Signed Reports</p>
        </Link>

        <Link
          to="/me/scans"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Activity className="h-5 w-5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : counts.scans}
          </p>
          <p className="text-xs font-medium text-slate-500">Reported CT Scans</p>
        </Link>

        <Link
          to="/me/invoices"
          className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300"
        >
          <div className="flex items-center justify-between">
            <span className="rounded-lg bg-violet-50 p-2 text-violet-600">
              <CreditCard className="h-5 w-5" />
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-teal-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : counts.invoices}
          </p>
          <p className="text-xs font-medium text-slate-500">Billing Invoices</p>
        </Link>
      </div>

      {/* Primary Dashboard Sections: Upcoming Appointments & Next Dialysis Sessions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming Appointments */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Upcoming Appointments
              </h2>
            </div>
            <Link
              to="/me/appointments"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              View all &rarr;
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading upcoming appointments...
            </p>
          ) : appointments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No upcoming appointments scheduled.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {appointments.map((appt) => (
                <li
                  key={appt.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {appt.type === 'ct_read'
                        ? 'CT Scan Reading'
                        : 'Nephrology Consultation'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDoctorName(appt)} ·{' '}
                      {formatCairoDateTime(appt.scheduled_at)}
                    </p>
                  </div>
                  <StatusBadge status={appt.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Next Dialysis Sessions */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <HeartPulse className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">
                Next Dialysis Sessions
              </h2>
            </div>
            <Link
              to="/me/dialysis"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              View schedule &rarr;
            </Link>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading dialysis sessions...
            </p>
          ) : dialysisSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No upcoming hemodialysis sessions scheduled.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {dialysisSessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {formatCairoDate(session.session_date)} ·{' '}
                      <span className="capitalize">{session.shift} Shift</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Station:{' '}
                      <span className="font-mono font-medium text-slate-700">
                        {session.station?.code || session.station_code || 'Assigned at check-in'}
                      </span>
                    </p>
                  </div>
                  <StatusBadge status={session.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}