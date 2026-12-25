/* Wick and the townsfolk. Jointed figures posed procedurally; the townsfolk's pose is a
 * pure function of where they are, so they un-walk when the minute runs backwards. */
(function () {
  'use strict';
  const { Kit } = R, G = () => new THREE.Group(), PI = Math.PI;
  const LOOK = {
    wick: { coat: '#d9bd84', knit: '#b08f58', trim: '#e0a63a', trousers: '#6b3a63', cuff: '#8f5a86', skin: '#efb98f', hair: '#c9501f', tip: '#f3a035', scarf: '#d8432f', hat: 'flame', boots: '#3a2226', s: 1 },
    fisher: { coat: '#c98a2b', trim: '#8c5a1c', trousers: '#3d4a52', skin: '#d99a72', hair: '#e8e2d8', scarf: '#3b5f6b', hat: 'souwester', boots: '#27343a', s: 1.02, beard: 1 },
    docker: { coat: '#7d3b32', trim: '#c9b48a', trousers: '#2f3a4e', skin: '#8d5a3e', hair: '#1d1518', scarf: '#c9b48a', hat: 'cap', boots: '#1c1a22', s: 1.08, wide: 1.2 },
    girl: { coat: '#b9476a', trim: '#f0d9a8', trousers: '#5a3550', skin: '#f0c19c', hair: '#c9622a', scarf: '#f0d9a8', hat: 'bow', boots: '#4a2433', s: .74 }
  };
  R.person = kind => {
    const L = LOOK[kind], W = L.wide || 1, root = G(), body = G(), P = {}; root.add(body); root.scale.setScalar(L.s);
    const part = (parent, x, y, z, f) => { const g = G(); g.position.set(x, y, z); const k = new Kit(); f(k); k.a = k.a.map(p => p || 8); if (k.p.length) { const m = k.build(); g.add(m); } parent.add(g); return g; };
    // facing +x. z is left/right of the body.
    P.hips = part(body, 0, .66, 0, k => { });
    const wick = kind === 'wick'; // candle-cream jumper, plum dungarees, hair like a flame
    P.torso = part(P.hips, 0, 0, 0, k => {
      if (wick) {
        k.lathe([[0, -.02], [.19, -.02], [.208, .07], [.215, .2], [.205, .34], [.15, .45], [.075, .5]], 0, 0, 0, L.coat, 'none', 14); for (const [y, q] of [[.17, .213], [.27, .207], [.36, .188]]) k.torus(q, .013, 0, y, 0, L.knit, 'none', PI / 2);
        k.lathe([[0, -.21], [.15, -.21], [.195, -.13], [.213, 0], [.224, .08], [.214, .09], [0, .09]], 0, 0, 0, L.trousers, 'none', 14); k.box(.05, .2, .23, .205, .09, 0, L.trousers, 'none', 0, 0, .1); k.box(.02, .08, .12, .236, .13, 0, L.cuff, 'none', 0, 0, .1);
        for (const z of [-1, 1]) { k.rope(.2, .28, z * .095, .03, .455, z * .12, .022, L.trousers); k.rope(.03, .455, z * .12, -.2, .1, z * .07, .022, L.trousers); k.ball(.024, .222, .27, z * .09, L.trim); }
        return;
      }
      k.lathe([[.0, -.24], [.29 * W, -.26], [.25 * W, -.05], [.185 * W, .14], [.205 * W, .33], [.15 * W, .46], [.07, .5]], 0, 0, 0, L.coat, 'none', 12);
      k.torus(.19 * W, .025, 0, .1, 0, L.trim, 'none', PI / 2);
      for (let i = 0; i < 3; i++) k.ball(.022, .2 * W, .18 + i * .09, .05, L.trim);
    });
    P.scarf0 = part(P.torso, 0, .47, 0, k => { k.torus(.115, .055, 0, 0, 0, L.scarf, 'none', PI / 2); k.torus(.105, .045, .01, .05, 0, L.scarf, 'none', PI / 2 + .15); });
    P.tail = []; let par = P.scarf0;
    if (kind === 'wick' || kind === 'girl') for (let i = 0; i < 5; i++) { const t = part(par, i ? -.15 : -.09, 0, 0, k => k.box(.17, .028, .1 + i * .012, -.075, -.014, 0, i === 4 ? L.trim : L.scarf)); P.tail.push(t); par = t; }
    P.head = part(P.torso, .015, .56, 0, k => {
      k.ball(.17, .01, .13, 0, L.skin, 'none', .95, 1.08, .92); k.ball(.045, .185, .1, 0, L.skin, 'none', 1.35, .85, .85);
      k.ball(.178, -.025, .16, 0, L.hair, 'none', .95, .98, .98);
      for (const s of [-1, 1]) { k.ball(.026, .152, .155, s * .062, '#fbf4e6', 'none', .6, 1.25, 1); k.ball(.0145, .168, .152, s * .06, '#170d14', 'none', .6, 1.3, 1); k.box(.014, .014, .06, .16, .205, s * .065, L.hair, 'none', s * .25); k.ball(.035, 0, .12, s * .16, L.skin); }
      k.box(.012, .012, .07, .165, .035, 0, '#6b2a2a');
      if (L.beard) { k.ball(.13, .06, .03, 0, L.hair, 'none', .95, .8, .95); }
      if (L.hat === 'flame') { // no hat: a tousled mop, tipped with gold like small flames
        k.ball(.172, -.035, .225, 0, L.hair, 'none', 1.02, .86, 1.04);
        const lock = (x, y, z, q, n, dx, dy, curl) => { for (let i = 0; i < n; i++) { const u = i / (n - 1); k.ball(q * (1 - u * .82), x + dx * u - curl * u * u, y + dy * u, z * (1 - u * .5), u > .72 ? L.tip : L.hair, 'none', 1, 1.15, 1); } };
        lock(-.02, .29, .02, .1, 7, .0, .16, .1); lock(.08, .27, .05, .07, 6, .07, .09, .03); lock(-.1, .27, -.05, .09, 7, -.08, .13, .08); lock(-.14, .2, .07, .085, 6, -.11, .06, .05); lock(-.15, .12, -.03, .08, 6, -.1, .0, .03); lock(.03, .28, -.09, .07, 6, .03, .12, .05);
      } else if (L.hat === 'souwester') { k.cyl(.27, .2, .05, -.04, .2, 0, L.trim, 'none', 14, 0, 0, .12); k.ball(.185, -.02, .22, 0, L.coat, 'none', 1, .75, 1); }
      else if (L.hat === 'cap') { k.cyl(.19, .2, .08, -.02, .23, 0, '#39455c', 'none', 14); k.box(.16, .02, .22, .17, .23, 0, '#262f40', 'none', 0, 0, -.12); }
      else { k.ball(.1, -.16, .2, 0, L.hair); k.ball(.06, -.15, .32, .07, L.scarf, 'none', 1, .7, 1.4); k.ball(.06, -.15, .32, -.07, L.scarf, 'none', 1, .7, 1.4); }
    });
    P.leg = [-1, 1].map(s => { const u = part(P.hips, 0, -.05, s * .095 * W, k => k.cyl(.075, .088, .3, 0, -.3, 0, L.trousers, 'none', 8)); u.low = part(u, 0, -.3, 0, k => { k.cyl(.066, .074, .24, 0, -.22, 0, L.trousers, 'none', 8); if (wick) k.cyl(.094, .094, .065, 0, -.165, 0, L.cuff, 'none', 10); k.cyl(.082, .085, .13, 0, -.27, 0, L.boots, 'none', 8); k.box(.25, .09, .13, .05, -.31, 0, L.boots); }); return u; });
    P.arm = [-1, 1].map(s => { const u = part(P.torso, 0, .4, s * .2 * W, k => { k.ball(.075, 0, 0, 0, L.coat); k.cyl(.052, .068, .25, 0, -.25, 0, L.coat, 'none', 8); }); u.low = part(u, 0, -.25, 0, k => { k.cyl(.047, .054, .2, 0, -.19, 0, L.coat, 'none', 8); k.cyl(...(wick ? [.07, .066, .06] : [.062, .062, .045]), 0, -.2, 0, wick ? L.knit : L.trim, 'none', 8); k.ball(.052, 0, -.235, 0, L.skin); }); return u; });
    if (kind === 'wick') {
      const h = P.pole = part(P.arm[1].low, 0, -.23, 0, k => { k.cyl(.016, .013, 1.0, 0, -.28, 0, '#6b4526', 'none', 6); k.torus(.06, .012, .055, .72, 0, L.trim, 'none', 0, 0, 0); });
      const l = P.lamp = part(h, .11, .7, 0, k => {
        k.cyl(.1, .1, .025, 0, -.36, 0, '#b8842c', 'metal', 8); k.cyl(.1, .03, .07, 0, -.13, 0, '#b8842c', 'metal', 8);
        for (let i = 0; i < 4; i++) k.cyl(.009, .009, .22, Math.cos(i * PI / 2 + .78) * .085, -.34, Math.sin(i * PI / 2 + .78) * .085, '#b8842c', 'none', 5);
        k.torus(.035, .007, 0, -.03, 0, '#b8842c');
      });
      P.flame = part(l, 0, -.24, 0, k => { k.ball(.052, 0, 0, 0, '#ffcf6a', 'glow', .85, 1.5, .85); });
      P.hood = part(l, 0, -.35, 0, k => k.cyl(.115, .115, .24, 0, 0, 0, '#22304a', 'metal', 8)); P.hood.visible = false;
      P.glow = R.glow('#ff9a3c', 3.2, .55); l.add(P.glow); P.glow.position.y = -.24;
      P.light = new THREE.PointLight('#ffae55', 26, 11, 1.7); P.light.position.set(.1, 0, .4); l.add(P.light);
    }
    body.traverse(o => { if (o.isMesh) o.castShadow = true; });

    let yaw = .5, lean = 0, squash = 1, air = 0, look = 0;
    // s: {x,y,vx,vy,ground,face,dist,t,hood,lit,push,talk,back}
    function pose(s, dt) {
      const k = r => 1 - Math.exp(-r * dt), run = Math.min(1, Math.abs(s.vx) / 5), ph = s.dist * 3.05 / L.s, sn = Math.sin(ph), cs = Math.cos(ph);
      const ty = s.face > 0 ? .42 : PI - .42; yaw += (ty - yaw) * k(16); // three-quarter turn toward camera
      root.position.set(s.x, s.y, s.z || 0); root.rotation.y = -yaw + (s.face > 0 ? .0 : 0);
      air += ((s.ground ? 0 : 1) - air) * k(18); lean += (run * .2 - lean) * k(10);
      const br = Math.sin(s.t * 2.1) * (1 - run);
      squash += (1 - squash) * k(12); if (s.land) squash = .82; if (s.hop) squash = 1.14;
      body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      P.hips.position.y = .66 + run * (Math.abs(cs) * .055 - .035) * (1 - air) + br * .004; P.hips.rotation.z = -lean - air * .08 * Math.sign(s.vy || 1);
      P.torso.rotation.y = sn * .16 * run; P.head.rotation.z = lean * .75 + br * .015 + (s.talk ? Math.sin(s.talk * 9) * .07 : 0); P.head.rotation.y = -.25;
      P.leg.forEach((l, i) => {
        const q = i ? sn : -sn, c2 = i ? cs : -cs; let u = q * .95 * run, lo = -(Math.max(0, c2) * 1.35 + .16) * run;
        const up = s.vy > 0; const au = i ? (up ? 1.0 : .55) : (up ? -.45 : -.25), al = i ? (up ? -1.5 : -.7) : (up ? -.5 : -.35);
        u += (au - u) * air; lo += (al - lo) * air; l.rotation.z = u; l.low.rotation.z = lo;
      });
      const A0 = P.arm[0], A1 = P.arm[1]; A0.rotation.z = sn * .95 * run + air * 1.7 + br * .03; A0.low.rotation.z = .35 + run * .75; A0.rotation.x = .12 + air * .45;
      if (P.pole) { // lantern arm stays up and forward
        A1.rotation.z = 1.02 + sn * .1 * run + air * .5 + br * .02; A1.low.rotation.z = .55; A1.rotation.x = -.18;
        const w = P.hips.rotation.z + A1.rotation.z + A1.low.rotation.z; P.pole.rotation.z = -w - .25; P.lamp.rotation.z = .25 + Math.sin(ph * 2) * .16 * run + Math.sin(s.t * 1.7) * .04 - s.vy * .035 * air;
        const fl = .88 + .12 * Math.sin(s.t * 13) * Math.sin(s.t * 7.3), on = s.lit * (1 - s.hood);
        P.flame.scale.setScalar(Math.max(.001, s.lit * fl)); P.hood.visible = s.hood > .5; P.light.intensity = (.0 + 26 * on) * fl; P.glow.material.opacity = .55 * on * fl;
      } else { A1.rotation.z = -sn * .95 * run + (s.talk ? 1.2 + Math.sin(s.talk * 7) * .5 : 0); A1.low.rotation.z = .4 + run * .7 + (s.talk ? .7 : 0); }
      P.tail.forEach((t, i) => { const f = run + air * .8; t.rotation.z = (i ? 0 : 1.35 * (1 - Math.min(1, f)) - .15 - s.vy * .05) + Math.sin(s.t * (3 + 7 * f) - i * 1.1) * (.07 + .2 * f); t.rotation.y = Math.sin(s.t * 2.3 - i) * .12; });
    }
    return { root, P, pose };
  };
})();
