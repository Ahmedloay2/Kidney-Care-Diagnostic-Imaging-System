import { useEffect, useState, useCallback } from 'react';
import { UserPlus, Search, Edit2, ShieldOff, ShieldCheck, KeyRound, AlertTriangle } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import DataTable from '../../../shared/components/DataTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import FormField from '../../../shared/components/FormField';
import { parseApiError } from '../../../shared/utils/apiError';

const STAFF_ROLES = ['admin', 'doctor', 'nurse', 'receptionist'];

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', role: 'doctor' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Deactivate / Reactivate / Reset Dialog
  const [confirmState, setConfirmState] = useState({ open: false, type: null, user: null });
  const [blockingReasons, setBlockingReasons] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users', {
        params: {
          ...(q.trim() ? { q: q.trim() } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(activeFilter !== '' ? { active: activeFilter } : {}),
          page,
          page_size: pageSize,
        },
      });
      const payload = res?.data || res;
      setUsers(payload?.items || []);
      setTotal(payload?.total ?? 0);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter, activeFilter, page, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ name: '', phone: '', role: 'doctor' });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setForm({ name: user.name || '', phone: user.phone || '', role: user.role });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError('');
    setSubmitting(true);
    try {
      if (editingUser) {
        await api.patch(`/users/${editingUser.id}`, {
          name: form.name.trim(),
          phone: form.phone.trim(),
        });
        toast?.success?.('Staff account updated.');
      } else {
        await api.post('/users', {
          name: form.name.trim(),
          phone: form.phone.trim(),
          role: form.role,
        });
        toast?.success?.('Staff account created with default password.');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      const parsed = parseApiError(err);
      setFieldErrors(parsed?.fieldErrors || {});
      setFormError(parsed?.message || err.response?.data?.detail || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    const { type, user } = confirmState;
    if (!user) return;
    setActionLoading(true);
    setBlockingReasons([]);

    try {
      if (type === 'deactivate') {
        await api.post(`/users/${user.id}/deactivate`);
        toast?.success?.(`${user.name} deactivated.`);
      } else if (type === 'reactivate') {
        await api.post(`/users/${user.id}/reactivate`);
        toast?.success?.(`${user.name} reactivated.`);
      } else if (type === 'reset') {
        await api.post(`/users/${user.id}/reset-password`);
        toast?.success?.(`Password reset to default for ${user.name}.`);
      }
      setConfirmState({ open: false, type: null, user: null });
      fetchUsers();
    } catch (err) {
      const data = err.response?.data || {};
      const reasons = data.blocking_reasons || data.reasons || (Array.isArray(data.detail) ? data.detail : []);
      if (err.response?.status === 409 && reasons.length > 0) {
        setBlockingReasons(reasons);
      } else {
        toast?.error?.(parseApiError(err)?.message || data.detail || 'Action failed.');
        setConfirmState({ open: false, type: null, user: null });
      }
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    { key: 'name', header: 'Full Name', render: (u) => <span className="font-medium text-slate-900">{u.name}</span> },
    { key: 'phone', header: 'Phone', render: (u) => <span className="font-mono text-xs">{u.phone}</span> },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">{u.role}</span>,
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (u) => <StatusBadge status={u.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'must_change_password',
      header: 'Password',
      render: (u) =>
        u.must_change_password ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Default (Pending)</span>
        ) : (
          <span className="text-xs text-slate-500">Changed</span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEditModal(u)}
            title="Edit name & phone"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-teal-700"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setBlockingReasons([]);
              setConfirmState({ open: true, type: 'reset', user: u });
            }}
            title="Reset password to default"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
          >
            <KeyRound className="h-4 w-4" />
          </button>
          {u.is_active ? (
            <button
              type="button"
              onClick={() => {
                setBlockingReasons([]);
                setConfirmState({ open: true, type: 'deactivate', user: u });
              }}
              title="Deactivate account"
              className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
            >
              <ShieldOff className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setBlockingReasons([]);
                setConfirmState({ open: true, type: 'reactivate', user: u });
              }}
              title="Reactivate account"
              className="rounded-lg border border-slate-200 p-1.5 text-emerald-600 hover:bg-emerald-50"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff &amp; Users Management</h1>
          <p className="text-sm text-slate-500">Create staff accounts, edit contact details, reset passwords, or manage access.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
        >
          <UserPlus className="h-4 w-4" />
          Add Staff
        </button>
      </div>

      {/* Filters (Staff roles only) */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => { setPage(1); setQ(e.target.value); }}
            placeholder="Search by name or phone..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-600"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => { setPage(1); setRoleFilter(e.target.value); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Roles</option>
          {STAFF_ROLES.map((r) => (
            <option key={r} value={r} className="capitalize">{r}</option>
          ))}
        </select>
        <select
          value={activeFilter}
          onChange={(e) => { setPage(1); setActiveFilter(e.target.value); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {/* Blocking List Alert on 409 */}
      {blockingReasons.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>Deactivation Blocked (409 Conflict)</span>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
            {blockingReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        emptyMessage="No staff accounts match the selected filters."
      />

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">
              {editingUser ? 'Edit User Details' : 'Create Staff Account'}
            </h2>
            {formError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {formError}
              </div>
            )}
            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <FormField label="Full Name" required error={fieldErrors.name}>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </FormField>

              <FormField label="Phone Number" required error={fieldErrors.phone}>
                <input
                  type="tel"
                  required
                  maxLength={20}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="01012345678"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                />
              </FormField>

              <FormField label="Role" required error={fieldErrors.role}>
                <select
                  value={form.role}
                  disabled={!!editingUser}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm capitalize outline-none focus:border-teal-600 disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {editingUser && (
                  <p className="mt-1 text-xs text-slate-400">Roles are immutable once created.</p>
                )}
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
                  {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={
          confirmState.type === 'deactivate'
            ? 'Deactivate Account'
            : confirmState.type === 'reactivate'
            ? 'Reactivate Account'
            : 'Reset Password to Default'
        }
        message={
          confirmState.type === 'deactivate'
            ? `Deactivate ${confirmState.user?.name}? All active sessions will be revoked immediately.`
            : confirmState.type === 'reactivate'
            ? `Restore access for ${confirmState.user?.name}?`
            : `Reset password for ${confirmState.user?.name} to the system default password? They will be forced to change it on next login.`
        }
        confirmLabel={
          confirmState.type === 'deactivate' ? 'Deactivate' : confirmState.type === 'reactivate' ? 'Reactivate' : 'Reset Password'
        }
        variant={confirmState.type === 'deactivate' ? 'danger' : 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, type: null, user: null })}
      />
    </div>
  );
}