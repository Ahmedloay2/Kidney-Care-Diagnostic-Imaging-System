import { Link } from 'react-router-dom';
import {
  Brain,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  FilePlus2,
  Info,
} from 'lucide-react';

export default function AiCdssPanel({
  study,
  cdss,
  loading,
  actionBusy,
  showMaskOverlay,
  onToggleMaskOverlay,
  onAccept,
  onReject,
  onRerun,
  onRetry,
}) {
  const isSignedFrozen = Boolean(study?.has_signed_report || study?.status === 'reported');
  const isRunning = cdss?.status === 'running';
  const isFailed = cdss?.status === 'failed';
  const isDone = cdss?.status === 'done';

  const patientUserId = study?.patient?.user_id || '';
  const studyUid = study?.study_uid || '';

  return (
    <aside className="flex h-full flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">AI Renal CDSS</h2>
              <p className="font-mono text-[11px] text-slate-400">
                {cdss?.model_version || '3d-unet-v1.2'}
              </p>
            </div>
          </div>

          {cdss?.review_status && isDone && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                cdss.review_status === 'accepted'
                  ? 'bg-emerald-50 text-emerald-700'
                  : cdss.review_status === 'rejected'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {cdss.review_status}
            </span>
          )}
        </div>

        {/* AI-07: Mandatory Decision-Support Notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <p>
            <strong>Clinical Decision Support:</strong> AI segmentation metrics support, and do not replace, the physician&apos;s independent radiological judgment.
          </p>
        </div>

        {/* Signed Report Freeze Banner */}
        {isSignedFrozen && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              <strong>Frozen by Signed Report:</strong> Review and re-run actions are locked because a signed radiology report exists for this study.
            </p>
          </div>
        )}

        {/* Loading Initial State */}
        {loading && !cdss && (
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-center text-xs text-slate-500">
            Initializing AI segmentation pipeline...
          </div>
        )}

        {/* AI-08: Progress Bar with Stage and Percent (Polled ~1/sec) */}
        {isRunning && (
          <div className="space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold capitalize text-indigo-900">
                {cdss.stage || 'queued'}...
              </span>
              <span className="font-mono font-bold text-indigo-700">
                {cdss.percent ?? 0}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-indigo-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(5, cdss.percent ?? 5))}%` }}
              />
            </div>
            <p className="text-[11px] text-indigo-700">
              Running 3D U-Net renal &amp; lesion segmentation on Orthanc series...
            </p>
          </div>
        )}

        {/* AI-02: Failure Message with Retry */}
        {isFailed && (
          <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Segmentation Job Failed</p>
                <p className="mt-0.5 text-rose-700">
                  {cdss.error || 'AI service encountered an unexpected error or restarted.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={actionBusy || isSignedFrozen}
              onClick={onRetry}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${actionBusy ? 'animate-spin' : ''}`} />
              Retry Segmentation
            </button>
          </div>
        )}

        {/* AI-03 & AI-04: Volumes & Mask Overlay Toggle */}
        {isDone && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Left Kidney</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                  {Number(cdss.left_kidney_volume_ml ?? 0).toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-500">ml</span>
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Right Kidney</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                  {Number(cdss.right_kidney_volume_ml ?? 0).toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-500">ml</span>
                </p>
              </div>
            </div>

            <div
              className={`rounded-lg border p-3 ${
                cdss.tumor_detected
                  ? 'border-rose-200 bg-rose-50/70'
                  : 'border-emerald-200 bg-emerald-50/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Tumor / Mass Status
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    cdss.tumor_detected
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {cdss.tumor_detected ? 'Detected (>= 1 ml)' : 'None Detected'}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-base font-bold text-slate-900">
                Tumor Volume: {Number(cdss.tumor_volume_ml ?? 0).toFixed(2)} ml
              </p>
            </div>

            {/* Mask Overlay Toggle (AI-04) */}
            <button
              type="button"
              onClick={onToggleMaskOverlay}
              className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                showMaskOverlay
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showMaskOverlay ? (
                <Eye className="h-4 w-4 text-teal-600" />
              ) : (
                <EyeOff className="h-4 w-4 text-slate-500" />
              )}
              {showMaskOverlay ? 'Hide Segmentation Mask Overlay' : 'Show Segmentation Mask Overlay'}
            </button>

            {/* AI-05 & AI-06: Accept, Reject, Re-run */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={actionBusy || isSignedFrozen}
                  onClick={onAccept}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    cdss.review_status === 'accepted'
                      ? 'bg-emerald-700 text-white ring-2 ring-emerald-300'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Accept
                </button>

                <button
                  type="button"
                  disabled={actionBusy || isSignedFrozen}
                  onClick={onReject}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    cdss.review_status === 'rejected'
                      ? 'bg-rose-700 text-white ring-2 ring-rose-300'
                      : 'bg-rose-600 text-white hover:bg-rose-700'
                  }`}
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>

              <button
                type="button"
                disabled={actionBusy || isSignedFrozen}
                onClick={onRerun}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${actionBusy ? 'animate-spin' : ''}`} />
                Re-run Segmentation
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom CTA: Start Radiology Report */}
      <div className="border-t border-slate-100 pt-4">
        {study?.signed_report_id ? (
          <Link
            to={`/reports/${study.signed_report_id}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <FilePlus2 className="h-4 w-4" />
            View Signed Radiology Report
          </Link>
        ) : (
          <Link
            to={`/reports/new?type=radiology&patientId=${encodeURIComponent(
              patientUserId
            )}&studyUid=${encodeURIComponent(studyUid)}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Start Radiology Report
          </Link>
        )}
      </div>
    </aside>
  );
}