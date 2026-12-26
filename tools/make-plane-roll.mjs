/* Draws the hero's plane rolling, from seen from above (the opening screen's arrow, once turned nose down) to its side as it hovers over the hero: one
   picture of 36 small ones, 6 across, in the dawn's light and in the moon's.
     node tools/make-plane-roll.mjs          (writes images/hero/plane-roll.webp and plane-roll-night.webp; needs Chrome)
   The model, its paint and its light are ../migration-hero/tools/make-plane.mjs's: change them there first, then here. Here it can also be seen from above:
   both wings as bright as each other, the fuselage over their roots, the far engine, the other side's windows, the fin edge-on.
   Each picture is BOX metres wide and tall round the plane's middle, its nose to the right; picture n has it rolled ROLL[0] + n * STEP degrees. */
import { spawn } from 'node:child_process'; import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const ROLL = [28, 118], ACROSS = 6, COUNT = ACROSS ** 2, STEP = (ROLL[1] - ROLL[0]) / (COUNT - 1), BOX = 72, PX = 240;   // (script.js reads the same numbers: ROLLS)
const FAR = 230, R = 2.95, NOSE = 30, D = Math.PI / 180, { sin, cos, sqrt, min, max, abs } = Math;
const DAWN = {
  lit: '#fffdf7', body: '#f1eef4', shade: '#c6c1d8', deep: '#928cb2', belly: '#d9b7bd',
  wing: ['#aeaacb', '#d6d2e4', '#f4f1f5'], wingFar: ['#8f8bb4', '#b7b3cf'], edge: '#ffffff', line: '#8a86ab',
  tail: ['#a5152c', '#d42440', '#f05a68'], trim: '#2a4fae', glass: '#1b2348', window: '#4a5180', metal: '#e8e6ef', intake: '#23264a', cap: '#c9c5da', fairing: ['#d5d0e2', '#b3adca', '#8f88b0'], under: [['#b9a9c0', 0.25], ['#9c94bb', 0.5], ['#6d679a', 0.75]], far: ['#7f7ba6', '#d9d6e6', '#cfcbe0'], pylon: '#8f8ab0', seam: '#7a0f20',
  light: [[0, '#2c2766', 0.27], [0.5, '#4a3f86', 0.07], [0.66, '#ffe2ad', 0], [1, '#ffe2ad', 0.42]],
};
const NIGHT = {
  lit: '#d3dbf4', body: '#a9b2d8', shade: '#737cb0', deep: '#474f88', belly: '#363d74',
  wing: ['#5b649b', '#8089bb', '#a8b1da'], wingFar: ['#454d85', '#626ba2'], edge: '#dfe6fb', line: '#4a528a',
  tail: ['#6f1430', '#9c2140', '#b93a55'], trim: '#24377f', glass: '#0d1234', window: '#ffe0a0', metal: '#aab3da', intake: '#0f1438', cap: '#8089bb', fairing: ['#8791c0', '#626ba2', '#474f88'], under: [['#3a4179', 0.3], ['#343b72', 0.55], ['#2a3064', 0.7]], far: ['#3f477e', '#98a2cf', '#8c96c6'], pylon: '#4a528a', seam: '#4d0c22',
  light: [[0, '#dfe7ff', 0.14], [0.35, '#dfe7ff', 0], [0.6, '#0b1038', 0], [1, '#0b1038', 0.34]],
};
const f = (v) => +v.toFixed(2), range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const P = (pts) => 'M' + pts.map((q) => q.map(f).join(' ')).join('L') + 'Z';
const smooth = (pts, closed = true) => { const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[max(0, min(n - 1, i))]); let d = `M${pts[0].map(f).join(' ')}`; for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map(f).join(' ')}`; } return d + (closed ? 'Z' : ''); };
const hull = (pts) => { pts = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(pts), ...half([...pts].reverse())]; };
const tube = (s) => { if (s < 8.5) { const t = 1 - s / 8.5; return [R * (1 - t ** 2.15) ** 0.6, -0.27 * R * t ** 2]; } if (s < 39) return [R, 0]; const t = (s - 39) / 21, r = R * (1 - 0.9 * t ** 1.5); return [r, R - 0.5 * t * t - r]; };
const skin = (s, a, out = 0) => { const [r, m] = tube(s); return [NOSE - s, m + (r + out) * sin(a * D), (r + out) * cos(a * D)]; };

function draw(C, roll, tag) {   // roll: 28 as it hovers, 90 from straight above
  const side = 1 - ease(ROLL[0], 90, roll), yaw = 14 * side * D, pitch = 6 * side * D, r = roll * D;   // (its nose toward us and up only as it comes to its side)
  const at = ([x, y, z]) => { [y, z] = [y * cos(r) - z * sin(r), y * sin(r) + z * cos(r)]; [x, y] = [x * cos(pitch) - y * sin(pitch), x * sin(pitch) + y * cos(pitch)]; [x, z] = [x * cos(yaw) - z * sin(yaw), x * sin(yaw) + z * cos(yaw)]; const k = FAR / (FAR - z); return [x * k, -y * k]; };
  const above = roll > 50, even = ease(28, 78, roll), faces = (a) => cos((a - roll) * D) > 0.06;
  const defs = [], parts = [], add = (d, fill, more = '') => parts.push(`<path d="${d}" fill="${fill}"${more}/>`);
  let made = 0; const grad = (from, to, stops) => { const id = `${tag}g${made++}`, a = at(from), b = at(to); defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}">${stops.map(([o, c, v]) => `<stop offset="${o}" stop-color="${c}"${v === undefined ? '' : ` stop-opacity="${v}"`}/>`).join('')}</linearGradient>`); return `url(#${id})`; };
  const strip = (s0, s1, a0, a1, n = 40) => P([...range(s0, s1, n).map((s) => at(skin(s, a0))), ...range(s1, s0, n).map((s) => at(skin(s, a1)))]);
  const wing = (z) => {
    const flex = (d) => -1.7 + 0.075 * d + 0.0021 * d * d, q = (x, d) => [x, flex(d), z * d];
    const lead = range(1.5, 30, 14).map((d) => q(8.4 - 0.66 * d + (d < 4 ? (4 - d) * 0.5 : 0), d)), trail = [q(-14.4, 30), q(-10.9, 21), q(-6.6, 10.5), q(-5.6, 6), q(-5.4, 1.5)];
    return { all: [...lead, ...trail], lead, tip: [q(-11.4, 30), [-14.1, flex(30) + 2.1, z * 30.9], [-15.4, flex(30) + 2.15, z * 31], q(-14.4, 30)], q };
  };
  const engine = (z) => { const m = [0, -3.05, z * 9.8], ring = (x, rr, dy = 0) => range(0, 350, 35).map((a) => [x, m[1] + dy + rr * sin(a * D), m[2] + rr * cos(a * D)]); return { m, ring, body: [ring(7.3, 1.62), ring(6.6, 1.86), ring(4.4, 1.96), ring(1.6, 1.7), ring(-0.2, 1.2, 0.1)].flat() }; };
  const drawEngine = (z, o = 1) => {
    if (o < 0.02) return; if (o < 1) parts.push(`<g opacity="${f(o)}">`);
    const e = engine(z), rim = (a) => [4, e.m[1] + 2 * sin(a * D), e.m[2] + 2 * cos(a * D)];
    add(P(hull([[3.4, -0.9, z * 9.8], [-3.6, -0.8, z * 9.8], [-3.4, -2, z * 9.8], [4.6, -1.6, z * 9.8]].map(at))), C.pylon);
    add(smooth(hull(e.body.map(at))), grad(rim(roll + 62), rim(roll - 118), [[0, C.lit], [0.3, C.body], [0.66, C.shade], [0.9, C.deep], [1, C.belly]]));
    add(smooth(e.ring(7.3, 1.62).map(at)), C.metal); if (side > 0.1) { add(smooth(e.ring(7.2, 1.34).map(at)), C.intake); add(smooth(e.ring(7.35, 0.46).map(at)), C.cap); }
    if (o < 1) parts.push('</g>');
  };
  const drawWing = (z) => {
    const w = wing(z), near = z > 0, c = near ? C.wing : [mix(C.wingFar[0], C.wing[0], even), mix(C.wingFar[1], C.wing[1], even), mix(C.wingFar[1], C.wing[2], even)];
    add(P(w.all.map(at)), grad(w.q(-2, 2), w.q(-13, 30), near ? [[0, c[1]], [0.45, c[2]], [1, c[1]]] : [[0, mix(C.wingFar[0], C.wing[1], even)], [0.45, mix(mix(C.wingFar[0], C.wingFar[1], 0.45), C.wing[2], even)], [1, c[1]]]));
    const back = [w.q(-14.4, 30), w.q(-10.9, 21), w.q(-6.6, 10.5), w.q(-5.6, 6), w.q(-5.4, 1.5), w.q(-2.7, 1.5), w.q(-2.9, 6), w.q(-4.3, 10.5), w.q(-9.5, 21), w.q(-13.6, 30)];
    add(P(back.map(at)), near ? c[0] : mix(C.far[0], C.wing[0], even), ` opacity="${near ? 0.75 : f(0.6 + 0.15 * even)}"`);
    const l = (a, b) => parts.push(`<path d="M${at(a).map(f).join(' ')}L${at(b).map(f).join(' ')}" stroke="${C.line}" stroke-width="0.16" opacity="${near ? 0.7 : f(0.7 * even)}" fill="none"/>`);
    l(w.q(-6.6, 10.5), w.q(-4.3, 10.5)); l(w.q(-10.9, 21), w.q(-9.5, 21)); l(w.q(-8.6, 15.4), w.q(-6.7, 15.4)); l(w.q(-2.9, 6), w.q(-5.6, 6));
    parts.push(`<path d="${smooth(w.lead.slice(1).map(at), false)}" stroke="${near ? C.edge : mix(C.far[1], C.edge, even)}" stroke-width="${near ? 0.5 : f(0.34 + 0.16 * even)}" stroke-linecap="round" fill="none"/>`);
    add(P(w.tip.map(at)), grad(w.tip[0], w.tip[1], near ? [[0, C.tail[1]], [1, C.tail[2]]] : [[0, mix(C.tail[0], C.tail[1], even)], [1, mix(C.tail[1], C.tail[2], even)]]), ` stroke="${C.tail[1]}" stroke-width="${f(0.6 * even)}" stroke-linejoin="round"`);
  };
  const tailQ = (z) => [[-20.6, 1.15, z * 1.2], [-28.4, 2, z * 10.6], [-30.3, 2, z * 10.6], [-27.6, 1.2, z * 0.9]];
  const tailplane = (z) => { const near = z > 0, q = tailQ(z); add(P(q.map(at)), grad(q[0], q[1], near ? [[0, C.wing[1]], [1, C.wing[2]]] : [[0, mix(C.wingFar[0], C.wing[1], even)], [1, mix(C.wingFar[0], C.wing[2], even)]])); parts.push(`<path d="M${at(q[0]).map(f).join(' ')}L${at(q[1]).map(f).join(' ')}" stroke="${near ? C.edge : mix(C.far[2], C.edge, even)}" stroke-width="0.36" stroke-linecap="round"/>`); };
  const rim = []; for (const s of [...range(0.02, 9, 40), ...range(9, 60, 70)]) for (const a of range(0, 345, 23)) rim.push(at(skin(s, a)));
  const shape = P(hull(rim)); defs.push(`<clipPath id="${tag}hull"><path d="${shape}"/></clipPath>`);
  const fuselage = () => {
    const ring = (a) => [0, R * sin(a * D), R * cos(a * D)], cut = (a) => (96 - (a > 90 ? 180 - a : a)) * 0.052, up = roll + 90, down = roll - 90;
    add(shape, grad(ring(roll + 62), ring(roll - 88), [[0, C.lit], [0.34, C.body], [0.6, C.shade], [0.84, C.deep], [1, C.belly]]));
    parts.push(`<g clip-path="url(#${tag}hull)">`);
    add(strip(0, 60, 62, min(150, up)), C.lit, ' opacity="0.9"');
    if (down < -24) add(strip(0, 60, -24, max(-95, down)), grad([30, 0, 0], [-30, 0, 0], [[0, ...C.under[0]], [0.3, ...C.under[1]], [1, ...C.under[2]]]));
    add(P([...range(up, down, 24).map((a) => at(skin(47.6 + cut(a), a))), ...range(down, up, 12).map((a) => at(skin(60, a)))]), grad([-17, 0, 0], [-29, 0, 0], [[0, C.tail[1]], [1, C.tail[0]]]));
    add(P([...range(up, down, 24).map((a) => at(skin(46.9 + cut(a), a))), ...range(down, up, 24).map((a) => at(skin(47.6 + cut(a), a)))]), C.trim);
    parts.push('</g>');
  };
  const fin = [[-18.6, R - 0.2, 0], [-20.8, R + 0.7, 0], [-28.2, 12.2, 0], [-31.8, 12.2, 0], [-29.2, R - 0.9, 0]];
  const drawFin = () => {
    add(P(fin.map(at)), grad([-19, 3, 0], [-31, 10, 0], [[0, C.tail[2]], [0.5, C.tail[1]], [1, C.tail[0]]]), ` stroke="${C.tail[2]}" stroke-width="${f(0.9 * ease(60, 90, roll) * ease(125, 90, roll))}" stroke-linejoin="round"`);
    if (side > 0.05) add(P([[-20.8, R + 0.7, 0], [-28.2, 12.2, 0], [-29.1, 12.2, 0], [-22, R + 0.9, 0]].map(at)), C.trim);
    if (side > 0.3) parts.push(`<path d="M${at([-26.2, R + 0.4, 0]).map(f).join(' ')}L${at([-30.4, 12, 0]).map(f).join(' ')}" stroke="${C.seam}" stroke-width="0.16" opacity="0.7"/>`);
  };
  const lightUp = () => {
    const outline = [shape, ...[-1, 1].flatMap((z) => { const w = wing(z); return [P(w.all.map(at)), P(w.tip.map(at)), P(tailQ(z).map(at))]; }), P(fin.map(at)), ...(above ? [-1, 1] : [1]).map((z) => smooth(hull(engine(z).body.map(at))))];
    defs.push(`<clipPath id="${tag}plane">${outline.map((d) => `<path d="${d}"/>`).join('')}</clipPath>`);
    parts.push(`<path clip-path="url(#${tag}plane)" d="M-60-60H60V60H-60Z" fill="${grad([-32, 0, 0], [30, 0, 0], C.light)}"/>`);
  };
  if (above) { drawEngine(-1, ease(50, 62, roll)); drawEngine(1); drawWing(-1); drawWing(1); fuselage(); tailplane(-1); tailplane(1); drawFin(); }
  else {
    drawWing(-1); tailplane(-1); fuselage(); drawFin(); tailplane(1);
    add(smooth(hull(range(0, 340, 20).map((a) => at([0.4 + 9.2 * cos(a * D), -2.15 + 0.95 * sin(a * D), 1.75 + 0.35 * sin(a * D)])))), grad([0, -1.1, 1.8], [0, -3.1, 1.6], C.fairing.map((c, i) => [i / 2, c])), ` opacity="${f(1 - ease(34, 50, roll))}"`);
    drawEngine(1); drawWing(1);
  }
  lightUp();
  const both = (a) => [a, 180 - a];
  for (const s of range(10.4, 41.6, 24)) { if ([6, 17].includes(Math.round((s - 10.4) / 1.3))) continue; for (const m of [0, 1]) if (faces(both(16)[m])) add(smooth([[-0.3, 8], [0.3, 8], [0.36, 17], [0.3, 25], [-0.3, 25], [-0.36, 17]].map(([d, a]) => at(skin(s + d, both(a)[m], 0.01)))), C.window); }
  const panes = [[[2.75, 36], [4.15, 30], [4.5, 44], [3.35, 52]], [[2.35, 42], [2.62, 37], [3.2, 54], [2.55, 72]], [[2.5, 76], [3.2, 57], [3.35, 78], [2.75, 92]]];
  for (const l of panes) for (const m of [0, 1]) if (faces(both(l[2][1])[m])) add(P(l.map(([s, a]) => at(skin(s, both(a)[m], 0.02)))), C.glass);
  return `<defs>${defs.join('')}</defs>${parts.join('')}`;
}
const sheet = (C, tag) => `<svg xmlns="http://www.w3.org/2000/svg" width="${ACROSS * PX}" height="${ACROSS * PX}">${Array.from({ length: COUNT }, (_, n) => `<svg x="${n % ACROSS * PX}" y="${Math.floor(n / ACROSS) * PX}" width="${PX}" height="${PX}" viewBox="${-BOX / 2} ${-BOX / 2} ${BOX} ${BOX}">${draw(C, ROLL[0] + n * STEP, `${tag}${n}`)}</svg>`).join('')}</svg>`;

