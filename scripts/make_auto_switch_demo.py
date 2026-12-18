"""Assemble the auto-switch demo GIF/WebP/storyboard from capture_auto_switch_demo.mjs frames."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FRAMES_DIR = ROOT / "build" / "anim_frames" / "auto_switch"
OUT = ROOT / "build" / "previews"
OUT.mkdir(parents=True, exist_ok=True)


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def webp_animation_info(path: Path) -> dict[str, int]:
    """Read ANMF frame durations directly; Pillow does not expose them in info."""
    data = path.read_bytes()
    pos = 12
    frames = 0
    total_ms = 0
    while pos + 8 <= len(data):
        fourcc = data[pos:pos + 4]
        size = int.from_bytes(data[pos + 4:pos + 8], "little")
        payload = data[pos + 8:pos + 8 + size]
        if fourcc == b"ANMF" and len(payload) >= 16:
            frames += 1
            total_ms += int.from_bytes(payload[12:15], "little")
        pos += 8 + size + (size & 1)
    return {"anmfFrames": frames, "anmfDurationMs": total_ms}


def main() -> None:
    manifest = json.loads((FRAMES_DIR / "manifest.json").read_text(encoding="utf-8"))
    files = sorted(FRAMES_DIR.glob("frame_*.png"))
    if len(files) != manifest["totalFrames"]:
        raise SystemExit(f"frame count mismatch: files={len(files)} manifest={manifest['totalFrames']}")

    images = [Image.open(path).convert("RGB") for path in files]
    # Coalesce consecutive identical frames into a single frame with summed
    # duration so static phases (sleeping/off) keep their full hold time.
    run_images: list[tuple[Image.Image, str]] = []
    run_durations: list[int] = []
    for frame, image in zip(manifest["frames"], images):
        if run_images and frame["sha256"] == run_images[-1][1]:
            run_durations[-1] += 100
        else:
            run_images.append((image, frame["sha256"]))
            run_durations.append(100)
    unique_images = [item[0] for item in run_images]
    report: dict[str, object] = {
        "totalFrames": len(images),
        "encodedRuns": len(unique_images),
        "durationMs": sum(run_durations),
        "timing": manifest.get("timing"),
        "phases": manifest.get("phases"),
    }

    picks = [images[i] for i in (8, 26, 55, 72, 88, 110)]
    w, h = picks[0].size
    montage = Image.new("RGB", (w, h * len(picks)))
    for i, im in enumerate(picks):
        montage.paste(im, (0, i * h))
    palette = montage.quantize(colors=96, method=Image.Quantize.MEDIANCUT)
    paletted = [im.quantize(palette=palette, dither=Image.Dither.FLOYDSTEINBERG) for im in unique_images]
    gif = OUT / "auto_switch_demo.gif"
    paletted[0].save(
        gif, save_all=True, append_images=paletted[1:], duration=run_durations, loop=0,
        optimize=True, disposal=1,
    )
    report["gif"] = {"file": gif.name, "bytes": gif.stat().st_size, "sha256": digest(gif)}

    webp = OUT / "auto_switch_demo.webp"
    unique_images[0].save(
        webp, save_all=True, append_images=unique_images[1:], duration=run_durations, loop=0,
        quality=78, method=4, minimize_size=True,
    )
    report["webp"] = {"file": webp.name, "bytes": webp.stat().st_size, "sha256": digest(webp)}

    panels = [images[i] for i in (8, 26, 88, 110)]
    gap = 14
    board = Image.new("RGB", (w * 2 + gap, h * 2 + gap), "#f2f4f7")
    for i, im in enumerate(panels):
        x = (i % 2) * (w + gap)
        y = (i // 2) * (h + gap)
        board.paste(im, (x, y))
    story = OUT / "auto_switch_storyboard.png"
    board.save(story, optimize=True)
    report["storyboard"] = {"file": story.name, "bytes": story.stat().st_size, "sha256": digest(story)}

    for key, path in (("gif", gif), ("webp", webp)):
        with Image.open(path) as im:
            report[key]["decodedFrames"] = getattr(im, "n_frames", 1)
            report[key]["loop"] = im.info.get("loop")
            if key == "gif":
                report[key]["totalDurationMs"] = sum(
                    (im.seek(i) or im.info.get("duration", 100)) for i in range(getattr(im, "n_frames", 1))
                )
            else:
                report[key].update(webp_animation_info(path))

    (FRAMES_DIR / "outputs.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()