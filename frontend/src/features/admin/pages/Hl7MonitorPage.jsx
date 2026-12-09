import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, FileCode2, X } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import DataTable from '../../../shared/components/DataTable';
import StatusBadge from '../../../shared/components/StatusBadge';
import { parseApiError } from '../../../shared/utils/apiError';

export default function Hl7MonitorPage() {
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({ type: '', direction: '', status: '', date: '' });
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Raw Message Panel
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [resendingId, setResendingId] = useState(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, page_size: pageSize };
      if (filters.type) params.type = filters.type;
      if (filters.direction) params.direction = filters.direction;
      if (filters.status) params.status = filters.status;
      if (filters.date) params.date = filters.date;

      const res = await api.get('/hl7/messages', { params });
      const payload = res?.data || res;
      setMessages(payload?.items || []);
      setTotal(payload?.total ?? 0);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load HL7 messages.');
    } finally {
      setLoading(false);
    }
  }, [filters, page, toast]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const openRawPanel = async (msg) => {
    setDetailLoading(true);
    setSelectedMessage(msg);
    try {
      const res = await api.get(`/hl7/messages/${msg.id}`);
      const full = res?.data || res;
      setSelectedMessage(full);
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || 'Failed to load raw HL7 payload.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleResend = async (msgId) => {
    setResendingId(msgId);
    try {
      const res = await api.post(`/hl7/messages/${msgId}/resend`);
      const updated = res?.data || res;
      // the backend answers 200 even when the receiver rejects the message or is unreachable
      if (updated?.processing_status === 'processed') {
        toast?.success?.(`Message resent (ACK: ${updated.ack_code}).`);
      } else {
        toast?.error?.(`Resend failed: ${updated?.error_detail || 'the receiver did not accept the message.'}`);
      }
      if (selectedMessage?.id === msgId) {
        setSelectedMessage((prev) => ({ ...prev, ...updated }));
      }
      fetchMessages();
    } catch (err) {
      toast?.error?.(parseApiError(err)?.message || err.response?.data?.detail || 'Failed to resend HL7 message.');
    } finally {
      setResendingId(null);
    }
  };

  const columns = [
    {
      key: 'message_type',
      header: 'Type',
      render: (m) => <span className="font-mono font-semibold text-slate-900">{m.message_type}</span>,
    },
    {
      key: 'direction',
      header: 'Direction',
      render: (m) => <StatusBadge status={m.direction} />,
    },
    {
      key: 'processing_status',
      header: 'Status / ACK',
      render: (m) => (
        <div className="flex items-center gap-1.5">
          <StatusBadge status={m.processing_status} />
          {m.ack_code && <span className="font-mono text-xs text-slate-500">({m.ack_code})</span>}
        </div>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (m) => <span className="text-sm text-slate-700">{m.patient?.full_name || '—'}</span>,
    },
    {
      key: 'error_detail',
      header: 'Error',
      render: (m) =>
        m.error_detail ? (
          <span className="line-clamp-2 max-w-xs text-xs text-rose-600">{m.error_detail}</span>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'created_at',
      header: 'Created At',
      render: (m) => <span className="whitespace-nowrap font-mono text-xs text-slate-500">{new Date(m.created_at).toLocaleString()}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => {
        const canResend = m.direction === 'outbound' && m.processing_status === 'error';
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openRawPanel(m)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-teal-700"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              Raw
            </button>
            {canResend && (
              <button
                type="button"
                disabled={resendingId === m.id}
                onClick={() => handleResend(m.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resendingId === m.id ? 'animate-spin' : ''}`} />
                Resend
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">HL7 v2.5 Interoperability Monitor</h1>
        <p className="text-sm text-slate-500">Inspect inbound/outbound MLLP messages, view raw payloads, and retry failed outbound transmissions.</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <select
          value={filters.type}
          onChange={(e) => { setPage(1); setFilters({ ...filters, type: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Message Types</option>
          <option value="ADT^A04">ADT^A04 (Registration)</option>
          <option value="ORU^R01">ORU^R01 (Report Result)</option>
          <option value="SIU">SIU (All Appointment Events)</option>
          <option value="SIU^S12">SIU^S12 (Booking)</option>
          <option value="SIU^S13">SIU^S13 (Reschedule)</option>
          <option value="SIU^S15">SIU^S15 (Cancel)</option>
        </select>

        <select
          value={filters.direction}
          onChange={(e) => { setPage(1); setFilters({ ...filters, direction: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Directions</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="received">Received</option>
          <option value="processed">Processed</option>
          <option value="error">Error</option>
        </select>

        <input
          type="date"
          value={filters.date}
          onChange={(e) => { setPage(1); setFilters({ ...filters, date: e.target.value }); }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={selectedMessage ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <DataTable
            columns={columns}
            data={messages}
            loading={loading}
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            emptyMessage="No HL7 messages match the selected filters."
          />
        </div>

        {/* Raw Message Panel */}
        {selectedMessage && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Raw HL7 Message</h2>
                <p className="font-mono text-xs text-slate-500">{selectedMessage.message_control_id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedMessage.error_detail && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <strong>Error Detail:</strong> {selectedMessage.error_detail}
              </div>
            )}

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Raw Payload (MLLP / v2.5)</p>
              {detailLoading ? (
                <p className="text-xs text-slate-500">Loading payload...</p>
              ) : (
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-900 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                  {/* HL7 separates segments with CR, which the browser does not show as a line break */}
                  {selectedMessage.raw_payload?.replace(/\r\n?/g, '\n') || 'No raw payload available.'}
                </pre>
              )}
            </div>

            {selectedMessage.direction === 'outbound' && selectedMessage.processing_status === 'error' && (
              <button
                type="button"
                disabled={resendingId === selectedMessage.id}
                onClick={() => handleResend(selectedMessage.id)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${resendingId === selectedMessage.id ? 'animate-spin' : ''}`} />
                Resend Outbound Message
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}