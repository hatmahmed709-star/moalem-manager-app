#!/usr/bin/env sh
set -eu
project_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
asset_dir="$project_dir/android/app/src/main/assets"
mkdir -p "$asset_dir/assets"
cp "$project_dir/index.html" "$asset_dir/index.html"
cp "$project_dir/styles.css" "$asset_dir/styles.css"
cp "$project_dir/app.js" "$asset_dir/app.js"
cp "$project_dir/manifest.webmanifest" "$asset_dir/manifest.webmanifest"
cp "$project_dir/sw.js" "$asset_dir/sw.js"
cp "$project_dir/assets/icon.svg" "$asset_dir/assets/icon.svg"
cp "$project_dir/assets/name-bg.jpg" "$asset_dir/assets/name-bg.jpg"
printf '%s\n' "تم تحديث ملفات Android المحلية."
