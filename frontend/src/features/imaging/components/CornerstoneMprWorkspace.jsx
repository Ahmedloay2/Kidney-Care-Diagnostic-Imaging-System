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
} from 'lucide-react';
import {
  WINDOW_PRESETS,
  loadStudyVolumeIntoCornerstone,
} from '../viewer/cornerstoneInit';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export default function CornerstoneMprWorkspace({
  studyUid,
  showMaskOverlay,
  onToggleMaskOverlay,
  canShowMask,
}) {
  const axialRef = useRef(null);
  const sagittalRef = useRef(null);
  const coronalRef = useRef(null);
  const volume3dRef = useRef(null);

  const engineRef = useRef(null);
  const toolGroupRef = useRef(null);

  const [activeTool, setActiveTool] = useState('StackScroll');
  const [presetKey, setPresetKey] = useState('soft_tissue');
  const [invertFilter, setInvertFilter] = useState(false);
  const [sharpenFilter, setSharpenFilter] = useState(false);
  const [viewerReady, setViewerReady] = useState(false);
  const [viewerError, setViewerError] = useState('');

  const renderingEngineId = `nephro-engine-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const toolGroupId = `nephro-tg-${studyUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const volumeId = `cornerstoneStreamingImageVolume:ct-${studyUid}`;
  const maskVolumeId = `cornerstoneStreamingImageVolume:mask-${studyUid}`;
  const segmentationId = `seg-${studyUid}`;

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

        // Clean up previous instances if hot-reloading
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

        // Attach CT volume to MPR viewports
        await cornerstone.setVolumesForViewports(
          renderingEngine,
          [{ volumeId }],
          ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP']
        );

        // Attach CT volume to 3D viewport with CT-Bone/Renal preset
        await cornerstone.setVolumesForViewports(
          renderingEngine,
          [{ volumeId }],
          ['VOLUME_3D_VP']
        );
        const vp3d = renderingEngine.getViewport('VOLUME_3D_VP');
        if (vp3d?.setProperties) {
          vp3d.setProperties({ preset: 'CT-Bone' });
        }

        // Register segmentation labelmap for mask overlay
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

        // Setup interactive tool group
        const toolGroup = cornerstoneTools.ToolGroupManager.createToolGroup(toolGroupId);
        toolGroupRef.current = toolGroup;

        toolGroup.addTool(cornerstoneTools.StackScrollTool.toolName);
        toolGroup.addTool(cornerstoneTools.ZoomTool.toolName);
        toolGroup.addTool(cornerstoneTools.PanTool.toolName);
        toolGroup.addTool(cornerstoneTools.WindowLevelTool.toolName);

        ['AXIAL_VP', 'SAGITTAL_VP', 'CORONAL_VP', 'VOLUME_3D_VP'].forEach((vpId) => {
          toolGroup.addViewport(vpId, renderingEngineId);
        });

        // Mouse wheel always scrolls slices on MPR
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

  // Toggle Mask Overlay visibility (AI-04)
  useEffect(() => {
    if (!viewerReady) return;
    try {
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
    } catch {
      // ignore if mask not loaded yet
    }
  }, [showMaskOverlay, canShowMask, viewerReady, segmentationId]);

  function selectPrimaryTool(toolName) {
    setActiveTool(toolName);
    const tg = toolGroupRef.current;
    if (!tg) return;

    [
      cornerstoneTools.StackScrollTool.toolName,
      cornerstoneTools.ZoomTool.toolName,
      cornerstoneTools.PanTool.toolName,
      cornerstoneTools.WindowLevelTool.toolName,
    ].forEach((t) => tg.setToolPassive(t));

    // Keep wheel scrolling active
    tg.setToolActive(cornerstoneTools.StackScrollTool.toolName, {
      bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Wheel }],
    });
    tg.setToolActive(toolName, {
      bindings: [{ mouseButton: cornerstoneTools.Enums.MouseBindings.Primary }],
    });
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
      {/* Toolbar (NephroCare Teal Theme) */}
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
          {/* Image Filters (IMG-06) */}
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

          {/* Mask Overlay Toggle (AI-04 - Doctor only when segmentation done) */}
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

      {viewerError && (
        <div className="bg-rose-950/90 px-4 py-3 text-xs text-rose-200">
          {viewerError}
        </div>
      )}

      {/* 2x2 MPR + 3D Grid */}
      <div
        className="grid flex-1 grid-cols-1 gap-1.5 bg-teal-800/90 p-1.5 md:grid-cols-2 md:grid-rows-2"
        style={canvasFilterStyle}
      >
        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black">
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            AXIAL
          </span>
          <div ref={axialRef} className="h-full w-full" />
        </div>

        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black">
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            SAGITTAL
          </span>
          <div ref={sagittalRef} className="h-full w-full" />
        </div>

        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black">
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-200">
            CORONAL
          </span>
          <div ref={coronalRef} className="h-full w-full" />
        </div>

        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-teal-700/80 bg-black">
          <span className="pointer-events-none absolute left-2.5 top-2 z-10 rounded bg-teal-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
            3D VOLUME RENDER
          </span>
          <div ref={volume3dRef} className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}