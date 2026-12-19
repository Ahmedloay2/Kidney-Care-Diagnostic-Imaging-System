import { useEffect, useRef, useState } from 'react';
import * as cornerstone from '@cornerstonejs/core';
import * as cornerstoneTools from '@cornerstonejs/tools';
import {
  ZoomIn,
  Move,
  Layers,
  Contrast,
  Sparkles,
  RotateCcw,
  Eye,
  EyeOff,
  Ruler,
  Compass,
  CircleDot,
  MessageSquarePlus,
  Trash2,
  Camera,
  Columns2,
  BookmarkCheck,
} from 'lucide-react';
import {
  WINDOW_PRESETS,
  loadStudyVolumeIntoCornerstone,
  loadRealCdssMaskIntoCornerstone,
} from '../viewer/cornerstoneInit';
import {
  getAnnotatedRecordsForStudy,
  saveAnnotatedRecordForStudy,
  deleteAnnotatedRecordForStudy,
} from '../viewer/annotatedRecordStore';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export default function CornerstoneMprWorkspace({
  studyUid,
  patientStudies = [],
  showMaskOverlay,
  onToggleMaskOverlay,
  canShowMask,
  readOnly = false,
}) {
  const axialRef = useRef(null);
  const sagittalRef = useRef(null);
  const coronalRef = useRef(null);
  const volume3dRef = useRef(null);

  // Comparison mode secondary viewport ref
  const compareAxialRef = useRef(null);

  const engineRef = useRef(null);
  const toolGroupRef = useRef(null);

  const [activeTool, setActiveTool] = useState('StackScroll');
  const [presetKey, setPresetKey] = useState('soft_tissue');
  const [invertFilter, setInvertFilter] = useState(false);
  const [sharpenFilter, setSharpenFilter] = useState(false);
  const [viewerReady, setViewerReady] = useState(false);
  const [viewerError, setViewerError] = useState('');

  // Bonus 1: Annotations, Notes & Snapshots integrated into Patient Record
  const [noteText, setNoteText] = useState('');
  const [captureViewport, setCaptureViewport] = useState('AXIAL');
  const [savedSnapshots, setSavedSnapshots] = useState(() =>
    getAnnotatedRecordsForStudy(studyUid)
  );
  const [saveBanner, setSaveBanner] = useState('');

  // Bonus 2: Comparison Mode (Side-by-Side)
  const [comparisonMode, setComparisonMode] = useState(false);
  const [compareStudyUid, setCompareStudyUid] = useState('');
  const [compareModalityLabel, setCompareModalityLabel] = useState('Historical CT / MRI');
  const [compareLoading, setCompareLoading] = useState(false);

  const renderingEngineId = `nephro-engine-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const toolGroupId = `nephro-tg-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const volumeId = `cornerstoneStreamingImageVolume:ct-${studyUid}`;
  const maskVolumeId = `cornerstoneStreamingImageVolume:mask-${studyUid}`;
  const segmentationId = `seg-${studyUid}`;

  useEffect(() => {
    setSavedSnapshots(getAnnotatedRecordsForStudy(studyUid));
  }, [studyUid]);

  // Default comparison study selection if patient has multiple studies
const otherStudies = (patientStudies || []).filter(
    (s) => s?.study_uid && s.study_uid !== studyUid
  );
  const effectiveCompareStudyUid = otherStudies.some(
    (s) => s.study_uid === compareStudyUid
  )
    ? compareStudyUid
    : otherStudies[0]?.study_uid || '';
  useEffect(() => {
    let cancelled = false;

    async function setupViewer() {
      setViewerReady(false);
      setViewerError('');

      try {
        await loadStudyVolumeIntoCornerstone({
          studyUid,
          volumeId,
          maskVolumeId,
          useMock: USE_MOCK,
        });

        if (cancelled) return;

        try {
          cornerstoneTools.ToolGroupManager.destroyToolGroup(toolGroupId);
        } catch {
          // ignore
        }
        try {
          cornerstone.getRenderingEngine(renderingEngineId)?.destroy();
        } catch {
          // ignore
        }

        const renderingEngine = new cornerstone.RenderingEngine(renderingEngineId);
        engineRef.current = renderingEngine;

        const viewports = [
          {
            viewportId: 'AXIAL_VP',
            type: cornerstone.Enums.ViewportType.ORTHOGRAPHIC,
            element: axialRef.current,
            defaultOptions: {
              orientation: cornerstone.Enums.OrientationAxis.AXIAL,
              background: [0.02, 0.08, 0.08],
            },
          },
          {
            viewportId: 'SAGITTAL_VP',
            type: cornerstone.Enums.ViewportType.ORTHOGRAPHIC,
            element: sagittalRef.current,
            defaultOptions: {
              orientation: cornerstone.Enums.OrientationAxis.SAGITTAL,
              background: [0.02, 0.08, 0.08],
            },
          },
          {
            viewportId: 'CORONAL_VP',
            type: cornerstone.Enums.ViewportType.ORTHOGRAPHIC,
            element: coronalRef.current,
            defaultOptions: {
              orientation: cornerstone.Enums.OrientationAxis.CORONAL,
              background: [0.02, 0.08, 0.08],
            },
          },
          {
            viewportId: 'VOLUME_3D_VP',
            type: cornerstone.Enums.ViewportType.VOLUME_3D,
            element: volume3dRef.current,
            defaultOptions: {
              orientation: cornerstone.Enums.OrientationAxis.CORONAL,
              background: [0.01, 0.05, 0.05],
            },
          },
        ];

        renderingEngine.setViewports(viewports);

        await cornerstone.setVolumesForViewports(
          renderingEngine,
          [{ volumeId }],
          ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP']
        );

        await cornerstone.setVolumesForViewports(
          renderingEngine,
          [{ volumeId }],
          ['VOLUME_3D_VP']
        );
        function configureClear3dBoneAndVesselsPreset(vp3d) {
  if (!vp3d) return;
  try {
    if (vp3d.setProperties) {
      vp3d.setProperties({ preset: 'CT-AAA' });
    }
    const actorEntry = vp3d.getDefaultActor?.();
    const property = actorEntry?.actor?.getProperty?.();
    if (property) {
      const scalarOpacity = property.getScalarOpacity?.(0);
      if (scalarOpacity?.removeAllPoints) {
        scalarOpacity.removeAllPoints();
        scalarOpacity.addPoint(-1000, 0.0);
        scalarOpacity.addPoint(120, 0.0);
        scalarOpacity.addPoint(160, 0.18);
        scalarOpacity.addPoint(280, 0.45);
        scalarOpacity.addPoint(400, 0.85);
        scalarOpacity.addPoint(1200, 1.0);
      }

      const colorTransfer = property.getRGBTransferFunction?.(0);
      if (colorTransfer?.removeAllPoints) {
        colorTransfer.removeAllPoints();
        colorTransfer.addRGBPoint(-1000, 0.0, 0.0, 0.0);
        colorTransfer.addRGBPoint(120, 0.45, 0.12, 0.12);
        colorTransfer.addRGBPoint(220, 0.85, 0.35, 0.25);
        colorTransfer.addRGBPoint(380, 0.96, 0.92, 0.82);
        colorTransfer.addRGBPoint(1200, 1.0, 0.99, 0.95);
      }

      property.setShade?.(true);
      property.setAmbient?.(0.25);
      property.setDiffuse?.(0.75);
      property.setSpecular?.(0.3);
      property.setSpecularPower?.(15);
    }
  } catch {
    // ignore
  }
}

const vp3d = renderingEngine.getViewport('VOLUME_3D_VP');
configureClear3dBoneAndVesselsPreset(vp3d);

        try {
          cornerstoneTools.segmentation.removeSegmentation(segmentationId);
        } catch {
          // ignore
        }

        if (cornerstone.cache.getVolume(maskVolumeId)) {
          cornerstoneTools.segmentation.addSegmentations([
            {
              segmentationId,
              representation: {
                type: cornerstoneTools.Enums.SegmentationRepresentations.Labelmap,
                data: { volumeId: maskVolumeId },
              },
            },
          ]);

          await cornerstoneTools.segmentation.addLabelmapRepresentationToViewportMap({
            AXIAL_VP: [{ segmentationId }],
            SAGITTAL_VP: [{ segmentationId }],
            CORONAL_VP: [{ segmentationId }],
          });
        }

        const toolGroup = cornerstoneTools.ToolGroupManager.createToolGroup(toolGroupId);
        toolGroupRef.current = toolGroup;

        const toolNames = [
          cornerstoneTools.StackScrollTool?.toolName,
          cornerstoneTools.ZoomTool?.toolName,
          cornerstoneTools.PanTool?.toolName,
          cornerstoneTools.WindowLevelTool?.toolName,
          cornerstoneTools.LengthTool?.toolName,
          cornerstoneTools.AngleTool?.toolName,
          cornerstoneTools.EllipticalROITool?.toolName,
          cornerstoneTools.ArrowAnnotateTool?.toolName,
        ].filter(Boolean);

        toolNames.forEach((name) => toolGroup.addTool(name));

        ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP', 'VOLUME_3D_VP'].forEach((vpId) => {
          toolGroup.addViewport(vpId, renderingEngineId);
        });

        toolGroup.setToolActive(cornerstoneTools.StackScrollTool.toolName, {
          bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Wheel }],
        });
        toolGroup.setToolActive(cornerstoneTools.WindowLevelTool.toolName, {
          bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Primary }],
        });

        applyWindowPreset('soft_tissue', renderingEngine);
        renderingEngine.render();

        if (!cancelled) setViewerReady(true);
      } catch (err) {
        if (!cancelled) {
          setViewerError(err.message || 'Unable to initialize Cornerstone3D workspace.');
        }
      }
    }

    setupViewer();

    return () => {
      cancelled = true;
      try {
        cornerstoneTools.ToolGroupManager.destroyToolGroup(toolGroupId);
      } catch {
        // ignore
      }
      try {
        cornerstone.getRenderingEngine(renderingEngineId)?.destroy();
      } catch {
        // ignore
      }
    };
  }, [studyUid]);

  // Setup or tear down Comparison Mode Side-by-Side Viewport
  useEffect(() => {
    if (!viewerReady || !comparisonMode || !compareAxialRef.current || !compareStudyUid) {
      return;
    }

    let cancelled = false;
    const compareEngineId = `nephro-compare-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
    const compareTgId = `nephro-compare-tg-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
    const compareVolId = `cornerstoneStreamingImageVolume:compare-${compareStudyUid}`;

    async function initComparisonViewport() {
      setCompareLoading(true);
      try {
     if (!compareStudyUid || compareStudyUid.endsWith('-prior-baseline')) {
          return;
        }
        await loadStudyVolumeIntoCornerstone({
          studyUid: compareStudyUid,
          volumeId: compareVolId,
          maskVolumeId: `${compareVolId}-mask`,
          useMock: false,
        });

        if (cancelled) return;

        try {
          cornerstoneTools.ToolGroupManager.destroyToolGroup(compareTgId);
        } catch {
          // ignore
        }
        try {
          cornerstone.getRenderingEngine(compareEngineId)?.destroy();
        } catch {
          // ignore
        }

        const cEngine = new cornerstone.RenderingEngine(compareEngineId);
        cEngine.setViewports([
          {
            viewportId: 'COMPARE_AXIAL_VP',
            type: cornerstone.Enums.ViewportType.ORTHOGRAPHIC,
            element: compareAxialRef.current,
            defaultOptions: {
              orientation: cornerstone.Enums.OrientationAxis.AXIAL,
              background: [0.02, 0.08, 0.08],
            },
          },
        ]);

        await cornerstone.setVolumesForViewports(
          cEngine,
          [{ volumeId: compareVolId }],
          ['COMPARE_AXIAL_VP']
        );

        const cTg = cornerstoneTools.ToolGroupManager.createToolGroup(compareTgId);
        cTg.addTool(cornerstoneTools.StackScrollTool.toolName);
        cTg.addTool(cornerstoneTools.WindowLevelTool.toolName);
        cTg.addTool(cornerstoneTools.ZoomTool.toolName);
        cTg.addViewport('COMPARE_AXIAL_VP', compareEngineId);

        cTg.setToolActive(cornerstoneTools.StackScrollTool.toolName, {
          bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Wheel }],
        });
        cTg.setToolActive(cornerstoneTools.WindowLevelTool.toolName, {
          bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Primary }],
        });

        cEngine.render();
      } catch {
        // Fallback silently if comparison volume fails
      } finally {
        if (!cancelled) setCompareLoading(false);
      }
    }

    initComparisonViewport();

    return () => {
      cancelled = true;
      try {
        cornerstoneTools.ToolGroupManager.destroyToolGroup(compareTgId);
      } catch {
        // ignore
      }
      try {
        cornerstone.getRenderingEngine(compareEngineId)?.destroy();
      } catch {
        // ignore
      }
    };
  }, [viewerReady, comparisonMode, compareStudyUid, studyUid]);

  // Resize engines when toggling comparison layout
  useEffect(() => {
    if (!viewerReady) return;
    const timer = setTimeout(() => {
      engineRef.current?.resize?.(true);
      engineRef.current?.render?.();
    }, 60);
    return () => clearTimeout(timer);
  }, [comparisonMode, viewerReady]);

