import { useEffect, useState, useCallback } from 'react';
import { Plus, Edit2, AlertTriangle, ArrowRightLeft } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import DataTable from '../../../shared/components/DataTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import FormField from '../../../shared/components/FormField';
import { parseApiError } from '../../../shared/utils/apiError';

export default function StationsPage() {
  const toast = useToast();
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [form, setForm] = useState({ code: '', machine_serial: '', isolation: 'none', status: 'available' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Moved & Flagged Sessions from PATCH /stations/{id}
  const [impactReport, setImpactReport] = useState({ moved: [], flagged: [] });

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/stations');
      const payload = res?.data ?? res;
      setStations(Array.isArray(payload) ? payload : payload?.items || []);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load stations.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const openCreate = () => {
    setEditingStation(null);
    setForm({ code: '', machine_serial: '', isolation: 'none', status: 'available' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (station) => {
    setEditingStation(station);
    setForm({
      code: station.code,
      machine_serial: station.machine_serial,
      isolation: station.isolation,
      status: station.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      if (editingStation) {
        const res = await api.patch(`/stations/${editingStation.id}`, {
          code: form.code.trim(),
          machine_serial: form.machine_serial.trim(),
          isolation: form.isolation,
          status: form.status,
        });
        const payload = res?.data || res;
        const moved = payload?.moved_sessions || [];
        const flagged = payload?.flagged_sessions || [];
        setImpactReport({ moved, flagged });
        toast?.success?.(`Station ${form.code} updated.`);
      } else {
        await api.post('/stations', {
          code: form.code.trim(),
          machine_serial: form.machine_serial.trim(),
          isolation: form.isolation,
          status: form.status,
        });
        toast?.success?.(`Station ${form.code} added.`);
      }
      setModalOpen(false);
      fetchStations();
    } catch (err) {
      setFormError(parseApiError(err)?.message || err.response?.data?.detail || 'Failed to save station.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'code', header: 'Station Code', render: (s) => <span className="font-mono font-semibold text-slate-900">{s.code}</span> },
    { key: 'machine_serial', header: 'Machine Serial', render: (s) => <span className="font-mono text-xs text-slate-600">{s.machine_serial}</span> },
    {
      key: 'isolation',
      header: 'Isolation Type',
      render: (s) => <StatusBadge status={s.isolation} label={s.isolation === 'none' ? 'Standard (None)' : s.isolation} />,
    },
    {
      key: 'status',
      header: 'Operational Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <button
          type="button"
          onClick={() => openEdit(s)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-teal-700"
        >
          <Edit2 className="h-3.5 w-3.5" />
          Configure
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dialysis Stations</h1>
          <p className="text-sm text-slate-500">Manage station availability, maintenance status, and isolation designations.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Add Station
        </button>
      </div>

      {/* Re-placement Impact Banner from PATCH /stations/{id} */}
      {(impactReport.moved.length > 0 || impactReport.flagged.length > 0) && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center justify-between">
            <span className="font-bold">Session Re-allocation Summary</span>
            <button
              type="button"
              onClick={() => setImpactReport({ moved: [], flagged: [] })}
              className="text-xs font-medium text-amber-700 underline"
            >
              Dismiss
            </button>
          </div>
          {impactReport.moved.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 font-semibold text-teal-800">
                <ArrowRightLeft className="h-4 w-4" />
                Auto-Moved Sessions ({impactReport.moved.length}):
              </p>
              <ul className="mt-1 list-disc pl-6 text-xs text-slate-700">
                {impactReport.moved.map((m, i) => (
                  <li key={i}>
                    {m.patient_name || m.session_id} on {m.session_date} → moved to <strong>{m.new_station_code || m.station_code}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {impactReport.flagged.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 font-semibold text-rose-700">
                <AlertTriangle className="h-4 w-4" />
                Flagged Sessions Requiring Manual Attention ({impactReport.flagged.length}):
              </p>
              <ul className="mt-1 list-disc pl-6 text-xs text-rose-800">
                {impactReport.flagged.map((f, i) => (
                  <li key={i}>
                    {f.patient_name || f.session_id} on {f.session_date} — {f.reason || 'Isolation or maintenance mismatch'}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <DataTable columns={columns} data={stations} loading={loading} emptyMessage="No dialysis stations configured yet." />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editingStation ? `Configure Station ${editingStation.code}` : 'Add Dialysis Station'}
            </h2>
            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <FormField label="Station Code" required>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g. ST-05"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </FormField>

              <FormField label="Machine Serial" required>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={form.machine_serial}
                  onChange={(e) => setForm({ ...form, machine_serial: e.target.value })}
                  placeholder="e.g. FRES-4008S-05"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </FormField>

              <FormField label="Isolation Designation" required>
                <select
                  value={form.isolation}
                  onChange={(e) => setForm({ ...form, isolation: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value="none">None (Standard)</option>
                  <option value="HBV">HBV Isolation</option>
                  <option value="HCV">HCV Isolation</option>
                </select>
              </FormField>

              <FormField label="Status" required>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                >
                  <option value="available">Available</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </FormField>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : editingStation ? 'Save Changes' : 'Add Station'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}