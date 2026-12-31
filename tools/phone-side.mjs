// The hero dressed for a phone, where only one side shows at a time: all night ('night') or all day ('day'), under one even light, with none
// of the dawn that joins the two on a wide screen (Rishav, 2026-12-22). Nothing in ../migration-hero changes: its files are
// altered on their way to the browser that renders the pictures (render-hero-layers.mjs, phone-peek.mjs).
//   night: the moon's light right across, no first sun on the eastern peaks, lamps at Pashupatinath, the range and the hills running on past the screen's edge
//   day: midday right across, the mountains, the fog and the city's south end whole from the left edge
// The sky is the page's own (PHONE_SKY in hero-sky.js), read from there so the two always match.
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../hero-sky.js', import.meta.url), 'utf8');
const SKY = JSON.parse(page.match(/const PHONE_SKY = (\{[\s\S]*?\});/)[1]);

const settings = {
  night: `
    if (g.midhills) Object.assign(g.midhills, { fadeFrom: 499, fadeTo: 500 });
    if (g.sides) g.sides.haze.hidden = 1;
    if (g.lights) Object.assign(g.lights, { fadeFrom: 600, fadeTo: 700 });
    // Pashupatinath at the right, which the dawn lights on a wide screen, lit by its own lamps instead (Rishav, 2026-12-22): [x, y, rx, ry, colour, 1: on the ground, the landmark they go with] (lights.js)
    if (g.lights) {
      g.lights.rows.push(
        { on: 'pashupatinath', from: 429.2, to: 429.2, y: 476.4, n: 1, size: 1.6 }, { on: 'pashupatinath', from: 457.6, to: 457.6, y: 476.4, n: 1, size: 1.6 },   // a lamp on each post at the foot of the stairs
        { on: 'pashupatinath', from: 393, to: 427, y: 406.6, n: 5, size: 0.62 });                                                            // and a few along the golden temple's step
      g.lights.pools.push(
        [424, 388, 74, 40, '#d08040', 0, 'pashupatinath'], [424, 347, 52, 24, '#a8642c', 0, 'pashupatinath'],   // the golden temple's walls and the undersides of its two roofs
        [443.4, 430, 32, 32, '#c07434', 0, 'pashupatinath'], [443.4, 458, 26, 44, '#c07434', 0, 'pashupatinath'],   // the gate, its lamp's light falling down the stairs
        [443.4, 478, 62, 34, '#d08040', 0, 'pashupatinath']);                                 // the foot of the stairs, the wall either side and the steps before it
    }
    if (g.pashushapes?.light) g.pashushapes.light.dawn = 0;
    if (g.lighting) {
      const L = g.lighting;
      L.ambient = [[0, '#262b47'], [540, '#2b304e'], [880, '#2b304e']];
      L.moon.radius = 900; L.moon.near = '#4d5a90'; L.moon.mid = '#333b6c';
      L.peaks.stops = [[0, '#454f80'], [880, '#525d90']];
      L.snow.radius = 900; Object.assign(L.whites, { from: 900, to: 1000 });
      L.dim = [[0, '#d3d4db'], [880, '#d3d4db']];
    }
    if (g.atmosphere) Object.assign(g.atmosphere.dawn, { warmth: 0, haze: 0 });
    if (g.pacific) g.pacific.hidden = 1;`,
  day: `
    if (g.sides) g.sides.haze.hidden = 1;
    if (g.lighting) {
      const L = g.lighting, W = '#ffffff';
      L.ambient = [[0, W], [880, W]]; L.dim = [[0, W], [880, W]]; L.whites.opacity = 0;
    }
    if (g.diablo) Object.assign(g.diablo, { cutLeft: 505, leftFade: 1, air: 0 });
    if (g.shasta) g.shasta.air = 0;   // (no sunrise beside them here, so none of its air on their west ends)
    if (g.cityHills) g.cityHills.fadeIn = g.cityHills.quiet.fadeIn = [540, 560];   // (the hills behind the city whole to the screen's edge…)
    if (g.southBlocks) Object.assign(g.southBlocks, { fadeIn: [540, 560], behind: [540, 541] });   // (…and the buildings on them)
    if (g.fog) Object.assign(g.fog.bank, { from: 520, fadeFrom: 521, puffs: 206 });
    // (and none of the Bagmati: its dark patches ended in a small hard dash at the Bay's left edge, right on the waterline, 2026-12-24)
    if (g.water) { g.water.river = 0; Object.assign(g.water.middle, { bayFrom: 440, riverFadeFrom: 0, riverFadeTo: 1, split: 0 }); g.water.reflections = g.water.reflections.filter((r) => r.id !== 'pashupatinath'); g.water.body.stops = [[0, '#8db0de', 0.75], [740, '#8db0de', 0.75], [900, '#8db0de', 0]]; }
    if (g.atmosphere) Object.assign(g.atmosphere.dawn, { warmth: 0, haze: 0 });
    if (g.pacific) g.pacific.hidden = 1;`,
};

