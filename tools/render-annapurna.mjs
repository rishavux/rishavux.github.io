// Draws the opening screen's Annapurna range, and the hills below it, by day or by night. The skyline, the facets of rock and snow and the hills'
// shapes come from the migration hero (terrain.html); the colours, the light and the haze are painted here, pixel by pixel.
// Three pictures each time: the mountains with the far hill, and the two nearer hills (-mid, -near), which the page moves.
// Usage: node tools/render-annapurna.mjs http://localhost:<port>/terrain.html images/annapurna.webp
//        node tools/render-annapurna.mjs http://localhost:<port>/terrain.html images/annapurna-night.webp night
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, out, time = 'day'] = process.argv.slice(2);
const WEST = -280;   // the skyline is drawn from here: the hero trims its west off at 0
const [L, T, RIGHT, B] = [-77, 158, 507, 283];    // the part kept, in the hero's 1080 x 540 banner: Machapuchare in the exact middle
const SCALE = 4;                                  // pixels per banner pixel

// [in shade, in the light]. The light stands high on the right, where the page's sun and moon are.
const COLOURS = {
  day: {
    snow:  ['#E4EEFB', '#FFFFFF'],
    shade: ['#82A6DA', '#A6C1E8'],   // snow in shadow
    rock:  ['#557DBD', '#7496CB'],
    haze: '#B0CDEF', hazeHigh: 0, hazeLow: 0.66,
    hills: [
      { shade: '#6F9AD2', lit: '#8FB4E2', mist: '#A6C7EC', misty: 0.6 },
      { shade: '#5888C5', lit: '#7DA7D6', mist: '#94BAE3', misty: 0.58 },
      { shade: '#487DB6', lit: '#769FC9', mist: '#80ABD8', misty: 0.45 },
    ],
  },
  night: {
    snow:  ['#B4BCE2', '#DCE2FA'],
    shade: ['#5A629C', '#757EB6'],
    rock:  ['#2E3468', '#424A82'],
    haze: '#4A4A84', hazeHigh: 0, hazeLow: 0.66,
    hills: [
      { shade: '#272A5A', lit: '#3D4076', mist: '#46477E', misty: 0.6 },
      { shade: '#1B1F48', lit: '#30356A', mist: '#353968', misty: 0.55 },
      { shade: '#0E1230', lit: '#222852', mist: '#20254C', misty: 0.35 },
    ],
  },
}[time];

// The hero's three hill ridges (midhills.js), far to near, stretched to the same width: the banner y of each one's middle
// height, and how much of its rise and fall is kept.
const HILLS = [{ y: 215.5, swell: 0.9 }, { y: 237.5, swell: 0.85 }, { y: 259.5, swell: 0.8 }];
const UNEVEN = 1.5;   // how uneven their slopes are between the summits and saddles (banner px)

