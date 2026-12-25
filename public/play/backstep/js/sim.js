/* BACKSTEP rules engine. No DOM, no rendering, fixed step, fully deterministic.
 *
 * The one rule: world time T is measured in METRES WALKED. Walking right adds to T,
 * walking left takes it back, standing still stops it. Every moving thing in the
 * world is a pure function of T. So at any static spot T = x + offset, and every
 * puzzle is about changing that offset:
 *   - being carried by something moves you without spending time
 *   - hooding the lantern lets you walk without moving time (costs oil)
 *   - lending the flame to an object holds it in its own moment
 */
(function (G) {
  'use strict';
  const C = {
    DT: 1 / 120, W: 0.6, H: 1.6, SPD: 5, ACC: 60, AIR: 45, G: 26, JV: 9.85,
    FALL: 1.18, APEX: 0.72, TURN: 2.1, CATCH_UP: 0.14, // snappier fall, a little hang at the top, quick turns, ledge forgiveness
   
    TOE: 0.15, COYOTE: 0.1, BUF: 0.13, STEP: 0.35, PIN_R: 3, USE_R: 1.1, CATCH: 45
  };
  const HW = C.W / 2, E = 1e-6;

  // keys: [T, xLeft, yTop, ease?]   ease applies to the segment that ENDS at that key
  function track(keys, T, o) {
    const n = keys.length;
    if (T <= keys[0][0]) { o.x = keys[0][1]; o.y = keys[0][2]; return o; }
    if (T >= keys[n - 1][0]) { o.x = keys[n - 1][1]; o.y = keys[n - 1][2]; return o; }
    let i = 1; while (keys[i][0] < T) i++;
    const a = keys[i - 1], b = keys[i];
    let u = (T - a[0]) / (b[0] - a[0]);
    if (b[3] === 'fall') u = u * u; else if (b[3] === 'smooth') u = u * u * (3 - 2 * u);
    o.x = a[1] + (b[1] - a[1]) * u; o.y = a[2] + (b[2] - a[2]) * u;
    return o;
  }
  const keysOf = (d, flags) => (d.alt && flags[d.flag] ? d.alt : d.keys);

  function create(lv) {
    const S = {
      lv, x: lv.start[0], y: lv.start[1], vx: 0, vy: 0, T: lv.start[2] ?? lv.start[0],
      face: 1, on: -2, coyote: 0, buf: 0, oil: lv.oil || 0, hood: false, dT: 0,
      pin: -1, flags: {}, taken: {}, dead: null, done: false, ev: [], tick: 0,
      m: (lv.movers || []).map(() => ({ x: 0, y: 0, px: 0, py: 0, lt: 0 }))
    };
    lv.movers = lv.movers || [];
    S.m.forEach((m, i) => { m.lt = S.T; track(keysOf(lv.movers[i], S.flags), m.lt, m); m.px = m.x; m.py = m.y; });
    return S;
  }
  function clone(S) {
    return {
      lv: S.lv, x: S.x, y: S.y, vx: S.vx, vy: S.vy, T: S.T, face: S.face, on: S.on,
      coyote: S.coyote, buf: S.buf, oil: S.oil, hood: S.hood, dT: S.dT, pin: S.pin,
      flags: Object.assign({}, S.flags), taken: Object.assign({}, S.taken),
      dead: S.dead, done: S.done, ev: [], tick: S.tick,
      m: S.m.map(m => ({ x: m.x, y: m.y, px: m.px, py: m.py, lt: m.lt }))
    };
  }

  const live = (d, m) => !d.ghost && (!d.solid || (m.lt >= d.solid[0] && m.lt <= d.solid[1]));

  // visit every solid as (x0,x1,y0,y1,oneWay,index); static index = -1. Return true to stop.
  function each(S, f) {
    const st = S.lv.solids;
    for (let i = 0; i < st.length; i++) { const s = st[i]; if (s[0] > S.x + 2 || s[1] < S.x - 2) continue; if (f(s[0], s[1], s[2], s[3], s[4] === 1, -1)) return true; }
    const md = S.lv.movers;
    for (let i = 0; i < md.length; i++) {
      const d = md[i], m = S.m[i]; if (m.x > S.x + 2 || m.x + d.w < S.x - 2 || !live(d, m)) continue;
      if (f(m.x, m.x + d.w, m.y - d.h, m.y, !!d.oneWay, i)) return true;
    }
    return false;
  }
  const hit = (S, x, y, skip) => each(S, (a, b, c, d, ow, i) =>
    !ow && i !== skip && x + HW > a + E && x - HW < b - E && y + C.H > c + E && y < d - E);

  const firm = S => S.lv.solids.some(s => Math.abs(s[3] - S.y) < 2e-3 && S.x + HW > s[0] + E && S.x - HW < s[1] - E);
  const toe = (x, a, b) => Math.min(x + HW - a, b - (x - HW));
  function moveX(S, dx, skip) {
    if (!dx) return 0;
    const x0 = S.x; let nx = x0 + dx, stepTo = null;
    each(S, (a, b, c, d, ow, i) => {
      if (ow || i === skip) return false;
      if (S.y + C.H <= c + E || S.y >= d - E) return false;
      const over = nx + HW > a + E && nx - HW < b - E;
      if (!over) return false;
      // Low moving things (the cart) only lift you once your foot is clearly over them. When you walk
      // off the front as the cart stops, its lip can still be under your heel, and turning round must
      // not count as climbing back on, because that would undo the ride.
      if (i >= 0 && S.on !== -2 && d > S.y && d - S.y <= C.STEP && toe(nx, a, b) < C.TOE && (dx > 0) === (x0 < (a + b) / 2)) return false;
      if (d - S.y <= (S.on !== -2 ? C.STEP : S.vy < 2 ? C.CATCH_UP : -1) && !hit(S, nx, d, i)) { stepTo = Math.max(stepTo ?? -1e9, d); return false; }
      if (dx > 0 && x0 + HW <= a + 1e-3) nx = Math.min(nx, a - HW);
      else if (dx < 0 && x0 - HW >= b - 1e-3) nx = Math.max(nx, b + HW);
      return false;
    });
    if (stepTo !== null && !hit(S, nx, stepTo, skip)) S.y = stepTo;
    S.x = nx;
    return nx - x0;
  }
  function moveY(S, dy) {
    const y0 = S.y; let ny = y0 + dy, on = -2;
    each(S, (a, b, c, d, ow, i) => {
      if (S.x + HW <= a + E || S.x - HW >= b - E) return false;
      if (dy <= 0) { if (y0 >= d - (ow && S.on === -2 ? C.CATCH_UP : 1e-3) && ny <= d) { if (d >= ny) { ny = d; on = i; } } }
      else if (!ow && y0 + C.H <= c + 1e-3 && ny + C.H > c) ny = Math.min(ny, c - C.H);
      return false;
    });
    const blocked = Math.abs(ny - (y0 + dy)) > E;
    S.y = ny;
    if (dy <= 0) { S.on = on; if (on !== -2) S.vy = 0; }
    else { S.on = -2; if (blocked) S.vy = Math.min(S.vy, 0); }
  }

  const boxDist = (S, i) => {
    const d = S.lv.movers[i], m = S.m[i];
    const dx = Math.max(m.x - (S.x + HW), S.x - HW - (m.x + d.w), 0);
    const dy = Math.max(m.y - d.h - (S.y + C.H), S.y - m.y, 0);
    return Math.hypot(dx, dy);
  };
  // What E would do right now: {k:'lever',i} | {k:'pin',i} | {k:'recall'} | null
  function target(S) {
    const lv = S.lv, L = lv.levers || [];
    for (let i = 0; i < L.length; i++)
      if (Math.abs(S.x - L[i].x) < C.USE_R && Math.abs(S.y - L[i].y) < 1.2) return { k: 'lever', i };
    if (!lv.pin) return null;
    let best = -1, bd = C.PIN_R;
    for (let i = 0; i < lv.movers.length; i++) {
      if (!lv.movers[i].pin || i === S.pin) continue;
      const d = boxDist(S, i); if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0) return { k: 'pin', i: best };
    return S.pin >= 0 ? { k: 'recall', i: S.pin } : null;
  }
  function act(S) {
    const t = target(S); if (!t) { S.ev.push('nope'); return; }
    if (t.k === 'lever') { const L = S.lv.levers[t.i]; S.flags[L.flag] = !S.flags[L.flag]; S.ev.push('lever'); }
    else if (t.k === 'pin') { S.pin = t.i; S.ev.push('pin'); }
    else { S.pin = -1; S.ev.push('recall'); }
  }
  const kill = (S, why) => { if (!S.dead) { S.dead = why; S.ev.push('dead'); } };

  function jetOn(j, T) { const u = (((T - (j.ph || 0)) % j.per) + j.per) % j.per; return u < j.on; }

  function step(S, I) {
    S.ev.length = 0;
    if (S.dead || S.done) return S;
    const lv = S.lv, DT = C.DT; S.tick++;
    if (I.act) act(S);

    // 1. walk. The distance actually covered is what drives time.
    const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0), acc = (S.on !== -2 ? C.ACC : C.AIR) * DT, tv = dir * C.SPD, turn = dir * S.vx < 0 ? C.TURN : 1;
    S.vx += Math.max(-acc * turn, Math.min(acc * turn, tv - S.vx)); if (dir) S.face = dir;
    const wasHood = S.hood;
    S.hood = !!(I.hood && lv.hood && S.oil > 0);
    if (S.hood !== wasHood) S.ev.push(S.hood ? 'hood' : 'unhood');
    const want = S.vx * DT, got = moveX(S, want, -9);
    if (Math.abs(got) < Math.abs(want) - 1e-5) S.vx = got / DT;
    if (S.hood) { S.oil = Math.max(0, S.oil - Math.abs(got)); S.dT = 0; } else { S.T += got; S.dT = got; }

    // 2. the world follows T
    for (let i = 0; i < S.m.length; i++) {
      const m = S.m[i], d = lv.movers[i]; m.px = m.x; m.py = m.y;
      if (i !== S.pin) { const e = S.T - m.lt, cap = C.CATCH * DT; m.lt += Math.max(-cap, Math.min(cap, e)); }
      track(keysOf(d, S.flags), m.lt, m);
    }
    // 3. ride what you stand on
    if (S.on >= 0) {
      const m = S.m[S.on];
      if (!live(lv.movers[S.on], m)) S.on = -2;
      // Solid floor holds you and this is below it: a bridge falling away from your heel, or a lift you just
      // stepped off onto a ledge. Let it go without you, instead of pulling you down into the floor.
      else if (m.y < S.y - 1e-6 && firm(S)) S.on = -1;
      else { const dx = m.x - m.px; S.y = m.y; if (dx) moveX(S, dx, S.on); if (m.y > m.py && hit(S, S.x, S.y, S.on)) kill(S, 'crush'); }
    }
    // 4. get shoved by the rest
    for (let i = 0; i < S.m.length && !S.dead; i++) {
      const d = lv.movers[i], m = S.m[i]; if (d.oneWay || i === S.on || !live(d, m)) continue;
      const a = m.x, b = m.x + d.w, c = m.y - d.h, t = m.y;
      if (!(S.x + HW > a + E && S.x - HW < b - E && S.y + C.H > c + E && S.y < t - E)) continue;
      if (S.on !== -2 && t > S.y && t - S.y <= C.STEP && toe(S.x, a, b) < C.TOE) continue;
      const pt = m.py, pc = m.py - d.h;
      if (S.y >= pt - 0.05) { S.y = t; S.on = i; S.vy = 0; }
      else if (S.y + C.H <= pc + 0.05) { if (S.on !== -2) kill(S, 'crush'); else { S.y = c - C.H; S.vy = Math.min(S.vy, 0); } }
      else if (S.x < (a + b) / 2) S.x = a - HW; else S.x = b + HW;
      if (!S.dead && hit(S, S.x, S.y, i)) kill(S, 'crush');
    }
    if (S.dead) return S;

    // 5. jump and fall
    S.coyote = S.on !== -2 ? C.COYOTE : S.coyote - DT;
    S.buf = I.jump ? C.BUF : S.buf - DT;
    const was = S.on, vy0 = S.vy;
    if (S.buf > 0 && S.coyote > 0) { S.vy = C.JV; S.buf = S.coyote = 0; S.on = -2; S.ev.push('jump'); }
    else if (S.vy > 3.5 && !I.jumpHeld) S.vy = 3.5;
    S.vy = Math.max(S.vy - C.G * (S.vy < -1.4 ? C.FALL : Math.abs(S.vy) <= 1.4 && I.jumpHeld ? C.APEX : 1) * DT, -22);
    moveY(S, S.vy * DT);
    if (was === -2 && S.on !== -2 && vy0 < -2) S.ev.push('land');
    if (S.on !== -2 && was === -2) S.coyote = C.COYOTE;

    // 6. pickups, hazards, exit
    const O = lv.flasks || [];
    for (let i = 0; i < O.length; i++) if (!S.taken[i] && Math.abs(S.x - O[i][0]) < 0.7 && Math.abs(S.y - O[i][1]) < 1.4) {
      S.taken[i] = 1; S.oil = Math.min(lv.maxOil, S.oil + O[i][2]); S.ev.push('oil');
    }
    const J = lv.jets || [];
    for (let i = 0; i < J.length; i++) { const j = J[i]; if (S.x + HW > j.x0 && S.x - HW < j.x1 && S.y < j.y1 && S.y + C.H > j.y0 && jetOn(j, S.T)) kill(S, 'steam'); }
    if (S.y < (lv.killY ?? -2.2)) kill(S, 'fall');
    if (S.on !== -2 && Math.abs(S.x - lv.exit[0]) < 0.6 && Math.abs(S.y - lv.exit[1]) < 0.5) { S.done = true; S.ev.push('done'); }
    return S;
  }
  // Does a hint apply to this player right now? `late` is how far ahead of your own steps the evening is.
  const fits = (S, q) => !(q.when && !S.flags[q.when]) && !(q.unless && S.flags[q.unless]) && !(q.late && (S.T - S.x < q.late[0] || S.T - S.x > q.late[1]));
  G.Sim = { fits, C, create, clone, step, target, track, keysOf, jetOn, live };
})(typeof window !== 'undefined' ? window : globalThis);
