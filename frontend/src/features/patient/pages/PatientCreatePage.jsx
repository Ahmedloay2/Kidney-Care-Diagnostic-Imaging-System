import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, UserCheck, ShieldAlert } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import { FormInput, FormSelect } from '../../../shared/components/FormField';
import { parseEgyptianNationalId } from '../../../shared/utils/egyptianNationalId';

export default function PatientCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    national_id: '',
    full_name: '',
    phone: '',
    vascular_access: '',
    insurance_provider: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const parsedId = useMemo(
    () => parseEgyptianNationalId(form.national_id),
    [form.national_id]
  );

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!parsedId.valid) {
      nextErrors.national_id =
        parsedId.error || 'Please enter a valid 14-digit Egyptian National ID.';
    }
    if (!form.full_name.trim()) {
      nextErrors.full_name = 'Full name is required.';
    }
    if (!form.phone.trim()) {
      nextErrors.phone = 'Mobile phone number is required.';
    } else if (!/^(\+201|01)[0125]\d{8}$/.test(form.phone.trim().replace(/\s+/g, ''))) {
      nextErrors.phone = 'Enter a valid Egyptian mobile number (e.g., 01012345678).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      // Note: infection_status is intentionally omitted (always starts as 'unknown' on backend)
      const payload = {
        national_id: form.national_id.trim(),
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        ...(form.vascular_access ? { vascular_access: form.vascular_access } : {}),
        ...(form.insurance_provider.trim()
          ? { insurance_provider: form.insurance_provider.trim() }
          : {}),
      };
      const res = await api.post('/patients', payload);
      toast.success('Patient registered and portal account created.');
      navigate(`/patients/${res.data.user_id}`);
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
          to="/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patients</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Register New Patient</h1>
        <p className="mt-1 text-sm text-slate-500">
          Creates both the clinical patient record and portal login account in one step.
        </p>
      </div>

      {/* Phone & Default Password Reminder */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
        <div>
          <p className="font-semibold">Patient Portal Login &amp; Default Password Reminder</p>
          <p className="mt-0.5 text-xs text-sky-800">
            The patient will sign in using their registered <strong>phone number</strong> and the
            clinic&apos;s <strong>default password</strong>, and will be prompted to set a new
            password on first login.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <FormInput
          label="Egyptian National ID (14 digits) *"
          maxLength={14}
          inputMode="numeric"
          placeholder="e.g. 29005140101234"
          value={form.national_id}
          onChange={handleChange('national_id')}
          error={errors.national_id}
        />

        {/* Auto-derived DOB & Gender Preview */}
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Date of Birth (Auto-derived)
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900">
              {parsedId.valid ? `${parsedId.date_of_birth} (${parsedId.age} yrs)` : '—'}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Gender (Auto-derived)
            </span>
            <p className="mt-1 text-sm font-bold capitalize text-slate-900">
              {parsedId.valid ? parsedId.gender : '—'}
            </p>
          </div>
        </div>

        <FormInput
          label="Full Name *"
          placeholder="e.g. Mahmoud Ibrahim Hassan"
          value={form.full_name}
          onChange={handleChange('full_name')}
          error={errors.full_name}
        />

        <FormInput
          label="Mobile Phone Number *"
          placeholder="e.g. 01000000005"
          value={form.phone}
          onChange={handleChange('phone')}
          error={errors.phone}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormSelect
            label="Vascular Access (Optional)"
            value={form.vascular_access}
            onChange={handleChange('vascular_access')}
          >
            <option value="">Not specified</option>
            <option value="AVF">AVF (Arteriovenous Fistula)</option>
            <option value="AVG">AVG (Arteriovenous Graft)</option>
            <option value="CVC">CVC (Central Venous Catheter)</option>
          </FormSelect>

          <FormInput
            label="Insurance Provider (Optional)"
            placeholder="e.g. Misr Insurance, AXA..."
            value={form.insurance_provider}
            onChange={handleChange('insurance_provider')}
          />
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Infection status starts as <strong>Unknown</strong> and can only be updated by a
            nephrologist after screening.
          </span>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <Link
            to="/patients"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
          >
            <UserCheck className="h-4 w-4" />
            <span>{submitting ? 'Registering...' : 'Register Patient'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}