import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  User,
  Edit3,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FilePlus2,
  HeartPulse,
} from 'lucide-react';
import {
  doctorApi,
  formatCairoDate,
  formatCairoDateTime,
  formatDoctorName,
} from '../services/doctorApi';

const TABS = [
  { id: 'clinical', label: 'Examinations & Prescriptions' },
  { id: 'dialysis', label: 'Dialysis' },
  { id: 'imaging', label: 'Imaging & AI Results' },
  { id: 'reports', label: 'Reports' },
  { id: 'invoices', label: 'Invoices' },
];

export default function DoctorPatientChartPage() {
  const { userId } = useParams();
  const [activeTab, setActiveTab] = useState('clinical');
  const [chart, setChart] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [reports, setReports] = useState([]);
  const [cdssMap, setCdssMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadChart() {
      setLoading(true);
      setError('');
      try {
        const [chartData, rxData, repData] = await Promise.all([
          doctorApi.getPatientChart(userId),
          doctorApi.getPatientPrescriptions(userId),
          doctorApi.getPatientReports(userId),
        ]);
        if (!active) return;
        setChart(chartData);
        setPrescriptions(Array.isArray(rxData) ? rxData : rxData?.items || []);
        setReports(Array.isArray(repData) ? repData : repData?.items || []);

        // Load AI CDSS results for each study
        const studies = chartData?.studies || [];
        const entries = await Promise.all(
          studies.map(async (s) => {
            try {
              const cdss = await doctorApi.getStudyCdss(s.study_uid);
              return [s.study_uid, cdss];
            } catch {
              return [s.study_uid, null];
            }
          })
        );
        if (active) setCdssMap(Object.fromEntries(entries));
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadChart();
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleReviewCdss(studyUid, decision) {
    try {
      const updated = await doctorApi.reviewStudyCdss(studyUid, decision);
      setCdssMap((prev) => ({ ...prev, [studyUid]: updated }));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading full patient chart...</p>;
  }

  const p = chart?.patient;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Patient Clinical Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-teal-600" />
            <h1 className="text-2xl font-bold text-slate-900">{p?.full_name}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                p?.infection_status === 'unknown'
                  ? 'bg-amber-100 text-amber-800'
                  : p?.infection_status === 'none'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              Infection: {p?.infection_status}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">
            National ID: {p?.national_id} · DOB: {formatCairoDate(p?.date_of_birth)} · Gender:{' '}
            {p?.gender} · Vascular Access: {p?.vascular_access || 'Not set'} · Insurance:{' '}
            {p?.insurance_provider || 'None'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/patients/${userId}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Clinical Status
          </Link>
          <Link
            to={`/dialysis/plans/new?patientId=${userId}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <HeartPulse className="h-3.5 w-3.5" />
            New Dialysis Plan
          </Link>
        </div>
      </div>

      {chart?.auto_stop_banner?.triggered && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>{chart.auto_stop_banner.message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Tabs Bar */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Examinations & Prescriptions */}
      {activeTab === 'clinical' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">Consultations &amp; Exams</h2>
            <div className="divide-y divide-slate-100">
              {(chart?.appointments || []).map((a) => (
                <div key={a.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {formatCairoDateTime(a.scheduled_at)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDoctorName(a.doctor?.full_name)} · ICD-10:{' '}
                      {a.examination_icd10 || '—'}
                    </p>
                  </div>
                  {a.type === 'consultation' && ['checked_in', 'completed'].includes(a.status) && (
                    <Link
                      to={`/appointments/${a.id}/examination`}
                      className="text-xs font-semibold text-teal-600 hover:underline"
                    >
                      Open Exam &rarr;
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Prescriptions</h2>
              <Link
                to={`/patients/${userId}/prescriptions`}
                className="text-xs font-semibold text-teal-600 hover:underline"
              >
                Manage / Add Rx &rarr;
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="py-3 text-sm">
                  <p className="font-semibold text-slate-800">{rx.drug_name}</p>
                  <p className="text-xs text-slate-500">
                    {rx.dose} · {rx.frequency} ({formatCairoDate(rx.start_date)} &rarr;{' '}
                    {rx.end_date ? formatCairoDate(rx.end_date) : 'Ongoing'})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Dialysis */}
      {activeTab === 'dialysis' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Hemodialysis Plan &amp; Sessions</h2>
            <Link
              to="/dialysis/plans"
              className="text-xs font-semibold text-teal-600 hover:underline"
            >
              View All Plans &rarr;
            </Link>
          </div>
          {chart?.active_plan ? (
            <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-4 text-sm">
              <p className="font-bold text-teal-900">
                Active Plan: {chart.active_plan.day_pattern} · {chart.active_plan.shift} shift
              </p>
              <p className="mt-1 text-xs text-teal-800">
                Dry Weight: {chart.active_plan.dry_weight_kg} kg · Target UF:{' '}
                {chart.active_plan.target_uf_ml} ml · Duration: {chart.active_plan.duration_min} min
              </p>
              <Link
                to={`/dialysis/plans/${chart.active_plan.id}`}
                className="mt-2 inline-block text-xs font-semibold text-teal-700 underline"
              >
                Manage Plan &amp; Sessions &rarr;
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No active hemodialysis plan.</p>
          )}
        </div>
      )}

      {/* Tab 3: Imaging & AI Results */}
      {activeTab === 'imaging' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">CT Studies &amp; AI CDSS Results</h2>
          {(chart?.studies || []).length === 0 ? (
            <p className="text-sm text-slate-500">No CT studies recorded.</p>
          ) : (
            <div className="space-y-4">
              {(chart?.studies || []).map((st) => {
                const cdss = cdssMap[st.study_uid];
                return (
                  <div
                    key={st.study_uid}
                    className="rounded-xl border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          Study UID: {st.study_uid}
                        </p>
                        <p className="text-xs text-slate-500">
                          Date: {formatCairoDate(st.study_date)} · Status:{' '}
                          <strong className="capitalize">{st.status}</strong>
                        </p>
                      </div>
                      <Link
                        to={`/reports/new?type=radiology&patientId=${userId}&studyUid=${st.study_uid}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        Write Radiology Report
                      </Link>
                    </div>

                    {cdss && cdss.status === 'done' && (
                      <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-800">
                            AI Segmentation ({cdss.model_version}) — Review:{' '}
                            <span className="uppercase text-teal-700">{cdss.review_status}</span>
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleReviewCdss(st.study_uid, 'accepted')}
                              className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Accept AI
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReviewCdss(st.study_uid, 'rejected')}
                              className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject AI
                            </button>
                          </div>
                        </div>
                        <p className="text-slate-700">
                          Left Kidney: <strong>{cdss.left_kidney_volume_ml} ml</strong> · Right
                          Kidney: <strong>{cdss.right_kidney_volume_ml} ml</strong> · Tumor Detected:{' '}
                          <strong>{cdss.tumor_detected ? `Yes (${cdss.tumor_volume_ml} ml)` : 'No'}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Medical Reports</h2>
            <Link
              to={`/reports/new?patientId=${userId}`}
              className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              + New Report
            </Link>
          </div>
          {reports.length === 0 ? (
            <p className="text-sm text-slate-500">No reports written for this patient.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold capitalize text-slate-800">
                      {String(r.type).replace('_', ' ')} Report
                    </p>
                    <p className="text-xs text-slate-500">
                      Author: {formatDoctorName(r.doctor?.full_name || r.author?.full_name)} ·
                      Status: <strong className="uppercase">{r.status}</strong>
                    </p>
                  </div>
                  <Link
                    to={`/reports/${r.id}`}
                    className="text-xs font-semibold text-teal-600 hover:underline"
                  >
                    Open Report &rarr;
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Invoices */}
      {activeTab === 'invoices' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-slate-900">Billing Invoices (Read-Only)</h2>
          {(chart?.invoices || []).length === 0 ? (
            <p className="text-sm text-slate-500">No invoices found.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {(chart?.invoices || []).map((inv) => (
                <div key={inv.invoice_number} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-mono font-semibold text-slate-900">{inv.invoice_number}</p>
                    <p className="text-xs text-slate-500">{formatCairoDate(inv.issued_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{inv.total_egp} EGP</p>
                    <span className="text-xs uppercase text-slate-500">{inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}