// Renders the migration hero (terrain.html) into see-through picture layers for the portfolio.
// Usage: node render-hero-layers.mjs <hero url> <out folder> [pixel ratio]   (2 into images/hero, 1 into images/hero/small for phones)
//        node render-hero-layers.mjs <hero url> images/hero <1|2|3> land   (the finished hero without its sky, sun, moon and stars: land-1080, -2160, -3240.webp)
//        (with SIDE=night or SIDE=day, below, and 3: land-large.webp, that side at three times the size, for upright tablets)
//        node render-hero-layers.mjs <hero url> images/hero 1 ambient   (ambient.json: the pieces the page draws and moves itself, as SVG, placed like the
//        layers; the finished hero is drawn without them. The pyre (glow, smoke, platform, flames, wood, sparks), the Bay Bridge's
//        lanes and the ferry.) Since 2026-12-21 the layers and land are rendered with the ferry left out, which
//        the page sails itself: give them <hero url>?ferry.hidden=1; the ambient export needs the plain url.
//        (FOOT=40 before that, without SIDE: the bridge's road as far down as the phones' pictures show it, `trafficDeep`, put into the same file)
//        node render-hero-layers.mjs <hero url>?ferry.hidden=1 images/hero 3 bridge   (bridge.webp: the Bay Bridge's near tower, road and cables, for the ferry to pass behind:
//        FERRY_BOX and BRIDGE in hero-options.js. The second tower is left out: the ferry passes in front of it)
//        node render-hero-layers.mjs <hero url>?ferry.hidden=1 <out folder> <2|1> context   (run after the layers, into the same folder: the
//        landmarks again, made in context. Rishav 2026-12-21: the lights, shadows, reflections and the middle's haze settled late and
//        awkwardly, at the very end, when the finished hero came in. Each layer is rendered alone, with the others hidden, so the water
//        had no reflection of the city in it, Kathmandu no lamps nor fire on the river (the finished hero brought them), and the haze
//        over the landmarks came out differently. Now the landmarks (Twin Peaks, the city, Swayambhu, Kathmandu: they come in together,
//        last) are what the finished hero is over the layers under them, as the page will stack them, after compression: they bring
//        their reflections, their lights and the haze over them, and stacked, all of it is the finished hero (nothing left to change at
//        the end). The layers before them are kept as they are: made in context, each showed things to come before they came (the
//        lamps' light on the hills, a roof's shadow on the water). The haze goes under the landmarks now (hero-options.js). Same pixel
//        ratio as the layers; the screen as land is made, without the graphics card.)
// The sky, sun, moon and stars are drawn by the page itself (hero-sky.js, hero-options.js).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Phones have pictures of their own, all night or all day (phone-side.mjs): put SIDE=night or SIDE=day before any of the above, with
// images/hero/phone/night or …/day as the folder (tools/render-phone.sh does them all). Each keeps only its own half, as far as a phone shows.
import { dressPage, PHONE_QUERY } from './phone-side.mjs';
const SIDE = process.env.SIDE || '';
const OWN = { night: ['annapurna', 'hills1', 'hills2', 'hills3', 'water', 'swayambhu', 'night'], day: ['shasta', 'diablo', 'yosemite', 'water', 'fog', 'peaks', 'bay'] }[SIDE];
const CLIP = { night: 'linear-gradient(to right, #000 46%, transparent 46%)', day: 'linear-gradient(to right, transparent 54%, #000 54%)' }[SIDE] || '';
const ours = (list) => (OWN ? list.filter((n) => OWN.includes(n)) : list);
const [asked, out, dpr = '2', want, quality = 86] = process.argv.slice(2), deep = process.env.FOOT ? `${asked}${asked.includes('?') ? '&' : '?'}foot=${process.env.FOOT}` : asked, url = SIDE ? `${deep}${deep.includes('?') ? '&' : '?'}${PHONE_QUERY}` : deep;   // (quality: the landmarks', made in context)
mkdirSync(out, { recursive: true });
const UNDER = +process.env.FOOT || 12;   // (how far under y 540 the picture goes, in the hero's units; phones' and upright tablets' go further: tools/render-phone.sh, and DEEP in hero-sky.js)
const H = 480 + UNDER;   // 540 minus the 60-unit sky crop plus the 12-unit waterfront extension. Keep divisible by BANDS.
const profile = mkdtempSync(join(tmpdir(), 'hero-'));
// (each browser gets a free port from the system and writes it into its own folder: a random one could be another run's, and then both drew in the same page)
const port = () => { try { return readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { return 1; } };
// (drawn without the graphics card, which runs out of room at 3x and silently leaves Alcatraz, the ferry and the shore out; and the pieces the same way:
// drawn with it they were a shade crisper and half a point off, so the snow and the rock settled as the finished hero took their place, 2026-12-22)
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let ws;
  for (let i = 0; i < 75 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port()}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(200); }
  const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
  let id = 0; const wait = new Map(), handlers = {};
  sock.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method) handlers[d.method]?.(d.params); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); sock.send(JSON.stringify({ id: n, method, params })); });
  const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send('Page.enable');
  if (SIDE) await dressPage(send, (n, f) => (handlers[n] = f), SIDE);
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: H, deviceScaleFactor: +dpr, mobile: false });
  const settle = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`;
  const load = async (address) => {
  await send('Page.navigate', { url: address });
  const ready = await run(`new Promise((done) => { const t0 = Date.now(); (function tick() {
    const h = document.getElementById('hero');
    if (window.RELIGHT_REPORT && h && !h.classList.contains('is-building')) done('ready');
    else if (Date.now() - t0 > 60000) done('timed out'); else setTimeout(tick, 100); })(); })`);
  console.log(ready); if (ready !== 'ready') throw new Error('the hero never finished drawing');
  await sleep(1000);   // the last paint
  console.log(await run(`(() => {
    document.querySelector('.hero .plane')?.remove();   // (the page flies it itself: images/hero/plane.svg)
    document.getElementById('water-river-crests')?.remove();   // (the Bagmati's ripples: the page draws them itself, drifting left: river() in hero-options.js)
    document.head.insertAdjacentHTML('beforeend', '<style>html,body{margin:0!important;padding:0!important;overflow:hidden;background:transparent!important}.hero{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;max-width:none!important;border-radius:0!important}.hero .scene,.hero .baked{transition:none!important}</style>');
    const own = { annapurna: 'annapurna', shasta: 'shasta', 'tunnel-view': 'yosemite', 'diablo-back-haze': 'diablo', diablo: 'diablo',
      'shasta-airlight': 'shasta', 'far-mist': 'shasta', 'yosemite-airlight': 'yosemite', 'near-mist': 'yosemite',   // (the air between the mountains, each with the one it lies over; 2026-12-25)
      fog: 'fog', 'fog-veil': 'fog', water: 'water' };
    const night = ['kopan','swayambhunath','boudhanath','boudhanath-fade','ghantaghar','pashupatinath','kaal-bhairav','dharahara','indrapur','pyre-layer'];
    const heavens = ['stars', 'moon-halo', 'moon', 'sun-halo', 'sun'];
    const parts = [];
    const add = (el, layer) => parts.push([el, layer]);
    for (const el of document.querySelectorAll('#hero > *')) {
      if (el.id === 'scene' || el.tagName === 'SCRIPT') continue;
      const key = el.id || [...el.classList].find((c) => c !== 'layer');
      add(el, heavens.includes(key) ? 'heavens' : key === 'sky' || key === 'sky-depth' ? 'sky' : night.includes(key) ? 'night' : 'none');
    }
    const place = (el, side) => {
      const id = el.id || '';
      if (el.querySelector?.(':scope > #annapurna')) return add(el, 'annapurna');
      if (id === 'mid-hills') {   // three ridges: the far one with its haze, then each nearer one with the mist before it
        let ridge = 1;
        for (const c of el.firstElementChild.children) {
          if (c.getAttribute('filter') === 'url(#midhills-mist)') ridge++;
          add(c, 'hills' + ridge);
        }
        return;
      }
      add(el, id === 'middle-haze' ? 'haze' : own[id] || (id === 'swayambhunath' ? 'swayambhu' : el.tagName === 'use' ? 'fog' : night.includes(id) ? 'night' : side ? (side === 'night' ? 'night' : 'bay') : 'finish'));
    };
    // (groups that only carry a filter, a mask or a side's scale are walked through; their children are the pieces)
    const wrapper = (el) => ['vivid-world', 'lit-world', 'water-gap-wrap', 'east-melt-wrap'].includes(el.id) || el.id.endsWith('-light') || el.id.endsWith('-fading') || el.classList.contains('side-night') || el.classList.contains('side-day');
    const walk = (el, side) => {
      // Twin Peaks with its tower rises by itself; the low blocks at its foot come with the city
      if (el.id === 'twin-peaks') return [...el.children].forEach((c) => add(c, c.id === 'south-blocks' ? 'bay' : 'peaks'));
      if (!wrapper(el)) return el.querySelector(':scope > #pacific') ? add(el, 'water') : el.id === 'swayambhunath-cut' ? add(el, 'swayambhu') : place(el, side);
      const s = el.classList.contains('side-night') ? 'night' : el.classList.contains('side-day') ? 'day' : side;
      [...el.children].forEach((c) => walk(c, s));
    };
    [...document.getElementById('world').children].forEach((c) => walk(c, null));
    // (what stands on the bank, upside down in the river: with the landmarks, or the fire shone in the water before there was one, 2026-12-25)
    const mirror = document.getElementById('water-river-mirror'); if (mirror) add(mirror, 'finish');
    window.parts = parts;
    const was = window.wasSeen = new Map(parts.map(([el]) => [el, el.style.opacity]));
    // (what is hidden, by being see-through, keeps its place, but for the sky and what is in it, left out of the finished hero too: with it gone, Chrome drew the groups' filters
    // in other boxes, and every piece came out a part of a point off the finished hero and a shade crisper, so the snow and the rock settled at the end)
    const away = ([el, l]) => ['sky', 'heavens', 'none'].includes(l) || el.id === 'pyre-layer';
    window.only = (layers) => parts.forEach((q) => { const [el, l] = q, on = layers.includes(l); el.style.display = on || !away(q) ? '' : 'none'; el.style.opacity = on ? was.get(el) ?? '' : 0; });
    return parts.map(([el, l]) => l + ': ' + (el.id || el.className.baseVal || el.className || el.tagName)).join('\\n');
  })()`));
  };
  // the hero with no lamp lit and no fire burning: for the hills, which come long before the lamps and the pyre do
  const unlit = `${url}${url.includes('?') ? '&' : '?'}lights.hidden=1&lightPyre.y=-900`;
  await load(want === 'context' ? unlit : url);
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const ranges = ['annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'yosemite', 'diablo', 'fog'];
  // ends the whole hero hides (in the middle's haze, behind Boudhanath), softened so each layer can stand alone
  // (the river's top edge too, which the steps hide in the finished hero: until they came, it was a hard line across the screen, Rishav, 2026-12-24. The
  // landmarks bring the true edge with them. On a wide screen only on the left: past the middle, `water` is the Pacific and the Bay)
  const LOW = 16;   // (how much lower Kathmandu and its river stand since 2026-12-26: SIDES.lower in ../migration-hero/sides.js)
  const RIVER = `linear-gradient(to bottom, ${[['#000', 400], ['rgb(0 0 0 / .5)', 424], ['transparent', 445], ['rgb(0 0 0 / .05)', 450], ['rgb(0 0 0 / .2)', 456], ['rgb(0 0 0 / .5)', 463], ['rgb(0 0 0 / .8)', 470], ['#000', 478]].map(([c, y]) => `${c} ${y + LOW}px`).join(', ')})`;
  const river = { night: { water: RIVER }, day: {} }[SIDE] || { water: `${RIVER}, linear-gradient(to right, transparent 400px, #000 560px)` };
  // (Diablo's too until 2026-12-25; it stands in front of Yosemite now, with a right end of its own)
  const fade = SIDE === 'day' ? {} : { fog: 'linear-gradient(to right, transparent 49%, #000 64%)', swayambhu: 'linear-gradient(to right, #000 27%, transparent 34%)' };
  Object.assign(fade, river);
  // (and the hills' foot on a wide screen, where the sky under it is paler than they are: each fades out softly, but the three together ended in a level edge over the river)
  const DOWN = 13;   // (how much lower the foothills stand since they came down a tad, 2026-12-30: LOWER.hills in ../migration-hero/mountains.js, times the sides' scale)
  const FOOT = `linear-gradient(to bottom, ${[['#000', 285], ['rgb(0 0 0 / .93)', 305], ['rgb(0 0 0 / .8)', 325], ['rgb(0 0 0 / .68)', 345], ['rgb(0 0 0 / .58)', 360], ['rgb(0 0 0 / .5)', 375], ['rgb(0 0 0 / .4)', 390], ['rgb(0 0 0 / .2)', 402], ['transparent', 413]].map(([c, y]) => `${c} ${y + DOWN}px`).join(', ')})`;
  if (!SIDE) Object.assign(fade, { hills1: FOOT, hills2: FOOT, hills3: FOOT });
  const boxes = [];
  let total = 0;
  // saves what is showing, trimmed; x0: the banner x at the picture's left edge
  const snap = async (file, quality, x0 = 0, trim = true) => {
    let box = [0, 0, 1080, H];
    if (trim) {
      const png = (await send('Page.captureScreenshot', { format: 'png' })).result.data;
      box = await run(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${png}'; await i.decode();
        const c = document.createElement('canvas'); c.width = 1080; c.height = ${H}; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1080, ${H});
        const d = x.getImageData(0, 0, 1080, ${H}).data; let l = 1080, t = ${H}, r = 0, b = 0;
        for (let y = 0; y < ${H}; y++) for (let X = 0; X < 1080; X++) if (d[(y * 1080 + X) * 4 + 3] > 1) { if (X < l) l = X; if (X > r) r = X; if (y < t) t = y; if (y > b) b = y; }
        return [Math.max(0, l - 2), Math.max(0, t - 2), Math.min(1080, r + 3), Math.min(${H}, b + 3)]; })()`);
    }
    const [l, t, r, b] = box, pct = (v, of) => +(v / of * 100).toFixed(3) + '%';
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality, clip: { x: l, y: t, width: r - l, height: b - t, scale: 1 } });
    const buf = Buffer.from(shot.result.data, 'base64'); writeFileSync(join(out, `${file}.webp`), buf); total += buf.length;
    boxes.push([file, `left:${pct(l + x0, 1080)};top:${pct(t, H)};width:${pct(r - l, 1080)};height:${pct(b - t, H)}`]);
    console.log(file, Math.round(buf.length / 1024) + ' KB', boxes.at(-1)[1]);
  };
  const mask = (css) => run(`{ const h = document.getElementById('hero').style; h.maskImage = ${JSON.stringify([CLIP, css].filter(Boolean).join(', '))}; h.maskComposite = ${JSON.stringify(CLIP ? 'intersect, add' : 'add')}; } ${settle}`);
  if (SIDE) await mask('');
  if (want === 'ambient') {
    const pieces = await run(`(() => {
      const L = document.getElementById('pyre-layer'), g = L.querySelector(':scope > g'), inv = L.getScreenCTM().inverse();
      const pct = (v, of) => +(v / of * 100).toFixed(3) + '%', n = (v) => +v.toFixed(2);
      const defsFor = (markup) => [...new Set([...markup.matchAll(/url\\(#([^)]+)\\)/g)].map((m) => m[1]))].map((id) => L.querySelector('#' + CSS.escape(id))?.outerHTML || '').join('');
      const piece = (els, markup, pad) => {
        let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
        for (const e of els) { const q = e.getBoundingClientRect(); if (!q.width && !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
        l -= pad; t -= pad; r += pad; b += pad;
        const at = (x, y) => { const p = L.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(inv); }, a = at(l, t), c = at(r, b);
        // (inside every group it sits in, each with its own transform, up to the layer)
        let svg = markup; for (let a = els[0].parentNode; a && a !== L; a = a.parentNode) svg = '<g transform="' + (a.getAttribute('transform') || '') + '">' + svg + '</g>';
        return { box: 'left:' + pct(l, 1080) + ';top:' + pct(t, ${H}) + ';width:' + pct(r - l, 1080) + ';height:' + pct(b - t, ${H}), viewBox: [a.x, a.y, c.x - a.x, c.y - a.y].map(n).join(' '), svg: '<defs>' + defsFor(svg) + '</defs>' + svg };
      };
      const glow = g.querySelector('[data-part=glow]'), smoke = g.querySelector('[data-part=smoke]'), sparks = [...g.querySelectorAll('[data-part=spark]')];
      // the fire in three: what is behind the flames (the platform, the fire's own light), the flames, and what is in front of them (the wood)
      const flames = [...g.querySelectorAll('[data-part=flame]')], kids = [...flames[0].parentNode.children];
      const first = kids.indexOf(flames[0]), last = kids.indexOf(flames.at(-1)), plain = (e) => !e.hasAttribute('data-part');
      const base = kids.slice(0, first).filter(plain), front = kids.slice(last + 1).filter(plain);
      const html = (list) => list.map((e) => e.outerHTML).join('');
      const traffic = (() => {
        // the Bay Bridge's lanes, for the tiny cars: where a car is (in % of the picture), how big (perspective), and where the
        // towers' solid parts (the near legs, the top boxes) stand in front of the road, hiding it
        const R = window.BAY_ROAD; if (!R) return null;
        const svg = R.g.ownerSVGElement, ctm = R.g.getScreenCTM(), k = Math.hypot(ctm.a, ctm.b);
        const cap = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(ctm); };
        const kids = [...R.g.children], mark = kids.findIndex((e) => e.getAttribute('data-part') === 'over-road');
        const solid = kids.slice(mark + 1).flatMap((e) => [e, ...e.querySelectorAll('*')]).filter((e) => {
          if (!e.isPointInFill || !e.getAttribute('fill') || e.getAttribute('fill') === 'none' || +(e.getAttribute('opacity') ?? 1) < 0.8) return false;
          const b = e.getBBox(); return b.width * b.height > 20;
        });
        const behind = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return solid.some((e) => e.isPointInFill(p)); };
        // the top deck is one way, all five lanes toward San Francisco, as on the real bridge (Rishav, 2026-12-26; it had two each way)
        const LANES = [-0.8, -0.4, 0, 0.4, 0.8].map((v) => v * R.halfWidth), h = R.top + 0.4;
        // (as far as the road shows: they come in over the last few metres before the picture's foot, not over what lies below it)
        let end = R.end; while (end > R.start && LANES.some((v) => cap(...R.at(end, v, h)).y > ${H} + 1)) end -= 2;
        const span = end - R.start, wMax = R.w(end);
        const a0 = R.at(end, 0, h), a1 = R.at(end - 1, 0, h), c0 = cap(...a0), c1 = cap(...a1), b1 = cap(...R.at(end, 1, h));
        const car = { len: +(4.6 * Math.hypot(c0.x - c1.x, c0.y - c1.y) / 1080 * 100).toFixed(4), wid: +(1.9 * Math.hypot(b1.x - c0.x, b1.y - c0.y) / 1080 * 100).toFixed(4), angle: +(Math.atan2(c0.y - c1.y, c0.x - c1.x) * 180 / Math.PI).toFixed(2), across: +(Math.atan2(b1.y - c0.y, b1.x - c0.x) * 180 / Math.PI).toFixed(2) };   // (its length along the road, its width across it, and those two directions on the picture)
        const lanes = LANES.map((v) => {
          // where the lane is hidden: dense samples, then the edges of each hidden stretch
          const hid = [];
          for (let i = 0, was = false, from = 0; i <= 600; i++) {
            const u = R.start + (span * i) / 600, now = behind(...R.at(u, v, h));
            if (now && !was) from = u; if (!now && was && u - from > 5) hid.push([from, u]); was = now;
          }
          const fade = 5, near = 16, far = R.start + span * 0.04, us = new Set([end - near]);
          for (let i = 0; i <= 20; i++) us.add(R.start + (span * i) / 20);
          hid.forEach(([a, b]) => [a - fade, a, b, b + fade].forEach((u) => us.add(Math.min(end, Math.max(R.start, u)))));
          us.add(far);
          const shown = (u) => Math.min(1, (u - R.start) / (far - R.start), (end - u) / near, ...hid.map(([a, b]) => (u <= a - fade || u >= b + fade) ? 1 : u < a ? (a - u) / fade : u > b ? (u - b) / fade : 0));
          const keys = [...us].sort((x, y) => x - y).map((u) => { const c = cap(...R.at(u, v, h)); return [+((end - u) / span).toFixed(4), +(c.x / 1080 * 100).toFixed(3), +(c.y / ${H} * 100).toFixed(3), +(R.w(u) / wMax).toFixed(3), +shown(u).toFixed(2)]; });
          keys.reverse();   // (from us, off toward the city)
          return { keys, hidden: hid.length };
        });
        return { car, lanes, metres: Math.round(span) };
      })();
      const ferry = (() => {
        // the ferry, for the page to sail round Alcatraz: the boat alone (its wake is drawn by the page, so that it can trail
        // round the turns), wrapped in the groups it sits in with their transforms and colour filters, as it is drawn here;
        // and where it is: the middle of its waterline on the picture, and how many % of the picture's width a boat px is
        const F = document.getElementById('ferry'); if (!F) return null;
        const svg = F.ownerSVGElement, inv = svg.getScreenCTM().inverse(), ctm = F.getScreenCTM();
        const kids = [...F.children], first = kids.findIndex((e) => (e.getAttribute('fill') || '').includes('ferry-hull')), boat = kids.slice(first);
        let markup = html(boat);
        for (let a = F; a && a !== svg; a = a.parentNode) markup = '<g' + ['transform', 'filter'].map((k) => (a.getAttribute(k) ? ' ' + k + '="' + a.getAttribute(k) + '"' : '')).join('') + '>' + markup + '</g>';
        let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
        for (const e of boat) { const q = e.getBoundingClientRect(); if (!q.width && !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
        l -= 1; t -= 1; r += 1; b += 1;
        const at = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(inv); }, a = at(l, t), c = at(r, b);
        const mid = (() => { const p = svg.createSVGPoint(); p.x = 30; p.y = 0; return p.matrixTransform(ctm); })();
        const ids = [...new Set([...markup.matchAll(/url\\((?:&quot;|")?#([^)&"]+)/g)].map((m) => m[1]))];   // (the relit fills, in style attributes, quoted, too)
        return { box: 'left:' + pct(l, 1080) + ';top:' + pct(t, ${H}) + ';width:' + pct(r - l, 1080) + ';height:' + pct(b - t, ${H}),
          viewBox: [a.x, a.y, c.x - a.x, c.y - a.y].map(n).join(' '), svg: '<defs>' + ids.map((id) => svg.querySelector('#' + CSS.escape(id))?.outerHTML || '').join('') + '</defs>' + markup,
          at: [+(mid.x / 1080 * 100).toFixed(3), +(mid.y / ${H} * 100).toFixed(3)], px: +(Math.hypot(ctm.a, ctm.b) / 1080 * 100).toFixed(5) };
      })();
      const river = (() => {
        // the Bagmati, for the page to draw its ripples drifting left: its top edge in % of the picture, and what shines on it (the moon, the fire, the lamps),
        // each [its middle, half its width, in % of the picture's width, which light]
        const q = document.getElementById('light-fire-on-water').getBoundingClientRect(), G = document.getElementById('water-glade').getBoundingClientRect();
        const lit = [[(G.left + G.width / 2) / 10.8, G.width / 2 / 10.8, 'moon']];
        for (const e of document.querySelectorAll('#light-fire-on-water > rect')) { const b = e.getBoundingClientRect(); lit.push([(b.left + b.width / 2) / 10.8, b.width / 2 / 10.8, 'fire']); }
        const y = q.top / ${H} * 100;
        return { top: +y.toFixed(2), lit: lit.map(([x, w, what]) => [+x.toFixed(2), +w.toFixed(2), what]) };
      })();
      return { traffic, ferry, river, pyre: { glow: piece([glow], glow.outerHTML, 2), smoke: piece([smoke], smoke.outerHTML, 10), base: piece(base, html(base), 3), flames: piece(flames, html(flames), 4), front: piece(front, html(front), 3), sparks: piece(sparks, html(sparks), 3) } };
    })()`);
    if (pieces.ferry) console.log('ferry', Math.round(pieces.ferry.svg.length / 1024) + ' KB', pieces.ferry.box, 'at', pieces.ferry.at, 'px', pieces.ferry.px);
    // (with FOOT, only the bridge's road, as far down as the phones' pictures show it, for their cars, is put into the ambient.json that is there; its heights in % of the usual picture, as everything else's. Without, what FOOT made stays)
    const at = join(out, 'ambient.json'); let was = {}; try { was = JSON.parse(readFileSync(at, 'utf8')); } catch {}
    if (process.env.FOOT) for (const l of pieces.traffic.lanes) for (const k of l.keys) k[2] = +(k[2] * H / 492).toFixed(3);
    const text = JSON.stringify(process.env.FOOT ? { ...was, trafficDeep: pieces.traffic } : { ...pieces, ...(was.trafficDeep && { trafficDeep: was.trafficDeep }) });
    writeFileSync(at, text); total += text.length;
    for (const [k, v] of Object.entries(pieces.pyre)) console.log('pyre', k, Math.round(v.svg.length / 1024) + ' KB', v.box);
    if (pieces.traffic) console.log('traffic', JSON.stringify(pieces.traffic.car), pieces.traffic.metres + ' m', pieces.traffic.lanes.map((l) => l.keys.length + ' keys, ' + l.hidden + ' hidden').join('; '));
  } else if (want === 'context') {
    // the landmarks, made in context, over the pieces already in <out> (made alone, as ever, and kept): see the top
    const below = ours(['annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'yosemite', 'diablo', 'fog', 'water', 'haze']);   // the page's order, the haze now under the landmarks (the water was under the fog here until 2026-12-22: it came in pale and turned blue with the city)
    const marks = ours(['peaks', 'bay', 'swayambhu', 'night']);
    const shot = async () => (await send('Page.captureScreenshot', { format: 'png' })).result.data;
    const prev = JSON.parse(readFileSync(join(out, 'boxes.json'), 'utf8')), d = +dpr;
    const file = (n) => readFileSync(join(out, `${n}.webp`)).toString('base64');
    const pct = (v, of) => +(v / of * 100).toFixed(3) + '%';
    // (the hills first, unlit, for those made again further down: made from the lit hero, the lamps' and the fire's light lay on them in orange smudges before any had come)
    const plain = {};
    for (const n of below.filter((b) => b.startsWith('hills'))) { await run(`only(${JSON.stringify([n])}); ${settle}`); await mask(fade[n]); plain[n] = await shot(); }
    await load(url); await mask('');
    const own = {};
    for (const n of marks) { await run(`only(${JSON.stringify([n])}); ${settle}`); own[n] = await shot(); }
    // the shapes alone of Twin Peaks, the city and its hill, as large as the fog's picture: what the page keeps its drifting fog behind (hero-options.js, fogMask)
    if (prev.fog && own.bay) {
      const cut = await run(`(async () => { const v = Object.fromEntries(${JSON.stringify(prev.fog)}.split(';').filter(Boolean).map((kv) => kv.split(':')).map(([k, x]) => [k, parseFloat(x) / 100]));
        const W = innerWidth * devicePixelRatio, H = innerHeight * devicePixelRatio, c = new OffscreenCanvas(Math.round(v.width * W), Math.round(v.height * H)), x = c.getContext('2d');
        for (const b64 of ${JSON.stringify([own.peaks, own.bay].filter(Boolean))}) x.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), -Math.round(v.left * W), -Math.round(v.top * H));
        x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
        const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s); })()`);
      const buf = Buffer.from(cut, 'base64'); writeFileSync(join(out, 'city.webp'), buf); total += buf.length; console.log('city (the shapes)', Math.round(buf.length / 1024) + ' KB');
    }
    // the sky behind (the page draws its own, the same)
    await run(`only(['sky']); ${settle}`); const skyShot = await shot();
    // the finished hero, as land is made
    await run(`parts.forEach(([el, l]) => { el.style.opacity = wasSeen.get(el) ?? ''; el.style.display = ['sky', 'heavens', 'none'].includes(l) || el.id === 'pyre-layer' ? 'none' : ''; }); ${settle}`);
    const all = await shot();
    await run(`window.W = innerWidth * devicePixelRatio; window.Hh = innerHeight * devicePixelRatio;
      window.pixels = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
      window.data = (img, box) => { const c = new OffscreenCanvas(W, Hh), g = c.getContext('2d'); if (box) g.drawImage(img, box[0] * W, box[1] * Hh, box[2] * W, box[3] * Hh); else g.drawImage(img, 0, 0, W, Hh); return g.getImageData(0, 0, W, Hh).data; };
      window.boxOf = (css) => { const v = Object.fromEntries(css.split(';').filter(Boolean).map((kv) => kv.split(':')).map(([k, x]) => [k, parseFloat(x) / 100])); return [v.left, v.top, v.width, v.height]; };
      // fills what is not known of a picture (k: 0) from all round it, out of smaller and smaller copies; C channels a point
      window.fillIn = (v0, k0, w0, h0, C) => { const levels = [{ w: w0, h: h0, v: v0, k: k0 }];
        while (levels.at(-1).w > 2 && levels.at(-1).h > 2) { const A = levels.at(-1), w = Math.ceil(A.w / 2), h = Math.ceil(A.h / 2), v = new Float32Array(w * h * C), k = new Float32Array(w * h);
          for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const p = y * A.w + x, q = (y >> 1) * w + (x >> 1), n = A.k[p]; if (!n) continue; k[q] += n; for (let ch = 0; ch < C; ch++) v[q * C + ch] += A.v[p * C + ch] * n; }
          for (let q = 0; q < w * h; q++) if (k[q]) { for (let ch = 0; ch < C; ch++) v[q * C + ch] /= k[q]; k[q] = Math.min(1, k[q]); }
          levels.push({ w, h, v, k }); }
        for (let n = levels.length - 2; n >= 0; n--) { const A = levels[n], B = levels[n + 1], at = (x, y, ch) => B.v[(Math.min(B.h - 1, Math.max(0, y)) * B.w + Math.min(B.w - 1, Math.max(0, x))) * C + ch];
          for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const p = y * A.w + x, n_ = A.k[p]; if (n_ >= 1) continue; const u = (x - 0.5) / 2, t = (y - 0.5) / 2, x0 = Math.floor(u), y0 = Math.floor(t), fx = u - x0, fy = t - y0;
            for (let ch = 0; ch < C; ch++) { const f = (at(x0, y0, ch) * (1 - fx) + at(x0 + 1, y0, ch) * fx) * (1 - fy) + (at(x0, y0 + 1, ch) * (1 - fx) + at(x0 + 1, y0 + 1, ch) * fx) * fy; A.v[p * C + ch] = A.v[p * C + ch] * n_ + f * (1 - n_); } A.k[p] = 1; } } };
      window.outs = []; 'ok'`);
    await run(`(async () => { window.T = data(await pixels('data:image/png;base64,${all}')); window.K = data(await pixels('data:image/png;base64,${skyShot}')); })()`);
    // a picture made from pixels: shown on the page and its screenshot taken, as the layers are made
    const picture = async (k, n, quality) => {
      const m = await run(`(() => { const c = document.getElementById('made') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'made' })), o = outs[${k}];
        c.width = o.I.width; c.height = o.I.height; c.style.cssText = 'position:fixed;z-index:99999;left:' + o.l / devicePixelRatio + 'px;top:' + o.t / devicePixelRatio + 'px;width:' + o.I.width / devicePixelRatio + 'px;height:' + o.I.height / devicePixelRatio + 'px';
        c.getContext('2d').putImageData(o.I, 0, 0); return { l: o.l, t: o.t, w: o.I.width, h: o.I.height }; })()`);
      await run(`only([]); ${settle}`);
      const s = await send('Page.captureScreenshot', { format: "webp", quality: +quality, clip: { x: m.l / d, y: m.t / d, width: m.w / d, height: m.h / d, scale: 1 } });
      const buf = Buffer.from(s.result.data, 'base64'); writeFileSync(join(out, `${n}.webp`), buf);
      prev[n] = `left:${pct(m.l / d, 1080)};top:${pct(m.t / d, H)};width:${pct(m.w / d, 1080)};height:${pct(m.h / d, H)}`;
      await run(`document.getElementById('made').remove(); 'ok'`);
      return buf.length;
    };
    // 1. where, stacked, the pieces under the landmarks cover more of the sky than the finished hero does (made alone, each with its own
    // soft end, the hills' ends right of Boudhanath covered it nineteen parts in twenty, stacked, where the finished hero's cover it three
    // in five: the haze there thinned all at once as the finished hero came in), how much more see-through each is to be made there,
    // alike, so that stacked they cover what it does (laid over them, the landmarks can only cover more)
    const thin = await run(`(async () => {
      const Ds = []; for (const [n, b64, css] of ${JSON.stringify(below.map((n) => [n, file(n), prev[n]]))}) Ds.push(data(await pixels('data:image/webp;base64,' + b64), boxOf(css)));
      window.thin = new Float32Array(W * Hh).fill(1); const changed = new Set();
      for (let i = 0; i < T.length; i += 4) {
        let open = 1; for (const D of Ds) open *= 1 - D[i + 3] / 255;
        const Ta = T[i + 3] / 255; if (1 - open <= Ta + 0.03) continue;   // (less is the pictures' own compression)
        let lo = 0, hi = 1; for (let it = 0; it < 14; it++) { const f = (lo + hi) / 2; let o = 1; for (const D of Ds) o *= 1 - f * D[i + 3] / 255; if (1 - o > Ta) hi = f; else lo = f; }
        thin[i / 4] = lo;
      }
      // (behind the landmarks it cannot be told from the finished hero, which they cover whole: carried on from all round. Taken as it was, the hills stayed dense behind
      // the golden temple and thinned round it, and its dark ghost, roofs and all, stood there before it came: 2026-12-24)
      const known = new Float32Array(W * Hh).fill(1), g_ = 3 * devicePixelRatio;
      for (const b64 of ${JSON.stringify(marks.map((n) => own[n]))}) { const D = data(await pixels('data:image/png;base64,' + b64)), a = new Uint8Array(W * Hh);
        for (let y = 0; y < Hh; y++) { let till = 0; for (let x = 0; x < W; x++) if (D[(y * W + x) * 4 + 3] >= 8) for (let q = Math.max(till, x - g_); q <= Math.min(W - 1, x + g_); q++) { a[y * W + q] = 1; till = q + 1; } }
        for (let x = 0; x < W; x++) { let till = 0; for (let y = 0; y < Hh; y++) if (a[y * W + x]) for (let q = Math.max(till, y - g_); q <= Math.min(Hh - 1, y + g_); q++) { known[q * W + x] = 0; till = q + 1; } } }
      fillIn(thin, known, W, Hh, 1);
      // (smoothed, as the soft ends it thins are: worked out from the pictures, it carried their compression's speckle, and twice their size)
      const r = 4 * devicePixelRatio, I = new Float64Array((W + 1) * (Hh + 1));
      for (let y = 0; y < Hh; y++) { let row = 0; for (let x = 0; x < W; x++) { row += thin[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
      const sm = new Float32Array(W * Hh);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const l = Math.max(0, x - r), rr = Math.min(W, x + r + 1), t = Math.max(0, y - r), b = Math.min(Hh, y + r + 1); sm[y * W + x] = Math.min(thin[y * W + x] + 0.02, (I[b * (W + 1) + rr] - I[t * (W + 1) + rr] - I[b * (W + 1) + l] + I[t * (W + 1) + l]) / ((rr - l) * (b - t))); }
      window.thin = sm;
      // (made again only where it changes more than a few specks)
      const count = Ds.map(() => 0); for (let p = 0; p < sm.length; p++) if (sm[p] < 0.985) Ds.forEach((D, k) => { if (D[p * 4 + 3] * (1 - sm[p]) >= 3) count[k]++; });
      count.forEach((c, k) => { if (c > 400 * devicePixelRatio ** 2) changed.add(k); });
      return [...changed].map((k) => ${JSON.stringify(below)}[k]);
    })()`);
    // 2. those made again from the hero, as they were made (not from their pictures: a picture of a picture was twice the size), thinned
    for (const n of thin) {
      if (!plain[n]) { await run(`only(${JSON.stringify([n])}); ${settle}`); await mask(fade[n]); }
      const crisp = plain[n] || await shot(); await mask('');
      await run(`(async () => { const D = data(await pixels('data:image/png;base64,${crisp}')), [bl, bt, bw, bh] = boxOf(${JSON.stringify(prev[n])}).map((v, j) => Math.round(v * (j % 2 ? Hh : W)));
        const I = new ImageData(bw, bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = (y + bt) * W + x + bl, j = (y * bw + x) * 4; for (let ch = 0; ch < 3; ch++) I.data[j + ch] = D[i * 4 + ch]; I.data[j + 3] = Math.round(D[i * 4 + 3] * thin[i]); }
        outs.length = 0; outs.push({ I, l: bl, t: bt }); })()`);
      console.log(n, '(thinner where it overlaps the others)', Math.round((await picture(0, n, 86)) / 1024) + ' KB', prev[n]);
    }
    // 3. the landmarks: where the finished hero differs from the pieces under them (as the page will stack them) by more than their own
    // compression (a shade, on average, around each pixel: reflections, lights, shadows, haze), and their own shapes
    await run(`(async () => {
      const marks = ${JSON.stringify(marks)}, W_ = W, H = Hh;
      const S = new Float32Array(W * H * 4);
      for (const [n, b64, css] of ${JSON.stringify(below.map((n) => [n, file(n), prev[n]]))}) { const D = data(await pixels('data:image/webp;base64,' + b64), boxOf(css)); for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; if (!a) continue; for (let ch = 0; ch < 3; ch++) S[i + ch] = D[i + ch] / 255 * a + (1 - a) * S[i + ch]; S[i + 3] = a + (1 - a) * S[i + 3]; } }
      const O = []; for (const n of marks) O.push(data(await pixels('data:image/png;base64,' + ${JSON.stringify(own)}[n])));
      // whose each pixel is: the landmark it is part of (the topmost), or stands right beside (GROW css px: its soft edge); 0: nobody's
      const GROW = Math.round(2 * devicePixelRatio), zone = new Uint8Array(W * H);
      O.forEach((D, k) => {
        const row = new Int32Array(W + 1), across = new Uint8Array(W * H);
        for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) row[x + 1] = row[x] + (D[(y * W + x) * 4 + 3] >= 8 ? 1 : 0); for (let x = 0; x < W; x++) across[y * W + x] = row[Math.min(W, x + GROW + 1)] - row[Math.max(0, x - GROW)] > 0 ? 1 : 0; }
        const col = new Int32Array(H + 1); for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) col[y + 1] = col[y] + across[y * W + x]; for (let y = 0; y < H; y++) if (col[Math.min(H, y + GROW + 1)] - col[Math.max(0, y - GROW)] > 0) zone[y * W + x] = k + 1; }
      });
      for (let p = 0; p < W * H; p++) { let most = 8; O.forEach((D, k) => { if (D[p * 4 + 3] >= most) { most = D[p * 4 + 3]; zone[p] = k + 1; } }); }
      // what the finished hero has more than the pieces under the landmarks, round them. On average, with its sign: what compression does to fine
      // detail goes both ways and comes to nothing, a light or a shadow does not. (Taken without it, and in the landmarks' own pictures, it had crumbs of
      // the snow, the rock, the waterfall and the fog in it, which rose and settled with the city: Rishav, 2026-12-22)
      const R = [0, 1, 2, 3, 4].map(() => new Float64Array((W + 1) * (H + 1)));
      for (let y = 0; y < H; y++) { const row = [0, 0, 0, 0, 0]; for (let x = 0; x < W; x++) { const p = y * W + x, i = p * 4, Ta = T[i + 3] / 255; if (!zone[p]) { for (let ch = 0; ch < 4; ch++) row[ch] += (ch < 3 ? T[i + ch] / 255 * Ta : Ta) - S[i + ch]; row[4]++; } for (let ch = 0; ch < 5; ch++) R[ch][(y + 1) * (W + 1) + x + 1] = R[ch][y * (W + 1) + x + 1] + row[ch]; } }
      const rad = 4 * devicePixelRatio, shift = (x, y) => { const l = Math.max(0, x - rad), r = Math.min(W, x + rad + 1), t = Math.max(0, y - rad), b = Math.min(H, y + rad + 1), v = R.map((Q) => Q[b * (W + 1) + r] - Q[t * (W + 1) + r] - Q[b * (W + 1) + l] + Q[t * (W + 1) + l]); return v[4] ? [v[0] / v[4], v[1] / v[4], v[2] / v[4], v[3] / v[4]] : [0, 0, 0, 0]; };
      // where there is something to bring: a large piece (a glow, a reflection), or a strong one (a lamp on the hills), not a faint crumb
      const some = new Uint8Array(W * H), much = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (zone[p]) { some[p] = 2; continue; } much[p] = Math.max(...shift(x, y).map(Math.abs)); some[p] = much[p] > 3 / 255 ? 1 : 0; }
      { const seen = new Uint8Array(W * H), stack = [], least = 900 * devicePixelRatio ** 2;
        for (let p0 = 0; p0 < W * H; p0++) { if (!some[p0] || seen[p0]) continue; const all = [p0]; let own = false, most = 0; seen[p0] = 1; stack.push(p0);
          while (stack.length) { const p = stack.pop(), x = p % W; if (some[p] === 2) own = true; most = Math.max(most, much[p]); for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && some[q] && !seen[q]) { seen[q] = 1; stack.push(q); all.push(q); } }
          if (!own && all.length < least && most < 8 / 255) for (const p of all) some[p] = 0; } }
      // (where the sky shows through: as it will look over the sky, which the page draws as the hero does. At least as much more of
      // it covered as the finished hero covers, then as much more as gets the colour nearest; covering exactly as much left the
      // water behind the city too light under the fog, and a fixed allowance more darkened the bright sky low over the Bay.
      // Over what covers it: at least their own shape, and as much more as the change of colour needs)
      const over = (i, tp, Ta, B, Ba, shape, set = -1) => {   // (set: how much it covers, when that is decided already)
        const sk = [0, 1, 2].map((ch) => Ba < 0.995 ? K[i + ch] / 255 * K[i + 3] / 255 : 0), want = tp.map((v, ch) => v + (1 - Ta) * sk[ch]), under = [0, 1, 2].map((ch) => B[i + ch] + (1 - Ba) * sk[ch]);
        let a;
        if (set >= 0) a = set;
        else if (Ba < 0.995) {
          const miss = (z) => { let e = 0; for (let ch = 0; ch < 3; ch++) { const g = Math.min(z, Math.max(0, want[ch] - (1 - z) * under[ch])); e += Math.abs(want[ch] - g - (1 - z) * under[ch]); } return e; };
          let best = Math.max(0, (Ta - Ba) / (1 - Ba)), least = miss(best) - 0.002;   // (a shade's worth in favour of covering what it covers)
          for (let z = best; z <= 1; z += 1 / 64) { const e = miss(z); if (e < least) { least = e; best = z; } }
          a = best;
        } else {
          a = shape;
          for (let ch = 0; ch < 3; ch++) { const bp = B[i + ch], cp = tp[ch]; if (cp < bp - 0.012 && bp > 0) a = Math.max(a, (bp - cp) / bp); if (cp > bp + 0.012 && bp < 1) a = Math.max(a, (cp - bp) / (1 - bp)); }
        }
        a = Math.round(Math.min(1, a) * 255) / 255; if (a < 0.004) return null;
        return [...[0, 1, 2].map((ch) => Math.min(a, Math.max(0, want[ch] - (1 - a) * under[ch]))), a];
      };
      const P = [...marks, 'light'].map(() => new Float32Array(W * H * 4)), light = P[marks.length], box = P.map(() => [W, H, 0, 0]);
      const grow = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
      // 'light': all that is no landmark's own, the light, shade and reflections round them and on what is behind. It fades in with them but stands still…
      const raw = new Float32Array(W * H), aim = (p, x, y) => {
        const i = p * 4, Ba = S[i + 3]; if (!some[p]) return [[S[i], S[i + 1], S[i + 2]], Ba];
        let Ta = T[i + 3] / 255; const tp = [0, 1, 2].map((ch) => T[i + ch] / 255 * Ta);
        // (a slight change: smoothed, so it brings no speckle; more and more as it is where it is stronger)
        const v = Math.min(1, Math.max(0, (much[p] * 255 - 5) / 7)), D = shift(x, y); if (v < 1) { for (let ch = 0; ch < 3; ch++) tp[ch] = S[i + ch] + D[ch] + (tp[ch] - S[i + ch] - D[ch]) * v; Ta = Math.min(1, Math.max(0, Ba + D[3] + (Ta - Ba - D[3]) * v)); for (let ch = 0; ch < 3; ch++) tp[ch] = Math.min(Ta, Math.max(0, tp[ch])); }
        return [tp, Ta];
      };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (zone[p] || !some[p]) continue; const q = over(p * 4, ...aim(p, x, y), S, S[p * 4 + 3], 0); if (q) raw[p] = q[3]; }
      // (how much it covers, evened out: worked out point by point it jumped from one to the next in the haze and the fog, and the picture's compression made grain of that)
      const pass = (A, r, most) => { const B = new Float32Array(W * H), C = new Float32Array(W * H);
        for (const [from, to, step, n, m] of [[A, B, 1, W, H], [B, C, W, H, W]]) for (let l = 0; l < m; l++) for (let k = 0; k < n; k++) { const at = step === 1 ? l * W : l; let v = 0; for (let q = -r; q <= r; q++) { const z = from[at + Math.min(n - 1, Math.max(0, k + q)) * step]; v = most ? Math.max(v, z) : v + z; } to[at + k * step] = most ? v : v / (2 * r + 1); } return C; };
      const even = pass(pass(raw, 2 * devicePixelRatio, true), 3 * devicePixelRatio, false);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x, a = Math.max(even[p], raw[p]); if (zone[p] || a < 0.004) continue;
        const q = over(p * 4, ...aim(p, x, y), S, S[p * 4 + 3], 0, a); if (q) light.set(q, p * 4);
      }
      // …so it runs on under them, from all round (or, while they rise, its gaps would show as their pale shapes): each gap filled from smaller and smaller copies
      fillIn(light, Float32Array.from(zone, (z) => (z ? 0 : 1)), W, H, 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = light[i + 3]; if (a < 0.004) { light[i] = light[i + 1] = light[i + 2] = light[i + 3] = 0; continue; } grow(box[marks.length], x, y); for (let ch = 0; ch < 4; ch++) S[i + ch] = light[i + ch] + (1 - a) * S[i + ch]; }
      // the landmarks, over all that
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = y * W + x, i = p * 4, k = zone[p] - 1; if (k < 0) continue;
        const Ta = T[i + 3] / 255, q = over(i, [0, 1, 2].map((ch) => T[i + ch] / 255 * Ta), Ta, S, S[i + 3], O[k][i + 3] >= 8 ? O[k][i + 3] / 255 : 0);
        if (q) { P[k].set(q, i); grow(box[k], x, y); }
      }
      const dp = devicePixelRatio; outs.length = 0;
      for (const k of P.keys()) {
        let [l, t, r, b] = box[k]; l = Math.floor(Math.max(0, l - 2) / dp) * dp; t = Math.floor(Math.max(0, t - 2) / dp) * dp; r = Math.min(W, Math.ceil((r + 3) / dp) * dp); b = Math.min(H, Math.ceil((b + 3) / dp) * dp);
        const w = r - l, h = b - t, I = new ImageData(w, h), p = I.data, Q = P[k];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + t) * W + x + l) * 4, j = (y * w + x) * 4, a = Q[i + 3]; if (!a) continue; for (let ch = 0; ch < 3; ch++) p[j + ch] = Math.round(Q[i + ch] / a * 255); p[j + 3] = Math.round(a * 255); }
        outs.push({ I, l, t });
      }
    })()`);
    for (const [k, n] of [...marks, 'light'].entries()) console.log(n, Math.round((await picture(k, n, quality)) / 1024) + ' KB', prev[n]);
    // 4. the whole, stacked as the page will stack the pictures, against the finished hero, over the sky
    const check = await run(`(async () => {
      const stack = new OffscreenCanvas(W, Hh), g = stack.getContext('2d');
      for (const [n, b64, css] of ${JSON.stringify([...below, 'light', ...marks].map((n) => [n, file(n), prev[n]]))}) { const v = boxOf(css); g.drawImage(await pixels('data:image/webp;base64,' + b64), v[0] * W, v[1] * Hh, v[2] * W, v[3] * Hh); }
      const Z = g.getImageData(0, 0, W, Hh).data; let worst = 0, sum = 0, cnt = 0, over8 = 0;
      for (let i = 0; i < Z.length; i += 4) { if (T[i + 3] < 8 && Z[i + 3] < 8) continue; for (let ch = 0; ch < 3; ch++) { const sky = K[i + ch] * K[i + 3] / 255, dd = Math.abs(T[i + ch] * T[i + 3] / 255 + sky * (1 - T[i + 3] / 255) - Z[i + ch] * Z[i + 3] / 255 - sky * (1 - Z[i + 3] / 255)); worst = Math.max(worst, dd); sum += dd; cnt++; if (dd > 8) over8++; } }
      const png = new Uint8Array(await (await stack.convertToBlob({ type: 'image/png' })).arrayBuffer()); let bin = ''; for (let j = 0; j < png.length; j += 32768) bin += String.fromCharCode(...png.subarray(j, j + 32768));
      return { stack: btoa(bin), text: 'mean ' + (sum / cnt).toFixed(2) + ', worst ' + worst.toFixed(0) + ', channel values over 8: ' + over8 + ' of ' + cnt };
    })()`);
    writeFileSync(join(out, '_stack.png'), Buffer.from(check.stack, 'base64')); writeFileSync(join(out, '_finished.png'), Buffer.from(all, 'base64'));
    console.log('stack vs finished hero, over the sky', check.text);
    for (const n of [...below, 'light', ...marks]) total += readFileSync(join(out, `${n}.webp`)).length;
    writeFileSync(join(out, 'boxes.json'), JSON.stringify(prev, null, 1));
  } else if (want === 'bridge') {
    const x = 1080 * 0.5, y = 382.8, w = 1080 * 0.32, h = 105.6, clear = 1080 * 0.642;   // (the ferry's box, hero-options.js; clear: left of this nothing hides the ferry)
    await run(`parts.forEach(([el, l]) => { const on = el.id === 'bay-bridge'; el.style.display = on || !['sky', 'heavens', 'none'].includes(l) ? '' : 'none'; el.style.opacity = on ? '' : 0; }); ${settle}`);
    const png = (await send('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 1 } })).result.data;
    const cut = await run(`(async () => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,${png}')).blob()), c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, i.width, i.height); x.clearRect(0, 0, ${Math.round((clear - x) * +dpr)}, i.height);
      const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s); })()`);
    const buf = Buffer.from(cut, 'base64'); writeFileSync(join(out, 'bridge.webp'), buf); total += buf.length;
  } else if (want === 'land') {
    // (and without the pieces the page draws and moves itself: see ambient)
    await run(`parts.forEach(([el, l]) => { el.style.opacity = wasSeen.get(el) ?? ''; el.style.display = ['sky', 'heavens', 'none'].includes(l) || el.id === 'pyre-layer' ? 'none' : ''; }); ${settle}`);
    if (+dpr > 2) {
      // at 3 times the size, in bands, joined afterwards: since the hero is taller, Chrome ran out of room for it whole, and left the river, the bay and more out without a word (2026-12-25)
      const BANDS = 4, high = H / BANDS, got = [];
      // (one side alone, for upright tablets: cut to the very box its land.webp has, so either can stand in the other's place: run it after that one)
      const was = SIDE && JSON.parse(readFileSync(join(out, 'boxes.json'), 'utf8')).land, part = (was ? was.match(/[\d.]+(?=%)/g).map((v, k) => Math.round(v / 100 * (k % 2 ? H : 1080))) : [0, 0, 1080, H]).map((v) => v * dpr);
      await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: high, deviceScaleFactor: +dpr, mobile: false });
      for (let k = 0; k < BANDS; k++) { await run(`{ const s = document.getElementById('hero').style; s.setProperty('height', '${H}px', 'important'); s.setProperty('top', '${-k * high}px', 'important'); } ${settle}`); await sleep(600); got.push((await send('Page.captureScreenshot', { format: 'png' })).result.data); }
      const whole = await run(`(async () => { const c = new OffscreenCanvas(${1080 * dpr}, ${H * dpr}), x = c.getContext('2d'); let k = 0;
        for (const b64 of ${JSON.stringify(got)}) x.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), 0, ${high * dpr} * k++);
        const [bx, by, bw, bh] = ${JSON.stringify(part)}, o = new OffscreenCanvas(bw, bh); o.getContext('2d').drawImage(c, -bx, -by);
        const u = new Uint8Array(await (await o.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); })()`);
      const buf = Buffer.from(whole, 'base64'); writeFileSync(join(out, SIDE ? 'land-large.webp' : `land-${1080 * dpr}.webp`), buf); total += buf.length; boxes.push(['land', was || 'left:0%;top:0%;width:100%;height:100%']);
    } else await snap(SIDE ? 'land' : `land-${1080 * dpr}`, 90, 0, Boolean(SIDE));
    { const f = join(out, 'boxes.json'); writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), land: boxes[0][1] }, null, 1)); }
  } else for (const name of ours(['water', 'haze', 'night', 'bay', 'peaks', ...ranges.filter((n) => !n.startsWith('hills')), 'swayambhu', 'hills1', 'hills2', 'hills3'])) {
    // the hills, and Swayambhunath's, without the lamps' and the fire's light on them, which would glow there before they have come; the finished hero brings it
    if (name === 'swayambhu') await load(unlit);
    await run(`only(${JSON.stringify([name])})`);
    await mask(fade[name]);
    await snap(name, 86);
  }
  if (!want) writeFileSync(join(out, 'boxes.json'), JSON.stringify(Object.fromEntries(boxes), null, 1));
  console.log('total', Math.round(total / 1024) + ' KB');
  sock.close();
} finally { chrome.kill(); await sleep(500); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
