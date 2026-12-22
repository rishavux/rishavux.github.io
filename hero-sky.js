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
  const LOW = [[0, '#02030A'], [0.11, '#060A20'], [0.21, '#10163F'], [0.3, '#2A2E68'], [0.37, '#675789'], [0.44, '#B07A8E'], [0.5, '#E09C88'], [0.56, '#F2C89A'], [0.62, '#EEDFC0'], [0.69, '#C6DCEC'], [0.78, '#8CBDEA'], [0.89, '#4F98E1'], [1, '#1F7AD6']];   // at the horizon
  const HIGH = [[0, '#02030A'], [0.11, '#060A20'], [0.21, '#0F153D'], [0.3, '#232A64'], [0.37, '#3F4488'], [0.44, '#6066AC'], [0.5, '#828AC8'], [0.56, '#9BACDD'], [0.62, '#A3C0EA'], [0.69, '#9AC7F1'], [0.78, '#7FB5E8'], [0.89, '#4B95E0'], [1, '#1F7AD6']];   // overhead
  const HORIZON = 318, REACH = 290, MIDDLE = 0.53, NARROW = 5.5, STRENGTH = 0.92, BELOW = 0.34, VIBRANCE = 1.15;
  const LOWER = 0.3;        // at rest, how much lower the sky sits (share of the screen's height)
  const RISE = 0.5;         // it is up by this share of the arrival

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

  // The hero's area (h): on a phone the whole screen, and twice its width (w), one half seen at a time (side 0: night, the left; 1: day, the right);
  // otherwise as wide as the screen and 16:9 of that tall (Rishav: 1280 × 720 looks right), though never so short the sky is squeezed, nor taller than the screen.
  // The hero stands in it full width, its foot on the area's foot; a short area lowers it a little (water only), to keep room under the nav bar.
  let S = {}, drop = 0, drawnFor = '', side = 0;
  try { side = localStorage.getItem('side') === 'day' ? 1 : 0; } catch {}
  function place() {
    const view = innerWidth, phone = view <= 760, w = phone ? view * 2 : view;
    const h = phone ? innerHeight : Math.min(innerHeight, Math.max(view * 9 / 16, view / 2.25 + 150)), css = getComputedStyle(document.documentElement), v = (n) => parseFloat(css.getPropertyValue(n));
    const height = w / 2.25, nav = v('--dock-top') * 2 + v('--photo-dock');
    const top = Math.min(Math.max(h - height, nav + 90 - height * 0.244), h - height * 0.95);
    S = { w, h, view, phone, height, top: Math.max(top, h - height), nav, peak: Math.max(top, h - height) + height * 0.244 };   // peak: where the highest summits reach
    return S;
  }
  function layout() {
    place();
    drop = Math.round(S.h * LOWER);
    const key = `${S.w}x${S.h}`;
    if (key === drawnFor) return;
    drawnFor = key;
    const u = S.w / 1080, foot = S.top + S.height, tall = foot + drop, units = tall / u, H = Math.round(Math.min(720, Math.max(180, units / 3)));
    canvas.width = W; canvas.height = H; canvas.style.width = `${S.w}px`;
    canvas.style.top = `${-drop}px`; canvas.style.height = `${tall}px`;
    // a screen taller than the hero has a taller glow
    const reach = Math.max(REACH, (S.top / u + HORIZON - 60) * 0.72);
    const img = x.createImageData(W, H); let o = 0, a = 5;
    const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let j = 0; j < H; j++) {
      const y = 540 - (1 - j / (H - 1)) * units, deep = 0.22 * Math.min(1, Math.max(0, 1 - (y - 60) / 480 / 0.55)), pale = 0.04 * Math.max(0, Math.min(1, ((y - 60) / 480 - 0.55) / 0.45));
      for (let i = 0; i < W; i++) {
        const off = i / (W - 1) - MIDDLE, up = (HORIZON - y) / reach;
        const t = up > 0 ? soft(up * (1 + NARROW * off * off * 4) + 0.02) * STRENGTH : soft((y - HORIZON) / (540 - HORIZON)) * BELOW;
        const [L, A, B] = low[i].map((c, k) => c + (high[i][k] - c) * t);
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
  }
  const shift = (q) => (1 - ease(0, RISE, q)) * drop;
  return {
    layout, place: () => S, shift,
    pan: () => (S.phone ? side * S.view : 0),
    side: (to) => { if (to !== undefined) { side = to; try { localStorage.setItem('side', to ? 'day' : 'night'); } catch {} } return side; },
    render(q) { canvas.style.transform = `translateY(${shift(q)}px)`; rest.style.opacity = String(1 - ease(0.1, 0.42, q)); },
  };
};
