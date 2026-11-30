#!/usr/bin/env bash
# Build the app and pack it into the UFS2 image the console mounts as
# /user/download/CUSA00960/download0.dat, plus the release archive
# vaf-install.zip the installer payload reads.
#
#   ./tools/build.sh                # dist/, build/download0.dat, build/vaf-install.zip
#   ./tools/build.sh --skip-image   # dist/ only, for a quick babel round trip
#   ./tools/build.sh --with-save    # ... plus localstorage.aes for the save patch
#
# Everything stays inside the repo: UFS2Tool in .tools/ufs2tool, the image and
# the archive in build/. .tools and build are gitignored.
#
# Needs npm, python3, and curl plus unzip to fetch UFS2Tool the first time;
# --with-save also needs python3 cryptography.

set -euo pipefail

cd "$(dirname "$0")/.."

# 256 MB is a requirement, not a preference. A smaller image does boot the custom
# part, but the firmware grows download0 back to 256 MB on the next boot and Vue
# then never starts. makefs always gets this size.
IMAGE_SIZE="256m"

IMAGE="build/download0.dat"
DIST="dist/download0"
UFS2TOOL_VERSION="${UFS2TOOL_VERSION:-v4.1}"
TOOLS_DIR=".tools/ufs2tool"
UFS2TOOL="$TOOLS_DIR/UFS2Tool"

SKIP_IMAGE=0
WITH_SAVE=0
for arg in "$@"; do
  case "$arg" in
    --skip-image) SKIP_IMAGE=1 ;;
    --with-save) WITH_SAVE=1 ;;
    -h|--help)
      echo "usage: $0 [--skip-image] [--with-save]"
      echo "  writes dist/ (the mounted tree) and build/download0.dat"
      echo "  --with-save also builds localstorage.aes into the archive"
      exit 0
      ;;
    *)
      echo "error: unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

die () { echo "error: $*" >&2; exit 1; }

# ---- 0. the source tree must be complete before we build anything ---------
for f in dummy_psn.json.aes serve.js.aes; do
  [ -f "src/download0/$f" ] || die "missing src/download0/$f"
done
for f in src/icon/icon0.png src/icon/pic1.png; do
  [ -f "$f" ] || die "missing $f"
done

command -v npm >/dev/null || die "npm is required"
command -v python3 >/dev/null || die "python3 is required"

if [ "$WITH_SAVE" = 1 ]; then
  [ -f src/savedata/localstorage ] || die "missing src/savedata/localstorage"
  python3 -c 'import cryptography' 2>/dev/null ||
    die "python3 cryptography is missing: apt install python3-cryptography, or pip install -r requirements.txt"
fi

# ---- 1. compile (babel only overwrites, so a stale dist has to go) --------
[ -d node_modules ] || npm install
rm -rf "$DIST"
# The save step is gone, so drop a localstorage.aes an older build left behind.
rm -rf dist/savedata
npm run build

# ---- 2. stage exactly what goes into the image ---------------------------
# The compiled tree plus the boot script, which babel does not touch.
cp src/download0/*.aes "$DIST"/
# location.js is plain JS, so babel does not copy it into dist.
cp src/download0/location.js "$DIST"/

# The runtime has no readdir, so the app reads the folder list from
# themes/index.json. That list is not in src: the staging step below writes it
# from the folders that are there, so a new theme is a new folder. Each folder's
# art, theme.json and media go next to its compiled layout files; only .ts is
# left behind, because that is the source.
mkdir -p "$DIST/themes"

shopt -s nullglob
for theme_dir in src/download0/themes/*/; do
  theme="$(basename "$theme_dir")"
  mkdir -p "$DIST/themes/$theme"
  for file in "$theme_dir"*; do
    case "$file" in *.ts) continue ;; esac
    cp "$file" "$DIST/themes/$theme/"
  done
done
shopt -u nullglob

# Empty folders the app writes into; the image needs them to exist already.
mkdir -p "$DIST/mgl" "$DIST/video_cache" "$DIST/xhr_cache"

# The folder list, default first, and a folder this build did not compile would
# boot into a fallback; say so here instead of on the console.
python3 - "$DIST" <<'PY'
import json, os, sys
stage = sys.argv[1]
themes_dir = os.path.join(stage, 'themes')
names = sorted(d for d in os.listdir(themes_dir)
               if os.path.isdir(os.path.join(themes_dir, d)))
if 'default' in names:
    names.remove('default')
    names.insert(0, 'default')
if not names:
    sys.exit('error: src/download0/themes has no theme folder')
with open(os.path.join(themes_dir, 'index.json'), 'w') as f:
    json.dump(names, f)
for name in names:
    for screen in ('main.js', 'config_ui.js', 'payloads_ui.js'):
        path = os.path.join(themes_dir, name, screen)
        if not os.path.isfile(path):
            sys.exit('error: theme %r has no %s' % (name, screen))
print('==> themes: ' + ', '.join(names))
PY

# The image ships the list of its own files; the app reads the manifest here.
(cd "$DIST" && find . -type f | sed 's|^\./||' | sort > manifest.txt)
chmod -R 777 "$DIST"

for f in serve.js.aes dummy_psn.json.aes manifest.txt; do
  [ -f "$DIST/$f" ] || die "$DIST/$f is missing after staging"
done

