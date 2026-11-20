import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, Ban, CheckCircle2 } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';

export default function InvoiceDetailPage() {
  const { number } = useParams();
  const { role } = useAuth();
  const toast = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/invoices/${number}`);
      setInvoice(res.data);
    } catch {
      setInvoice(null);
    } finally {
      setLoading(false);
    }
  }, [number]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setPaying(true);
    try {
      await api.post(`/invoices/${number}/pay`, {
        payment_method: paymentMethod,
      });
      toast.success('Payment recorded successfully.');
      await loadInvoice();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setPaying(false);
    }
  };

  const handleCancelInvoice = async () => {
    setCancelling(true);
    try {
      await api.post(`/invoices/${number}/cancel`);
      toast.success('Unpaid invoice cancelled and items returned to unbilled.');
      setCancelOpen(false);
      await loadInvoice();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading invoice...</div>;
  }

  if (!invoice) {
    return <div className="p-8 text-center text-sm text-slate-500">Invoice not found.</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to={role === 'patient' ? '/me/invoices' : '/billing/invoices'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Invoices</span>
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-mono text-2xl font-bold text-slate-900">
            {invoice.invoice_number}
          </h1>
          <StatusBadge status={invoice.status} />
        </div>
      </div>

      {/* Invoice Header Details */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">Patient</span>
            <p className="mt-1 text-base font-bold text-slate-900">
              {role !== 'patient' ? (
                <Link
                  to={`/patients/${invoice.patient.user_id}`}
                  className="text-teal-700 hover:underline"
                >
                  {invoice.patient.full_name}
                </Link>
              ) : (
                invoice.patient.full_name
              )}
            </p>
            <p className="font-mono text-xs text-slate-500">{invoice.patient.national_id}</p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase text-slate-400">Issued At</span>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-800">
              {invoice.issued_at.replace('T', ' ').slice(0, 16)}
            </p>
          </div>

          {invoice.status === 'paid' && (
            <>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">
                  Payment Method
                </span>
                <p className="mt-1 text-sm font-bold capitalize text-emerald-700">
                  {invoice.payment_method?.replace('_', ' ')}
                </p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">
                  Payment Reference
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-slate-800">
                  {invoice.payment_reference}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Line Items */}
        <div className="mt-6 overflow-x-auto border-t border-slate-200 pt-4">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Service</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">ICD-10</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Amount (EGP)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(invoice.items || []).map((line) => (
                <tr key={line.id}>
                  <td className="px-3 py-3 font-medium text-slate-900">
                    {line.service?.name}
                  </td>
                  <td className="px-3 py-3 text-xs uppercase text-slate-500">
                    {line.service?.category?.replace('_', ' ')}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-700">
                    {line.icd10_code}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs">{line.quantity}</td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-900">
                    {Number(line.amount_egp).toLocaleString()} EGP
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50">
                <td colSpan={4} className="px-3 py-3 text-right text-sm font-bold text-slate-700">
                  Total Amount
                </td>
                <td className="px-3 py-3 text-right text-base font-extrabold text-teal-700">
                  {Number(invoice.total_egp).toLocaleString()} EGP
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Receptionist Actions for Unpaid Invoices */}
      {role === 'receptionist' && invoice.status === 'unpaid' && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
          <form onSubmit={handleRecordPayment} className="space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <CreditCard className="h-4 w-4 text-teal-600" />
              <span>Record Payment</span>
            </h2>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
            >
              <option value="cash">Cash</option>
              <option value="card">Card (POS)</option>
              <option value="insurance">Insurance</option>
              <option value="mobile_wallet">Mobile Wallet</option>
            </select>
            <button
              type="submit"
              disabled={paying}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{paying ? 'Recording...' : 'Mark Invoice as Paid'}</span>
            </button>
          </form>

          <div className="flex flex-col justify-between border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Cancel Unpaid Invoice</h2>
              <p className="mt-1 text-xs text-slate-500">
                Cancelling returns all line items back to the patient&apos;s unbilled list.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Ban className="h-4 w-4" />
              <span>Cancel Invoice</span>
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        loading={cancelling}
        variant="danger"
        title="Cancel Unpaid Invoice?"
        message={`Cancel ${invoice.invoice_number}? Its items will become available for billing again.`}
        confirmLabel="Cancel Invoice"
        onConfirm={handleCancelInvoice}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}