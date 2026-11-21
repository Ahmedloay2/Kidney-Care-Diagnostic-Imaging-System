import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  LayoutGrid,
  PlayCircle,
  User,
  Calendar,
} from 'lucide-react';
import {
  nurseApi,
  getTodayCairo,
  describeSessionFlag,
} from '../services/nurseApi';

const SHIFTS = [
  { key: 'morning', label: 'Morning Shift' },
  { key: 'afternoon', label: 'Afternoon Shift' },
  { key: 'evening', label: 'Evening Shift' },
];

const STATUS_BADGE = {
  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  in_progress: 'bg-amber-50 text-amber-800 border-amber-300',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  missed: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function NurseTodayWorklistPage() {
  const [date, setDate] = useState(getTodayCairo());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    nurseApi
      .getTodaySessions(date)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : res?.items || res?.sessions || [];
        setSessions(list);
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
  }, [date]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">Dialysis Floor Worklist</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Daily hemodialysis sessions grouped by shift. Review safety flags before starting a session.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-sm font-medium text-slate-700 focus:outline-none"
            />
          </div>
          <Link
            to="/dialysis/floor-board"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <LayoutGrid className="h-4 w-4" />
            Floor Board
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="p-8 text-center text-sm text-slate-400">Loading dialysis worklist...</p>
      ) : (
        <div className="space-y-6">
          {SHIFTS.map((shift) => {
            const shiftSessions = sessions.filter((s) => s.shift === shift.key);
            return (
              <section
                key={shift.key}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-3.5">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    {shift.label}
                  </h2>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-600 shadow-xs">
                    {shiftSessions.length} session(s)
                  </span>
                </div>

                {shiftSessions.length === 0 ? (
                  <p className="px-6 py-6 text-sm text-slate-400">
                    No sessions scheduled for this shift.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {shiftSessions.map((s) => {
                      const flags = s.flags || [];
                      const isFlagged = flags.length > 0;
                      const patientId = s.patient?.user_id;

                      return (
                        <div
                          key={s.id}
                          className="flex flex-col justify-between gap-4 p-5 hover:bg-slate-50/60 lg:flex-row lg:items-center"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                                {s.station_code || 'NO-ST'}
                              </span>
                              <span className="font-bold text-slate-900">
                                {s.patient?.full_name}
                              </span>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                  STATUS_BADGE[s.status] || 'bg-slate-50 text-slate-700'
                                }`}
                              >
                                {String(s.status).replace('_', ' ')}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
                                Infection: {s.patient?.infection_status || 'unknown'}
                              </span>
                            </div>

                            {isFlagged && (
                              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                <div>
                                  <span className="font-bold">Flagged Session (Cannot Start): </span>
                                  {flags.map((f) => describeSessionFlag(f)).join(' | ')}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {patientId && (
                              <Link
                                to={`/patients/${patientId}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <User className="h-3.5 w-3.5" />
                                Chart
                              </Link>
                            )}
                            <Link
                              to={`/dialysis/sessions/${s.id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              {s.status === 'scheduled'
                                ? 'Open / Start'
                                : s.status === 'in_progress'
                                ? 'Record Vitals & Complete'
                                : 'View / Correct'}
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}