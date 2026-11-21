import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import {
  patientPortalApi,
  formatCairoDateTime,
} from '../services/patientPortalApi';

function formatReportType(type) {
  const map = {
    examination: 'Clinical Examination Report',
    radiology: 'CT Radiology Report',
    dialysis_summary: 'Hemodialysis Summary Report',
  };
  return map[type] || type || 'Medical Report';
}

export default function PatientReportDetailPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    patientPortalApi
      .getSignedReportById(id)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              'Report not found or has not been signed yet.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/me/reports"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Reports</span>
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400 shadow-sm">
          Loading signed report...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 shadow-sm">
          {error}
        </div>
      ) : report ? (
        <article className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-600">
                <FileText className="h-4 w-4" />
                <span>Official Signed Medical Report</span>
              </div>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {formatReportType(report.type)}
              </h1>
              <p className="mt-1 font-mono text-xs text-slate-400">
                Report ID: {report.id}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Signed &amp; Finalized</span>
            </span>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <span className="text-xs text-slate-400">Authoring Doctor</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                Dr. {report.author?.full_name || report.author_name || 'Nephrologist'}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Signed Date &amp; Time</span>
              <p className="mt-0.5 font-medium text-slate-800">
                {formatCairoDateTime(report.signed_at)}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Linked Reference</span>
              <p className="mt-0.5 font-mono text-xs font-medium text-slate-700">
                {report.study?.study_instance_uid ||
                  report.study_uid ||
                  (report.examination?.icd10_code
                    ? `ICD-10: ${report.examination.icd10_code}`
                    : 'Clinical Record')}
              </p>
            </div>
          </div>

          {/* Examination Findings if attached */}
          {report.examination?.findings && (
            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Clinical Examination Findings
              </h2>
              <div className="whitespace-pre-line rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-800">
                {report.examination.findings}
              </div>
            </section>
          )}

          {/* Accepted AI Volumes if included by backend on signed radiology report */}
          {report.cdss && (
            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quantitative Kidney Measurements
              </h2>
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-teal-100 bg-teal-50/40 p-4 text-sm sm:grid-cols-3">
                <div>
                  <span className="text-xs text-slate-500">Left Kidney Volume</span>
                  <p className="font-bold text-slate-900">
                    {report.cdss.left_kidney_volume_ml ?? '—'} mL
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Right Kidney Volume</span>
                  <p className="font-bold text-slate-900">
                    {report.cdss.right_kidney_volume_ml ?? '—'} mL
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Lesion / Tumor Volume</span>
                  <p className="font-bold text-slate-900">
                    {report.cdss.tumor_detected
                      ? `${report.cdss.tumor_volume_ml ?? '—'} mL`
                      : 'None detected'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Clinical Impression */}
          <section className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Doctor&apos;s Clinical Impression
            </h2>
            <div className="whitespace-pre-line rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-900">
              {report.impression || 'No impression text recorded.'}
            </div>
          </section>
        </article>
      ) : null}
    </div>
  );
}