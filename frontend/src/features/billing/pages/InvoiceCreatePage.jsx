import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Receipt, ShieldCheck, ShieldAlert } from 'lucide-react';
import api from '../../../api/axios';
import { useToast } from '../../../context/ToastContext';
import PatientPicker from '../../../shared/components/PatientPicker';

function checkPatientInsurance(patientObj) {
  if (!patientObj || typeof patientObj !== 'object') return false;
  if (typeof patientObj.has_insurance === 'boolean') return patientObj.has_insurance;
  return Boolean(
    String(patientObj.insurance_provider || '').trim() ||
    String(patientObj.insurance_policy_number || '').trim() ||
    String(patientObj.insurance_number || '').trim() ||
    String(patientObj.insurance_company || '').trim()
  );
}

export default function InvoiceCreatePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const prefillPatientId = searchParams.get('patientId');

  // Generated ONCE per page visit and reused on retry; never creates duplicate invoices on double-click
  const idempotencyKeyRef = useRef(crypto.randomUUID());
  const inFlightRef = useRef(false);

  const [patient, setPatient] = useState(null);
  const [unbilledItems, setUnbilledItems] = useState([]);
  const [services, setServices] = useState([]);
  const [icd10List, setIcd10List] = useState([]);
  const [lineSelections, setLineSelections] = useState({});
  const [loadingItems, setLoadingItems] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load price list & ICD-10 lookup once
  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/icd10')])
      .then(([svcRes, icdRes]) => {
        setServices(Array.isArray(svcRes.data) ? svcRes.data : []);
        setIcd10List(Array.isArray(icdRes.data) ? icdRes.data : []);
      })
      .catch(() => {});
  }, []);

  // Prefill patient if passed via query string
  useEffect(() => {
    if (!prefillPatientId) return;
    api
      .get(`/patients/${prefillPatientId}`)
      .then((res) => setPatient(res.data))
      .catch(() => {});
  }, [prefillPatientId]);

  // Fetch unbilled completed appointments & dialysis sessions for selected patient
  useEffect(() => {
    if (!patient) {
      setUnbilledItems([]);
      setLineSelections({});
      return;
    }
    let active = true;
    setLoadingItems(true);
    api
      .get(`/patients/${patient.user_id}/unbilled-items`)
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res.data) ? res.data : [];
        setUnbilledItems(items);

        const initial = {};
        items.forEach((item) => {
          const matchingServices = services.filter((s) => s.category === item.category);
          initial[item.item_key] = {
            selected: true,
            service_id: matchingServices[0]?.id || '',
            icd10_code: item.default_icd10 || '',
          };
        });
        setLineSelections(initial);
      })
      .catch(() => {
        if (active) setUnbilledItems([]);
      })
      .finally(() => {
        if (active) setLoadingItems(false);
      });
    return () => {
      active = false;
    };
  }, [patient, services]);

  const toggleItem = (key) => {
    setLineSelections((prev) => ({
      ...prev,
      [key]: { ...prev[key], selected: !prev[key]?.selected },
    }));
  };

  const updateLineField = (key, field, value) => {
    setLineSelections((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const selectedLines = useMemo(() => {
    return unbilledItems
      .filter((item) => lineSelections[item.item_key]?.selected)
      .map((item) => {
        const sel = lineSelections[item.item_key] || {};
        const svc = services.find((s) => s.id === Number(sel.service_id));
        return {
          item,
          service_id: sel.service_id,
          icd10_code: sel.icd10_code,
          price_egp: svc ? Number(svc.price_egp) : 0,
        };
      });
  }, [unbilledItems, lineSelections, services]);

  const totalPreview = useMemo(
    () => selectedLines.reduce((sum, l) => sum + l.price_egp, 0),
    [selectedLines]
  );

  const hasInsurance = useMemo(() => checkPatientInsurance(patient), [patient]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (inFlightRef.current || submitting) return;

    if (!patient) {
      toast.error('Please select a patient.');
      return;
    }
    if (selectedLines.length === 0) {
      toast.error('Select at least one unbilled item.');
      return;
    }
    for (const line of selectedLines) {
      if (!line.service_id) {
        toast.error(`Select a service for: ${line.item.label}`);
        return;
      }
      if (!line.icd10_code) {
        toast.error(`Confirm an ICD-10 diagnosis code for: ${line.item.label}`);
        return;
      }
    }

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        patient_id: patient.user_id,
        items: selectedLines.map((l) => ({
          ...(l.item.appointment_id
            ? { appointment_id: l.item.appointment_id }
            : { session_id: l.item.session_id }),
          service_id: Number(l.service_id),
          icd10_code: l.icd10_code,
        })),
      };

      const res = await api.post('/invoices', payload, {
        headers: {
          'Idempotency-Key': idempotencyKeyRef.current,
        },
      });

      toast.success(`Invoice ${res.data.invoice_number} generated.`);
      navigate(`/billing/invoices/${res.data.invoice_number}`);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) toast.error(detail);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/billing/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Invoices</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Generate Invoice</h1>
        <p className="mt-1 text-sm text-slate-500">
          Select completed visits or dialysis sessions, assign matching services, and confirm ICD-10 codes.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="space-y-6">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <PatientPicker
            label="Select Patient *"
            value={patient}
            onChange={(p) => setPatient(p)}
          />

          {patient && (
            <div className="pt-1">
              {hasInsurance ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Insured Patient
                  {patient.insurance_provider || patient.insurance_company
                    ? ` — ${patient.insurance_provider || patient.insurance_company}`
                    : ''}
                  {patient.insurance_policy_number || patient.insurance_number
                    ? ` (${patient.insurance_policy_number || patient.insurance_number})`
                    : ''}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Self-Pay Patient — No insurance policy on file (Insurance payment will not be available)
                </span>
              )}
            </div>
          )}
        </div>

        {patient && (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Unbilled Completed Items ({unbilledItems.length})
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                Idempotency protected
              </span>
            </div>

            {loadingItems ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Checking unbilled items...
              </p>
            ) : unbilledItems.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-600">
                No completed unbilled appointments or dialysis sessions found for this patient.
              </p>
            ) : (
              <div className="space-y-3">
                {unbilledItems.map((item) => {
                  const sel = lineSelections[item.item_key] || {};
                  const matchingServices = services.filter(
                    (s) => s.category === item.category
                  );

                  return (
                    <div
                      key={item.item_key}
                      className={`rounded-xl border p-4 transition ${
                        sel.selected
                          ? 'border-teal-300 bg-teal-50/30'
                          : 'border-slate-200 bg-slate-50/50 opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={Boolean(sel.selected)}
                          onChange={() => toggleItem(item.item_key)}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
                        />
                        <div className="flex-1 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900">{item.label}</p>
                              <p className="font-mono text-xs text-slate-500">
                                {item.occurred_at ? String(item.occurred_at).replace('T', ' ').slice(0, 16) : 'No date'} · Category:{' '}
                                <span className="uppercase">{item.category || 'N/A'}</span>
                              </p>
                            </div>
                          </div>

                          {sel.selected && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                  Service &amp; Price *
                                </label>
                                <select
                                  value={sel.service_id || ''}
                                  onChange={(e) =>
                                    updateLineField(
                                      item.item_key,
                                      'service_id',
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-600"
                                >
                                  <option value="">-- Choose Service --</option>
                                  {matchingServices.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name} ({Number(s.price_egp).toLocaleString()} EGP)
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                  ICD-10 Diagnosis Code *
                                </label>
                                <select
                                  value={sel.icd10_code || ''}
                                  onChange={(e) =>
                                    updateLineField(
                                      item.item_key,
                                      'icd10_code',
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-teal-600"
                                >
                                  <option value="">-- Confirm ICD-10 Code --</option>
                                  {icd10List.map((c) => (
                                    <option key={c.code} value={c.code}>
                                      {c.code} — {c.description}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total Preview & Submit */}
            {unbilledItems.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row">
                <div>
                  <span className="text-xs font-semibold uppercase text-slate-500">
                    Invoice Total Preview ({selectedLines.length} item
                    {selectedLines.length === 1 ? '' : 's'})
                  </span>
                  <p className="text-2xl font-extrabold text-slate-900">
                    {totalPreview.toLocaleString()} <span className="text-sm font-semibold">EGP</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedLines.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50 sm:w-auto"
                >
                  <Receipt className="h-4 w-4" />
                  <span>{submitting ? 'Generating Invoice...' : 'Generate Invoice'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </form>
    </div>
  );
}