// drawn by Chrome, saved as webp
const home = mkdtempSync(join(tmpdir(), 'plane-')), port = 9300 + process.pid % 600, chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${home}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let ws; for (let i = 0; i < 60 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await new Promise((r) => setTimeout(r, 200)); }
const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r)); let id = 0; const wait = new Map(); sock.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); };
const ev = (expression) => new Promise((r) => { const n = ++id; wait.set(n, r); sock.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
for (const [C, tag, name] of [[DAWN, 'd', 'plane-roll'], [NIGHT, 'n', 'plane-roll-night']]) {
  const res = await ev(`(async () => { const i = new Image(); i.src = 'data:image/svg+xml;base64,${Buffer.from(sheet(C, tag)).toString('base64')}'; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = ${ACROSS * PX}; c.getContext('2d').drawImage(i, 0, 0); return [c.toDataURL('image/webp', 0.8), c.toDataURL('image/png')]; })()`);
  const [webp, png] = res.result.result.value.map((u) => Buffer.from(u.split(',')[1], 'base64')), to = new URL(`../images/hero/${name}.webp`, import.meta.url); writeFileSync(to, webp); console.log(name, webp.length);
  if (process.argv[2]) writeFileSync(join(process.argv[2], `${name}.png`), png);   // (a folder given: a png of it there too, to look at)
}
sock.close(); await new Promise((r) => { chrome.once('exit', r); chrome.kill(); }); try { rmSync(home, { recursive: true, force: true, maxRetries: 5 }); } catch {}
