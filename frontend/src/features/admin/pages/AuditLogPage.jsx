import { useEffect, useState, useCallback } from 'react';
import { RotateCcw, Eye, X, Copy, Check } from 'lucide-react';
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

function formatKeyLabel(key) {
  return String(key)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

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

  // Details Modal State
  const [selectedLog, setSelectedLog] = useState(null);
  const [copied, setCopied] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      if (filters.user_id.trim()) params.user_id = filters.user_id.trim();
      if (filters.action) params.action = filters.action;
      if (filters.entity) params.entity = filters.entity;
      if (filters.from) {
        const fromDate = new Date(filters.from);
        if (!Number.isNaN(fromDate.getTime())) params.from = fromDate.toISOString();
      }
      if (filters.to) {
        const toDate = new Date(filters.to);
        if (!Number.isNaN(toDate.getTime())) params.to = toDate.toISOString();
      }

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

  const handleCopyJson = () => {
    if (!selectedLog?.details) return;
    navigator.clipboard.writeText(JSON.stringify(selectedLog.details, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const columns = [
    {
      key: 'created_at',
      header: 'Time (UTC)',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-xs text-slate-600">
          {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
        </span>
      ),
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
      render: (row) => {
        const hasDetails =
          row.details &&
          typeof row.details === 'object' &&
          Object.keys(row.details).length > 0;

        if (!hasDetails) {
          return <span className="text-xs text-slate-400">—</span>;
        }

        return (
          <button
            type="button"
            onClick={() => {
              setCopied(false);
              setSelectedLog(row);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
          >
            <Eye className="h-3.5 w-3.5" />
            View Details
          </button>
        );
      },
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
          placeholder="Staff User UUID..."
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

      {/* Audit Log Details Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Audit Event Details</h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  {selectedLog.entity} #{selectedLog.entity_id ?? '—'} ·{' '}
                  {selectedLog.created_at ? new Date(selectedLog.created_at).toLocaleString() : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body: Clean Key-Value List */}
            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-500">Action Performed</span>
                <StatusBadge status={selectedLog.action} />
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {Object.entries(selectedLog.details || {}).map(([key, value]) => (
                  <div key={key} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                    <span className="font-medium text-slate-600">{formatKeyLabel(key)}</span>
                    <span className="break-all text-right font-mono text-xs font-semibold text-slate-900">
                      {typeof value === 'object' && value !== null
                        ? JSON.stringify(value)
                        : String(value ?? '—')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied JSON' : 'Copy Raw JSON'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}