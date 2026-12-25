// The walking character: one skeleton, ten outfits. Each outfit is a set of meshes hung on the same bones.
const THREE = globalThis.THREE;
const { Group, Mesh, Vector3 } = THREE;

const cache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...opts }));
  return cache.get(key);
}
const both = (color, opts) => mat(color, { side: THREE.DoubleSide, ...opts });

// A box with soft edges, so everything looks moulded rather than cut.
const rboxCache = new Map();
export function rbox(w, h, d, r = 0.06) {
  const key = [w, h, d, r].join();
  if (rboxCache.has(key)) return rboxCache.get(key);
  const b = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const x = w / 2 - b, y = h / 2 - b, c = b * 0.6;
  const s = new THREE.Shape();
  s.moveTo(-x + c, -y).lineTo(x - c, -y).quadraticCurveTo(x, -y, x, -y + c).lineTo(x, y - c)
    .quadraticCurveTo(x, y, x - c, y).lineTo(-x + c, y).quadraticCurveTo(-x, y, -x, y - c)
    .lineTo(-x, -y + c).quadraticCurveTo(-x, -y, -x + c, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  rboxCache.set(key, g);
  return g;
}

export function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new Mesh(geo, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Torso profile as [radius, height]. Clothes reuse it, a little larger.
const TORSO = [[0.0, -0.1], [0.27, -0.1], [0.3, 0], [0.295, 0.25], [0.33, 0.55], [0.36, 0.78], [0.335, 0.92], [0.24, 1.02], [0.13, 1.08]];
const DEPTH = 0.7;
function shell(grow, { gap = 0, from = -0.1, to = 1.08, flare = 0 } = {}) {
  const pts = [];
  const at = (y) => {
    for (let i = 2; i < TORSO.length; i++) {
      const [r1, y1] = TORSO[i], [r0, y0] = TORSO[i - 1];
      if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
    }
    return 0.13;
  };
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const y = from + ((to - from) * i) / n;
    const under = Math.max(0, 0.15 - y);
    pts.push(new THREE.Vector2((y < -0.1 ? 0.27 : at(y)) + grow + under * flare, y));
  }
  const g = new THREE.LatheGeometry(pts, 36, gap / 2, Math.PI * 2 - gap);
  g.scale(1, 1, DEPTH);
  return g;
}
const flat = (points, depth = 0.02) => {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
};

const SKIN = '#c98d62', HAIR = '#1d1716';

export function createCharacter() {
  const root = new Group();
  const body = new Group();
  root.add(body);
  const HIP = 1.3, THIGH = 0.56, SHIN = 0.56;
  const hips = new Group();
  hips.position.y = HIP;
  body.add(hips);
  const torso = new Group();
  hips.add(torso);

  const pants = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const shirt = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const sleeve = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const fore = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const shoe = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const sole = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const skin = mat(SKIN, { roughness: 0.62 }), hair = mat(HAIR, { roughness: 0.55 });

  add(torso, shell(0), shirt);
  const seat = add(hips, new THREE.SphereGeometry(0.29, 24, 16), pants, 0, 0, 0);
  seat.scale.set(1.02, 0.62, 0.74);

  const legs = [-1, 1].map((s) => {
    const hip = new Group();
    hip.position.set(s * 0.155, 0, 0);
    hips.add(hip);
    add(hip, new THREE.CapsuleGeometry(0.15, THIGH - 0.12, 6, 16), pants, 0, -THIGH / 2, 0);
    const knee = new Group();
    knee.position.y = -THIGH;
    hip.add(knee);
    add(knee, new THREE.CapsuleGeometry(0.128, SHIN - 0.22, 6, 16), pants, 0, -SHIN / 2 + 0.04, 0);
    add(knee, new THREE.CylinderGeometry(0.135, 0.148, 0.2, 18), pants, 0, -SHIN + 0.12, 0);
    const foot = new Group();
    foot.position.y = -SHIN;
    knee.add(foot);
    const top = add(foot, new THREE.SphereGeometry(0.15, 20, 14), shoe, 0, -0.07, 0.08);
    top.scale.set(0.92, 0.72, 1.6);
    add(foot, rbox(0.27, 0.07, 0.5, 0.03), sole, 0, -0.145, 0.08);
    return { hip, knee, foot };
  });

  const arms = [-1, 1].map((s) => {
    const shoulder = new Group();
    shoulder.position.set(s * 0.37, 0.88, 0);
    torso.add(shoulder);
    add(shoulder, new THREE.CapsuleGeometry(0.105, 0.3, 6, 14), sleeve, 0, -0.19, 0);
    const elbow = new Group();
    elbow.position.y = -0.42;
    shoulder.add(elbow);
    add(elbow, new THREE.CapsuleGeometry(0.086, 0.26, 6, 14), fore, 0, -0.16, 0);
    const hand = add(elbow, new THREE.SphereGeometry(0.1, 16, 12), skin, 0, -0.4, 0);
    hand.scale.set(0.85, 1.1, 1);
    return { shoulder, elbow, side: s };
  });

  // Head
  const head = new Group();
  head.position.y = 1.1;
  torso.add(head);
  add(head, new THREE.CylinderGeometry(0.11, 0.12, 0.2, 16), skin, 0, 0, 0);
  const skull = add(head, new THREE.SphereGeometry(0.45, 36, 28), skin, 0, 0.46, 0);
  skull.scale.set(0.96, 1, 0.92);
  for (const s of [-1, 1]) {
    const ear = add(head, new THREE.SphereGeometry(0.1, 14, 12), skin, s * 0.43, 0.42, -0.01);
    ear.scale.set(0.55, 1, 0.8);
  }
  add(head, new THREE.SphereGeometry(0.052, 14, 10), mat('#bd7f56'), 0, 0.4, 0.425);
  const eyes = [-1, 1].map((s) => {
    const e = add(head, new THREE.SphereGeometry(0.05, 14, 12), mat('#1a1413', { roughness: 0.2 }), s * 0.155, 0.47, 0.385);
    e.scale.set(0.85, 1.2, 0.5);
    const b = add(head, new THREE.CapsuleGeometry(0.02, 0.095, 4, 8), hair, s * 0.16, 0.605, 0.372, 0, 0, Math.PI / 2 + s * 0.12);
    return { e, b };
  });
  add(head, new THREE.TorusGeometry(0.095, 0.016, 8, 20, Math.PI * 0.8), mat('#7a3f2c'), 0, 0.345, 0.398, 0.12, 0, Math.PI * 1.1);
  // Hair: a cap plus a swept fringe
  const hairG = new Group();
  head.add(hairG);
  const cap = add(hairG, new THREE.SphereGeometry(0.475, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.47), hair, 0, 0.485, -0.03, -0.3);
  cap.scale.set(0.985, 1.02, 0.95);
  const back = add(hairG, new THREE.SphereGeometry(0.44, 28, 18), hair, 0, 0.47, -0.075);
  back.scale.set(0.99, 0.86, 0.86);
  const fringe = [[-0.24, 0.8, 0.24, 0.17], [-0.07, 0.86, 0.29, 0.19], [0.11, 0.87, 0.27, 0.19], [0.27, 0.8, 0.2, 0.16]].map(([x, y, z, r]) => {
    const f = add(hairG, new THREE.SphereGeometry(r, 16, 12), hair, x, y, z);
    f.scale.set(1.15, 0.72, 0.95);
    return f;
  });

  // ---- Outfits -------------------------------------------------------------
  const outfits = [];
  const outfit = (colors, build) => {
    const parts = [];
    const on = (bone) => {
      const g = new Group();
      bone.add(g);
      parts.push(g);
      return g;
    };
    build?.(on);
    parts.forEach((p) => (p.visible = false));
    outfits.push({ colors, parts });
  };

  const collar = (g, color) => {
    for (const s of [-1, 1]) add(g, flat([[0, 0], [0.17, 0.05], [0.13, -0.1], [0.03, -0.12]], 0.02), both(color), s < 0 ? -0.005 : 0.005, 1.03, 0.17, -0.55, s < 0 ? Math.PI : 0, 0);
    add(g, new THREE.CylinderGeometry(0.135, 0.16, 0.1, 20, 1, true), both(color), 0, 1.07, 0);
  };
  const buttons = (g, color, n, z = 0.215, top = 0.86) => {
    for (let i = 0; i < n; i++) add(g, new THREE.SphereGeometry(0.018, 8, 6), mat(color), 0, top - i * 0.17, z + (i < 2 ? 0.025 : 0));
  };
  const belt = (g, color) => {
    const b = add(g, new THREE.CylinderGeometry(0.306, 0.3, 0.075, 30), mat(color, { roughness: 0.4 }), 0, -0.06, 0);
    b.scale.z = 0.73;
    add(g, rbox(0.1, 0.075, 0.03, 0.012), mat('#d9b55a', { metalness: 0.7, roughness: 0.3 }), 0, -0.06, 0.225);
  };
  const lanyard = (g, color, badge = '#ffffff') => {
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([new Vector3(s * 0.15, 1.05, -0.02), new Vector3(s * 0.17, 0.95, 0.19), new Vector3(s * 0.09, 0.65, 0.275), new Vector3(0, 0.42, 0.262)]);
      add(g, new THREE.TubeGeometry(c, 16, 0.016, 6), mat(color));
    }
    add(g, rbox(0.17, 0.22, 0.02, 0.01), mat(badge), 0, 0.31, 0.262);
    add(g, rbox(0.17, 0.05, 0.022, 0.01), mat(color), 0, 0.395, 0.264);
    add(g, rbox(0.07, 0.07, 0.022, 0.01), mat('#8f98a8'), 0, 0.315, 0.264);
  };
  const tie = (g, color, z = 0.222) => {
    add(g, flat([[-0.045, 0], [0.045, 0], [0.03, -0.075], [-0.03, -0.075]]), mat(color, { roughness: 0.45 }), 0, 1.0, z - 0.03, -0.35);
    add(g, flat([[-0.03, 0], [0.03, 0], [0.065, -0.62], [0, -0.7], [-0.065, -0.62]]), mat(color, { roughness: 0.45 }), 0, 0.93, z + 0.004, -0.06);
  };
  // Lapels lie along the open edge of a jacket.
  const lapels = (g, color, grow, gap, len = 0.5) => {
    const r = 0.36 + grow, x = Math.sin(gap / 2) * r, z = Math.cos(gap / 2) * r * DEPTH;
    for (const s of [-1, 1]) {
      const l = add(g, flat([[0, 0], [0.13, -0.06], [0.17, -0.17], [0.11, -0.2], [0.12, -0.25], [-0.01, -len]], 0.018), both(color), s * (x - 0.045), 0.98, z - 0.03, -0.1, 0, 0);
      l.scale.x = s;
      l.rotation.y = s * 0.28;
    }
  };
  const cuffs = (on, color, grow = 0.02) => arms.forEach((a) => add(on(a.elbow), new THREE.CylinderGeometry(0.09 + grow, 0.095 + grow, 0.06, 16), mat(color), 0, -0.29, 0));
  const sleeves = (on, color, opts) => arms.forEach((a) => {
    add(on(a.shoulder), new THREE.CapsuleGeometry(0.125, 0.3, 6, 16), mat(color, opts), 0, -0.19, 0);
    add(on(a.elbow), new THREE.CapsuleGeometry(0.108, 0.2, 6, 16), mat(color, opts), 0, -0.13, 0);
  });

  // 0 Student: striped tee, jeans, backpack
  outfit({ pants: '#3f5f8c', shirt: '#f3efe4', sleeve: '#f3efe4', fore: SKIN, shoe: '#e4573d', sole: '#ffffff' }, (on) => {
    const t = on(torso);
    add(t, shell(0.03, { from: -0.2, to: 0.12 }), both('#f3efe4'));
    for (const y of [0.32, 0.5, 0.68]) add(t, shell(0.008, { from: y, to: y + 0.08 }), mat('#e4573d'));
    add(t, rbox(0.52, 0.72, 0.28, 0.1), mat('#f2b632'), 0, 0.55, -0.4);
    add(t, rbox(0.38, 0.3, 0.12, 0.05), mat('#d99a1c'), 0, 0.38, -0.56);
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([new Vector3(s * 0.2, 0.95, -0.24), new Vector3(s * 0.22, 1.02, 0), new Vector3(s * 0.23, 0.85, 0.24), new Vector3(s * 0.25, 0.5, 0.22), new Vector3(s * 0.3, 0.3, 0)]);
      add(t, new THREE.TubeGeometry(c, 20, 0.036, 8), mat('#d99a1c'));
    }
  });

  // 1 Graduate: gown, stole, mortarboard, scroll
  let mortar;
  outfit({ pants: '#22222c', shirt: '#ffffff', sleeve: '#1d2740', fore: '#ffffff', shoe: '#17171d', sole: '#17171d' }, (on) => {
    const t = on(torso), c = '#1d2740';
    add(t, shell(0.05, { gap: 0.34, from: -0.82, flare: 0.3 }), both(c));
    collar(t, '#ffffff');
    tie(t, '#7d1f2e');
    for (const s of [-1, 1]) add(t, flat([[0, 0], [0.13, 0.03], [0.17, -0.95], [0.1, -1.04], [0.03, -0.95]], 0.02), both('#e8b23a'), s < 0 ? -0.07 : 0.07, 0.98, 0.262, -0.02, 0, 0).scale.set(s, 1, 1);
    arms.forEach((a) => {
      add(on(a.shoulder), new THREE.CapsuleGeometry(0.135, 0.28, 6, 16), mat(c), 0, -0.18, 0);
      add(on(a.elbow), new THREE.CylinderGeometry(0.13, 0.23, 0.36, 20, 1, true), both(c), 0, -0.13, 0);
      add(on(a.elbow), new THREE.TorusGeometry(0.228, 0.014, 6, 24), mat('#e8b23a'), 0, -0.31, 0, Math.PI / 2);
    });
    const roll = on(arms[1].elbow);
    add(roll, new THREE.CylinderGeometry(0.05, 0.05, 0.5, 16), mat('#fff8e6'), 0, -0.44, 0.02, Math.PI / 2 - 0.3);
    add(roll, new THREE.CylinderGeometry(0.056, 0.056, 0.06, 16), mat('#c8283c'), 0, -0.44, 0.02, Math.PI / 2 - 0.3);
    mortar = on(head);
    add(mortar, new THREE.CylinderGeometry(0.46, 0.475, 0.2, 30), mat(c), 0, 0.8, -0.03, -0.08);
    add(mortar, rbox(1.12, 0.045, 1.12, 0.02), mat(c), 0, 0.92, -0.03, -0.08, Math.PI / 4);
    add(mortar, new THREE.SphereGeometry(0.035, 10, 8), mat('#e8b23a'), 0, 0.955, -0.03);
    const cord = new THREE.CatmullRomCurve3([new Vector3(0, 0.955, -0.03), new Vector3(0.3, 0.97, 0.2), new Vector3(0.5, 0.93, 0.32), new Vector3(0.52, 0.72, 0.33)]);
    add(mortar, new THREE.TubeGeometry(cord, 20, 0.014, 6), mat('#e8b23a'));
    add(mortar, new THREE.ConeGeometry(0.045, 0.17, 10), mat('#e8b23a'), 0.52, 0.64, 0.33);
  });

  // 2 First job: polo and badge
  outfit({ pants: '#c9ab7c', shirt: '#2f9e55', sleeve: '#2f9e55', fore: SKIN, shoe: '#f4f4f0', sole: '#2f9e55' }, (on) => {
    const t = on(torso);
    collar(t, '#24824a');
    buttons(t, '#ffffff', 2, 0.225, 0.9);
    belt(t, '#6d4a2c');
    lanyard(t, '#174f2e');
    arms.forEach((a) => add(on(a.shoulder), new THREE.CylinderGeometry(0.115, 0.118, 0.05, 16), mat('#ffffff'), 0, -0.36, 0));
  });

  // 3 Lead: button-down shirt, rolled sleeves
  outfit({ pants: '#26344f', shirt: '#a9cdf0', sleeve: '#a9cdf0', fore: SKIN, shoe: '#8a5a34', sole: '#4c301c' }, (on) => {
    const t = on(torso);
    collar(t, '#c5def6');
    buttons(t, '#ffffff', 5);
    belt(t, '#6d4224');
    lanyard(t, '#1f5fbf');
    add(t, rbox(0.15, 0.15, 0.02, 0.01), mat('#97bfe6'), 0.18, 0.7, 0.225, -0.05, 0.4);
    arms.forEach((a) => add(on(a.elbow), new THREE.CylinderGeometry(0.115, 0.115, 0.1, 16), mat('#c5def6'), 0, -0.02, 0));
  });

  // 4 Logistics: field jacket with reflective bands
  outfit({ pants: '#3b4048', shirt: '#ffffff', sleeve: '#e8752a', fore: '#e8752a', shoe: '#7a4b26', sole: '#2a1c12' }, (on) => {
    const t = on(torso), c = '#e8752a';
    add(t, shell(0.05, { gap: 0.75, from: -0.14 }), both(c));
    add(t, shell(0.058, { gap: 0.78, from: 0.3, to: 0.4 }), both('#f4f1d0', { roughness: 0.3 }));
    add(t, shell(0.062, { gap: 0.75, from: -0.16, to: -0.06 }), both('#2c3340'));
    add(t, new THREE.TorusGeometry(0.17, 0.05, 10, 28, Math.PI * 1.5), mat('#2c3340'), 0, 1.06, -0.01, Math.PI / 2, 0, Math.PI * 0.75 + Math.PI);
    lanyard(t, '#2c3340');
    sleeves(on, c);
    cuffs(on, '#2c3340', 0.026);
    arms.forEach((a) => add(on(a.shoulder), new THREE.CylinderGeometry(0.128, 0.128, 0.07, 16), mat('#f4f1d0', { roughness: 0.3 }), 0, -0.25, 0));
  });

  // 5 Senior: knit cardigan over a collared shirt
  outfit({ pants: '#4b4a55', shirt: '#fbf3e4', sleeve: '#22717a', fore: '#22717a', shoe: '#7c4a2a', sole: '#3a2415' }, (on) => {
    const t = on(torso), c = '#22717a';
    collar(t, '#fffaf0');
    buttons(t, '#d8cdb8', 4);
    belt(t, '#5b3a22');
    add(t, shell(0.045, { gap: 0.62, from: -0.18 }), both(c, { roughness: 1 }));
    for (const y of [-0.17, -0.12]) add(t, shell(0.058, { gap: 0.6, from: y, to: y + 0.035 }), both('#1a5a62', { roughness: 1 }));
    lapels(t, '#1a5a62', 0.045, 0.62, 0.62);
    sleeves(on, c, { roughness: 1 });
    cuffs(on, '#1a5a62', 0.028);
  });

  // 6 Bank: shirt, tie and waistcoat
  outfit({ pants: '#3a3550', shirt: '#ffffff', sleeve: '#ffffff', fore: '#ffffff', shoe: '#2a1a1c', sole: '#150d0e' }, (on) => {
    const t = on(torso), c = '#4b3f78';
    collar(t, '#ffffff');
    tie(t, '#f0a23a');
    add(t, shell(0.03, { gap: 0.55, from: 0.42, to: 0.96 }), both(c));
    add(t, shell(0.03, { from: -0.16, to: 0.44 }), both(c));
    lapels(t, '#5d4f92', 0.03, 0.55, 0.46);
    for (let i = 0; i < 3; i++) add(t, new THREE.SphereGeometry(0.022, 8, 6), mat('#f0c36a', { metalness: 0.6, roughness: 0.3 }), 0, 0.34 - i * 0.15, 0.236);
    cuffs(on, '#e6e6f0', 0.012);
  });

  // 7 Two teams at once: blazer over a roll-neck
  outfit({ pants: '#d9cfbd', shirt: '#f2ede2', sleeve: '#2a3f8a', fore: '#2a3f8a', shoe: '#6a3c20', sole: '#2f1b0e' }, (on) => {
    const t = on(torso), c = '#2a3f8a';
    add(t, new THREE.CylinderGeometry(0.145, 0.17, 0.17, 22), mat('#f2ede2', { roughness: 1 }), 0, 1.09, 0);
    belt(t, '#6a3c20');
    add(t, shell(0.05, { gap: 0.6, from: -0.24, flare: 0.12 }), both(c));
    lapels(t, '#34509f', 0.05, 0.6, 0.62);
    add(t, rbox(0.15, 0.035, 0.03, 0.01), mat('#f3c9b2'), 0.21, 0.72, 0.245, -0.05, 0.45);
    sleeves(on, c);
    cuffs(on, '#f2ede2', 0.01);
    add(on(arms[0].elbow), new THREE.TorusGeometry(0.095, 0.022, 8, 20), mat('#15161c', { roughness: 0.3 }), 0, -0.33, 0, Math.PI / 2);
  });

  // 8 Engineering manager: three-piece suit, gold tie, pocket square
  const suit = (on) => {
    const t = on(torso), c = '#2b3d74';
    collar(t, '#ffffff');
    tie(t, '#e2ab3c');
    add(t, shell(0.022, { gap: 0.5, from: 0.45, to: 0.95 }), both('#3b4f8c'));
    add(t, shell(0.022, { from: -0.12, to: 0.47 }), both('#3b4f8c'));
    for (let i = 0; i < 3; i++) add(t, new THREE.SphereGeometry(0.02, 8, 6), mat('#e2ab3c', { metalness: 0.7, roughness: 0.25 }), 0, 0.36 - i * 0.14, 0.232);
    add(t, shell(0.055, { gap: 0.72, from: -0.3, flare: 0.14 }), both(c, { roughness: 0.55 }));
    lapels(t, '#374a86', 0.055, 0.72, 0.68);
    for (const s of [-1, 1]) add(t, new THREE.SphereGeometry(0.13, 18, 12), mat(c, { roughness: 0.55 }), s * 0.33, 0.93, 0).scale.set(1.1, 0.7, 1);
    add(t, flat([[-0.06, 0], [-0.045, 0.08], [0, 0.03], [0.03, 0.09], [0.06, 0]], 0.02), mat('#ffffff'), 0.245, 0.72, 0.236, -0.05, 0.5);
    add(t, new THREE.SphereGeometry(0.024, 10, 8), mat('#e2ab3c', { metalness: 0.8, roughness: 0.2 }), -0.2, 0.83, 0.272);
    sleeves(on, c, { roughness: 0.55 });
    cuffs(on, '#ffffff', 0.008);
  };
  const suitColors = { pants: '#2b3d74', shirt: '#ffffff', sleeve: '#2b3d74', fore: '#2b3d74', shoe: '#3a1f14', sole: '#170c07' };
  outfit(suitColors, suit);

  // 9 After hours: the same suit, plus headphones and a gamepad
  outfit(suitColors, (on) => {
    suit(on);
    const h = on(head);
    add(h, new THREE.TorusGeometry(0.5, 0.035, 10, 32, Math.PI), mat('#f4f4f8'), 0, 0.46, -0.03);
    for (const s of [-1, 1]) {
      add(h, new THREE.CylinderGeometry(0.17, 0.17, 0.1, 24), mat('#f4f4f8'), s * 0.49, 0.43, -0.02, 0, 0, Math.PI / 2);
      add(h, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 24), mat('#ff5d73', { emissive: '#ff5d73', emissiveIntensity: 0.7 }), s * 0.5, 0.43, -0.02, 0, 0, Math.PI / 2);
    }
    const p = on(arms[1].elbow);
    add(p, rbox(0.3, 0.16, 0.09, 0.05), mat('#f4f4f8'), 0, -0.48, 0.06, 0.5);
    for (const s of [-1, 1]) add(p, new THREE.SphereGeometry(0.03, 10, 8), mat(s < 0 ? '#ff5d73' : '#49d0c4'), s * 0.08, -0.45, 0.115);
  });

  // ---- State and motion ----------------------------------------------------
  let current = -1, phase = 0, moving = 0, facing = 0.35, spin = 0, pending = -1, jump = 0, wave = 0, toss = 0, blink = 2;
  const look = { x: 0, y: 0 };

  function wear(i) {
    if (current >= 0) outfits[current].parts.forEach((p) => (p.visible = false));
    current = i;
    const { colors, parts } = outfits[i];
    parts.forEach((p) => (p.visible = true));
    pants.color.set(colors.pants); shirt.color.set(colors.shirt); sleeve.color.set(colors.sleeve);
    fore.color.set(colors.fore); shoe.color.set(colors.shoe); sole.color.set(colors.sole);
    fringe[1].visible = fringe[2].visible = i !== 1;
  }

  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

  return {
    root,
    count: outfits.length,
    get outfit() { return pending >= 0 ? pending : current; },
    setOutfit(i, animate) {
      if (i === this.outfit) return false;
      if (!animate || current < 0) { pending = -1; wear(i); return false; }
      pending = i;
      if (spin <= 0.001) spin = 1;
      return true;
    },
    hop() { if (jump <= 0) { jump = 1; wave = 1; if (current === 1) toss = 1; } },
    greet() { wave = 1; },
    look(x, y) { look.x = x; look.y = y; },
    // dx: distance moved this frame, t: seconds
    update(dt, t, dx, { still = false, greetLoop = false } = {}) {
      const speed = dx / Math.max(dt, 1e-3);
      moving = damp(moving, Math.min(1, Math.abs(speed) / 2.2), 9, dt);
      const run = Math.min(1, Math.max(0, Math.abs(speed) - 6) / 14);
      // Legs match the ground at walking pace and are capped so fast scrolling reads as a run.
      phase += Math.min(Math.abs(dx) * 2.7, 15 * dt);
      const target = Math.abs(speed) > 0.5 ? (speed > 0 ? 1.12 : -1.12) : -0.22;
      facing = damp(facing, target, 7, dt);

      if (spin > 0) {
        const before = spin;
        spin = Math.max(0, spin - dt / 0.55);
        if (before > 0.5 && spin <= 0.5 && pending >= 0) { wear(pending); pending = -1; }
        if (spin === 0 && pending >= 0) { wear(pending); pending = -1; }
      }
      const e = 1 - spin, turn = spin > 0 ? (e * e * (3 - 2 * e)) * Math.PI * 2 : 0;
      root.rotation.y = facing + turn;

      const A = (0.52 + run * 0.28) * moving, sw = Math.sin(phase);
      legs.forEach((l, i) => {
        const p = phase + (i ? Math.PI : 0), s = Math.sin(p);
        l.hip.rotation.x = -s * A;
        const bend = Math.max(0, Math.cos(p)) * (0.85 + run * 0.6) * moving;
        l.knee.rotation.x = bend + 0.03;
        l.foot.rotation.x = s * A - bend * 0.55;
        l.hip.rotation.z = (i ? 1 : -1) * 0.035 * (1 - moving);
      });
      const breathe = still ? 0 : Math.sin(t * 1.9) * (1 - moving);
      arms.forEach((a, i) => {
        const s = Math.sin(phase + (i ? 0 : Math.PI));
        a.shoulder.rotation.x = -s * A * 0.85;
        a.shoulder.rotation.z = a.side * (0.17 + breathe * 0.012);
        a.elbow.rotation.x = -(0.22 + moving * (0.35 + run * 0.7));
      });
      if (greetLoop && !still && wave <= 0) wave = 1;
      if (wave > 0) {
        wave = Math.max(0, wave - dt / (greetLoop ? 2.6 : 1.5));
        const k = Math.sin(Math.min(1, wave * 1.15) * Math.PI), a = arms[0];
        const up = Math.min(1, k * 2.2);
        a.shoulder.rotation.z = -0.17 - up * 2.35;
        a.shoulder.rotation.x *= 1 - up;
        a.elbow.rotation.x *= 1 - up;
        a.elbow.rotation.z = up * (-0.25 + Math.sin(t * 11) * 0.34);
      } else arms[0].elbow.rotation.z = 0;

      let lift = 0, squash = 0;
      if (jump > 0) {
        jump = Math.max(0, jump - dt / 0.62);
        lift = 4 * jump * (1 - jump) * 0.95;
        squash = jump === 0 ? 0 : (0.5 - Math.abs(jump - 0.5)) * 0.1;
      }
      body.position.y = Math.abs(Math.cos(phase)) * 0.07 * moving - 0.045 * moving + lift + breathe * 0.004;
      body.scale.set(1 - squash, 1 + squash + Math.sin(spin * Math.PI) * 0.05, 1 - squash);
      body.rotation.x = moving * (0.05 + run * 0.16);
      torso.rotation.y = -sw * 0.13 * moving;
      torso.scale.y = 1 + breathe * 0.008;
      head.rotation.y = damp(head.rotation.y, moving > 0.4 ? -0.2 : look.x * 0.55, 6, dt);
      head.rotation.x = damp(head.rotation.x, moving > 0.4 ? 0 : -look.y * 0.28, 6, dt);

      if (mortar) {
        if (toss > 0) {
          toss = Math.max(0, toss - dt / 1.25);
          mortar.position.y = 4 * toss * (1 - toss) * 2.3;
          mortar.rotation.y = (1 - toss) * Math.PI * 4;
          mortar.rotation.x = Math.sin((1 - toss) * Math.PI) * 0.6;
        } else { mortar.position.y = 0; mortar.rotation.set(0, 0, 0); }
      }
      blink -= dt;
      const shut = blink < 0.12 && !still;
      eyes.forEach(({ e: eye }) => (eye.scale.y = shut ? 0.12 : 1.2));
      if (blink < 0) blink = 2 + Math.random() * 3;
    },
  };
}
