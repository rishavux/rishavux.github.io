#!/bin/sh
# The phone's and the upright tablet's pictures (images/hero/phone/night and …/day; land-large.webp is the tablet's), from the hero on http://localhost:5175. Run after any change to the
# hero, or to PHONE_SKY in hero-sky.js. The two sides are made at the same time.
cd "$(dirname "$0")/.." || exit 1
hero='http://localhost:5175/terrain.html?ferry.hidden=1'
one() {
  out="images/hero/phone/$1"
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" "$2" &&
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" "$2" context &&
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" 2 land &&
  SIDE=$1 node tools/render-hero-layers.mjs "$hero" "$out" 3 land &&
  rm -f "$out/_stack.png" "$out/_finished.png"
}
one night 2 & night=$!
one day 2 & day=$!
wait $night && wait $day
