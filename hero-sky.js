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
  const HORIZON = 318, REACH = 290, MIDDLE = 0.53, NARROW = 5.5, STRENGTH = 0.92, BELOW = 0.34, VIBRANCE = 1.15;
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
  const READY = 0.0019;    // (what waits its turn is drawn at this much: see hero-options.js)
  // the nav bar's glass (script.js): how solid it is, by night and by day, and the shade that lies on the sky behind the docked bar by day (.nav-shade, half way down the bar)
  const GLASS = [0.7, 0.8], SHADE = [8, 24, 78, 0.38];

  const dayCanvas = document.getElementById('sky-day'), [ground, dusk, glow, hue] = document.querySelectorAll('.phone-sky i'), navShade = document.querySelector('.nav-shade'), below = document.querySelector('.below'), field = document.querySelector('.field'), foot = document.getElementById('contact'), theme = document.querySelector('meta[name="theme-color"]');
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
  // The moon sets behind the Himalaya and its light goes with it; at SWAP all is dark but the stars (and, till just before, the pyre),
  // and Kathmandu gives way to the Bay unseen; then the horizon warms, the sun rises from behind Yosemite and the light with it.
  const SHOWN = 490 / 1080;    // how much of the hero's width a phone shows: Kathmandu from the left edge, the Bay from the right
  const PHONE_AREA = 0.82;     // the hero's share of a phone's height; the next section shows below it…
  const PHONE_SKY_LEAST = [170, 0.46], PHONE_MOST = 0.92;   // …more of it (up to PHONE_MOST) where the open sky between the nav bar and the summits would be less than this: at least 170 px, or this share of the width (Rishav, 2026-12-22: the moon sat too close to the mountains at certain sizes)
  const SWAP = 0.47, DARKEST = 0.05;
  let turn = 0, plain = false;
  function light() {
    const d = turn, day = d >= SWAP, up = (a, b) => ease(a, b, d);
    // on the opening screen, where only the sky shows, just its colour changes, through the dawn's (the hero, still to come, is already the new side's)
    if (plain) return { side, still: d === 0 || d === 1, moon: side, sun: 1 - side, land: 1, life: 1, stars: 1 - up(0.1, 0.7), day: up(0.08, 0.95), dusk: 0, glow: 0, warm: 0, hue: up(0, 0.5) * (1 - up(0.5, 1)) };
    return {
      side: day ? 1 : 0, still: d === 0 || d === 1,
      moon: up(0, 0.42), sun: 1 - up(0.5, 1),              // how far each has set
      land: DARKEST + (1 - DARKEST) * (day ? up(0.52, 0.94) : 1 - up(0.04, 0.42)),
      life: day ? up(0.74, 0.96) : 1 - up(0.34, 0.46),     // (the pyre burns on in the dark a moment longer)
      stars: 1 - up(0.52, 0.72), day: up(0.5, 0.88),
      dusk: 0.86 * (day ? 1 - up(0.5, 0.8) : up(0.04, 0.42)),
      glow: up(0.47, 0.66) * (1 - up(0.74, 1)), warm: up(0.52, 0.7) * (1 - up(0.76, 1)), hue: 0,
    };
  }

  // The hero's area (h): on a phone PHONE_AREA of the screen, and wider than it (w), one side seen at a time (side 0: night, the left; 1: day, the right);
  // otherwise as wide as the screen and AREA of that tall, though never so short the sky is squeezed, nor taller than the screen.
  // The hero stands in it, its foot on the area's foot, as wide as the screen, so both its sides reach the edges (Rishav, 2026-12-22: only what is
  // already drawn, larger; no scenery added at the sides).
  const TALL = 0.77;   // an upright tablet: the hero's foot at least this far down the screen, its reflection filling the rest (each section fills the screen: Rishav, 2026-12-25); and at rest the sky reaches its foot
  // The hero goes on 120 of its own units under y 540, where it used to end: more water and more of the Bay Bridge (Rishav, 2026-12-25: "Right now the reflection part
  // is pretty big, we can just reveal more of the bay bridge and some more water"). It takes the reflection's room first (LOWERED: and there the whole scene comes down
  // by up to this share of the screen too, so little of the reflection is left); where the old foot already stood at the screen's, the scene goes up instead, as far as
  // the open sky allows (AIR: the least of it over the summits, in px and as a share of the width; what is over that gives EASILY units first, then half)
  const MORE = 120, LOWERED = 0.07, AIR = [130, 0.085], EASILY = 40;
  const AREA = 0.62, RIDGE = 0.275, ORBS = 60;   // RIDGE: how far down the hero the mountains reach up at its two sides, under the moon and the sun; ORBS: the least sky over them there (px)
  let S = {}, drop = 0, drawnFor = '', side = 0, bar = [];   // (bar: the sky's colours behind the docked nav bar: a phone's night and day; on wide screens, from the left to the right)
  try { side = localStorage.getItem('side') === 'day' ? 1 : 0; } catch {}
  function place() {
    const view = document.documentElement.clientWidth, phone = view <= 640;   // (640: phones only; small tablets, from 744, get the wide scene. The same number in script.js and the CSS)
    const css = getComputedStyle(document.documentElement), v = (n) => parseFloat(css.getPropertyValue(n)), nav = v('--dock-top') * 2 + v('--photo-dock');
    const land = view / SHOWN / 2.25 * 0.756, sky = Math.max(PHONE_SKY_LEAST[0], view * PHONE_SKY_LEAST[1]);   // (phones: the scene's height from the summits down, and the sky wanted over them)
    const h = phone ? Math.round(Math.max(innerHeight * PHONE_AREA, Math.min(innerHeight * PHONE_MOST, nav + sky + land), nav + 130 + land))   // (a very short window: taller than the screen, and the rest of it scrolls up)
      : Math.min(innerHeight, Math.max(view * AREA, view / 2.25 + 190, innerHeight * TALL));
    // wide screens: the whole width, but for a very wide, low window, with no room left for the moon and the sun: there it stands smaller, in the
    // middle, its two ends melting into the sky (edges() in hero-options.js)
    let w = phone ? view / SHOWN : Math.min(view, Math.max(view * 0.4, (h - nav - ORBS) / (1 - RIDGE) * 2.25));
    if (!phone && view - w < view * 0.03) w = view;
    // (its foot on the area's foot, always: the river and the ocean show whole. Rishav, 2026-12-22. And on a whole px that is a whole
    // point of the screen too: at a part of one, the layers that meet there each round it their own way, and a hairline shows along the waterline)
    const dots = devicePixelRatio || 1, step = [1, 2, 3, 4, 5, 8].find((n) => Math.abs(n * dots - Math.round(n * dots)) < 0.02) || 1 / dots;
    const height = w / 2.25, unit = w / 1080, wanted = MORE * unit, under = Math.min(wanted, Math.max(0, innerHeight - h));   // (height: down to y 540, what everything on the page is measured by; under: how much of the rest there is room for under it)
    const spare = phone ? 0 : Math.max(0, h - height * 0.756 - nav - Math.max(AIR[0], view * AIR[1])), up = Math.min(wanted - under, Math.min(spare, EASILY * unit) + 0.5 * Math.max(0, spare - EASILY * unit));
    const foot = Math.round((h + under + Math.min(innerHeight * LOWERED, Math.max(0, innerHeight - h - under))) / step) * step;
    const full = Math.round(w / 1.8 * dots) / dots, hidden = Math.round((wanted - under - up) / step) * step, top = foot + hidden - full;   // (full: the whole picture's height; hidden: how much of its foot there is no room for)
    // (lap: how far the section below starts over the hero's foot, so no gap can show between them, nor the hero's last row, half sky, as they move)
    S = { w, x: phone ? 0 : (view - w) / 2, h: foot, lap: Math.ceil(2 * dots) / dots, view, phone, height, full, hidden, last: 660 - hidden / unit, top, nav, peak: top + height * 0.244, ridge: top + height * RIDGE };   // peak: where the highest summits reach; last: the hero's own y at its foot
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
      const g = S.view * 2.4; glow.style.cssText = `width:${g}px;height:${g * 0.8}px;left:${S.view * 0.89 - g / 2}px;top:${S.top + S.height * 0.4 - g * 0.4}px`;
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
    for (let j = 0; j < H; j++) {
      const y = Math.min(540, S.last - (1 - j / (H - 1)) * units), deep = 0.22 * Math.min(1, Math.max(0, 1 - (y - 60) / 480 / 0.55)), pale = 0.04 * Math.max(0, Math.min(1, ((y - 60) / 480 - 0.55) / 0.45));
      for (let i = 0; i < W; i++) {
        // (its colours run across the hero, wherever that stands, and hold on past its ends)
        const at = (i / (W - 1) * S.view - S.x) / S.w, off = at - MIDDLE, up = (HORIZON - y) / reach, c0 = Math.min(1, Math.max(0, at)) * (W - 1), i0 = Math.min(W - 2, Math.floor(c0 + 1e-9)), f = Math.max(0, c0 - i0);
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
    const row = Math.round((S.nav / 2 + drop) / tall * (H - 1)) * W * 4;
    bar = Array.from({ length: 17 }, (_, n) => { const i = row + Math.round(n / 16 * (W - 1)) * 4; return mix([...img.data.slice(i, i + 3)], SHADE, SHADE[3]); });
  }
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
    plain: (v) => { plain = v; },   // (true: the change of colour alone; false: moonset, dark, sunrise)
    turn: (to) => { if (to !== undefined) turn = to; return turn; },   // (0 night, 1 day, and everything between; script.js moves it)
    SWAP,
    pan: () => (S.phone && light().side ? S.w - S.view - 1 : 0),   // (1 px short of its end, so no sky shows in the last column)
    side: (to) => { if (to !== undefined) { side = to; try { localStorage.setItem('side', to ? 'day' : 'night'); } catch {} } return side; },
    render(q) {
      // the sky, the hero on it (hero-options.js) and its reflection under it move as one piece, or they come apart at the waterline (Rishav, 2026-12-24: the hero
      // went up and its reflection down into the next section, a glitch)
      canvas.style.transform = below.style.transform = `translateY(${shift(q)}px)`;
      if (!S.phone) { document.body.style.background = below.style.background = field.style.background = ''; painted = ''; rest.style.opacity = String(1 - ease(0.1, 0.42, q)); navShade.style.opacity = ''; return; }
      const l = light();
      dayCanvas.style.transform = canvas.style.transform; dayCanvas.style.opacity = String(l.day);
      // (below the horizon the sky darkens again, for the water; the opening screen, all sky, has colours of its own there, or a pale band shows across it.
      // They start from the sky's own colour, so nothing shows where they begin)
      const down = PHONE_SKY.day.rest.map(([y, c], n, all) => `rgb(${mix(bytes(PHONE_SKY.night.rest[n][1]), bytes(c), l.day).map(Math.round).join(' ')}) ${((y - all[0][0]) / (S.last - all[0][0]) * 100).toFixed(2)}%`);
      ground.style.transform = canvas.style.transform; ground.style.opacity = String(1 - ease(0.02, 0.16, q)); ground.style.background = `linear-gradient(${down.join(', ')})`;   // (gone by the time the hero's foot comes into sight, as its reflection has none of it)
      dusk.style.opacity = String(l.dusk); glow.style.opacity = String(Math.max(READY, l.glow)); hue.style.opacity = String(q < 0.1 ? Math.max(READY, l.hue) : l.hue);   // (all but invisible, so they are ready)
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
