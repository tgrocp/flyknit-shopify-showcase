#!/usr/bin/env python3
"""Slice, optimize, and verify all web image assets for Fly-Knit Shopify Showcase.

Reuses verified Nano Banana v2 high-fashion images and transparent 3D layers
already on disk (zero Blender, zero image generation).
"""

from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = REPO_ROOT / "docs" / "assets"

BRAIN_DIR = Path("/Users/eddie93/.gemini/antigravity/brain/b8965b91-bc23-4eb7-8b06-08ea800564d8")
CONCEPTS_DIR = Path("/Users/eddie93/.gemini/antigravity/scratch/flyknit_shopify_demos/nano_banana_v2_concepts")
PRODUCTS_DIR = Path("/Users/eddie93/.gemini/antigravity/scratch/flyknit_shopify_demos/assets")
LAYERS_3D_DIR = Path("/Users/eddie93/.gemini/antigravity/scratch/flyknit-3d-exploded-ts/assets")

MOODBOARD_2X2 = BRAIN_DIR / "footwear_campaign_moodboard_2x2_1798030162382.jpg"
LOOKBOOK_4COL = BRAIN_DIR / "lookbook_4col_knit_shoes_1798030160854.jpg"

HERO_SOURCES: dict[str, Path] = {
    "hero_vivaia_oatmeal.jpg": BRAIN_DIR / "oatmeal_knit_mary_jane_flats_1798019507588.jpg",
    "hero_rothys_navy.jpg": BRAIN_DIR / "midnight_navy_knit_flats_editorial_1798019510518.jpg",
    "hero_allbirds_sage.jpg": BRAIN_DIR / "sage_knit_slipon_travel_shoes_1798019506679.jpg",
}

VARIANT_NAMES: list[str] = [
    "v_oat",
    "v_burgundy_pair",
    "v_forest_pair",
    "v_slate_pair",
    "v_heel_macro",
    "v_insole",
    "r_navy",
    "r_burgundy",
    "r_forest",
    "r_charcoal",
    "r_knit_macro",
    "a_sage",
    "a_oat",
    "a_slate_blue",
    "a_obsidian",
    "a_droplet_macro",
    "a_insole_macro",
]

CONCEPT_MAP: dict[str, str] = {
    "concept_01_vivaia_street.jpg": "01_VIVAIA升级版_阳光街头首页视觉稿.jpg",
    "concept_02_rothys_pdp.jpg": "02_Rothys升级版_摩登杂志商品页视觉稿.jpg",
    "concept_03_allbirds_3d.jpg": "03_Allbirds升级版_3D科技解剖页视觉稿.jpg",
    "concept_04_mobile_3screen.jpg": "04_手机端短视频落地页_3屏联动视觉稿.jpg",
    "concept_05_proof_moodboard.jpg": "05_四大爆款卖点_泼咖啡折弯机洗软枕摄影参考.jpg",
    "concept_06_lookbook_4col.jpg": "06_多巴胺爆色_四种真人穿搭画廊摄影参考.jpg",
}

LAYER_3D_NAMES: list[str] = [
    "layer1_upper_sage.png",
    "layer1_upper_cherry.png",
    "layer1_upper_navy.png",
    "layer1_upper_oat.png",
    "layer2_heel_pillow.png",
    "layer3_insole.png",
    "layer4_outsole.png",
]


def _contiguous_runs(indices: np.ndarray) -> list[tuple[int, int]]:
    if len(indices) == 0:
        return []
    runs: list[tuple[int, int]] = []
    start = int(indices[0])
    prev = start
    for idx in indices[1:]:
        val = int(idx)
        if val != prev + 1:
            runs.append((start, prev))
            start = val
        prev = val
    runs.append((start, prev))
    return runs


def find_white_gutters(
    arr: np.ndarray,
    axis: int,
    expected_centers: list[int],
    search_radius: int = 24,
    margin_px: int = 4,
) -> list[tuple[int, int]]:
    """Find bright white gutter bands near expected split centers.

    axis=0 scans rows (horizontal gutters); axis=1 scans cols (vertical gutters).
    Returns padded (start, end_exclusive) spans to remove completely, including
    anti-aliased edge pixels and adjacent JPEG ringing.
    """
    lum = arr.astype(np.float32).mean(axis=2)
    reduce_axis = 1 if axis == 0 else 0
    line_mean = lum.mean(axis=reduce_axis)
    line_p5 = np.percentile(lum, 5, axis=reduce_axis)
    size = lum.shape[axis]

    gutters: list[tuple[int, int]] = []
    for center in expected_centers:
        lo = max(0, center - search_radius)
        hi = min(size, center + search_radius)
        window = np.arange(lo, hi)
        white_mask = (line_mean[lo:hi] > 235) & (line_p5[lo:hi] > 215)
        white_idxs = window[white_mask]
        runs = _contiguous_runs(white_idxs)
        if not runs:
            raise RuntimeError(f"Could not locate white gutter near axis={axis}, center={center}")
        # Pick the run closest to expected center (widest tie-breaker)
        g_start, g_end = min(
            runs,
            key=lambda r: (abs(((r[0] + r[1]) / 2.0) - center), -(r[1] - r[0])),
        )
        # Pad past the ~1px anti-aliased edge + ~2px JPEG ringing on each side
        pad_start = max(0, g_start - margin_px)
        pad_end = min(size, g_end + 1 + margin_px)
        print(
            f"  gutter axis={axis} center={center}: white=[{g_start}..{g_end}], "
            f"trimmed=[{pad_start}:{pad_end}]"
        )
        gutters.append((pad_start, pad_end))
    return gutters