export const PHONE_QUERY = 'waterGap=0&eastMelt=0&mountainFade=0&pashushapes.wallEast=950&pashushapes.eastPlain=-867';   // (the last two: Pashupatinath's wall as long as it was; the longer one is for wide screens only, Rishav, 2026-12-30)   // (mountainFade: Shasta's and Diablo's left ends melt into the dawn on a wide screen only, Rishav, 2026-12-25)

export function dress(url, text, side) {
  const file = new URL(url).pathname.split('/').pop();
  const swap = (from, to) => { if (!text.includes(from)) throw new Error(`${file}: "${from}" is no longer there; look at tools/phone-side.mjs`); text = text.replace(from, to); };
  if (file === 'script.js') {
    const { stops, horizon } = SKY[side];
    swap('\npaintSky();\npaintDawn();', `
SKY_KEYS.splice(0, SKY_KEYS.length, [0, '${horizon}'], [1, '${horizon}']);
skyPicture = function () {
  if (skyPicture.made) return skyPicture.made;
  const c = document.createElement('canvas'); const high = 540 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--foot')) || 0);   // (its last colour carried on under y 540)
  c.width = 8; c.height = high; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 540);
  const S = ${JSON.stringify(stops)}, at = (y) => { let i = 0; while (i < S.length - 2 && y > S[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - S[i][0]) / (S[i + 1][0] - S[i][0]))); const h = (s) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16)); const a = h(S[i][1]), b = h(S[i + 1][1]); return 'rgb(' + a.map((v, k) => v + (b[k] - v) * t).join(' ') + ')'; };
  for (let k = 0; k <= 30; k++) g.addColorStop(k / 30, at(k * 18));
  x.fillStyle = g; x.fillRect(0, 0, 8, high); return (skyPicture.made = c.toDataURL('image/png'));
};
paintSky();
paintDawn();`);
    // (its colours are given as they are to look: no extra saturation, and no darkening at its top)
    text += `\ndocument.head.insertAdjacentHTML('beforeend', '<style>:root{--sky-vibrance:1!important}.sky-depth{display:none!important}</style>');`;
  }
  if (file === 'mountains.js') {
    if (side === 'night') {
      swap('fadeOut: 120,', 'fadeOut: 1,');
      swap(`[[1, '#c98a8a', 0.45], [2, '#f0b48e', 0.7], [3, '#ffd2a1', 0.85]]`, '[]');
      swap('[497, 34, 0.5, 1], [548, 48, 0.8, 1]]', '[497, 34, 0.6, -1], [548, 48, 0.8, -1]]');
    }
    text += `\n{ const before = applyOverrides; applyOverrides = function (g) { before(g); ${settings[side]} }; }`;
  }
  return text;
}

// has the browser (over its debugging connection) ask here for the files that change
export async function dressPage(send, on, side) {
  on('Fetch.requestPaused', async ({ requestId, request }) => {
    const text = dress(request.url, await (await fetch(request.url)).text(), side);
    await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(text).toString('base64') });
  });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/script.js*' }, { urlPattern: '*/mountains.js*' }] });
}
