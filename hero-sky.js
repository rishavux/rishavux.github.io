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
// One side at a time, all night or all day, with the switch: upright phones, and upright tablets too (Rishav, 2026-12-30: "I want the mobile view to be optimized for tablet view";
// they had both sides since 2026-12-29). `phone` and S.phone below and in the other scripts mean this. MENU: where the nav links are behind the menu button; tablets have room for them.
// The same two queries are in style.css and hero-options.css
window.ONE_SIDE = matchMedia('(max-width: 479px), (max-width: 1100px) and (orientation: portrait)');
window.MENU = matchMedia('(max-width: 479px), (max-width: 640px) and (orientation: portrait)');
// Every file of the page is asked for under its version (?v=…, written into index.html by tools/stamp.mjs), the code under one, the pictures under another. GitHub lets a browser
// keep each file for ten minutes, each by its own clock: just after a push a visitor could get the old pictures with the new finished hero, and things changed size as it arrived
window.CODE = new URL(document.currentScript.src).search;
window.pic = (path) => `${path}${document.documentElement.dataset.pictures ? `?v=${document.documentElement.dataset.pictures}` : ''}`;
// How tall the screen is, for everything on the page. On a phone the browser's own bars come and go as one scrolls, and innerHeight with them: laid out anew each time, the whole
// hero jumped down and up again. So it is the height with the bars there (100svh), which stays the same; elsewhere the two are one. `anew`: measured again (script.js, on resize)
window.screenHigh = (() => {
  let high = 0; const ruler = document.createElement('i'); ruler.id = 'ruler'; ruler.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  return (anew) => { if (anew || !high) { if (!ruler.isConnected) document.body.append(ruler); const h = ruler.offsetHeight; high = h && Math.abs(innerHeight - h) > 1 ? h : innerHeight; } return high; };
})();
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
  const DEPTH = 0.44;       // how far down the hero's reflection reaches, as a share of the hero's height (hero-options.js draws it)
  const READY = 0.0019;    // (what waits its turn is drawn at this much: see hero-options.js)
  // the nav bar's glass (script.js): how solid it is, by night and by day, and the shade that lies on the sky behind the docked bar by day (.nav-shade, half way down the bar)
  const GLASS = [0.7, 0.8], SHADE = [8, 24, 78, 0.38];

  const dayCanvas = document.getElementById('sky-day'), [ground, dusk, glow] = document.querySelectorAll('.phone-sky i'), navShade = document.querySelector('.nav-shade'), below = document.querySelector('.below'), field = document.querySelector('.field'), ground0 = field.querySelector('canvas'), scene = document.getElementById('scene'), foot = document.getElementById('contact'), theme = document.querySelector('meta[name="theme-color"]');
  const rest = document.querySelector('.rest-shade'), canvas = document.getElementById('sky'), KEPT = { willReadFrequently: true }, x = canvas.getContext('2d', KEPT);   // (KEPT: in the page's own memory: the reflection is made from these skies, and fetched back from the graphics card they held a phone up for a sixth of a second, just as the hero set off)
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
  // how large the hero's two sides stand, each from its own outer bottom corner, against when the numbers here were set (SIDES.scale in ../migration-hero/sides.js, over 1.06;
  // 1.01 for a few hours on 2026-12-30). Were they smaller again, phones and tablets would show that much less of its width, so on them everything stays as large as it is
  const FIT = 1.06 / 1.06;
  const SHOWN = 490 / 1080 * FIT;    // how much of the hero's width a phone shows: Kathmandu from the left edge, the Bay from the right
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
  // by up to this share of the screen too, so little of the reflection is left); where the old foot already stood at the screen's, the scene goes up instead, as far as
  // the open sky allows (AIR: the least of it over the summits, in px and as a share of the width; what is over that gives EASILY units first, then half)
  // LOWERED: of the screen's height, and of the hero's units: the 68 its foot gave up on 2026-12-26, so that on phones the bridge still runs off the screen and
  // on upright tablets no more of the water is reflection than before
  // Nothing of the hero is cut off before its reflection (Rishav, 2026-12-29), and nothing resized for it: where the whole scene fits on the screen with this much sky still over
  // the summits (WHOLE, a share of the width: the plane's own room), it goes up that far; on lower screens it stays where it is, its foot goes on under the screen's edge, a short scroll
  // away, and the reflection starts from there. (Before, what there was no room for was left out: up to 52 units, 128 on phones on their side, and the reflection began at the cut)
  // Phones and upright tablets go on further still, down to DEEP units under y 540, in pictures of their own (tools/render-phone.sh, FOOT: the two must be the same): more of the river by night, more
  // of the bay and its bridge by day, both by as much (Rishav, 2027-01-01: "lessen the sky space for mobile … expanding the river by a bit for the night side and expanding the ocean a bit
  // (revealing more of the bridge)"). The scene goes up for it, the same share of its own size on every screen, as long as this much sky stays open over the summits (SKY: px, and a
  // share of the width); what there is no room for is under the screen's foot, a short scroll away. S.span: the height down to MORE, by which the pieces that move are placed
  const DEEP = 40, SKY = [190, 0.5], PHONE_TOP = 0.352;   // (PHONE_TOP: how far down the hero the phones' summits really are, since they came down on 2026-12-30)
  const MORE = 12, LOWERED = [0.07, 68], AIR = [130, 0.085], EASILY = 40, WHOLE = 0.044;
  const AREA = 0.62, RIDGE = 0.3715, ORBS = 60, SUMMIT = 0.3535, PHONE_SUMMIT = 1 - (1 - 0.244) * FIT;   // SUMMIT: how far down the hero its highest summits reach; (0.31 and 0.292 until 2026-12-30, when the mountains came down for more sky; 0.376 and 0.359 with the sides at 1.01, 0.345 and 0.327 until all of it came down a tad more, later that day) RIDGE: how far down the hero the mountains reach up at its two sides, under the moon and the sun; ORBS: the least sky over them there (px)
  // Sky first (Rishav, 2026-12-29: a heading is to stand in the open sky, and on small tablets and phones on their side the scene left it no room): between the nav bar and
  // the summits there is always at least share of the screen's height, up to most px, set aside before the scene is measured. What then doesn't fit goes under the foot of
  // the screen, water first, up to cut of the scene's height; only after that does the scene stand smaller than the screen is wide. For phones on their side and tablets;
  // laptops and desktops as they were (?room=1: there too; ?room=0: nowhere)
  const FIRST = { share: 0.26, most: 200, cut: 0.24 }, room = new URLSearchParams(location.search).get('room'), roomy = matchMedia('(max-height: 480px), (max-width: 1024px), (pointer: coarse)');
  let sinks = 0;   // (how much lower the horizon's glow is on the opening screen, whose horizon is the foot of the screen)
  let S = {}, drop = 0, drawnFor = '', side = 0, bar = [];   // (bar: the sky's colours behind the docked nav bar: a phone's night and day; on wide screens, from the left to the right)
  try { side = localStorage.getItem('side') === 'day' ? 1 : 0; } catch {}
  function place() {
    const view = document.documentElement.clientWidth, phone = window.ONE_SIDE.matches;   // (see the top)
    const css = getComputedStyle(document.documentElement), v = (n) => parseFloat(css.getPropertyValue(n)), nav = v('--dock-top') * 2 + v('--photo-dock');
    const land = view / SHOWN / 2.25 * (1 - PHONE_SUMMIT), sky = Math.max(PHONE_SKY_LEAST[0], view * PHONE_SKY_LEAST[1]);   // (phones: the scene's height from the summits down, and the sky wanted over them)
    const h = phone ? Math.round(Math.max(screenHigh() * PHONE_AREA, Math.min(screenHigh() * PHONE_MOST, nav + sky + land), nav + 130 + land))   // (a very short window: taller than the screen, and the rest of it scrolls up)
      : Math.min(screenHigh(), Math.max(view * AREA, view / 2.25 + 190, screenHigh() * TALL));
    const first = !phone && (room === null ? roomy.matches : room !== '0'), least = first ? Math.min(FIRST.most, screenHigh() * FIRST.share) : 0;   // (least: the open sky set aside)
    // wide screens: the whole width, but for a very wide, low window, with no room left for the moon and the sun: there it stands smaller, in the
    // middle, its two ends melting into the sky (edges() in hero-options.js)
    const summit = phone ? PHONE_SUMMIT : SUMMIT;
    let w = phone ? view / SHOWN : Math.min(view, Math.max(view * 0.4, (first ? (h - nav - least) / (1 - SUMMIT - FIRST.cut) : (h - nav - ORBS) / (1 - RIDGE)) * 2.25));
    if (!phone && view - w < view * 0.03) w = view;
    // (its foot on the area's foot: the river and the ocean show whole, Rishav, 2026-12-22, but where the sky comes first. And on a whole px that is a whole
    // point of the screen too: at a part of one, the layers that meet there each round it their own way, and a hairline shows along the waterline)
    const dots = devicePixelRatio || 1, step = [1, 2, 3, 4, 5, 8].find((n) => Math.abs(n * dots - Math.round(n * dots)) < 0.02) || 1 / dots;
    const height = w / 2.25, unit = w / 1080, wanted = MORE * unit, under = Math.min(wanted, Math.max(0, screenHigh() - h));   // (height: down to y 540, what everything on the page is measured by; under: how much of the rest there is room for under it)
    const open = h - height * (1 - summit) - nav, spare = phone ? 0 : Math.max(0, open - Math.max(AIR[0], view * AIR[1], least)), fits = !phone && open - (wanted - under) >= Math.max(view * WHOLE, least);   // (open: the sky over the summits, with the scene's old foot, y 540, at the area's)
    const up = fits ? wanted - under : Math.min(wanted - under, Math.min(spare, EASILY * unit) + 0.5 * Math.max(0, spare - EASILY * unit));
    const foot = Math.round((h + under + Math.min(screenHigh() * LOWERED[0] + LOWERED[1] * unit, Math.max(0, screenHigh() - h - under))) / step) * step;
    const full = Math.round((480 + MORE) * unit * dots) / dots, usual = wanted - under - up, down = first ? Math.min(height * FIRST.cut, Math.max(0, nav + least - (foot + usual - full + height * summit))) : 0;   // (down: how much further the scene goes down for that sky)
    const hidden = Math.max(screenHigh() - foot, Math.round((usual + down) / step) * step), top = foot + hidden - full;   // (full: the whole picture's height; hidden: how much of its foot is under the screen's edge, a scroll away)
    // (lap: how far the section below starts over the hero's foot, so no gap can show between them, nor the hero's last row, half sky, as they move)
    const deeper = phone ? Math.round((DEEP - MORE) * unit / step) * step : 0, rise = Math.min(deeper, Math.max(0, Math.floor((top + height * PHONE_TOP - nav - Math.max(SKY[0], view * SKY[1])) / step) * step)), head = top - rise;
    S = { w, x: phone ? 0 : (view - w) / 2, h: head + full + deeper, fold: foot, lap: Math.ceil(2 * dots) / dots, view, phone, height, full: full + deeper, span: full, last: 540 + (phone ? DEEP : MORE), top: head, rise, nav, peak: head + height * summit, summit: head + height * (phone ? PHONE_TOP : summit), ridge: head + height * RIDGE };
    S.u = Math.min(Math.max(phone ? w * FIT : w, 760) / 100, phone ? (S.peak - nav) / 6 : (S.ridge - nav) / 5.5);   // (what the moon and the sun are measured in: never too small on a phone; wide screens: by the mountains under them, lower than the summits)
    if (phone && S.u > 9) S.u = 9 * (S.u / 9) ** 0.35;   // (tablets: as large as on a phone, all but a little: they grew with the scene, and took the words' room, Rishav, 2027-01-01)
      // peak: where the highest summits reach; last: the hero's own y at its foot; h: where that foot is; fold: and how much of that the screen shows before any scroll
    return S;
  }
  // a phone's sky: one colour across, changing only with height
  const bytes = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  function skyAt(stops, y) { let i = 0; while (i < stops.length - 2 && y > stops[i + 1][0]) i++; return mix(bytes(stops[i][1]), bytes(stops[i + 1][1]), Math.min(1, Math.max(0, (y - stops[i][0]) / (stops[i + 1][0] - stops[i][0])))); }
  function drawPhone(canvas, stops) {
    const x = canvas.getContext('2d', KEPT), tall = S.h + drop, units = tall / (S.w / 1080), H = Math.round(Math.min(720, tall)), PW = 188;
    canvas.width = PW; canvas.height = H; canvas.style.cssText += `;width:${S.view}px;height:${tall}px;top:${-drop}px`;
    const img = x.createImageData(PW, H);
    let o = 0;
    for (let j = 0; j < H; j++) {
      const c = skyAt(stops, S.last - (1 - j / (H - 1)) * units);   // (under y 540 its last colour goes on)
      for (let k = 0; k < PW; k++) { for (const v of c) img.data[o++] = Math.floor(v + Math.random()); img.data[o++] = 255; }   // (half-steps scattered, so no bands show)
    }
    x.putImageData(img, 0, 0);
  }
  function level() {   // (a phone's lower sky and the glow on its horizon)
    ground.style.top = `${S.top}px`; ground.style.height = `${S.h - S.top}px`;   // (from the hero's y 60 down)
    const g = S.view * 2.4; glow.style.cssText = `width:${g}px;height:${g * 0.8}px;left:${S.view * 0.8 - g / 2}px;top:${S.top + S.height * 0.4 - g * 0.4}px`; sinks = screenHigh() - (S.top + S.height * 0.4);
  }
  // rough: the window is still being dragged: what is there already is only stretched to fit (drawing it takes 25 to 45 ms, and at every step of the way the page crept along); true if it was
  let drawnOn = null;
  function layout(rough) {
    place();
    drop = Math.round(S.fold * LOWER);
    const key = `${S.view}x${S.w}x${S.h}x${S.top}x${S.fold}`;
    if (key === drawnFor) return false;
    if (rough && drawnOn && drawnOn.phone === S.phone && !drawnOn.x && !S.x) {   // (x: a very wide, low window, whose melting ends are made from this sky: drawn each time)
      for (const c of S.phone ? [canvas, dayCanvas] : [canvas]) { c.style.width = `${S.view}px`; c.style.height = `${S.h + drop}px`; c.style.top = `${-drop}px`; }
      if (S.phone) level(); else { ground0.style.width = `${S.view}px`; ground0.style.height = `${S.h + drop}px`; }
      return true;
    }
    drawnFor = key; drawnOn = S;
    if (S.phone) {
      drawPhone(canvas, PHONE_SKY.night.stops); drawPhone(dayCanvas, PHONE_SKY.day.stops);
      level();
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
    // the same sky, as it stands on the opening screen, behind Projects, About and the footer (Rishav, 2026-12-27: "the same gradient as it appears in the beginning with lighter blue on the right")
    copy(ground0);
    const row = Math.round((S.nav / 2 + drop) / tall * (H - 1)) * W * 4;
    bar = Array.from({ length: 17 }, (_, n) => { const i = row + Math.round(n / 16 * (W - 1)) * 4; return mix([...img.data.slice(i, i + 3)], SHADE, SHADE[3]); });
  }
  // (wide screens: the opening screen's sky, as a picture of its own)
  function copy(c) { c.width = canvas.width; c.height = canvas.height; c.style.width = `${S.view}px`; c.style.height = `${S.h + drop}px`; c.getContext('2d').drawImage(canvas, 0, 0); }
  // The opening screen's sky on a phone, all of it, as one gradient: behind Projects, About and the footer (Rishav, 2026-12-25: "the same gradient as it appeared in the
  // initial unscrolled state"). The same colours at the same heights as the canvas and .foot have there (see render())
  let painted = '';
  // Phones: what lies behind all, under the hero's foot and over the opening screen's lower sky, by night, by day and in the dusk between: each painted once, and only faded one over
  // the other as night turns to day. Painted anew in every colour between, they were the most a phone had to draw then: three screens of it, on every frame (2026-12-30)
  const tones = [field, below, ground].map((el) => ['night', 'day', 'dark'].map((n) => { const i = document.createElement('i'); i.className = `tone ${n}`; return i; })), show = (el, v) => { if (el.style.display !== v) el.style.display = v; }, fade = (el, v) => { v = String(v); if (el.style.opacity !== v) el.style.opacity = v; };
  [field, below, ground].forEach((el, i) => el.prepend(...tones[i]));
  function opening(day, dusk) {
    const u = 1080 / S.w, first = S.last - (S.h + drop) * u, high = Math.min(PHONE_SKY.night.stops[2][0], first + screenHigh() * u), marks = [first, ...PHONE_SKY.night.stops.map(([y]) => y).filter((y) => y > first && y < high), high];   // (in the hero's units: 60, where .foot takes over)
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
    opened: (v) => { opened = v; }, DEPTH, copy,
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
        tones.flat().forEach((t) => show(t, 'none')); rest.style.opacity = String(1 - ease(0.1, 0.42, q)); navShade.style.opacity = ''; return; }
      if (scene.style.backgroundImage) scene.style.backgroundImage = '';
      const l = light();
      dayCanvas.style.transform = canvas.style.transform; dayCanvas.style.opacity = String(l.day);
      // (below the horizon the sky darkens again, for the water; the opening screen, all sky, has colours of its own there, or a pale band shows across it.
      // They start from the sky's own colour, so nothing shows where they begin)
      ground.style.transform = canvas.style.transform; ground.style.opacity = String(1 - ease(0.02, 0.16, q));   // (gone by the time the hero's foot comes into sight, as its reflection has none of it)
      dusk.style.opacity = String(l.dusk); glow.style.opacity = String(Math.max(READY, l.glow)); glow.style.transform = `translateY(${((1 - ease(0, 0.25, q)) * sinks).toFixed(1)}px)`;   // (all but invisible, so they are ready)
      rest.style.opacity = '0'; navShade.style.opacity = String(l.day);
      // (what lies below turns with the sky, night's to day's, and goes dark with the land)
      const key = `${screenHigh()} ${S.h} ${S.last} ${S.w} ${S.view} ${drop}`;
      if (key !== painted) {
        painted = key;
        const ends = screenHigh() - S.h + 48, gone = screenHigh() * 0.6;   // (48: more than the page gives while the hero arrives)
        // under the reflection that colour goes on to the foot of the hero's screen, then melts away, and the sections' own sky (.field) is behind it
        const under = (c) => `linear-gradient(rgb(${c}) ${ends}px, ${Array.from({ length: 9 }, (_, n) => `rgb(${c} / ${(1 - ease(0, 1, (n + 1) / 9)).toFixed(3)}) ${Math.round(ends + (gone - 48) * (n + 1) / 9)}px`).join(', ')})`;
        const down = (stops) => `linear-gradient(${stops.map(([y, c]) => `rgb(${bytes(c).join(' ')}) ${((y - stops[0][0]) / (S.last - stops[0][0]) * 100).toFixed(2)}%`).join(', ')})`;
        [[opening(0, 0), opening(1, 0), '#000'], [under(SECTION[0].join(' ')), under(SECTION[1].join(' ')), under('0 0 0')], [down(PHONE_SKY.night.rest), down(PHONE_SKY.day.rest), '']].forEach((all, i) => all.forEach((paint, n) => { tones[i][n].style.background = paint; }));
        below.style.background = 'none';
      }
      // (still: only its own side's there, and nothing to add up. Turning: the day over the night, the dark over both. The sections' colour melts away at its foot, where the two would
      // add up to more than one: so the night goes from under the day as that is all but whole)
      tones.forEach(([night, day, dark], i) => {
        show(night, l.day < 1 ? '' : 'none'); show(day, l.still && !l.day ? 'none' : ''); show(dark, l.still || i === 2 ? 'none' : '');
        fade(night, i === 1 ? 1 - ease(0.6, 1, l.day) : 1); fade(day, l.day); fade(dark, l.dusk);
      });
      const shade = String(+(l.day * (1 - l.dusk)).toFixed(3)); if (foot.style.getPropertyValue('--day') !== shade) foot.style.setProperty('--day', shade);   // (how much shade the footer has behind its words, as that sky is pale at its foot)
      const base = `rgb(${SECTION[l.side].join(', ')})`; if (document.body.style.background !== base) document.body.style.background = base;   // (only seen where a phone lets the page be pulled past its end)
      if (l.still) { const c = `rgb(${bar[side].map(Math.round).join(', ')})`; if (theme.content !== c) theme.content = c; }   // (the phone's own bar: the nav bar's colour)
    },
  };
};