def spans_from_gutters(total: int, gutters: list[tuple[int, int]]) -> list[tuple[int, int]]:
    spans: list[tuple[int, int]] = []
    cursor = 0
    for g_start, g_end in sorted(gutters):
        spans.append((cursor, g_start))
        cursor = g_end
    spans.append((cursor, total))
    return spans


def save_progressive_jpeg(img: Image.Image, dest: Path, quality: int, max_width: int | None = None) -> None:
    if img.mode != "RGB":
        img = img.convert("RGB")
    if max_width is not None and img.width > max_width:
        new_h = round(img.height * (max_width / img.width))
        img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    img.save(
        dest,
        format="JPEG",
        quality=quality,
        progressive=True,
        optimize=True,
        subsampling="4:2:0",
    )


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def slice_proof_moodboard() -> None:
    print("[1/5] Slicing 2x2 proof moodboard...")
    img = Image.open(MOODBOARD_2X2).convert("RGB")
    arr = np.asarray(img)
    h, w, _ = arr.shape
    h_gutters = find_white_gutters(arr, axis=0, expected_centers=[h // 2], margin_px=4)
    v_gutters = find_white_gutters(arr, axis=1, expected_centers=[w // 2], margin_px=4)
    row_spans = spans_from_gutters(h, h_gutters)
    col_spans = spans_from_gutters(w, v_gutters)

    # Equalize tile dimensions slightly so all 4 cards share identical aspect ratio
    min_h = min(b - a for a, b in row_spans)
    min_w = min(b - a for a, b in col_spans)
    row_boxes = [
        (row_spans[0][1] - min_h, row_spans[0][1]),  # top tile hugs bottom-trimmed seam? Better keep outer margin
        (row_spans[1][0], row_spans[1][0] + min_h),
    ]
    # Actually anchor outer edges to 0 and h (just shave excess from seam-side)
    row_boxes = [
        (0, min_h),
        (h - min_h, h),
    ]
    col_boxes = [
        (0, min_w),
        (w - min_w, w),
    ]

    targets = [
        ("proof_coffee_splash.jpg", 0, 0),
        ("proof_fold_tote.jpg", 0, 1),
        ("proof_machine_wash.jpg", 1, 0),
        ("proof_heel_pillow.jpg", 1, 1),
    ]
    out_dir = OUT_ROOT / "proof"
    for name, r_idx, c_idx in targets:
        y0, y1 = row_boxes[r_idx]
        x0, x1 = col_boxes[c_idx]
        crop = img.crop((x0, y0, x1, y1))
        save_progressive_jpeg(crop, out_dir / name, quality=86)
        print(f"  saved proof/{name} box=({x0},{y0},{x1},{y1}) size={crop.size}")


def slice_lookbook_4col() -> None:
    print("[2/5] Slicing 4-column lookbook...")
    img = Image.open(LOOKBOOK_4COL).convert("RGB")
    arr = np.asarray(img)
    h, w, _ = arr.shape
    v_gutters = find_white_gutters(
        arr,
        axis=1,
        expected_centers=[w // 4, w // 2, (3 * w) // 4],
        margin_px=4,
    )
    col_spans = spans_from_gutters(w, v_gutters)
    min_w = min(b - a for a, b in col_spans)

    # Anchor col 1 to left edge (0) and col 4 to right edge (w) to keep outer shoe breathing room
    col_boxes: list[tuple[int, int]] = []
    for i, (a, b) in enumerate(col_spans):
        excess = (b - a) - min_w
        if i == 0:
            x0, x1 = a, a + min_w
        elif i == len(col_spans) - 1:
            x0, x1 = b - min_w, b
        else:
            left_trim = excess // 2
            x0, x1 = a + left_trim, a + left_trim + min_w
        col_boxes.append((x0, x1))

    names = [
        "look_cherry_denim.jpg",
        "look_oat_linen.jpg",
        "look_navy_satin.jpg",
        "look_sage_travel.jpg",
    ]
    out_dir = OUT_ROOT / "lookbook"
    for name, (x0, x1) in zip(names, col_boxes):
        crop = img.crop((x0, 0, x1, h))
        save_progressive_jpeg(crop, out_dir / name, quality=86)
        print(f"  saved lookbook/{name} box=({x0},0,{x1},{h}) size={crop.size}")


def prepare_products() -> None:
    print("[3/5] Optimizing hero & product images...")
    out_dir = OUT_ROOT / "products"
    for out_name, src in HERO_SOURCES.items():
        if not src.exists():
            raise FileNotFoundError(src)
        with Image.open(src) as img:
            save_progressive_jpeg(img, out_dir / out_name, quality=85, max_width=1200)
            print(f"  saved products/{out_name} (src {img.size})")

    for stem in VARIANT_NAMES:
        src = PRODUCTS_DIR / f"{stem}.png"
        if not src.exists():
            raise FileNotFoundError(src)
        with Image.open(src) as img:
            save_progressive_jpeg(img, out_dir / f"{stem}.jpg", quality=85, max_width=960)
            print(f"  saved products/{stem}.jpg (src {img.size})")


def prepare_concepts() -> None:
    print("[4/5] Optimizing concept boards...")
    out_dir = OUT_ROOT / "concepts"
    for out_name, src_name in CONCEPT_MAP.items():
        src = CONCEPTS_DIR / src_name
        if not src.exists():
            raise FileNotFoundError(src)
        with Image.open(src) as img:
            save_progressive_jpeg(img, out_dir / out_name, quality=84, max_width=1344)
            print(f"  saved concepts/{out_name} (src {img.size})")


def copy_3d_layers() -> None:
    print("[5/5] Copying verified transparent 3D layer PNGs verbatim...")
    out_dir = OUT_ROOT / "3d"
    out_dir.mkdir(parents=True, exist_ok=True)
    for name in LAYER_3D_NAMES:
        src = LAYERS_3D_DIR / name
        dst = out_dir / name
        if not src.exists():
            raise FileNotFoundError(src)
        shutil.copy2(src, dst)
        if sha256_file(src) != sha256_file(dst):
            raise RuntimeError(f"Checksum mismatch after copy: {name}")
        with Image.open(dst) as img:
            if "A" not in img.getbands():
                raise RuntimeError(f"Expected alpha channel in {name}, got mode={img.mode}")
            alpha_min, alpha_max = img.getchannel("A").getextrema()
            print(f"  copied 3d/{name} {img.size} {img.mode} alpha=[{alpha_min},{alpha_max}]")


def write_manifest() -> dict:
    entries: list[dict] = []
    category_counts: dict[str, int] = {}
    category_bytes: dict[str, int] = {}

    for path in sorted(OUT_ROOT.rglob("*")):
        if not path.is_file() or path.name == "manifest.json":
            continue
        if path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        rel = path.relative_to(OUT_ROOT).as_posix()
        category = rel.split("/", 1)[0]
        size_bytes = path.stat().st_size
        with Image.open(path) as img:
            w, h = img.size
            fmt = img.format or path.suffix.lstrip(".").upper()
            has_alpha = "A" in img.getbands()
        entries.append(
            {
                "path": rel,
                "category": category,
                "width": w,
                "height": h,
                "bytes": size_bytes,
                "format": fmt,
                "has_alpha": has_alpha,
            }
        )
        category_counts[category] = category_counts.get(category, 0) + 1
        category_bytes[category] = category_bytes.get(category, 0) + size_bytes

    total_bytes = sum(e["bytes"] for e in entries)
    manifest = {
        "total_files": len(entries),
        "total_bytes": total_bytes,
        "categories": {
            cat: {"count": category_counts[cat], "bytes": category_bytes[cat]}
            for cat in sorted(category_counts)
        },
        "assets": entries,
    }
    manifest_path = OUT_ROOT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {manifest_path}: {len(entries)} files, {total_bytes:,} bytes ({total_bytes / (1024*1024):.2f} MB)")
    return manifest


def verify_edge_brightness() -> None:
    """Quick sanity check that no proof/lookbook crop has a stray white seam along any edge."""
    print("Verifying edge brightness of sliced proof & lookbook crops...")
    for sub in ("proof", "lookbook"):
        for path in sorted((OUT_ROOT / sub).glob("*.jpg")):
            arr = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32).mean(axis=2)
            edges = {
                "top": (float(arr[0].mean()), float(np.percentile(arr[0], 5))),
                "bottom": (float(arr[-1].mean()), float(np.percentile(arr[-1], 5))),
                "left": (float(arr[:, 0].mean()), float(np.percentile(arr[:, 0], 5))),
                "right": (float(arr[:, -1].mean()), float(np.percentile(arr[:, -1], 5))),
            }
            flagged = {k: v for k, v in edges.items() if v[0] > 235 and v[1] > 215}
            status = "WARN " + str(flagged) if flagged else "OK"
            print(f"  {sub}/{path.name}: {status} (edge means: "
                  f"T={edges['top'][0]:.0f} B={edges['bottom'][0]:.0f} "
                  f"L={edges['left'][0]:.0f} R={edges['right'][0]:.0f})")


def main() -> None:
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    slice_proof_moodboard()
    slice_lookbook_4col()
    prepare_products()
    prepare_concepts()
    copy_3d_layers()
    verify_edge_brightness()
    write_manifest()


if __name__ == "__main__":
    main()
