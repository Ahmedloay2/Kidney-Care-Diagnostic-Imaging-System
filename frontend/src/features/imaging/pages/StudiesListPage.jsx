import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search, Eye } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import StatusBadge from '../../../shared/components/StatusBadge';

export default function StudiesListPage() {
  const { role } = useAuth();
  const toast = useToast();

  const [studies, setStudies] = useState([]);
  const [patientQuery, setPatientQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadStudies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/studies', {
        params: {
          patient: patientQuery.trim() || undefined,
          status: statusFilter || undefined,
          page: 1,
          page_size: 50,
        },
      });
      setStudies(res.data?.items || []);
    } catch {
      setStudies([]);
    } finally {
      setLoading(false);
    }
  }, [patientQuery, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadStudies, 250);
    return () => clearTimeout(t);
  }, [loadStudies]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await api.post('/studies/sync');
      const { imported = 0, skipped = 0 } = res.data || {};
      toast.success(`Orthanc Sync complete: ${imported} imported, ${skipped} skipped.`);
      await loadStudies();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">CT Imaging Studies</h1>
          <p className="mt-1 text-sm text-slate-500">
            Studies arrive automatically from Orthanc PACS; use Sync to import waiting studies.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={handleSync}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing Orthanc...' : 'Sync Waiting Studies'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={patientQuery}
            onChange={(e) => setPatientQuery(e.target.value)}
            placeholder="Filter by patient name or national ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-teal-600"
        >
          <option value="">All Statuses</option>
          <option value="received">Received</option>
          <option value="ai_processed">AI Processed</option>
          <option value="reported">Reported</option>
        </select>
      </div>

      {/* Studies Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading CT studies...</div>
        ) : studies.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No CT studies match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">DICOM Study UID</th>
                  <th className="px-4 py-3.5">Study Date</th>
                  <th className="px-4 py-3.5">Linked Appointment</th>
                  <th className="px-4 py-3.5">Status</th>
                  {role === 'doctor' && <th className="px-4 py-3.5 text-right">Viewer</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studies.map((st) => (
                  <tr key={st.study_uid} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/patients/${st.patient.user_id}`}
                        className="font-semibold text-slate-900 hover:text-teal-700 hover:underline"
                      >
                        {st.patient.full_name}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">
                        {st.patient.national_id}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                      {st.study_uid}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                      {st.study_date}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                      {st.appointment?.scheduled_at
                        ? st.appointment.scheduled_at.replace('T', ' ').slice(0, 16)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={st.status} />
                    </td>
                    {role === 'doctor' && (
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/studies/${st.study_uid}/viewer`}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Open Viewer</span>
                        </Link>
                      </td>
                    )}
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