import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HeartPulse, Eye, ArrowLeft } from 'lucide-react';
import { nurseApi, formatCairoDate, formatDoctorName } from '../services/nurseApi';

export default function NurseDialysisPlanDetailPage() {
  const { id: planId } = useParams();
  const [plan, setPlan] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    nurseApi
      .getDialysisPlanById(planId)
      .then((res) => {
        if (!active) return;
        setPlan(res.plan || res);
        setSessions(res.sessions || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [planId]);

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading plan details...</p>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <Link
            to="/dialysis/plans"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Plans
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            <Eye className="h-3.5 w-3.5" />
            Read-Only Plan View
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2.5">
          <HeartPulse className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            Hemodialysis Plan — {plan?.patient_name}
          </h1>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold uppercase text-teal-800">
            {plan?.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Prescribed by: {formatDoctorName(plan?.doctor_name)} · Start:{' '}
          {formatCairoDate(plan?.start_date)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-5">
          <div>
            <span className="text-slate-400">Pattern</span>
            <p className="font-bold text-slate-900">{plan?.day_pattern}</p>
          </div>
          <div>
            <span className="text-slate-400">Shift</span>
            <p className="font-bold capitalize text-slate-900">{plan?.shift}</p>
          </div>
          <div>
            <span className="text-slate-400">Duration</span>
            <p className="font-bold text-slate-900">{plan?.duration_min} min</p>
          </div>
          <div>
            <span className="text-slate-400">Target UF</span>
            <p className="font-bold text-slate-900">{plan?.target_uf_ml} ml</p>
          </div>
          <div>
            <span className="text-slate-400">Dry Weight</span>
            <p className="font-bold text-slate-900">{plan?.dry_weight_kg} kg</p>
          </div>
        </div>
      </div>

      {/* Scheduled & Completed Sessions */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-bold text-slate-900">Plan Sessions ({sessions.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Shift</th>
                <th className="px-6 py-3">Station</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-3.5 font-medium text-slate-900">
                    {formatCairoDate(s.session_date)}
                  </td>
                  <td className="px-6 py-3.5 capitalize text-slate-700">{s.shift}</td>
                  <td className="px-6 py-3.5 font-mono text-slate-700">{s.station_code}</td>
                  <td className="px-6 py-3.5 capitalize">{String(s.status).replace('_', ' ')}</td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      to={`/dialysis/sessions/${s.id}`}
                      className="text-xs font-semibold text-teal-600 hover:underline"
                    >
                      Open Session &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}