import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Play,
  CheckCircle2,
  XCircle,
  ArrowLeftRight,
  Save,
  ArrowLeft,
} from 'lucide-react';
import {
  nurseApi,
  formatCairoDate,
  describeSessionFlag,
  validateVitalsRanges,
  checkAllFourVitalsPresent,
} from '../services/nurseApi';

export default function NurseDialysisSessionPage() {
  const { id: sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [freeStations, setFreeStations] = useState([]);
  const [selectedStationId, setSelectedStationId] = useState('');

  const [vitals, setVitals] = useState({
    pre_weight_kg: '',
    post_weight_kg: '',
    pre_bp_sys: '',
    pre_bp_dia: '',
    post_bp_sys: '',
    post_bp_dia: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [missedReason, setMissedReason] = useState('');
  const [showMissBox, setShowMissBox] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  async function loadSessionAndFreeStations() {
    setLoading(true);
    try {
      const data = await nurseApi.getSessionById(sessionId);
      setSession(data);
      setVitals({
        pre_weight_kg: data.pre_weight_kg ?? '',
        post_weight_kg: data.post_weight_kg ?? '',
        pre_bp_sys: data.pre_bp_sys ?? '',
        pre_bp_dia: data.pre_bp_dia ?? '',
        post_bp_sys: data.post_bp_sys ?? '',
        post_bp_dia: data.post_bp_dia ?? '',
      });

      // Load stations & same-day/shift sessions to find free matching stations
      const [stationsRes, daySessionsRes] = await Promise.all([
        nurseApi.getStations(),
        nurseApi.getDialysisSessions({ date: data.session_date, shift: data.shift }),
      ]);
      const allStations = Array.isArray(stationsRes) ? stationsRes : stationsRes?.items || [];
      const daySessions = Array.isArray(daySessionsRes)
        ? daySessionsRes
        : daySessionsRes?.items || [];

      const occupiedStationIds = new Set(
        daySessions
          .filter((s) => s.id !== data.id && !['cancelled', 'missed'].includes(s.status))
          .map((s) => String(s.station_id))
      );

      const inf = data.patient?.infection_status || 'none';
      const requiredIso = inf === 'HBV' ? 'hbv' : inf === 'HCV' ? 'hcv' : 'standard';

      const available = allStations.filter(
        (st) =>
          st.is_active !== false &&
          !occupiedStationIds.has(String(st.id)) &&
          String(st.id) !== String(data.station_id) &&
          (st.isolation_type === requiredIso || !st.isolation_type)
      );
      setFreeStations(available);
      if (available.length > 0) setSelectedStationId(String(available[0].id));
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessionAndFreeStations();
  }, [sessionId]);

  function handleVitalChange(key, value) {
    const next = { ...vitals, [key]: value };
    setVitals(next);
    setFieldErrors(validateVitalsRanges(next));
  }

  function buildNumericVitalsPayload() {
    return {
      pre_weight_kg: vitals.pre_weight_kg === '' ? null : Number(vitals.pre_weight_kg),
      post_weight_kg: vitals.post_weight_kg === '' ? null : Number(vitals.post_weight_kg),
      pre_bp_sys: vitals.pre_bp_sys === '' ? null : Number(vitals.pre_bp_sys),
      pre_bp_dia: vitals.pre_bp_dia === '' ? null : Number(vitals.pre_bp_dia),
      post_bp_sys: vitals.post_bp_sys === '' ? null : Number(vitals.post_bp_sys),
      post_bp_dia: vitals.post_bp_dia === '' ? null : Number(vitals.post_bp_dia),
    };
  }

  async function handleStartSession() {
    if ((session?.flags || []).length > 0) return;
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      const updated = await nurseApi.startSession(sessionId);
      setSession(updated);
      setBanner({ type: 'success', text: 'Dialysis session started.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveOrCorrectVitals(e) {
    e.preventDefault();
    const rangeErrs = validateVitalsRanges(vitals);
    setFieldErrors(rangeErrs);
    if (Object.keys(rangeErrs).length > 0) {
      setBanner({
        type: 'error',
        text: 'Please fix the out-of-range measurements highlighted below before saving.',
      });
      return;
    }

    // If already completed, ensure nurse cannot clear any of the 4 required values during correction
    if (session?.status === 'completed') {
      const missing = checkAllFourVitalsPresent(vitals);
      if (missing.length > 0) {
        setBanner({
          type: 'error',
          text: `Completed session requires all four values. Missing: ${missing.join(', ')}.`,
        });
        return;
      }
    }

    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      const updated = await nurseApi.updateSessionVitals(sessionId, buildNumericVitalsPayload());
      setSession(updated);
      setBanner({
        type: 'success',
        text:
          session?.status === 'completed'
            ? 'Post-completion clinical measurements corrected and saved.'
            : 'Clinical measurements saved.',
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleCompleteSession() {
    // Acceptance Criterion 2: Block completing without all 4 values with a clear message
    const missing = checkAllFourVitalsPresent(vitals);
    if (missing.length > 0) {
      setBanner({
        type: 'error',
        text: `Cannot complete session: missing ${missing.join(
          ', '
        )}. All four values (Pre-Weight, Post-Weight, Pre-BP, and Post-BP) must be recorded before completing.`,
      });
      return;
    }

    const rangeErrs = validateVitalsRanges(vitals);
    setFieldErrors(rangeErrs);
    if (Object.keys(rangeErrs).length > 0) {
      setBanner({
        type: 'error',
        text: 'Cannot complete session: one or more measurements are outside valid clinical ranges.',
      });
      return;
    }

    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      await nurseApi.updateSessionVitals(sessionId, buildNumericVitalsPayload());
      const completed = await nurseApi.completeSession(sessionId, buildNumericVitalsPayload());
      setSession(completed);
      setBanner({
        type: 'success',
        text: 'Dialysis session completed successfully with all four clinical measurements.',
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkMissed(e) {
    e.preventDefault();
    if (!missedReason.trim()) {
      setBanner({ type: 'error', text: 'Please provide a reason before marking the session missed.' });
      return;
    }
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      const updated = await nurseApi.markSessionMissed(sessionId, missedReason.trim());
      setSession(updated);
      setShowMissBox(false);
      setBanner({ type: 'success', text: 'Session marked as missed.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleMoveStation(e) {
    e.preventDefault();
    if (!selectedStationId) return;
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      await nurseApi.moveSessionStation(sessionId, Number(selectedStationId));
      await loadSessionAndFreeStations();
      setBanner({ type: 'success', text: 'Session moved to the selected free station.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading dialysis session...</p>;
  }

  const flags = session?.flags || [];
  const isFlagged = flags.length > 0;
  const canStart = session?.status === 'scheduled' && !isFlagged;
  const canMoveStation = ['scheduled', 'in_progress'].includes(session?.status);
  const canMarkMissed = session?.status === 'scheduled';
  const canEditVitals = ['scheduled', 'in_progress', 'completed'].includes(session?.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <Link
            to="/dialysis/today"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Today&apos;s Worklist
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <Activity className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">
              Dialysis Session — {session?.patient?.full_name}
            </h1>
            <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
              {session?.station_code || 'Unassigned'}
            </span>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold uppercase text-teal-800">
              {String(session?.status || '').replace('_', ' ')}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Date: {formatCairoDate(session?.session_date)} · Shift:{' '}
            <strong className="capitalize">{session?.shift}</strong> · Infection Status:{' '}
            <strong className="uppercase">{session?.patient?.infection_status}</strong>
          </p>
        </div>

        {/* Start & Miss Controls */}
        <div className="flex flex-wrap gap-2">
          {session?.status === 'scheduled' && (
            <button
              type="button"
              disabled={!canStart || busy}
              onClick={handleStartSession}
              title={isFlagged ? 'Resolve session flags before starting' : 'Start session'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Play className="h-4 w-4" />
              Start Session
            </button>
          )}

          {canMarkMissed && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowMissBox((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              Mark Missed
            </button>
          )}
        </div>
      </div>

      {/* ACCEPTANCE CRITERION 1: Flagged session explicitly shows why it cannot be started */}
      {isFlagged && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="space-y-1.5 text-sm">
            <p className="font-bold">
              Session Cannot Be Started — Active Clinical / Station Flag(s)
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-amber-900">
              {flags.map((f, idx) => (
                <li key={idx}>{describeSessionFlag(f)}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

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

      {/* Mark Missed Form */}
      {showMissBox && canMarkMissed && (
        <form
          onSubmit={handleMarkMissed}
          className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-5"
        >
          <h2 className="text-sm font-bold text-rose-900">Mark Session as Missed</h2>
          <input
            required
            type="text"
            placeholder="Enter reason (e.g., Patient did not attend, hospitalized, travel)..."
            value={missedReason}
            onChange={(e) => setMissedReason(e.target.value)}
            className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowMissBox(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Missed
            </button>
          </div>
        </form>
      )}

      {session?.status === 'missed' && session?.missed_reason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <strong>Missed Reason:</strong> {session.missed_reason}
        </div>
      )}

      {/* Move to Another Free Station */}
      {canMoveStation && (
        <form
          onSubmit={handleMoveStation}
          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-teal-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Move to Another Free Station</h2>
              <p className="text-xs text-slate-500">
                Showing free stations matching patient isolation ({session?.patient?.infection_status}) on this shift.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedStationId}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {freeStations.length === 0 ? (
                <option value="">No free matching stations</option>
              ) : (
                freeStations.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.code} ({st.isolation_type || 'standard'})
                  </option>
                ))
              )}
            </select>
            <button
              type="submit"
              disabled={busy || freeStations.length === 0}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Move Station
            </button>
          </div>
        </form>
      )}

      {/* Pre & Post Weight and Blood Pressure Form (Works for In-Progress AND Post-Completion Correction) */}
      {canEditVitals && (
        <form
          onSubmit={handleSaveOrCorrectVitals}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {session?.status === 'completed'
                  ? 'Correct Clinical Measurements (Post-Completion)'
                  : 'Pre & Post Dialysis Measurements'}
              </h2>
              <p className="text-xs text-slate-500">
                All four values (Pre-Weight, Post-Weight, Pre-BP, Post-BP) are required to complete the session.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* 1. Pre Weight */}
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                1. Pre-Dialysis Weight (kg) [Range: 20 – 300]
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 74.5"
                value={vitals.pre_weight_kg}
                onChange={(e) => handleVitalChange('pre_weight_kg', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              {fieldErrors['Pre-dialysis weight (kg)'] && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors['Pre-dialysis weight (kg)']}
                </p>
              )}
            </div>

            {/* 2. Post Weight */}
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                2. Post-Dialysis Weight (kg) [Range: 20 – 300]
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 72.2"
                value={vitals.post_weight_kg}
                onChange={(e) => handleVitalChange('post_weight_kg', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              {fieldErrors['Post-dialysis weight (kg)'] && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors['Post-dialysis weight (kg)']}
                </p>
              )}
            </div>

            {/* 3. Pre BP */}
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                3. Pre-Dialysis Blood Pressure (Sys / Dia mmHg)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Sys (50-260)"
                  value={vitals.pre_bp_sys}
                  onChange={(e) => handleVitalChange('pre_bp_sys', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Dia (30-160)"
                  value={vitals.pre_bp_dia}
                  onChange={(e) => handleVitalChange('pre_bp_dia', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              {(fieldErrors['Pre-dialysis systolic BP (mmHg)'] ||
                fieldErrors['Pre-dialysis diastolic BP (mmHg)'] ||
                fieldErrors.pre_bp) && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors['Pre-dialysis systolic BP (mmHg)'] ||
                    fieldErrors['Pre-dialysis diastolic BP (mmHg)'] ||
                    fieldErrors.pre_bp}
                </p>
              )}
            </div>

            {/* 4. Post BP */}
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                4. Post-Dialysis Blood Pressure (Sys / Dia mmHg)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Sys (50-260)"
                  value={vitals.post_bp_sys}
                  onChange={(e) => handleVitalChange('post_bp_sys', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Dia (30-160)"
                  value={vitals.post_bp_dia}
                  onChange={(e) => handleVitalChange('post_bp_dia', e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              {(fieldErrors['Post-dialysis systolic BP (mmHg)'] ||
                fieldErrors['Post-dialysis diastolic BP (mmHg)'] ||
                fieldErrors.post_bp) && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors['Post-dialysis systolic BP (mmHg)'] ||
                    fieldErrors['Post-dialysis diastolic BP (mmHg)'] ||
                    fieldErrors.post_bp}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {session?.status === 'completed' ? 'Save Corrected Values' : 'Save Progress'}
            </button>

            {session?.status === 'in_progress' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleCompleteSession}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Session
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}