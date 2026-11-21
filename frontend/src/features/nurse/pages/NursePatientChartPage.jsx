import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { User, ShieldAlert, Scale, Pill, HeartPulse } from 'lucide-react';
import { nurseApi, formatCairoDate, formatDoctorName } from '../services/nurseApi';

const NURSE_TABS = [
  { id: 'dialysis', label: 'Dialysis' },
  { id: 'weight_summary', label: 'Weight Summary' },
  { id: 'prescriptions', label: 'Prescriptions (Read-Only)' },
];

export default function NursePatientChartPage() {
  const { userId } = useParams();
  const [activeTab, setActiveTab] = useState('dialysis');
  const [chart, setChart] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [dialysisSummary, setDialysisSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      nurseApi.getPatientChart(userId),
      nurseApi.getPatientPrescriptions(userId),
      nurseApi.getPatientDialysisSummary(userId).catch(() => null),
    ])
      .then(([chartData, rxData, summaryData]) => {
        if (!active) return;
        setChart(chartData);
        setPrescriptions(Array.isArray(rxData) ? rxData : rxData?.items || []);
        setDialysisSummary(summaryData);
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
  }, [userId]);

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading patient chart...</p>;
  }

  const p = chart?.patient;
  const sessions = chart?.dialysis_sessions || dialysisSummary?.sessions || [];
  const completedWithWeights = sessions.filter(
    (s) => s.pre_weight_kg != null && s.post_weight_kg != null
  );

  const avgWeightLoss =
    completedWithWeights.length > 0
      ? (
          completedWithWeights.reduce(
            (acc, s) => acc + (Number(s.pre_weight_kg) - Number(s.post_weight_kg)),
            0
          ) / completedWithWeights.length
        ).toFixed(2)
      : '—';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header with Prominent Infection Status */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <User className="h-5 w-5 text-teal-600" />
            <h1 className="text-2xl font-bold text-slate-900">{p?.full_name}</h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold uppercase ${
                p?.infection_status === 'unknown'
                  ? 'bg-amber-100 text-amber-900'
                  : p?.infection_status === 'none'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Infection Status: {p?.infection_status || 'unknown'}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xs text-slate-500">
            National ID: {p?.national_id} · DOB: {formatCairoDate(p?.date_of_birth)} · Gender:{' '}
            {p?.gender} · Vascular Access: <strong>{p?.vascular_access || 'Not set'}</strong>
          </p>
        </div>

        <Link
          to="/dialysis/today"
          className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Today&apos;s Worklist
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Nurse Chart Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {NURSE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Dialysis */}
      {activeTab === 'dialysis' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">Active Plan &amp; Session History</h2>
          </div>

          {chart?.active_plan ? (
            <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-4 text-sm">
              <p className="font-bold text-teal-900">
                Active Plan: {chart.active_plan.day_pattern} · {chart.active_plan.shift} shift
              </p>
              <p className="mt-1 text-xs text-teal-800">
                Target Dry Weight: <strong>{chart.active_plan.dry_weight_kg} kg</strong> · Target UF:{' '}
                <strong>{chart.active_plan.target_uf_ml} ml</strong> · Duration:{' '}
                {chart.active_plan.duration_min} min
              </p>
              <Link
                to={`/dialysis/plans/${chart.active_plan.id}`}
                className="mt-2 inline-block text-xs font-semibold text-teal-700 underline"
              >
                View Read-Only Plan &rarr;
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No active hemodialysis plan.</p>
          )}

          {sessions.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Shift / Station</th>
                    <th className="px-4 py-3">Pre / Post Weight</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatCairoDate(s.session_date)}
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-700">
                        {s.shift} · {s.station_code}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {s.pre_weight_kg != null ? `${s.pre_weight_kg} kg` : '—'} &rarr;{' '}
                        {s.post_weight_kg != null ? `${s.post_weight_kg} kg` : '—'}
                      </td>
                      <td className="px-4 py-3 capitalize">{String(s.status).replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/dialysis/sessions/${s.id}`}
                          className="text-xs font-semibold text-teal-600 hover:underline"
                        >
                          Open &rarr;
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

      {/* Tab 2: Weight Summary View */}
      {activeTab === 'weight_summary' && (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">Dialysis Weight Summary View</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4">
              <span className="text-xs text-slate-500">Prescribed Dry Weight</span>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {chart?.active_plan?.dry_weight_kg != null
                  ? `${chart.active_plan.dry_weight_kg} kg`
                  : '—'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <span className="text-xs text-slate-500">Avg. Intradialytic Weight Loss</span>
              <p className="mt-1 text-xl font-bold text-teal-700">
                {avgWeightLoss !== '—' ? `${avgWeightLoss} kg` : '—'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <span className="text-xs text-slate-500">Sessions With Weight Data</span>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {completedWithWeights.length}
              </p>
            </div>
          </div>

          {completedWithWeights.length === 0 ? (
            <p className="text-sm text-slate-500">
              No completed dialysis sessions with pre/post weight records yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Session Date</th>
                    <th className="px-4 py-3">Pre-Weight</th>
                    <th className="px-4 py-3">Post-Weight</th>
                    <th className="px-4 py-3">Fluid Removed (Δ)</th>
                    <th className="px-4 py-3">Variance vs Dry Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {completedWithWeights.map((s) => {
                    const delta = (Number(s.pre_weight_kg) - Number(s.post_weight_kg)).toFixed(2);
                    const dry = chart?.active_plan?.dry_weight_kg;
                    const variance =
                      dry != null ? (Number(s.post_weight_kg) - Number(dry)).toFixed(2) : null;

                    return (
                      <tr key={s.id}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {formatCairoDate(s.session_date)}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{s.pre_weight_kg} kg</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {s.post_weight_kg} kg
                        </td>
                        <td className="px-4 py-3 font-semibold text-teal-700">-{delta} kg</td>
                        <td className="px-4 py-3 text-slate-600">
                          {variance != null
                            ? `${Number(variance) > 0 ? `+${variance}` : variance} kg`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Prescriptions (Strictly Read-Only) */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">Medications &amp; Prescriptions</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              Read-Only
            </span>
          </div>

          {prescriptions.length === 0 ? (
            <p className="text-sm text-slate-500">No prescriptions recorded.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="py-3 text-sm">
                  <p className="font-semibold text-slate-900">{rx.drug_name}</p>
                  <p className="text-xs text-slate-500">
                    {rx.dose} · {rx.frequency} · {formatCairoDate(rx.start_date)} &rarr;{' '}
                    {rx.end_date ? formatCairoDate(rx.end_date) : 'Ongoing'} · Prescribed by{' '}
                    {formatDoctorName(rx.doctor?.full_name || rx.doctor_name)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}