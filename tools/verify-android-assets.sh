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
printf 'Android asset verification passed. OCR Arabic model: '
du -h "$assets/vendor/tessdata/ara.traineddata.gz" | cut -f1
