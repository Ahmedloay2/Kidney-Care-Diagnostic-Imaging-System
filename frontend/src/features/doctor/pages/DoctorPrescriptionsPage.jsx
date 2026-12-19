import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Pill, Plus, Ban } from 'lucide-react';
import { doctorApi, formatCairoDate, formatDoctorName } from '../services/doctorApi';

export default function DoctorPrescriptionsPage() {
  const { userId: paramUserId } = useParams();
  const [searchParams] = useSearchParams();
  const initialPatientId = paramUserId || searchParams.get('patientId') || '';

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(initialPatientId);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const todayCairo = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
  const [form, setForm] = useState({
    drug_name: '',
    dose: '',
    frequency: '',
    start_date: todayCairo,
    end_date: '',
  });

  useEffect(() => {
    doctorApi.searchPatients('').then((res) => {
      const list = Array.isArray(res) ? res : res?.items || [];
      setPatients(list);
      if (!selectedPatientId && list.length > 0) {
        setSelectedPatientId(list[0].user_id);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedPatientId) return;
    let active = true;
    setLoading(true);
    doctorApi
      .getPatientPrescriptions(selectedPatientId)
      .then((res) => {
        if (!active) return;
        setPrescriptions(Array.isArray(res) ? res : res?.items || []);
      })
      .catch((err) => {
        if (active) setBanner({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedPatientId]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!selectedPatientId) return;
    setSaving(true);
    setBanner({ type: '', text: '' });
    try {
      const created = await doctorApi.createDirectPrescription(selectedPatientId, {
        ...form,
        end_date: form.end_date || null,
      });
      setPrescriptions((prev) => [created, ...prev]);
      setForm({
        drug_name: '',
        dose: '',
        frequency: '',
        start_date: todayCairo,
        end_date: '',
      });
      setBanner({ type: 'success', text: 'Direct prescription added (without appointment).' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleStop(rxId) {
    try {
      const updated = await doctorApi.updatePrescription(rxId, { end_date: todayCairo });
      setPrescriptions((prev) => prev.map((r) => (r.id === rxId ? updated : r)));
      setBanner({ type: 'success', text: 'Prescription stopped (end date set to today).' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Pill className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">Patient Prescriptions</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Add standalone prescriptions directly for a patient without an appointment, or stop active medications.
        </p>

        <div className="mt-4 max-w-md">
          <label className="mb-1 block text-xs font-semibold text-slate-600">Select Patient</label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {patients.map((p) => (
              <option key={p.user_id} value={p.user_id}>
                {p.full_name} ({p.national_id})
              </option>
            ))}
          </select>
        </div>
      </div>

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

      {/* Add Direct Prescription Form */}
      <form
        onSubmit={handleAdd}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-sm font-bold text-slate-900">Add Direct Prescription</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            required
            placeholder="Medication name"
            value={form.drug_name}
            onChange={(e) => setForm({ ...form, drug_name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            required
            placeholder="Dose"
            value={form.dose}
            onChange={(e) => setForm({ ...form, dose: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Frequency"
            value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              required
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
            />
            <input
              type="date"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !selectedPatientId}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Add Prescription'}
          </button>
        </div>
      </form>

      {/* Prescriptions Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading prescriptions...</p>
        ) : prescriptions.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No prescriptions for this patient.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Medication</th>
                  <th className="px-6 py-3.5">Dose &amp; Frequency</th>
                  <th className="px-6 py-3.5">Period</th>
                  <th className="px-6 py-3.5">Doctor</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prescriptions.map((rx) => {
                  const isStopped = rx.end_date && rx.end_date <= todayCairo;
                  return (
                    <tr key={rx.id}>
                      <td className="px-6 py-4 font-semibold text-slate-900">{rx.drug_name}</td>
                      <td className="px-6 py-4 text-slate-700">
                        {rx.dose} · {rx.frequency}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {formatCairoDate(rx.start_date)} &rarr;{' '}
                        {rx.end_date ? formatCairoDate(rx.end_date) : 'Ongoing'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDoctorName(rx.doctor?.full_name || rx.doctor_name)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {!isStopped ? (
                          <button
                            type="button"
                            onClick={() => handleStop(rx.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Stop
                          </button>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                            Stopped
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}