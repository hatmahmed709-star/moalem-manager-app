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
apk_index=$(unzip -p "$apk" assets/index.html)
printf '%s' "$apk_index" | grep -Fq '<script src="vendor/supabase.js" defer></script>' || { echo "APK index.html does not load vendor/supabase.js" >&2; exit 1; }
printf '%s' "$apk_index" | grep -Fq '<script src="cloud-auth-sync.js" defer></script>' || { echo "APK index.html does not load cloud-auth-sync.js" >&2; exit 1; }
printf '%s' "$apk_index" | grep -Fq '<script src="app.js" defer></script>' || { echo "APK index.html does not load app.js" >&2; exit 1; }
printf 'APK asset verification passed.\nSHA-256: '
sha256sum "$apk" | awk '{print $1}'
printf 'APK size: '
du -h "$apk" | cut -f1
