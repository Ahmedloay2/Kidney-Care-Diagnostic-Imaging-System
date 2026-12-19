import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  HeartPulse,
  RefreshCw,
  StopCircle,
  PlusCircle,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import { doctorApi, formatCairoDate } from '../services/doctorApi';

export default function DialysisPlanDetailPage() {
  const { id: planId } = useParams();
  const [plan, setPlan] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [unplacedDates, setUnplacedDates] = useState([]);
  const [editForm, setEditForm] = useState({
    day_pattern: 'SMW',
    shift: 'morning',
    duration_min: 240,
    target_uf_ml: 2000,
    dry_weight_kg: 70,
    end_date: '',
  });
  const [makeupDate, setMakeupDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  async function loadPlan() {
    setLoading(true);
    try {
      const res = await doctorApi.getDialysisPlanById(planId);
      const p = res.plan || res;
      setPlan(p);
      setSessions(res.sessions || []);
      setUnplacedDates(res.unplaced_dates || []);
      setEditForm({
        day_pattern: p.day_pattern,
        shift: p.shift,
        duration_min: p.duration_min,
        target_uf_ml: p.target_uf_ml,
        dry_weight_kg: p.dry_weight_kg,
        end_date: p.end_date || '',
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlan();
  }, [planId]);

  async function handleUpdatePlan(e) {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    try {
      await doctorApi.updateDialysisPlan(planId, {
        ...editForm,
        duration_min: Number(editForm.duration_min),
        target_uf_ml: Number(editForm.target_uf_ml),
        dry_weight_kg: Number(editForm.dry_weight_kg),
        end_date: editForm.end_date || null,
      });
      await loadPlan();
      setBanner({ type: 'success', text: 'Dialysis plan parameters updated.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleGenerate() {
    try {
      const res = await doctorApi.generatePlanSessions(planId);
      await loadPlan();
      setBanner({
        type: 'success',
        text: `Generated ${(res.created || []).length} session(s). Unplaced: ${(res.unplaced || []).length}.`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleStop() {
    try {
      await doctorApi.stopDialysisPlan(planId);
      await loadPlan();
      setBanner({ type: 'success', text: 'Plan stopped and future scheduled sessions cancelled.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleMakeup(e) {
    e.preventDefault();
    if (!makeupDate) return;
    try {
      await doctorApi.addMakeupSession(planId, makeupDate);
      setMakeupDate('');
      await loadPlan();
      setBanner({ type: 'success', text: 'Make-up session scheduled.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading dialysis plan...</p>;
  }

  const isStopped = plan?.status === 'stopped';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center">
        <div>
          <Link
            to="/dialysis/plans"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Plans
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <HeartPulse className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">
              Dialysis Plan — {plan?.patient_name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                isStopped ? 'bg-slate-200 text-slate-700' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {plan?.status}
            </span>
          </div>
        </div>

        {!isStopped && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate Sessions (14d)
            </button>
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <StopCircle className="h-3.5 w-3.5" />
              Stop Plan
            </button>
          </div>
        )}
      </div>

      {banner.text && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Computed Unplaced Dates */}
      {unplacedDates.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Computed Unplaced Dates</p>
            <p className="mt-0.5 text-xs">
              The following dates have no free matching isolation station:{' '}
              <strong>{unplacedDates.map((d) => formatCairoDate(d)).join(', ')}</strong>
            </p>
          </div>
        </div>
      )}

      {/* Edit Form + Make-up Session */}
      {!isStopped && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleUpdatePlan}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="text-sm font-bold text-slate-900">Edit Plan Parameters</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-500">Pattern</label>
                <select
                  value={editForm.day_pattern}
                  onChange={(e) => setEditForm({ ...editForm, day_pattern: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                >
                  <option value="SMW">SMW</option>
                  <option value="STT">STT</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Shift</label>
                <select
                  value={editForm.shift}
                  onChange={(e) => setEditForm({ ...editForm, shift: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Duration (min)</label>
                <input
                  type="number"
                  value={editForm.duration_min}
                  onChange={(e) => setEditForm({ ...editForm, duration_min: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Target UF (ml)</label>
                <input
                  type="number"
                  value={editForm.target_uf_ml}
                  onChange={(e) => setEditForm({ ...editForm, target_uf_ml: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">Dry Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.dry_weight_kg}
                  onChange={(e) => setEditForm({ ...editForm, dry_weight_kg: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-500">End Date</label>
                <input
                  type="date"
                  value={editForm.end_date}
                  onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Save Plan Changes
              </button>
            </div>
          </form>

          <form
            onSubmit={handleMakeup}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-sm font-bold text-slate-900">Add Make-Up Session</h2>
            <p className="text-xs text-slate-500">
              Schedule an extra session on a date outside the weekly pattern.
            </p>
            <input
              required
              type="date"
              value={makeupDate}
              onChange={(e) => setMakeupDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <PlusCircle className="h-4 w-4" />
              Add Make-Up Session
            </button>
          </form>
        </div>
      )}

      {/* Sessions Table */}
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
                <th className="px-6 py-3 text-right">Parameters</th>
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
                  <td className="px-6 py-3.5 capitalize">{s.status}</td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      to={`/dialysis/sessions/${s.id}`}
                      className="text-xs font-semibold text-teal-600 hover:underline"
                    >
                      View Session &rarr;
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