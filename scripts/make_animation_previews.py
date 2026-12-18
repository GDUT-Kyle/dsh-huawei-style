"""Assemble GIF/WebP previews from frames captured by capture_animation_frames.mjs."""
from __future__ import annotations

import glob
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FRAMES = ROOT / "build" / "anim_frames"
OUT = ROOT / "build" / "previews"
OUT.mkdir(parents=True, exist_ok=True)


def frame_paths(subdir: str) -> list[Path]:
    files = sorted(Path(p) for p in glob.glob(str(FRAMES / subdir / "frame_*.png")))
    if not files:
        raise SystemExit(f"no frames in {subdir}; run node scripts/capture_animation_frames.mjs first")
    return files


def save_gif(files: list[Path], target: Path, colors: int = 128) -> None:
    images = [Image.open(p).convert("RGB") for p in files]
    picks = [images[0], images[len(images) // 4], images[len(images) // 2], images[(3 * len(images)) // 4], images[-1]]
    w, h = picks[0].size
    montage = Image.new("RGB", (w, h * len(picks)))
    for i, im in enumerate(picks):
        montage.paste(im, (0, i * h))
    palette = montage.quantize(colors=colors, method=Image.Quantize.MEDIANCUT)
    paletted = [im.quantize(palette=palette, dither=Image.Dither.FLOYDSTEINBERG) for im in images]
    paletted[0].save(target, save_all=True, append_images=paletted[1:], duration=100, loop=0, optimize=True, disposal=2)


def save_webp(files: list[Path], target: Path, quality: int = 78) -> None:
    images = [Image.open(p).convert("RGB") for p in files]
    images[0].save(
        target,
        save_all=True,
        append_images=images[1:],
        duration=100,
        loop=0,
        quality=quality,
        method=4,
        minimize_size=True,
    )


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    jobs = [
        ("mascot_sheet", "mascot_states", True, True),
        ("warwolf_light", "warwolf_cycle_light", True, True),
        ("warwolf_dark", "warwolf_cycle_dark", True, True),
    ]
    report = {}
    for subdir, stem, want_gif, want_webp in jobs:
        files = frame_paths(subdir)
        entry = {"frames": len(files), "duration_ms": len(files) * 100}
        if want_gif:
            gif = OUT / f"{stem}.gif"
            save_gif(files, gif)
            entry["gif"] = {"file": gif.name, "bytes": gif.stat().st_size, "sha256": digest(gif)}
        if want_webp:
            webp = OUT / f"{stem}.webp"
            save_webp(files, webp)
            entry["webp"] = {"file": webp.name, "bytes": webp.stat().st_size, "sha256": digest(webp)}
        if want_gif:
            with Image.open(OUT / f"{stem}.gif") as im:
                entry["gif"]["decoded_frames"] = getattr(im, "n_frames", 1)
                entry["gif"]["loop"] = im.info.get("loop")
        if want_webp:
            with Image.open(OUT / f"{stem}.webp") as im:
                entry["webp"]["decoded_frames"] = getattr(im, "n_frames", 1)
                entry["webp"]["loop"] = im.info.get("loop")
        report[stem] = entry
    (FRAMES / "outputs.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()