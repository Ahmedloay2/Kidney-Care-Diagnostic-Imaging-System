import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, ArrowLeft } from 'lucide-react';
import { doctorApi } from '../services/doctorApi';
import { getAnnotatedRecordsForStudy } from '../../imaging/viewer/annotatedRecordStore';

export default function ReportNewPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [type, setType] = useState(searchParams.get('type') || 'examination');
  const [patientId, setPatientId] = useState(searchParams.get('patientId') || '');
  const [examinationId, setExaminationId] = useState(searchParams.get('examinationId') || '');
  const [studyUid, setStudyUid] = useState(searchParams.get('studyUid') || '');
  const [dateFrom, setDateFrom] = useState('2026-11-01');
  const [dateTo, setDateTo] = useState(
    new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
  );
  const [impression, setImpression] = useState('');

  const [patientStudies, setPatientStudies] = useState([]);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const attachedSnapshots =
    type === 'radiology' ? getAnnotatedRecordsForStudy(studyUid) : [];

  useEffect(() => {
    doctorApi.searchPatients('').then((res) => {
      const list = Array.isArray(res) ? res : res?.items || [];
      setPatients(list);
      if (!patientId && list.length > 0) setPatientId(list[0].user_id);
    });
  }, []);

  useEffect(() => {
    if (!patientId) return;
    doctorApi.getPatientStudies(patientId).then((res) => {
      const list = Array.isArray(res) ? res : res?.items || [];
      setPatientStudies(list);
      if (!studyUid && list.length > 0) setStudyUid(list[0].study_uid);
    });
    doctorApi.getAppointments({ patient: patientId, page_size: 50 }).then((res) => {
      const list = Array.isArray(res) ? res : res?.items || [];
      setPatientAppointments(list.filter((a) => a.type === 'consultation'));
    });
  }, [patientId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        type,
        patient_id: patientId,
        impression: impression.trim() || undefined,
      };
      if (type === 'examination') {
        const examNum = Number(examinationId);
        if (!examinationId || Number.isNaN(examNum)) {
          setError('Please enter a valid numeric Examination ID (this visit may not have an examination recorded yet).');
          setSubmitting(false);
          return;
        }
        payload.examination_id = examNum;
      }
      if (type === 'radiology') payload.study_uid = studyUid;
      if (type === 'dialysis_summary') {
        payload.date_from = dateFrom;
        payload.date_to = dateTo;
      }

      const created = await doctorApi.createReport(payload);
      navigate(`/reports/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link
          to="/reports"
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Reports
        </Link>
        <div className="mt-2 flex items-center gap-2.5">
          <FilePlus2 className="h-5 w-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">Create Draft Report</h1>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Report Type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="examination">Examination Report</option>
              <option value="radiology">Radiology Report</option>
              <option value="dialysis_summary">Dialysis Summary (Date Range)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Patient *</label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {patients.map((p) => (
                <option key={p.user_id} value={p.user_id}>
                  {p.full_name} ({p.national_id})
                </option>
              ))}
            </select>
          </div>
        </div>

        {type === 'examination' && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Linked Examination / Consultation *
            </label>
            <input
              required
              placeholder="Examination ID (or select from examined consultations below)"
              value={examinationId}
              onChange={(e) => setExaminationId(e.target.value)}
              className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            {patientAppointments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {patientAppointments.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    disabled={!a.examination_id}
                    onClick={() => setExaminationId(String(a.examination_id))}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Use Visit {a.scheduled_at?.slice(0, 10)} ({a.status})
                    {a.examination_id ? ` · Exam #${a.examination_id}` : ' · No Exam'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {type === 'radiology' && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Linked CT Study *
              </label>
              <select
                required
                value={studyUid}
                onChange={(e) => setStudyUid(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Select Study --</option>
                {patientStudies.map((s) => (
                  <option key={s.study_uid} value={s.study_uid}>
                    {s.study_uid} ({s.study_date} · {s.status})
                  </option>
                ))}
              </select>
            </div>

            {attachedSnapshots.length > 0 && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-900">
                    Attached Annotated DICOM Images ({attachedSnapshots.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const notesSummary = attachedSnapshots
                        .map((s, idx) => `${idx + 1}. [${s.plane}] ${s.note}`)
                        .join('\n');
                      setImpression((prev) =>
                        prev
                          ? `${prev}\n\nAnnotated Findings:\n${notesSummary}`
                          : `Annotated Findings:\n${notesSummary}`
                      );
                    }}
                    className="rounded bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                  >
                    Insert Notes into Impression
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {attachedSnapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="rounded border border-teal-200 bg-white p-1.5 text-xs"
                    >
                      {snap.imageDataUrl && (
                        <img
                          src={snap.imageDataUrl}
                          alt={snap.plane}
                          className="mb-1 h-24 w-full rounded object-cover"
                        />
                      )}
                      <p className="font-semibold text-slate-800">{snap.plane}</p>
                      <p className="text-[11px] text-slate-600">{snap.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {type === 'dialysis_summary' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date From *</label>
              <input
                required
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date To *</label>
              <input
                required
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Initial Impression (Optional — auto-prefilled for Dialysis Summary)
          </label>
          <textarea
            rows={4}
            value={impression}
            onChange={(e) => setImpression(e.target.value)}
            placeholder="Enter report impression or leave blank to pre-fill dialysis summary..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? 'Creating Draft...' : 'Create Draft Report'}
          </button>
        </div>
      </form>
    </div>
  );
}