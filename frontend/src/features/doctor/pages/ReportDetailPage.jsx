import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Ban,
  ShieldAlert,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { doctorApi, formatCairoDateTime, formatDoctorName } from '../services/doctorApi';

export default function ReportDetailPage() {
  const { id: reportId } = useParams();
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [impression, setImpression] = useState('');
  const [cdss, setCdss] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await doctorApi.getReportById(reportId);
        if (!active) return;
        setReport(data);
        setImpression(data.impression || '');

        if (data.type === 'radiology' && data.study_uid) {
          try {
            const ai = await doctorApi.getStudyCdss(data.study_uid);
            if (active) setCdss(ai);
          } catch {
            // no CDSS result
          }
        }
      } catch (err) {
        if (active) setBanner({ type: 'error', text: err.message });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading report...</p>;
  }

  const authorId = report?.author?.user_id || report?.doctor?.user_id || report?.author_id;
  const isAuthor = Boolean(user?.id && authorId && String(user.id) === String(authorId));
  const isDraft = report?.status === 'draft';
  const canSign = isAuthor && isDraft;
  const canVoid = isAuthor && (report?.status === 'draft' || report?.status === 'signed');

  async function handleSaveDraft() {
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      const updated = await doctorApi.updateReport(reportId, { impression });
      setReport(updated);
      setBanner({ type: 'success', text: 'Draft report saved.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSign() {
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      await doctorApi.updateReport(reportId, { impression });
      const signed = await doctorApi.signReport(reportId);
      setReport(signed);
      setBanner({
        type: 'success',
        text: 'Report signed and locked. HL7 ORU^R01 queued if radiology.',
      });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleVoid() {
    setBusy(true);
    setBanner({ type: '', text: '' });
    try {
      const voided = await doctorApi.voidReport(reportId);
      setReport(voided);
      setBanner({ type: 'success', text: 'Report voided.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <Link
            to="/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Reports
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold capitalize text-slate-900">
              {String(report?.type || '').replace('_', ' ')} Report — {report?.patient?.full_name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                report?.status === 'signed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : report?.status === 'voided'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {report?.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Author: <strong>{formatDoctorName(report?.author?.full_name || report?.doctor?.full_name)}</strong>
            {report?.signed_at ? ` · Signed: ${formatCairoDateTime(report.signed_at)}` : ''}
          </p>
        </div>

        {/* ONLY THE AUTHOR SEES SIGN AND VOID (Acceptance Criterion) */}
        {(canSign || canVoid) && (
          <div className="flex flex-wrap gap-2">
            {canSign && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSign}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Sign Report
              </button>
            )}
            {canVoid && (
              <button
                type="button"
                disabled={busy}
                onClick={handleVoid}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Ban className="h-4 w-4" />
                Void Report
              </button>
            )}
          </div>
        )}
      </div>

      {!isAuthor && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <ShieldAlert className="h-4 w-4 shrink-0 text-slate-500" />
          <span>
            You are viewing another doctor&apos;s report. Only the report author can edit, sign, or void it.
          </span>
        </div>
      )}

      {banner.text && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Radiology Report: Shows Accepted AI Volumes ONLY */}
      {report?.type === 'radiology' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Sparkles className="h-4 w-4 text-teal-600" />
            <span>AI CDSS Volumetric Context</span>
          </div>
          {cdss && cdss.review_status === 'accepted' ? (
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg border border-teal-200 bg-teal-50/50 p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-slate-500">Left Kidney Volume</span>
                <p className="text-base font-bold text-slate-900">
                  {cdss.left_kidney_volume_ml} ml
                </p>
              </div>
              <div>
                <span className="text-slate-500">Right Kidney Volume</span>
                <p className="text-base font-bold text-slate-900">
                  {cdss.right_kidney_volume_ml} ml
                </p>
              </div>
              <div>
                <span className="text-slate-500">Tumor Volume</span>
                <p className="text-base font-bold text-slate-900">
                  {cdss.tumor_detected ? `${cdss.tumor_volume_ml} ml` : 'None detected (< 1 ml)'}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No accepted AI segmentation volumes for this study (unreviewed or rejected AI results are excluded from reports).
            </p>
          )}
        </div>
      )}

      {/* Report Body / Impression */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block text-sm font-bold text-slate-900">
          Report Impression &amp; Findings
        </label>
        {isAuthor && isDraft ? (
          <>
            <textarea
              rows={8}
              value={impression}
              onChange={(e) => setImpression(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed focus:border-teal-500 focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveDraft}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Save Draft
              </button>
            </div>
          </>
        ) : (
          <div className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
            {report?.impression || 'No impression recorded.'}
          </div>
        )}
      </div>
    </div>
  );
}