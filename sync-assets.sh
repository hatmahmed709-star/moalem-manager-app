#!/usr/bin/env sh
set -eu
project_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
asset_dir="$project_dir/android/app/src/main/assets"
mkdir -p "$asset_dir/assets" "$asset_dir/vendor" "$asset_dir/curriculum"
sh "$project_dir/tools/download-arabic-fonts.sh"
if [ ! -f "$project_dir/node_modules/@supabase/supabase-js/dist/umd/supabase.js" ] || [ ! -f "$project_dir/node_modules/tesseract.js/dist/tesseract.min.js" ]; then
  npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund @supabase/supabase-js@2.120.0 tesseract.js@5.1.1
fi
cp "$project_dir/index.html" "$asset_dir/index.html"
cp "$project_dir/styles.css" "$asset_dir/styles.css"
cp "$project_dir/app.js" "$asset_dir/app.js"
cp "$project_dir/curriculum-letter-lessons.js" "$asset_dir/curriculum-letter-lessons.js"
cp "$project_dir/curriculum/arabic-grade-1-letter-lessons.json" "$asset_dir/curriculum/arabic-grade-1-letter-lessons.json"
cp "$project_dir/subject-management.js" "$asset_dir/subject-management.js"
cp "$project_dir/cloud-auth-sync.js" "$asset_dir/cloud-auth-sync.js"
cp "$project_dir/report-export.js" "$asset_dir/report-export.js"
cp "$project_dir/report-formats.js" "$asset_dir/report-formats.js"
cp "$project_dir/node_modules/@supabase/supabase-js/dist/umd/supabase.js" "$asset_dir/vendor/supabase.js"
cp "$project_dir/node_modules/@supabase/supabase-js/LICENSE" "$asset_dir/vendor/SUPABASE-LICENSE.txt"
mkdir -p "$asset_dir/vendor/tesseract" "$asset_dir/vendor/tesseract-core" "$asset_dir/vendor/tessdata"
cp "$project_dir/node_modules/tesseract.js/dist/tesseract.min.js" "$asset_dir/vendor/tesseract.min.js"
for license in "$project_dir/node_modules/tesseract.js/LICENSE" "$project_dir/node_modules/tesseract.js-core/LICENSE"; do
  if [ -f "$license" ]; then cp "$license" "$asset_dir/vendor/$(basename "$(dirname "$license")")-LICENSE.txt"; fi
done
cp "$project_dir/node_modules/tesseract.js/dist/worker.min.js" "$asset_dir/vendor/tesseract/worker.min.js"
cp "$project_dir"/node_modules/tesseract.js-core/tesseract-core*.wasm* "$asset_dir/vendor/tesseract-core/"
if [ ! -s "$asset_dir/vendor/tessdata/ara.traineddata.gz" ]; then
  curl -fL --retry 3 "https://tessdata.projectnaptha.com/4.0.0/ara.traineddata.gz" -o "$asset_dir/vendor/tessdata/ara.traineddata.gz"
fi
cp "$project_dir/smart-tools.js" "$asset_dir/smart-tools.js"
cp "$project_dir/assessment-print-studio.js" "$asset_dir/assessment-print-studio.js"
cp "$project_dir/numerals.js" "$asset_dir/numerals.js"
cp "$project_dir/manifest.webmanifest" "$asset_dir/manifest.webmanifest"
cp "$project_dir/sw.js" "$asset_dir/sw.js"
cp "$project_dir/assets/icon.svg" "$asset_dir/assets/icon.svg"
cp "$project_dir/assets/name-bg.jpg" "$asset_dir/assets/name-bg.jpg"
rm -rf "$asset_dir/assets/fonts"
cp -R "$project_dir/assets/fonts" "$asset_dir/assets/fonts"
cp "$project_dir/node_modules/pdfjs-dist/build/pdf.mjs" "$asset_dir/vendor/pdf.mjs"
cp "$project_dir/node_modules/pdfjs-dist/build/pdf.worker.mjs" "$asset_dir/vendor/pdf.worker.mjs"
rm -rf "$asset_dir/vendor/cmaps" "$asset_dir/vendor/standard_fonts" "$asset_dir/vendor/wasm"
cp -R "$project_dir/node_modules/pdfjs-dist/cmaps" "$asset_dir/vendor/cmaps"
cp -R "$project_dir/node_modules/pdfjs-dist/standard_fonts" "$asset_dir/vendor/standard_fonts"
cp -R "$project_dir/node_modules/pdfjs-dist/wasm" "$asset_dir/vendor/wasm"
printf '%s\n' "تم تحديث ملفات Android المحلية."
