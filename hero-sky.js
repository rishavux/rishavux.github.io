/* ═══════════════════════════════════════════════════════════
   The hero's sky, across the whole screen: night on the left, dawn
   in the middle, midday on the right. It is the page's background
   from the first moment, worked out here (no picture to wait for)
   with the hero's own colours and method (../migration-hero/script.js,
   SKY_KEYS and DAWN: change them there, then copy them here).

   It is drawn in the hero's units (1080 across, 540 down) with its foot
   on the hero's foot, and goes on upwards as far as the screen needs.
   At rest it sits lower, so the dawn is only a glow at the bottom and
   the name reads on the calmer sky above; the scroll raises it, and
   the hero's pieces with it (shift()).

   script.js calls layout() on resize and render(q) on every frame.
═══════════════════════════════════════════════════════════ */
window.heroSky = ({ ease }) => {
  const LOW = [[0, '#02030A'], [0.11, '#060A20'], [0.21, '#10163F'], [0.3, '#2A2E68'], [0.37, '#675789'], [0.44, '#B07A8E'], [0.5, '#E09C88'], [0.56, '#F2C89A'], [0.62, '#EEDFC0'], [0.69, '#BFDFF6'], [0.78, '#7ABAF6'], [0.89, '#3A8CEE'], [1, '#1562DC']];   // at the horizon
  const HIGH = [[0, '#02030A'], [0.11, '#060A20'], [0.21, '#0F153D'], [0.3, '#232A64'], [0.37, '#3F4488'], [0.44, '#6066AC'], [0.5, '#828AC8'], [0.56, '#97A9E1'], [0.62, '#97B8EE'], [0.69, '#87BBF5'], [0.78, '#64A5F0'], [0.89, '#3382E9'], [1, '#1158D3']];   // overhead
  const HORIZON = 364, REACH = 290, MIDDLE = 0.53, NARROW = 5.5, STRENGTH = 0.92, BELOW = 0.34, VIBRANCE = 1.15;
  // Phones: all night or all day, the same right across, changing only with height ([the hero's y, colour]; 318 is the horizon, above 60 the sky over it).
  // horizon: what the phone's pictures are lit with (tools/phone-side.mjs).
  // rest: the opening screen's own colours, from y 60 down to its foot, where only the sky shows. By day it goes no paler than a clear light blue
  // (Rishav, 2026-12-25: it ran out into near white at the foot, too much contrast; it was #70bdfa at 230, #ace0fe at 318, #dcf3ff at 418, #fff9f0 at 540).
  // tools/phone-side.mjs reads this to light the phone's pictures to match: after a change, render them again.
  const PHONE_SKY = {
    "night": { "horizon": "#1d2658", "rest": [[60, "#0c1238"], [230, "#172050"], [318, "#1d2658"], [540, "#1d2658"]], "stops": [[-560, "#03061a"], [-200, "#060a26"], [60, "#0c1238"], [230, "#172050"], [318, "#1d2658"], [540, "#121944"]] },
    "day": { "horizon": "#ace0fe", "rest": [[60, "#2b86f1"], [230, "#4499f4"], [318, "#58a7f6"], [540, "#83c1fa"]], "stops": [[-560, "#0b3cab"], [-200, "#1259d8"], [60, "#2b86f1"], [230, "#70bdfa"], [318, "#ace0fe"], [540, "#66b1f2"]] }
  };
  const LOWER = 0.3;       // at rest, how much lower the sky sits (share of the screen's height)
  const RISE = 0.5;         // it is up by this share of the arrival
  // the next section's colour: navy, and on a phone's day side the day sky's own blue, as it is behind the name (Rishav, 2026-12-24: the navy was fine under the night, not
  // under the day). White on it is 6:1
  const SECTION = [[11, 15, 44], [18, 89, 216]];
  const DEPTH = 0.8;       // how far down the hero's reflection reaches, as a share of the hero's height (hero-options.js draws it)
  const READY = 0.0019;    // (what waits its turn is drawn at this much: see hero-options.js)
  // the nav bar's glass (script.js): how solid it is, by night and by day, and the shade that lies on the sky behind the docked bar by day (.nav-shade, half way down the bar)
  const GLASS = [0.7, 0.8], SHADE = [8, 24, 78, 0.38];

  const dayCanvas = document.getElementById('sky-day'), [ground, dusk, glow] = document.querySelectorAll('.phone-sky i'), navShade = document.querySelector('.nav-shade'), below = document.querySelector('.below'), field = document.querySelector('.field'), ground0 = field.querySelector('canvas'), scene = document.getElementById('scene'), foot = document.getElementById('contact'), theme = document.querySelector('meta[name="theme-color"]');
  const rest = document.querySelector('.rest-shade'), canvas = document.getElementById('sky'), x = canvas.getContext('2d');
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => { v = Math.min(1, Math.max(0, v)); return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; };
  const lab = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  // one smooth curve through the colours (monotone cubic)
  const W = 360, curve = (keys) => {
    const X = keys.map(([v]) => v), labs = keys.map(([, h]) => lab(h)), n = X.length;
    const ch = [0, 1, 2].map((k) => {
      const Y = labs.map((c) => c[k]), d = X.slice(1).map((v, i) => (Y[i + 1] - Y[i]) / (v - X[i]));
      const s = Y.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
      return (v) => { let i = 0; while (i < n - 2 && v > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (v - X[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * s[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * s[i + 1]; };
    });
    return Array.from({ length: W }, (_, i) => ch.map((f) => f(i / (W - 1))));
  };
  const low = curve(LOW), high = curve(HIGH), soft = (t) => { t = Math.min(Math.max(t, 0), 1); return t * t * t * (t * (6 * t - 15) + 10); };

  // Phones: how far night (0) has turned to day (1), and what that does to everything. The same way back, for day to night.
  // The moon sets behind the Himalaya and the sun rises from behind Yosemite, a glow on the horizon before it. Between the two, over MEET, Kathmandu melts into the
  // Bay in the half light: the night's lamps still burning as the Bay comes up out of the dusk. (It was all but black there, one put out before the other was
  // lit, a hole in the middle: Rishav, 2026-12-27, wanted it smoother, "especially at the middle point".) LAND: how lit each side is where it goes or comes.
  const SHOWN = 490 / 1080;    // how much of the hero's width a phone shows: Kathmandu from the left edge, the Bay from the right
  const PHONE_AREA = 0.82;     // the hero's share of a phone's height; the next section shows below it…
  const PHONE_SKY_LEAST = [170, 0.46], PHONE_MOST = 0.92;   // …more of it (up to PHONE_MOST) where the open sky between the nav bar and the summits would be less than this: at least 170 px, or this share of the width (Rishav, 2026-12-22: the moon sat too close to the mountains at certain sizes)
  const MEET = [0.34, 0.66], LAND = [0.52, 0.32];
  // the moon sets while the sun rises, the two in step on one wheel (hero-options.js, WHEEL; Rishav, 2026-12-29: "parallel"); ?together=0: one after the other, as before
  const TOGETHER = new URLSearchParams(location.search).get('together') !== '0';
  let turn = 0, opened = false;
  function light() {
    const d = turn, up = (a, b) => ease(a, b, d), mix = opened ? side : up(...MEET);   // (opened: turned on the opening screen, where the hero is still to come: it is the new side's from the start)
    const land = [1 - (1 - LAND[0]) * up(0.06, 0.6), LAND[1] + (1 - LAND[1]) * up(0.42, 0.95)];
    return {
      side: mix >= 0.5 ? 1 : 0, still: d === 0 || d === 1,
      moon: TOGETHER ? up(0, 1) : up(0, 0.48), sun: 1 - (TOGETHER ? up(0, 1) : up(0.44, 1)),   // how far each has set
      mix, land, lit: land[0] + (land[1] - land[0]) * mix,   // (mix: how much of what shows is the Bay; land: how lit Kathmandu is, and the Bay; lit: the two together)
      life: [1 - up(0.36, 0.6), up(0.6, 0.92)],            // (the pyre burns on in the dusk; the cars and the ferry come with the light)
      stars: 1 - up(0.44, 0.7), day: up(0.42, 0.9),
      dusk: 0.5 * up(0.04, 0.44) * (1 - up(0.46, 0.84)),
      glow: up(0.3, 0.6) * (1 - up(0.7, 1)), warm: up(0.32, 0.56) * (1 - up(0.72, 1)),
    };
  }

  // The hero's area (h): on a phone PHONE_AREA of the screen, and wider than it (w), one side seen at a time (side 0: night, the left; 1: day, the right);
  // otherwise as wide as the screen and AREA of that tall, though never so short the sky is squeezed, nor taller than the screen.
  // The hero stands in it, its foot on the area's foot, as wide as the screen, so both its sides reach the edges (Rishav, 2026-12-22: only what is
  // already drawn, larger; no scenery added at the sides).
  const TALL = 0.77;   // an upright tablet: the hero's foot at least this far down the screen, its reflection filling the rest (each section fills the screen: Rishav, 2026-12-25); and at rest the sky reaches its foot
  // The hero goes on 52 of its own units (MORE) under y 540, where it used to end: down to the base of the Bay Bridge's nearest pillar (Rishav, 2026-12-26: the 120
  // of the day before "went way too far"). Why it goes on at all (Rishav, 2026-12-25: "Right now the reflection part
  // is pretty big, we can just reveal more of the bay bridge and some more water"). It takes the reflection's room first (LOWERED: and there the whole scene comes down
  // by up to this share of the screen too, so little of the reflection is left); on wide screens FIT, below, decides the rest
  // LOWERED: of the screen's height, and of the hero's units: the 68 its foot gave up on 2026-12-26, so that on phones the bridge still runs off the screen and
  // on upright tablets no more of the water is reflection than before
  const MORE = 52, LOWERED = [0.07, 68];
  const AREA = 0.62, SUMMIT = [0.413, 0.244], RIDGE = 0.4375;   // SUMMIT: how far down the hero its highest summits reach: on wide screens (lower since 2026-12-29, both sides), on phones; RIDGE: and the mountains at its two sides, on wide screens
  // One hero for every wide screen (Rishav, 2026-12-29: "flexible enough that they adjust to accommodate for a wider screen … a significant sky space and the full width of the artifacts",
  // "just a spacing / sizing thing rather than recreating for different screens", nothing "cut off prematurely"). In this order:
  //   sky: a share of the screen's height, under the nav bar, is open sky before anything else is measured: the first where the scene then fills the screen from side to side, less and less,
  //   down to the second, the further apart its two sides have to stand, so a low window has neither tiny landmarks nor hardly any sky;
  //   the scene, whole, from its summits to the base of the bridge's nearest pillar, is as large as the rest of the height takes, and never wider than the screen;
  //   apart: where that leaves it narrower than the screen, its two sides move apart to the screen's edges, the dawn and the ocean between them opening out, by up to this share of its
  //   own width; on a screen wider still ("some screens are ridiculously tall or wide", "for ultra wide screens, we can just create a dark margin") it stands in the middle, its ends
  //   going out into the dark (margins() in hero-options.js). Taller screens have it at their foot, as wide as they are, and the rest is sky.
  // To try others: ?fit.sky=0.3&fit.low=0.2&fit.apart=0.5
  const asks = (name, value) => { const v = new URLSearchParams(location.search).get(name); return v === null ? value : +v; };
  const FIT = { sky: [asks('fit.sky', 0.33), asks('fit.low', 0.24)], apart: asks('fit.apart', 0.36), least: 240, out: [0.045, 0.08] };   // (least: the scene is never narrower, px; out: how far into its two ends the dark margins come, as shares of its width: on the left short of Dharahara)
  const DARK = [2, 3, 10];   // (their colour: the night's own)
  // …and where in the hero that opening out happens, in its own units: a little at first, most in the middle, so the sky's colours stay with the things they light
  const OPENS = [390, 690];
  let sinks = 0;   // (how much lower the horizon's glow is on the opening screen, whose horizon is the foot of the screen)
  let S = {}, drop = 0, drawnFor = '', side = 0, bar = [];   // (bar: the sky's colours behind the docked nav bar: a phone's night and day; on wide screens, from the left to the right)
  try { side = localStorage.getItem('side') === 'day' ? 1 : 0; } catch {}
  function place() {
    const view = document.documentElement.clientWidth, phone = view < 480;   // (upright phones only; from 480 px up, both sides: Rishav, 2026-12-29. It was 641, and one side, that wide, filled the screen. The same number in script.js and the CSS)
    const css = getComputedStyle(document.documentElement), v = (n) => parseFloat(css.getPropertyValue(n)), nav = v('--dock-top') * 2 + v('--photo-dock');
    const land = view / SHOWN / 2.25 * (1 - SUMMIT[1]), sky = Math.max(PHONE_SKY_LEAST[0], view * PHONE_SKY_LEAST[1]);   // (phones: the scene's height from the summits down, and the sky wanted over them)
    const h = phone ? Math.round(Math.max(innerHeight * PHONE_AREA, Math.min(innerHeight * PHONE_MOST, nav + sky + land), nav + 130 + land))   // (a very short window: taller than the screen, and the rest of it scrolls up)
      : Math.min(innerHeight, Math.max(view * AREA, view / 2.25 + 190, innerHeight * TALL));
    const high = (540 + MORE - 60 - SUMMIT[0] * 480) / 1080;   // (wide screens: the scene's height from the summits to its foot, as a share of its width)
    const fits = (w) => { const far = Math.min(1, (view - w) / w / FIT.apart); return (h - nav - h * (FIT.sky[0] + (FIT.sky[1] - FIT.sky[0]) * far)) / high >= w; };   // (is there room for it this wide, with the sky it is to have there?)
    let most = view; if (!phone && !fits(view)) { let a = 1, b = view; for (let n = 0; n < 30; n++) { const m = (a + b) / 2; if (fits(m)) a = m; else b = m; } most = Math.max(FIT.least, Math.round(a)); }
    const w = phone ? view / SHOWN : Math.min(view, most), gap = phone ? 0 : Math.min(view - w, Math.round(w * FIT.apart)), x = phone ? 0 : Math.round((view - w - gap) / 2);
    // (its foot on a whole px that is a whole point of the screen too: at a part of one, the layers that meet there each round it their own way, and a hairline shows along the waterline)
    const dots = devicePixelRatio || 1, step = [1, 2, 3, 4, 5, 8].find((n) => Math.abs(n * dots - Math.round(n * dots)) < 0.02) || 1 / dots;
    const height = w / 2.25, unit = w / 1080, wanted = MORE * unit, under = Math.min(wanted, Math.max(0, innerHeight - h));   // (height: down to y 540, what everything on the page is measured by; under: how much of the rest there is room for under it)
    const foot = Math.round((h + under + Math.min(innerHeight * LOWERED[0] + LOWERED[1] * unit, Math.max(0, innerHeight - h - under))) / step) * step;
    const full = Math.round((480 + MORE) * unit * dots) / dots, hidden = phone ? Math.round((wanted - under) / step) * step : 0, top = foot + hidden - full;   // (full: the whole picture's height; hidden: on a phone, how much of its foot there is no room for: wide screens show all of it)
    // (lap: how far the section below starts over the hero's foot, so no gap can show between them, nor the hero's last row, half sky, as they move)
    S = { w, gap, x, out: FIT.out.map((v) => v * w), h: foot, lap: Math.ceil(2 * dots) / dots, view, phone, height, full, hidden, last: 540 + MORE - hidden / unit, top, nav, peak: top + height * SUMMIT[+phone], ridge: top + height * RIDGE };
    S.u = Math.min(Math.max(w, 760) / 100, phone ? (S.peak - nav) / 6 : (S.ridge - nav) / 5.5);   // (what the moon and the sun are measured in: never too small on a phone; wide screens: by the mountains under them, lower than the summits)
      // peak: where the highest summits reach; last: the hero's own y at its foot; gap: how far apart its two sides stand; x: how wide the margin is at either end, on a very wide screen
    // where one of the hero's own x is on the screen, and which one is at a point of it: its left side as it stands, its right side gap further on, the sky and the ocean eased from the one to the other
    const eased = (v) => { const t = Math.min(1, Math.max(0, (v - OPENS[0]) / (OPENS[1] - OPENS[0]))); return t * t * t * (t * (6 * t - 15) + 10); };
    S.to = (v) => x + v * unit + gap * eased(v);
    S.at = (px) => { let a = -1e4, b = 1e4; for (let n = 0; n < 40; n++) { const m = (a + b) / 2; if (S.to(m) < px) a = m; else b = m; } return (a + b) / 2; };
    return S;
  }
  // a phone's sky: one colour across, changing only with height
  const bytes = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  function skyAt(stops, y) { let i = 0; while (i < stops.length - 2 && y > stops[i + 1][0]) i++; return mix(bytes(stops[i][1]), bytes(stops[i + 1][1]), Math.min(1, Math.max(0, (y - stops[i][0]) / (stops[i + 1][0] - stops[i][0])))); }
  function drawPhone(canvas, stops) {
    const x = canvas.getContext('2d'), tall = S.h + drop, units = tall / (S.w / 1080), H = Math.round(Math.min(720, tall)), PW = 188;
    canvas.width = PW; canvas.height = H; canvas.style.cssText += `;width:${S.view}px;height:${tall}px;top:${-drop}px`;
    const img = x.createImageData(PW, H);
    let o = 0;
    for (let j = 0; j < H; j++) {
      const c = skyAt(stops, S.last - (1 - j / (H - 1)) * units);   // (under y 540 its last colour goes on)
      for (let k = 0; k < PW; k++) { for (const v of c) img.data[o++] = Math.floor(v + Math.random()); img.data[o++] = 255; }   // (half-steps scattered, so no bands show)
    }
    x.putImageData(img, 0, 0);
  }
  function layout() {
    place();
    drop = Math.round(S.h * LOWER);
    const key = `${S.view}x${S.w}x${S.h}x${S.last}`;
    if (key === drawnFor) return;
    drawnFor = key;
    if (S.phone) {
      drawPhone(canvas, PHONE_SKY.night.stops); drawPhone(dayCanvas, PHONE_SKY.day.stops);
      ground.style.top = `${S.top}px`; ground.style.height = `${S.h - S.top}px`;   // (from the hero's y 60 down)
      const g = S.view * 2.4; glow.style.cssText = `width:${g}px;height:${g * 0.8}px;left:${S.view * 0.8 - g / 2}px;top:${S.top + S.height * 0.4 - g * 0.4}px`; sinks = innerHeight - (S.top + S.height * 0.4);
      const y = S.last - (S.h - S.nav / 2) / (S.w / 1080); bar = [skyAt(PHONE_SKY.night.stops, y), mix(skyAt(PHONE_SKY.day.stops, y), SHADE, SHADE[3])];
      return;
    }
    const u = S.w / 1080, tall = S.h + drop, units = tall / u, H = Math.round(Math.min(720, Math.max(180, units / 3)));
    canvas.width = W; canvas.height = H; canvas.style.width = `${S.view}px`;
    canvas.style.top = `${-drop}px`; canvas.style.height = `${tall}px`;
    // a screen taller than the hero has a taller glow
    const reach = Math.max(REACH, (S.top / u + HORIZON - 60) * 0.72);
    const img = x.createImageData(W, H); let o = 0, a = 5;
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const across = Array.from({ length: W }, (_, i) => S.at(i / (W - 1) * S.view) / 1080);
    for (let j = 0; j < H; j++) {
      const y = Math.min(540, S.last - (1 - j / (H - 1)) * units), deep = 0.22 * Math.min(1, Math.max(0, 1 - (y - 60) / 480 / 0.55)), pale = 0.04 * Math.max(0, Math.min(1, ((y - 60) / 480 - 0.55) / 0.45));
      for (let i = 0; i < W; i++) {
        // (its colours run across the hero, wherever that stands, and hold on past its ends)
        const at = across[i], off = at - MIDDLE, up = (HORIZON - y) / reach, c0 = Math.min(1, Math.max(0, at)) * (W - 1), i0 = Math.min(W - 2, Math.floor(c0 + 1e-9)), f = Math.max(0, c0 - i0);
        const t = up > 0 ? soft(up * (1 + NARROW * off * off * 4) + 0.02) * STRENGTH : soft((y - HORIZON) / (540 - HORIZON)) * BELOW;
        const [L, A, B] = low[i0].map((v, k) => { const lo = v + (low[i0 + 1][k] - v) * f, hi = high[i0][k] + (high[i0 + 1][k] - high[i0][k]) * f; return lo + (hi - lo) * t; });
        const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
        const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(srgb);
        const grey = 0.213 * rgb[0] + 0.715 * rgb[1] + 0.072 * rgb[2];
        rgb.forEach((c, k) => {
          c = Math.min(1, Math.max(0, grey + (c - grey) * VIBRANCE));   // as the hero's --sky-vibrance
          c = c * (1 - deep) + [5, 8, 40][k] / 255 * deep; c = c * (1 - pale) + pale;   // as its .sky-depth
          img.data[o++] = Math.floor(c * 255 + rnd());   // (half-steps scattered, so no bands show)
        });
        img.data[o++] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    // the same sky, as it stands on the opening screen, behind Projects, About and the footer (Rishav, 2026-12-27: "the same gradient as it appears in the beginning with lighter blue on the right")
    copy(ground0);
    const row = Math.round((S.nav / 2 + drop) / tall * (H - 1)) * W * 4;
    const under = (px) => (S.x > 0 ? Math.max(1 - ease(S.x, S.x + S.out[0], px), ease(S.view - S.x - S.out[1], S.view - S.x, px)) : 0);   // (how much of the dark margins lies there)
    bar = Array.from({ length: 33 }, (_, n) => { const i = row + Math.round(n / 32 * (W - 1)) * 4; return mix(mix([...img.data.slice(i, i + 3)], SHADE, SHADE[3]), DARK, under(n / 32 * S.view)); });
  }
  // (wide screens: the opening screen's sky, as a picture of its own)
  function copy(c) { c.width = canvas.width; c.height = canvas.height; c.style.width = `${S.view}px`; c.style.height = `${S.h + drop}px`; c.getContext('2d').drawImage(canvas, 0, 0); }
  // The opening screen's sky on a phone, all of it, as one gradient: behind Projects, About and the footer (Rishav, 2026-12-25: "the same gradient as it appeared in the
  // initial unscrolled state"). The same colours at the same heights as the canvas and .foot have there (see render())
  let painted = '';
  function opening(day, dusk) {
    const u = 1080 / S.w, first = S.last - (S.h + drop) * u, high = Math.min(PHONE_SKY.night.stops[2][0], first + innerHeight * u), marks = [first, ...PHONE_SKY.night.stops.map(([y]) => y).filter((y) => y > first && y < high), high];   // (in the hero's units: 60, where .foot takes over)
    const list = marks.map((y) => [y, skyAt(PHONE_SKY.night.stops, y), skyAt(PHONE_SKY.day.stops, y)]);
    PHONE_SKY.night.rest.forEach(([y, c], n) => { if (y > high) list.push([y, bytes(c), bytes(PHONE_SKY.day.rest[n][1])]); });
    return `linear-gradient(${list.map(([y, a, b]) => `rgb(${mix(a, b, day).map((v) => Math.round(v * (1 - dusk))).join(' ')}) ${((y - first) / u).toFixed(1)}px`).join(', ')})`;
  }
  turn = side;
  let lifted = 0;   // (how far the whole scene has gone up with the page, px: script.js, stand())
  const shift = (q) => (1 - ease(0, RISE, q)) * drop;
  return {
    READY, layout, place: () => S, shift, canvas, dayCanvas, drop: () => drop,
    light, section: (side) => SECTION[side],
    // what the nav bar's glass is painted with: the sky it docked on, wherever the page has gone since
    glass() {
      const ink = (c, a) => `rgb(${c.map(Math.round).join(' ')}${a ? ` / ${a}` : ''})`;
      if (!S.phone) return { paint: `linear-gradient(to right, ${bar.map((c, n) => ink(c, GLASS[0] + (GLASS[1] - GLASS[0]) * n / (bar.length - 1))).join(', ')})` };
      const l = light(), c = mix(bar[0], bar[1], l.day).map((v) => v * (1 - l.dusk));
      return { paint: ink(c, +(GLASS[0] + (GLASS[1] - GLASS[0]) * l.day).toFixed(3)), solid: ink(c) };
    },
    opened: (v) => { opened = v; }, DEPTH, DARK, copy,
    lifted: (v) => { if (v !== undefined) lifted = v; return lifted; },
    meets: (d, to) => (to ? d > MEET[0] : d < MEET[1]),   // (turning to that side, has it started to show?)
    turn: (to) => { if (to !== undefined) turn = to; return turn; },   // (0 night, 1 day, and everything between; script.js moves it)
    pan: () => (S.phone ? S.w - S.view - 1 : 0),   // (how far along the hero a phone's day side is; 1 px short of its end, so no sky shows in the last column)
    side: (to) => { if (to !== undefined) { side = to; try { localStorage.setItem('side', to ? 'day' : 'night'); } catch {} } return side; },
    render(q) {
      // the sky, the hero on it (hero-options.js) and its reflection under it move as one piece, or they come apart at the waterline (Rishav, 2026-12-24: the hero
      // went up and its reflection down into the next section, a glitch)
      canvas.style.transform = below.style.transform = `translateY(${shift(q)}px)`;
      if (!S.phone) { document.body.style.background = field.style.background = ''; below.style.background = scene.style.backgroundImage = 'none'; painted = '';   // (under the hero's foot, and its reflection, the opening screen's sky shows: .field)
        rest.style.opacity = String(1 - ease(0.1, 0.42, q)); navShade.style.opacity = ''; return; }
      if (scene.style.backgroundImage) scene.style.backgroundImage = '';
      const l = light();
      dayCanvas.style.transform = canvas.style.transform; dayCanvas.style.opacity = String(l.day);
      // (below the horizon the sky darkens again, for the water; the opening screen, all sky, has colours of its own there, or a pale band shows across it.
      // They start from the sky's own colour, so nothing shows where they begin)
      const down = PHONE_SKY.day.rest.map(([y, c], n, all) => `rgb(${mix(bytes(PHONE_SKY.night.rest[n][1]), bytes(c), l.day).map(Math.round).join(' ')}) ${((y - all[0][0]) / (S.last - all[0][0]) * 100).toFixed(2)}%`);
      ground.style.transform = canvas.style.transform; ground.style.opacity = String(1 - ease(0.02, 0.16, q)); ground.style.background = `linear-gradient(${down.join(', ')})`;   // (gone by the time the hero's foot comes into sight, as its reflection has none of it)
      dusk.style.opacity = String(l.dusk); glow.style.opacity = String(Math.max(READY, l.glow)); glow.style.transform = `translateY(${((1 - ease(0, 0.25, q)) * sinks).toFixed(1)}px)`;   // (all but invisible, so they are ready)
      rest.style.opacity = '0'; navShade.style.opacity = String(l.day);
      // (what lies below turns with the sky, night's to day's, and goes dark with the land)
      const key = `${l.day.toFixed(3)} ${l.dusk.toFixed(3)} ${innerHeight} ${S.h} ${S.last}`;
      if (key !== painted) {
        painted = key;
        const c = mix(SECTION[0], SECTION[1], l.day).map((v) => Math.round(v * (1 - l.dusk))).join(' '), ends = innerHeight - S.h + 48, gone = innerHeight * 0.6;   // (48: more than the page gives while the hero arrives)
        document.body.style.background = `rgb(${c})`;
        // under the reflection that colour goes on to the foot of the hero's screen, then melts away, and the sections' own sky (.field) is behind it
        below.style.background = `linear-gradient(rgb(${c}) ${ends}px, ${Array.from({ length: 9 }, (_, n) => `rgb(${c} / ${(1 - ease(0, 1, (n + 1) / 9)).toFixed(3)}) ${Math.round(ends + (gone - 48) * (n + 1) / 9)}px`).join(', ')}) content-box`;
        field.style.background = opening(l.day, l.dusk); foot.style.setProperty('--day', String(+(l.day * (1 - l.dusk)).toFixed(3)));   // (--day: how much shade the footer has behind its words, as that sky is pale at its foot)
      }
      if (l.still) { const c = `rgb(${bar[side].map(Math.round).join(', ')})`; if (theme.content !== c) theme.content = c; }   // (the phone's own bar: the nav bar's colour)
    },
  };
};
