"""
Two-stage kidney + tumor segmentation, command-line version of app.py.

Usage:
    python infer.py --input /path/to/dicom_folder --out result
    python infer.py --input case.nii.gz --out result --s1 model_s1.pth --s2 model_s2.pth

Outputs:
    result_mask.nii.gz   labels in the ORIGINAL CT grid: 0=background, 1=kidney, 2=tumor
    result_preview.png   slice with the largest tumor (needs matplotlib, optional)

Input must be the CT image series (not a DICOM-SEG file).
"""
import argparse
import os

import numpy as np
import SimpleITK as sitk
import torch
from monai.inferers import sliding_window_inference
from monai.networks.nets import SegResNet
from monai.transforms import Resize
from scipy.ndimage import label

TARGET_SPACING = (1.5, 1.5, 3.0)  # same as preprocess.py / training


def read_ct(path):
    if os.path.isfile(path):
        return sitk.ReadImage(path)
    reader = sitk.ImageSeriesReader()
    ids = reader.GetGDCMSeriesIDs(path)
    if not ids:
        raise SystemExit(f"No DICOM series found in {path}")
    # pick the series with the most slices
    best = max(ids, key=lambda i: len(reader.GetGDCMSeriesFileNames(path, i)))
    files = reader.GetGDCMSeriesFileNames(path, best)
    print(f"Using series {best} ({len(files)} files)")
    reader.SetFileNames(files)
    return reader.Execute()


def resample(img, spacing=TARGET_SPACING, is_label=False):
    res = sitk.ResampleImageFilter()
    res.SetOutputSpacing(spacing)
    res.SetSize([int(round(img.GetSize()[i] * img.GetSpacing()[i] / spacing[i])) for i in range(3)])
    res.SetOutputDirection(img.GetDirection())
    res.SetOutputOrigin(img.GetOrigin())
    res.SetDefaultPixelValue(-1024 if not is_label else 0)
    res.SetInterpolator(sitk.sitkNearestNeighbor if is_label else sitk.sitkLinear)
    return res.Execute(img)


def bbox(mask, margin=15):
    nz, ny, nx = (np.any(mask, axis=a) for a in ((1, 2), (0, 2), (0, 1)))
    if not nz.any():
        return None
    z, y, x = (np.where(a)[0] for a in (nz, ny, nx))
    s = mask.shape
    return (max(0, z[0] - margin), min(s[0], z[-1] + margin + 1),
            max(0, y[0] - margin), min(s[1], y[-1] + margin + 1),
            max(0, x[0] - margin), min(s[2], x[-1] + margin + 1))


def load_models(s1_path, s2_path, device):
    m1 = SegResNet(spatial_dims=3, in_channels=2, out_channels=1, init_filters=16).to(device)
    m2 = SegResNet(spatial_dims=3, in_channels=3, out_channels=1, init_filters=32,
                   blocks_down=[1, 2, 2, 4]).to(device)
    # weights_only=True: refuse to unpickle arbitrary code from the checkpoint
    m1.load_state_dict(torch.load(s1_path, map_location=device, weights_only=True))
    m2.load_state_dict(torch.load(s2_path, map_location=device, weights_only=True))
    return m1.eval(), m2.eval()


@torch.no_grad()
def segment(vol_zyx, m1, m2, device):
    win = lambda a, lo, hi: (np.clip(a, lo, hi) - lo) / (hi - lo)
    dual = np.stack([win(vol_zyx, -150, 250), win(vol_zyx, -30, 170)], 0).astype(np.float32)

    # Stage 1: coarse kidney mask on a 128^3 downsample (trilinear, as in training)
    x = Resize((128, 128, 128), mode="trilinear")(torch.from_numpy(dual)).unsqueeze(0).to(device)
    low = (m1(x).sigmoid() > 0.5).float().squeeze(0).cpu()
    m1_full = Resize(vol_zyx.shape, mode="nearest")(low).squeeze(0).numpy()

    final = (m1_full > 0).astype(np.uint8)  # 1 = kidney
    comps, n = label(m1_full)
    print(f"Stage 1 found {n} kidney component(s)")
    for i in range(1, n + 1):
        box = bbox(comps == i)
        if box is None:
            continue
        z0, z1, y0, y1, x0, x1 = box
        crop = np.concatenate([dual[:, z0:z1, y0:y1, x0:x1],
                               m1_full[z0:z1, y0:y1, x0:x1][None]], 0)
        inp = torch.from_numpy(crop).unsqueeze(0).float().to(device)
        p2 = sliding_window_inference(inp, (128, 128, 128), 4, m2).sigmoid() > 0.5
        p2 = p2.squeeze().cpu().numpy()
        region = final[z0:z1, y0:y1, x0:x1]
        region[p2] = 2  # 2 = tumor
    return final


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True, help="DICOM CT folder or NIfTI file")
    ap.add_argument("--out", default="result", help="output prefix")
    ap.add_argument("--s1", default="model_s1.pth")
    ap.add_argument("--s2", default="model_s2.pth")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    a = ap.parse_args()

    img = read_ct(a.input)
    print("Original size/spacing:", img.GetSize(), img.GetSpacing())
    rs = resample(img)
    vol = sitk.GetArrayFromImage(rs)  # (z, y, x), HU
    print("Resampled shape (z,y,x):", vol.shape, "| HU range:", vol.min(), vol.max())

    m1, m2 = load_models(a.s1, a.s2, a.device)
    pred = segment(vol, m1, m2, a.device)

    vox_ml = TARGET_SPACING[0] * TARGET_SPACING[1] * TARGET_SPACING[2] / 1000.0
    print(f"Kidney: {(pred == 1).sum() * vox_ml:.1f} mL | Tumor: {(pred == 2).sum() * vox_ml:.1f} mL")

    # Save mask back in the original CT grid so it overlays on the source scan
    out_rs = sitk.GetImageFromArray(pred)
    out_rs.CopyInformation(rs)
    out = sitk.Resample(out_rs, img, sitk.Transform(), sitk.sitkNearestNeighbor, 0, sitk.sitkUInt8)
    sitk.WriteImage(out, a.out + "_mask.nii.gz")
    print("Wrote", a.out + "_mask.nii.gz")

    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        area = (pred == 2).sum(axis=(1, 2))
        k = int(area.argmax()) if area.max() > 0 else vol.shape[0] // 2
        bg = np.clip(vol[k], -150, 250)
        fig, ax = plt.subplots(1, 2, figsize=(10, 5))
        ax[0].imshow(bg, cmap="gray"); ax[0].set_title(f"slice {k}")
        ax[1].imshow(bg, cmap="gray")
        ax[1].imshow(np.ma.masked_equal(pred[k], 0), cmap="autumn_r", alpha=0.5, vmin=1, vmax=2)
        ax[1].set_title("kidney=yellow, tumor=red")
        for x in ax: x.axis("off")
        fig.savefig(a.out + "_preview.png", dpi=120, bbox_inches="tight")
        print("Wrote", a.out + "_preview.png")
    except ImportError:
        pass


if __name__ == "__main__":
    main()
