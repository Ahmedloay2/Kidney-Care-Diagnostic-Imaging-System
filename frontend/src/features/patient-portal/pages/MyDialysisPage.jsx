import { useEffect, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDate,
} from '../services/patientPortalApi';

function SessionStatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const map = {
    scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
    in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    missed: 'bg-rose-50 text-rose-700 border-rose-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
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

export default function MyDialysisPage() {
  const [sessions, setSessions] = useState([]);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyDialysis({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.session_date) - new Date(a.session_date)
        );
        setSessions(sorted);
        setPlan(res.plan || sorted[0]?.plan || null);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dialysis schedule.');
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
          <HeartPulse className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            My Hemodialysis Schedule &amp; Sessions
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Read-only view of your prescribed hemodialysis schedule, station assignments, and recorded session vitals.
        </p>

        {plan && (
          <div className="mt-4 grid grid-cols-2 gap-4 rounded-lg border border-teal-100 bg-teal-50/50 p-4 text-xs sm:grid-cols-5">
            <div>
              <span className="text-slate-500">Weekly Pattern</span>
              <p className="mt-0.5 font-bold text-slate-900">
                {plan.day_pattern === 'SMW'
                  ? 'SMW (Sat, Mon, Wed)'
                  : plan.day_pattern === 'STT'
                    ? 'STT (Sun, Tue, Thu)'
                    : plan.day_pattern || '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Shift</span>
              <p className="mt-0.5 font-bold capitalize text-slate-900">
                {plan.shift || '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Duration</span>
              <p className="mt-0.5 font-bold text-slate-900">
                {plan.duration_min ? `${plan.duration_min} min` : '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Dry Weight</span>
              <p className="mt-0.5 font-bold text-slate-900">
                {plan.dry_weight_kg ? `${plan.dry_weight_kg} kg` : '—'}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Target UF</span>
              <p className="mt-0.5 font-bold text-slate-900">
                {plan.target_uf_ml ? `${plan.target_uf_ml} mL` : '—'}
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Loading dialysis sessions...
          </p>
        ) : sessions.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No hemodialysis sessions found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Session Date</th>
                  <th className="px-6 py-3.5">Shift</th>
                  <th className="px-6 py-3.5">Station</th>
                  <th className="px-6 py-3.5">Pre / Post Weight</th>
                  <th className="px-6 py-3.5">Pre / Post BP</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {formatCairoDate(s.session_date)}
                    </td>
                    <td className="px-6 py-4 capitalize text-slate-700">
                      {s.shift || '—'}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                      {s.station?.code || s.station_code || '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {s.pre_weight_kg || s.post_weight_kg
                        ? `${s.pre_weight_kg ?? '—'} kg → ${s.post_weight_kg ?? '—'} kg`
                        : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {s.pre_bp_sys || s.post_bp_sys
                        ? `${s.pre_bp_sys ?? '—'}/${s.pre_bp_dia ?? '—'} → ${s.post_bp_sys ?? '—'}/${s.post_bp_dia ?? '—'}`
                        : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <SessionStatusBadge status={s.status} />
                      {s.missed_reason && (
                        <p className="mt-1 text-xs text-rose-600">
                          Reason: {s.missed_reason}
                        </p>
                      )}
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