#!/bin/sh
# Makes the background-music drop-in from any audio file, using only tools
# that ship with macOS (avconvert + afconvert).
#
#   sh scripts/prep-music.sh "/path/to/track.mp3" [length] [kbps]
#
# length is minutes ("20") or minutes:seconds ("20:50"); the app plays the
# first that much of the track and loops back to the start. Default: 20
# minutes at 64 kbps AAC, about 9-10 MB. (GitHub refuses files over 100 MB, and a phone shouldn't
# download a huge file just for background music.)
#
# Writes public/assets/audio/room-music.m4a. Run it from the repo root.
set -e

SRC="$1"
LENGTH="${2:-20}"
KBPS="${3:-64}"
case "$LENGTH" in
  *:*) SECS="${LENGTH##*:}"; SECS="${SECS#0}"; SECONDS_LONG=$(( ${LENGTH%%:*} * 60 + ${SECS:-0} )) ;;
  *) SECONDS_LONG=$(( LENGTH * 60 )) ;;
esac
OUT="public/assets/audio/room-music.m4a"

if [ -z "$SRC" ] || [ ! -f "$SRC" ]; then
  echo "usage: sh scripts/prep-music.sh \"/path/to/track.mp3\" [minutes or m:ss] [kbps]" >&2
  exit 1
fi
if [ ! -d public/assets ]; then
  echo "Run this from the strawberry-electric folder (public/assets not found)." >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p public/assets/audio

echo "Keeping the first ${LENGTH} (${SECONDS_LONG} seconds)…"
avconvert --source "$SRC" --preset PresetAppleM4A --output "$TMP/trim.m4a" --duration "$SECONDS_LONG" --replace >/dev/null

echo "Compressing to ${KBPS} kbps AAC…"
afconvert -f m4af -d aac -b $((KBPS * 1000)) "$TMP/trim.m4a" "$OUT"

ls -lh "$OUT"
echo "Done. Rebuild (npm run dev / npm run build) and the sound buttons will play it."
