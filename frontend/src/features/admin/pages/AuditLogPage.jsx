import { useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import DataTable from '../../../shared/components/DataTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { parseApiError } from '../../../shared/utils/apiError';

const ACTIONS = ['login', 'login_failed', 'create', 'update', 'cancel', 'void', 'status_change', 'read'];
const ENTITIES = [
  'app_user',
  'patient',
  'appointment',
  'examination',
  'prescription',
  'station',
  'dialysis_plan',
  'dialysis_session',
  'imaging_study',
  'cdss_result',
  'medical_report',
  'service',
  'invoice',
  'hl7_message',
];

export default function AuditLogPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    user_id: '',
    action: '',
    entity: '',
    from: '',
    to: '',
  });
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      if (filters.user_id.trim()) params.user_id = filters.user_id.trim();
      if (filters.action) params.action = filters.action;
      if (filters.entity) params.entity = filters.entity;
      if (filters.from) params.from = new Date(filters.from).toISOString();
      if (filters.to) params.to = new Date(filters.to).toISOString();

      const res = await api.get('/audit-logs', { params });
      const payload = res?.data || res;
      setLogs(payload?.items || []);
      setTotal(payload?.total ?? 0);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [filters, page, toast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const resetFilters = () => {
    setPage(1);
    setFilters({ user_id: '', action: '', entity: '', from: '', to: '' });
  };

  const columns = [
    {
      key: 'created_at',
      header: 'Time (UTC)',
      render: (row) => <span className="whitespace-nowrap font-mono text-xs text-slate-600">{new Date(row.created_at).toLocaleString()}</span>,
    },
    {
      key: 'user_id',
      header: 'Actor (User ID)',
      render: (row) =>
        row.user_id ? (
          <span className="font-mono text-xs text-slate-700">{row.user_id}</span>
        ) : (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">System</span>
        ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => <StatusBadge status={row.action} />,
    },
    {
      key: 'entity',
      header: 'Record Type',
      render: (row) => <span className="font-mono text-xs font-medium text-slate-800">{row.entity}</span>,
    },
    {
      key: 'entity_id',
      header: 'Record ID',
      render: (row) => <span className="font-mono text-xs text-slate-600">{row.entity_id ?? '—'}</span>,
    },
    {
      key: 'details',
      header: 'Details',
      render: (row) => (
        <pre className="max-w-xs overflow-x-auto rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-600">
          {row.details ? JSON.stringify(row.details) : '—'}
        </pre>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Audit Log</h1>
          <p className="text-sm text-slate-500">Track logins, record modifications, status changes, and clinical chart reads.</p>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Filters
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          value={filters.user_id}
          onChange={(e) => { setPage(1); setFilters({ ...filters, user_id: e.target.value }); }}
          placeholder="User UUID..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
        <select
          value={filters.action}
          onChange={(e) => { setPage(1); setFilters({ ...filters, action: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          value={filters.entity}
          onChange={(e) => { setPage(1); setFilters({ ...filters, entity: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Record Types</option>
          {ENTITIES.map((ent) => (
            <option key={ent} value={ent}>{ent}</option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={filters.from}
          onChange={(e) => { setPage(1); setFilters({ ...filters, from: e.target.value }); }}
          title="From Date"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
        <input
          type="datetime-local"
          value={filters.to}
          onChange={(e) => { setPage(1); setFilters({ ...filters, to: e.target.value }); }}
          title="To Date"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
      </div>

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        emptyMessage="No audit records found."
      />
    </div>
  );
}