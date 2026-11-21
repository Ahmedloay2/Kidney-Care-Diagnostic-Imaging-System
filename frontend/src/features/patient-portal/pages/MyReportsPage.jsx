import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ChevronRight } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDateTime,
} from '../services/patientPortalApi';

function formatReportType(type) {
  const map = {
    examination: 'Clinical Examination Report',
    radiology: 'CT Radiology Report',
    dialysis_summary: 'Hemodialysis Summary Report',
  };
  return map[type] || type || 'Medical Report';
}

export default function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyReports({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) =>
            new Date(b.signed_at || b.created_at) -
            new Date(a.signed_at || a.created_at)
        );
        setReports(sorted);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load signed reports.');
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
          <FileText className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            My Signed Medical Reports
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Only finalized and signed medical reports are visible here. Select a report to read its full clinical findings and impression.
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
            Loading signed reports...
          </p>
        ) : reports.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No signed medical reports are available yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports.map((report) => (
              <Link
                key={report.id}
                to={`/reports/${report.id}`}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {formatReportType(report.type)}
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Signed
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Signed on {formatCairoDateTime(report.signed_at)} · Author:{' '}
                    Dr. {report.author?.full_name || report.author_name || 'Nephrologist'}
                  </p>
                  {report.impression && (
                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-600">
                      {report.impression}
                    </p>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600">
                  <span>Read Report</span>
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}