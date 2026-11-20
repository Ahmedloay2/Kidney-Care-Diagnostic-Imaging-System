import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  UserCheck,
  XCircle,
  UserX,
  Clock,
} from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';

const getTodayCairo = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const toast = useToast();

  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(true);

  const [newDate, setNewDate] = useState(getTodayCairo());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const [confirmAction, setConfirmAction] = useState(null); // 'cancel' | 'no-show'
  const [actionLoading, setActionLoading] = useState(false);

  const loadAppointment = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/appointments/${id}`);
      setAppt(res.data);
      if (res.data?.scheduled_at) {
        setNewDate(res.data.scheduled_at.slice(0, 10));
      }
    } catch {
      setAppt(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAppointment();
  }, [loadAppointment]);

  useEffect(() => {
    if (!appt || appt.status !== 'booked' || !newDate) return;
    let active = true;
    const doctorUuid = appt.doctor.user_id || appt.doctor.id;
    setSelectedSlot('');
    setLoadingSlots(true);
    api
      .get(`/doctors/${doctorUuid}/slots`, { params: { date: newDate } })
      .then((res) => {
        if (active) setSlots(res.data?.slots || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [appt, newDate]);

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setRescheduling(true);
    try {
      await api.post(`/appointments/${id}/reschedule`, {
        scheduled_at: selectedSlot,
      });
      toast.success('Appointment rescheduled.');
      await loadAppointment();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setRescheduling(false);
    }
  };

  const handleStatusAction = async (action) => {
    setActionLoading(true);
    try {
      await api.post(`/appointments/${id}/${action}`);
      toast.success(`Appointment marked as ${action.replace('-', ' ')}.`);
      setConfirmAction(null);
      await loadAppointment();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
      setConfirmAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading appointment...</div>;
  }

  if (!appt) {
    return <div className="p-8 text-center text-sm text-slate-500">Appointment not found.</div>;
  }

  const todayStr = getTodayCairo();
  const isToday = appt.scheduled_at.startsWith(todayStr);
  const isPast = new Date(appt.scheduled_at) < new Date();
  const blockedByStudy =
    appt.type === 'ct_read' && Boolean(appt.has_linked_study || appt.study_uid);
  const patientUuid = appt.patient.user_id || appt.patient.id;
  const patientSubText = [appt.patient.national_id, appt.patient.phone]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/appointments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Appointments</span>
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Appointment Details</h1>
          <StatusBadge status={appt.status} />
        </div>
      </div>

      {/* Summary Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">Patient</span>
            <p className="mt-1 text-base font-bold text-slate-900">
              <Link
                to={`/patients/${patientUuid}`}
                className="text-teal-700 hover:underline"
              >
                {appt.patient.full_name}
              </Link>
            </p>
            {patientSubText && (
              <p className="font-mono text-xs text-slate-500">{patientSubText}</p>
            )}
          </div>

          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">Doctor</span>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {appt.doctor.full_name}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">
              Scheduled Date &amp; Time
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900">
              {appt.scheduled_at.replace('T', ' ').slice(0, 16)}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">Visit Type</span>
            <p className="mt-1 text-sm font-semibold capitalize text-slate-900">
              {appt.type.replace('_', ' ')}
            </p>
          </div>
        </div>

        {/* Status Actions */}
        {role === 'receptionist' && ['booked', 'checked_in'].includes(appt.status) && (
          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            {appt.status === 'booked' && isToday && (
              <button
                type="button"
                onClick={() => handleStatusAction('check-in')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <UserCheck className="h-4 w-4" />
                <span>Check-In Patient</span>
              </button>
            )}

            {appt.status === 'booked' && isPast && !blockedByStudy && (
              <button
                type="button"
                onClick={() => setConfirmAction('no-show')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <UserX className="h-4 w-4" />
                <span>Mark No-Show</span>
              </button>
            )}

            {!blockedByStudy ? (
              <button
                type="button"
                onClick={() => setConfirmAction('cancel')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" />
                <span>Cancel Appointment</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-indigo-700">
                Linked to an imported CT study (cannot be cancelled or marked no-show).
              </span>
            )}
          </div>
        )}
      </div>

      {/* Reschedule Section (Only for Receptionist when status === 'booked') */}
      {role === 'receptionist' && appt.status === 'booked' && (
        <form
          onSubmit={handleReschedule}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">Reschedule Appointment</h2>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Choose New Date
            </label>
            <input
              type="date"
              min={todayStr}
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Clock className="h-4 w-4 text-teal-600" />
              <span>Available Slots for {appt.doctor.full_name}</span>
            </label>
            {loadingSlots ? (
              <p className="text-xs text-slate-500">Loading slots...</p>
            ) : slots.length === 0 ? (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                No slots available on this date.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => {
                  const isSelected = selectedSlot === slot.starts_at;
                  return (
                    <button
                      key={slot.starts_at}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot.starts_at)}
                      className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition ${
                        !slot.available
                          ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through'
                          : isSelected
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50'
                      }`}
                    >
                      {slot.starts_at.slice(11, 16)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={rescheduling || !selectedSlot}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        loading={actionLoading}
        variant="danger"
        title={confirmAction === 'no-show' ? 'Mark as No-Show?' : 'Cancel Appointment?'}
        message={`Are you sure you want to ${
          confirmAction === 'no-show' ? 'mark this visit as no-show' : 'cancel this appointment'
        }?`}
        confirmLabel={confirmAction === 'no-show' ? 'Mark No-Show' : 'Cancel Appointment'}
        onConfirm={() => handleStatusAction(confirmAction)}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}