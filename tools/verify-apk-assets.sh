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
  assets/assets/fonts/almarai-regular.ttf \
  assets/assets/fonts/amiri-regular.ttf \
  assets/assets/fonts/aref-ruqaa-regular.ttf \
  assets/assets/fonts/cairo-variable.ttf \
  assets/assets/fonts/changa-variable.ttf \
  assets/assets/fonts/el-messiri-variable.ttf \
  assets/assets/fonts/gulzar-regular.ttf \
  assets/assets/fonts/ibm-plex-sans-arabic-regular.ttf \
  assets/assets/fonts/lateef-regular.ttf \
  assets/assets/fonts/lemonada-variable.ttf \
  assets/assets/fonts/mada-variable.ttf \
  assets/assets/fonts/markazi-text-variable.ttf \
  assets/assets/fonts/mirza-regular.ttf \
  assets/assets/fonts/noto-kufi-arabic-variable.ttf \
  assets/assets/fonts/noto-naskh-arabic-variable.ttf \
  assets/assets/fonts/noto-sans-arabic-variable.ttf \
  assets/assets/fonts/tajawal-regular.ttf \
  assets/assets/fonts/reem-kufi-variable.ttf \
  assets/assets/fonts/readex-pro-variable.ttf \
  assets/assets/fonts/scheherazade-new-regular.ttf \
  assets/assets/fonts/licenses/almarai-OFL.txt \
  assets/assets/fonts/licenses/amiri-OFL.txt \
  assets/assets/fonts/licenses/arefruqaa-OFL.txt \
  assets/assets/fonts/licenses/cairo-OFL.txt \
  assets/assets/fonts/licenses/changa-OFL.txt \
  assets/assets/fonts/licenses/elmessiri-OFL.txt \
  assets/assets/fonts/licenses/gulzar-OFL.txt \
  assets/assets/fonts/licenses/ibmplexsansarabic-OFL.txt \
  assets/assets/fonts/licenses/lateef-OFL.txt \
  assets/assets/fonts/licenses/lemonada-OFL.txt \
  assets/assets/fonts/licenses/mada-OFL.txt \
  assets/assets/fonts/licenses/markazitext-OFL.txt \
  assets/assets/fonts/licenses/mirza-OFL.txt \
  assets/assets/fonts/licenses/notokufiarabic-OFL.txt \
  assets/assets/fonts/licenses/notonaskharabic-OFL.txt \
  assets/assets/fonts/licenses/notosansarabic-OFL.txt \
  assets/assets/fonts/licenses/tajawal-OFL.txt \
  assets/assets/fonts/licenses/reemkufi-OFL.txt \
  assets/assets/fonts/licenses/readexpro-OFL.txt \
  assets/assets/fonts/licenses/scheherazadenew-OFL.txt \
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
