import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ChevronRight } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDateTime,
  formatEgp,
} from '../services/patientPortalApi';

function InvoiceStatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const map = {
    paid: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    unpaid: 'border-amber-200 bg-amber-50 text-amber-700',
    cancelled: 'border-slate-200 bg-slate-100 text-slate-600',
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        map[normalized] || 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      {normalized || '—'}
    </span>
  );
}

export default function MyInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyInvoices({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.issued_at) - new Date(a.issued_at)
        );
        setInvoices(sorted);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load invoices.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <CreditCard className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">My Invoices</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Read-only summary of your clinic billing invoices and payment records. Payments are settled at the clinic reception desk.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">
            Loading invoices...
          </p>
        ) : invoices.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No invoices found on your record.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Invoice #</th>
                  <th className="px-6 py-3.5">Issued At</th>
                  <th className="px-6 py-3.5">Total Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Payment Info</th>
                  <th className="px-6 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.invoice_number} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-bold text-slate-900">
                      {inv.invoice_number}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                      {formatCairoDateTime(inv.issued_at)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                      {formatEgp(inv.total_egp)}
                    </td>
                    <td className="px-6 py-4">
                      <InvoiceStatusBadge status={inv.status} />
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">
                      {inv.status === 'paid' ? (
                        <div>
                          <span className="font-medium capitalize">
                            {String(inv.payment_method || '').replace('_', ' ')}
                          </span>
                          {inv.payment_reference && (
                            <span className="ml-1.5 font-mono text-slate-400">
                              ({inv.payment_reference})
                            </span>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <Link
                        to={`/billing/invoices/${encodeURIComponent(inv.invoice_number)}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700"
                      >
                        <span>View Lines</span>
                        <ChevronRight className="h-4 w-4" />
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