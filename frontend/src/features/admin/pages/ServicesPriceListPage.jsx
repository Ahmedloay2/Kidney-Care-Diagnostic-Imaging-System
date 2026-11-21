import { useEffect, useState, useCallback } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import DataTable from '../../../shared/components/DataTable';
import FormField from '../../../shared/components/FormField';
import { parseApiError } from '../../../shared/utils/apiError';

const CATEGORIES = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'ct_read', label: 'CT Read' },
  { value: 'dialysis', label: 'Dialysis Session' },
];

export default function ServicesPriceListPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'consultation', price_egp: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/services');
      const payload = res?.data ?? res;
      setServices(Array.isArray(payload) ? payload : payload?.items || []);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load price list.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const openCreate = () => {
    setEditingService(null);
    setForm({ name: '', category: 'consultation', price_egp: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (service) => {
    setEditingService(service);
    setForm({ name: service.name, category: service.category, price_egp: String(service.price_egp) });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const numericPrice = Number(form.price_egp);
    if (!numericPrice || numericPrice <= 0) {
      setFormError('Price must be greater than 0 EGP.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingService) {
        await api.patch(`/services/${editingService.id}`, {
          name: form.name.trim(),
          price_egp: numericPrice,
        });
        toast?.success?.('Service updated. Existing invoices keep their original price.');
      } else {
        await api.post('/services', {
          name: form.name.trim(),
          category: form.category,
          price_egp: numericPrice,
        });
        toast?.success?.('Service added to price list.');
      }
      setModalOpen(false);
      fetchServices();
    } catch (err) {
      setFormError(parseApiError(err)?.message || err.response?.data?.detail || 'Failed to save service.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredServices = categoryFilter
    ? services.filter((s) => s.category === categoryFilter)
    : services;

  const columns = [
    { key: 'name', header: 'Service Name', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
    {
      key: 'category',
      header: 'Category',
      render: (s) => (
        <span className="rounded-md bg-teal-50 px-2.5 py-0.5 text-xs font-medium capitalize text-teal-700">
          {s.category.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'price_egp',
      header: 'Price (EGP)',
      render: (s) => <span className="font-mono font-semibold text-slate-800">{Number(s.price_egp).toFixed(2)} EGP</span>,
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
          Edit
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing Price List</h1>
          <p className="text-sm text-slate-500">Manage billable services in EGP across consultations, CT reads, and dialysis.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <span className="text-sm font-medium text-slate-600">Filter by Category:</span>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} data={filteredServices} loading={loading} emptyMessage="No services in price list." />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editingService ? 'Edit Service' : 'Add New Service'}
            </h2>
            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <FormField label="Service Name" required>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </FormField>

              <FormField label="Category" required>
                <select
                  value={form.category}
                  disabled={!!editingService}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </FormField>

              <FormField label="Price (EGP)" required>
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={form.price_egp}
                  onChange={(e) => setForm({ ...form, price_egp: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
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
                  {submitting ? 'Saving...' : editingService ? 'Save Changes' : 'Add Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}