// Runs in the page. map: a picture of the range in the hero's three tones (black rock, grey shaded snow, white snow); hills: the three ridges' lines, in picture px.
async function paint(map, hills, C) {
  const img = new Image(); img.src = map; await img.decode();
  const W = img.width, H = img.height, N = W * H;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const src = g.getImageData(0, 0, W, H).data, outPx = g.createImageData(W, H), o = outPx.data;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // smooth noise, 0 to 1, and its ridged form, sharp along the crests
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 974634211); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const ridge = (x, y, s) => 1 - Math.abs(2 * noise(x, y, s) - 1);
  // spurs and gullies: two families of sharp ridges, leaning either way down the slope, the higher one winning, so they branch
  const flat = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const crest = (x, y, s) => 1 - Math.abs(2 * flat(x, y, s) - 1);
  const spurs = (u, d, size, s, fan = 0.62) => Math.max(crest((u - d * fan) / size, d / (size * 2.6), s), crest((u + d * fan) / size + 40, d / (size * 2.6), s + 1));
  const rough = (x, y, size, s) => (noise(x / size, y / size, s) - 0.5) + (noise(x / size * 2.2, y / size * 2.2, s + 1) - 0.5) * 0.5 + (noise(x / size * 4.7, y / size * 4.7, s + 2) - 0.5) * 0.25;
  const blur = (a, r) => { const t = new Float32Array(N), z = new Float32Array(N), w = 2 * r + 1; for (let pass = 0; pass < 2; pass++) { const f = pass ? z : a; for (let y = 0; y < H; y++) { let q = 0; for (let x = -r; x <= r; x++) q += f[y * W + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { t[y * W + x] = q / w; q += f[y * W + Math.min(W - 1, x + r + 1)] - f[y * W + Math.max(0, x - r)]; } } for (let x = 0; x < W; x++) { let q = 0; for (let y = -r; y <= r; y++) q += t[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { z[y * W + x] = q / w; q += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } } } return z; };
  // how steeply a line falls to the right, smoothed: gullies lean the way their slope does
  const leaning = (line, r) => line.map((_, x) => { let q = 0, n = 0; for (let k = -r; k <= r; k += 4) { const a = line[clamp(x + k - 6, 0, W - 1)], b = line[clamp(x + k + 6, 0, W - 1)], w = 1 - Math.abs(k) / (r + 1); q += ((b - a) / 12) * w; n += w; } return q / n; });

  /* ── the mountains ── */
  const top = new Float32Array(W).fill(H), tone = new Float32Array(N);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (src[(y * W + x) * 4 + 3] > 127) { top[x] = y; break; }
  for (let i = 0; i < N; i++) tone[i] = src[i * 4] / 255;
  // at the crest the tone just below carries on to the edge, so no fringe shows there
  for (let x = 0; x < W; x++) for (let y = 0, t = Math.min(H - 1, Math.ceil(top[x]) + 3); y < t; y++) tone[y * W + x] = tone[t * W + x];
  // and the snow beside it reaches right up to the edge, where the hero leaves a thin dark line
  const drawn = tone.slice();
  for (let x = 0; x < W; x++) for (let y = Math.max(0, Math.floor(top[x]) - 3); y < Math.min(H, top[x] + 10); y++) {
    const q = Math.round(6 * (1 - clamp((y - top[x]) / 10))); let m = 0;
    for (let j = -q; j <= q; j++) for (let k = -q; k <= q; k++) if (j * j + k * k <= q * q) m = Math.max(m, drawn[clamp(y + j, 0, H - 1) * W + clamp(x + k, 0, W - 1)]);
    tone[y * W + x] = m;
  }
  const lean = leaning([...top], 44); let h = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.max(0, y - top[x]), u = x - lean[x] * d * 0.55 + rough(x, y, 34, 1) * 26, v = d + rough(x, y, 30, 4) * 22;
    h[y * W + x] = spurs(u, v, 74, 3) + spurs(u, v, 33, 5) * 0.3;
  }
  h = blur(h, 2);
  const snowy = blur(tone.map((v) => clamp(v * 2 - 1)), 16);   // how much snow the hero has nearby
  const at = (f, x, y) => f[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
  const sun = (f, x, y, r) => (at(f, x - r, y) - at(f, x + r, y)) + 0.55 * (at(f, x, y + r) - at(f, x, y - r));
  const c = Object.fromEntries(['snow', 'shade', 'rock'].map((k) => [k, C[k].map(rgb)])), haze = rgb(C.haze);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = src[i * 4 + 3]; if (!a) continue;
    // the hero's facets, crisp as drawn; the light only shifts each tone a little, face by face and spur by spur
    const lit = clamp(0.55 + clamp(lean[x] * 0.5, -0.35, 0.35) + sun(h, x, y, 6) * 0.9), drawn = tone[i] * 2;
    // below the snow, where the hero scatters patches: shadow on the side of each spur away from the light, paler on the other
    const slope = clamp(1 - Math.abs(drawn - 1) * 3) * step(14, 60, y - top[x]), side = sun(h, x, y, 5);
    let t = drawn + slope * (step(0.07, 0.13, side) * 0.4 - step(0.05, 0.11, -side) * 0.42);
    // more snow than the hero has: it runs on down the spurs in tongues, longest on their sunny side, thinning toward the foot
    const bare = clamp((drawn - 0.6) * 3), lies = 0.2 + snowy[i] * 0.85 + clamp(side, -0.22, 0.22) * 1.5 + rough(x, y * 0.7, 26, 14) * 0.3 - step(150, 300, y) * 0.22;
    t = t + (2 - t) * bare * step(0.4, 0.45, lies);
    // and it has form: pale blue on the side of each spur away from the light
    t -= clamp(t - 1) * (step(0.04, 0.1, -side) * 0.3 + step(0.1, 0.2, -side) * 0.2);
    const [rock, shade, snow] = [c.rock, c.shade, c.snow].map((q) => mix(q[0], q[1], lit));
    let p = t < 1 ? mix(rock, shade, t) : mix(shade, snow, t - 1);
    p = mix(p, haze, C.hazeHigh + (C.hazeLow - C.hazeHigh) * step(105, 265, y));
    o[i * 4] = p[0]; o[i * 4 + 1] = p[1]; o[i * 4 + 2] = p[2]; o[i * 4 + 3] = a;
  }

  /* ── the hills: wooded spurs, finer and bluer with distance, mist in the valleys between ── */
  const blend = (v, k) => v * v * (3 - 2 * v) * k;   // rounder than the rock
  const layers = [], keep = () => { g.putImageData(outPx, 0, 0); layers.push(cv.toDataURL('image/webp', 0.84)); o.fill(0); };
  hills.forEach((line, n) => {
    const H3 = C.hills[n], shade = rgb(H3.shade), light = rgb(H3.lit), mist = rgb(H3.mist), close = n / 2, slope = leaning(line, 60), f = new Float32Array(N), size = 0.75 + close * 0.6;
    for (let x = 0; x < W; x++) for (let y = Math.max(0, Math.floor(line[x]) - 8); y < H; y++) {
      const d = Math.max(0, y - line[x]), u = x - slope[x] * d * 1.2 + rough(x, y, 60, 20 + n) * 46, v = d + rough(x, y, 50, 24 + n) * 30;
      f[y * W + x] = blend(spurs(u, v, 150 * size, 30 + n * 2, 0.8), 0.9) + blend(spurs(u, v, 62 * size, 40 + n * 2, 0.8), 0.4) + rough(x, y, 16 * size, 50 + n) * 0.14;
    }
    for (let x = 0; x < W; x++) {
      const trees = (noise(x / (2.6 + close * 1.6), 7, 60 + n) - 0.5) * (0.5 + close * 1.3);   // the treetops along the crest
      for (let y = Math.max(0, Math.floor(line[x]) - 4); y < H; y++) {
        const i = y * W + x, d = y - line[x] + trees, a = clamp(d + 0.5); if (!a) continue;
        const t = 2 + close * 1.6, wood = (noise(x / t, y / (t * 0.8), 70 + n) - 0.5) * (0.05 + close * 0.08) + (noise(x / (t * 2.6), y / (t * 2), 80 + n) - 0.5) * 0.06;
        const field = rough(x, y * 1.7, 120, 90 + n) * 0.12;   // drier and greener stretches
        const lit = clamp(0.42 + clamp(slope[x] * 0.5, -0.14, 0.14) + sun(f, x, y, 9) * 0.65 + wood + field);
        let p = mix(shade, light, lit);
        p = mix(p, mist, H3.misty * step(4, 100 + close * 70, d + (noise(x / 80, y / 30, 95 + n) - 0.5) * 34));
        const under = [o[i * 4], o[i * 4 + 1], o[i * 4 + 2]], ua = o[i * 4 + 3]; p = ua ? mix(under, p, a) : p;
        o[i * 4] = p[0]; o[i * 4 + 1] = p[1]; o[i * 4 + 2] = p[2]; o[i * 4 + 3] = Math.max(ua, a * 255);
      }
    }
    keep();   // the mountains with the far hill, then each nearer hill on its own
  });
  return layers;
}