# ---- 2b. encrypt the savedata blob (--with-save only) --------------------
# localstorage.aes is what makes the app accept the fake payload/PSN auth and
# read the manifest from download0. Only the save-patching install needs it:
# location.js boots the app without any save, so the main build skips this.
SAVEDATA=""
if [ "$WITH_SAVE" = 1 ]; then
  mkdir -p .tools/savedata dist/savedata
  cp src/savedata/localstorage .tools/savedata/localstorage
  python3 src/tools/encrypt_aes_files.py .tools/savedata/localstorage >/dev/null
  cp .tools/savedata/localstorage.aes dist/savedata/localstorage.aes
  SAVEDATA="dist/savedata/localstorage.aes"
fi

if [ "$SKIP_IMAGE" = 1 ]; then
  echo "==> $DIST ($(du -sh "$DIST" | cut -f1)), image skipped"
  if [ -n "$SAVEDATA" ]; then
    echo "==> $SAVEDATA ($(ls -lh "$SAVEDATA" | awk '{print $5}'))"
  fi
  exit 0
fi

# ---- 3. fetch UFS2Tool once, into the repo --------------------------------
if [ -x "$UFS2TOOL" ]; then
  echo "==> using $UFS2TOOL"
else
  [ "$(uname -s)" = Linux ] || die "no UFS2Tool build for $(uname -s)"
  case "$(uname -m)" in
    x86_64|amd64) ufs2_zip="linux-x64-selfcontained.zip" ;;
    aarch64|arm64) ufs2_zip="linux-arm64-selfcontained.zip" ;;
    *) die "unsupported architecture: $(uname -m)" ;;
  esac
  command -v curl >/dev/null || die "curl is required"
  command -v unzip >/dev/null || die "unzip is required"

  echo "==> downloading UFS2Tool ${UFS2TOOL_VERSION} (${ufs2_zip})"
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT

  curl -fsSL -o "$tmp/ufs2tool.zip" \
    "https://github.com/SvenGDK/UFS2Tool/releases/download/${UFS2TOOL_VERSION}/${ufs2_zip}"
  unzip -q "$tmp/ufs2tool.zip" -d "$tmp/unpacked"
  rm -rf "$TOOLS_DIR"
  mkdir -p "$TOOLS_DIR"
  cp -a "$tmp/unpacked"/*/. "$TOOLS_DIR"/
  chmod +x "$UFS2TOOL" # the zip does not carry the exec bit
fi

# ---- 4. pack the image ----------------------------------------------------
# The equivalent of truncate 256M + newfs -O 2 -b 32768 -f 4096 + cp -R, without
# root and without FreeBSD.
mkdir -p "${IMAGE%/*}"
rm -f "$IMAGE"
"$UFS2TOOL" makefs -t ffs \
  -o version=2,bsize=32768,fsize=4096 \
  -s "$IMAGE_SIZE" "$IMAGE" "$DIST"

# ---- 5. pack vaf-install.zip ----------------------------------------------
# The release archive vaf-install reads: the image inside its own zip (the
# image step streams that entry out), plus the icon and the optional
# pre-rendered splash. The save is only in it with --with-save; a --with-save
# build of vaf-install installs it.
VAF_ZIP="build/vaf-install.zip"
PIC1_DDS=""
if [ -f src/icon/pic1.dds ]; then
  PIC1_DDS="src/icon/pic1.dds"
fi
python3 - "$IMAGE" "$VAF_ZIP" "$PIC1_DDS" "$SAVEDATA" <<'PY'
import os, sys, zipfile
image, out, dds, savedata = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
nested = os.path.join('.tools', 'vaf-install', 'download0.dat.zip')
os.makedirs(os.path.dirname(nested), exist_ok=True)
os.makedirs(os.path.dirname(out), exist_ok=True)

with zipfile.ZipFile(nested, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(image, 'download0.dat')

with zipfile.ZipFile(out, 'w') as z:
    z.write(nested, 'download0.dat.zip', compress_type=zipfile.ZIP_STORED)
    if savedata:
        z.write(savedata, 'localstorage.aes', compress_type=zipfile.ZIP_DEFLATED)
    z.write('src/icon/icon0.png', 'icon0.png', compress_type=zipfile.ZIP_DEFLATED)
    z.write('src/icon/pic1.png', 'pic1.png', compress_type=zipfile.ZIP_DEFLATED)
    if dds:
        z.write(dds, 'pic1.dds', compress_type=zipfile.ZIP_DEFLATED)

size = os.path.getsize(out)
if size >= 192 * 1024 * 1024:
    sys.exit('error: %s is %d bytes; vaf-install reads at most 192 MiB'
             % (out, size))
print('==> %s (%d bytes, save: %s, pic1.dds: %s)'
      % (out, size, savedata or 'not packaged', dds or 'not packaged'))
PY

# ---- 6. sanity check ------------------------------------------------------
"$UFS2TOOL" fsck_ufs -n "$IMAGE" | tail -1
if command -v file >/dev/null; then file "$IMAGE"; fi
echo "==> $IMAGE ($IMAGE_SIZE, $(ls -lh "$IMAGE" | awk '{print $5}'), $(du -sh "$DIST" | cut -f1) of files)"
if [ -n "$SAVEDATA" ]; then
  echo "==> $SAVEDATA ($(ls -lh "$SAVEDATA" | awk '{print $5}'))"
fi
echo "==> $VAF_ZIP ($(ls -lh "$VAF_ZIP" | awk '{print $5}'))"
