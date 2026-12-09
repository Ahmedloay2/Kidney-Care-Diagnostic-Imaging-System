import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, RefreshCw, FilePlus2, User, Eye } from 'lucide-react';
import { doctorApi, formatCairoDate } from '../services/doctorApi';

export default function DoctorStudiesPage() {
  const [searchParams] = useSearchParams();
  const [patientFilter, setPatientFilter] = useState(searchParams.get('patient') || '');
  const [status, setStatus] = useState('');
  const [studies, setStudies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [banner, setBanner] = useState('');

  async function loadStudies() {
    setLoading(true);
    try {
      const res = await doctorApi.getStudies({
        patient: patientFilter,
        status,
        page_size: 100,
      });
      setStudies(Array.isArray(res) ? res : res?.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudies();
  }, [patientFilter, status]);

  async function handleSync() {
    setSyncing(true);
    setBanner('');
    try {
      const res = await doctorApi.syncStudies();
      await loadStudies();
      setBanner(`Orthanc sync complete: ${res.imported || 0} imported, ${res.skipped || 0} skipped.`);
    } catch (err) {
      setBanner(err.message);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold text-slate-900">CT Imaging Studies</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Browse received, AI-processed, and reported CT scans, or trigger a manual sync from Orthanc PACS.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={handleSync}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing Orthanc...' : 'Sync Studies'}
        </button>
      </div>

      {banner && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          {banner}
        </div>
      )}

      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          type="text"
          placeholder="Filter by patient name, National ID, or UUID..."
          value={patientFilter}
          onChange={(e) => setPatientFilter(e.target.value)}
          className="min-w-[260px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="received">Received</option>
          <option value="ai_processed">AI Processed</option>
          <option value="reported">Reported</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading CT studies...</p>
        ) : studies.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No CT studies found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Study Date</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">DICOM Study UID</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studies.map((s) => (
                  <tr key={s.study_uid} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {formatCairoDate(s.study_date)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{s.patient?.full_name}</p>
                      <p className="font-mono text-xs text-slate-500">{s.patient?.national_id}</p>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">{s.study_uid}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          s.status === 'reported'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.status === 'ai_processed'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {String(s.status).replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex gap-2">
                        <Link
                          to={`/studies/${encodeURIComponent(s.study_uid)}/viewer`}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Open Viewer
                        </Link>
                        {s.patient?.user_id && (
                          <Link
                            to={`/patients/${s.patient.user_id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <User className="h-3.5 w-3.5" />
                            Chart
                          </Link>
                        )}
                        <Link
                          to={`/reports/new?type=radiology&patientId=${s.patient?.user_id || ''}&studyUid=${s.study_uid}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          Report
                        </Link>
                      </div>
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