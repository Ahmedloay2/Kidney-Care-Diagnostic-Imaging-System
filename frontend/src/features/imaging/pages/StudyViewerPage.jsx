import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Activity, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { imagingViewerApi } from '../api/imagingViewerApi';
import { doctorApi } from '../../doctor/services/doctorApi';
import CornerstoneMprWorkspace from '../components/CornerstoneMprWorkspace';
import AiCdssPanel from '../../cdss/components/AiCdssPanel';

export default function StudyViewerPage() {
  const { uid } = useParams();
  const studyUid = decodeURIComponent(uid || '');
  const { role } = useAuth();
  const toast = useToast?.();

  const isDoctor = role === 'doctor';
  const isPatient = role === 'patient';

  const [study, setStudy] = useState(null);
  const [patientStudies, setPatientStudies] = useState([]);
  const [cdss, setCdss] = useState(null);
  const [loadingStudy, setLoadingStudy] = useState(true);
  const [loadingCdss, setLoadingCdss] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [showMaskOverlay, setShowMaskOverlay] = useState(true);
  const [pageError, setPageError] = useState('');

  // 1. Load Study Metadata & Enforce Patient Reported-Only Guard
  useEffect(() => {
    let active = true;
    setLoadingStudy(true);
    setPageError('');

    imagingViewerApi
      .getStudy(studyUid)
      .then((data) => {
        if (!active) return;
        if (isPatient && data.status !== 'reported') {
          setPageError('This CT study is not available until a radiology report is signed.');
          return;
        }
        setStudy(data);
      })
      .catch((err) => {
        if (!active) return;
        setPageError(
          err.response?.data?.detail || err.message || 'Unable to load imaging study.'
        );
      })
      .finally(() => {
        if (active) setLoadingStudy(false);
      });

    return () => {
      active = false;
    };
  }, [studyUid, isPatient]);

  // Load other studies for the same patient (used in Comparison Mode)
  useEffect(() => {
    if (!isDoctor || !study?.patient?.user_id) return;
    doctorApi
      .getPatientStudies(study.patient.user_id)
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.items || [];
        setPatientStudies(list);
      })
      .catch(() => {});
  }, [isDoctor, study?.patient?.user_id]);

  // 2. Doctor Only: First open starts segmentation (AI-01)
  useEffect(() => {
    if (!isDoctor || !study) return;
    let active = true;
    setLoadingCdss(true);

    imagingViewerApi
      .startOrGetCdss(studyUid)
      .then((res) => {
        if (active) setCdss(res);
      })
      .catch((err) => {
        if (active) {
          setCdss({
            status: 'failed',
            error: err.response?.data?.detail || 'Failed to start AI segmentation.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingCdss(false);
      });

    return () => {
      active = false;
    };
  }, [isDoctor, study, studyUid]);

  // 3. Doctor Only: Poll every ~1 second while segmentation is running (AI-08)
  useEffect(() => {
    if (!isDoctor || cdss?.status !== 'running') return;

    const timer = setInterval(async () => {
      try {
        const updated = await imagingViewerApi.pollCdss(studyUid);
        setCdss(updated);
        if (updated.status === 'done') {
          setStudy((prev) =>
            prev && prev.status === 'received'
              ? { ...prev, status: 'ai_processed' }
              : prev
          );
        }
      } catch (err) {
        setCdss((prev) => ({
          ...prev,
          status: 'failed',
          error: err.response?.data?.detail || 'Lost connection to AI segmentation job.',
        }));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isDoctor, cdss?.status, studyUid]);

  async function handleReview(decision) {
    setActionBusy(true);
    try {
      const updated = await imagingViewerApi.reviewCdss(studyUid, decision);
      setCdss(updated);
      toast?.showToast?.('success', `AI segmentation marked as ${decision}.`);
    } catch (err) {
      toast?.showToast?.(
        'error',
        err.response?.data?.detail || 'Failed to record AI review.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRerun() {
    setActionBusy(true);
    try {
      const updated = await imagingViewerApi.rerunCdss(studyUid);
      setCdss(updated);
      toast?.showToast?.('info', 'Started a new AI segmentation run.');
    } catch (err) {
      toast?.showToast?.(
        'error',
        err.response?.data?.detail || 'Unable to re-run AI segmentation.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRetry() {
    setActionBusy(true);
    try {
      const started = await imagingViewerApi.rerunCdss(studyUid);
      setCdss(started);
      toast?.showToast?.('info', 'Retrying AI segmentation run.');
    } catch (err) {
      toast?.showToast?.(
        'error',
        err.response?.data?.detail || 'Retry failed.'
      );
    } finally {
      setActionBusy(false);
    }
  }

  const backRoute = isPatient ? '/me/scans' : '/studies';

  if (loadingStudy) {
    return (
      <div className="flex h-[70vh] items-center justify-center rounded-xl border border-slate-200 bg-white">
        <p className="text-sm font-medium text-slate-500">
          Loading DICOM study workspace...
        </p>
      </div>
    );
  }

  if (pageError || !study) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-xl border border-rose-200 bg-rose-50 p-6">
        <p className="text-sm font-semibold text-rose-800">
          {pageError || 'Study not found.'}
        </p>
        <Link
          to={backRoute}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Studies
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-7rem)] flex-col gap-4">
      {/* Top Study Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            to={backRoute}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>

          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-teal-600" />
              <h1 className="text-base font-bold text-slate-900">
                {study.patient?.full_name || 'CT Study Viewer'}
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                {String(study.status).replace('_', ' ')}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
              UID: {studyUid} · Date: {study.study_date}
            </p>
          </div>
        </div>

        {isPatient && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Patient Read-Only View (Reported Study)
          </div>
        )}
      </div>

      {/* Main Split Workspace: Cornerstone3D (Left) + AI Panel (Doctor Only, Right) */}
      <div
        className={`grid flex-1 grid-cols-1 gap-4 ${
          isDoctor ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
        }`}
      >
        <div className={isDoctor ? 'min-h-[560px] lg:col-span-8 xl:col-span-9' : 'min-h-[600px]'}>
          <CornerstoneMprWorkspace
            studyUid={studyUid}
            patientStudies={patientStudies}
            canShowMask={isDoctor && cdss?.status === 'done'}
            showMaskOverlay={isDoctor && showMaskOverlay}
            onToggleMaskOverlay={() => setShowMaskOverlay((v) => !v)}
            readOnly={isPatient}
          />
        </div>

        {/* Patients NEVER see the AI panel */}
        {isDoctor && (
          <div className="lg:col-span-4 xl:col-span-3">
            <AiCdssPanel
              study={study}
              cdss={cdss}
              loading={loadingCdss}
              actionBusy={actionBusy}
              showMaskOverlay={showMaskOverlay}
              onToggleMaskOverlay={() => setShowMaskOverlay((v) => !v)}
              onAccept={() => handleReview('accepted')}
              onReject={() => handleReview('rejected')}
              onRerun={handleRerun}
              onRetry={handleRetry}
            />
          </div>
        )}
      </div>
    </div>
  );
}