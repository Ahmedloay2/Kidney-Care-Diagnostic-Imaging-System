"""Read a study from Orthanc, segment it, compute volumes, save the mask."""
import os

import httpx
import numpy as np
import SimpleITK as sitk
import torch
from monai.inferers import sliding_window_inference
from monai.transforms import Resize
from scipy.ndimage import label

from infer import TARGET_SPACING, bbox, load_models, resample  # noqa: F401

ROI = (128, 128, 128)


def download_ct(study_uid, folder, url, auth):
    """Download the CT series with the most slices (thinnest slices on ties)."""
    with httpx.Client(base_url=url.rstrip("/"), auth=auth, timeout=120) as c:
        def get(path):
            r = c.get(path)
            r.raise_for_status()
            return r

        r = c.post("/tools/find", json={"Level": "Study", "Query": {"StudyInstanceUID": study_uid}})
        r.raise_for_status()
        found = r.json()
        if not found:
            raise ValueError("Study not found in Orthanc")
        series = [s for s in get(f"/studies/{found[0]}/series").json()
                  if s["MainDicomTags"].get("Modality") == "CT"]
        if not series:
            raise ValueError("Study has no CT series")

        def thickness(s):
            tags = get(f"/instances/{s['Instances'][0]}/simplified-tags").json()
            try:
                return float(tags["SliceThickness"])
            except (KeyError, ValueError):
                return float("inf")

        most = max(len(s["Instances"]) for s in series)
        tied = [s for s in series if len(s["Instances"]) == most]
        chosen = min(tied, key=thickness) if len(tied) > 1 else tied[0]
        for i, instance in enumerate(chosen["Instances"]):
            with open(os.path.join(folder, f"{i:05d}.dcm"), "wb") as f:
                f.write(get(f"/instances/{instance}/file").content)


def build_volume(folder):
    reader = sitk.ImageSeriesReader()
    ids = reader.GetGDCMSeriesIDs(folder)
    if not ids:
        raise ValueError("No readable DICOM series")
    # one Orthanc series can split into several volumes; take the largest
    files = max((reader.GetGDCMSeriesFileNames(folder, i) for i in ids), key=len)
    reader.SetFileNames(files)
    return reader.Execute()


def window_batches(shape):
    """Number of sliding windows for one crop (MONAI default overlap 0.25)."""
    n = 1
    for size, roi in zip(shape, ROI):
        n *= 1 if size <= roi else int(np.ceil((size - roi) / int(roi * 0.75))) + 1
    return n


@torch.no_grad()
def run_model(vol, models, device, progress):
    """Same two-stage steps as infer.segment, with window-by-window progress."""
    m1, m2 = models
    win = lambda a, lo, hi: (np.clip(a, lo, hi) - lo) / (hi - lo)
    dual = np.stack([win(vol, -150, 250), win(vol, -30, 170)], 0).astype(np.float32)
    x = Resize(ROI, mode="trilinear")(torch.from_numpy(dual)).unsqueeze(0).to(device)
    low = (m1(x).sigmoid() > 0.5).float().squeeze(0).cpu()
    coarse = np.asarray(Resize(vol.shape, mode="nearest")(low).squeeze(0))
    final = (coarse > 0).astype(np.uint8)

    comps, n = label(coarse)
    boxes = [bbox(comps == i) for i in range(1, n + 1)]
    slices = [tuple(slice(b[i], b[i + 1]) for i in (0, 2, 4)) for b in boxes]
    total = sum(window_batches(final[s].shape) for s in slices)
    done = 0

    def predictor(patch):
        nonlocal done
        out = m2(patch)
        done += 1
        progress("running the model", min(100, 100 * done / total))
        return out

    progress("running the model", 0)
    for s in slices:
        crop = np.concatenate([dual[(slice(None),) + s], coarse[s][None]], 0)
        inp = torch.from_numpy(crop).unsqueeze(0).float().to(device)
        p2 = sliding_window_inference(inp, ROI, 1, predictor).sigmoid() > 0.5
        final[s][np.asarray(p2.cpu())[0, 0]] = 2
    return final


def volumes(pred, img):
    """Left/right kidney (tumor excluded) and tumor volume in mL.

    Each connected kidney+tumor region is assigned to a side by its position
    relative to the middle of the scan. DICOM patient x increases to the LEFT.
    """
    ml = float(np.prod(img.GetSpacing())) / 1000.0
    middle = img.TransformContinuousIndexToPhysicalPoint([(s - 1) / 2 for s in img.GetSize()])[0]
    comps, n = label(pred > 0)
    left = right = 0.0
    for i in range(1, n + 1):
        region = comps == i
        z, y, x = (float(a.mean()) for a in np.nonzero(region))
        kidney = np.count_nonzero(region & (pred == 1)) * ml
        if img.TransformContinuousIndexToPhysicalPoint((x, y, z))[0] > middle:
            left += kidney
        else:
            right += kidney
    return {"left_kidney_ml": round(left, 1), "right_kidney_ml": round(right, 1),
            "tumor_ml": round(np.count_nonzero(pred == 2) * ml, 1)}


def segment_study(folder, mask_path, models, device, progress):
    progress("building the volume", 0)
    img = build_volume(folder)
    rs = resample(img)
    pred = run_model(sitk.GetArrayFromImage(rs), models, device, progress)

    progress("computing volumes", 100)
    result = volumes(pred, rs)

    progress("saving the mask", 100)
    small = sitk.GetImageFromArray(pred)
    small.CopyInformation(rs)
    # back to the CT series' own grid and orientation
    mask = sitk.Resample(small, img, sitk.Transform(), sitk.sitkNearestNeighbor, 0, sitk.sitkUInt8)
    os.makedirs(os.path.dirname(mask_path), exist_ok=True)
    partial = mask_path[:-len(".nii.gz")] + ".partial.nii.gz"
    sitk.WriteImage(mask, partial)
    os.replace(partial, mask_path)  # the API never sees a half-written file
    return {**result, "mask_path": mask_path}