const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), 'annapurna-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let ws;
  for (let i = 0; i < 75 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(200); }
  const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
  let id = 0; const wait = new Map();
  sock.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); sock.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 540, deviceScaleFactor: SCALE, mobile: false });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const load = async (address) => {
    await send('Page.navigate', { url: address });
    const ready = await run(`new Promise((done) => { const t0 = Date.now(); (function tick() {
      const h = document.getElementById('hero');
      if (window.RELIGHT_REPORT && h && !h.classList.contains('is-building') && document.getElementById('sf-skyline-baked') && !document.getElementById('sf-skyline')) done(true);
      else if (Date.now() - t0 > 60000) done(false); else setTimeout(tick, 100); })(); })`);
    if (!ready) throw new Error('the hero never finished drawing');
  };
  await load(url);
  const step = 659 / (await run('ANNAPURNA_SKYLINE.y.length') - 1 - 330);   // banner px per point of the skyline
  await load(`${url}?range.trimStart=0&range.start=${-330 * step}`);
  await run(`(async () => {
    document.head.insertAdjacentHTML('beforeend', '<style>html,body{margin:0!important;padding:0!important;overflow:hidden;background:transparent!important}.hero{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;border-radius:0!important;background:none!important}.hero .scene{transition:none!important}</style>');
    // only the range, without the hero's fades and night shading
    const range = document.getElementById('annapurna'), hero = document.getElementById('hero');
    (function prune(el) { for (const c of [...el.children]) { if (c === range || c.tagName === 'defs') continue; if (c.contains(range)) prune(c); else if (c.querySelector('filter, mask, clipPath, linearGradient, radialGradient, pattern, symbol')) c.style.visibility = 'hidden'; else c.style.display = 'none'; } })(hero);
    range.removeAttribute('mask'); range.removeAttribute('clip-path');
    // the hero's moonlight, night shading and sunrise come off; what is left is drawn as a map of its three tones: rock, shaded snow, snow
    const faces = range.querySelector('[clip-path="url(#range-shape)"]');
    for (const el of [...faces.children, ...range.querySelectorAll('rect')]) if (el.tagName === 'rect' && !el.closest('mask') || /^url\\(#sun-/.test(el.getAttribute('fill'))) el.remove();
    // in drawing order (mountains.js)
    const order = ['shade', 'shade', 'shade', 'shade', 'snow', 'rock', 'snow', 'farHills', 'nearHills'];
    if (faces.children.length !== order.length) throw new Error('the hero\\'s range has changed: ' + faces.children.length + ' layers');
    [...faces.children].forEach((el, i) => { el.style.fill = { snow: '#ffffff', shade: '#808080', rock: '#000000' }[order[i]] || '#000000'; if (/Hills/.test(order[i])) el.remove(); el.removeAttribute('filter'); el.removeAttribute('opacity'); });
    // no outline: the moonlit crest line and the dark rock under everything come off
    for (const el of range.querySelectorAll('path')) if (!faces.contains(el) && !el.closest('defs, mask, clipPath')) el.remove();
    for (const el of document.querySelectorAll('#scene mask, #scene mask rect, #scene filter, #annapurna rect')) if (el.getAttribute('x') === '0' && el.getAttribute('width') === '1080') { el.setAttribute('x', -500); el.setAttribute('width', 2080); }
    document.getElementById('scene').setAttribute('viewBox', '${WEST} 0 1080 540');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
  // the hills' lines, one height per pixel across
  const lines = await run(`(() => {
    const hills = ${JSON.stringify(HILLS)}, lines = [MIDHILLS.skyline, ...MIDHILLS.nearer.map((n) => n.skyline)];
    let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    return hills.map((h, i) => {
      const s = lines[i], x0 = s[0][0], x1 = s.at(-1)[0], mean = s.reduce((a, p) => a + p[1], 0) / s.length;
      const q = s.map(([x, y]) => [${L - 4} + (x - x0) / (x1 - x0) * ${RIGHT - L + 8}, h.y + (y - mean) * h.swell]);
      // uneven slopes between them: the summits and saddles stay where they are
      const p = q.flatMap((a, n) => { const b = q[n + 1]; return b ? [a, ...[0.2, 0.4, 0.6, 0.8].map((t) => [a[0] + (b[0] - a[0]) * (t + rnd() * 0.12), a[1] + (b[1] - a[1]) * t + rnd() * ${UNEVEN}])] : [a]; });
      const slope = p.map((b, n) => { const a = p[Math.max(0, n - 1)], c = p[Math.min(p.length - 1, n + 1)]; return (c[1] - a[1]) / (c[0] - a[0]); }), ys = [];
      for (let px = 0, n = 0; px < ${(RIGHT - L) * SCALE}; px++) {
        const x = ${L} + px / ${SCALE}; while (n < p.length - 2 && p[n + 1][0] < x) n++;
        const [x0, y0] = p[n], [x1, y1] = p[n + 1], w = x1 - x0, t = (x - x0) / w;
        ys.push(((2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * w * slope[n] + (3 * t * t - 2 * t ** 3) * y1 + (t ** 3 - t * t) * w * slope[n + 1] - ${T}) * ${SCALE});
      }
      return ys;
    });
  })()`);
  const map = await send('Page.captureScreenshot', { format: 'png', clip: { x: L - WEST, y: T, width: RIGHT - L, height: B - T, scale: 1 } });
  const done = await run(`(${paint})('data:image/png;base64,${map.result.data}', ${JSON.stringify(lines)}, ${JSON.stringify(COLOURS)})`);
  ['', '-mid', '-near'].forEach((part, i) => {
    const buf = Buffer.from(done[i].split(',')[1], 'base64'), file = out.replace('.webp', part + '.webp'); writeFileSync(file, buf);
    console.log(file, `${(RIGHT - L) * SCALE} x ${(B - T) * SCALE}`, Math.round(buf.length / 1024) + ' KB');
  });
  sock.close();
} finally { chrome.kill(); await sleep(500); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
