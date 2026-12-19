import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, FileText } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import StatusBadge from '../../../shared/components/StatusBadge';

export default function InvoicesListPage() {
  const { role } = useAuth();

  const [invoices, setInvoices] = useState([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/invoices', {
        params: {
          patient: patientQuery.trim() || undefined,
          status: statusFilter || undefined,
          date: dateFilter || undefined,
          page: 1,
          page_size: 50,
        },
      });
      setInvoices(res.data?.items || []);
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [patientQuery, statusFilter, dateFilter]);

  useEffect(() => {
    const t = setTimeout(loadInvoices, 250);
    return () => clearTimeout(t);
  }, [loadInvoices]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing &amp; Invoices</h1>
          <p className="mt-1 text-sm text-slate-500">
            Issue itemized invoices for completed visits/sessions and record mock payments.
          </p>
        </div>

        {role === 'receptionist' && (
          <Link
            to="/billing/invoices/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Generate Invoice</span>
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={patientQuery}
            onChange={(e) => setPatientQuery(e.target.value)}
            placeholder="Search by invoice #, patient name, or national ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
        >
          <option value="">All Statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
        />
      </div>

      {/* Invoices Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No invoices found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Invoice #</th>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Issued At</th>
                  <th className="px-4 py-3.5">Total (EGP)</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.invoice_number} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {inv.invoice_number}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/patients/${inv.patient.user_id}`}
                        className="font-semibold text-slate-900 hover:text-teal-700 hover:underline"
                      >
                        {inv.patient.full_name}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">
                        {inv.patient.national_id}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                      {inv.issued_at.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {Number(inv.total_egp).toLocaleString()} EGP
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-slate-600">
                      {inv.payment_method ? inv.payment_method.replace('_', ' ') : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/billing/invoices/${inv.invoice_number}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}