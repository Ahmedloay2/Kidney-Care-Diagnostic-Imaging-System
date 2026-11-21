import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  UserCheck,
  XCircle,
  UserX,
  Clock,
  AlertTriangle,
  Settings2,
} from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import DoctorPicker from '../../../shared/components/DoctorPicker';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';

const getTodayCairo = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export default function AppointmentsListPage() {
  const { role } = useAuth();
  const toast = useToast();

  const [date, setDate] = useState(getTodayCairo());
  const [doctorId, setDoctorId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [confirmState, setConfirmState] = useState(null); // { id, action, patientName }
  const [actionLoading, setActionLoading] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/appointments', {
        params: {
          date: date || undefined,
          doctor: doctorId || undefined,
          status: statusFilter || undefined,
          page: 1,
          page_size: 100,
        },
      });
      setAppointments(res.data?.items || []);
    } catch {
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  }, [date, doctorId, statusFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleQuickAction = async (id, action) => {
    setActionLoading(true);
    try {
      await api.post(`/appointments/${id}/${action}`);
      const labels = {
        'check-in': 'Patient checked in successfully.',
        cancel: 'Appointment cancelled.',
        'no-show': 'Appointment marked as no-show.',
      };
      toast.success(labels[action] || 'Appointment updated.');
      setConfirmState(null);
      await loadAppointments();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
      setConfirmState(null);
    } finally {
      setActionLoading(false);
    }
  };

  const todayStr = getTodayCairo();
  const now = new Date();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daily Appointments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage daily consultations and CT read bookings, check-ins, and status updates.
          </p>
        </div>

        {role === 'receptionist' && (
          <Link
            to="/appointments/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Book Appointment</span>
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <DoctorPicker
          label="Filter by Doctor"
          value={doctorId}
          onChange={(val) => setDoctorId(val)}
        />

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="checked_in">Checked In</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No appointments found for the selected filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Time</th>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Doctor</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((appt) => {
                  const apptDate = new Date(appt.scheduled_at);
                  const isOverdue = appt.status === 'booked' && apptDate < now;
                  const isToday = appt.scheduled_at.startsWith(todayStr);
                  const blockedByStudy =
                    appt.type === 'ct_read' &&
                    Boolean(appt.has_linked_study || appt.study_uid);
                  const patientUuid = appt.patient.user_id || appt.patient.id;
                  const patientSubText = [
                    appt.patient.national_id,
                    appt.patient.phone,
                  ]
                    .filter(Boolean)
                    .join(' • ');

                  return (
                    <tr
                      key={appt.id}
                      className={
                        isOverdue
                          ? 'bg-amber-50/70 transition hover:bg-amber-50'
                          : 'transition hover:bg-slate-50'
                      }
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>{appt.scheduled_at.slice(11, 16)}</span>
                        </div>
                        {isOverdue && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                            <AlertTriangle className="h-3 w-3" /> Overdue
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <Link
                          to={`/patients/${patientUuid}`}
                          className="font-semibold text-slate-900 hover:text-teal-700 hover:underline"
                        >
                          {appt.patient.full_name}
                        </Link>
                        {patientSubText && (
                          <p className="font-mono text-xs text-slate-500">
                            {patientSubText}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-slate-700">
                        {appt.doctor.full_name}
                      </td>

                      <td className="px-4 py-3.5 capitalize text-slate-700">
                        {appt.type.replace('_', ' ')}
                        {blockedByStudy && (
                          <span className="ml-2 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            Study Linked
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {role === 'receptionist' &&
                            appt.status === 'booked' &&
                            isToday && (
                              <button
                                type="button"
                                onClick={() => handleQuickAction(appt.id, 'check-in')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Check-in</span>
                              </button>
                            )}

                          {role === 'receptionist' &&
                            appt.status === 'booked' &&
                            isOverdue &&
                            !blockedByStudy && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    id: appt.id,
                                    action: 'no-show',
                                    patientName: appt.patient.full_name,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                <span>No-Show</span>
                              </button>
                            )}

                          {role === 'receptionist' &&
                            ['booked', 'checked_in'].includes(appt.status) &&
                            !blockedByStudy && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    id: appt.id,
                                    action: 'cancel',
                                    patientName: appt.patient.full_name,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Cancel</span>
                              </button>
                            )}

                          <Link
                            to={`/appointments/${appt.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Settings2 className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        loading={actionLoading}
        variant="danger"
        title={
          confirmState?.action === 'no-show'
            ? 'Mark Appointment as No-Show?'
            : 'Cancel Appointment?'
        }
        message={
          confirmState?.action === 'no-show'
            ? `Record that ${confirmState?.patientName} did not attend this scheduled appointment?`
            : `Cancel the appointment for ${confirmState?.patientName} and free the doctor's slot?`
        }
        confirmLabel={confirmState?.action === 'no-show' ? 'Mark No-Show' : 'Cancel Appointment'}
        onConfirm={() => handleQuickAction(confirmState.id, confirmState.action)}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}