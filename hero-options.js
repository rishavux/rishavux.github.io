/* ═══════════════════════════════════════════════════════════
   The hero after the scroll, across the whole screen. Loaded by
   script.js once the opening screen is up (?hero=0 leaves it out).
   The page's background is already its sky (hero-sky.js), so nothing
   opens or closes: everything is a function of q, 0 → 1:
     • the sky rises, and the dawn with it; the stars, moon and sun
       come out, below the nav bar
     • the water, with the light in the middle as it will end
     • the mountains slide in from the sides, back to front: Kathmandu's
       from the left, Shasta, Diablo and Yosemite from the right
     • the fog rolls in from the ocean in the middle, out over the Bay
     • then every landmark emerges together, from the bottom up
     • the finished hero takes over: lamps, reflections, the full detail
═══════════════════════════════════════════════════════════ */
window.heroOptions = async ({ ease, sky }) => {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'hero-options.css';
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
  const stars = make('canvas', 'stars'), orbs = ['moon', 'sun'].map((n) => { const el = make('div', `orb ${n}`); el.innerHTML = '<i class="halo"></i><i class="glow"></i>'; return el; });

  // the hero's pieces, back to front (tools/render-hero-layers.mjs)
  // (phones, and small screens, get a set half the size: on a phone the arrival is quick and the finished hero sharp; the last picture is the finished hero without its sky, in whichever of its three sizes the screen needs)
  const folder = sky.place().phone || sky.place().w * devicePixelRatio <= 1200 ? 'images/hero/small' : 'images/hero';
  const boxes = await (await fetch(`${folder}/boxes.json`)).json();
  const stage = make('div', 'stage');
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', 'Kathmandu at night on the left and the San Francisco Bay by day on the right, under one sky');
  const L = {}, R = {};   // R: the parts of each piece revealed by a soft edge
  // (the haze under the landmarks: they are made over it, in context, bringing what the finished hero's haze does over them)
  for (const n of ['annapurna', 'hills1', 'hills2', 'hills3', 'shasta', 'diablo', 'yosemite', 'water', 'fog', 'haze', 'peaks', 'bay', 'swayambhu', 'night']) {
    const i = L[n] = new Image(); i.alt = ''; i.src = `${folder}/${n}.webp`;
    const reveals = n === 'fog' ? 'rolls' : LANDMARKS.includes(n) && EDGE ? 'emerges' : '';
    loads.push(i.decode());
    if (!reveals) { i.style.cssText = boxes[n]; stage.append(i); continue; }
    // revealed by a soft edge: the edge (a still, soft-edged mask on .edge) and the picture move in opposite directions,
    // so the picture stays put and the edge seems to sweep across it. Only movement, so the browser never redraws them.
    const box = L[n] = document.createElement('div'), edge = document.createElement('div');
    box.className = `reveal ${reveals}`; box.style.cssText = boxes[n]; edge.className = 'edge';
    edge.append(i); box.append(edge); stage.append(box); R[n] = { edge, i };
  }
  // the middle of the finished hero (the light on the water and the haze over it, as it ends), brought in with the water,
  // so the light there is settled from the start rather than changing at the end (Rishav)
  // (Off since the pieces carry that light themselves, made in context: over them, a copy of the finished hero only doubled it at its soft edges.)
  const MIDDLE_ON = false;
  const MIDDLE = [44, 54.5];   // (the column it shows, in % of the hero's width: the mask in hero-options.css fades in and out across it)
  const SRC = [1080, 2160, 3240].map((w) => `images/hero/land-${w}.webp ${w}w`).join(', ');
  // (its box is only the column it shows, the finished hero placed in it where it is on the hero: as wide as the whole hero,
  // its column cut out by a mask, the graphics card worked through all of it, ten times what shows, on every frame)
  {
    const box = L.middle = document.createElement('div'); box.className = 'middle'; box.style.cssText = `left:${MIDDLE[0]}%;top:0;width:${MIDDLE[1] - MIDDLE[0]}%;height:100%`;
    const i = new Image(); i.alt = ''; i.style.cssText = `left:${(-MIDDLE[0] / (MIDDLE[1] - MIDDLE[0])) * 100}%;top:0;width:${(100 / (MIDDLE[1] - MIDDLE[0])) * 100}%;height:100%`;
    i.sizes = '(max-width: 760px) 140vw, 100vw'; i.srcset = SRC;
    loads.push(i.decode()); box.append(i); stage.append(box);
  }
  {
    const i = L.land = new Image(); i.alt = ''; i.style.cssText = 'left:0;top:0;width:100%;height:100%';
    i.sizes = '(max-width: 760px) 140vw, 100vw';   /* (a phone shows half of it at a time: 2160 is sharp enough there) */ i.srcset = SRC;
    loads.push(i.decode()); stage.append(i);
  }
  /* ── Life in the finished hero (Rishav, 2026-12-21): pieces the finished hero is drawn without, drawn here and kept moving,
     gently. images/hero/ambient.json holds them (tools/render-hero-layers.mjs … ambient), each placed like the layers.
     Only movement and fading, so the browser never redraws them (the graphics card moves them); it all waits for the
     arrival to end and stops whenever it can't be seen. Reduced motion, or ?motion=0: they stand still. ── */
  const MOTION = !matchMedia('(prefers-reduced-motion: reduce)').matches && new URLSearchParams(location.search).get('motion') !== '0';
  const life = L.life = document.createElement('div'); life.className = 'life';
  const groups = [];   // each a group that moves together: the element whose being on screen lets it, and how to start or stop it
  let traffic = null, ferry = null;
  const WAKE = 6;   // (the pieces of the ferry's wake)
  const FERRY_BOX = { left: 62, top: 76, width: 50, height: 22 };   // (% of the hero: the ferry's box)
  // the ferry's way, in % of the hero, along its waterline: from off the right edge to the Bay Bridge (fading out over the last
  // `fade`, before the near tower), at `speed` % a second, then `gap` seconds before the next comes in
  const FERRY_WAY = { from: 106, to: 72, fade: 3.5, speed: 0.6, gap: 5, enter: 1.8 };
  // (to: gone just before its bow meets the near tower's cable; speed: % of the hero a second, 1.3 was too fast (Rishav);
  // enter: the first one is already on its way as the hero arrives, its bow this far in from the right edge (Rishav: it came too late))
  loads.push(fetch('images/hero/ambient.json').then((r) => r.json()).then((A) => {
    // each drawing is shown as one picture (made here from its drawing: nothing more to download), in a box where the drawing
    // was, which is what moves. Drawn in the page, its hundreds of shapes made the browser sort out its layers again on every
    // frame of the arrival, about two thirds of that work. The picture runs past its box by PAD each side, so what the drawing
    // puts past its edge (glows, the ferry's reflection) still shows.
    const PAD = 0.25, pics = [];
    const svg = (p, cls, parent = life, edit) => {
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [x, y, w, h] = p.viewBox.split(' ').map(Number);
      e.setAttribute('viewBox', [x - w * PAD, y - h * PAD, w * (1 + 2 * PAD), h * (1 + 2 * PAD)].join(' ')); e.setAttribute('preserveAspectRatio', 'none'); e.innerHTML = p.svg;
      edit?.(e);
      const d = document.createElement('div'); d.className = `${cls} pic`; if (parent === life) d.style.cssText = p.box; parent.append(d);
      const i = new Image(); i.alt = ''; i.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(e)], { type: 'image/svg+xml' }));
      d.append(i); pics.push(i.decode().catch(() => {})); return d;
    };
    const box = (p, cls) => { const d = document.createElement('div'); d.className = cls; d.style.cssText = p.box; life.append(d); return d; };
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
    groups.push({ el: base, set: (go) => life.classList.toggle('moving', go) });
    // the Bay Bridge's traffic: tiny cars both ways, two lanes each, at a steady speed (so slower to the eye far off), fading
    // behind the towers' legs and top boxes and into the distance at the city's end. Placed in layout() (they move by px).
    if (A.traffic) {
      const T = A.traffic, road = document.createElement('div'); road.className = 'traffic'; life.append(road);
      const xs = T.lanes.flatMap((l) => l.keys.map((k) => k[1])), ys = T.lanes.flatMap((l) => l.keys.map((k) => k[2]));
      const spot = document.createElement('i'); spot.className = 'traffic-spot'; road.append(spot);   // (where the road is, to know when it's on screen)
      spot.style.cssText = `left:${Math.min(...xs)}%;top:${Math.min(...ys)}%;width:${Math.max(...xs) - Math.min(...xs)}%;height:${Math.max(0, Math.min(100, Math.max(...ys)) - Math.min(...ys))}%`;
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const COLOURS = ['#f6f5f0', '#d4d8de', '#f6f5f0', '#c93a30', '#e8e1d0', '#5d84c4', '#f6f5f0', '#b9bec6', '#e9b949'];   // (light, mostly, to show on the dark road)
      const cars = [];
      T.lanes.forEach((lane, i) => {
        const n = 4 + (i % 2);   // (cars in the lane)
        for (let c = 0; c < n; c++) {
          const el = document.createElement('i'); el.className = 'car'; el.style.background = COLOURS[Math.floor(rnd() * COLOURS.length)];
          road.append(el); cars.push({ el, lane, phase: (c + rnd() * 0.7) / n, anim: null });
        }
      });
      traffic = { T, cars, duration: 64000 };
      groups.push({ el: spot, set: (go) => cars.forEach((c) => (go ? c.anim?.play() : c.anim?.pause())) });
    }
    // the ferry: once the hero has arrived it comes in from off the right edge and crosses the near water in a straight line
    // to the Bay Bridge, fading out as it gets there; a little later the next one comes in from the right. Its wake trails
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
      spot.style.cssText = `left:${X(FERRY_WAY.to)}%;top:${Y(F.at[1] - 3)}%;width:${((100 - FERRY_WAY.to) / C.width) * 100}%;height:${(5 / C.height) * 100}%`;
      groups.push({ el: spot, set: (go) => parts.forEach((q) => (go ? q.anim?.play() : q.anim?.pause())) });
    }
    return Promise.all(pics);   // (ready before the hero is)
  }));
  // the fog over the Bay: a second copy of its picture (already loaded for the arrival) drifting in from the ocean side as it
  // thickens, then thinning away, over and over. Kept behind Twin Peaks and the city by a mask made of their own pictures,
  // set once it first moves (a mask costs the browser while things under it move, so not during the arrival).
  const fog = document.createElement('div'); fog.className = 'fog-drift'; fog.style.cssText = boxes.fog;
  // (two copies, rolling in turn, so some of it is always on the move: one alone, faint and slow, could not be seen, Rishav)
  for (const later of [false, true]) { const i = new Image(); i.alt = ''; i.src = `${folder}/fog.webp`; if (later) i.className = 'later'; fog.append(i); }
  life.append(fog);
  const fogMask = () => {
    const pics = [`${folder}/bay.webp`, `${folder}/peaks.webp`].map((u) => `url("${u}")`);
    for (const k of ['maskImage', 'webkitMaskImage']) fog.style[k] = ['linear-gradient(#000, #000)', ...pics].join(', ');
    fog.style.maskComposite = 'subtract, add, add'; fog.style.webkitMaskComposite = 'source-out, source-over, source-over';
    fog.style.maskRepeat = fog.style.webkitMaskRepeat = 'no-repeat';
    placeFog();
  };
  groups.push({ el: fog, set: (go) => { if (go && !fog.style.maskComposite) fogMask(); fog.classList.toggle('drifting', go); } });
  await Promise.all(loads);
  stage.append(life);
  if (!MOTION) life.classList.add('still');
  // moving only while it can be seen: the arrival over, its piece on screen (a phone shows one side), the page in front
  const seen = new Map();
  const watch = new IntersectionObserver((list) => { list.forEach((e) => seen.set(e.target, e.isIntersecting)); moving(); });
  groups.forEach((g) => watch.observe(g.el));
  let arrived = false;
  const moving = () => {
    const on = MOTION && arrived && !document.hidden;
    for (const g of groups) g.set(on && seen.get(g.el) !== false);
  };
  document.addEventListener('visibilitychange', moving);

  // the cars' paths, in px for this size of the hero (each keeps its place along its lane when the size changes)
  function placeCars() {
    if (!traffic) return;
    const { T, cars, duration } = traffic, rad = Math.PI / 180, B = 20;   // (B: a car's box in px before it is shaped)
    const SIZE = 2.4;   // (true to size they are about a pixel: larger, to be seen at all)
    const len = (T.car.len / 100) * S.w * SIZE, wid = (T.car.wid / 100) * S.w * SIZE;
    const [ux, uy, vx, vy] = [Math.cos(T.car.angle * rad), Math.sin(T.car.angle * rad), Math.cos(T.car.across * rad), Math.sin(T.car.across * rad)];
    const frames = new Map();
    for (const lane of T.lanes) frames.set(lane, lane.keys.map(([offset, x, y, s, o]) => {
      const a = (ux * len * s) / B, b = (uy * len * s) / B, c = (vx * wid * s) / B, d = (vy * wid * s) / B;
      const X = (x / 100) * S.w, Y = (y / 100) * S.height;
      return { offset, opacity: o, transform: `matrix(${a}, ${b}, ${c}, ${d}, ${X - (a + c) * B / 2}, ${Y - (b + d) * B / 2})` };
    }));
    for (const car of cars) {
      const at = car.anim ? car.anim.currentTime : car.phase * duration, was = car.anim && car.anim.playState === 'running';
      car.anim?.cancel();
      car.anim = car.el.animate(frames.get(car.lane), { duration, iterations: Infinity, easing: 'linear' });
      car.anim.currentTime = at; if (!was) car.anim.pause();
    }
  }

  // the ferry's way, in % of the hero: in from the right along the near side, then round and round
  // the fog's mask: Twin Peaks' and the city's pictures, placed in px where they are on the hero, relative to the fog's box
  function placeFog() {
    const f = document.querySelector('.life .fog-drift'); if (!f || !f.style.maskComposite) return;
    const pct = (n) => Object.fromEntries(boxes[n].split(';').filter(Boolean).map((kv) => kv.split(':')).map(([k, v]) => [k, parseFloat(v) / 100]));
    const F = pct('fog'), at = (n) => { const b = pct(n); return [(b.left - F.left) * S.w, (b.top - F.top) * S.height, b.width * S.w, b.height * S.height]; };
    const [bay, peaks] = ['bay', 'peaks'].map(at);
    const size = ['100% 100%', `${bay[2]}px ${bay[3]}px`, `${peaks[2]}px ${peaks[3]}px`].join(', '), pos = ['0 0', `${bay[0]}px ${bay[1]}px`, `${peaks[0]}px ${peaks[1]}px`].join(', ');
    f.style.maskSize = f.style.webkitMaskSize = size; f.style.maskPosition = f.style.webkitMaskPosition = pos;
  }
  function placeFerry() {
    if (!ferry) return;
    const { F, parts } = ferry, W = FERRY_WAY, travel = (W.from - W.to) / W.speed, loop = travel + W.gap;
    const [hx, hy] = F.at, unit = (F.px / 100) * S.w;   // (px per boat px)
    // where the boat is t seconds into a crossing, and how much of it shows
    const at = (t) => { const x = t < travel ? W.from - W.speed * t : W.to; return [x, t < travel ? Math.min(1, Math.max(0, (x - W.to) / W.fade)) : 0]; };
    const frame = ([x, shown], q) => {
      const dx = ((x - hx) / 100) * S.w;
      if (q.wake === undefined) return { transform: `translate(${dx}px, 0px)`, opacity: shown };
      return { transform: `translate(${dx}px, 0px) scale(${unit * (1 + q.wake * 0.18)}, ${unit * (1 + q.wake * 0.28)})`, opacity: +(shown * 0.6 * (1 - q.wake / WAKE) ** 1.2).toFixed(3) };
    };
    const lag = (q) => (q.wake === undefined ? 0 : (1.1 + q.wake * 1.0) * 1.3 / W.speed);   // (how many seconds behind the boat each piece of its wake is: as far behind at any speed)
    const step = 0.25, mod = (t) => ((t % loop) + loop) % loop;
    // (with motion off it rests where it was drawn before, in front of Alcatraz, its wake behind it)
    // (with motion, the first one starts with its bow W.enter in from the right edge; `ahead`: how far its bow is ahead of hx)
    const ahead = hx - parseFloat(F.box.match(/left:([\d.]+)/)[1]);
    const start = MOTION ? (W.from - (100 - W.enter + ahead)) / W.speed : (W.from - hx) / W.speed;
    for (const q of parts) {
      if (q.wake !== undefined) { q.el.style.width = '54px'; q.el.style.height = '6px'; q.el.style.left = `${((hx - FERRY_BOX.left) / 100) * S.w - 27}px`; q.el.style.top = `${((hy - FERRY_BOX.top) / 100) * S.height - 3}px`; }
      const keys = [];
      for (let t = 0; t <= loop + 1e-6; t += step) keys.push(frame(at(Math.min(t, loop)), q));
      const was = q.anim, running = was && was.playState === 'running', time = was ? was.currentTime : mod(start - lag(q)) * 1000;
      was?.cancel();
      q.anim = q.el.animate(keys, { duration: loop * 1000, iterations: Infinity, easing: 'linear' });
      q.anim.currentTime = time;
      if (!running) q.anim.pause();
    }
  }

  /* ── Where things stand ── */
  let S = {}, spots = [], drawnFor = '';
  const size = {};   // each moving piece's width and height, measured here (reading them while each frame is being written made the browser work out its styles again, up to 11 times a frame)
  function layout() {
    S = sky.place();
    stage.style.top = `${S.top}px`; stage.style.width = `${S.w}px`; stage.style.height = `${S.height}px`;
    for (const n of [...SLIDE.map(([n]) => n), ...LANDMARKS]) size[n] = [L[n].offsetWidth || 1, L[n].offsetHeight || 1];
    placeCars(); placeFerry(); placeFog();
    // the moon and sun: the same height, in the open sky between the nav bar and the summits (not too low on a tall screen), and never too small on a phone
    const u = Math.min(Math.max(S.w, 760) / 100, (S.peak - S.nav) / 6), r = u * 2.4;
    const y = Math.max(S.nav + r, S.nav + Math.min((S.peak - S.nav) * 0.46, S.h * 0.16));
    spots = [{ x: S.w * 0.09, y }, { x: S.w * 0.91, y }];
    orbs.forEach((el) => el.style.setProperty('--u', `${u}px`));
    line.style.top = `${S.phone ? y + r * 1.6 + (S.peak - y - r) * 0.42 : y}px`;   // on a phone, in the open sky under the moon or sun
    if (drawnFor !== `${S.w}x${S.h}`) { drawnFor = `${S.w}x${S.h}`; drawStars(u); }
  }

  // the stars, as the hero scatters them: crowded and bright at the far left, gone before the dawn; none on the moon or the docked name
  function drawStars(u) {
    const w = S.w * 0.41, h = S.top + S.height * 0.5, dpr = Math.min(2, devicePixelRatio || 1);
    stars.width = w * dpr; stars.height = h * dpr; stars.style.width = `${w}px`; stars.style.height = `${h}px`;
    const g = stars.getContext('2d'); g.scale(dpr, dpr);
    let a = 7; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const count = Math.round(Math.min(420, 240 * h / (S.w * 0.27) * Math.min(1, S.w / 760)));
    const named = lockup.querySelector('.lockup-name').offsetWidth * 0.75 + 110;
    for (let i = 0; i < count; i++) {
      const t = rnd() ** 1.4, x = t * w, y = rnd() * h, bright = rnd() < 0.06;
      const d = (bright ? 0.22 + rnd() * 0.12 : 0.07 + rnd() ** 3 * 0.18) * u, o = (0.35 + rnd() * 0.65) * (1 - t) ** 1.3;
      if (o < 0.04 || Math.hypot(x - spots[0].x, y - spots[0].y) < u * 2.2 || (y < S.nav && x < named)) continue;
      if (bright) { const k = g.createRadialGradient(x, y, 0, x, y, d * 3); k.addColorStop(0, `rgba(200,215,255,${0.45 * o})`); k.addColorStop(1, 'rgba(200,215,255,0)'); g.fillStyle = k; g.fillRect(x - d * 3, y - d * 3, d * 6, d * 6); }
      g.fillStyle = `rgba(255,255,255,${o})`; g.beginPath(); g.arc(x, y, d / 2, 0, 7); g.fill();
    }
  }

  const put = (el, transform, opacity = 1) => { el.style.transform = transform; el.style.opacity = String(opacity); el.style.visibility = opacity > 0.001 ? 'visible' : 'hidden'; };
  // the mountains, back to front, each from its own side: [piece, side (-1 left, 1 right), when it starts (s)]
  const SLIDE = [['annapurna', -1, 0.7], ['shasta', 1, 0.7], ['hills1', -1, 0.9], ['yosemite', 1, 0.9], ['hills2', -1, 1.1], ['diablo', 1, 1.1], ['hills3', -1, 1.3]];
  const LONG = 3.8;   // seconds (script.js `form`); the times below are in seconds too
  const glide = (a, b, t) => { const v = Math.min(1, Math.max(0, (t - a) / (b - a))); return 1 - (1 - v) ** 3; };   // quick to start, a long soft landing

  function render(q) {
    const t = q * LONG;
    // the handover, from the pieces to the finished hero (Rishav: the lights, the shadows, the reflections and the middle's haze settled
    // late and awkwardly). The landmarks are made in context now (tools/render-hero-layers.mjs … context): stacked, the pieces are the
    // finished hero, lamps, reflections, haze and all, so the light is whole as the landmarks come in. Once everything has landed (the landmarks,
    // at 3.1 s) the finished hero takes their place in one frame, the same picture, with nothing to see. (Cross-fading the two, as
    // before, let the sky through where both are see-through, and the light dipped and came back.)
    const done = t >= 3.12, keep = done ? 0 : 1;
    stage.style.transform = `translateY(${sky.shift(q)}px)`; stage.style.visibility = 'visible';
    const lit = ease(0.7, 2, t);
    put(stars, 'none', lit);
    orbs.forEach((el, i) => put(el, `translate(${spots[i].x}px, ${spots[i].y + (1 - lit) * S.h * 0.05}px)`, lit));
    // the water and the haze over it, with the light in the middle, first
    ['water', 'haze'].forEach((n) => put(L[n], 'none', ease(0.6, 1.4, t) * keep));
    put(L.middle, 'none', MIDDLE_ON ? ease(0.6, 1.4, t) * keep : 0);
    // the mountains, in from the sides (an eighth of the screen's width)
    SLIDE.forEach(([n, side, from]) => {
      const e = glide(from, from + 1.1, t);
      put(L[n], `translateX(${side * (1 - e) * S.w * 0.125 / size[n][0] * 100}%)`, ease(from, from + 0.7, t) * keep);
    });
    // the fog, rolling in: a soft edge crossing it from the left (the ocean) to the right, as it thickens
    const roll = glide(1.3, 2.6, t);
    R.fog.edge.style.transform = `translateX(${roll * 60}%)`; R.fog.i.style.transform = `translateX(${roll * -150}%)`;
    put(L.fog, `translateX(${(1 - roll) * -3}%)`, ease(1.3, 1.9, t) * keep);
    // the line, as the landmarks emerge: fading in and settling
    const said = ease(2.05, 3.05, t);
    put(line, `translate(0, calc(-50% + ${(1 - said) * 10}px))`, said);
    // every landmark at once, emerging from the bottom up: a soft edge rising through each, and a little lift
    const up = glide(2.0, 3.1, t);
    LANDMARKS.forEach((n) => {
      if (!EDGE) return put(L[n], `translateY(${(1 - up) * 0.07 * S.height / size[n][1] * 100}%)`, ease(2.0, 2.75, t) * keep);
      R[n].edge.style.transform = `translateY(${up * -60}%)`; R[n].i.style.transform = `translateY(${up * 150}%)`;
      put(L[n], `translateY(${(1 - up) * 0.025 * S.height / size[n][1] * 100}%)`, ease(2.0, 2.3, t) * keep);
    });
    put(L.land, 'none', done ? 1 : q > 0 ? 0.004 : 0);   // (all but invisible from the first, so a large screen has it ready in time)
    // the life (the pyre and its firelight, the cars, the ferry) comes with the landmarks and rises with them, rather than with the finished
    // hero at the end: its light settles with everything else's (Rishav). (All but invisible even at rest, so the browser has its pieces ready.)
    put(L.life, EDGE ? 'none' : `translateY(${(1 - up) * 0.07 * S.height}px)`, Math.max(0.004, ease(2.0, 2.75, t)));
    if (arrived !== (q >= 0.999)) { arrived = q >= 0.999; moving(); }
  }
  return { layout, render };
};
