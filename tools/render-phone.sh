#!/bin/sh
# The phone's and the upright tablet's pictures (images/hero/phone/night and …/day; land-large.webp is the tablet's), from the hero on http://localhost:5175. Run after any change to the
# hero, or to PHONE_SKY in hero-sky.js. The two sides are made at the same time.
cd "$(dirname "$0")/.." || exit 1
hero='http://localhost:5175/terrain.html?ferry.hidden=1'
# how far under y 540 these go, in the hero's units (the wide ones: 12). The same as DEEP in hero-sky.js, and a multiple of 4
export FOOT=40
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
wait $night && wait $day &&
node tools/render-hero-layers.mjs 'http://localhost:5175/terrain.html' images/hero 1 ambient   # (the road for the phones' cars)
