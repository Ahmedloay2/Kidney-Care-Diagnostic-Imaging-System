import * as cornerstone from '@cornerstonejs/core';
import * as cornerstoneTools from '@cornerstonejs/tools';
import cornerstoneDICOMImageLoader from '@cornerstonejs/dicom-image-loader';
import {
  getFreshAccessToken,
  getDicomWebBaseUrl,
  imagingViewerApi,
} from '../api/imagingViewerApi';

let initialized = false;
const syntheticImageStore = new Map();
const syntheticMetaStore = new Map();

export const WINDOW_PRESETS = {
  soft_tissue: { label: 'Soft Tissue (Renal)', windowWidth: 400, windowCenter: 40 },
  abdomen: { label: 'Abdomen Contrast', windowWidth: 350, windowCenter: 50 },
  bone: { label: 'Bone', windowWidth: 2000, windowCenter: 500 },
  lung: { label: 'Lung', windowWidth: 1500, windowCenter: -600 },
};

function syntheticImageLoader(imageId) {
  const image = syntheticImageStore.get(imageId);
  if (!image) {
    return { promise: Promise.reject(new Error(`Missing synthetic slice: ${imageId}`)) };
  }
  return { promise: Promise.resolve(image) };
}

function syntheticMetaDataProvider(type, imageId) {
  const meta = syntheticMetaStore.get(imageId);
  if (!meta) return undefined;
  return meta[type];
}

export async function ensureCornerstoneInitialized() {
  if (initialized) return;

  await cornerstone.init();
  await cornerstoneTools.init();

  cornerstoneDICOMImageLoader.init({
    beforeSend: async (xhr) => {
      const token = await getFreshAccessToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }
    },
  });

  // Register custom loaders & metadata provider for synthetic mock volumes
  cornerstone.imageLoader.registerImageLoader('synthetic-ct', syntheticImageLoader);
  cornerstone.imageLoader.registerImageLoader('synthetic-mask', syntheticImageLoader);
  cornerstone.metaData.addProvider(syntheticMetaDataProvider, 10000);

  const {
    StackScrollTool,
    ZoomTool,
    PanTool,
    WindowLevelTool,
    LengthTool,
    AngleTool,
    EllipticalROITool,
    ArrowAnnotateTool,
  } = cornerstoneTools;

  [
    StackScrollTool,
    ZoomTool,
    PanTool,
    WindowLevelTool,
    LengthTool,
    AngleTool,
    EllipticalROITool,
    ArrowAnnotateTool,
  ].forEach((ToolClass) => {
    if (ToolClass && !cornerstoneTools.state.tools[ToolClass.toolName]) {
      cornerstoneTools.addTool(ToolClass);
    }
  });

  initialized = true;
}

async function gunzipBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  // Check gzip magic bytes (0x1f, 0x8b)
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const decompressedStream = new Response(bytes).body.pipeThrough(ds);
      return await new Response(decompressedStream).arrayBuffer();
    }
  }
  return buffer;
}

function parseNiftiMask(niftiArrayBuffer) {
  const view = new DataView(niftiArrayBuffer);
  const sizeofHdr = view.getInt32(0, true);
  const littleEndian = sizeofHdr === 348 || sizeofHdr === 540;

  let nx = 512;
  let ny = 512;
  let nz = 1;
  let datatype = 2;
  let voxOffset = 352;

  if (sizeofHdr === 540 || view.getInt32(0, false) === 540) {
    // NIfTI-2
    nx = Number(view.getBigInt64(24, littleEndian));
    ny = Number(view.getBigInt64(32, littleEndian));
    nz = Number(view.getBigInt64(40, littleEndian));
    datatype = view.getInt16(12, littleEndian);
    voxOffset = Number(view.getBigInt64(168, littleEndian));
  } else {
    // NIfTI-1
    nx = view.getInt16(42, littleEndian);
    ny = view.getInt16(44, littleEndian);
    nz = view.getInt16(46, littleEndian);
    datatype = view.getInt16(70, littleEndian);
    voxOffset = Math.max(352, Math.floor(view.getFloat32(108, littleEndian)));
  }

  const totalVoxels = nx * ny * nz;
  if (datatype === 2) {
    // DT_UINT8
    return {
      dims: [nx, ny, nz],
      data: new Uint8Array(niftiArrayBuffer, voxOffset, totalVoxels),
    };
  }

  const out = new Uint8Array(totalVoxels);
  if (datatype === 4) {
    const src = new Int16Array(niftiArrayBuffer, voxOffset, totalVoxels);
    for (let i = 0; i < totalVoxels; i++) out[i] = src[i];
  } else if (datatype === 8) {
    const src = new Int32Array(niftiArrayBuffer, voxOffset, totalVoxels);
    for (let i = 0; i < totalVoxels; i++) out[i] = src[i];
  } else if (datatype === 16) {
    const src = new Float32Array(niftiArrayBuffer, voxOffset, totalVoxels);
    for (let i = 0; i < totalVoxels; i++) out[i] = Math.round(src[i]);
  } else {
    const src = new Uint8Array(niftiArrayBuffer, voxOffset);
    out.set(src.subarray(0, totalVoxels));
  }

  return { dims: [nx, ny, nz], data: out };
}

