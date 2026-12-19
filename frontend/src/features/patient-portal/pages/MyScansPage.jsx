import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Eye } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDate,
} from '../services/patientPortalApi';

export default function MyScansPage() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyStudies({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.study_date) - new Date(a.study_date)
        );
        setScans(sorted);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load reported CT scans.');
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
          <Activity className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            My Reported CT Scans
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Only CT studies with a signed radiology report appear here. Opening a scan launches the read-only imaging viewer without the clinical AI panel.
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
            Loading reported CT scans...
          </p>
        ) : scans.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No reported CT studies available yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Study Date</th>
                  <th className="px-6 py-3.5">DICOM Study UID</th>
                  <th className="px-6 py-3.5">Modality</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Imaging Viewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scans.map((scan) => {
                  const uid = scan.study_instance_uid || scan.study_uid;
                  return (
                    <tr key={uid} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                        {formatCairoDate(scan.study_date)}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-600">
                        {uid}
                      </td>
                      <td className="px-6 py-4 text-slate-700">CT</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium capitalize text-emerald-700">
                          Reported
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <Link
                          to={`/studies/${encodeURIComponent(uid)}/viewer`}
                          state={{ readOnly: true, hideAiPanel: true }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700"
                        >
                          <Eye className="h-4 w-4" />
                          <span>Open Viewer</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}