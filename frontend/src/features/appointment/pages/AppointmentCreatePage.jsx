import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, Clock } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import PatientPicker from '../../../shared/components/PatientPicker';
import DoctorPicker from '../../../shared/components/DoctorPicker';
import { FormSelect } from '../../../shared/components/FormField';

const getTodayCairo = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export default function AppointmentCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const prefillPatientId = searchParams.get('patientId');

  const [patient, setPatient] = useState(null);
  const [doctorId, setDoctorId] = useState('');
  const [type, setType] = useState('consultation');
  const [date, setDate] = useState(getTodayCairo());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Prefill patient if navigated from PatientChartPage
  useEffect(() => {
    if (!prefillPatientId) return;
    api
      .get(`/patients/${prefillPatientId}`)
      .then((res) => setPatient(res.data))
      .catch(() => {});
  }, [prefillPatientId]);

  // Fetch available free slots when doctor + date change
  useEffect(() => {
    setSelectedSlot('');
    if (!doctorId || !date) {
      setSlots([]);
      return;
    }
    let active = true;
    setLoadingSlots(true);
    api
      .get(`/doctors/${doctorId}/slots`, { params: { date } })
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
  }, [doctorId, date]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!patient) {
      toast.error('Please select a patient.');
      return;
    }
    if (!doctorId) {
      toast.error('Please select a doctor.');
      return;
    }
    if (!selectedSlot) {
      toast.error('Please choose an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/appointments', {
        patient_id: patient.user_id,
        doctor_id: doctorId,
        type,
        scheduled_at: selectedSlot,
      });
      toast.success('Appointment booked successfully.');
      navigate('/appointments');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/appointments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Appointments</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Book New Appointment</h1>
        <p className="mt-1 text-sm text-slate-500">
          Schedule a nephrology consultation or CT scan read on an available slot.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <PatientPicker
          label="Patient *"
          value={patient}
          onChange={(p) => setPatient(p)}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DoctorPicker
            label="Nephrologist *"
            value={doctorId}
            onChange={(val) => setDoctorId(val)}
          />

          <FormSelect
            label="Appointment Type *"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="consultation">Consultation</option>
            <option value="ct_read">CT Read</option>
          </FormSelect>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Appointment Date *
          </label>
          <input
            type="date"
            min={getTodayCairo()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        {/* Free Slots Grid */}
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Clock className="h-4 w-4 text-teal-600" />
            <span>Available Time Slots *</span>
          </label>

          {!doctorId ? (
            <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              Select a doctor and date to view free time slots.
            </p>
          ) : loadingSlots ? (
            <p className="p-4 text-center text-xs text-slate-500">Loading available slots...</p>
          ) : slots.length === 0 ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-xs font-medium text-amber-800">
              No working slots available on this date (off-day, holiday, or past date).
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const timeLabel = slot.starts_at.slice(11, 16);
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
                        ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-teal-500 hover:bg-teal-50'
                    }`}
                  >
                    {timeLabel}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Link
            to="/appointments"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || !selectedSlot}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
          >
            <CalendarCheck className="h-4 w-4" />
            <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}