import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutGrid,
  PlusCircle,
  XCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import PatientPicker from '../../../shared/components/PatientPicker';

const getTodayCairo = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export default function FloorBoardPage() {
  const { role } = useAuth();
  const toast = useToast();

  const [date, setDate] = useState(getTodayCairo());
  const [shiftsData, setShiftsData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cancel session dialog state
  const [cancelTarget, setCancelTarget] = useState(null); // { id, patientName, stationCode }
  const [cancelling, setCancelling] = useState(false);

  // Make-up session modal state
  const [makeupOpen, setMakeupOpen] = useState(false);
  const [makeupPatient, setMakeupPatient] = useState(null);
  const [activePlans, setActivePlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [makeupDate, setMakeupDate] = useState(getTodayCairo());
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [savingMakeup, setSavingMakeup] = useState(false);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/dialysis/floor-board', { params: { date } });
      setShiftsData(res.data?.shifts || []);
    } catch {
      setShiftsData([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  // Load active plan when patient is picked in Make-up modal
  useEffect(() => {
    setActivePlans([]);
    setSelectedPlanId('');
    if (!makeupPatient) return;
    let active = true;
    setLoadingPlans(true);
    api
      .get('/dialysis-plans', {
        params: { patient: makeupPatient.user_id, status: 'active' },
      })
      .then((res) => {
        if (!active) return;
        const plans = res.data?.items || [];
        setActivePlans(plans);
        if (plans[0]) setSelectedPlanId(plans[0].id);
      })
      .catch(() => {
        if (active) setActivePlans([]);
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [makeupPatient]);

  const handleCancelSession = async (reason) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.post(`/dialysis-sessions/${cancelTarget.id}/cancel`, { reason });
      toast.success('Dialysis session cancelled and station freed.');
      setCancelTarget(null);
      await loadBoard();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleAddMakeup = async (e) => {
    e.preventDefault();
    if (!selectedPlanId || !makeupDate) return;
    setSavingMakeup(true);
    try {
      await api.post(`/dialysis-plans/${selectedPlanId}/sessions`, {
        session_date: makeupDate,
      });
      toast.success('Make-up dialysis session scheduled.');
      setMakeupOpen(false);
      setMakeupPatient(null);
      await loadBoard();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setSavingMakeup(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-6 w-6 text-teal-600" />
            <h1 className="text-2xl font-bold text-slate-900">Dialysis Unit Floor Board</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Station allocation by shift. Cancelled sessions are hidden automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
          />

          {(role === 'receptionist' || role === 'doctor') && (
            <button
              type="button"
              onClick={() => setMakeupOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Add Make-up Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Shifts & Stations Grid */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading floor board...
        </div>
      ) : (
        <div className="space-y-6">
          {shiftsData.map((shiftBlock) => (
            <div
              key={shiftBlock.shift}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="mb-4 text-base font-bold capitalize text-slate-900">
                {shiftBlock.shift} Shift
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(shiftBlock.stations || []).map((st) => {
                  const sess = st.session;
                  const hasFlags = sess?.flags?.length > 0;

                  return (
                    <div
                      key={st.station_id}
                      className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                        hasFlags
                          ? 'border-amber-400 bg-amber-50/70'
                          : st.station_status === 'maintenance'
                          ? 'border-rose-200 bg-rose-50/40'
                          : sess
                          ? 'border-teal-200 bg-teal-50/30'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {st.code}
                          </span>
                          <div className="flex items-center gap-1">
                            <StatusBadge status={st.isolation} />
                            {st.station_status === 'maintenance' && (
                              <StatusBadge status="maintenance" />
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                          {st.machine_serial}
                        </p>

                        {sess ? (
                          <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3">
                            <Link
                              to={`/patients/${sess.patient.user_id}`}
                              className="block text-sm font-bold text-slate-900 hover:text-teal-700 hover:underline"
                            >
                              {sess.patient.full_name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={sess.status} />
                              {sess.is_makeup && (
                                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                  Make-up
                                </span>
                              )}
                            </div>

                            {hasFlags && (
                              <div className="mt-1 flex items-start gap-1 text-xs font-semibold text-amber-800">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                                <span>{sess.flags.join(', ')}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="mt-4 text-xs font-medium text-slate-400">
                            {st.station_status === 'maintenance'
                              ? 'Unavailable (Maintenance)'
                              : 'Free Station'}
                          </p>
                        )}
                      </div>

                      {/* Receptionist Cancel Action (only for scheduled sessions, never showing clinical vitals) */}
                      {role === 'receptionist' && sess && sess.status === 'scheduled' && (
                        <div className="mt-4 border-t border-slate-200/70 pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setCancelTarget({
                                id: sess.id,
                                patientName: sess.patient.full_name,
                                stationCode: st.code,
                              })
                            }
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel Session</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Session with Required Reason */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        loading={cancelling}
        variant="danger"
        requireReason={true}
        reasonLabel="Cancellation Reason"
        title="Cancel Scheduled Dialysis Session?"
        message={`Cancel ${cancelTarget?.patientName}'s session on station ${cancelTarget?.stationCode}? Cancelled sessions are never billed and free the station.`}
        confirmLabel="Cancel Session"
        onConfirm={handleCancelSession}
        onCancel={() => setCancelTarget(null)}
      />

      {/* Add Make-up Session Modal */}
      {makeupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Add Make-up Dialysis Session</h3>
              <button
                type="button"
                onClick={() => setMakeupOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMakeup} className="mt-4 space-y-4">
              <PatientPicker
                label="Select Patient *"
                value={makeupPatient}
                onChange={(p) => setMakeupPatient(p)}
              />

              {makeupPatient && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Active Dialysis Plan *
                  </label>
                  {loadingPlans ? (
                    <p className="text-xs text-slate-500">Checking active plans...</p>
                  ) : activePlans.length === 0 ? (
                    <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-700">
                      This patient has no active dialysis plan.
                    </p>
                  ) : (
                    <select
                      value={selectedPlanId}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
                    >
                      {activePlans.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.day_pattern} · {pl.shift} shift (Dr. {pl.doctor_name})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Make-up Session Date (Outside Weekly Pattern) *
                </label>
                <input
                  type="date"
                  min={getTodayCairo()}
                  value={makeupDate}
                  onChange={(e) => setMakeupDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setMakeupOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMakeup || !selectedPlanId}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {savingMakeup ? 'Scheduling...' : 'Schedule Make-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}