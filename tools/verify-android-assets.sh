#!/usr/bin/env sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
assets="$root/android/app/src/main/assets"
required="
index.html
app.js
cloud-auth-sync.js
curriculum-letter-lessons.js
curriculum/arabic-grade-1-letter-lessons.json
vendor/supabase.js
vendor/pdf.mjs
vendor/pdf.worker.mjs
vendor/tesseract.min.js
vendor/tesseract/worker.min.js
vendor/tesseract-core/tesseract-core.wasm.js
vendor/tesseract-core/tesseract-core-simd.wasm.js
vendor/tesseract-core/tesseract-core-lstm.wasm.js
vendor/tesseract-core/tesseract-core-simd-lstm.wasm.js
vendor/tessdata/ara.traineddata.gz
"
for relative in $required; do
  if [ ! -s "$assets/$relative" ]; then
    printf 'Missing or empty Android asset: %s\n' "$relative" >&2
    exit 1
  fi
done
grep -Fq '<script src="vendor/supabase.js" defer></script>' "$assets/index.html" || { echo "Android index.html does not load vendor/supabase.js" >&2; exit 1; }
grep -Fq '<script src="cloud-auth-sync.js" defer></script>' "$assets/index.html" || { echo "Android index.html does not load cloud-auth-sync.js" >&2; exit 1; }
grep -Fq '<script src="app.js" defer></script>' "$assets/index.html" || { echo "Android index.html does not load app.js" >&2; exit 1; }

# Verify all 20 locally bundled Arabic fonts and their license files.
[ -s "$assets/assets/fonts/almarai-regular.ttf" ] || { echo "Missing Arabic font: almarai-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/amiri-regular.ttf" ] || { echo "Missing Arabic font: amiri-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/aref-ruqaa-regular.ttf" ] || { echo "Missing Arabic font: aref-ruqaa-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/cairo-variable.ttf" ] || { echo "Missing Arabic font: cairo-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/changa-variable.ttf" ] || { echo "Missing Arabic font: changa-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/el-messiri-variable.ttf" ] || { echo "Missing Arabic font: el-messiri-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/gulzar-regular.ttf" ] || { echo "Missing Arabic font: gulzar-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/ibm-plex-sans-arabic-regular.ttf" ] || { echo "Missing Arabic font: ibm-plex-sans-arabic-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/lateef-regular.ttf" ] || { echo "Missing Arabic font: lateef-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/lemonada-variable.ttf" ] || { echo "Missing Arabic font: lemonada-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/mada-variable.ttf" ] || { echo "Missing Arabic font: mada-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/markazi-text-variable.ttf" ] || { echo "Missing Arabic font: markazi-text-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/mirza-regular.ttf" ] || { echo "Missing Arabic font: mirza-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/noto-kufi-arabic-variable.ttf" ] || { echo "Missing Arabic font: noto-kufi-arabic-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/noto-naskh-arabic-variable.ttf" ] || { echo "Missing Arabic font: noto-naskh-arabic-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/noto-sans-arabic-variable.ttf" ] || { echo "Missing Arabic font: noto-sans-arabic-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/tajawal-regular.ttf" ] || { echo "Missing Arabic font: tajawal-regular.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/reem-kufi-variable.ttf" ] || { echo "Missing Arabic font: reem-kufi-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/readex-pro-variable.ttf" ] || { echo "Missing Arabic font: readex-pro-variable.ttf" >&2; exit 1; }
[ -s "$assets/assets/fonts/scheherazade-new-regular.ttf" ] || { echo "Missing Arabic font: scheherazade-new-regular.ttf" >&2; exit 1; }
[ "$(find "$assets/assets/fonts/licenses" -maxdepth 1 -type f -name "*-OFL.txt" | wc -l | tr -d " ")" -eq 20 ] || { echo "Expected 20 font license files" >&2; exit 1; }

printf 'Android asset verification passed. OCR Arabic model: '
du -h "$assets/vendor/tessdata/ara.traineddata.gz" | cut -f1
