from pathlib import Path
import hashlib
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
PKG = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
OUT_DIR = ROOT / "dist"
OUT_DIR.mkdir(exist_ok=True)
out = OUT_DIR / f"{PKG['name']}-{PKG['version']}.zip"

# Package only the runtime/installable plugin surface. Source, tests, vendor
# sources and docs stay in the Git repository and need not be installed.
INCLUDE = [
    "index.js",
    "client.js",
    "cordis.patch.yml",
    "icon.png",
    "README.md",
    "LICENSE-dsh-composer-weather.txt",
]

files: list[Path] = [ROOT / name for name in INCLUDE]
for directory in ("assets", "locale"):
    files.extend(p for p in sorted((ROOT / directory).rglob("*")) if p.is_file())

with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for path in files:
        arc = (Path(PKG["name"]) / path.relative_to(ROOT)).as_posix()
        zf.write(path, arc)

print(f"zip={out}")
print(f"zip_size={out.stat().st_size}")
print("zip_sha256=" + hashlib.sha256(out.read_bytes()).hexdigest())
with zipfile.ZipFile(out) as zf:
    bad = zf.testzip()
    print(f"testzip={bad}")
    for info in zf.infolist():
        print(f"{info.file_size:>8} {info.filename}")