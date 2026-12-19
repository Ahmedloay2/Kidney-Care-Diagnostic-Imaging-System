import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus } from 'lucide-react';
import { doctorApi, formatCairoDate, formatDoctorName } from '../services/doctorApi';

export default function ReportsListPage() {
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    doctorApi
      .getReports({ type, status, page_size: 100 })
      .then((res) => {
        if (active) setReports(Array.isArray(res) ? res : res?.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [type, status]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">Clinical &amp; Radiology Reports</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Draft, review, sign, or void examination, radiology, and hemodialysis summary reports.
          </p>
        </div>
        <Link
          to="/reports/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          New Report
        </Link>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Types</option>
          <option value="examination">Examination</option>
          <option value="radiology">Radiology</option>
          <option value="dialysis_summary">Dialysis Summary</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="signed">Signed</option>
          <option value="voided">Voided</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading reports...</p>
        ) : reports.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No reports found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Report Type</th>
                  <th className="px-6 py-3.5">Author</th>
                  <th className="px-6 py-3.5">Signed Date</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {r.patient?.full_name}
                    </td>
                    <td className="px-6 py-4 capitalize text-slate-700">
                      {String(r.type).replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {formatDoctorName(r.author?.full_name || r.doctor?.full_name)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {r.signed_at ? formatCairoDate(r.signed_at) : '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          r.status === 'signed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : r.status === 'voided'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/reports/${r.id}`}
                        className="text-xs font-semibold text-teal-600 hover:underline"
                      >
                        Open &rarr;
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