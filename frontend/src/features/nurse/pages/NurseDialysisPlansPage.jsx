import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, Eye } from 'lucide-react';
import { nurseApi, formatCairoDate } from '../services/nurseApi';

export default function NurseDialysisPlansPage() {
  const [status, setStatus] = useState('');
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    nurseApi
      .getDialysisPlans({ status, page_size: 100 })
      .then((res) => {
        if (active) setPlans(Array.isArray(res) ? res : res?.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <HeartPulse className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">Hemodialysis Plans</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              <Eye className="h-3.5 w-3.5" />
              Read-Only
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            View active and stopped hemodialysis prescriptions (managed by doctors).
          </p>
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="stopped">Stopped</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading dialysis plans...</p>
        ) : plans.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No dialysis plans found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Pattern &amp; Shift</th>
                  <th className="px-6 py-3.5">Dry Weight / Target UF</th>
                  <th className="px-6 py-3.5">Start Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {plans.map((pl) => (
                  <tr key={pl.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">{pl.patient_name}</td>
                    <td className="px-6 py-4 text-slate-700">
                      {pl.day_pattern} · <span className="capitalize">{pl.shift}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {pl.dry_weight_kg} kg / {pl.target_uf_ml} ml
                    </td>
                    <td className="px-6 py-4 text-slate-600">{formatCairoDate(pl.start_date)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          pl.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {pl.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/dialysis/plans/${pl.id}`}
                        className="text-xs font-semibold text-teal-600 hover:underline"
                      >
                        View Plan &rarr;
                      </Link>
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