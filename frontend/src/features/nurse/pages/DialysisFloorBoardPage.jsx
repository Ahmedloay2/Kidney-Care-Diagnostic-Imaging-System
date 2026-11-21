import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid, AlertTriangle, Shield } from 'lucide-react';
import { nurseApi, getTodayCairo, describeSessionFlag } from '../services/nurseApi';

const SHIFTS = [
  { key: 'morning', label: 'Morning Shift' },
  { key: 'afternoon', label: 'Afternoon Shift' },
  { key: 'evening', label: 'Evening Shift' },
];

const ISOLATION_BADGE = {
  standard: 'bg-slate-100 text-slate-700 border-slate-200',
  hbv: 'bg-rose-50 text-rose-700 border-rose-200',
  hcv: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function DialysisFloorBoardPage() {
  const [date, setDate] = useState(getTodayCairo());
  const [selectedShift, setSelectedShift] = useState('all');
  const [stations, setStations] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([nurseApi.getStations(), nurseApi.getDialysisSessions({ date })])
      .then(([stRes, sessRes]) => {
        if (!active) return;
        const stList = Array.isArray(stRes) ? stRes : stRes?.items || [];
        const sessList = Array.isArray(sessRes) ? sessRes : sessRes?.items || [];
        // Cancelled sessions are strictly hidden on the floor board
        setStations(stList);
        setSessions(sessList.filter((s) => s.status !== 'cancelled'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const visibleShifts =
    selectedShift === 'all' ? SHIFTS : SHIFTS.filter((s) => s.key === selectedShift);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <LayoutGrid className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">Dialysis Floor Board</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Real-time station occupancy by shift with isolation designations and clinical flags (cancelled sessions hidden).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={selectedShift}
            onChange={(e) => setSelectedShift(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Shifts</option>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="evening">Evening</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="p-8 text-center text-sm text-slate-400">Loading floor board...</p>
      ) : (
        <div className="space-y-8">
          {visibleShifts.map((shift) => {
            const shiftSessions = sessions.filter((s) => s.shift === shift.key);

            return (
              <section key={shift.key} className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  {shift.label}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {stations.map((st) => {
                    const occupant = shiftSessions.find(
                      (s) => String(s.station_id) === String(st.id) || s.station_code === st.code
                    );
                    const iso = (st.isolation_type || 'standard').toLowerCase();
                    const flags = occupant?.flags || [];

                    return (
                      <div
                        key={`${shift.key}-${st.id}`}
                        className={`rounded-xl border p-4 shadow-xs transition ${
                          st.is_active === false
                            ? 'border-slate-300 bg-slate-100 opacity-75'
                            : occupant
                            ? 'border-teal-200 bg-white'
                            : 'border-dashed border-slate-300 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-base font-bold text-slate-900">
                            {st.code}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                              ISOLATION_BADGE[iso] || ISOLATION_BADGE.standard
                            }`}
                          >
                            <Shield className="h-3 w-3" />
                            {iso}
                          </span>
                        </div>

                        {st.is_active === false ? (
                          <p className="mt-3 text-xs font-semibold text-slate-500">
                            Station Out of Service
                          </p>
                        ) : occupant ? (
                          <div className="mt-3 space-y-2">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {occupant.patient?.full_name}
                              </p>
                              <p className="text-xs capitalize text-slate-500">
                                Status: <strong>{String(occupant.status).replace('_', ' ')}</strong>
                              </p>
                            </div>

                            {flags.length > 0 && (
                              <div className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-900">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                                <span>{flags.map((f) => describeSessionFlag(f)).join(' ')}</span>
                              </div>
                            )}

                            <Link
                              to={`/dialysis/sessions/${occupant.id}`}
                              className="inline-block text-xs font-semibold text-teal-600 hover:underline"
                            >
                              Open Session &rarr;
                            </Link>
                          </div>
                        ) : (
                          <p className="mt-3 text-xs font-medium text-emerald-700">Available</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}