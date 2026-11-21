import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Activity, ShieldCheck, ArrowLeft } from 'lucide-react';
import { doctorApi, formatCairoDate } from '../services/doctorApi';

export default function DialysisSessionViewPage() {
  const { id: sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    doctorApi
      .getDialysisSessionById(sessionId)
      .then((res) => {
        if (active) setSession(res);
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
  }, [sessionId]);

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading session details...</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <Link
            to="/dialysis/plans"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dialysis Plans
          </Link>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            Doctor Read-Only View
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2.5">
          <Activity className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            Dialysis Session — {formatCairoDate(session?.session_date)}
          </h1>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Patient: <strong>{session?.patient?.full_name}</strong> · Station:{' '}
          <strong className="font-mono">{session?.station_code || session?.station?.code}</strong> ·
          Shift: <strong className="capitalize">{session?.shift}</strong> · Status:{' '}
          <strong className="uppercase">{session?.status}</strong>
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {session && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-4">
            <span className="text-xs text-slate-400">Pre-Dialysis Weight</span>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {session.pre_weight_kg != null ? `${session.pre_weight_kg} kg` : 'Not recorded'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <span className="text-xs text-slate-400">Post-Dialysis Weight</span>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {session.post_weight_kg != null ? `${session.post_weight_kg} kg` : 'Not recorded'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <span className="text-xs text-slate-400">Pre-Dialysis Blood Pressure</span>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {session.pre_bp_sys && session.pre_bp_dia
                ? `${session.pre_bp_sys}/${session.pre_bp_dia} mmHg`
                : 'Not recorded'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <span className="text-xs text-slate-400">Post-Dialysis Blood Pressure</span>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {session.post_bp_sys && session.post_bp_dia
                ? `${session.post_bp_sys}/${session.post_bp_dia} mmHg`
                : 'Not recorded'}
            </p>
          </div>
          {session.missed_reason && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 sm:col-span-2">
              <span className="text-xs font-semibold text-rose-700">Missed Reason</span>
              <p className="mt-1 text-sm text-rose-900">{session.missed_reason}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}