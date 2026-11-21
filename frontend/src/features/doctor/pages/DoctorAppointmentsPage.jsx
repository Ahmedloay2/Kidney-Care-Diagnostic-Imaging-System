import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Stethoscope, FileText, User } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { doctorApi, formatCairoDateTime } from '../services/doctorApi';

const STATUS_BADGE = {
  booked: 'bg-sky-50 text-sky-700 border-sky-200',
  checked_in: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  no_show: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function DoctorAppointmentsPage() {
  const { user } = useAuth();
  const todayCairo = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const [date, setDate] = useState(todayCairo);
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    doctorApi
      .getAppointments({
        date,
        status,
        doctor: user?.id,
        page_size: 100,
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.items || [];
        setItems(list);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date, status, user?.id]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">My Daily Appointments</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Your scheduled consultations and CT read visits. Open checked-in consultations to record findings and prescriptions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/prescriptions"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Prescriptions
          </Link>
          <Link
            to="/reports/new"
            className="rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            + New Report
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Date (Cairo)</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked_in">Checked In</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setDate(todayCairo);
              setStatus('');
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset to Today
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading appointments...</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No appointments assigned to you on this date.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Time</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Visit Type</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Clinical Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((appt) => {
                  const patientId = appt.patient?.user_id;
                  const canExamine =
                    appt.type === 'consultation' &&
                    ['checked_in', 'completed'].includes(appt.status);

                  return (
                    <tr key={appt.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                        {formatCairoDateTime(appt.scheduled_at)}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{appt.patient?.full_name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {appt.patient?.national_id} · {appt.patient?.phone}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {appt.type === 'ct_read' ? 'CT Scan Read' : 'Consultation'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                            STATUS_BADGE[appt.status] || 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {String(appt.status).replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {patientId && (
                            <Link
                              to={`/patients/${patientId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <User className="h-3.5 w-3.5" />
                              Chart
                            </Link>
                          )}

                          {canExamine && (
                            <Link
                              to={`/appointments/${appt.id}/examination`}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <Stethoscope className="h-3.5 w-3.5" />
                              {appt.status === 'completed' ? 'View / Edit Exam' : 'Examine'}
                            </Link>
                          )}

                          {appt.type === 'ct_read' && (
                            <Link
                              to={`/studies?patient=${patientId || ''}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Studies
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}