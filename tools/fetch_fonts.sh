#!/usr/bin/env bash
# Download the OFL source fonts (from the google/fonts repository) into fonts-src/.
# They are large (ZCOOL is about 8 MB), so they stay out of git; only the
# subset WOFF2 files in site/assets/fonts/ are committed.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p fonts-src
base=https://raw.githubusercontent.com/google/fonts/main/ofl
get() { curl -sSfL --max-time 120 -o "fonts-src/$2" "$base/$1"; echo "got $2"; }
get lilitaone/LilitaOne-Regular.ttf LilitaOne-Regular.ttf
get lilitaone/OFL.txt OFL-LilitaOne.txt
get zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf ZCOOLQingKeHuangYou-Regular.ttf
get zcoolqingkehuangyou/OFL.txt OFL-ZCOOLQingKeHuangYou.txt
