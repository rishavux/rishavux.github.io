/* ═══════════════════════════════════════════════════════════
   The plane that is the opening screen's arrow (Rishav, 2026-12-25).

   It is the hero's own plane, seen from above, its nose to the foot
   of the screen, as if diving. On the scroll it eases out of the dive
   and levels off, rolling onto its side, in the place and pose in
   which the hero's plane hovers, which then takes over
   (hero-options.js, aloft()). It rides up with the sky (sky.shift())
   and keeps its height over the summits, which come up under it: it
   is never among the mountains or the landmarks (Rishav: "it should
   just remain in the skyspace"). In, it bows a little to the left;
   back, a little to the right, nosing over into the dive.

   The whole move is handed to the browser as keyframes, like the dock
   move (fly() in script.js), so nothing the landscape needs can hold
   it up.

   Its pictures, rolled 28 to 118 degrees, are one sheet of 36, drawn
   by tools/make-plane-roll.mjs.
═══════════════════════════════════════════════════════════ */
window.PLANE = { width: 0.07, least: 65, over: [-0.011, 0.007], phone: 0.145, tablet: 0.07, from: [0.2, 0.025] };   // (a tad smaller and lower since 2027-01-01 (Rishav), at rest too (--plane-rest in style.css, planeGapWide and planeDrop in script.js); it was 0.08, 74, [-0.001, 0.021] and 0.165. its width, and how far over the summits (on a phone the second), in shares of the hero's width; never narrower than `least` px; its width on a phone, as large as at rest on the opening screen (Rishav, 2026-12-25; it was 0.27, then 0.115), and where it comes from, in shares of the screen's)
// Where it hovers over the hero, worked out from the sky's own measures alone (hero-sky.js, place()): so it can fly there before the hero's pictures have come (in a very low window, no higher than the nav bar's foot)
window.planeSpot = (S) => {
  const P = window.PLANE, wide = S.phone ? S.view * P.phone : Math.max(S.w * P.width, P.least), tall = wide / 2.03;
  return { wide, tall, S, x: (S.view - wide) / 2, y: Math.max(S.nav * 0.8, (S.phone && !window.MENU.matches ? S.summit - S.view * P.tablet : S.peak - S.w * P.over[+S.phone]) - tall) };   // (upright tablets: closer over the summits, or it was in the one-liner's way, Rishav, 2027-01-01)
};
window.openingPlane = ({ ease }) => {
  const ROLL = { from: 28, step: 90 / 35, across: 6, box: 72 };           // (as in tools/make-plane-roll.mjs; box: a picture's width in metres, the plane's middle in its middle)
  const LONG = 61, DRAWN = { wide: 64.83, x: 33.83, y: 16.09 };           // the plane's length in metres; and plane.svg: its width, and where the plane's middle is in it
  const FLY = {
    in: 1900, back: 1500,      // ms: how long it moves: the first of the arrival's 3800, with the dock move; the last of the way back's 2500 (script.js, form and unform)
    bow: 0.6,                  // how far it bows to the side, in lengths of the hovering plane
    nod: 0.18,                 // how far it sinks and rises, at rest, in lengths of the plane there (Rishav: so that it's clear to scroll)
    dip: 0.2,                  // how far it dives on before it pulls out, in lengths of the plane at rest
    clear: { dip: 0.34, in: [0.3, 0.94], back: [0.24, 0.86] },   // in a wide window (a desktop's) it dives on this far, and climbs only from and to these shares of its way, when the title's box has left, so that the two never come close (Rishav, 2026-12-26: "the plane sort of touches the box")
    short: 0.74,               // how long it looks at rest, for its wings: tipped away from us, as it dives (Rishav: it looked very long)
  };
  const el = document.getElementById('flyer'), sway = el.querySelector('i'), sheet = el.querySelector('.sheet'), [day, night] = el.querySelectorAll('img'), trail = el.querySelector('.trail'), streaks = [...trail.querySelectorAll('s')];   // (its contrail)
  let rest = { x: 0, y: 0, u: 1 }, hover = null, base = 100, at = 'rest', anims = [];   // (u: px to the metre; base: the box's own size)

  /* ── One place on it ── */
  const placed = ({ x, y, h, u, f = 1 }) => `translate(${(x - base / 2).toFixed(2)}px, ${(y - base / 2).toFixed(2)}px) rotate(${h.toFixed(2)}deg) scale(${(u * f * ROLL.box / base).toFixed(4)}, ${(u * ROLL.box / base).toFixed(4)})`;
  const rolled = (deg) => { const n = Math.min(35, Math.max(0, Math.round((deg - ROLL.from) / ROLL.step))), one = 100 / ROLL.across; return `translate(${-(n % ROLL.across) * one}%, ${-Math.floor(n / ROLL.across) * one}%)`; };
  // the contrail, from the engines: either side of the plane from above, one over the other from the side, a little aslant there, as the hero's plane is drawn
  const wake = (deg) => {
    const rad = Math.PI / 180, side = Math.cos(deg * rad) / Math.cos(ROLL.from * rad), wide = 4.45 + 5.35 * (Math.sin(deg * rad) - Math.sin(ROLL.from * rad)) / (1 - Math.sin(ROLL.from * rad)), m = base / ROLL.box;
    return { turn: `${(-6.2 * side).toFixed(2)}deg`, at: [2.55 * side - wide, 2.55 * side + wide].map((v) => `0px ${(v * m).toFixed(2)}px`) };
  };
  const trailed = ({ turn, at: [a, b] }) => { trail.style.rotate = turn; streaks[0].style.translate = a; streaks[1].style.translate = b; };
  function stand() {   // still, on the opening screen; or not there, the hero's own plane hovering
    el.style.visibility = at === 'hero' ? 'hidden' : 'visible';
    if (at === 'waits') { el.style.transform = placed({ ...hover, h: 0 }); sheet.style.transform = rolled(ROLL.from); trailed(wake(ROLL.from)); }
    if (at === 'rest') { el.style.transform = placed({ ...rest, h: 90, f: FLY.short }); sheet.style.transform = rolled(90); trailed(wake(90)); }
    el.classList.toggle('diving', at === 'rest');
  }

  // the keyframes, by the clock. sky(ms): how far the sky still has to rise (px) at that moment of the arrival, or of the way back, which lasts `all` ms
  function flight(toHero, sky, all) {
    const N = 90, down = sky(toHero ? 0 : all), from = rest.y - down, long = rest.u * LONG, bow = FLY.bow * hover.u * LONG, wait = toHero ? 0 : Math.max(0, all - FLY.back), lasts = toHero ? FLY.in : Math.min(FLY.back, all);   // (from: where in the sky it stands at rest)
    const up = from > hover.y - 0.33 * long, [climbs, by] = hover.roomy ? FLY.clear[toHero ? 'in' : 'back'] : [0, up ? (toHero ? 0.5 : 0.38) : 0.8], dip = hover.roomy ? FLY.clear.dip : up ? 0 : FLY.dip;   // (up: at rest it is lower than the summits will be, on an upright tablet or a phone on its side: it climbs before they show, and going back waits until they have gone)
    // so low a window (a phone on its side) that it would have to cross the name to get above the summits: it goes where it is, and comes where it hovers
    if (from - hover.y > 1.3 * long) return Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N, v = toHero ? t : 1 - t, there = v > 0.4;
      return { offset: t, wake: wake(there ? ROLL.from : 90), opacity: there ? ease(0.7, 1, v) : 1 - ease(0, 0.22, v), where: placed(there ? { ...hover, h: 0, y: hover.y + sky(wait + t * lasts) } : { ...rest, h: 90, f: FLY.short }), roll: rolled(there ? ROLL.from : 90) };
    });
    return Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N, v = toHero ? t : 1 - t, rides = sky(wait + t * lasts);   // (v: 0 diving, 1 hovering)
      const level = toHero ? ease(0, 0.62, v) : ease(0.12, 0.86, v), turned = toHero ? ease(0, 0.72, v) : ease(0.06, 0.9, v);
      const high = from + (hover.y - from) * ease(climbs, by, v) + dip * long * (toHero ? ease(0, hover.roomy ? 0.24 : 0.18, v) * (1 - ease(hover.roomy ? 0.3 : 0.18, hover.roomy ? 0.8 : 0.6, v)) : 0);
      const side = (toHero ? -bow * ease(0, 0.42, v) * (1 - ease(0.34, 1, v)) : bow * ease(1, 0.52, v) * (1 - ease(0.6, 0, v))) * 1.25;
      const u = rest.u + (hover.u - rest.u) * ease(0.1, 1, v), f = FLY.short + (1 - FLY.short) * level;
      return { offset: t, wake: wake(90 - (90 - ROLL.from) * level), where: placed({ x: rest.x + (hover.x - rest.x) * ease(0, 1, v) + side, y: high + rides, h: 90 * (1 - turned), u, f }), roll: rolled(90 - (90 - ROLL.from) * level) };
    });
  }

  return {
    FLY, el,
    // spot: where the arrow stands on the opening screen (its middle) and how long the plane is there; over: where the hero's plane hovers (hero-options.js), or null without the hero
    layout(spot, over) {
      rest = { x: spot.x, y: spot.y, u: spot.long / LONG };
      hover = over && { x: over.x + over.wide * DRAWN.x / DRAWN.wide, y: over.y + over.wide * DRAWN.y / DRAWN.wide, u: over.wide / DRAWN.wide, S: over.S, roomy: over.S.view > 640 && over.S.view > screenHigh() * 1.2 && screenHigh() >= 560 };   // (roomy: a desktop's window)
      base = Math.ceil(Math.max(rest.u, hover ? hover.u : 0) * ROLL.box); el.style.width = el.style.height = `${base}px`; el.style.setProperty('--m', `${(base / ROLL.box).toFixed(3)}px`);
      el.style.setProperty('--nod', `${(this.nod(spot.long) * base / (rest.u * FLY.short * ROLL.box)).toFixed(1)}px`);   // (in its own box, which is drawn smaller)
      stand();
    },
    // off it goes, or on from `from` ms, after a change of size. drift: how far the hovering plane was from its middle just then; it eases out of that
    // sky, all: see flight()
    fly(toHero, sky, all, from = 0, drift = null) {
      this.ground(); if (!hover) return;
      const dipped = getComputedStyle(sway).transform, drawn = toHero ? streaks.map((s) => { const { transform, opacity } = getComputedStyle(s); return { transform, opacity }; }) : drift?.drawn; at = 'flying';
      const frames = flight(toHero, sky, all), time = { duration: toHero ? FLY.in : Math.min(FLY.back, all), delay: toHero ? 0 : Math.max(0, all - FLY.back), fill: 'both' };
      el.style.transform = frames[0].where; sheet.style.transform = frames[0].roll; trailed(frames[0].wake); stand();
      anims = [el.animate(frames.map(({ offset, where, opacity = 1 }) => ({ offset, transform: where, opacity })), time), sheet.animate(frames.map(({ offset, roll }) => ({ offset, transform: roll, easing: 'step-end' })), time),
        trail.animate(frames.map(({ offset, wake }) => ({ offset, rotate: wake.turn })), time), ...streaks.map((s, n) => s.animate(frames.map(({ offset, wake }) => ({ offset, translate: wake.at[n] })), time))];
      const start = toHero ? dipped : drift && `translate(${drift.x / hover.u * base / ROLL.box}px, ${drift.y / hover.u * base / ROLL.box}px) rotate(${drift.turn}rad)`;
      if (!from && start && start !== 'none') anims.push(sway.animate([{ transform: start }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }));
      if (!from && drawn) streaks.forEach((s, i) => anims.push(s.animate([drawn[i], { transform: 'none', opacity: 1 }], { duration: 480, easing: 'ease-out' })));
      if (from) anims.forEach((a) => { a.currentTime = from; });
    },
    ground() { anims.forEach((a) => a.cancel()); anims = []; },
    set(where) { this.ground(); at = where; stand(); },   // 'rest'; 'hero': the hero's own plane has taken over; 'waits': over the hero's place, its pictures still to come (scrolled on early: it used to vanish then, Rishav, 2026-12-29)
    at: () => at,
    // the moonlit picture over the other, on phones (0 to 1); each loaded only when it is wanted
    light(dark) {
      for (const [img, much, name] of [[day, dark < 1, 'plane-roll'], [night, dark > 0, 'plane-roll-night']]) if (much && !img.getAttribute('src')) img.src = pic(`images/hero/${name}.webp`);
      if (night.style.opacity !== String(dark)) { night.style.opacity = String(dark); day.style.opacity = dark === 1 ? '0' : '1'; }
    },
    nod: (long) => long * FLY.nod,
    gone(v) { if (at === 'flying') el.style.visibility = v ? 'hidden' : 'visible'; },   // (the hero's own has taken over)
    failed(then) { for (const img of [day, night]) img.addEventListener('error', then, { once: true }); },
  };
};
