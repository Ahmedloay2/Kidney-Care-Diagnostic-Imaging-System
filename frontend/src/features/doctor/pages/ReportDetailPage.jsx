import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Ban,
  ShieldAlert,
  ArrowLeft,
  Sparkles,
  Download,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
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

  const isPatient = user?.role === 'patient';

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await doctorApi.getReportById(reportId);
        if (!active) return;
        setReport(data);
        setImpression(data.impression || '');

        if (!isPatient && data.type === 'radiology' && data.study_uid) {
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
  }, [reportId, isPatient]);

  if (loading) {
    return <p className="p-8 text-center text-sm text-slate-400">Loading report...</p>;
  }

  const authorId = report?.author?.user_id || report?.doctor?.user_id || report?.author_id;
  const isAuthor = Boolean(user?.id && authorId && String(user.id) === String(authorId));
  const isDraft = report?.status === 'draft';
  const isSigned = report?.status === 'signed';
  const canSign = isAuthor && isDraft;
  const canVoid = isAuthor && (report?.status === 'draft' || isSigned);

  function handleDownloadPdf() {
    if (!report) return;

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 48;
    const contentWidth = pageWidth - margin * 2;
    let y = 56;

    // Header bar
    doc.setFillColor(13, 148, 136); // teal-600
    doc.rect(0, 0, pageWidth, 10, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text('NephroCare — Medical Report', margin, y);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Kidney Care & Diagnostic Imaging System', margin, y);
    y += 24;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 22;

    // Metadata
    const reportTitle = String(report.type || 'Medical').replace('_', ' ').toUpperCase();
    const authorName = formatDoctorName(report.author?.full_name || report.doctor?.full_name);
    const signedDate = report.signed_at ? formatCairoDateTime(report.signed_at) : '—';

    const metaRows = [
      ['Report Type:', `${reportTitle} REPORT`],
      ['Patient Name:', report.patient?.full_name || user?.full_name || '—'],
      ['Status:', String(report.status || '').toUpperCase()],
      ['Author:', authorName],
      ['Signed At:', signedDate],
    ];

    doc.setFontSize(11);
    metaRows.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(71, 85, 105);
      doc.text(label, margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(String(value), margin + 105, y);
      y += 20;
    });

    y += 10;
    doc.line(margin, y, pageWidth - margin, y);
    y += 24;

    // Accepted AI Volumes (if radiology and accepted)
    if (report.type === 'radiology' && cdss?.review_status === 'accepted') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(13, 148, 136);
      doc.text('AI CDSS Volumetric Context (Doctor Accepted)', margin, y);
      y += 18;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      const tumorText = cdss.tumor_detected
        ? `${cdss.tumor_volume_ml} ml`
        : 'None detected (< 1 ml)';
      doc.text(
        `Left Kidney: ${cdss.left_kidney_volume_ml} ml   |   Right Kidney: ${cdss.right_kidney_volume_ml} ml   |   Tumor: ${tumorText}`,
        margin,
        y
      );
      y += 26;
    }

    // Impression & Findings
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Report Impression & Findings', margin, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    const bodyText = report.impression || 'No impression recorded.';
    const wrappedLines = doc.splitTextToSize(bodyText, contentWidth);

    wrappedLines.forEach((line) => {
      if (y > doc.internal.pageSize.getHeight() - 60) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, margin, y);
      y += 16;
    });

    const safeType = String(report.type || 'report').replace(/[^a-z0-9_-]/gi, '_');
    const shortId = String(report.id || reportId).slice(0, 8);
    doc.save(`NephroCare_${safeType}_${shortId}.pdf`);
  }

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
            to={isPatient ? '/me/reports' : '/reports'}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isPatient ? 'Back to My Reports' : 'Back to Reports'}
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-teal-600" />
            <h1 className="text-xl font-bold capitalize text-slate-900">
              {String(report?.type || '').replace('_', ' ')} Report — {report?.patient?.full_name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                isSigned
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

        <div className="flex flex-wrap gap-2">
          {isSigned && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
            >
              <Download className="h-4 w-4" />
              Download PDF
            </button>
          )}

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
      </div>

      {!isPatient && !isAuthor && (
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