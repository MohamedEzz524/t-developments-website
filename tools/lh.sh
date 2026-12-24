#!/usr/bin/env bash
# Lighthouse, headful (headless WebGL hangs the home page), 3 runs per page.
# bash tools/lh.sh <baseUrl> <outDir> [pages...]   e.g. bash tools/lh.sh http://localhost:8081/t-developments-website docs/lighthouse/before
export CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"
B=$1; OUT=$2; shift 2
PAGES=${@:-index about projects montro-residence elite-west pavia media contact press-al-tameir montro-tour}
mkdir -p "$OUT"
for p in $PAGES; do
  u="$B/$p.html"; [ "$p" = index ] && u="$B/"; [ "$p" = montro-tour ] && u="$B/montro-tour/"
  for i in 1 2 3; do
    npx -y lighthouse "$u" --quiet --chrome-flags="--window-size=412,900" --max-wait-for-load=60000 --output=json --output-path="$OUT/$p-mobile-$i.json" --only-categories=performance,accessibility,best-practices,seo >/dev/null 2>&1
  done
  npx -y lighthouse "$u" --quiet --preset=desktop --chrome-flags="--window-size=1440,900" --max-wait-for-load=60000 --output=json --output-path="$OUT/$p-desktop-1.json" --only-categories=performance >/dev/null 2>&1
  echo "$p done"
done
