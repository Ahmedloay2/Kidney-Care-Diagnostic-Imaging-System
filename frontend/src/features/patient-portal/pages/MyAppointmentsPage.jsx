import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDateTime,
} from '../services/patientPortalApi';

function AppointmentStatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const map = {
    booked: 'bg-sky-50 text-sky-700 border-sky-200',
    checked_in: 'bg-amber-50 text-amber-700 border-amber-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
    no_show: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        map[normalized] || 'bg-slate-50 text-slate-700 border-slate-200'
      }`}
    >
      {normalized.replace('_', ' ') || '—'}
    </span>
  );
}

function formatDoctorName(appt) {
  const rawName = appt?.doctor?.full_name || appt?.doctor_name;
  if (!rawName) return '—';
  return /^dr\.?\s/i.test(rawName) ? rawName : `Dr. ${rawName}`;
}

export default function MyAppointmentsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyAppointments({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.scheduled_at) - new Date(a.scheduled_at)
        );
        setItems(sorted);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load appointments.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Calendar className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">My Appointments</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Read-only history and upcoming schedule of your clinic consultations and CT scan reads. To book or reschedule, please contact clinic reception.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Loading your appointments...
          </p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No appointments found on your record.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Date &amp; Time (Cairo)</th>
                  <th className="px-6 py-3.5">Visit Type</th>
                  <th className="px-6 py-3.5">Doctor</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {formatCairoDateTime(appt.scheduled_at)}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {appt.type === 'ct_read'
                        ? 'CT Scan Reading'
                        : 'Consultation'}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {formatDoctorName(appt)}
                    </td>
                    <td className="px-6 py-4">
                      <AppointmentStatusBadge status={appt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}