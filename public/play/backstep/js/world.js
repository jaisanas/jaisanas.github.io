/* Builds a level's scene and draws it for a given sim state. Everything that is not the
 * hero (weather, birds, clouds, ships, cranes) is a function of T, never of the clock. */
(function () {
  'use strict';
  const { Kit, NOISE } = R, PI = Math.PI, T3 = THREE, lerp = (a, b, u) => a + (b - a) * u;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const TH = {
    quay: { A: '#2b5f8c', B: '#c78fa6', C: '#ffdcb4', cl: '#eab0a6', sun: '#ffc48a', sp: [.8, .46], cloud: .55, fog: '#b98f9e', fn: 26, ff: 190, key: '#ffd9a8', ki: 2.7, sky: '#8fc3e0', gnd: '#7a4a62', hi: 1.5, ink: '#140d20', tint: '#fff',
      wall: ['#c9785a', '#d9a066', '#a8574c', '#7f8f8a', '#c4935e', '#93667a'], roof: ['#3f5f70', '#8c4038', '#54465f'], stone: '#a89a92', top: '#b3a59b', rain: 0, embers: 0, paper: 0, birds: 14 },
    roofs: { A: '#15113f', B: '#5a3a94', C: '#f07a9a', cl: '#6d54a8', sun: '#ff86ac', sp: [.34, .44], cloud: .45, fog: '#6d4a92', fn: 24, ff: 170, key: '#d9c6ff', ki: 2.3, sky: '#8a86e0', gnd: '#6b3560', hi: 1.55, ink: '#0f0a22', tint: '#fff',
      wall: ['#6a5a8c', '#8a5a7c', '#54609a', '#9a6a72'], roof: ['#3d4f86', '#7a3f66', '#46407a'], stone: '#7f7a9c', top: '#8b86ad', rain: 900, embers: 0, paper: 0, birds: 0 },
    tower: { A: '#040e24', B: '#0e2f52', C: '#1f6478', cl: '#1d4a66', sun: '#4f86a8', sp: [.7, .74], cloud: .55, fog: '#3c7688', fn: 26, ff: 190, key: '#e6f6ff', ki: 2.2, sky: '#9ccbe0', gnd: '#24485c', hi: 1.45, ink: '#07131f', tint: '#fff',
      wall: ['#b9cbc8', '#a9c0c2', '#c6d2cb'], roof: ['#b8413a', '#2f5f70'], stone: '#dfe6df', top: '#8fb0b2', rain: 0, embers: 26, paper: 0, birds: 5 }
  };
  const LZ = 1.35, BRASS = '#d79a36', IRON = '#4a4a5e', WOOD = '#9a6a42', WOOD2 = '#7a4e34', STEEL = '#52798a', STEEL2 = '#31566a', PAINT = '#eef2ea', SIGNAL = '#c8443a';

  // ---------- scenery ----------
  function house(k, r, x, z, w, h, d, th, y0, o) {
    o = o || {}; const c = o.c || th.wall[r() * th.wall.length | 0], rc = th.roof[r() * th.roof.length | 0], pat = r() < .5 ? 'brick' : 'plaster', zf = z + d / 2;
    k.box(w, h, d, x, y0, z, c, pat); k.box(w + .16, .5, d + .16, x, y0, z, th.stone, 'stone'); k.box(w + .3, .18, d + .3, x, y0 + h - .18, z, th.stone);
    const cols = Math.max(1, Math.floor((w - .5) / 1.35)), rows = Math.max(1, Math.floor((h - 1.1) / 1.85)), sx = (w - .3) / cols;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const wx = x - (w - .3) / 2 + sx * (i + .5), wy = y0 + .95 + j * 1.85; if (j === 0 && i === (cols >> 1) && !o.nodoor) { k.box(1.02, 1.75, .14, wx, y0 + .12, zf, th.stone); k.box(.8, 1.6, .1, wx, y0 + .12, zf + .05, r() < .5 ? '#3f6b6b' : '#7a3b34', 'plank'); k.ball(.04, wx + .28, y0 + .9, zf + .14, BRASS); continue; }
      const lit = r() < .42; k.box(.86, 1.2, .1, wx, wy - .08, zf, th.stone); k.box(.68, 1.0, .06, wx, wy + .02, zf + .04, lit ? '#ffc46a' : '#2a3452', lit ? 'glow' : 'none');
      k.box(.05, 1.0, .06, wx, wy + .02, zf + .07, th.stone); k.box(.68, .05, .06, wx, wy + .56, zf + .07, th.stone); k.box(1.0, .09, .24, wx, wy - .12, zf + .08, th.stone);
      if (r() < .35) for (const s of [-1, 1]) k.box(.3, 1.08, .05, wx + s * .56, wy - .02, zf + .05, rc, 'plank'); if (r() < .22) { k.box(.8, .16, .2, wx, wy - .05, zf + .2, WOOD2); for (let q = 0; q < 4; q++) k.ball(.1, wx - .3 + q * .2, wy + .15, zf + .2, q % 2 ? '#d8566a' : '#5f8f56'); }
    }
    const rh = Math.min(2.4, .9 + r() * 1.3) * (w < 5 ? 1 : 1.15); k.gable(w, rh, d, x, y0 + h, z, rc, 'tile', r() < .55);
    for (let i = 0, n = 1 + (r() * 2 | 0); i < n; i++) { const cx = x + (r() - .5) * w * .7, ch = 1 + r() * .8; k.box(.5, ch + rh * .5, .5, cx, y0 + h + rh * .3, z + (r() - .3) * d * .3, th.wall[0], 'brick'); k.box(.62, .12, .62, cx, y0 + h + rh * .8 + ch, z + (r() - .3) * d * .3, th.stone); }
    if (r() < .6) { k.cyl(.05, .05, h, x + w / 2 - .12, y0, zf + .08, IRON, 'none', 6); }
  }
  function farTown(th, r, x0, x1) {
    const k = new Kit();
    for (const [z, n, hh, y] of [[-30, 7, 2.2, -3.5], [-42, 8, 2.8, -3]]) for (let i = 0; i < n; i++) {
      const span = (x1 - x0) + -z * 1.7, x = (x0 + x1) / 2 - span / 2 + span * (i + r() * .7) / n, w = 4 + r() * 5, h = hh * (.7 + r() * .8), c = th.wall[r() * th.wall.length | 0], rc = th.roof[r() * th.roof.length | 0];
      k.box(w, h + 12, 5, x, y - 12, z, c); if (r() < .25) { k.cyl(w * .33, w * .33, 3 + r() * 4, x, y + h, z, c, 'none', 9); k.cyl(w * .42, .02, 3 + r() * 2, x, y + h + 5, z, rc, 'none', 9); } else k.gable(w, 1.5 + r() * 2.6, 5, x, y + h, z, rc, 'none', r() < .6, .3);
      if (r() < .5) k.box(.7, 2, .7, x + (r() - .5) * w * .6, y + h + 1, z, c);
      for (let q = 0; q < 4; q++) if (r() < .55) k.box(.6, .95, .1, x + (r() - .5) * w * .75, y + h * (.25 + r() * .6), z + 2.55, '#ffc873', 'glow');
    }
    return k.build({ noCast: 1 });
  }
  // Lowmere on the move. A house as cargo: walls, roof, lit windows, a skirt of planks where it was lifted.
  function cargo(k, r, th, x, y, z, w, h) {
    const c = th.wall[r() * th.wall.length | 0]; k.box(w, h, 4, x, y, z, c, 'none'); k.box(w + .5, .5, 4.5, x, y - .1, z, WOOD2, 'none'); k.gable(w, 1.4 + r() * 1.6, 4, x, y + h, z, th.roof[r() * th.roof.length | 0], 'none', r() < .5, .3); if (r() < .6) k.box(.7, 2.2, .7, x + w * .25, y + h + .6, z, c);
    for (let wy = y + .8; wy < y + h - 1.2; wy += 2) for (let wx = x - w / 2 + 1; wx < x + w / 2 - .6; wx += 1.7) k.box(.75, 1.05, .1, wx, wy, z + 2.02, r() < .55 ? '#ffc873' : '#2a3452', r() < .55 ? 'glow' : 'none');
  }
  function ship(r, th, L, hull) { // waterline at y = 0
    const k = new Kit(), H = 4.6, sh = new T3.Shape([[-L / 2 + 3, -2], [L / 2 - 7, -2], [L / 2 - 3, H * .5], [L / 2 + 1.5, H + 3.4], [L / 2 - 6, H], [-L / 2 + 5, H], [-L / 2 + 4, H + 1.8], [-L / 2 - 1, H + 1.8]].map(p => new T3.Vector2(...p)));
    k.geo(new T3.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false }), 0, 0, -4, hull, 'none'); k.box(L - 5.5, .45, 8.3, -1.2, H * .74, 0, '#f6ecd6'); k.box(L - 8.5, 1.1, 8.2, -1.8, -.3, 0, '#b8413a'); for (let x = -L / 2 + 5; x < L / 2 - 6; x += 2.6) k.geo(new T3.CylinderGeometry(.36, .36, .2, 10), x, H * .42, 4.05, '#ffd58a', 'glow', PI / 2);
    k.cyl(1.5, 1.35, 7.5, -L / 2 + 5, H + 1, -2.6, '#b8413a', 'none', 12); k.cyl(1.42, 1.38, 1.3, -L / 2 + 5, H + 7, -2.6, '#2a2430', 'none', 12); k.cyl(1.47, 1.45, .8, -L / 2 + 5, H + 5, -2.6, '#f6ecd6', 'none', 12);
    for (let x = -L / 2 + 7.5; x < L / 2 - 11;) { const w = 3.6 + r() * 3, h = 3 + r() * 3; cargo(k, r, th, x + w / 2, H, .5, w, h); if (r() < .45) { cargo(k, r, th, x + w / 2, H + h + 2.4, -1.5, w * .8, 2.6); k.box(w, .4, 4.6, x + w / 2, H + h + 2, -1.5, WOOD); } x += w + .7; }
    const cx = L * .1; k.box(3, 9, 3, cx, H, -3.4, th.stone, 'none'); k.cyl(2.3, 0, 5.5, cx, H + 9, -3.4, th.roof[0], 'none', 4, 0, PI / 4); k.box(1, 1.6, .1, cx, H + 6.4, -1.85, '#ffc873', 'glow'); // the chapel went aboard first
    for (const m of [-L * .36, L * .33]) { k.cyl(.28, .16, 17, m, H, 2, '#3a2a30', 'none', 6); k.ball(.45, m, H + 17.2, 2, '#ffd070', 'glow'); } const a = -L * .36, b = L * .33, y = H + 16.4; // mast to mast, a string of flags
    for (let i = 0, px = a, py = y; i < 14; i++) { const u = (i + 1) / 14, nx = lerp(a, b, u), ny = y - Math.sin(u * PI) * 2.4; k.rope(px, py, 2, nx, ny, 2, .06, '#2a2030'); k.geo(new T3.ConeGeometry(.42, 1, 3), nx, ny - .55, 2, ['#c8443a', '#e0b85a', '#f0e6d0', '#3f8f8a'][i % 4], 'none', PI, 0, 0); px = nx; py = ny; }
    return k.build({ noCast: 1 });
  }
  function dockCrane(r, th) { // stands on the shore and swings houses out over the water
    const g = new T3.Group(), k = new Kit(), c = '#3f7f86', y0 = -6, H = 25; for (const s of [-1, 1]) { k.box(.7, H - y0, .7, s * 1.9, y0, 0, c, 'none'); } for (let y = y0 + 2; y < H - 3; y += 3.6) { k.box(.3, 5.2, .3, 0, y - .6, 0, c, 'none', 0, 0, .8); k.box(3.8, .3, .3, 0, y, 0, c); }
    k.box(26, .9, 1, 6, H, 0, c, 'none'); k.box(3.4, 2.6, 2.4, -6, H - 1, 0, '#54465f'); k.box(3, 2.6, 2.4, 0, H - 2.8, .6, '#e0b85a'); k.box(1.2, 1, .1, .5, H - 1.8, 1.85, '#ffe0a0', 'glow'); k.box(.5, 5, .5, 0, H + .8, 0, c); k.rope(0, H + 5.6, 0, 17, H + .8, 0, .1, '#2a2030'); k.rope(0, H + 5.6, 0, -6, H + 1, 0, .1, '#2a2030'); g.add(k.build({ noCast: 1 }));
    const load = new T3.Group(), q = new Kit(); cargo(q, r, th, 0, -9, 0, 5.4, 3.8); for (const s of [-1, 1]) q.rope(s * 2.6, -5.2, 0, 0, 0, 0, .09, '#2a2030'); q.rope(0, 0, 0, 0, 30, 0, .09, '#2a2030'); load.add(q.build({ noCast: 1 })); g.add(load); g.userData = { load, H }; return g;
  }
  function lampPost(k, x, y, z) { k.cyl(.2, .14, .3, x, y, z, '#2c4a4a', 'none', 8); k.cyl(.075, .055, 2.6, x, y + .3, z, '#2c4a4a', 'none', 8); k.torus(.13, .03, x, y + 1.1, z, BRASS, 'none', PI / 2); k.box(.7, .05, .05, x, y + 2.45, z, '#2c4a4a'); k.cyl(.13, .2, .07, x, y + 2.9, z, '#2c4a4a', 'none', 6); for (let i = 0; i < 6; i++) k.cyl(.015, .015, .5, x + Math.cos(i * PI / 3) * .2, y + 2.95, z + Math.sin(i * PI / 3) * .2, '#2c4a4a', 'none', 4); k.cyl(.27, .04, .22, x, y + 3.45, z, '#2c4a4a', 'none', 6); k.ball(.05, x, y + 3.7, z, BRASS); }

  // ---------- things that move ----------
  const LOOKS = {
    crate(k, w, h) { k.box(w, h, 2.2, 0, -h, 0, WOOD, 'plank'); for (const s of [-1, 1]) for (const y of [-h, -.16]) k.box(w + .06, .16, .1, 0, y, s * 1.1, WOOD2); for (const s of [-1, 1]) k.box(.16, h, .1, s * (w / 2 - .06), -h, 1.12, WOOD2); k.box(.13, Math.hypot(w, h) * .82, .07, 0, -h * .5 - Math.hypot(w, h) * .41, 1.13, WOOD2, 'none', 0, 0, Math.atan2(w, h)); },
    barge(k, w, h) { k.box(w, .22, 3, 0, -.22, 0, WOOD, 'plank'); k.box(w - .1, h, 2.8, 0, -h - .1, 0, '#3f6b7a', 'plank'); k.box(w + .1, .16, 3.12, 0, -.5, 0, '#d8b25a'); k.box(w - .8, 1.4, 2.5, 0, -2.4, 0, '#7a3b34', 'plank'); k.box(1.6, 1.25, 1, -.9, 0, -1.7, '#d9a066', 'plaster'); k.box(1.9, .12, 1.3, -.9, 1.25, -1.7, '#7a3b34'); k.box(.5, .5, .05, -.9, .5, -1.18, '#ffc46a', 'glow'); k.cyl(.2, .16, 1.2, 1.2, 0, -1.7, '#7a3b34', 'metal', 10); k.cyl(.23, .23, .2, 1.2, .95, -1.7, '#eadcc0', 'none', 10); for (const s of [-1, 1]) k.torus(.24, .08, s * 1.5, -.75, 1.45, '#2a2432'); },
    girder(k, w, h) { const c = '#c2563c'; k.box(w, .13, 2.1, 0, -.13, 0, c, 'metal'); k.box(w, .12, 2.1, 0, -h, 0, c, 'metal'); const n = Math.round(w / .8); for (const z of [-.95, .95]) for (let i = 0; i < n; i++) { const L = Math.hypot(w / n, h * .7); k.box(.08, L, .08, -w / 2 + (i + .5) * w / n, -h / 2 - L / 2, z, c, 'none', 0, 0, (i % 2 ? 1 : -1) * Math.atan2(w / n, h * .7)); } for (const s of [-1, 1]) k.box(.3, h + .05, 2.2, s * (w / 2 - .15), -h, 0, c, 'metal'); },
    cart(k, w, h) { k.box(w, .2, 2.3, 0, -.2, 0, WOOD, 'plank'); k.box(w - .2, .08, 2, 0, -.27, 0, IRON, 'metal'); for (const x of [-w * .34, w * .34]) for (const z of [-1.08, 1.08]) k.geo(new T3.CylinderGeometry(.2, .2, .1, 14), x, .2 - h, z, '#c2563c', 'metal', PI / 2); for (const s of [-1, 1]) k.box(.1, .9, .1, s * (w / 2 - .1), 0, -1, IRON); k.box(w, .08, .08, 0, .85, -1, IRON); for (let i = 0; i < 3; i++) k.cyl(.3, .3, .7, -1 + i * .75, 0, -.72, ['#c98a2b', '#3f6b7a', '#7a3b34'][i], 'plank', 10); },
    planks(k, w, h) { k.box(w - .06, .16, 2.2, 0, -.16, 0, WOOD, 'plank'); for (const s of [-1, 1]) k.box(.18, h, 2.2, s * (w / 2 - .4), -h, 0, WOOD2); for (const s of [-1, 0, 1]) k.box(.07, .8, .07, s * (w / 2 - .15), 0, -1, WOOD2); k.box(w, .07, .07, 0, .75, -1, WOOD2); },
    gate(k, w, h, th, sea) { for (let i = 0; i < 5; i++) { k.box(.13, h, .13, 0, -h, -1.2 + i * .6, IRON, 'metal'); k.cyl(0, .09, .22, 0, -h - .14, -1.2 + i * .6, IRON, 'none', 4); } for (let y = .4; y < h; y += .8) k.box(.2, .12, 2.7, 0, -y, 0, '#6a5a5e', 'metal'); k.box(w, .3, 2.8, 0, -.3, 0, sea ? SIGNAL : '#8a5a3c', 'metal'); },
    roof(k, w, h, th) { k.box(w, .2, 2.6, 0, -.2, 0, th.roof[0], 'tile'); k.box(w - .2, h + .5, 2.3, 0, -h - .5, 0, th.wall[1], 'brick'); k.box(w - .8, .5, 1.7, .1, -h - .9, 0, th.wall[1], 'brick'); k.box(.55, 1.1, .55, w * .28, 0, -.95, th.wall[0], 'brick'); k.box(.68, .12, .68, w * .28, 1.1, -.95, th.stone); k.box(w + .14, .12, 2.74, 0, -.3, 0, th.stone); },
    lift(k, w, h, th, sea) { k.box(w, .16, 2.3, 0, -.16, 0, sea ? STEEL : '#b07a48', sea ? 'metal' : 'plank'); k.box(w, h - .1, 2.1, 0, -h, 0, sea ? SIGNAL : BRASS, 'metal'); for (const s of [-1, 1]) k.cyl(.04, .04, 40, s * (w / 2 - .12), 0, -1, IRON, 'none', 5); k.geo(new T3.TorusGeometry(.26, .06, 6, 14), 0, -.2, 1.12, sea ? PAINT : '#c2563c', 'metal'); },
    masonry(k, w, h, th) { k.box(w, h, 2.1, 0, -h, 0, '#cbb9a8', 'stone'); k.box(w * .7, .35, 1.6, -.15, -h - .3, .1, '#a89686', 'stone', 0, .1, .06); k.box(.5, .4, .6, w * .3, -h - .25, .5, '#a89686', 'stone', .3, .4, .2); k.box(w + .16, .16, 2.24, 0, -.16, 0, '#e0d0bc', 'none'); },
    bridge(k, w, h, th, sea) {
      if (sea) { // an iron gangway with rope rails
        k.box(w, .14, 2.3, 0, -.14, 0, STEEL, 'metal'); for (const z of [-1.1, 1.1]) k.box(w, h, .1, 0, -h, z, SIGNAL, 'metal'); const n = Math.max(2, Math.round(w / 1.5));
        for (let i = 0; i <= n; i++) k.cyl(.045, .045, .9, -w / 2 + .1 + i * (w - .2) / n, 0, -1.1, PAINT, 'none', 6); for (let i = 0; i < n; i++) for (const y of [.45, .85]) { const a = -w / 2 + .1 + i * (w - .2) / n, b = a + (w - .2) / n, m = (a + b) / 2; k.rope(a, y, -1.1, m, y - .09, -1.1, .025, '#d9c58c'); k.rope(m, y - .09, -1.1, b, y, -1.1, .025, '#d9c58c'); } return;
      } k.box(w, .2, 2.4, 0, -.2, 0, '#b98a5c', 'plank'); for (const z of [-1.1, 1.1]) { k.box(w, h, .16, 0, -h, z, WOOD2, 'plank'); } const n = Math.max(2, Math.round(w / 1.6)); for (let i = 0; i <= n; i++) k.box(.1, .85, .1, -w / 2 + .1 + i * (w - .2) / n, 0, -1.1, WOOD2); k.box(w, .09, .09, 0, .82, -1.1, WOOD2); for (let i = 0; i < n; i++) k.box(.09, w / n * 1.05, .09, -w / 2 + (i + .5) * w / n, -h - w / n * .5, 1.05, WOOD2, 'none', 0, 0, i % 2 ? .95 : -.95); },
    bell(k, w, h) { k.box(w, .16, 2, 0, -.16, 0, PAINT, 'metal'); k.box(w - .2, h - .1, 1.8, 0, -h, 0, SIGNAL, 'metal'); k.lathe([[.1, 1.05], [.38, 1], [.46, .55], [.62, .15], [.78, 0], [.7, .02]].map(p => [p[0], p[1]]), 0, .02, -1.55, '#5fa38f', 'metal', 18); k.torus(.62, .04, 0, .2, -1.55, '#2f6a60', 'none', PI / 2); k.torus(.14, .04, 0, 1.12, -1.55, '#2f6a60'); }
  };

  // ---------- particles as a function of T ----------
  function field(n, kind, colr) {
    const g = new T3.InstancedBufferGeometry(); g.index = new T3.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new T3.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
    const s = new Float32Array(n * 4); const r = rng(n + kind.length * 77); for (let i = 0; i < s.length; i++) s[i] = r(); g.setAttribute('aS', new T3.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const u = { uT: { value: 0 }, uC: { value: new T3.Vector3() }, uCol: { value: new T3.Color(colr) }, uV: { value: 0 } };
    const body = { rain: `vec3 q=vec3(aS.x*W-uT*.45,aS.y*H-uT*2.6*(.8+.4*aS.w),aS.z*14.-9.);vec3 w=wrap(q);w.x+=position.y*.17*.9;w.y+=position.y*.9;w.x+=position.x*.022;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);a=.42;`,
      ember: `vec3 q=vec3(aS.x*W+uT*.5+sin(uT*.6+aS.w*9.)*.6,aS.y*H+uT*(.35+.5*aS.w),aS.z*16.-11.);vec3 w=wrap(q);vec4 e=viewMatrix*vec4(w,1.);e.xy+=position.xy*(.05+.12*aS.w*aS.w);gl_Position=projectionMatrix*e;a=.95;`,
      paper: `vec3 q=vec3(aS.x*W+uT*(.7+.5*aS.w),aS.y*H-uT*.22+sin(uT*.8+aS.w*20.)*.7,aS.z*12.-9.);vec3 w=wrap(q);float t=uT*(1.+aS.w)+aS.x*6.;vec2 k=position.xy*vec2(.26,.34);vec3 o=vec3(k.x*cos(t),k.y*cos(t*.7)+k.x*sin(t)*.5,k.x*sin(t)+k.y*sin(t*.7));gl_Position=projectionMatrix*viewMatrix*vec4(w+o,1.);a=1.;sh=.6+.4*abs(cos(t));` }[kind];
    const m = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: kind === 'paper', side: T3.DoubleSide, blending: kind === 'ember' ? T3.AdditiveBlending : T3.NormalBlending, vertexShader: `attribute vec4 aS;uniform float uT;uniform vec3 uC;varying vec2 v;varying float a,sh;const float W=34.,H=19.;vec3 wrap(vec3 q){return vec3(mod(q.x-uC.x,W)-W*.5+uC.x,mod(q.y-uC.y,H)-H*.5+uC.y,q.z);}void main(){v=position.xy;sh=1.;${body}}`,
      fragmentShader: `uniform vec3 uCol;varying vec2 v;varying float a,sh;void main(){float k=${kind === 'ember' ? 'smoothstep(.5,.1,length(v))' : kind === 'paper' ? '1.' : '(1.-abs(v.y)*1.6)'};vec3 c=uCol*sh;${kind === 'paper' ? 'if(abs(v.x)>.42||abs(v.y)>.43)c=vec3(.03,.02,.05);else if(fract(v.y*5.)<.22&&abs(v.x)<.32)c*=.6;' : ''}gl_FragColor=vec4(c,a*k);}` }));
    m.frustumCulled = false; m.layers.set(1); m.userData.u = u; return m;
  }
  function water(th) {
    const u = { uT: { value: 0 }, uA: { value: new T3.Color('#1c5a78') }, uB: { value: new T3.Color(th.C) }, uF: { value: new T3.Color(th.fog) } };
    const m = new T3.Mesh(new T3.PlaneGeometry(420, 200, 1, 1), new T3.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform float uT;uniform vec3 uA,uB,uF;${NOISE}void main(){float d=length(w-cameraPosition);vec2 p=w.xz;float n=fbm(vec2(p.x*.22+uT*.05,p.y*.9-uT*.09)+fbm(p*.3+uT*.04));vec3 c=mix(uA*.62,uA*1.15,step(.46,n));c=mix(c,uB,step(.60,n)*.55);float s=vn(vec2(p.x*.9+uT*.12,p.y*3.4));c=mix(c,vec3(1.,.93,.8),step(.86,s)*.75*smoothstep(70.,14.,d));c=mix(c,uF,smoothstep(28.,150.,d)*.85);gl_FragColor=vec4(c,1.);}` }));
    m.rotation.x = -PI / 2; m.position.set(20, -1.25, -86); m.userData.u = u; return m;
  }

  // ---------- level ----------
  R.buildWorld = (lv, scene) => {
    const th = TH[lv.theme], r = rng(lv.id.length * 97 + lv.id.charCodeAt(0) * 13), root = new T3.Group(); scene.add(root);
    const W = { th, lv, root }, k = new Kit(), quay = lv.theme === 'quay', roofs = lv.theme === 'roofs', tower = lv.theme === 'tower';
    const xs = lv.solids.flatMap(s => [s[0], s[1]]), X0 = Math.min(...xs), X1 = Math.max(...xs);
    scene.fog = new T3.Fog(th.fog, th.fn, th.ff);
    const sun = new T3.DirectionalLight(th.key, th.ki); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 60 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; root.add(sun, sun.target); W.sun = sun;
    root.add(new T3.HemisphereLight(th.sky, th.gnd, th.hi));

    // static solids, dressed by look
    for (const [a, b, c, d, ow, look] of lv.solids) {
      const w = b - a, x = (a + b) / 2, h = d - c;
      if (look === 'house' && !tower) { house(k, r, x + (x > (X0 + X1) / 2 ? 0 : 0), -2.6, w, h - 0, 8, th, c, { nodoor: 1 }); }
      else if (look === 'tower' || look === 'house') { // lighthouse wall, painted in bands
        for (let y = c, i = 0; y < d; y += 3.2, i++) k.box(w, Math.min(3.2, d - y), 9, x, y, -2.4, i % 2 ? SIGNAL : th.stone, 'plaster'); k.box(w + .3, .3, 9.3, x, d - .3, -2.4, STEEL2, 'metal'); }
      else if (look === 'deck' && tower) { // iron gallery: grating, white pipe rail, curved brackets
        k.box(w, .16, 2.5, x, d - .16, 0, STEEL, 'metal'); k.box(w, h - .12, 2.2, x, c, 0, STEEL2, 'metal'); k.box(w + .04, .1, .1, x, d - .24, 1.26, PAINT);
        for (const px of [a + .3, b - .3]) k.torus(.95, .07, px + (px < x ? .95 : -.95), c - .95, -1.05, STEEL2, 'metal', 0, 0, px < x ? PI / 2 : 0, PI / 2);
        const n = Math.max(1, Math.round((w - .2) / 1.3)); for (let i = 0; i <= n; i++) { const px = a + .1 + i * (w - .2) / n; k.cyl(.04, .04, .88, px, d, -1.1, PAINT, 'none', 6); k.ball(.07, px, d + .9, -1.1, SIGNAL); }
        for (const y of [.42, .8]) k.box(w - .2, .05, .05, x, d + y, -1.1, PAINT);
      }
      else if (look === 'deck') {
        k.box(w, .2, 2.5, x, d - .2, 0, WOOD, 'plank'); k.box(w, h - .16, 2.2, x, c, 0, WOOD2, 'plank');
        for (const px of [a + .25, b - .25]) { k.box(.2, d + 1.2, .2, px, -1.2, -1.15, WOOD2); k.box(.14, 1.5, .14, px + (px < x ? .45 : -.45), c - 1.25, -1.1, WOOD2, 'none', 0, 0, px < x ? -.7 : .7); }
        for (let px = a + .1; px <= b; px += 1.25) k.box(.07, .8, .07, px, d, -1.1, WOOD2); k.box(w, .07, .07, x, d + .75, -1.1, WOOD2);
      }
      else if (look === 'crates') { const n = Math.max(1, Math.round(w / 1.05)); for (let i = 0; i < n; i++) { const cw = w / n; k.box(cw - .04, h, 2, a + cw * (i + .5), c, 0, i % 2 ? WOOD : '#a87a4a', 'plank'); for (const s of [0, h - .14]) k.box(cw - .02, .14, .08, a + cw * (i + .5), c + s, 1.02, WOOD2); } }
      else if (look === 'arch') { k.box(w, h, 3.2, x, c, -.2, th.stone, 'stone'); k.box(w + .25, .22, 3.4, x, c, -.2, tower ? SIGNAL : BRASS, 'metal'); if (h > 2) { k.box(w, c - 0, .7, x, 0, -1.75, th.stone, 'stone'); k.box(w + .3, .25, 3.5, x, d - .25, -.2, th.top, 'stone'); } }
      else { // ground
        const dp = 5.4, zc = -.55;
        k.box(w, .28, dp + .2, x, d - .28, zc, th.top, roofs ? 'tile' : quay ? 'cobble' : 'stone'); k.box(w - .1, h - .28, dp, x, c, zc, roofs ? th.wall[(r() * 3) | 0] : tower ? '#54808c' : th.stone, roofs ? 'brick' : 'stone');
        k.box(w + .1, .16, .2, x, d - .42, zc + dp / 2 + .12, tower ? SIGNAL : th.stone, 'none');
        const zf = zc + dp / 2;
        if (roofs) { for (let px = a + 1.1; px < b - .7; px += 1.9) for (let py = d - 2.2; py > d - 7; py -= 2.1) { const lit = r() < .4; k.box(.95, 1.3, .12, px, py - .1, zf, th.stone); k.box(.72, 1.05, .1, px, py, zf + .03, lit ? '#ffc46a' : '#241f45', lit ? 'glow' : 'none'); k.box(.06, 1.05, .08, px, py, zf + .07, th.stone); }
          for (let px = a + 1.5; px < b - 1; px += 3 + r() * 3) { const q = r(); if (q < .45) { const ch = 1.1 + r() * 1.1; k.box(.8, ch, .8, px, d, -2.4, th.wall[0], 'brick'); k.box(.98, .15, .98, px, d + ch, -2.4, th.stone); for (const s of [-.2, .2]) k.cyl(.12, .1, .4, px + s, d + ch + .15, -2.4, '#a8574c', 'none', 8); } else if (q < .7) { k.cyl(.04, .03, 2.3, px, d, -2.6, IRON, 'none', 5); for (let i = 0; i < 4; i++) k.box(1.1 - i * .2, .035, .035, px, d + 1.3 + i * .28, -2.6, IRON); } else { k.gable(1.6, .9, 1.4, px, d, -2.2, th.roof[1], 'tile', 1, .12); k.box(.6, .5, .05, px, d + .1, -1.42, '#ffc46a', 'glow'); } } }
        if (quay) { for (let px = a + 1.4; px < b; px += 4.3) { k.cyl(.2, .15, .42, px, d, 1.75, IRON, 'metal', 8); k.ball(.2, px, d + .46, 1.75, IRON, 'none', 1, .6, 1); if (c <= -8) k.torus(.32, .1, px + 1.2, d - .95, zf + .1, '#2a2432'); } }
        if (tower) for (let px = a + 2.5, i = 0; px < b - 1; px += 5, i++) { if (i % 2) { k.torus(.42, .12, px, d + 1.5, -3.6, PAINT); for (let q = 0; q < 4; q++) k.torus(.42, .13, px, d + 1.5, -3.59, SIGNAL, 'none', 0, 0, q * PI / 2 + .55, .45); k.box(.1, 1.3, .1, px, d, -3.7, STEEL2); } else { k.cyl(.42, .42, .9, px, d, -3.3, STEEL2, 'metal', 12); for (const y of [.12, .7]) k.torus(.42, .04, px, d + y, -3.3, PAINT, 'none', PI / 2); } }
      }
    }
    // background street on solid ground, with gaps so the harbour stays visible
    if (quay) for (const [a, b, c, d, ow, look] of lv.solids) if (!look && b - a > 5) { let x = a + 1; while (x < b - 2.5) { const w = 3.4 + r() * 2.6; if (x + w > b) break; if (r() < .62) house(k, r, x + w / 2, -8.2 - r() * 1.5, w, 3.2 + r() * 3, 4.4, th, d - .1); else { const hh = 1 + r(); k.box(w - .6, hh, .3, x + w / 2, d, -5.2, th.stone, 'brick'); for (let i = 0; i < 3; i++) k.ball(.8 + r() * .5, x + .8 + i * w * .3, d + hh + .3, -6.2, ['#5f7a4a', '#7a8a4a', '#c98a3a'][i], 'none', 1, .85, .8); } x += w + .3 + r() * 1.8; } k.box(b - a, d + 9, 9, (a + b) / 2, -9.05, -7.7, th.top, 'cobble'); }
    if (roofs) k.box(X1 - X0 + 90, 13, .5, (X0 + X1) / 2, -14.7, -17.8, '#3b3468', 'none'); // the far quay wall, so no bare sky shows between the houses
    if (roofs) for (let x = X0 - 4; x < X1 + 6; x += 5.5 + r() * 2.5) house(k, r, x, -11 - r() * 4, 4 + r() * 2.5, 5 + r() * 3.5, 4.5, th, -7.5, { nodoor: 1 });
    // cables, bunting, washing between posts
    for (let x = X0 + 6; x < X1 - 8; x += 9) if (!tower && r() < .75) { const y = 6.2 + r() * 1.8, n = 9, L = 9; let px = x, py = y; for (let i = 1; i <= n; i++) { const u = i / n, nx = x + L * u, ny = y - Math.sin(u * PI) * 1.1; k.rope(px, py, -4.6, nx, ny, -4.6, .02, '#2a2030'); if (quay && i < n) k.geo(new T3.ConeGeometry(.17, .42, 3), nx, ny - .24, -4.6, ['#d8432f', '#e0a63a', '#eadcc0', '#3f8f8a'][i % 4], 'none', PI, 0, 0); px = nx; py = ny; } k.cyl(.07, .05, 9, x, y - 9, -4.6, WOOD2, 'none', 6); }
    if (quay && lv.movers.some(m => m.rope)) { const cx = lv.movers.find(m => m.rope).keys[0][1] - 3; k.box(1.6, 14, 1.6, cx, 0, -6.4, '#c2563c', 'metal'); k.box(18, .7, .9, cx + 5, 12.6, -6.2, '#c2563c', 'metal'); k.box(2, 2, 2, cx, 11, -5.6, '#d9a066', 'plank'); k.rope(cx, 16.5, -6.3, cx + 13, 13.2, -6.3, .05, IRON); k.box(.4, 3.5, .4, cx, 13.3, -6.3, IRON); }
    if (lv.edge) { // a striped board and a red lamp where the ground stops
      const [ex, ey] = lv.edge, z = -1.5, x = ex - .85; for (const s of [-1, 1]) k.box(.12, 1.35, .12, x + s * .62, ey, z, WOOD2);
      for (let i = 0; i < 6; i++) k.box(.27, .42, .1, x - .675 + i * .27, ey + .85, z + .1, i % 2 ? '#f4ece0' : '#d8432f'); k.box(.2, .06, .2, x + .62, ey + 1.35, z, IRON); k.ball(.15, x + .62, ey + 1.53, z, '#ff5a3a', 'glow');
      for (let i = 0; i < 4; i++) k.box(.3, .1, .14, ex - 1.05 + i * .3, ey - .1, 2.32, i % 2 ? '#f4ece0' : '#d8432f');
      const g = R.glow('#ff5a3a', 2.4, .55); g.position.set(x + .62, ey + 1.53, z + .2); root.add(g);
    }
    const post = lv.exit; lampPost(k, post[0] + .1, post[1], -1.35); lampPost(k, lv.start[0] - 1.5, lv.start[1], -1.5);
    root.add(k.build());
    const startGlow = R.glow('#ffb04a', 5, .6); startGlow.position.set(lv.start[0] - 1.5, lv.start[1] + 3.2, -1.3); root.add(startGlow);
    W.exitGlow = R.glow('#ffb84f', .1, 0); W.exitGlow.position.set(post[0] + .1, post[1] + 3.2, -1.1); root.add(W.exitGlow);
    W.exitCue = R.glow('#8fd8ff', 1.6, .3); W.exitCue.position.copy(W.exitGlow.position); root.add(W.exitCue);
    W.exitFlame = new Kit().ball(.12, 0, 0, 0, '#ffd070', 'glow', 1, 1.5, 1).build(); W.exitFlame.position.copy(W.exitGlow.position).z = -1.35; W.exitFlame.visible = false; root.add(W.exitFlame);
    W.exitLight = new T3.PointLight('#ff9440', 0, 26, 1.4); W.exitLight.position.set(post[0], post[1] + 3.1, 0); root.add(W.exitLight);

    // the far town, the sky, and Lowmere going aboard
    if (!tower) root.add(W.far = farTown(th, r, X0, X1));
    scene.add(W.sky = R.makeSky()); const su = W.sky.userData.u; su.uA.value.set(th.A); su.uB.value.set(th.B); su.uC.value.set(th.C); su.uCl.value.set(th.cl); su.uSunC.value.set(th.sun); su.uSun.value.set(...th.sp); su.uCloud.value = th.cloud;
    W.sway = []; W.boats = []; W.cranes = [];
    if (!tower) {
      const sea = roofs ? -1.5 : -1.25, hulls = roofs ? ['#2f6f8c', '#7a3f66', '#3a4f9a'] : ['#1f6f7c', '#2f4f86', '#2f7a5c'];
      // ships and cranes drift past more slowly than the street (par), so a few of them cover a whole level
      for (const [x, z, L, par] of [[-33, -80, 32, .6], [12, -92, 36, .68], [58, -84, 31, .6]]) { const m = ship(r, th, L, hulls[W.boats.length % 3]); root.add(m); W.boats.push({ m, x, y: sea, z, par, p: r() * 6 }); }
      for (const [x, z, par] of [[-17, -70, .5], [36, -74, .55]]) { const m = dockCrane(r, th); m.position.y = sea; root.add(m); W.cranes.push({ m, x, z, par, p: r() * 6 }); }
      for (let i = 0; i < 3; i++) { const q = new Kit(); q.box(9, 1.3, 5, 0, -.5, 0, WOOD2, 'none'); q.box(9.3, .3, 5.3, 0, .7, 0, WOOD); cargo(q, r, th, -.6, 1, 0, 5, 3.2); q.cyl(.12, .12, 5, 3.6, 1, 0, '#3a2a30', 'none', 5); q.ball(.28, 3.6, 6.1, 0, '#ffd070', 'glow'); const m = q.build({ noCast: 1 }); root.add(m); W.boats.push({ m, ferry: i / 3, y: sea, z: -52 - i * 5, v: .5 + i * .16, p: r() * 6 }); }
    } else {
      const zw = -8.5, top = lv.tall ? 25 : lv.exit[1] > 5 ? 22 : 15, wl = lv.tall ? -12 : X0 - 4, wr = lv.tall ? 12 : X1 + 4, holes = [];
      if (lv.tall) for (let y = 2.2, i = 0; y < 21; y += 4.1, i++) for (const x of i % 2 ? [-6.2, 0, 6.2] : [-3.4, 3.4]) holes.push([x, y, 1.55]); else for (let x = X0 + 3, i = 0; x < X1; x += 6.2, i++) holes.push([x, i % 2 ? 7.2 : 4.6, 2]);
      const sh = new T3.Shape([[wl, -9], [wr, -9], [wr, top], [wl, top]].map(p => new T3.Vector2(...p))); for (const [x, y, q] of holes) sh.holes.push(new T3.Path().absarc(x, y, q, 0, PI * 2, true));
      const b = new Kit(); b.geo(new T3.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false, curveSegments: 14 }), 0, 0, zw, '#a9c3c4', 'brick');
      for (const [x, y, q] of holes) { b.torus(q + .08, .16, x, y, zw + .78, PAINT); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; b.ball(.08, x + Math.cos(a) * (q + .08), y + Math.sin(a) * (q + .08), zw + .95, STEEL2); } b.box(q * 2, .09, .09, x, y - .045, zw + .5, STEEL2); b.box(.09, q * 2, .09, x, y - q, zw + .5, STEEL2); }
      // a spiral stair climbs behind everything
      for (const sx of lv.tall ? [0] : [X0 + 9, X0 + 33]) { b.cyl(.5, .5, top + 6, sx, -4, zw + 2.2, PAINT, 'plaster', 12); for (let i = 0, y = -.5; y < top; i++, y += .34) { const a = i * .42; b.geo(new T3.BoxGeometry(1.5, .09, .5), sx + Math.cos(a) * 1.1, y, zw + 2.2 + Math.sin(a) * 1.1, i % 8 ? STEEL : SIGNAL, 'metal', 0, -a, 0); b.cyl(.025, .025, .8, sx + Math.cos(a) * 1.75, y, zw + 2.2 + Math.sin(a) * 1.75, PAINT, 'none', 5); } }
      root.add(b.build({ noCast: 1 }));
      if (lv.tall) { // the great lamp's glass, stacked rings around the last lamp post
        const q = new Kit(), [lx, ly] = [lv.exit[0] + .1, lv.exit[1] + 3.1]; for (let i = -4; i <= 4; i++) q.torus(1.5 * Math.cos(i * .24), .09, lx, ly + i * .34, -1.9, i ? '#bfeee6' : PAINT, 'none', PI / 2); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; q.cyl(.05, .05, 3.3, lx + Math.cos(a) * 1.62, ly - 1.65, -1.9 + Math.sin(a) * 1.62, BRASS, 'metal', 6); } q.cyl(1.8, 1.8, .16, lx, ly - 1.8, -1.9, STEEL2, 'metal', 18); q.cyl(1.8, .5, .6, lx, ly + 1.65, -1.9, SIGNAL, 'metal', 18); root.add(q.build({ noCast: 1 }));
      }
      // glass net floats on long ropes, and the waiting boats outside
      for (let i = 0; i < (lv.tall ? 4 : 7); i++) { const q = new Kit(), L = 4 + r() * 7, c = ['#6fc7b4', '#8fd0dc', '#c9e29a'][i % 3]; q.cyl(.02, .02, L, 0, -L, 0, '#d9c58c', 'none', 4); for (let n = 0; n < 3; n++) q.ball(.26 - n * .04, (n % 2) * .16, -L - n * .42, 0, c); const m = q.build({ noCast: 1 }); m.position.set(lv.tall ? [-8, -5, 7.6, 8.8][i] : X0 + 6 + i * 6.5, lv.tall ? 22 : 13, -5.6); root.add(m); W.sway.push({ m, p: r() * 6 }); }
      for (let i = 0; i < 9; i++) { const q = new Kit(), w = 5 + r() * 3; q.box(w, 1.5, 2, 0, -.5, 0, ['#28465a', '#6a3340', '#2f5a52'][i % 3], 'none'); q.box(w * .5, 1.5, 1.6, -w * .1, 1, 0, '#c9b48a', 'none'); q.gable(w * .5, .9, 1.6, -w * .1, 2.5, 0, SIGNAL, 'none'); q.box(.5, .6, .1, -w * .2, 1.5, .85, '#ffc873', 'glow'); q.box(.5, .6, .1, w * .05, 1.5, .85, '#ffc873', 'glow'); q.box(.12, 4.5, .12, w * .34, 1, 0, '#1c2c38'); q.ball(.2, w * .34, 5.6, 0, '#ffd070', 'glow'); const m = q.build({ noCast: 1 }); m.position.set((X0 + X1) / 2 + (i - 4) * 9 + r() * 4, -5.4, -34 - r() * 26); root.add(m); W.boats.push({ m, p: r() * 6 }); }
      const mo = new T3.Mesh(new T3.CircleGeometry(5.5, 36), new T3.MeshBasicMaterial({ color: '#f3fbf4', fog: false })), gl = R.glow('#cfeeff', 46, .55); W.moon = new T3.Group(); W.moon.add(mo, gl); root.add(W.moon);
    }
    root.add(W.water = water(th)); if (tower) W.water.position.set(10, -6, -112); if (roofs) W.water.position.set(20, -1.5, -118);
    if (!quay) { // mist rising from below
      const m = new T3.Mesh(new T3.PlaneGeometry(220, 12), new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new T3.Color(tower ? '#6fa9b4' : '#8a5fc0') }, uT: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*vec2(220.,12.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;uniform vec3 c;uniform float uT;${NOISE}void main(){float n=fbm(vec2(v.x*.16+uT*.08,v.y*.5));float a=smoothstep(11.,3.,v.y+n*7.-2.);gl_FragColor=vec4(c*(.75+.5*step(.5,n)),a*.9);}` }));
      m.position.set(20, -8.5, 3.2); m.layers.set(1); const m2 = m.clone(); m2.position.set(20, -6.5, -6); root.add(m, m2); W.mist = m;
    }
    W.fields = []; for (const [n, kd, c] of [[th.rain, 'rain', '#d5d8ff'], [th.embers, 'ember', quay ? '#ffb060' : roofs ? '#ff8ab0' : '#cfeeff'], [th.paper, 'paper', '#f2e6cc']]) if (n) { const f = field(n, kd, c); root.add(f); W.fields.push(f); }
    W.birds = []; for (let i = 0; i < th.birds; i++) { const g = new T3.Group(), wing = s => { const k = new Kit(); k.box(.16, .03, .62, 0, 0, s * .31, '#f4ece0'); k.box(.1, .03, .2, -.02, 0, s * .68, '#3a3040'); return k.build({ noCast: 1 }); }; const a = wing(1), b = wing(-1); g.add(a, b, new Kit().ball(.09, 0, 0, 0, '#f4ece0', 'none', 2.4, 1, 1).build({ noCast: 1 })); g.userData = { a, b, s: r(), h: 5 + r() * 5, z: -4 - r() * 12, v: 1.1 + r() * .7 }; root.add(g); W.birds.push(g); }

    // movers
    W.m = lv.movers.map((d, i) => {
      const g = new T3.Group(), q = new Kit(); LOOKS[d.look](q, d.w, d.h, th, tower); g.add(q.build());
      if (d.rope) { const p = new Kit(); p.cyl(.035, .035, 34, 0, .9, 0, IRON, 'none', 5); for (const s of [-1, 1]) p.rope(s * (d.w / 2 - .15), 0, 0, 0, .95, 0, .03, IRON); p.torus(.14, .045, 0, 1.0, 0, BRASS, 'metal'); g.add(p.build()); }
      if (d.pin) { g.userData.halo = R.glow('#ffc765', Math.max(d.w, 2.6) * 1.35, .0); g.userData.halo.position.set(0, -d.h / 2, 1.4); g.add(g.userData.halo); const f = new Kit().ball(.1, 0, 0, 0, '#ffd070', 'glow', 1, 1.6, 1).build(); f.position.set(0, .28, 1.05); f.visible = false; g.add(f); g.userData.f = f; const fg = R.glow('#ffa040', 4, .7); fg.position.set(0, .3, 1.2); fg.visible = false; g.add(fg); g.userData.fg = fg; }
      root.add(g); return g;
    });
    // levers (in front of the path, so nobody can stand in the way of one), flasks, people
    W.levers = (lv.levers || []).map(L => { const b = new Kit().box(.7, .3, .5, L.x, L.y, LZ, IRON, 'metal').box(.88, .1, .62, L.x, L.y, LZ, BRASS, 'metal').build(), h = new Kit().cyl(.065, .05, 1.1, 0, 0, 0, '#c9c4d0', 'metal', 6).ball(.19, 0, 1.18, 0, '#e8402a').build(); h.position.set(L.x, L.y + .25, LZ); root.add(b, h); const gl = R.glow('#ff8a5a', 2.2, .4); gl.position.set(L.x, L.y + 1.1, LZ - .2); root.add(gl); return { h, a: -.6, gl }; });
    W.flasks = (lv.flasks || []).map(F => { const g = new T3.Group(); g.add(new Kit().lathe([[0, 0], [.19, .02], [.22, .16], [.17, .32], [.07, .4], [.07, .52], [.1, .54]], 0, 0, 0, '#ffb648', 'glow', 12).cyl(.07, .06, .1, 0, .52, 0, WOOD2, 'none', 8).torus(.2, .025, 0, .16, 0, BRASS, 'none', PI / 2).build()); const gl = R.glow('#ffb648', 2.2, .5); gl.position.y = .25; g.add(gl); g.position.set(F[0], F[1] + .35, 0); root.add(g); return g; });
    // steam pipes: a floor grating, a pipe with a signal lamp behind it, and puffs that hang in the air when the evening stops
    W.jets = (lv.jets || []).map(j => { const x = (j.x0 + j.x1) / 2, w = j.x1 - j.x0, k = new Kit(); k.box(w + .5, .1, 1.7, x, j.y0, 0, STEEL2, 'metal'); for (let i = 0; i < 5; i++) k.box(.09, .13, 1.5, x - w * .4 + i * w * .2, j.y0, 0, STEEL, 'metal');
      k.cyl(.3, .3, 7.5, x, j.y0, -2.7, PAINT, 'metal', 12); for (const y of [.5, 2.6, 5]) k.torus(.32, .08, x, j.y0 + y, -2.7, SIGNAL, 'metal', PI / 2); k.box(.3, .3, 2.4, x, j.y0 + .05, -1.6, PAINT, 'metal'); k.box(.5, .8, .25, x, j.y0 + 3.2, -2.35, STEEL2, 'metal'); root.add(k.build());
      const lamp = c => { const m = new Kit().ball(.17, x, j.y0 + 3.6, -2.2, c, 'glow').build({ noCast: 1 }); root.add(m); return m; }; const puffs = Array.from({ length: 22 }, (_, i) => { const m = new Kit().ball(1, 0, 0, 0, i % 3 ? '#eef7f4' : '#cfe4e6', 'none').build({ noCast: 1 }); root.add(m); return m; });
      return { x, w, puffs, red: lamp('#ff4a36'), green: lamp('#8fe08a') }; });
    W.npcs = (lv.npcs || []).map(n => { const p = R.person(n.look); root.add(p.root); return { n, p, o: { x: 0, y: 0 }, o2: { x: 0, y: 0 } }; });
    W.pinTarget = -1;

    // S: sim state, a: interpolation 0..1 between previous and current mover positions
    W.update = (S, a, dt, time, cam, fx) => {
      const T = fx.T;
      lv.movers.forEach((d, i) => {
        const g = W.m[i], m = S.m[i], y = lerp(m.py, m.y, a), ks = Sim.keysOf(d, S.flags); let x = lerp(m.px, m.x, a);
        const jump = Math.abs(g.position.y - y) + Math.abs(g.position.x - (x + d.w / 2)) > 1.2 && g.userData.init; const f = jump ? 1 - Math.exp(-7 * dt) : 1; g.userData.init = 1;
        g.position.set(lerp(g.position.x, x + d.w / 2, f), lerp(g.position.y, y, f), 0);
        const last = ks[ks.length - 1]; let rot = 0; if (last[3] === 'fall') { const p = ks[ks.length - 2], u = Math.max(0, (p[2] - m.y) - 1.2); rot = u * .035 * (i % 2 ? 1 : -1); const pre = m.lt - p[0]; if (pre > -1.2 && pre < .25 && i !== S.pin) g.position.y += Math.sin(m.lt * 42) * .03 * (1 - Math.abs(pre + .45)); } g.rotation.z = rot;
        g.visible = m.y > -8.9;
        if (d.pin) { const on = i === S.pin, tg = i === W.pinTarget; g.userData.f.visible = g.userData.fg.visible = on; g.userData.fg.material.opacity = .6 + .12 * Math.sin(time * 9); const h = g.userData.halo.material; h.opacity += ((on ? .34 : tg ? .3 + .1 * Math.sin(time * 5) : .1) - h.opacity) * Math.min(1, dt * 9); }
      });
      W.levers.forEach((L, i) => { const to = S.flags[lv.levers[i].flag] ? .6 : -.6; L.a += (to - L.a) * (1 - Math.exp(-12 * dt)); L.h.rotation.z = -L.a; L.gl.material.opacity = .28 + .14 * Math.sin(time * 4); });
      W.flasks.forEach((f, i) => { f.visible = !S.taken[i]; f.position.y = lv.flasks[i][1] + .35 + Math.sin(time * 2 + i) * .06; f.rotation.y = time; });
      W.jets.forEach((q, i) => { const j = lv.jets[i], u = (((T - (j.ph || 0)) % j.per) + j.per) % j.per, on = u < j.on, amt = on ? Math.min(1, .35 + u / .25, .35 + (j.on - u) / .25) : u > j.per - .7 ? .2 : 0; q.red.visible = on; q.green.visible = !on; // a thin wisp warns just before each blast
        q.puffs.forEach((m, n) => { const v = ((n * .618 + T * .45) % 1 + 1) % 1; m.visible = amt > 0; m.position.set(q.x + Math.sin(n * 2.4 + T * 1.3) * q.w * .42 * (.25 + v), j.y0 + .15 + v * (on ? j.y1 - j.y0 : 1), Math.sin(n * 1.7) * .4); const z = (.14 + .3 * v + .07 * Math.sin(n * 5.1)) * amt * (v > .85 ? (1 - v) / .15 : 1); m.scale.set(z * 1.15, z * .85, z); }); });
      for (const q of W.npcs) { const n = q.n; Sim.track(n.keys, T, q.o); Sim.track(n.keys, T - .05, q.o2); const v = (q.o.x - q.o2.x) / .05, says = (S.flags[n.flag] && n.saysAlt) || n.says; let talk = 0, line = null; for (const s of says) if (T >= s[0] && T <= s[1]) { line = s; talk = T - s[0] + .01; if (talk > 2.2) talk = 0; }
        q.line = line; q.p.pose({ x: q.o.x, y: q.o.y, z: n.z, vx: v * 4.2, vy: 0, ground: 1, face: Math.abs(v) > .05 ? Math.sign(v) : (S.x > q.o.x ? 1 : -1), dist: q.o.x, t: T * 1.2, hood: 0, lit: 0, talk }, dt); }
      // like everything else out there, the loading runs on T: walk back and the houses come ashore again
      if (!tower) {
        const cx = cam.position.x, span = X1 - X0 + 90;
        for (const q of W.boats) { q.m.position.set(q.ferry === undefined ? q.x + cx * q.par : ((q.ferry * span + T * q.v) % span + span) % span + X0 - 45, q.y + Math.sin(T * .4 + q.p) * .25, q.z); q.m.rotation.z = Math.sin(T * .33 + q.p) * .012; }
        for (const q of W.cranes) { q.m.position.x = q.x + cx * q.par; q.m.position.z = q.z; const { load, H } = q.m.userData, u = T * .11 + q.p; load.position.set(11 + Math.sin(u) * 5.5, H - 6 + Math.cos(u * 1.7) * 4, 0); load.rotation.z = Math.sin(T * .6 + q.p) * .05; }
      }
      else { W.moon.position.set(cam.position.x * .9 + 14, cam.position.y * .9 + 15, -120); for (const q of W.sway) q.m.rotation.z = Math.sin(T * .4 + q.p) * .05; for (const q of W.boats) { q.m.position.y = -5.4 + Math.sin(T * .5 + q.p) * .3; q.m.rotation.z = Math.sin(T * .42 + q.p) * .05; } }
      for (const f of W.fields) { f.userData.u.uT.value = T; f.userData.u.uC.value.set(cam.position.x, cam.position.y, 0); }
      const su2 = W.sky.userData.u; su2.uT.value = T; su2.uAsp.value = cam.aspect; su2.uCam.value.set(cam.position.x * .004, (cam.position.y - 4) * .012);
      if (W.water) W.water.userData.u.uT.value = T * 1.6; if (W.mist) W.mist.material.uniforms.uT.value = T;
      for (const b of W.birds) { const d = b.userData, span = X1 - X0 + 40, x = ((d.s * span + T * d.v) % span + span) % span + X0 - 20; b.position.set(x, d.h + Math.sin(T * .5 + d.s * 20) * .7, d.z); const fl = Math.sin(T * 5 + d.s * 30) * .65; d.a.rotation.x = -fl; d.b.rotation.x = fl; }
      const lit = fx.lit; W.exitGlow.scale.setScalar(.1 + lit * 11); W.exitGlow.material.opacity = lit * .8; W.exitLight.intensity = lit * (tower ? 55 : 120); W.exitFlame.visible = lit > .02; W.exitCue.material.opacity = (1 - lit) * (.22 + .12 * Math.sin(time * 2.5));
      sun.position.set(cam.position.x + 9, cam.position.y + 15, 17); sun.target.position.set(cam.position.x, cam.position.y - 3, -2);
    };
    W.dispose = () => { root.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material && o.material !== R.mat && !o.isSprite) o.material.dispose(); }); scene.remove(root, W.sky); W.sky.geometry.dispose(); W.sky.material.dispose(); sun.shadow.map && sun.shadow.map.dispose(); };
    return W;
  };
})();
