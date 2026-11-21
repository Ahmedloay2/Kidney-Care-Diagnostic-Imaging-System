import { useEffect, useState } from 'react';
import { Pill } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDate,
} from '../services/patientPortalApi';

function isPrescriptionActive(rx) {
  if (!rx.end_date) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(rx.end_date);
  return end >= today;
}

function formatDoctorName(rx) {
  const rawName = rx?.doctor?.full_name || rx?.doctor_name;
  if (!rawName) return '—';
  return /^dr\.?\s/i.test(rawName) ? rawName : `Dr. ${rawName}`;
}

export default function MyPrescriptionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getMyPrescriptions({ page: 1, page_size: 100 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.start_date) - new Date(a.start_date)
        );
        setItems(sorted);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load prescriptions.');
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
          <Pill className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            My Prescriptions
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Read-only list of medications prescribed by your nephrologist, including dosage, frequency, and treatment period.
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
            Loading prescriptions...
          </p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No prescriptions found on your record.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Medication</th>
                  <th className="px-6 py-3.5">Dose</th>
                  <th className="px-6 py-3.5">Frequency</th>
                  <th className="px-6 py-3.5">Start Date</th>
                  <th className="px-6 py-3.5">End Date</th>
                  <th className="px-6 py-3.5">Prescribed By</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((rx) => {
                  const active = isPrescriptionActive(rx);
                  return (
                    <tr key={rx.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {rx.drug_name}
                      </td>
                      <td className="px-6 py-4 text-slate-700">{rx.dose}</td>
                      <td className="px-6 py-4 text-slate-700">
                        {rx.frequency}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                        {formatCairoDate(rx.start_date)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-700">
                        {rx.end_date ? formatCairoDate(rx.end_date) : 'Ongoing'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDoctorName(rx)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {active ? 'Active' : 'Stopped / Completed'}
                        </span>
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