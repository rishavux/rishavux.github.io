/* ═══════════════════════════════════════════════════════════
   The hero after the scroll, across the whole screen. Loaded by
   script.js once the opening screen is up (?hero=0 leaves it out).
   The page's background is already its sky (hero-sky.js), so nothing
   opens or closes: everything is a function of q, 0 → 1:
     • the sky rises, and the dawn with it; the stars have been out since
       the opening screen, and on phones the moon or the sun comes out
     • the water, with the light in the middle as it will end
     • the mountains slide in from the sides, back to front: Kathmandu's
       from the left, Shasta, Diablo and Yosemite from the right
     • the fog rolls in from the ocean in the middle, out over the Bay
     • then every landmark emerges together, from the bottom up
     • the finished hero takes over: lamps, reflections, the full detail
   Phones show one side at a time, all night or all day, with pictures of
   their own (images/hero/phone); sky.light() says how far one has turned
   into the other: where the moon and sun are, how lit the land is,
   how much of each side shows while they change places.
═══════════════════════════════════════════════════════════ */
window.heroOptions = async ({ ease, sky, out }) => {
  // how much of a piece shows while it only waits: all but nothing, so the browser has it ready and it leaves no trace
  // (at 0.004 each such layer still moved the colour under it by a level: together, a faint print of the city on the opening sky, and a step along the waterline)
  const READY = sky.READY;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = `hero-options.css${window.CODE}`;
  const loads = [new Promise((r) => { css.onload = r; })];
  document.head.append(css);

  const LANDMARKS = ['swayambhu', 'night', 'peaks', 'bay'];
  // the landmarks rise into place as they fade in (Rishav, 2026-12-21: smoother than a soft edge sweeping up through them,
  // which made the first play stutter); ?reveal=edge brings back the soft edge, to compare
  const EDGE = new URLSearchParams(location.search).get('reveal') === 'edge';
  const lockup = document.getElementById('lockup'), scene = document.getElementById('scene');
  const make = (tag, cls) => { const el = document.createElement(tag); el.className = cls; el.style.visibility = 'hidden'; scene.append(el); return el; };   // hidden until everything is ready

  // the line in the sky, between the moon and the sun (Rishav). Off for now (Rishav, 2026-12-21: later):
  // ?font=1–4 shows it, in one of four styles, with a picker; its fonts load only then
  const asked = new URLSearchParams(location.search).get('font');
  const line = asked === null ? document.createElement('p') : make('p', 'tagline');
  if (asked !== null) {
    const f = document.createElement('link'); f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Cormorant+Garamond:ital,wght@1,500&family=Playfair+Display:ital,wght@1,400&family=Dancing+Script:wght@500&display=swap';
    document.head.append(f);
  }
  line.innerHTML = '<span>a creative designer at the intersection of</span> <span>intelligence, behavior, &amp; culture</span>';
  const FONTS = ['Instrument Serif', 'Cormorant Garamond', 'Playfair Display', 'Dancing Script'];
  const setFont = (n) => { line.dataset.font = String(n); };
  setFont(Math.min(4, Math.max(1, +asked || 1)));
  if (asked !== null) {
    const picker = document.createElement('div'); picker.className = 'font-picker'; picker.setAttribute('role', 'group'); picker.setAttribute('aria-label', 'Font');
    FONTS.forEach((f, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = f; b.style.fontFamily = `'${f}'`;
      b.onclick = () => { setFont(i + 1); [...picker.children].forEach((c, k) => c.setAttribute('aria-pressed', String(k === i))); const u = new URL(location); u.searchParams.set('font', i + 1); history.replaceState(null, '', u); };
      b.setAttribute('aria-pressed', String(i + 1 === +line.dataset.font)); picker.append(b);
    });
    document.body.append(picker);
  }
  const stars = make('canvas', 'stars'), more = make('canvas', 'stars'), orbs = ['moon', 'sun'].map((n) => { const el = make('div', `orb ${n}`); el.innerHTML = `<i class="halo"></i><i class="glow"></i>${n === 'sun' ? '<i class="low"></i>' : ''}`; return el; }), low = orbs[1].querySelector('.low'), halo = orbs[1].querySelector('.halo');

  /* ── The stars, the moon and the sun ── The stars are out on the opening screen already, so they wait for no picture. The moon and the sun belong to the hero
     alone: they come out over it as it arrives, and on the opening screen there is only the sky (Rishav, 2026-12-29: "remove the sun and the moon entirely from the
     initial unscrolled state, it is not necessary"; for two days they stood over the photo there). On a phone, the one whose side it is. */
  const trial = (name, value) => { const v = new URLSearchParams(location.search).get(name); return v === null ? value : +v; };   // (to try things on the page: ?soft=0.05&ripple=0&own=0.3)
  const LONG = 3.8;   // seconds (script.js `form`); the times here are in seconds too
  // where things are; the moon's and the sun's places (spots); where words stand on the opening screen, [left, top, right, bottom] each
  // (no star behind them: one read as a full stop in the title)
  let S = {}, spots = [], clear = [], starred = '';
  // the stars, scattered evenly over the night, down to the mountains, and gone by the middle of the dawn: none over California's day
  // (Rishav, 2026-12-22; before, half as strong over the day). STARS: where they start to go and where the last one is, in shares of the
  // screen. None on the moon or behind the docked name. Plain points: the few larger ones had a glow round them, which read as a thick ring.
  // Phones: the opening screen is all sky, so `more` holds what the hero's sky leaves out (low down, and where the moon and the docked name come), down to the
  // screen's foot; the two together are one even field, and `more` goes as the mountains come (Rishav, 2026-12-22). Wide screens the same since 2026-12-26, down
  // their left side, so that the opening screen has its night (Rishav: "a sense of day and night in the initial screen before scrolling").
  // ?opening=0: neither, as before
  const STARS = [0.26, 0.48], OPENING = trial('opening', 1), ORBS = trial('orbs', 0);   // (ORBS: the moon and the sun on wide screens as well; phones only, says Rishav, 2026-12-27)
  // (only what changes is written: most pieces stand still for most of the way. unput: forget what was written, where something else has cleared an element's styles)
  const wrote = new WeakMap(), unput = (el) => wrote.delete(el);
  const put = (el, transform, opacity = 1) => {
    let was = wrote.get(el); if (!was) wrote.set(el, was = {});
    if (was.transform !== transform) el.style.transform = was.transform = transform;
    if (was.opacity !== opacity) { was.opacity = opacity; el.style.opacity = String(opacity); const seen = opacity > 0.001 ? 'visible' : 'hidden'; if (was.seen !== seen) el.style.visibility = was.seen = seen; }
  };
  function drawStars(u) {
    const w = S.view, h = S.top + S.height * (S.phone ? 0.36 : 0.42), dpr = Math.min(2, devicePixelRatio || 1);
    stars.width = w * dpr; stars.height = h * dpr; stars.style.width = `${w}px`; stars.style.height = `${h}px`;
    const g = stars.getContext('2d'); g.scale(dpr, dpr);
    const opens = S.phone || OPENING, all = opens ? Math.max(h, screenHigh()) : h, across = S.phone ? w : Math.ceil(w * STARS[1]); more.width = opens ? across * dpr : 0; more.height = opens ? all * dpr : 0; more.style.width = `${across}px`; more.style.height = `${all}px`;
    const m = more.getContext('2d'); m.scale(dpr, dpr); const moons = S.phone || ORBS ? [spots[0]] : [];
    const dot = (c, x, y, d, o) => { if (o < 0.04) return; c.fillStyle = `rgba(255,255,255,${o})`; c.beginPath(); c.arc(x, y, d / 2, 0, 7); c.fill(); };
    let a = 7; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const each = S.phone ? (S.view < 480 ? 420 : 5.7 * u * u) : Math.max(620, 7.4 * u * u), count = Math.round(w * all / each), high = S.phone ? count : Math.round(w * h / each);   // (larger stars, on a larger screen, further apart)
    const named = lockup.querySelector('.lockup-name').offsetWidth * 0.75 + 110;
    for (let i = 0; i < count; i++) {
      const x = rnd() * w, y = i < high ? rnd() * (S.phone ? all : h) : h + rnd() * (all - h), bright = rnd() < 0.045;
      const d = (bright ? 0.2 + rnd() * 0.08 : 0.07 + rnd() ** 3 * 0.18) * u, whole = (0.35 + rnd() * 0.65) * (S.phone ? 1 : 1 - ease(...STARS, x / w)), o = y > h ? 0 : whole * (1 - 0.7 * (y / h) ** 3);   // (fewer to be seen low down, through more air)
      const kept = !(y < S.nav && x < named) && !moons.some((p) => Math.hypot(x - p.x, y - p.y) < u * 2.2);   // (none where the moon will be: on the opening screen, without it, they are there)
      if (opens && clear.some(([l, t, r, b]) => x > l && x < r && y > t && y < b)) continue;
      if (kept) dot(g, x, y, d, o);
      if (opens) dot(m, x, y, d, whole - (kept ? o : 0));
    }
  }
  function layoutSky(words) {
    clear = words; S = sky.place();
    // the moon and sun: the same height, in the open sky between the nav bar and the summits (not too low on a tall screen)
    const u = S.u, r = u * 2.4;
    const high = Math.max(S.nav + r, S.nav + Math.min((S.peak - S.nav) * 0.46, S.h * 0.16)), y = S.phone ? hang(high) : high;
    spots = S.phone ? [0, 1].map((i) => round(i, 0)) : [{ x: S.view * 0.065, y }, { x: S.view * 0.935, y }]; spots.u = u; spots.y = y;
    orbs.forEach((el) => { el.style.setProperty('--u', `${u}px`); el.style.zIndex = S.x ? 1 : ''; });   // (over the melting ends, where there are any)
    // (the sun's glow keeps clear of the nav links: where it hangs close under them, as in a wide, low window, it draws in, so they stay easy to read)
    orbs[1].style.setProperty('--spread', S.phone ? 9.5 : Math.min(9.5, Math.max(4.5, (y - S.nav / 2) / (u * 4.8) * trial('spread', 4.2))).toFixed(2));
    const now = `${S.view}x${S.w}x${S.h}x${S.top}x${screenHigh()}${clear}`;
    if (starred !== now) { starred = now; drawStars(u); }
  }
  // How they set, and rise (phones): on one oval, round the middle of the screen, in step (Rishav, 2026-12-29: "moving circularly. the arch should be circular and
  // parallel", "both emerge from the mountains, not from the sides of the screen"). The moon goes down its left side as the sun comes up its right; the plane hovers
  // inside it. It was a true circle with its foot behind the mountains in the middle, so both came and went at nearly the same spot; now it is still wide where it
  // meets the mountains, one far to the left, one far to the right (Rishav, 2026-12-30: "keep the circular arch but … more oval so that they both aren't coming out /
  // going in from and to the same spot").
  // Where they rest is as before, on the circle through SPOT (share of the screen's width, from its side), GROW times as large as it need be, its foot FOOT of the way
  // down the hero; CLEAR: the least there is between them and the side of the screen (px). The oval goes through there and over the mountains (MEETS of the way down the
  // hero) at SETS (share of the width, from its side), and at its widest is OUT of the way from the resting place to the side; UNDER: how much further down they go, out of sight (their own sizes)
  const WHEEL = { spot: 0.2, grow: trial('grow', 1.15), foot: 0.46, clear: 4, sets: trial('sets', 0.15), out: trial('out', 0.85), meets: trial('meets', 0.44), under: trial('under', 1.6) };
  let wheel = null;
  function hang(y) {   // (y: how high they would like to rest; where the circle would then be wider than the screen, it is smaller, and they rest a little lower)
    const half = S.view * (0.5 - WHEEL.spot), foot = S.top + S.height * WHEEL.foot, tall = foot - y, most = S.view / 2 - 2.4 * S.u - WHEEL.clear;
    const r = Math.min(most, WHEEL.grow * (half * half + tall * tall) / (2 * tall)), up = Math.max(0, Math.min(foot - r - y, Math.sqrt(Math.max(0, r * r - half * half))));
    const rests = { x: Math.sqrt(r * r - up * up), y: foot - r - up }, sets = { x: Math.min(most, S.view * (0.5 - WHEEL.sets)), y: S.top + S.height * WHEEL.meets };
    const wide = Math.max(rests.x, sets.x) + (most - Math.max(rests.x, sets.x)) * WHEEL.out, over = Math.acos(rests.x / wide), under = Math.acos(sets.x / wide);
    const high = (sets.y - rests.y) / (Math.sin(over) + Math.sin(under)), mid = rests.y + high * Math.sin(over);
    wheel = { x: S.view / 2, y: mid, wide, high, rest: over, deep: Math.asin(Math.min(0.98, (sets.y + 2.4 * S.u * WHEEL.under - mid) / high)) };
    return rests.y;
  }
  function round(i, set) { const a = wheel.rest - (wheel.rest + wheel.deep) * set; return { x: wheel.x + [-1, 1][i] * wheel.wide * Math.cos(a), y: wheel.y - wheel.high * Math.sin(a) }; }
  function renderSky(q) {
    const t = q * LONG, l = S.phone ? sky.light() : null, lit = ease(0.7, 2, t);
    put(stars, 'none', l ? l.stars : OPENING ? 1 : Math.max(READY, lit));   // (all but invisible until its time, like the hero's pieces)
    put(more, 'none', (l ? l.stars : OPENING) * (1 - ease(0.2, 1, t)));
    if (!l && low.style.opacity) low.style.opacity = '';   // (a phone turned on its side: no sunset colour left on the sun)
    halo.style.opacity = String(Math.max(READY, ease(0.85, 2, t) * (l ? 1 - 0.75 * ease(0.35, 0.8, l.sun) : 1)));   // (low down it is small: at its full width it lit the night white from behind the mountains, long before the dawn)
    orbs.forEach((el, i) => {
      if (!l && !ORBS) { put(el, 'none', 0); return; }
      const set = l ? [l.moon, l.sun][i] : 0, { x, y } = l ? round(i, set) : spots[i];
      if (l && i) low.style.opacity = String(ease(0.25, 0.8, set));
      const shows = (i ? ease(0.7, 1.3, t) : lit) * (1 - (i ? ease(0.72, 0.95, set) : ease(0.9, 1, set)));   // (the sun lights up first and its glow opens after it: fading in as one, it was pale blue with a yellow ring half way)
      put(el, `translate(${x}px, ${y + (1 - lit) * S.h * 0.05}px)`, Math.max(READY, shows));
    });
  }
  // what comes up to the nav bar first as the page moves on, its top and its size, for the bar's glass (script.js): the moon or the sun; on wide screens, without them, the plane
  const orb = () => {
    if (!S.phone && !ORBS) return { top: S.peak - S.w * 0.055, size: 60 };
    const r = (S.phone && !sky.light().side ? 1.9 : 2.4) * spots.u; return { top: spots.y - r, size: r * 2 }; };
  loads[0].then(() => out?.({ layout: layoutSky, render: renderSky, orb }));

  // the hero's pieces, back to front (tools/render-hero-layers.mjs)
  // Wide screens: one set, both sides (small screens, one half the size). Phones: a set for each side, the one asked for first, the other
  // straight after it. The last picture of each is the finished hero without its sky; wide screens take it in whichever of three sizes they need.
  // (on a phone each side is in the same place on the screen, laid over the other while they change places: render())
  const stage = make('div', 'stage');
  stage.setAttribute('role', 'img');
  const SRC = [1080, 2160, 3240].map((w) => `${pic(`images/hero/land-${w}.webp`)} ${w}w`).join(', ');
  // (light: what the landmarks throw round them and on what is behind, light, shade and reflections; it fades in with them but does not rise with them,
  // or bits of the snow, the rock and the fog rose and settled too: Rishav, 2026-12-22)
  // (the haze under the landmarks: they are made over it, in context, bringing what the finished hero's haze does over them)
  const WIDE = ['annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'yosemite', 'diablo', 'fog', 'water', 'haze', 'light', 'peaks', 'bay', 'swayambhu', 'night'];
  const PHONE = [['annapurna', 'hills1', 'hills2', 'hills3', 'water', 'light', 'swayambhu', 'night'], ['shasta', 'yosemite', 'diablo', 'fog', 'water', 'light', 'peaks', 'bay']];
  const sets = {};   // each { L: its pieces, R: the parts of those revealed by a soft edge, box, boxes, folder, ready }
  function load(key) {
    if (sets[key]) return sets[key].loading;
    const phone = key !== 'wide', folder = phone ? `images/hero/phone/${key}` : sky.place().w * devicePixelRatio <= 1200 ? 'images/hero/small' : 'images/hero';
    const set = sets[key] = { L: {}, R: {}, folder, ready: false, box: document.createElement('div') }, { L, R } = set;
    set.box.className = 'pieces'; stage.prepend(set.box);
    const stack = set.stack = set.box.appendChild(document.createElement('div')); stack.className = 'stack';   // (the pieces; the finished hero goes over it)
    set.loading = (async () => {
      const boxes = set.boxes = await (await fetch(pic(`${folder}/boxes.json`))).json(), loads = [];
      for (const n of phone ? PHONE[key === 'day' ? 1 : 0] : WIDE) {
        const i = L[n] = new Image(); i.alt = ''; i.src = pic(`${folder}/${n}.webp`); i.style.visibility = 'hidden';
        const reveals = n === 'fog' ? 'rolls' : LANDMARKS.includes(n) && EDGE ? 'emerges' : '';
        loads.push(i.decode());
        if (!reveals) { i.style.cssText += boxes[n]; stack.append(i); continue; }
        // revealed by a soft edge: the edge (a still, soft-edged mask on .edge) and the picture move in opposite directions,
        // so the picture stays put and the edge seems to sweep across it. Only movement, so the browser never redraws them.
        const box = L[n] = document.createElement('div'), edge = document.createElement('div');
        i.style.visibility = ''; box.className = `reveal ${reveals}`; box.style.cssText = `${boxes[n]};visibility:hidden`; edge.className = 'edge';
        edge.append(i); box.append(edge); stack.append(box); R[n] = { edge, i };
      }
      const i = L.land = new Image(); i.alt = ''; i.style.cssText = `${boxes.land || 'left:0;top:0;width:100%;height:100%'};visibility:hidden`;
      if (phone) i.src = pic(`${folder}/${sky.place().view < 480 ? 'land' : 'land-large'}.webp`);   // (a tablet's is half as large again)
       else { i.sizes = '100vw'; i.srcset = SRC; }
      loads.push(i.decode()); set.box.append(i);
      await Promise.all(loads);
      set.ready = true;
    })();
    set.loading.catch(() => { set.box.remove(); delete sets[key]; });   // (asked for again the next time it is needed)
    return set.loading;
  }
  const wanted = () => (sky.place().phone ? [sky.light().side ? 'day' : 'night'] : ['wide']);
  loads.push(...wanted().map(load));
  /* ── Life in the finished hero (Rishav, 2026-12-21): pieces the finished hero is drawn without, drawn here and kept moving,
     gently. images/hero/ambient.json holds them (tools/render-hero-layers.mjs … ambient), each placed like the layers.
     Only movement and fading, so the browser never redraws them (the graphics card moves them); it all waits for the
     arrival to end and stops whenever it can't be seen. Reduced motion, or ?motion=0: they stand still. ── */
  const MOTION = !matchMedia('(prefers-reduced-motion: reduce)').matches && new URLSearchParams(location.search).get('motion') !== '0';
  const [lamps, life] = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'life'; return e; });   // (Kathmandu's: the pyre; the Bay's: the cars, the ferry, the fog)
  const groups = [];   // each a group that moves together: the element whose being on screen lets it, and how to start or stop it
  let traffic = null, ferry = null;
  const WAKE = 6;   // (the pieces of the ferry's wake)
  const FERRY_BOX = { left: 50, top: 382.8 / 4.92, width: 130, height: 105.6 / 4.92 };   // (% of the hero, whose picture is 1080 x 492: the ferry's box, reaching far past the right edge: its mask hides what is outside it)
  // the Bay Bridge as the ferry passes behind it: its near tower, its road and its cables, cut out of the ferry's box (tools/render-hero-layers.mjs … bridge). % of the hero wide, from the box's left end
  const BRIDGE = { src: pic('images/hero/bridge.webp'), width: 32 };
  // the ferry's way, in % of the hero, along its waterline: from off the right edge, under the Bay Bridge between its towers, and out into the dawn beyond (melting into it over
  // the last `fade`), at `speed` % a second, then `gap` seconds before the next comes in. On one side alone (phones, tablets) it sails on off the screen.
  // (It used to fade out in open water before the bridge, at 72, which showed once the bridge had moved: Rishav, 2026-12-30)
  const FERRY_WAY = { from: 106, to: 56.5, fade: 6, speed: 0.6, gap: 5, enter: 1.8 }, FERRY_ONE_SIDE = { to: 51, fade: 1 };
  // (speed: % of the hero a second, 1.3 was too fast (Rishav);
  // enter: the first one is already on its way as the hero arrives, its bow this far in from the right edge (Rishav: it came too late))
  // the Bagmati, flowing to the left (Rishav, 2026-12-30: "subtle … just like the dynamic parts on the right side"): its ripples, which the pictures are made without, drifting
  // past in three depths, the nearer ones a little faster, over broad soft patches; and glints, lit only while they cross what shines on the water (the moon, the fire, the lamps),
  // so the paths of light stay where they are and the water moves through them. In picture units (1080 wide); `speed` in those a second (the ferry makes 6.5).
  const RIVER = { width: 0.52, tile: 324, run: 1.7, speed: trial('flow', 1), far: 2.6, middle: 3.7, near: 4.9, patches: 3.2, fade: [66, 97] };   // (width: of the hero; run: how far on past the hero's foot; fade: out into the dawn, % of its width)
  loads.push(fetch(pic('images/hero/ambient.json')).then((r) => r.json()).then((A) => {
    // each drawing is shown as one picture (made here from its drawing: nothing more to download), in a box where the drawing
    // was, which is what moves. Drawn in the page, its hundreds of shapes made the browser sort out its layers again on every
    // frame of the arrival, about two thirds of that work. The picture runs past its box by PAD each side, so what the drawing
    // puts past its edge (glows, the ferry's reflection) still shows.
    const PAD = 0.25, pics = [];
    const svg = (p, cls, parent = lamps, edit) => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [x, y, w, h] = p.viewBox.split(' ').map(Number);
      e.setAttribute('viewBox', [x - w * PAD, y - h * PAD, w * (1 + 2 * PAD), h * (1 + 2 * PAD)].join(' ')); e.setAttribute('preserveAspectRatio', 'none'); e.innerHTML = p.svg;
      edit?.(e);
      const d = document.createElement('div'); d.className = `${cls} pic`; if (parent === lamps) d.style.cssText = p.box; parent.append(d);
      const i = new Image(); i.alt = ''; i.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(e)], { type: 'image/svg+xml' }));
      d.append(i); pics.push(i.decode().catch(() => {})); return d;
    };
    const box = (p, cls) => { const d = document.createElement('div'); d.className = cls; d.style.cssText = p.box; lamps.append(d); return d; };
    // the pyre: its firelight flickering, the smoke rising and swaying (two copies, rising in turn, crossfading), the flames
    // flickering (stretching, leaning; a mirrored copy flaring over them now and then), between the platform and the wood,
    // the sparks drifting up
    const P = A.pyre;
    svg(P.glow, 'pyre-glow');
    const plume = box(P.smoke, 'pyre-plume');
    svg(P.smoke, 'pyre-smoke', plume); if (MOTION) svg(P.smoke, 'pyre-smoke later', plume);
    const base = svg(P.base, 'pyre-base');
    svg(P.flames, 'pyre-flames'); if (MOTION) svg(P.flames, 'pyre-flames flare');
    svg(P.front, 'pyre-front');
    const sparks = box(P.sparks, 'pyre-sparks');
    svg(P.sparks, 'pyre-spark', sparks); if (MOTION) svg(P.sparks, 'pyre-spark later', sparks);
    groups.push({ el: base, of: 0, set: (go) => lamps.classList.toggle('moving', go) });
    if (A.river) river(A.river);
    // the Bay Bridge's traffic: tiny cars on its top deck, five lanes, all one way, off to San Francisco, as on the real bridge (Rishav, 2026-12-26;
    // they ran both ways), at a steady speed (so slower to the eye far off), each lane a little faster or slower than the next, fading
    // behind the towers' legs and top boxes and into the distance at the city's end. Placed in layout() (they move by px).
    if (A.traffic) {
      const T = A.traffic, road = document.createElement('div'); road.className = 'traffic'; life.append(road);
      const xs = T.lanes.flatMap((l) => l.keys.map((k) => k[1])), ys = T.lanes.flatMap((l) => l.keys.map((k) => k[2]));
      const spot = document.createElement('i'); spot.className = 'traffic-spot'; road.append(spot);   // (where the road is, to know when it's on screen)
      spot.style.cssText = `left:${Math.min(...xs)}%;top:${Math.min(...ys)}%;width:${Math.max(...xs) - Math.min(...xs)}%;height:${Math.max(0, Math.min(100, Math.max(...ys)) - Math.min(...ys))}%`;
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const COLOURS = ['#f6f5f0', '#d4d8de', '#f6f5f0', '#c93a30', '#e8e1d0', '#5d84c4', '#f6f5f0', '#b9bec6', '#e9b949'];   // (light, mostly, to show on the dark road)
      const PACE = [1.1, 0.97, 1.04, 0.92, 0.86], cars = [];   // (all alike, they moved as one block)
      T.lanes.forEach((lane, i) => {
        const n = Math.round((4 + (i % 2)) * T.metres / 3240);   // (cars in the lane: as far apart, and as fast, as when the bridge ended at its near tower)
        for (let c = 0; c < n; c++) {
          const el = document.createElement('i'); el.className = 'car'; el.style.background = COLOURS[Math.floor(rnd() * COLOURS.length)];
          road.append(el); cars.push({ el, lane, duration: 64000 * T.metres / 3240 / PACE[i], phase: (c + rnd() * 0.7) / n, anim: null });
        }
      });
      traffic = { T, cars };
      groups.push({ el: spot, of: 1, set: (go) => cars.forEach((c) => (go ? c.anim?.play() : c.anim?.pause())) });
    }
    // the ferry: once the hero has arrived it comes in from off the right edge and crosses the near water in a straight line
    // and under the Bay Bridge; a little later the next one comes in from the right. Its wake trails
    // behind it, its reflection is in the same drawing. The path is in px, made in placeFerry().
    if (A.ferry) {
      const F = A.ferry, run = document.createElement('div'); run.className = 'ferry-run'; life.append(run);
      const C = FERRY_BOX, X = (x) => ((x - C.left) / C.width) * 100, Y = (y) => ((y - C.top) / C.height) * 100;
      run.style.cssText = `left:${C.left}%;top:${C.top}%;width:${C.width}%;height:${C.height}%`;
      const parts = [];
      for (let i = WAKE - 1; i >= 0; i--) { const e = document.createElement('i'); e.className = 'ferry-wake'; run.append(e); parts.push({ el: e, wake: i }); }
      // the boat, and its reflection in the same drawing (flipped about its waterline, fainter), so the two move as one
      const b = Object.fromEntries(F.box.split(';').map((kv) => kv.split(':')).map(([k, v]) => [k, parseFloat(v)])), vb = F.viewBox.split(' ').map(Number);
      const y0 = vb[1] + ((F.at[1] - b.top) / b.height) * vb[3];
      const boat = svg(F, 'ferry-boat', run, (e) => {
        const art = e.innerHTML.replace(/^<defs>[\s\S]*?<\/defs>/, '');
        e.innerHTML = e.innerHTML.replace(art, `<g id="ferry-art">${art}</g><use href="#ferry-art" opacity="0.22" transform="matrix(1 0 0 -0.75 0 ${(1.75 * y0).toFixed(2)})"/>`);
      });
      boat.style.cssText = `left:${X(b.left)}%;top:${Y(b.top)}%;width:${(b.width / C.width) * 100}%;height:${(b.height / C.height) * 100}%`;
      parts.push({ el: boat });
      ferry = { F, parts };
      const spot = document.createElement('i'); spot.className = 'ferry-spot'; run.append(spot);   // (its lane, to know when it's on screen)
      spot.style.cssText = `left:${X(FERRY_WAY.to)}%;top:${Y(F.at[1] - 2.4)}%;width:${((100 - FERRY_WAY.to) / C.width) * 100}%;height:${(4 / C.height) * 100}%`;
      groups.push({ el: spot, of: 1, set: (go) => {
        if (go && !run.style.maskComposite) {   // (set once it first moves, as the fog's)
          for (const k of ['maskImage', 'webkitMaskImage']) run.style[k] = `linear-gradient(#000, #000), url("${BRIDGE.src}")`;
          run.style.maskComposite = 'subtract, add'; run.style.webkitMaskComposite = 'source-out, source-over';
          run.style.maskRepeat = run.style.webkitMaskRepeat = 'no-repeat'; run.style.maskSize = run.style.webkitMaskSize = `100% 100%, ${BRIDGE.width / C.width * 100}% 100%`;
        }
        parts.forEach((q) => (go ? q.anim?.play() : q.anim?.pause()));
      } });
    }
    return Promise.all(pics);   // (ready before the hero is)
  }));
  function river({ top, lit }) {
    const R = RIVER, W = R.tile, deep = (100 - top) * 4.92, H = deep * R.run, box = document.createElement('div'); box.className = 'river';
    box.style.cssText = `left:0;top:${top}%;width:${R.width * 100}%;height:${(100 - top) * R.run}%`;
    let seed = 67; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), n = (v) => +v.toFixed(2);
    // (as the hero draws them, water.js: a curved crest, fine at the steps, longer and fuller toward us; once more a tile to the left where it runs over the tile's end)
    const crest = (x, y, l, h) => [x, ...(x + l > W ? [x - W] : [])].map((x) => `M${n(x)} ${n(y)}q${n(l * 0.42)} ${n(-h)} ${n(l)} 0q${n(-l * 0.5)} ${n(-h * 0.25)} ${n(-l)} 0Z`).join('');
    const rows = (from, to, gap, some = 1, big = 1) => {
      let hi = '', lo = '';
      for (let y = from * deep; y < Math.min(H, to * deep); y += gap * (0.8 + (y / deep) * 0.5)) {
        const t = y / deep, l0 = (5 + t * 13) * big, h0 = (0.5 + t * 0.7) * big;
        for (let x = rnd() * 30; x < W; x += l0 * (1.6 + rnd() * rnd() * 9) / some) {
          const l = l0 * (0.5 + rnd() * 0.9), dy = (rnd() - 0.5) * gap * 0.9, h = h0 * (0.7 + rnd() * 0.6);
          if (y + dy < h + 0.4) continue;
          if (rnd() < 0.6) hi += crest(x, y + dy, l, h);
          if (rnd() < 0.7) lo += crest((x + l * 0.25) % W, y + dy + 0.7 + t * 0.6, l * 0.95, h * 0.9);
        }
      }
      return [hi, lo];
    };
    const strip = (parent, inside, speed, still = 0) => {   // a tile, over and over, one tile to the left in its time
      const e = document.createElement('i'), all = R.width * 1080 + W, svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${n(H)}" width="${W * 3}" height="${n(H * 3)}" preserveAspectRatio="none">${inside}</svg>`;
      e.style.cssText = `width:${n(all / (R.width * 1080) * 100)}%;background-size:${(W / all * 100).toFixed(4)}% 100%;background-image:url("${URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))}");--tile:${(-W / all * 100).toFixed(4)}%`;
      if (MOTION && R.speed) { e.style.animationDuration = `${n(W / (speed * R.speed))}s`; e.classList.add('flows'); }
      parent.append(e); return e;
    };
    // broad patches, where the surface lies smoother or rougher
    let pale = '', dark = '';
    for (let i = 0; i < 18; i++) {
      const t = rnd() ** 0.8 * R.run, y = 3 + t * deep * 0.94, rx = 20 + rnd() * 34, ry = 0.8 + t * 1.3, x = rnd() * W;
      for (const at of [x - W, x, x + W]) { const c = `<ellipse cx="${n(at)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"/>`; if (i % 2) pale += c; else dark += c; }
    }
    strip(box, `<filter id="s" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="6 .9"/></filter><g filter="url(#s)"><g fill="#8b9bea" opacity=".17">${pale}</g><g fill="#04061c" opacity=".3">${dark}</g></g>`, R.patches);
    for (const [from, to, gap, speed] of [[0.06, 0.34, 1.9, R.far], [0.34, 0.74, 2.6, R.middle], [0.74, R.run, 3.3, R.near]]) {
      const [hi, lo] = rows(from, to, gap);
      strip(box, `<path d="${lo}" fill="#04061c" opacity=".42"/><path d="${hi}" fill="#a3b2f4" opacity=".36"/>`, speed);
    }
    // the glints, seen only on the lights' paths
    for (const what of ['moon', 'fire']) {
      const g = document.createElement('div'), at = lit.filter((l) => l[2] === what); g.className = 'river-lit';
      const paths = at.map(([x, w], i) => { const X = x / R.width, half = Math.max(1.1, w * 0.8) / R.width; return `linear-gradient(90deg, transparent ${n(X - half)}%, rgb(0 0 0 / ${what === 'moon' || i < 2 ? 1 : 0.5}) ${n(X)}%, transparent ${n(X + half)}%)`; }).join(', ');
      g.style.maskImage = g.style.webkitMaskImage = paths; box.append(g);
      for (const [from, to, gap, speed] of [[0.05, 0.5, 1.7, R.far * 1.15], [0.5, 1.25, 2.4, R.middle * 1.15]]) {
        const [hi] = rows(from, to, gap, 3.2, 0.62);
        strip(g, `<path d="${hi}" fill="${what === 'moon' ? '#e3e9ff' : '#ffb25e'}" opacity=".8"/>`, speed);
      }
    }
    box.style.maskImage = box.style.webkitMaskImage = `linear-gradient(90deg, #000 ${R.fade[0]}%, rgb(0 0 0 / .5) ${(R.fade[0] + R.fade[1]) / 2}%, transparent ${R.fade[1]}%), linear-gradient(#000 ${n(100 / R.run)}%, transparent)`;
    box.style.maskComposite = 'intersect'; box.style.webkitMaskComposite = 'source-in';
    lamps.prepend(box);
    groups.push({ el: box, of: 0, set: (go) => box.classList.toggle('flowing', go) });
  }
  // the fog over the Bay: a second copy of its picture (already loaded for the arrival) drifting in from the ocean side as it
  // thickens, then thinning away, over and over. Kept behind Twin Peaks and the city by a mask made of their own pictures,
  // set once it first moves (a mask costs the browser while things under it move, so not during the arrival).
  const fog = document.createElement('div'); fog.className = 'fog-drift';
  // (two copies, rolling in turn, so some of it is always on the move: one alone, faint and slow, could not be seen, Rishav)
  for (const later of [false, true]) { const i = new Image(); i.alt = ''; if (later) i.className = 'later'; fog.append(i); }
  life.append(fog);
  let fogOf = null;   // (whose fog it is: the wide set's, or the phone's day)
  function fogFrom(set) {
    if (fogOf === set) return;
    fogOf = set; fog.style.cssText = set.boxes.fog;
    [...fog.children].forEach((i) => { i.src = pic(`${set.folder}/fog.webp`); });
    if (fog.classList.contains('drifting')) fogMask();
  }
  const fogMask = () => {
    const pics = [`${fogOf.folder}/bay.webp`, `${fogOf.folder}/peaks.webp`].map((u) => `url("${pic(u)}")`);
    for (const k of ['maskImage', 'webkitMaskImage']) fog.style[k] = ['linear-gradient(#000, #000)', ...pics].join(', ');
    fog.style.maskComposite = 'subtract, add, add'; fog.style.webkitMaskComposite = 'source-out, source-over, source-over';
    fog.style.maskRepeat = fog.style.webkitMaskRepeat = 'no-repeat';
    placeFog();
  };
  groups.push({ el: fog, of: 1, waits: true, set: (go) => { go = go && Boolean(fogOf); if (go && !fog.style.maskComposite) fogMask(); fog.classList.toggle('drifting', go); } });
  await Promise.all(loads);
  stage.append(lamps, life);
  const warm = make('div', 'warm');   // (over the land)
  // the plane (Rishav, 2026-12-22), for their own way from Kathmandu to San Francisco. It glides in from over Kathmandu as the landmarks come, then
  // hovers in the middle of the screen, a little over the two ranges' summits. Drawn by ../migration-hero/tools/make-plane.mjs, in two lights:
  // the dawn's, and the moon's, its windows lit, for a phone's night. The single-screen hero has it in the same place (../migration-hero/style.css)
  const PLANE = window.PLANE;   // (its size and how far it hovers over the summits: plane.js, where it flies to that place even before this file's pictures are here)
  const plane = make('div', 'plane'); plane.innerHTML = `<i><b><em class="trail"><s></s><s></s></em><img alt="" src="${pic('images/hero/plane.svg')}"><img alt=""></b></i>`;
  const [dawnPlane, nightPlane] = plane.querySelectorAll('img'); let flies = { x: 0, y: 0 }, aloft = null;   // (aloft: whether this one shows, while plane.js has the other; null: this one alone, gliding in)
  groups.push({ el: plane, set: (go) => plane.classList.toggle('hovering', go) });
  // On very wide, low windows, where the hero is narrower than the screen, its two ends melt away: two still pieces of the page's own sky laid over them (.end), solid outside
  // the hero, thinning over its first and last few hundredths; and over those (.run) what lies level at the edge, carried on to the screen's edge:
  // the hills, the steps and the river on the left, the fog and the Bay's water on the right, each row the colour the finished hero has there.
  const ends = [0, 1].map(() => ({ end: make('canvas', 'end'), run: make('canvas', 'end') }));
  const MELT = [0.035, 0.05], HIGH = [0.075, 0.1], FROM = [0.25, 0.21], LEVEL = [[0.4, 0.5], [0.47, 0.53]], TAKE = 0.03, BLUR = [0, 0.012], SKIP = [0.6, 0.8];   // (shares of the hero: how far in, and for the mountains, where it starts, what is carried on, from how much of the edge; SKIP: on the right, the bridge's road and its reflection, left out)
  function edges() {
    const land = S.x && sets.wide?.ready && sets.wide.L.land;
    ends.forEach(({ end, run }, i) => {
      end.style.display = run.style.display = land ? '' : 'none'; if (!land) return;
      const w = S.x + S.w * HIGH[i], left = i ? S.view - w : 0, top = S.top + S.height * FROM[i], h = S.h - top;
      const W = Math.round(w / 2), H = Math.round(h), ctx = [end, run].map((c) => { c.width = W; c.height = H; c.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`; unput(c); return c.getContext('2d', { willReadFrequently: true }); });
      const from = sky.canvas, kx = from.width / S.view, ky = from.height / (S.h + sky.drop());
      ctx[0].drawImage(from, left * kx, (top + sky.drop()) * ky, w * kx, h * ky, 0, 0, W, H);
      // each row's colour at the hero's edge, averaged (see-through as it is there)
      const row = (v) => Math.round((v - FROM[i]) * S.height), [a0, a1] = SKIP.map(row), deep = Math.max(H, a1 + 1);   // (deep: down to the end of SKIP, even where that is under the screen's foot)
      const N = 32, t = document.createElement('canvas'); t.width = N; t.height = deep;
      const tx = t.getContext('2d', { willReadFrequently: true }), all = N / TAKE;
      tx.drawImage(land, i ? N - all : 0, S.top - top, all, S.full);   // (whole, the rest falling outside: a picture that comes in several sizes misreports its own)
      const d = tx.getImageData(0, 0, N, deep).data, rows = [];
      for (let y = 0; y < deep; y++) { const r = [0, 0, 0, 0]; for (let k = 0; k < N; k++) { const o = (y * N + k) * 4, a = d[o + 3] / 255; r[0] += d[o] * a; r[1] += d[o + 1] * a; r[2] += d[o + 2] * a; r[3] += a; } rows.push(r.map((v) => v / N)); }
      if (i) for (let y = a0 + 1; y < a1; y++) rows[y] = rows[a0].map((v, j) => v + (rows[a1][j] - v) * (y - a0) / (a1 - a0));
      const reach = Math.round(S.height * BLUR[i]);
      for (let y = 0; y < H; y++) {
        const r = [0, 0, 0, 0]; let n = 0;
        for (let k = -reach; k <= reach; k++) { const q = rows[Math.min(deep - 1, Math.max(0, y + k))]; q.forEach((v, j) => { r[j] += v; }); n++; }
        const a = r[3] / n * ease(...LEVEL[i], FROM[i] + y / S.height);
        if (a > 0.003) { ctx[1].fillStyle = `rgb(${r.slice(0, 3).map((v) => v / r[3]).join(' ')} / ${a})`; ctx[1].fillRect(0, y, W, 1); }
      }
      // on the left the hills go down into the night toward the screen's edge; the steps and the river run on
      if (!i) { const x = ctx[1], g = x.createLinearGradient(0, 0, S.x / 2, 0); [[0, 0.9], [0.5, 0.5], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgb(0 0 0 / ${a})`)); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, W, row(0.86)); }
      // the melt, a few rows at a time: longer for the mountains than for what lies below them
      ctx.forEach((x, j) => {   // (the second comes in sooner, so little bare sky shows between the hero and it)
        const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d');
        for (let y = 0; y < H; y += 3) {
          const in_ = HIGH[i] + (MELT[i] - HIGH[i]) * ease(LEVEL[i][0] - 0.03, LEVEL[i][1] + 0.01, FROM[i] + y / S.height), end_ = (S.x + S.w * in_) / w, start = S.x / w;
          const g = i ? mx.createLinearGradient(W, 0, 0, 0) : mx.createLinearGradient(0, 0, W, 0), above = ease(0, 0.07, y / H);
          for (let k = 0; k <= 10; k++) g.addColorStop(start + (end_ - start) * k / 10, `rgb(0 0 0 / ${above * (1 - ease(0, 1, k / 10) ** (j ? 3 : 1))})`);
          mx.fillStyle = g; mx.fillRect(0, y, W, 3);
        }
        x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
      });
    });
  }
  /* ── The way into the next section (Rishav, 2026-12-22: a soft mirror reflection of the hero's foot, fading, not a hard edge) ──
     The lower part of the hero, sky and all, upside down under its foot: as crisp as itself at the waterline, then softer with depth, broken by
     ripples, and fading into the next section's colour. Drawn once for each side and size: the sky alone (`air`), the water before anything stands
     in it (`bare`), the finished hero (`full`), each of the last two with a strip as crisp as the hero itself along the waterline.
     (Those two in one picture: laid over each other, they faded in faster than the water itself, and a line showed between them.)
     It is one piece with the hero: .below moves with it (hero-sky.js), and these pictures only fade, each as what it mirrors comes in, so the two always
     meet. (They used to slide the other way, as a mirror does, with only the water's colour running down under it: it read as the hero splitting in two,
     its lower half sinking into the next section: Rishav, 2026-12-24.) */
  const DEPTH = sky.DEPTH;            // how far down it reaches, as a share of the hero's height
  const SOFT = [0.0005, trial('soft', 0.045), 1.3];   // how diffused, at the waterline and at its far end (share of the hero's height), and how late that comes (1: evenly; more: later)
  const RIPPLE = trial('ripple', 1);  // how far the water's ripples break it up (0: a still mirror)
  const OWN = [trial('own', 0.45), 0.03];   // how much of the water's own colour lies over it (a reflection is fainter than the thing itself), and how soon after the waterline (share of the hero's height)
  const CRISP = 0.045;                 // how far down it is as crisp as the hero itself, giving way (share of the hero's height)
  const FADE = 1.6;                   // how it fades with depth (1: evenly; more: sooner)
  const below = document.querySelector('.below'), pool = below.appendChild(document.createElement('div')), mirrors = {};   // (pool: fades with depth whatever is in it)
  pool.className = 'pool';
  const warmth = below.appendChild(document.createElement('div')); warmth.className = 'warmth';   // (phones: the low sun's light on the reflection, as .warm on the land)
  const veil = below.appendChild(document.createElement('div')); veil.className = 'veil';   // (over it, the section's own colour: it keeps the reflection closed until the landmarks come)
  const CLOSED = 0.10;                // how far down the hero melts into the section while it is closed (share of the hero's height)
  // (wide screens: what lies under it is the opening screen's sky, standing still (.field), so it is a piece of that, held still too as the hero moves)
  let veiled = ''; const cover = veil.appendChild(document.createElement('canvas'));
  function drape(side) {   // (in the colour of the section on show: a phone's navy or day blue)
    if (!S.phone) {
      const now = `${S.view}x${S.h}x${S.w}x${sky.canvas.height}`; if (veiled !== now) {
        veiled = now; sky.copy(cover); cover.style.display = ''; veil.style.background = '';
        veil.style.webkitMaskImage = veil.style.maskImage = `linear-gradient(${Array.from({ length: 11 }, (_, n) => `rgb(0 0 0 / ${ease(0, 1, n / 10).toFixed(3)}) ${(n * 10 * CLOSED / DEPTH).toFixed(2)}%`)})`;
      }
      cover.style.transform = `translateY(${S.lap - S.h - sky.shift(last) - sky.lifted()}px)`; return;
    }
    if (cover.style.display !== 'none') { cover.style.display = 'none'; veil.style.webkitMaskImage = veil.style.maskImage = ''; }
    const c = sky.section(side).join(' '); if (c === veiled) return; veiled = c;
    veil.style.background = `linear-gradient(${Array.from({ length: 11 }, (_, n) => `rgb(${c} / ${ease(0, 1, n / 10).toFixed(3)}) ${(n * 10 * CLOSED / DEPTH).toFixed(2)}%`)})`;
  }
  const sized = () => `${S.view}x${S.w}x${S.h}x${S.top}`, pause = () => new Promise((r) => setTimeout(r));
  const faded = (d) => (1 - ease(0, 1, d)) ** FADE, fades = `linear-gradient(${Array.from({ length: 21 }, (_, n) => `rgb(0 0 0 / ${faded(n / 20).toFixed(3)}) ${n * 5}%`)})`;
  pool.style.webkitMaskImage = pool.style.maskImage = fades;
  // a side's measures: how deep its reflection is, the size it is worked out at (k), where in the hero it starts, and the sky behind
  function gauge(key) {
    const deep = S.height * DEPTH, k = Math.min(1, 860 / S.view), W = Math.round(S.view * k), H = Math.round(deep * k), from = S.h - deep;
    const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const backdrop = key === 'day' ? sky.dayCanvas : sky.canvas, ky = backdrop.height / (S.h + sky.drop()), behind = (g) => g.drawImage(backdrop, 0, (from + sky.drop()) * ky, backdrop.width, deep * ky, 0, 0, W, H);
    return { deep, k, W, H, from, canvas, behind };
  }
  function lay(m, n, el, deep) { el.style.height = `${deep}px`; el.style.visibility = 'hidden'; el.style.zIndex = m === mirrors.day ? 1 : ''; m[n]?.remove(); m[n] = el; pool.append(el); }
  // Working one out takes a moment (up to a second or two on a slow phone), and whoever scrolled before that saw the hero end in a hard line. So the sky's own
  // reflection is there at once, and as soon as the pictures are, a plain one of each look (bare0, full0), upside down and nothing more, till the soft one is done
  function airy(key) {
    const { deep, H, canvas, behind } = gauge(key), c = canvas(), g = c.getContext('2d'); g.translate(0, H); g.scale(1, -1); behind(g);
    lay(mirrors[key] ||= {}, 'air', c, deep); pool.style.height = veil.style.height = `${deep}px`;
  }
  // (worked out in small steps with pauses between, so it never holds up what is moving)
  // (its pictures unpacked once, away from the page's own thread: from the page's images each step unpacked them anew, and on a slow phone held the first arrival up
  // for a fifth of a second, 2026-12-25)
  async function mirror(key) {
    const set = sets[key], pics = {}, unpack = async (img) => { try { return await createImageBitmap(await (await fetch(img.currentSrc || img.src, { cache: 'force-cache' })).blob()); } catch { return img; } };
    try {
      await Promise.all(['water', 'haze', 'land'].filter((n) => set.L[n]).map(async (n) => { pics[n] = await unpack(set.L[n]); }));
      await reflection(key, pics);
    } finally { for (const p of Object.values(pics)) p.close?.(); }
  }
  async function reflection(key, pics) {
    const set = sets[key], m = mirrors[key], now = m.busy = sized(), gone = () => sized() !== now;
    const { deep, k, W, H, from, canvas, behind } = gauge(key), high = S.height * k;
    const pan = key === 'day' ? S.w - S.view : 0, place = (g, img, box) => {
      const [l, t, w, h] = (box || '0% 0% 100% 100%').match(/[\d.]+(?=%)/g).map((v) => v / 100);
      g.drawImage(img, (S.x - pan + l * S.w) * k, (S.top + t * S.full - from) * k, w * S.w * k, h * S.full * k);
    };
    const looks = {
      bare(g) { behind(g); for (const n of ['water', 'haze']) if (pics[n]) place(g, pics[n], set.boxes[n]); },
      full(g) {
        behind(g); place(g, pics.land, set.boxes.land);
        if (S.x) ends.forEach((e) => [e.end, e.run].forEach((p) => p.width && g.drawImage(p, parseFloat(p.style.left) * k, (parseFloat(p.style.top) - from) * k, parseFloat(p.style.width) * k, parseFloat(p.style.height) * k)));
      },
    };
    if (!m.now) {
      for (const [look, draw] of Object.entries(looks)) { const c = canvas(), g = c.getContext('2d'); g.translate(0, H); g.scale(1, -1); draw(g); lay(m, `${look}0`, c, deep); c.animate([{ opacity: 0 }, {}], 500); }
      render(last); await pause(); if (gone()) return;
    }
    // each row blurred by its own amount, deeper ones more: twice across and twice down, by running sums, so any amount costs the same
    const soft = Float32Array.from({ length: H }, (_, y) => high * (SOFT[0] + (SOFT[1] - SOFT[0]) * (y / H) ** SOFT[2]) + 0.5);
    let a = new Float32Array(W * H), b = new Float32Array(W * H); const sum = new Float64Array(Math.max(W, H) + 1);
    const blur = (down) => {
      const lines = down ? W : H, long = down ? H : W, step = down ? W : 1, line = down ? 1 : W;
      for (let i = 0; i < lines; i++) {
        const o = i * line;
        for (let j = 0, p = o; j < long; j++, p += step) sum[j + 1] = sum[j] + a[p];
        for (let j = 0, p = o; j < long; j++, p += step) {
          const s = soft[down ? j : i], lo = Math.max(0, j + 0.5 - s), hi = Math.min(long, j + 0.5 + s), u = lo | 0, v = Math.min(long - 1, hi | 0);
          b[p] = (sum[v] + (sum[v + 1] - sum[v]) * (hi - v) - sum[u] - (sum[u + 1] - sum[u]) * (lo - u)) / (hi - lo);
        }
      }
      [a, b] = [b, a];
    };
    // where each point is seen: upside down, and moved by the ripples, long and level, larger toward the viewer, none at the waterline
    const at = new Int32Array(W * H), up = Math.max(1, Math.round(S.lap * k)), unit = high / 480;   // (unit: one of the hero's own px)
    for (let y = 0; y < H; y++) {
      if (y % 24 === 23) { await pause(); if (gone()) return; }
      const d = y / unit, near = 1 + d / 90, size = RIPPLE * unit * ease(0, 60, d) * near, row = Math.log(1 + d / 90) * 90;   // (row: so they widen with depth)
      for (let x = 0; x < W; x++) {
        const u = x / unit / near, wave = Math.sin(row * 0.9 + 2.2 * Math.sin(u * 0.045 + row * 0.05)) * 0.6 + Math.sin(row * 2.1 + 1.7 * Math.sin(u * 0.083 - row * 0.11) + 2) * 0.4;
        const X = Math.min(W - 1, Math.max(0, Math.round(x + wave * size * 2.4))), Y = Math.min(H - 1, Math.max(up, Math.round(y + wave * size * 1.5)));
        at[y * W + x] = ((H - 1 - Y) * W + X) * 4;
      }
    }
    const made = {}, foot = Math.max(2, Math.round(high * 0.05)), wide = Math.round(W * 0.04), over = (d) => OWN[0] * ease(0, OWN[1], d);   // (d: depth, as a share of the hero's height)
    for (const [look, draw] of Object.entries(looks)) {
      await pause(); if (gone()) return;
      const c = canvas(), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'medium'; draw(g);
      await pause(); if (gone()) return;
      const { data: D } = g.getImageData(0, 0, W, H), out = new ImageData(W, H), O = out.data;
      // the water's own colour, for each column: its last rows, spread wide
      const own = new Float32Array(W), hue = new ImageData(W, 1);
      for (let ch = 0; ch < 3; ch++) {
        for (let x = 0; x <= W; x++) sum[x] = 0;
        for (let x = 0; x < W; x++) { let v = 0; for (let y = 1; y <= foot; y++) v += D[((H - 1 - y) * W + x) * 4 + ch]; sum[x + 1] = sum[x] + v / foot; }
        for (let x = 0; x < W; x++) { const lo = Math.max(0, x - wide), hi = Math.min(W, x + wide + 1); own[x] = hue.data[x * 4 + ch] = (sum[hi] - sum[lo]) / (hi - lo); hue.data[x * 4 + 3] = 255; }
        await pause(); if (gone()) return;
        for (let p = 0; p < W * H; p++) a[p] = D[at[p] + ch];
        await pause(); if (gone()) return;
        for (let n = 0; n < 4; n++) { blur(n % 2); await pause(); if (gone()) return; }
        for (let y = 0, p = 0; y < H; y++) { const o = over(y / high); for (let x = 0; x < W; x++, p++) O[p * 4 + ch] = a[p] + (own[x] - a[p]) * o + Math.random(); }
      }
      for (let p = 3; p < O.length; p += 4) O[p] = 255;
      const whole = canvas(); whole.getContext('2d').putImageData(out, 0, 0);
      // the first of it as crisp as the hero itself, giving way to the softer one, so the water does not change at the line
      const crisp = document.createElement('canvas'), q = Math.min(2, devicePixelRatio || 1), tall = Math.round(S.height * CRISP), e = crisp.getContext('2d');
      crisp.width = Math.round(S.view * q); crisp.height = tall * q;
      e.imageSmoothingQuality = 'medium'; e.scale(q / k, -q / k); e.translate(0, -(deep - S.lap) * k); draw(e);   // (from where .below starts, a little up: the picture's last row is half sky)
      e.setTransform(1, 0, 0, 1, 0, 0);
      const line = document.createElement('canvas'); line.width = W; line.height = 1; line.getContext('2d').putImageData(hue, 0, 0);
      for (let y = 0; y < crisp.height; y++) { e.globalAlpha = over((y + 0.5) / q / S.height); e.drawImage(line, 0, y, crisp.width, 1); }
      e.globalAlpha = 1; e.globalCompositeOperation = 'destination-in';
      const go = e.createLinearGradient(0, 0, 0, crisp.height); for (let n = 0; n <= 10; n++) go.addColorStop(n / 10, `rgb(0 0 0 / ${1 - ease(0, 1, n / 10)})`);
      e.fillStyle = go; e.fillRect(0, 0, crisp.width, crisp.height);
      const both = made[look] = canvas(crisp.width, Math.round(deep * q)), z = both.getContext('2d'); z.imageSmoothingQuality = 'medium'; z.drawImage(whole, 0, 0, both.width, both.height); z.drawImage(crisp, 0, 0);
    }
    await pause(); if (gone()) return;
    airy(key);   // (the window may have changed size)
    for (const [n, el] of Object.entries(made)) {
      lay(m, n, el, deep);
      const plain = m[`${n}0`]; if (plain) { el.animate([{ opacity: 0 }, {}], { duration: 700, easing: 'ease-out' }).finished.finally(() => { plain.remove(); delete m[`${n}0`]; }); el.before(plain); }
    }
    m.now = now; render(last);
  }
  // draws the reflections that are missing or of another size, the side on show first
  async function reflect() {
    if (reflect.on) return; reflect.on = true;
    for (let key; (key = (S.phone ? [sky.light().side ? 'day' : 'night', 'night', 'day'] : ['wide']).find((n) => shown.includes(sets[n]) && mirrors[n]?.now !== sized()));) { mirrors[key] ||= {}; await mirror(key); }
    reflect.on = false;
  }
  if (!MOTION) for (const e of [lamps, life]) e.classList.add('still');
  // moving only while it can be seen: the arrival over, its piece on screen (a phone shows one side), the page in front
  const seen = new Map();
  const watch = new IntersectionObserver((list) => { list.forEach((e) => seen.set(e.target, e.isIntersecting)); moving(); });
  groups.forEach((g) => watch.observe(g.el));
  let arrived = false, settled = 0;   // (settled: the fog's masks take the browser a frame or two to make: they wait a moment, or that showed as a hitch just as all the rest starts to move)
  const moving = () => {
    const on = MOTION && arrived && !document.hidden;
    if (!on) { clearTimeout(settled); settled = 0; } else if (!settled) settled = setTimeout(() => { settled = -1; moving(); }, 900);
    // (the fog, whose mask takes a moment to make, only starts once night has finished turning to day)
    // (of: whose it is, Kathmandu's or the Bay's: on phones, as one side turns into the other, only while there is any of it to see. The Bay's cars and ferry ran all through the night's going)
    const l = sky.place().phone ? sky.light() : null;
    for (const g of groups) g.set(on && seen.get(g.el) !== false && !(l && g.of !== undefined && !l.life[g.of]) && !(g.waits && (settled !== -1 || (sky.place().phone && !sky.light().still))));
  };
  document.addEventListener('visibilitychange', moving);

  // the cars' paths, in px for this size of the hero (each keeps its place along its lane when the size changes)
  function placeCars() {
    if (!traffic) return;
    const { T, cars } = traffic, rad = Math.PI / 180, B = 20;   // (B: a car's box in px before it is shaped)
    const SIZE = 2.4;   // (true to size they are about a pixel: larger, to be seen at all)
    const len = (T.car.len / 100) * S.w * SIZE, wid = (T.car.wid / 100) * S.w * SIZE;
    const [ux, uy, vx, vy] = [Math.cos(T.car.angle * rad), Math.sin(T.car.angle * rad), Math.cos(T.car.across * rad), Math.sin(T.car.across * rad)];
    const frames = new Map();
    for (const lane of T.lanes) frames.set(lane, lane.keys.map(([offset, x, y, s, o]) => {
      const a = (ux * len * s) / B, b = (uy * len * s) / B, c = (vx * wid * s) / B, d = (vy * wid * s) / B;
      const X = (x / 100) * S.w, Y = (y / 100) * S.full;
      return { offset, opacity: o, transform: `matrix(${a}, ${b}, ${c}, ${d}, ${X - (a + c) * B / 2}, ${Y - (b + d) * B / 2})` };
    }));
    for (const car of cars) {
      const { duration } = car, at = car.anim ? car.anim.currentTime : car.phase * duration, was = car.anim && car.anim.playState === 'running';
      car.anim?.cancel();
      car.anim = car.el.animate(frames.get(car.lane), { duration, iterations: Infinity, easing: 'linear' });
      car.anim.currentTime = at; if (!was) car.anim.pause();
    }
  }

  // the ferry's way, in % of the hero: in from the right along the near side, then round and round
  // the fog's mask: Twin Peaks' and the city's pictures, placed in px where they are on the hero, relative to the fog's box
  function placeFog() {
    const f = document.querySelector('.life .fog-drift'); if (!f || !f.style.maskComposite) return;
    const pct = (n) => Object.fromEntries(fogOf.boxes[n].split(';').filter(Boolean).map((kv) => kv.split(':')).map(([k, v]) => [k, parseFloat(v) / 100]));
    const F = pct('fog'), at = (n) => { const b = pct(n); return [(b.left - F.left) * S.w, (b.top - F.top) * S.full, b.width * S.w, b.height * S.full]; };
    const [bay, peaks] = ['bay', 'peaks'].map(at);
    const size = ['100% 100%', `${bay[2]}px ${bay[3]}px`, `${peaks[2]}px ${peaks[3]}px`].join(', '), pos = ['0 0', `${bay[0]}px ${bay[1]}px`, `${peaks[0]}px ${peaks[1]}px`].join(', ');
    f.style.maskSize = f.style.webkitMaskSize = size; f.style.maskPosition = f.style.webkitMaskPosition = pos;
  }
  function placeFerry() {
    if (!ferry) return;
    const right = Math.max(100, ((S.view - S.x) / S.w) * 100);   // (the screen's right edge, in % of the hero)
    const { F, parts } = ferry, W = { ...FERRY_WAY, ...(S.phone && FERRY_ONE_SIDE), from: FERRY_WAY.from + right - 100 }, travel = (W.from - W.to) / W.speed, loop = travel + W.gap;
    const [hx, hy] = F.at, unit = (F.px / 100) * S.w;   // (px per boat px)
    // where the boat is t seconds into a crossing, and how much of it shows
    const at = (t) => { const x = t < travel ? W.from - W.speed * t : W.to; return [x, t < travel ? Math.min(1, Math.max(0, (x - W.to) / W.fade)) : 0]; };
    const frame = ([x, shown], q) => {
      const dx = ((x - hx) / 100) * S.w;
      if (q.wake === undefined) return { transform: `translate(${dx}px, 0px)`, opacity: shown };
      return { transform: `translate(${dx}px, 0px) scale(${unit * (1 + q.wake * 0.18)}, ${unit * (1 + q.wake * 0.28)})`, opacity: +(shown * 0.6 * (1 - q.wake / WAKE) ** 1.2).toFixed(3) };
    };
    const lag = (q) => (q.wake === undefined ? 0 : (1.1 + q.wake * 1.0) * 1.3 / W.speed);   // (how many seconds behind the boat each piece of its wake is: as far behind at any speed)
    // (a straight line at one speed, then its last bit fading: these few moments say all of it. It was one every quarter of a second, 350 for each of the seven pieces, a tenth of a second's work on a phone)
    const times = [0, Math.max(0, travel - W.fade / W.speed), travel, loop], mod = (t) => ((t % loop) + loop) % loop;
    // (with motion off it rests where it was drawn before, in front of Alcatraz, its wake behind it)
    // (with motion, the first one starts with its bow W.enter in from the right edge; `ahead`: how far its bow is ahead of hx)
    const ahead = hx - parseFloat(F.box.match(/left:([\d.]+)/)[1]);
    const start = MOTION ? (W.from - (right - W.enter + ahead)) / W.speed : (W.from - hx) / W.speed;
    for (const q of parts) {
      if (q.wake !== undefined) { q.el.style.width = '54px'; q.el.style.height = '6px'; q.el.style.left = `${((hx - FERRY_BOX.left) / 100) * S.w - 27}px`; q.el.style.top = `${((hy - FERRY_BOX.top) / 100) * S.full - 3}px`; }
      const keys = times.map((t) => ({ offset: t / loop, ...frame(at(t), q) }));
      const was = q.anim, running = was && was.playState === 'running', time = was ? was.currentTime : mod(start - lag(q)) * 1000;
      was?.cancel();
      q.anim = q.el.animate(keys, { duration: loop * 1000, iterations: Infinity, easing: 'linear' });
      q.anim.currentTime = time;
      if (!running) q.anim.pause();
    }
  }

  /* ── Where things stand ── */
  let drawnFor = '', shown = [];   // shown: the sets in use on this screen
  // the sets this screen needs, loaded if they aren't yet (a window made narrow, or a phone's other side), then drawn
  function choose() {
    const keys = S.phone ? ['night', 'day'] : ['wide'];
    for (const [k, s] of Object.entries(sets)) s.box.style.display = keys.includes(k) ? '' : 'none';
    shown = keys.map((k) => sets[k]).filter((s) => s?.ready);
    const foggy = shown.find((s) => s.boxes.fog); if (foggy) fogFrom(foggy);
    name();
    for (const k of keys) if (!sets[k]) load(k).then(whole).then(() => { layout(); render(last); }, () => {});
  }
  // (a phone's other side, still on its way when the hero set off, is only put in its place once the hero is whole: in the middle of the arrival it cost several frames at once)
  const whole = () => new Promise((done) => (function look() { if (last > 0 && last < 1) setTimeout(look, 100); else done(); })());
  const name = () => stage.setAttribute('aria-label', S.phone ? (sky.light().side ? 'The San Francisco Bay by day, a plane over it' : 'Kathmandu at night, a plane over it') : 'Kathmandu at night on the left and the San Francisco Bay by day on the right, under one sky, a plane flying from the one to the other');
  let side = null, still = true, living = '';
  let last = 0;   // (how far the arrival was, last drawn)
  // each moving piece's width and height, measured here (reading them while each frame is being written made the browser work out its styles again, up to 11 times a frame)
  // the low sun's light, the plane and the line in the sky
  function around() {
    warm.style.top = `${S.top + S.height * 0.2}px`; warm.style.height = `${S.h - S.top - S.height * 0.2}px`;
    flies = window.planeSpot(S); const { wide, tall } = flies;
    plane.style.width = `${wide}px`; plane.style.height = `${tall}px`; if (S.phone && !nightPlane.src) nightPlane.src = pic('images/hero/plane-night.svg');
    plane.style.setProperty('--m', `${(wide / 64.83).toFixed(3)}px`);
    line.style.top = `${((S.phone ? spots.y + spots.u * 3.8 : S.nav) + flies.y) / 2}px`;   // in the open sky over the plane: under the nav bar, or on a phone, under the moon or sun
  }
  // rough: the window is still being dragged: the whole hero as it stands, and its reflection, are only made larger or smaller; true if they were
  let laid = null, placed = '';   // (what it was last laid out for; and the cars' and the ferry's ways)
  function layout(rough) {
    const was = laid; S = sky.place();
    if (rough && was && was.phone === S.phone && !was.x && !S.x && (S.phone || sets.wide?.ready)) {
      if (was.w === S.w && was.h === S.h && was.top === S.top && was.view === S.view) return false;
      stage.style.left = `${S.x}px`; stage.style.top = `${S.top}px`; stage.style.scale = String(S.w / was.w);
      const deep = S.height * DEPTH; pool.style.height = veil.style.height = `${deep}px`; for (const c of pool.children) c.style.height = `${deep}px`;
      around(); return true;
    }
    laid = S; stage.style.scale = ''; choose();
    stage.style.left = `${S.x}px`; stage.style.top = `${S.top}px`; stage.style.width = `${S.w}px`; stage.style.height = `${S.full}px`;
    for (const s of shown) { s.size = {}; for (const n of [...SLIDE.map(([n]) => n), ...LANDMARKS]) if (s.L[n]) s.size[n] = [s.L[n].offsetWidth || 1, s.L[n].offsetHeight || 1]; }
    const roads = `${S.view} ${S.w} ${S.full} ${S.x} ${S.phone}`; if (roads !== placed) { placed = roads; placeCars(); placeFerry(); }   // (not again when only the other side's pictures have come)
    placeFog(); around();
    const now = `${S.view}x${S.w}x${S.h}x${S.top}${sets.wide?.ready}`;
    if (drawnFor !== now) { drawnFor = now; edges(); }
    for (const key of S.phone ? ['night', 'day'] : ['wide']) if (!mirrors[key]?.now) airy(key);
    reflect(); return false;
  }

  // the mountains, back to front, each from its own side: [piece, side (-1 left, 1 right), when it starts (s)]
  const SLIDE = [['annapurna', -1, 0.7], ['shasta', 1, 0.7], ['hills1', -1, 0.9], ['yosemite', 1, 0.9], ['hills2', -1, 1.1], ['diablo', 1, 1.1], ['hills3', -1, 1.3]];
  const COME = 1.7;   // when the landmarks start to come (was 2.0: the empty water waited for them too long, Rishav)
  const HAND = 0.7;   // how long the finished hero takes to take over
  const glide = (a, b, t) => { const v = Math.min(1, Math.max(0, (t - a) / (b - a))); return 1 - (1 - v) ** 3; };   // quick to start, a long soft landing

  // The first time a thing is painted costs most (the sun's glow alone, up to 34 ms of the graphics card's time: two frames missed, right as the
  // photo and the name were on their way to the corner; Rishav, 2026-12-25). So all of it is painted once while the opening screen is still: for a
  // few frames, a moment after it is ready, the hero stands where it will be in the end, all but invisible.
  let warming = false, warmed = false;
  const prepare = () => {
    if (warmed || !MOTION) return; warmed = true;
    const begin = () => { if (last > 0) return; warming = true; render(last); let n = 0; requestAnimationFrame(function wait() { if (warming && ++n < 12) return requestAnimationFrame(wait); if (warming) { warming = false; render(last); } }); };
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(begin, { timeout: 400 }) : begin()), 120);
  };

  function render(q) {
    if (q > 0) warming = false;
    last = q;
    const t = q * LONG, l = S.phone ? sky.light() : null;
    // the handover, from the pieces to the finished hero (Rishav: the lights, the shadows, the reflections and the middle's haze settled
    // late and awkwardly). The landmarks are made in context now (tools/render-hero-layers.mjs … context): stacked, the pieces are the
    // finished hero, lamps, reflections, haze and all, so the light is whole as the landmarks come in. Once everything has landed (the landmarks,
    // at 2.8 s) the finished hero takes their place, over HAND seconds. In one frame, as before, all the snow and the rock settled once more: it is
    // sharper on a large screen, and lies a part of a point off the pieces (Rishav, 2026-12-22: specks). While they change places the two are
    // added up (.both, plus-lighter), one going as the other comes, so what is see-through stays as see-through as it is. (Simply
    // cross-faded, the sky came through, and the light dipped and came back.)
    const over = ease(COME + 1.12, COME + 1.12 + HAND, t), done = over === 1, both = over > 0 && !done;
    // (each piece all but invisible until its time, from the start: made ready only as it came in, on a large screen it held the first arrival up)
    const piece = (el, transform, much) => put(el, transform, done ? 0 : Math.max(READY, much));
    stage.style.transform = `translateY(${warming ? 0 : sky.shift(q)}px)`; stage.style.visibility = 'visible';
    if (S.x) ends.forEach(({ end, run }, i) => { put(end, `translateY(${sky.shift(q)}px)`, 1); put(run, `translateY(${sky.shift(q)}px)`, i ? ease(1.2, 2.2, t) : ease(0.9, 1.7, t)); });
    // the reflection under the hero's foot, moving with it (.below, hero-sky.js), only fades: the sky's, the water's as the water comes, the landmarks' with
    // the landmarks; on phones it darkens and warms with the land between night and day
    // (before the landmarks, showing the empty water, it came too early (Rishav): until then the hero melts into the section's colour, close under its foot)
    const up = glide(COME, COME + 1.1, t), wet = ease(0.6, 1.4, t), came = ease(COME, COME + 0.75, t);
    drape(l ? l.side : 0); put(veil, 'none', 1 - ease(COME, COME + 1.1, t));
    // (phones: while one side melts into the other, both show, each as much as it does above the waterline and lit as it is there: added up, over black)
    const melts = Boolean(l && l.mix > 0 && l.mix < 1), sums = melts && came === 1, much = (day) => (day ? l.mix : 1 - l.mix), pan = l ? sky.pan() : 0;
    pool.classList.toggle('melting', sums);
    for (const [key, m] of Object.entries(mirrors)) {
      const day = key === 'day', mine = (key === 'wide') === !l, share = !l ? 1 : sums ? much(day) * l.land[+day] : +(l.side === +day);
      const show = (n, v) => m[n] && put(m[n], 'none', mine ? Math.max(READY, v * share) : 0);   // (all but invisible, so they are ready)
      show('air', wet < 1 || !(m.full || m.full0) ? 1 : 0); for (const n of ['bare0', 'bare']) show(n, came < 1 ? wet : 0); for (const n of ['full0', 'full']) show(n, came);   // (each gone once covered, or its edge peeps out along the waterline as they move)
    }
    put(warm, 'none', l && done ? Math.max(READY, l.warm) : 0); put(warmth, 'none', l && done ? Math.max(READY, l.warm) : 0);   // (all but invisible, so it is ready; the moon and sun the same)
    // how lit the land is (phones, between night and day): each side's, on the finished hero, or on everything while it is still arriving
    const lamp = (v) => (l && v < 0.999 ? `brightness(${v.toFixed(3)})` : ''), dim = lamp(l?.lit), shine = (el, f) => { if (el.style.filter !== f) el.style.filter = f; };
    shine(stage, done ? '' : dim); shine(pool, sums ? '' : dim); stage.classList.toggle('melting', melts);   // (and its reflection with it: faded out instead, it stayed blue while the land glowed, with an edge between them)
    // (while the light changes: what is dimmed says so beforehand, so that it is the graphics card that dims it; otherwise the browser sorted out all its layers again on every frame)
    const turning = Boolean(l && !l.still); for (const el of [stage, pool, plane]) if (el.classList.contains('turning') !== turning) el.classList.toggle('turning', turning);
    for (const set of shown) {
      const { L, R, size, box, stack } = set, day = set === sets.day;
      if (l) {   // (the side not on show stands off the screen, ready; from the first moment of the turn it is on it, all but invisible)
        const away = l.still && l.side !== +day;
        put(box, `translateX(${day ? (away ? 0 : -pan) : away ? -S.w : 0}px)`, melts ? Math.max(READY, much(day)) : l.side === +day || l.still ? 1 : READY);
        shine(box, done && !away ? lamp(l.land[+day]) : '');
      } else if (box.style.transform) { box.style.transform = box.style.opacity = box.style.visibility = ''; unput(box); shine(box, ''); }
      box.classList.toggle('both', both); stack.style.opacity = both ? String(1 - over) : '';
      // the water and the haze over it, with the light in the middle, first
      ['water', 'haze'].forEach((n) => L[n] && piece(L[n], 'none', wet));
      // the mountains, in from the sides (an eighth of the screen's width); on a phone, up from below, as only one side is there to come from
      SLIDE.forEach(([n, side, from]) => {
        if (!L[n]) return;
        const e = glide(from, from + 1.1, t);
        piece(L[n], l ? `translateY(${(1 - e) * 0.08 * S.height}px)` : `translateX(${side * (1 - e) * S.w * 0.125 / size[n][0] * 100}%)`, ease(from, from + 0.7, t));
      });
      // the fog, rolling in: a soft edge crossing it from the left (the ocean) to the right, as it thickens
      if (R.fog) {
        const roll = glide(1.3, 2.6, t);
        R.fog.edge.style.transform = `translateX(${roll * 60}%)`; R.fog.i.style.transform = `translateX(${roll * -150}%)`;
        piece(L.fog, `translateX(${(1 - roll) * -3}%)`, ease(1.3, 1.9, t));
      }
      if (L.light) piece(L.light, 'none', came);
      // every landmark at once, rising a little as it fades in (or, with ?reveal=edge, a soft edge rising through each)
      LANDMARKS.forEach((n) => {
        if (!L[n]) return;
        if (!EDGE) return piece(L[n], `translateY(${(1 - up) * 0.07 * S.height / size[n][1] * 100}%)`, came);
        R[n].edge.style.transform = `translateY(${up * -60}%)`; R[n].i.style.transform = `translateY(${up * 150}%)`;
        piece(L[n], `translateY(${(1 - up) * 0.025 * S.height / size[n][1] * 100}%)`, ease(COME, COME + 0.3, t));
      });
      put(L.land, 'none', done ? 1 : q > 0 || warming ? Math.max(READY, over) : 0);   // (all but invisible from the first, so a large screen has it ready in time)
    }
    // the line, as the landmarks emerge: fading in and settling
    const said = ease(COME + 0.05, COME + 1.05, t);
    put(line, `translate(0, calc(-50% + ${(1 - said) * 10}px))`, Math.max(READY, said));
    // the life (the pyre and its firelight, the cars, the ferry) comes with the landmarks and rises with them, rather than with the finished
    // (phones: the side not on show stands off the screen, and still: moving())
    // hero at the end: its light settles with everything else's (Rishav). (All but invisible even at rest, so the browser has its pieces ready.)
    [lamps, life].forEach((el, i) => put(el, `translate(${l?.still && l.side !== i ? (i ? 0 : -S.w) : i ? -pan : 0}px, ${EDGE ? 0 : (1 - up) * 0.07 * S.height}px)`, Math.max(READY, came * (l ? l.life[i] : 1))));
    const flown = glide(COME, COME + 1.8, t);
    if (aloft !== null) put(plane, `translate(${flies.x}px, ${flies.y}px)`, aloft ? 1 : READY);   // (it flies here from the opening screen, where it is the arrow: plane.js)
    else put(plane, `translate(${flies.x - (1 - flown) * S.view * PLANE.from[0]}px, ${flies.y + (1 - flown) * S.view * PLANE.from[1]}px)`, Math.max(READY, ease(COME, COME + 0.7, t)));
    nightPlane.style.opacity = l ? String(1 - l.day) : '0';
    shine(plane, lamp(0.45 + 0.55 * (l?.lit ?? 1)));   // (darker with the land, once the moon has set)
    if (l && side !== l.side) { side = l.side; name(); }
    const lives = l ? l.life.map((v) => +(v > 0)).join('') : '';
    if (arrived !== (q >= 0.999) || (l && still !== l.still) || living !== lives) { still = l ? l.still : true; arrived = q >= 0.999; living = lives; moving(); }
  }
  return {
    // for plane.js: where the plane hovers; how far it has swayed from there just now; whether it shows (false: also back to its middle, for the next time)
    hover: () => flies,
    drift: () => { const [i, b] = [...plane.querySelectorAll('i, b')].map((e) => new DOMMatrix(getComputedStyle(e).transform)); return { x: i.m41 + b.m41, y: i.m42 + b.m42, turn: Math.atan2(b.b, b.a), drawn: [...plane.querySelectorAll('s')].map((e) => { const { transform, opacity } = getComputedStyle(e); return { transform, opacity }; }) }; },
    aloft(v) { if (aloft === v) return; aloft = v; if (!v) for (const e of plane.querySelectorAll('i, b, s')) for (const a of e.getAnimations()) a.currentTime = 0; },
    layout, render, prepare, has: (side) => shown.includes(sets[side ? 'day' : 'night']),
  };
};
