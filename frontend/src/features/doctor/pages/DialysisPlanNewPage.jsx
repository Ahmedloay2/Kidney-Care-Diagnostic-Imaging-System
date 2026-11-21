import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, HeartPulse, ArrowLeft } from 'lucide-react';
import { doctorApi, formatCairoDate } from '../services/doctorApi';

export default function DialysisPlanNewPage() {
  const [searchParams] = useSearchParams();
  const [patients, setPatients] = useState([]);
  const [patientId, setPatientId] = useState(searchParams.get('patientId') || '');
  const [selectedPatient, setSelectedPatient] = useState(null);

  const todayCairo = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const [form, setForm] = useState({
    day_pattern: 'SMW',
    shift: 'morning',
    duration_min: 240,
    target_uf_ml: 2000,
    dry_weight_kg: 70.0,
    start_date: todayCairo,
    end_date: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [creationResult, setCreationResult] = useState(null);

  useEffect(() => {
    doctorApi.searchPatients('').then((res) => {
      const list = Array.isArray(res) ? res : res?.items || [];
      setPatients(list);
      if (!patientId && list.length > 0) {
        setPatientId(list[0].user_id);
      }
    });
  }, []);

  useEffect(() => {
    const found = patients.find((p) => p.user_id === patientId) || null;
    setSelectedPatient(found);
    setError('');
    setCreationResult(null);
  }, [patientId, patients]);

  const isInfectionUnknown = selectedPatient?.infection_status === 'unknown';

  async function handleSubmit(e) {
    e.preventDefault();
    if (isInfectionUnknown) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await doctorApi.createDialysisPlan({
        patient_id: patientId,
        day_pattern: form.day_pattern,
        shift: form.shift,
        duration_min: Number(form.duration_min),
        target_uf_ml: Number(form.target_uf_ml),
        dry_weight_kg: Number(form.dry_weight_kg),
        start_date: form.start_date,
        end_date: form.end_date || null,
      });
      setCreationResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link
          to="/dialysis/plans"
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Plans
        </Link>
        <div className="mt-2 flex items-center gap-2.5">
          <HeartPulse className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">Create Hemodialysis Plan</h1>
        </div>
      </div>

      {/* Clear Message When Infection Status is Unknown (Acceptance Criterion) */}
      {isInfectionUnknown && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-2 text-sm">
            <p className="font-bold">
              Plan Creation Blocked — Patient Infection Status is Unknown
            </p>
            <p>
              For patient safety and station isolation matching (HBV / HCV / None), a hemodialysis plan cannot be created while infection status is <strong>unknown</strong>.
            </p>
            <Link
              to={`/patients/${selectedPatient.user_id}/edit`}
              className="inline-block rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Set Infection Status Now &rarr;
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {creationResult && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950">
          <div className="flex items-center gap-2 font-bold text-emerald-800">
            <CheckCircle2 className="h-5 w-5" />
            <span>Dialysis Plan Created Successfully</span>
          </div>
          <p>
            Created Sessions (Next 14 Days):{' '}
            <strong>{(creationResult.created_sessions || []).length}</strong>
          </p>
          {(creationResult.unplaced_dates || []).length > 0 ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-bold">Unplaced Dates (No free matching isolation station):</p>
              <p className="mt-1">
                {creationResult.unplaced_dates.map((d) => formatCairoDate(d)).join(', ')}
              </p>
            </div>
          ) : (
            <p className="text-xs text-emerald-700">All upcoming dates were placed on stations.</p>
          )}
          <Link
            to={`/dialysis/plans/${creationResult.plan?.id || creationResult.id}`}
            className="inline-block rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Open Plan Details &rarr;
          </Link>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Patient *</label>
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {patients.map((p) => (
              <option key={p.user_id} value={p.user_id}>
                {p.full_name} — {p.national_id} (Infection: {p.infection_status})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Weekly Pattern *</label>
            <select
              disabled={isInfectionUnknown}
              value={form.day_pattern}
              onChange={(e) => setForm({ ...form, day_pattern: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="SMW">SMW (Saturday, Monday, Wednesday)</option>
              <option value="STT">STT (Sunday, Tuesday, Thursday)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Shift *</label>
            <select
              disabled={isInfectionUnknown}
              value={form.shift}
              onChange={(e) => setForm({ ...form, shift: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Duration (minutes) *
            </label>
            <input
              required
              disabled={isInfectionUnknown}
              type="number"
              min={60}
              max={360}
              value={form.duration_min}
              onChange={(e) => setForm({ ...form, duration_min: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Target UF (ml) *
            </label>
            <input
              required
              disabled={isInfectionUnknown}
              type="number"
              min={0}
              max={6000}
              value={form.target_uf_ml}
              onChange={(e) => setForm({ ...form, target_uf_ml: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Dry Weight (kg) *
            </label>
            <input
              required
              disabled={isInfectionUnknown}
              type="number"
              step="0.1"
              min={20}
              max={300}
              value={form.dry_weight_kg}
              onChange={(e) => setForm({ ...form, dry_weight_kg: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date *</label>
            <input
              required
              disabled={isInfectionUnknown}
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || isInfectionUnknown || !patientId}
            className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Creating Plan...' : 'Create Plan & Generate Sessions'}
          </button>
        </div>
      </form>
    </div>
  );
}