export async function loadRealCdssMaskIntoCornerstone({
  studyUid,
  volumeId,
  maskVolumeId,
}) {
  const existing = cornerstone.cache.getVolume(maskVolumeId);
  if (existing) return existing;

  const ctVolume = cornerstone.cache.getVolume(volumeId);
  if (!ctVolume) return null;

  const rawBuffer = await imagingViewerApi.fetchCdssMaskBuffer(studyUid);
  const niftiBuffer = await gunzipBuffer(rawBuffer);
  const { dims: maskDims, data: maskVoxels } = parseNiftiMask(niftiBuffer);

  const labelmapVolume =
    await cornerstone.volumeLoader.createAndCacheDerivedLabelmapVolume(volumeId, {
      volumeId: maskVolumeId,
    });

  const targetScalarData =
    typeof labelmapVolume.getScalarData === 'function'
      ? labelmapVolume.getScalarData()
      : labelmapVolume.voxelManager?.getCompleteScalarDataArray?.() ||
        labelmapVolume.scalarData;

  if (!targetScalarData) {
    throw new Error('Unable to access labelmap scalar data buffer.');
  }

  const [ctX, ctY, ctZ] = ctVolume.dimensions;
  const [mX, mY, mZ] = maskDims;
  const sliceSize = ctX * ctY;

  if (ctX === mX && ctY === mY && ctZ === mZ) {
    targetScalarData.set(maskVoxels.subarray(0, targetScalarData.length));
  } else if (ctX === mX && ctY === mY && mZ > 0) {
    // Map sampled Z slices proportionally back to original NIfTI Z slices
    for (let z = 0; z < ctZ; z++) {
      const srcZ = Math.min(mZ - 1, Math.round((z / Math.max(1, ctZ - 1)) * (mZ - 1)));
      const srcOffset = srcZ * sliceSize;
      const dstOffset = z * sliceSize;
      targetScalarData.set(
        maskVoxels.subarray(srcOffset, srcOffset + sliceSize),
        dstOffset
      );
    }
  } else {
    targetScalarData.set(
      maskVoxels.subarray(0, Math.min(maskVoxels.length, targetScalarData.length))
    );
  }

  if (typeof labelmapVolume.voxelManager?.setCompleteScalarDataArray === 'function') {
    labelmapVolume.voxelManager.setCompleteScalarDataArray(targetScalarData);
  }
  labelmapVolume.modified?.();
  return labelmapVolume;
}

