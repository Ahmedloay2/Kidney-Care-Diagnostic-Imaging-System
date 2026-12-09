import * as cornerstone from '@cornerstonejs/core';
import * as cornerstoneTools from '@cornerstonejs/tools';
import cornerstoneDICOMImageLoader from '@cornerstonejs/dicom-image-loader';
import { getFreshAccessToken, getDicomWebBaseUrl } from '../api/imagingViewerApi';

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
    const imageIds = instances
      .map((inst) => {
        const seriesUid = inst['0020000E']?.Value?.[0];
        const sopUid = inst['00080018']?.Value?.[0];
        if (!seriesUid || !sopUid) return null;
        return `wadors:${dicomWebRoot}/studies/${studyUid}/series/${seriesUid}/instances/${sopUid}/frames/1`;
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