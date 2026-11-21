import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Stethoscope,
  Search,
  Pill,
  FilePlus2,
  History,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import {
  doctorApi,
  formatCairoDate,
  formatCairoDateTime,
} from '../services/doctorApi';

export default function ExaminationPage() {
  const { id: appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [examination, setExamination] = useState(null);
  const [chart, setChart] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);

  const [findings, setFindings] = useState('');
  const [icd10Code, setIcd10Code] = useState('');
  const [icdQuery, setIcdQuery] = useState('');
  const [icdOptions, setIcdOptions] = useState([]);

  const [rxForm, setRxForm] = useState({
    drug_name: '',
    dose: '',
    frequency: '',
    start_date: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }),
    end_date: '',
  });

  const [loading, setLoading] = useState(true);
  const [savingExam, setSavingExam] = useState(false);
  const [savingRx, setSavingRx] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const appt = await doctorApi.getAppointmentById(appointmentId);
        if (!active) return;
        setAppointment(appt);

        const patientId = appt.patient?.user_id;
        const [examRes, chartRes, rxRes, icdRes] = await Promise.allSettled([
          doctorApi.getExamination(appointmentId),
          patientId ? doctorApi.getPatientChart(patientId) : Promise.resolve(null),
          patientId ? doctorApi.getPatientPrescriptions(patientId) : Promise.resolve([]),
          doctorApi.searchIcd10(''),
        ]);

        if (!active) return;

        if (examRes.status === 'fulfilled' && examRes.value) {
          setExamination(examRes.value);
          setFindings(examRes.value.findings || '');
          setIcd10Code(examRes.value.icd10_code || '');
        }
        if (chartRes.status === 'fulfilled') setChart(chartRes.value);
        if (rxRes.status === 'fulfilled') {
          const list = Array.isArray(rxRes.value) ? rxRes.value : rxRes.value?.items || [];
          setPrescriptions(list);
        }
        if (icdRes.status === 'fulfilled') {
          setIcdOptions(Array.isArray(icdRes.value) ? icdRes.value : []);
        }
      } catch (err) {
        if (active) setBanner({ type: 'error', text: err.message });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [appointmentId]);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      doctorApi.searchIcd10(icdQuery).then((res) => {
        if (active && Array.isArray(res)) setIcdOptions(res);
      });
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [icdQuery]);

  async function handleSaveExamination(e) {
    e.preventDefault();
    setSavingExam(true);
    setBanner({ type: '', text: '' });
    try {
      const payload = { findings: findings.trim(), icd10_code: icd10Code };
      const saved = examination
        ? await doctorApi.updateExamination(appointmentId, payload)
        : await doctorApi.createExamination(appointmentId, payload);

      setExamination(saved);
      setAppointment((prev) => (prev ? { ...prev, status: 'completed' } : prev));
      setBanner({
        type: 'success',
        text: examination
          ? 'Examination updated successfully.'
          : 'Examination saved and appointment marked completed.',
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setSavingExam(false);
    }
  }

  async function handleAddPrescription(e) {
    e.preventDefault();
    setSavingRx(true);
    setBanner({ type: '', text: '' });
    try {
      const created = await doctorApi.createAppointmentPrescription(appointmentId, {
        ...rxForm,
        end_date: rxForm.end_date || null,
      });
      setPrescriptions((prev) => [created, ...prev]);
      setRxForm({
        drug_name: '',
        dose: '',
        frequency: '',
        start_date: new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }),
        end_date: '',
      });
      setBanner({ type: 'success', text: 'Prescription added to patient record.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setSavingRx(false);
    }
  }

  async function handleStopPrescription(rxId) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    try {
      const updated = await doctorApi.updatePrescription(rxId, { end_date: today });
      setPrescriptions((prev) => prev.map((r) => (r.id === rxId ? updated : r)));
      setBanner({ type: 'success', text: 'Prescription stopped as of today.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading examination workspace...</p>;
  }

  const patientId = appointment?.patient?.user_id;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center">
        <div>
          <Link
            to="/appointments"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Daily Appointments
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <Stethoscope className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">
              Clinical Examination — {appointment?.patient?.full_name}
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Scheduled: {formatCairoDateTime(appointment?.scheduled_at)} · Status:{' '}
            <span className="font-semibold capitalize text-slate-700">{appointment?.status}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {patientId && (
            <Link
              to={`/patients/${patientId}`}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Open Full Chart
            </Link>
          )}
          {examination && patientId && (
            <Link
              to={`/reports/new?type=examination&patientId=${patientId}&examinationId=${examination.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <FilePlus2 className="h-4 w-4" />
              Start Examination Report
            </Link>
          )}
        </div>
      </div>

      {banner.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {banner.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Main Split: Form + Prescriptions (Left) | Recent History (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Examination Form */}
          <form
            onSubmit={handleSaveExamination}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Clinical Findings &amp; Diagnosis</h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ICD-10 Diagnosis Code *
              </label>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search ICD-10 code or description (e.g. N18.6, CKD)..."
                  value={icdQuery}
                  onChange={(e) => setIcdQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <select
                required
                value={icd10Code}
                onChange={(e) => setIcd10Code(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
              >
                <option value="">-- Select ICD-10 Code --</option>
                {icdOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.description}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Clinical Findings &amp; Notes *
              </label>
              <textarea
                required
                rows={5}
                value={findings}
                onChange={(e) => setFindings(e.target.value)}
                placeholder="Document physical exam, lab review, fluid status, and clinical assessment..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingExam}
                className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {savingExam
                  ? 'Saving...'
                  : examination
                  ? 'Update Examination'
                  : 'Save & Complete Consultation'}
              </button>
            </div>
          </form>

          {/* Prescriptions inside Examination */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-teal-600" />
              <h2 className="text-base font-bold text-slate-900">Prescriptions</h2>
            </div>

            <form onSubmit={handleAddPrescription} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Drug name (e.g. Sevelamer 800 mg)"
                value={rxForm.drug_name}
                onChange={(e) => setRxForm({ ...rxForm, drug_name: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Dose (e.g. 1 tablet)"
                value={rxForm.dose}
                onChange={(e) => setRxForm({ ...rxForm, dose: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Frequency (e.g. 3 times daily with meals)"
                value={rxForm.frequency}
                onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="date"
                  title="Start Date"
                  value={rxForm.start_date}
                  onChange={(e) => setRxForm({ ...rxForm, start_date: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
                <input
                  type="date"
                  title="Optional End Date"
                  value={rxForm.end_date}
                  onChange={(e) => setRxForm({ ...rxForm, end_date: e.target.value })}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingRx}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingRx ? 'Adding...' : '+ Add Prescription'}
                </button>
              </div>
            </form>

            {prescriptions.length > 0 && (
              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-3">
                {prescriptions.map((rx) => {
                  const isStopped =
                    rx.end_date &&
                    rx.end_date <=
                      new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
                  return (
                    <div key={rx.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-semibold text-slate-800">{rx.drug_name}</p>
                        <p className="text-xs text-slate-500">
                          {rx.dose} · {rx.frequency} · From {formatCairoDate(rx.start_date)}
                          {rx.end_date ? ` to ${formatCairoDate(rx.end_date)}` : ' (Ongoing)'}
                        </p>
                      </div>
                      {!isStopped ? (
                        <button
                          type="button"
                          onClick={() => handleStopPrescription(rx.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Stop
                        </button>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
                          Stopped
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Recent History Beside the Form */}
        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <History className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-slate-900">Recent Patient History</h2>
          </div>

          {chart?.patient && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1">
              <p>
                <span className="text-slate-400">Vascular Access:</span>{' '}
                <strong className="text-slate-800">{chart.patient.vascular_access || 'Not set'}</strong>
              </p>
              <p>
                <span className="text-slate-400">Infection Status:</span>{' '}
                <strong className="uppercase text-slate-800">{chart.patient.infection_status}</strong>
              </p>
              {patientId && (
                <Link
                  to={`/patients/${patientId}/edit`}
                  className="mt-1 inline-block font-semibold text-teal-600 hover:underline"
                >
                  Edit Clinical Baseline &rarr;
                </Link>
              )}
            </div>
          )}

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Visits &amp; Diagnoses
            </h3>
            {(chart?.appointments || []).slice(0, 4).map((a) => (
              <div key={a.id} className="mb-2 rounded-lg border border-slate-100 p-2.5 text-xs">
                <p className="font-semibold text-slate-800">
                  {formatCairoDate(a.scheduled_at)} · {a.type === 'ct_read' ? 'CT Read' : 'Consultation'}
                </p>
                <p className="text-slate-500">
                  Status: {a.status} {a.examination_icd10 ? `· ICD-10: ${a.examination_icd10}` : ''}
                </p>
              </div>
            ))}
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Studies
            </h3>
            {(chart?.studies || []).length === 0 ? (
              <p className="text-xs text-slate-400">No imaging studies.</p>
            ) : (
              (chart?.studies || []).slice(0, 3).map((s) => (
                <div key={s.study_uid} className="mb-2 rounded-lg border border-slate-100 p-2.5 text-xs">
                  <p className="font-medium text-slate-800">{formatCairoDate(s.study_date)}</p>
                  <p className="capitalize text-slate-500">Status: {s.status}</p>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}