export async function loadStudyVolumeIntoCornerstone({
  studyUid,
  volumeId,
  maskVolumeId,
  useMock,
}) {
  await ensureCornerstoneInitialized();

  if (!useMock) {
    const dicomWebRoot = getDicomWebBaseUrl();
    const token = await getFreshAccessToken();
    const metaRes = await fetch(
      `${dicomWebRoot}/studies/${encodeURIComponent(studyUid)}/metadata`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );

    if (!metaRes.ok) {
      throw new Error(`Failed to fetch DICOMweb study metadata (${metaRes.status})`);
    }

    const instances = await metaRes.json();

    const sortedInstances = [...instances].sort((a, b) => {
      const zA = parseFloat(a['00200032']?.Value?.[2]);
      const zB = parseFloat(b['00200032']?.Value?.[2]);
      if (!Number.isNaN(zA) && !Number.isNaN(zB) && zA !== zB) {
        return zA - zB;
      }
      const instA = parseInt(a['00200013']?.Value?.[0] ?? '0', 10);
      const instB = parseInt(b['00200013']?.Value?.[0] ?? '0', 10);
      return instA - instB;
    });

    const MAX_SLICES = 250;
    const step =
      sortedInstances.length > MAX_SLICES
        ? Math.ceil(sortedInstances.length / MAX_SLICES)
        : 1;
    const sampledInstances = sortedInstances.filter((_, idx) => idx % step === 0);

    const imageIds = sampledInstances
      .map((inst) => {
        const seriesUid = inst['0020000E']?.Value?.[0];
        const sopUid = inst['00080018']?.Value?.[0];
        if (!seriesUid || !sopUid) return null;

        const imageId = `wadors:${dicomWebRoot}/studies/${studyUid}/series/${seriesUid}/instances/${sopUid}/frames/1`;
        cornerstoneDICOMImageLoader.wadors.metaDataManager.add(imageId, inst);

        return imageId;
      })
      .filter(Boolean);

    if (imageIds.length === 0) {
      throw new Error('No viewable CT slices returned from DICOMweb proxy.');
    }

    let volume = cornerstone.cache.getVolume(volumeId);
    if (!volume) {
      volume = await cornerstone.volumeLoader.createAndCacheVolume(volumeId, {
        imageIds,
      });
      await volume.load();
    }
    return { volume, isSynthetic: false };
  }

  const cols = 128;
  const rows = 128;
  const numSlices = 48;
  const spacing = [2.2, 2.2, 2.5];
  const origin = [-140, -140, -60];

  const ctImageIds = [];
  const maskImageIds = [];

  for (let z = 0; z < numSlices; z++) {
    const ctImageId = `synthetic-ct://${studyUid}/slice-${z}`;
    const maskImageId = `synthetic-mask://${studyUid}/slice-${z}`;
    ctImageIds.push(ctImageId);
    maskImageIds.push(maskImageId);

    if (!syntheticImageStore.has(ctImageId)) {
      const nz = (z - numSlices / 2) / (numSlices / 2);
      const imagePositionPatient = [origin[0], origin[1], origin[2] + z * spacing[2]];
      const ctPixels = new Int16Array(cols * rows);
      const maskPixels = new Uint8Array(cols * rows);

      for (let y = 0; y < rows; y++) {
        const ny = (y - rows / 2) / (rows / 2);
        for (let x = 0; x < cols; x++) {
          const nx = (x - cols / 2) / (cols / 2);
          const idx = y * cols + x;

          const torsoDist = (nx * nx) / 0.72 + (ny * ny) / 0.48;
          if (torsoDist > 1.0) {
            ctPixels[idx] = -950;
            continue;
          }

          let hu = 42 + Math.round(Math.sin(x * 0.25) * 6 + Math.cos(y * 0.25) * 6);

          const spineDist = (nx * nx) / 0.018 + ((ny - 0.34) * (ny - 0.34)) / 0.025;
          if (spineDist < 1.0) hu = 780;

          const rkDist =
            ((nx + 0.34) * (nx + 0.34)) / 0.022 +
            ((ny - 0.08) * (ny - 0.08)) / 0.038 +
            (nz * nz) / 0.22;
          if (rkDist < 1.0) {
            hu = 135;
            maskPixels[idx] = 1;
          }

          const lkDist =
            ((nx - 0.34) * (nx - 0.34)) / 0.022 +
            ((ny - 0.08) * (ny - 0.08)) / 0.038 +
            (nz * nz) / 0.22;
          if (lkDist < 1.0) {
            hu = 138;
            maskPixels[idx] = 1;
          }

          const tumorDist =
            ((nx - 0.38) * (nx - 0.38)) / 0.005 +
            ((ny - 0.05) * (ny - 0.05)) / 0.006 +
            ((nz - 0.12) * (nz - 0.12)) / 0.035;
          if (tumorDist < 1.0) {
            hu = 85;
            maskPixels[idx] = 2;
          }

          ctPixels[idx] = hu;
        }
      }

      const sharedPlaneModule = {
        frameOfReferenceUID: `${studyUid}.for`,
        rows,
        columns: cols,
        imageOrientationPatient: [1, 0, 0, 0, 1, 0],
        rowCosines: [1, 0, 0],
        columnCosines: [0, 1, 0],
        imagePositionPatient,
        sliceThickness: spacing[2],
        sliceLocation: imagePositionPatient[2],
        pixelSpacing: [spacing[0], spacing[1]],
        rowPixelSpacing: spacing[0],
        columnPixelSpacing: spacing[1],
      };

      syntheticMetaStore.set(ctImageId, {
        imagePlaneModule: sharedPlaneModule,
        imagePixelModule: {
          samplesPerPixel: 1,
          photometricInterpretation: 'MONOCHROME2',
          rows,
          columns: cols,
          bitsAllocated: 16,
          bitsStored: 16,
          highBit: 15,
          pixelRepresentation: 1,
          smallestPixelValue: -1000,
          largestPixelValue: 800,
        },
        voiLutModule: {
          windowCenter: [40],
          windowWidth: [400],
        },
        modalityLutModule: {
          rescaleIntercept: 0,
          rescaleSlope: 1,
          rescaleType: 'HU',
        },
        generalSeriesModule: {
          modality: 'CT',
          seriesInstanceUID: `${studyUid}.1`,
          seriesNumber: 1,
        },
      });

      syntheticMetaStore.set(maskImageId, {
        imagePlaneModule: sharedPlaneModule,
        imagePixelModule: {
          samplesPerPixel: 1,
          photometricInterpretation: 'MONOCHROME2',
          rows,
          columns: cols,
          bitsAllocated: 8,
          bitsStored: 8,
          highBit: 7,
          pixelRepresentation: 0,
          smallestPixelValue: 0,
          largestPixelValue: 2,
        },
        voiLutModule: {
          windowCenter: [1],
          windowWidth: [2],
        },
        modalityLutModule: {
          rescaleIntercept: 0,
          rescaleSlope: 1,
        },
        generalSeriesModule: {
          modality: 'SEG',
          seriesInstanceUID: `${studyUid}.seg`,
          seriesNumber: 2,
        },
      });

      syntheticImageStore.set(ctImageId, {
        imageId: ctImageId,
        minPixelValue: -1000,
        maxPixelValue: 800,
        slope: 1,
        intercept: 0,
        windowCenter: 40,
        windowWidth: 400,
        rows,
        columns: cols,
        height: rows,
        width: cols,
        color: false,
        rgba: false,
        numComps: 1,
        columnPixelSpacing: spacing[0],
        rowPixelSpacing: spacing[1],
        sliceThickness: spacing[2],
        imagePositionPatient,
        imageOrientationPatient: [1, 0, 0, 0, 1, 0],
        sizeInBytes: ctPixels.byteLength,
        getPixelData: () => ctPixels,
      });

      syntheticImageStore.set(maskImageId, {
        imageId: maskImageId,
        minPixelValue: 0,
        maxPixelValue: 2,
        slope: 1,
        intercept: 0,
        windowCenter: 1,
        windowWidth: 2,
        rows,
        columns: cols,
        height: rows,
        width: cols,
        color: false,
        rgba: false,
        numComps: 1,
        columnPixelSpacing: spacing[0],
        rowPixelSpacing: spacing[1],
        sliceThickness: spacing[2],
        imagePositionPatient,
        imageOrientationPatient: [1, 0, 0, 0, 1, 0],
        sizeInBytes: maskPixels.byteLength,
        getPixelData: () => maskPixels,
      });
    }
  }

  let volume = cornerstone.cache.getVolume(volumeId);
  if (!volume) {
    volume = await cornerstone.volumeLoader.createAndCacheVolume(volumeId, {
      imageIds: ctImageIds,
    });
    await volume.load();
  }

  let maskVolume = cornerstone.cache.getVolume(maskVolumeId);
  if (!maskVolume) {
    maskVolume = await cornerstone.volumeLoader.createAndCacheVolume(maskVolumeId, {
      imageIds: maskImageIds,
    });
    await maskVolume.load();
  }

  return { volume, maskVolume, isSynthetic: true };
}