#!/usr/bin/env sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
font_dir="$root/assets/fonts"
font_commit="ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9"
mkdir -p "$font_dir/licenses"

download_font() {
  slug="$1"
  source_file="$2"
  output_file="$3"
  url="https://raw.githubusercontent.com/google/fonts/$font_commit/ofl/$slug/$source_file"
  target="$font_dir/$output_file"
  if [ ! -s "$target" ]; then
    curl --globoff -fL --retry 3 --connect-timeout 20 "$url" -o "$target.tmp"
    mv "$target.tmp" "$target"
  fi
  [ -s "$target" ] || { echo "Arabic font missing: $output_file" >&2; exit 1; }
  license="$font_dir/licenses/$slug-OFL.txt"
  if [ ! -s "$license" ]; then
    curl --globoff -fL --retry 3 --connect-timeout 20 "https://raw.githubusercontent.com/google/fonts/$font_commit/ofl/$slug/OFL.txt" -o "$license.tmp"
    mv "$license.tmp" "$license"
  fi
  [ -s "$license" ] || { echo "Font license missing: $slug" >&2; exit 1; }
}

download_font almarai "Almarai-Regular.ttf" "almarai-regular.ttf"
download_font amiri "Amiri-Regular.ttf" "amiri-regular.ttf"
download_font arefruqaa "ArefRuqaa-Regular.ttf" "aref-ruqaa-regular.ttf"
download_font cairo "Cairo[slnt,wght].ttf" "cairo-variable.ttf"
download_font changa "Changa[wght].ttf" "changa-variable.ttf"
download_font elmessiri "ElMessiri[wght].ttf" "el-messiri-variable.ttf"
download_font gulzar "Gulzar-Regular.ttf" "gulzar-regular.ttf"
download_font ibmplexsansarabic "IBMPlexSansArabic-Regular.ttf" "ibm-plex-sans-arabic-regular.ttf"
download_font lateef "Lateef-Regular.ttf" "lateef-regular.ttf"
download_font lemonada "Lemonada[wght].ttf" "lemonada-variable.ttf"
download_font mada "Mada[wght].ttf" "mada-variable.ttf"
download_font markazitext "MarkaziText[wght].ttf" "markazi-text-variable.ttf"
download_font mirza "Mirza-Regular.ttf" "mirza-regular.ttf"
download_font notokufiarabic "NotoKufiArabic[wght].ttf" "noto-kufi-arabic-variable.ttf"
download_font notonaskharabic "NotoNaskhArabic[wght].ttf" "noto-naskh-arabic-variable.ttf"
download_font notosansarabic "NotoSansArabic[wdth,wght].ttf" "noto-sans-arabic-variable.ttf"
download_font tajawal "Tajawal-Regular.ttf" "tajawal-regular.ttf"
download_font reemkufi "ReemKufi[wght].ttf" "reem-kufi-variable.ttf"
download_font readexpro "ReadexPro[HEXP,wght].ttf" "readex-pro-variable.ttf"
download_font scheherazadenew "ScheherazadeNew-Regular.ttf" "scheherazade-new-regular.ttf"

printf 'Downloaded and licensed 20 Arabic font families.\n'
