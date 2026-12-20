#!/usr/bin/env sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
apk="${1:-$root/android/app/build/outputs/apk/debug/app-debug.apk}"
[ -s "$apk" ] || { echo "APK missing or empty: $apk" >&2; exit 1; }
listing=$(unzip -Z1 "$apk")
for required in \
  assets/index.html \
  assets/app.js \
  assets/cloud-auth-sync.js \
  assets/vendor/supabase.js \
  assets/curriculum-letter-lessons.js \
  assets/curriculum/arabic-grade-1-letter-lessons.json \
  assets/vendor/tesseract.min.js \
  assets/vendor/tesseract/worker.min.js \
  assets/vendor/tesseract-core/tesseract-core.wasm.js \
  assets/vendor/tessdata/ara.traineddata; do
  printf '%s\n' "$listing" | grep -Fxq "$required" || { echo "APK asset missing: $required" >&2; exit 1; }
done
printf 'APK asset verification passed.\nSHA-256: '
sha256sum "$apk" | awk '{print $1}'
printf 'APK size: '
du -h "$apk" | cut -f1
