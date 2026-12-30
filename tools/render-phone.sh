#!/bin/sh
# The phone's pictures (images/hero/phone/night and …/day), from the hero on http://localhost:5175. Run after any change to the
# hero, or to PHONE_SKY in hero-sky.js. The two sides are made at the same time.
cd "$(dirname "$0")/.." || exit 1
hero='http://localhost:5175/terrain.html?ferry.hidden=1'
one() {
  out="images/hero/phone/$1"
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" "$2" &&
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" "$2" context &&
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" 2 land &&
  rm -f "$out/_stack.png" "$out/_finished.png"
}
one night 2 & night=$!
one day 2 & day=$!
wait $night && wait $day || exit 1
# and what the page draws and moves itself there (the pyre, the cars, the ferry): on phones things stand where they did before the wide layout of 2026-12-29
layout=$(node -e "import('./tools/phone-side.mjs').then((m) => console.log(m.PHONE_QUERY))")
node tools/render-hero-layers.mjs "http://localhost:5175/terrain.html?$layout" images/hero/phone 1 ambient
