import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, UserPlus, FolderOpen, Edit3 } from 'lucide-react';
import api from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';
import StatusBadge from '../../../shared/components/StatusBadge';
import { calculateAge } from '../../../shared/utils/egyptianNationalId';

export default function PatientsListPage() {
  const { role } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchPatients = useCallback(async (searchValue) => {
    setLoading(true);
    try {
      const res = await api.get('/patients', {
        params: { q: searchValue?.trim() || undefined, page: 1, page_size: 50 },
      });
      setPatients(res.data?.items || []);
      setTotal(res.data?.total ?? 0);
    } catch {
      setPatients([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPatients(query);
    }, 250);
    return () => clearTimeout(timer);
  }, [query, fetchPatients]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patients Directory</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search registered patients by 14-digit National ID, phone number, or name.
          </p>
        </div>

        {role === 'receptionist' && (
          <Link
            to="/patients/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register New Patient</span>
          </Link>
        )}
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by National ID (14 digits), phone (01x...), or patient name..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
          <div className="text-xs font-medium text-slate-500">
            Showing <span className="font-bold text-slate-800">{patients.length}</span> of{' '}
            <span className="font-bold text-slate-800">{total}</span> patients
          </div>
        </div>
      </div>

      {/* Patients Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading patients...</div>
        ) : patients.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">No matching patients found.</p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different National ID, phone number, or register a new patient.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">National ID</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Age / Gender</th>
                  <th className="px-4 py-3.5">Infection</th>
                  <th className="px-4 py-3.5">Insurance</th>
                  <th className="px-4 py-3.5">Account</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => {
                  const age = calculateAge(p.date_of_birth);
                  return (
                    <tr
                      key={p.user_id}
                      onClick={() => navigate(`/patients/${p.user_id}`)}
                      className="cursor-pointer transition hover:bg-teal-50/40"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {p.full_name}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {p.national_id}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {p.phone}
                      </td>
                      <td className="px-4 py-3.5 capitalize text-slate-700">
                        {age !== null ? `${age} yrs` : '—'} · {p.gender}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.infection_status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {p.insurance_provider || <span className="text-slate-400">Self-pay</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.is_active ? 'active' : 'stopped'} />
                      </td>
                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/patients/${p.user_id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                          >
                            <FolderOpen className="h-3.5 w-3.5" />
                            <span>Chart</span>
                          </Link>
                          {(role === 'receptionist' || role === 'doctor') && (
                            <Link
                              to={`/patients/${p.user_id}/edit`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </Link>
                          )}
                        </div>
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