import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { doctorApi, formatCairoDate } from '../services/doctorApi';

export default function EditPatientClinicalPage() {
  const { userId } = useParams();
  const [patient, setPatient] = useState(null);
  const [vascularAccess, setVascularAccess] = useState('');
  const [infectionStatus, setInfectionStatus] = useState('unknown');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    doctorApi
      .getPatient(userId)
      .then((data) => {
        if (!active) return;
        setPatient(data);
        setVascularAccess(data.vascular_access || '');
        setInfectionStatus(data.infection_status || 'unknown');
      })
      .catch((err) => {
        if (active) setMessage({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const updated = await doctorApi.updatePatientClinical(userId, {
        vascular_access: vascularAccess || null,
        infection_status: infectionStatus,
      });
      setPatient(updated);
      setMessage({
        type: 'success',
        text: 'Clinical vascular access and infection status updated successfully.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading patient record...</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link
          to={`/patients/${userId}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Patient Chart
        </Link>
        <div className="mt-2 flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            Edit Clinical Status — {patient?.full_name}
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Only doctors can set vascular access and serology infection status. Changing infection status re-evaluates future dialysis station isolation.
        </p>
      </div>

      {message.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
            message.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-xs">
          <div>
            <span className="text-slate-400">National ID (Immutable)</span>
            <p className="font-mono font-semibold text-slate-800">{patient?.national_id}</p>
          </div>
          <div>
            <span className="text-slate-400">DOB / Gender (Immutable)</span>
            <p className="font-medium capitalize text-slate-800">
              {formatCairoDate(patient?.date_of_birth)} · {patient?.gender}
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Vascular Access
          </label>
          <select
            value={vascularAccess}
            onChange={(e) => setVascularAccess(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">Not Set / None</option>
            <option value="AVF">AVF (Arteriovenous Fistula)</option>
            <option value="AVG">AVG (Arteriovenous Graft)</option>
            <option value="CVC">CVC (Central Venous Catheter)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Infection / Isolation Status *
          </label>
          <select
            value={infectionStatus}
            onChange={(e) => setInfectionStatus(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="unknown">Unknown (Blocks Dialysis Plan Creation)</option>
            <option value="none">None (Negative — Standard Station)</option>
            <option value="HBV">HBV Positive (Requires HBV Isolation Station)</option>
            <option value="HCV">HCV Positive (Requires HCV Isolation Station)</option>
          </select>
        </div>

        <div className="flex justify-end gap-3">
          <Link
            to={`/patients/${userId}`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Clinical Status'}
          </button>
        </div>
      </form>
    </div>
  );
}