// Load & Toggle Mask Overlay visibility (AI-04)
  useEffect(() => {
    if (!viewerReady) return;
    let cancelled = false;

    async function syncMaskOverlay() {
      try {
        if (canShowMask && !USE_MOCK) {
          await loadRealCdssMaskIntoCornerstone({
            studyUid,
            volumeId,
            maskVolumeId,
          });
          if (cancelled) return;

          const existingSeg =
            cornerstoneTools.segmentation.state.getSegmentation(segmentationId);
          if (!existingSeg && cornerstone.cache.getVolume(maskVolumeId)) {
            cornerstoneTools.segmentation.addSegmentations([
              {
                segmentationId,
                representation: {
                  type: cornerstoneTools.Enums.SegmentationRepresentations.Labelmap,
                  data: { volumeId: maskVolumeId },
                },
              },
            ]);

            await cornerstoneTools.segmentation.addLabelmapRepresentationToViewportMap({
              AXIAL_VP: [{ segmentationId }],
              SAGITTAL_VP: [{ segmentationId }],
              CORONAL_VP: [{ segmentationId }],
            });
          }
        }

        ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP'].forEach((vpId) => {
          cornerstoneTools.segmentation.config.visibility.setSegmentationRepresentationVisibility(
            vpId,
            {
              segmentationId,
              type: cornerstoneTools.Enums.SegmentationRepresentations.Labelmap,
            },
            Boolean(canShowMask && showMaskOverlay)
          );
        });
        engineRef.current?.render();
      } catch (err) {
        console.warn('Mask overlay sync warning:', err);
      }
    }

    syncMaskOverlay();

    return () => {
      cancelled = true;
    };
  }, [
    showMaskOverlay,
    canShowMask,
    viewerReady,
    segmentationId,
    studyUid,
    volumeId,
    maskVolumeId,
  ]);

  function selectPrimaryTool(toolName) {
    setActiveTool(toolName);
    const tg = toolGroupRef.current;
    if (!tg) return;

    const allInteractiveTools = [
      cornerstoneTools.StackScrollTool?.toolName,
      cornerstoneTools.ZoomTool?.toolName,
      cornerstoneTools.PanTool?.toolName,
      cornerstoneTools.WindowLevelTool?.toolName,
      cornerstoneTools.LengthTool?.toolName,
      cornerstoneTools.AngleTool?.toolName,
      cornerstoneTools.EllipticalROITool?.toolName,
      cornerstoneTools.ArrowAnnotateTool?.toolName,
    ].filter(Boolean);

    allInteractiveTools.forEach((t) => {
      try {
        tg.setToolPassive(t);
      } catch {
        // ignore
      }
    });

    tg.setToolActive(cornerstoneTools.StackScrollTool.toolName, {
      bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Wheel }],
    });

    try {
      tg.setToolActive(toolName, {
        bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Primary }],
      });
    } catch {
      // ignore
    }
  }

  function handleClearAnnotations() {
    try {
      cornerstoneTools.annotation.state.removeAllAnnotations();
      engineRef.current?.render();
    } catch {
      // ignore
    }
  }

  function handleSaveAnnotatedSnapshot() {
    const targetMap = {
      AXIAL: axialRef.current,
      SAGITTAL: sagittalRef.current,
      CORONAL: coronalRef.current,
    };
    const container = targetMap[captureViewport] || axialRef.current;
    const canvas = container?.querySelector('canvas');

    let dataUrl = '';
    if (canvas) {
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch {
        dataUrl = '';
      }
    }

    const updated = saveAnnotatedRecordForStudy(studyUid, {
      plane: captureViewport,
      note: noteText.trim() || `${captureViewport} annotated slice capture`,
      imageDataUrl: dataUrl,
      hasAiMask: Boolean(canShowMask && showMaskOverlay),
    });

    setSavedSnapshots(updated);
    setNoteText('');
    setSaveBanner('Annotated image & note saved to patient record.');
    setTimeout(() => setSaveBanner(''), 3000);
  }

  function handleDeleteSnapshot(id) {
    const updated = deleteAnnotatedRecordForStudy(studyUid, id);
    setSavedSnapshots(updated);
  }

  function applyWindowPreset(key, customEngine = null) {
    setPresetKey(key);
    const preset = WINDOW_PRESETS[key];
    const engine = customEngine || engineRef.current;
    if (!preset || !engine) return;

    const lower = preset.windowCenter - preset.windowWidth / 2;
    const upper = preset.windowCenter + preset.windowWidth / 2;

    ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP'].forEach((vpId) => {
      const vp = engine.getViewport(vpId);
      if (vp?.setProperties) {
        vp.setProperties({
          voiRange: { lower, upper },
          invert: invertFilter,
        });
      }
    });
    engine.render();
  }

  function handleToggleInvert() {
    const nextInvert = !invertFilter;
    setInvertFilter(nextInvert);
    const engine = engineRef.current;
    if (!engine) return;

    ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP'].forEach((vpId) => {
      const vp = engine.getViewport(vpId);
      if (vp?.setProperties) {
        vp.setProperties({ invert: nextInvert });
      }
    });
    engine.render();
  }

  function handleResetCamera() {
    const engine = engineRef.current;
    if (!engine) return;
    ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP', 'VOLUME_3D_VP'].forEach((vpId) => {
      const vp = engine.getViewport(vpId);
      vp?.resetCamera?.();
    });
    setInvertFilter(false);
    setSharpenFilter(false);
    applyWindowPreset('soft_tissue', engine);
  }

  const canvasFilterStyle = sharpenFilter
    ? { filter: 'contrast(1.22) brightness(1.03)' }
    : undefined;

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-teal-700 bg-teal-900 text-white shadow-lg">
      {/* Primary Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-700/80 bg-teal-800 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectPrimaryTool('WindowLevel')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeTool === 'WindowLevel'
                ? 'bg-white text-teal-900 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            <Contrast className="h-3.5 w-3.5" />
            W/L
          </button>

          <button
            type="button"
            onClick={() => selectPrimaryTool('StackScroll')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeTool === 'StackScroll'
                ? 'bg-white text-teal-900 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Scroll
          </button>

          <button
            type="button"
            onClick={() => selectPrimaryTool('Zoom')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeTool === 'Zoom'
                ? 'bg-white text-teal-900 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            <ZoomIn className="h-3.5 w-3.5" />
            Zoom
          </button>

          <button
            type="button"
            onClick={() => selectPrimaryTool('Pan')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeTool === 'Pan'
                ? 'bg-white text-teal-900 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            Pan
          </button>

          {/* Annotation & Measurement Tools (Doctor Only) */}
          {!readOnly && (
            <>
              <span className="mx-0.5 h-4 w-px bg-teal-600" />
              <button
                type="button"
                onClick={() => selectPrimaryTool('Length')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  activeTool === 'Length'
                    ? 'bg-amber-300 text-teal-950 shadow-sm'
                    : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
                }`}
                title="Measure Distance (mm)"
              >
                <Ruler className="h-3.5 w-3.5" />
                Length
              </button>

              <button
                type="button"
                onClick={() => selectPrimaryTool('Angle')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  activeTool === 'Angle'
                    ? 'bg-amber-300 text-teal-950 shadow-sm'
                    : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
                }`}
                title="Measure Angle (deg)"
              >
                <Compass className="h-3.5 w-3.5" />
                Angle
              </button>

              <button
                type="button"
                onClick={() => selectPrimaryTool('EllipticalROI')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  activeTool === 'EllipticalROI'
                    ? 'bg-amber-300 text-teal-950 shadow-sm'
                    : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
                }`}
                title="Elliptical ROI Area & HU"
              >
                <CircleDot className="h-3.5 w-3.5" />
                ROI
              </button>

              <button
                type="button"
                onClick={() => selectPrimaryTool('ArrowAnnotate')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  activeTool === 'ArrowAnnotate'
                    ? 'bg-amber-300 text-teal-950 shadow-sm'
                    : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
                }`}
                title="Add Arrow Note on Scan"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Note
              </button>

              <button
                type="button"
                onClick={handleClearAnnotations}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-900/70 px-2 py-1.5 font-semibold text-rose-200 hover:bg-rose-900/70"
                title="Clear All Annotations"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <select
            aria-label="Window Preset"
            value={presetKey}
            onChange={(e) => applyWindowPreset(e.target.value)}
            className="rounded-lg border border-teal-600 bg-teal-900/80 px-2.5 py-1.5 text-xs font-medium text-white focus:border-white focus:outline-none"
          >
            {Object.entries(WINDOW_PRESETS).map(([key, item]) => (
              <option key={key} value={key} className="bg-teal-900 text-white">
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setComparisonMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              comparisonMode
                ? 'bg-sky-400 text-teal-950 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
            title="Side-by-Side Comparison Mode (Historical / CT vs MRI)"
          >
            <Columns2 className="h-3.5 w-3.5" />
            {comparisonMode ? 'Exit Compare' : 'Compare'}
          </button>

          <button
            type="button"
            onClick={handleToggleInvert}
            className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
              invertFilter
                ? 'bg-amber-400 text-teal-950 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            Invert
          </button>

          <button
            type="button"
            onClick={() => setSharpenFilter((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              sharpenFilter
                ? 'bg-amber-400 text-teal-950 shadow-sm'
                : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sharpen
          </button>

          {canShowMask && (
            <button
              type="button"
              onClick={onToggleMaskOverlay}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                showMaskOverlay
                  ? 'bg-emerald-400 text-teal-950 shadow-sm'
                  : 'bg-teal-900/70 text-teal-100 hover:bg-teal-700'
              }`}
            >
              {showMaskOverlay ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
              AI Mask {showMaskOverlay ? 'ON' : 'OFF'}
            </button>
          )}

          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1 rounded-lg bg-teal-900/70 px-2.5 py-1.5 font-semibold text-teal-100 hover:bg-teal-700"
            title="Reset Viewports"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Annotated Image & Clinical Note Capture Bar (Doctor Only) */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-700/60 bg-teal-950/60 px-3 py-2 text-xs">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <select
              value={captureViewport}
              onChange={(e) => setCaptureViewport(e.target.value)}
              className="rounded-md border border-teal-700 bg-teal-900 px-2 py-1 text-xs font-semibold text-teal-100"
            >
              <option value="AXIAL">Axial Plane</option>
              <option value="SAGITTAL">Sagittal Plane</option>
              <option value="CORONAL">Coronal Plane</option>
            </select>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add clinical note for annotated slice (e.g., Right renal cortex lesion 24mm)..."
              className="min-w-[220px] flex-1 rounded-md border border-teal-700 bg-teal-900/80 px-2.5 py-1 text-xs text-white placeholder:text-teal-400 focus:border-teal-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveAnnotatedSnapshot}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-3 py-1 font-semibold text-white hover:bg-teal-500"
            >
              <Camera className="h-3.5 w-3.5" />
              Save Annotated Image
            </button>
          </div>
          {saveBanner && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
              <BookmarkCheck className="h-3.5 w-3.5" />
              {saveBanner}
            </span>
          )}
        </div>
      )}

      {viewerError && (
        <div className="bg-rose-950/90 px-4 py-3 text-xs text-rose-200">
          {viewerError}
        </div>
      )}

      {/* Main Viewport Area: Standard 2x2 MPR OR Side-by-Side Comparison */}
      <div
        className={`grid flex-1 gap-1.5 bg-teal-800/90 p-1.5 ${
          comparisonMode
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 md:grid-cols-2 md:grid-rows-2'
        }`}
        style={canvasFilterStyle}
      >
        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black">
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            {comparisonMode ? 'CURRENT STUDY · AXIAL' : 'AXIAL'}
          </span>
          <div ref={axialRef} className="h-full w-full" />
        </div>

        {/* Comparison Secondary Viewport (Rendered when Comparison Mode is active) */}
        {comparisonMode && (
          <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-sky-500/70 bg-black">
            <div className="absolute left-2.5 right-2.5 top-2 z-10 flex flex-wrap items-center justify-between gap-1.5">
              <span className="rounded bg-sky-950/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
                COMPARE · {compareModalityLabel}
              </span>
              <div className="flex items-center gap-1">
                <select
                  value={compareModalityLabel}
                  onChange={(e) => setCompareModalityLabel(e.target.value)}
                  className="rounded border border-sky-700 bg-slate-900/90 px-1.5 py-0.5 text-[11px] text-sky-100"
                >
                  <option value="Historical CT">Historical CT</option>
                  <option value="MRI Renal Comparison">MRI Comparison</option>
                  <option value="Pre-Op Baseline">Pre-Op Baseline</option>
                </select>
                {patientStudies.length > 1 && (
                  <select
                    value={compareStudyUid}
                    onChange={(e) => setCompareStudyUid(e.target.value)}
                    className="max-w-[150px] truncate rounded border border-sky-700 bg-slate-900/90 px-1.5 py-0.5 text-[11px] text-sky-100"
                  >
                    {patientStudies
                      .filter((s) => s.study_uid !== studyUid)
                      .map((s) => (
                        <option key={s.study_uid} value={s.study_uid}>
                          {s.study_date} ({s.status})
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>
            {compareLoading && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/60 text-xs text-sky-200">
                Loading comparison scan...
              </div>
            )}
            {!effectiveCompareStudyUid && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 p-6 text-center text-xs text-slate-300">
                No prior imaging studies available for this patient.
              </div>
            )}
            <div ref={compareAxialRef} className="h-full w-full" />
          </div>
        )}

        {/* Hide remaining 3 panes visually while in side-by-side comparison mode so refs stay intact */}
        <div
          className={`relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black ${
            comparisonMode ? 'hidden' : ''
          }`}
        >
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            SAGITTAL
          </span>
          <div ref={sagittalRef} className="h-full w-full" />
        </div>

        <div
          className={`relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black ${
            comparisonMode ? 'hidden' : ''
          }`}
        >
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            CORONAL
          </span>
          <div ref={coronalRef} className="h-full w-full" />
        </div>

        <div
          className={`relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black ${
            comparisonMode ? 'hidden' : ''
          }`}
        >
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
            3D VOLUME RENDER
          </span>
          <div ref={volume3dRef} className="h-full w-full" />
        </div>
      </div>

      {/* Saved Annotated Snapshots Strip (Integrated with Patient Radiology Report) */}
      {!readOnly && savedSnapshots.length > 0 && (
        <div className="border-t border-teal-700/80 bg-teal-950/90 px-3 py-2">
          <p className="mb-1.5 text-[11px] font-semibold text-teal-200">
            Saved Annotated Images ({savedSnapshots.length}) — Linked to Patient Record & Radiology Report:
          </p>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {savedSnapshots.map((snap) => (
              <div
                key={snap.id}
                className="flex w-48 shrink-0 items-start gap-2 rounded-lg border border-teal-700 bg-teal-900/80 p-1.5 text-[11px]"
              >
                {snap.imageDataUrl ? (
                  <img
                    src={snap.imageDataUrl}
                    alt={snap.plane}
                    className="h-12 w-12 rounded border border-teal-600 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded bg-teal-800 text-[10px]">
                    {snap.plane}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-teal-200">{snap.plane}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(snap.id)}
                      className="text-rose-300 hover:text-rose-200"
                      title="Remove"
                    >
                      ×
                    </button>
                  </div>
                  <p className="line-clamp-2 text-[10px] text-teal-100">{snap.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}