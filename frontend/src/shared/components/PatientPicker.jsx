import { useState, useEffect } from 'react';
import { Search, User, X } from 'lucide-react';
import api from '../../api/axios';
import StatusBadge from './StatusBadge';

export default function PatientPicker({
  value,
  onChange,
  label = 'Select Patient',
  error,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get('/patients', {
          params: { q: query || undefined, page_size: 10 },
        });
        setResults(res.data?.items || []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (value) {
    return (
      <div>
        {label && (
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            {label}
          </label>
        )}
        <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/60 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-teal-700" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {value.full_name}
              </p>
              <p className="text-xs text-slate-600">
                ID: {value.national_id} · {value.phone}
              </p>
            </div>
            {value.infection_status && (
              <StatusBadge status={value.infection_status} />
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-rose-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search by name, national ID, or phone..."
          className={`w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none ${
            error
              ? 'border-rose-400'
              : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20'
          }`}
        />
      </div>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}

      {open && (
        <div className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <div className="p-3 text-center text-xs text-slate-500">
              Searching patients...
            </div>
          ) : results.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-500">
              No matching patients found.
            </div>
          ) : (
            results.map((p) => (
              <button
                key={p.user_id}
                type="button"
                onClick={() => {
                  onChange(p);
                  setOpen(false);
                  setQuery('');
                }}
                className="flex w-full items-center justify-between border-b border-slate-100 px-3.5 py-2.5 text-left text-sm last:border-0 hover:bg-slate-50"
              >
                <div>
                  <p className="font-medium text-slate-900">{p.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {p.national_id} · {p.phone}
                  </p>
                </div>
                <StatusBadge status={p.infection_status} />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}