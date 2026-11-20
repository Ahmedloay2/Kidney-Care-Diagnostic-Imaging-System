import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Lock } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { FormInput, FormSelect } from '../../../shared/components/FormField';

export default function PatientEditPage() {
  const { userId } = useParams();
  const { role } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [patient, setPatient] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    insurance_provider: '',
    vascular_access: '',
    infection_status: 'unknown',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get(`/patients/${userId}`)
      .then((res) => {
        if (!active) return;
        const p = res.data;
        setPatient(p);
        setForm({
          full_name: p.full_name || '',
          phone: p.phone || '',
          insurance_provider: p.insurance_provider || '',
          vascular_access: p.vascular_access || '',
          infection_status: p.infection_status || 'unknown',
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) {
      toast.error('Full name and phone are required.');
      return;
    }

    setSaving(true);
    try {
      // Receptionist sends ONLY name, phone, and insurance_provider (sending clinical fields returns 403)
      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        insurance_provider: form.insurance_provider.trim() || null,
      };
      if (role === 'doctor') {
        payload.vascular_access = form.vascular_access || null;
        payload.infection_status = form.infection_status;
      }

      await api.patch(`/patients/${userId}`, payload);
      toast.success('Patient details updated.');
      navigate(`/patients/${userId}`);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading patient details...</div>;
  }

  if (!patient) {
    return <div className="p-8 text-center text-sm text-slate-500">Patient not found.</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to={`/patients/${userId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patient Chart</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Edit Patient Demographics</h1>
        <p className="mt-1 text-sm text-slate-500">
          National ID, date of birth, and gender are immutable once registered.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {/* Immutable Identity Fields */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
          <div>
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Lock className="h-3 w-3" /> National ID
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-slate-800">{patient.national_id}</p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Lock className="h-3 w-3" /> Date of Birth
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-slate-800">{patient.date_of_birth}</p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Lock className="h-3 w-3" /> Gender
            </span>
            <p className="mt-1 text-sm font-bold capitalize text-slate-800">{patient.gender}</p>
          </div>
        </div>

        <FormInput
          label="Full Name *"
          value={form.full_name}
          onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
        />

        <FormInput
          label="Mobile Phone *"
          value={form.phone}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
        />

        <FormInput
          label="Insurance Provider"
          placeholder="Leave blank if self-pay"
          value={form.insurance_provider}
          onChange={(e) => setForm((p) => ({ ...p, insurance_provider: e.target.value }))}
        />

        {/* Doctor-only fields (hidden from Receptionist) */}
        {role === 'doctor' && (
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <FormSelect
              label="Vascular Access (Doctor Only)"
              value={form.vascular_access}
              onChange={(e) => setForm((p) => ({ ...p, vascular_access: e.target.value }))}
            >
              <option value="">Not specified</option>
              <option value="AVF">AVF</option>
              <option value="AVG">AVG</option>
              <option value="CVC">CVC</option>
            </FormSelect>

            <FormSelect
              label="Infection Status (Doctor Only)"
              value={form.infection_status}
              onChange={(e) => setForm((p) => ({ ...p, infection_status: e.target.value }))}
            >
              <option value="unknown">Unknown</option>
              <option value="none">None</option>
              <option value="HBV">HBV</option>
              <option value="HCV">HCV</option>
            </FormSelect>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Link
            to={`/patients/${userId}`}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}