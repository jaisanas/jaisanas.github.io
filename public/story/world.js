// One long strip of land. x is time: campus on the left, the harbour and the night pier on the right.
import { add, mat, rbox } from './character.js';
const THREE = globalThis.THREE;
const { Group, Vector3, Color } = THREE;

// Where the character stands for each section of the page, in page order.
export const STOPS = [0, 26, 50, 74, 99, 124, 149, 174, 204, 232, 246, 260, 274, 288, 302, 316, 330, 346, 366];
const SEA_FROM = 189;
export const END = STOPS[STOPS.length - 1];

// One look per stop: the career is a single day, from dawn on campus to night on the pier.
const LOOKS = [
  { x: 0, top: '#5fb0ea', hor: '#ffe9cf', ground: '#93cf74', path: '#f6e4c0', far: '#86bfd0', sun: '#fff0d8', power: 2.7, hemi: 1.6, night: 0, sunY: 0.3 },
  { x: 26, top: '#4c9fe2', hor: '#d5eefc', ground: '#8ac96e', path: '#f3e6c8', far: '#8dbfd2', sun: '#fff0d6', power: 2.9, hemi: 1.5, night: 0, sunY: 0.62 },
  { x: 50, top: '#45a6dc', hor: '#d9f6e6', ground: '#a9d79a', path: '#f4eedd', far: '#93cdbb', sun: '#fff6e4', power: 3, hemi: 1.5, night: 0, sunY: 0.8 },
  { x: 74, top: '#3b8ee0', hor: '#cfe7ff', ground: '#b9c8d8', path: '#eef2f6', far: '#8fb4d9', sun: '#ffffff', power: 3, hemi: 1.5, night: 0, sunY: 0.95 },
  { x: 99, top: '#3a93d6', hor: '#ffeec9', ground: '#d9bf8f', path: '#7c8492', far: '#c9b98f', sun: '#fff1cf', power: 3, hemi: 1.4, night: 0, sunY: 0.9 },
  { x: 124, top: '#56b0dc', hor: '#fff1d2', ground: '#9acb77', path: '#efe0c2', far: '#9dc4a5', sun: '#ffeabf', power: 2.9, hemi: 1.4, night: 0, sunY: 0.74 },
  { x: 149, top: '#6d8fe0', hor: '#ffd9c7', ground: '#cfc6e2', path: '#f3edf7', far: '#a8a5d6', sun: '#ffdcb8', power: 2.7, hemi: 1.3, night: 0, sunY: 0.55 },
  { x: 174, top: '#5b62c4', hor: '#ffb99e', ground: '#a49bcb', path: '#ddd3ec', far: '#8f82bd', sun: '#ffc296', power: 2.5, hemi: 1.2, night: 0, sunY: 0.34 },
  { x: 204, top: '#434a9c', hor: '#ff9f62', ground: '#a08c96', path: '#e6cdb9', far: '#8a5f86', sun: '#ffa566', power: 2.5, hemi: 1.15, night: 0.08, sunY: 0.13 },
  { x: 232, top: '#1c1f57', hor: '#a85a8e', ground: '#54497a', path: '#a98ea9', far: '#4a3a73', sun: '#c9b6ff', power: 1.5, hemi: 1.1, night: 0.7, sunY: 0.7 },
  { x: 250, top: '#0c1136', hor: '#3a3a82', ground: '#383762', path: '#837fae', far: '#2b2c5e', sun: '#b9c4ff', power: 1.35, hemi: 1.05, night: 1, sunY: 0.72 },
  { x: 346, top: '#0f1740', hor: '#4a4590', ground: '#383a68', path: '#8a86b4', far: '#2f3166', sun: '#b9c4ff', power: 1.35, hemi: 1.05, night: 1, sunY: 0.72 },
  { x: 366, top: '#29488f', hor: '#ff9f8c', ground: '#5c5f92', path: '#cbb4c6', far: '#5a5594', sun: '#ffc0a0', power: 2.1, hemi: 1.25, night: 0.25, sunY: 0.16 },
];
const COLOR_KEYS = ['top', 'hor', 'ground', 'path', 'far', 'sun'];
for (const l of LOOKS) for (const k of COLOR_KEYS) l[k] = new Color(l[k]);
export function lookAt(x, out) {
  let i = 1;
  while (i < LOOKS.length - 1 && LOOKS[i].x < x) i++;
  const a = LOOKS[i - 1], b = LOOKS[i];
  let t = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
  t = t * t * (3 - 2 * t);
  for (const k of COLOR_KEYS) (out[k] ??= new Color()).copy(a[k]).lerp(b[k], t);
  for (const k of ['power', 'hemi', 'night', 'sunY']) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

const cyl = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n);
const ball = (r, n = 18) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const glow = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
function prism(w, h, d) { // gable roof
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 });
  return g.translate(0, 0, -(d - 0.1) / 2);
}

const FONT = '"Gabarito", system-ui, sans-serif';
export function label(text, { bg = '#ffffff', fg = '#1b1b2b', w = 512, h = 128, size = 74, emissive = 0 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n');
  let s = size;
  do { g.font = `700 ${s}px ${FONT}`; s -= 2; } while (s > 12 && lines.some((l) => g.measureText(l).width > w * 0.9));
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + s * 0.06 + (i - (lines.length - 1) / 2) * s * 1.1));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return emissive ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
}
const sign = (p, text, w, h, x, y, z, opts) => {
  const m = add(p, new THREE.PlaneGeometry(w, h), label(text, { w: 512, h: Math.round((512 * h) / w), ...opts }), x, y, z);
  m.castShadow = false;
  return m;
};

// ---- Reusable props ----
const tree = (p, x, z, s = 1, c = '#5da65a') => {
  const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  add(g, cyl(0.12, 0.19, 1.6), mat('#80593a'), 0, 0.8, 0);
  add(g, ball(0.95), mat(c), 0, 2.2, 0);
  add(g, ball(0.68), mat(c), 0.6, 1.85, 0.25);
  add(g, ball(0.62), mat(c), -0.55, 1.95, 0.2);
  g.userData.sway = Math.random() * 6;
  return g;
};
const pine = (p, x, z, s = 1, c = '#2f6b52') => {
  const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  add(g, cyl(0.12, 0.16, 0.8), mat('#5f4530'), 0, 0.4, 0);
  for (let i = 0; i < 3; i++) add(g, new THREE.ConeGeometry(1 - i * 0.24, 1.3, 16), mat(c), 0, 1.3 + i * 0.75, 0);
  return g;
};
const birch = (p, x, z, h = 6) => {
  add(p, cyl(0.11, 0.17, h), mat('#e9e6da'), x, h / 2, z);
  for (let i = 0; i < 7; i++) add(p, cyl(0.15, 0.155, 0.05, 12), mat('#2c2a2a'), x, 0.5 + i * h * 0.13 + (i % 2) * 0.2, z).scale.set(1, 1 + (i % 3), 0.96);
};
const palm = (p, x, z, s = 1) => {
  const g = new Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g);
  for (let i = 0; i < 5; i++) add(g, cyl(0.12, 0.17, 0.62), mat('#d08c52'), i * i * 0.035, 0.3 + i * 0.56, 0, 0, 0, -i * 0.07);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, leaf = add(g, ball(0.7, 14), mat('#3fae74'), 0.56 + Math.cos(a) * 0.62, 2.95, Math.sin(a) * 0.62, 0, -a, -0.38);
    leaf.scale.set(1, 0.11, 0.32);
  }
  g.userData.sway = Math.random() * 6;
};
const lamp = (p, x, z, lit = true) => {
  add(p, cyl(0.06, 0.09, 3.6), mat('#2d3146'), x, 1.8, z);
  add(p, ball(0.24), lit ? glow('#ffd98a', 1.4) : mat('#fff6e0'), x, 3.75, z);
  add(p, cyl(0.02, 0.2, 0.16), mat('#2d3146'), x, 3.98, z);
};
const boxStack = (p, x, z, list) => list.forEach(([dx, y, s, c]) => {
  const g = new Group(); g.position.set(x + dx, y + s / 2, z); g.rotation.y = dx * 0.6; p.add(g);
  add(g, rbox(s, s * 0.86, s, 0.04), mat(c));
  add(g, rbox(s * 0.2, s * 0.88, s * 1.01, 0.01), mat('#f5e6c4'));
});
const building = (p, x, z, w, h, d, c, win = '#dcecff', lit = 0) => {
  add(p, rbox(w, h, d, 0.1), mat(c), x, h / 2, z);
  const cols = Math.max(2, Math.round(w / 0.9)), rows = Math.max(2, Math.round(h / 1.15));
  const im = new THREE.InstancedMesh(rbox(0.5, 0.62, 0.06, 0.02), lit ? glow(win, lit) : mat(win, { roughness: 0.25 }), cols * rows);
  const m = new THREE.Matrix4();
  for (let i = 0; i < cols * rows; i++) im.setMatrixAt(i, m.makeTranslation(x + ((i % cols) - (cols - 1) / 2) * (w / (cols + 0.4)), 0.95 + Math.floor(i / cols) * ((h - 0.8) / rows), z + d / 2 + 0.02));
  p.add(im);
};

// ---- Stations. Each gets a group centred on its stop; +x is right, -z is away from the camera. ----
const builders = [
  // 0 Student days
  (g) => {
    tree(g, 1.2, -8.5, 1.5, '#57a062'); tree(g, 11, -8, 1.5, '#78b65f'); for (const [x, z, k] of [[-3.4, -7, 0.7], [-8.6, -8, 0.9], [-12.4, -7, 0.8]]) for (let i = 0; i < 3; i++) add(g, ball(k * (0.9 + (i % 2) * 0.3)), mat(i % 2 ? '#7cc266' : '#6ab35c'), x + (i - 1) * k, k * 0.35, z + (i % 2) * 0.3); tree(g, 13, -4.5, 1.2);
    add(g, rbox(3, 0.16, 0.8), mat('#b9743f'), 2.9, 0.75, -2.6); add(g, rbox(3, 0.5, 0.12), mat('#b9743f'), 2.9, 1.35, -2.95, -0.15);
    for (const x of [1.7, 4.1]) add(g, rbox(0.14, 0.75, 0.7), mat('#454a5e'), x, 0.36, -2.6);
    [['#e4573d', 0.9], ['#2f7fc1', 1.05], ['#f2b632', 1.2]].forEach(([c, y], i) => add(g, rbox(0.8, 0.14, 0.55, 0.03), mat(c), 3.4 + i * 0.03, y, -2.5, 0, 0.2 * i, 0));
    add(g, rbox(0.85, 0.05, 0.6, 0.02), mat('#3a4050'), 2.1, 0.86, -2.5); add(g, rbox(0.85, 0.56, 0.05, 0.02), mat('#3a4050'), 2.1, 1.14, -2.8, -0.25);
    add(g, new THREE.PlaneGeometry(0.75, 0.46), glow('#8fe0ff', 0.5), 2.1, 1.15, -2.765, -0.25);
    // campus notice board
    add(g, rbox(3.4, 2, 0.16), mat('#7d5232'), 7.6, 2.1, -6.4); sign(g, 'Bandung\n2011', 3.1, 1.7, 7.6, 2.1, -6.3, { bg: '#fff6df', fg: '#28406b', size: 120 });
    for (const x of [6.2, 9]) add(g, cyl(0.08, 0.08, 2.4), mat('#5e3d25'), x, 1.1, -6.45);
  },
  // 1 Graduation hall, with the layered campus roofs
  (g) => {
    const h = new Group(); h.position.set(3.4, 0, -9); g.add(h);
    add(h, rbox(13, 0.5, 5, 0.08), mat('#d9d2c3'), 0, 0.25, 0);
    add(h, rbox(11, 3.6, 3.4, 0.08), mat('#f6ead2'), 0, 2.2, -0.4);
    for (let i = 0; i < 7; i++) { add(h, cyl(0.19, 0.24, 3.4), mat('#8b8577'), -5.4 + i * 1.8, 2.1, 1.7); }
    for (let i = 0; i < 6; i++) add(h, rbox(1.05, 2.4, 0.1), mat('#3f4a66', { roughness: 0.3 }), -4.5 + i * 1.8, 1.8, 1.32);
    const roof = mat('#5a4038');
    for (const x of [-4.1, 0, 4.1]) {
      add(h, prism(4.9, 2.3, 6), roof, x, 3.9, 0.2);
      add(h, prism(3, 2.1, 4.6), roof, x, 5.3, 0.2);
      add(h, prism(4.1, 1.7, 0.1), mat('#fff3da'), x, 4.0, 3.2);
    }
    for (const [x, c] of [[-4.6, '#1d4f9e'], [11.4, '#e8b23a']]) { add(g, cyl(0.06, 0.06, 5), mat('#c9ccd6'), x, 2.5, -4.4); add(g, rbox(1.1, 2.8, 0.05, 0.02), mat(c), x + 0.6, 3.4, -4.4); }
    sign(g, 'ITB\n2016', 0.96, 1.3, -4, 3.6, -4.36, { bg: '#1d4f9e', fg: '#ffffff', size: 190 });
    for (let i = 0; i < 9; i++) {
      const c = ['#e4573d', '#f2b632', '#49a6e0', '#ffffff'][i % 4], x = 6 + (i % 3) * 0.55 + (i > 5 ? 0.25 : 0), y = 3.2 + Math.floor(i / 3) * 0.6 + (i % 2) * 0.2;
      const b = add(g, ball(0.34), mat(c, { roughness: 0.3 }), x, y, -2.8); b.scale.y = 1.15; b.userData.bob = i;
      add(g, cyl(0.01, 0.01, y - 0.6, 4), mat('#ffffff'), (x + 6.5) / 2, (y + 0.4) / 2, -2.8, 0, 0, (6.5 - x) * 0.25);
    }
    tree(g, -9, -6, 1.5); tree(g, 13.5, -5, 1.3, '#78b65f');
  },
  // 2 Marketplace
  (g) => {
    const stall = (x, z, c, name) => {
      const s = new Group(); s.position.set(x, 0, z); g.add(s);
      add(s, rbox(4.2, 1.1, 1.3, 0.06), mat('#fff8ea'), 0, 0.55, 0); add(s, rbox(4.3, 0.12, 1.5, 0.04), mat('#c48a50'), 0, 1.15, 0);
      for (const px of [-2, 2]) add(s, cyl(0.06, 0.06, 3.4), mat('#e9e4d6'), px, 1.7, -0.5);
      for (let i = 0; i < 6; i++) add(s, rbox(0.72, 0.09, 1.9, 0.03), mat(i % 2 ? '#ffffff' : c), -1.8 + i * 0.72, 3.25, 0.15, 0.38);
      if (name) sign(s, name, 3, 0.62, 0, 0.55, 0.67, { bg: c, fg: '#ffffff', size: 78 });
      [['#e4573d', -1.4], ['#f2b632', -0.7], ['#49a6e0', 0], ['#ef7fa3', 0.7], ['#7dbb5a', 1.4]].forEach(([k, px], i) => add(s, i % 2 ? ball(0.24) : rbox(0.44, 0.5, 0.4, 0.06), mat(k), px, 1.45, 0));
    };
    stall(4.2, -4.2, '#2f9e55', 'Tokopedia'); stall(10.2, -5.6, '#e98a3a'); stall(-3.6, -6.6, '#49a6e0'); stall(-10, -5.4, '#ef7fa3');
    boxStack(g, 7.6, -2.6, [[-0.6, 0, 0.95, '#d6a566'], [0.5, 0, 0.8, '#c8935a'], [-0.1, 0.84, 0.7, '#e0b478']]);
    // card terminal, for the payment line to the insurer
    add(g, rbox(1, 1.7, 0.34, 0.1), mat('#2c3346'), 1.9, 1.5, -2.9, -0.2); add(g, rbox(0.8, 0.62, 0.05, 0.03), glow('#b7f5c9', 0.6), 1.9, 1.95, -2.82, -0.2);
    for (let i = 0; i < 9; i++) add(g, rbox(0.18, 0.13, 0.06, 0.03), mat('#f1f3f7'), 1.67 + (i % 3) * 0.23, 1.42 - Math.floor(i / 3) * 0.2, -2.7, -0.2);
    add(g, cyl(0.3, 0.42, 0.7), mat('#444c62'), 1.9, 0.35, -3);
    tree(g, 14.5, -8, 1.5, '#5fae78');
  },
  // 3 CRM: an office front with conversations floating out of it
  (g) => {
    building(g, 4, -10, 7, 8.5, 3, '#f4f8fc', '#6da6e0'); building(g, -4.5, -12, 6, 11, 3, '#5a83c4', '#cfe4ff'); building(g, 11.5, -12, 5.5, 7, 3, '#dbe5f0', '#6da6e0'); building(g, -11, -11, 5, 6.5, 3, '#eef3f8', '#6da6e0');
    sign(g, 'Qontak', 3.4, 0.9, 2.6, 6.75, -8.38, { bg: '#1f5fbf', fg: '#ffffff', size: 110 });
    add(g, rbox(3.8, 0.14, 1.4), mat('#d3a36c'), 4.4, 1.25, -3); for (const x of [2.7, 6.1]) add(g, rbox(0.12, 1.2, 1.2), mat('#48505f'), x, 0.6, -3);
    for (const [x, c] of [[3.7, '#8fd0ff'], [5.2, '#ffe08a']]) { add(g, rbox(1.35, 0.86, 0.08, 0.04), mat('#2b3140'), x, 2.02, -3.1); add(g, new THREE.PlaneGeometry(1.2, 0.72), glow(c, 0.55), x, 2.02, -3.04); add(g, cyl(0.05, 0.16, 0.36), mat('#2b3140'), x, 1.45, -3.15); }
    [[1.6, 4.6, '#ffffff', 1.5], [4.5, 5, '#2f7fe0', 1.8], [7.3, 4.2, '#ffffff', 1.3], [8.6, 5.7, '#ffc24a', 1.2]].forEach(([x, y, c, w], i) => {
      const b = new Group(); b.position.set(x, y, -3.4 - i * 0.3); b.userData.bob = i * 1.7; g.add(b);
      add(b, rbox(w, w * 0.56, 0.2, 0.09), mat(c)); add(b, new THREE.ConeGeometry(0.16, 0.36, 4), mat(c), -w * 0.25, -w * 0.36, 0, Math.PI, 0.7, 0);
      for (let k = 0; k < 2; k++) add(b, rbox(w * (k ? 0.45 : 0.68), 0.08, 0.05, 0.02), mat(c === '#ffffff' ? '#9fb6d2' : '#ffffff'), k ? -w * 0.11 : 0, k ? -0.12 : 0.1, 0.11);
    });
  },
  // 4 Trucks and containers
  (g) => {
    const t = new Group(); t.position.set(5.4, 0, -4.2); g.add(t); t.userData.truck = true;
    add(t, rbox(5.6, 2.5, 2, 0.08), mat('#e8752a'), 0.8, 2.05, 0); sign(t, 'Kargo', 2.7, 0.8, -0.35, 2.2, 1.02, { bg: '#e8752a', fg: '#ffffff', size: 130 });
    for (let i = 0; i < 9; i++) if (i < 1 || i > 7) add(t, rbox(0.1, 2.2, 0.06, 0.02), mat('#c65d1a'), -1.7 + i * 0.62, 2.05, 1.01);
    add(t, rbox(1.7, 2, 1.9, 0.16), mat('#ffffff'), -3.1, 1.7, 0); add(t, rbox(0.9, 0.75, 1.92, 0.05), mat('#35506b', { roughness: 0.2 }), -3.55, 2.15, 0); add(t, rbox(7.6, 0.24, 1.7, 0.05), mat('#30343f'), -0.1, 0.72, 0);
    add(t, ball(0.13), glow('#fff2b8', 1), -3.95, 1.1, 0.7);
    for (const x of [-3, 1.6, 2.9]) for (const z of [-0.8, 0.8]) { const w = add(t, cyl(0.48, 0.48, 0.34, 24), mat('#22252d'), x, 0.48, z, Math.PI / 2); add(w, cyl(0.22, 0.22, 0.36, 16), mat('#c9ced8')); }
    [[-6, 0, '#2f8f86'], [-6.4, 1.62, '#c8463a'], [-10.5, 0, '#e0a63a'], [13.5, 0, '#3a6fb5'], [13.8, 1.62, '#e0a63a']].forEach(([x, y, c]) => {
      add(g, rbox(4, 1.6, 1.7, 0.05), mat(c), x, y + 0.8, -7.4);
      for (let i = 0; i < 9; i++) add(g, rbox(0.12, 1.4, 0.06, 0.02), mat(c), x - 1.7 + i * 0.42, y + 0.8, -6.53);
    });
    // clock on a pole: one time for every actor
    add(g, cyl(0.07, 0.09, 4.4), mat('#30343f'), 11, 2.2, -3.4); add(g, cyl(0.7, 0.7, 0.18, 32), mat('#30343f'), 11, 4.8, -3.4, Math.PI / 2); add(g, cyl(0.6, 0.6, 0.2, 32), mat('#ffffff'), 11, 4.8, -3.39, Math.PI / 2);
    add(g, rbox(0.06, 0.45, 0.03, 0.01), mat('#c8463a'), 11, 5, -3.27); add(g, rbox(0.06, 0.32, 0.03, 0.01), mat('#30343f'), 11.13, 4.76, -3.27, 0, 0, 1.2);
    for (const [x, z] of [[1.6, -2.6], [10, -2.4]]) { add(g, new THREE.ConeGeometry(0.24, 0.66, 18), mat('#e8752a'), x, 0.36, z); add(g, rbox(0.56, 0.06, 0.56, 0.02), mat('#30343f'), x, 0.05, z); }
  },
  // 5 A street of homes
  (g) => {
    const house = (x, z, c, r, s = 1) => {
      const h = new Group(); h.position.set(x, 0, z); h.scale.setScalar(s); g.add(h);
      add(h, rbox(3.4, 2.5, 2.6, 0.06), mat(c), 0, 1.25, 0);
      const roof = add(h, prism(4.1, 1.6, 3.2), mat(r), 0, 2.45, 0);
      roof.position.y = 2.45;
      add(h, rbox(0.75, 1.45, 0.1, 0.04), mat('#7a4b2e'), -0.8, 0.75, 1.32); add(h, ball(0.05), mat('#f2c14e'), -0.55, 0.75, 1.4);
      add(h, rbox(1.05, 0.9, 0.08, 0.03), mat('#ffffff'), 0.75, 1.4, 1.3); add(h, rbox(0.9, 0.75, 0.1, 0.02), mat('#8fd0ee', { roughness: 0.2 }), 0.75, 1.4, 1.31);
      add(h, rbox(0.4, 1, 0.4, 0.04), mat('#b7604a'), 1.1, 3.6, -0.3);
    };
    house(5, -5.6, '#fff3df', '#d9583f', 1.15); house(10.6, -7, '#ffe0a8', '#22717a', 1.05); house(-1.4, -8.2, '#cfe9e4', '#c8783a', 1.05); house(-7.8, -6.2, '#ffd9cf', '#5b4a86', 1.1); house(-13, -8, '#fff3df', '#22717a');
    for (let i = 0; i < 16; i++) { const x = 1.4 + i * 0.62; if (i === 5 || i === 6) continue; add(g, rbox(0.17, 0.95, 0.08, 0.03), mat('#ffffff'), x, 0.5, -3.3); }
    add(g, rbox(3.3, 0.1, 0.06, 0.02), mat('#ffffff'), 2.8, 0.6, -3.35); add(g, rbox(5.2, 0.1, 0.06, 0.02), mat('#ffffff'), 8.2, 0.6, -3.35);
    // mailbox with a badge, for the notification service
    add(g, cyl(0.06, 0.06, 1.2), mat('#7a4b2e'), 2.2, 0.6, -2.4); add(g, rbox(0.5, 0.45, 0.8, 0.1), mat('#2f7fc1'), 2.2, 1.35, -2.4, 0, 0.5); add(g, ball(0.15), glow('#e4573d', 0.5), 2.48, 1.66, -2.2);
    sign(g, 'Pinhome', 1.8, 0.6, 6.3, 1.75, -3.2, { bg: '#22717a', fg: '#ffffff', size: 104 }); for (const x of [5.6, 7]) add(g, cyl(0.05, 0.05, 1.7), mat('#7a4b2e'), x, 0.85, -3.28);
    tree(g, 8.2, -5.8, 1, '#64ab5c'); tree(g, 1.4, -6, 1.1, '#7cba62'); tree(g, 14.8, -5, 1.2, '#64ab5c');
  },
  // 6 The bank
  (g) => {
    const b = new Group(); b.position.set(5, 0, -8); g.add(b);
    for (let i = 0; i < 3; i++) add(b, rbox(11 - i * 0.7, 0.3, 5 - i * 0.6, 0.04), mat('#ece6f4'), 0, 0.15 + i * 0.3, 0);
    add(b, rbox(8.6, 4, 2.6, 0.05), mat('#d9d0ea'), 0, 2.9, -0.6);
    for (let i = 0; i < 6; i++) { const x = -3.9 + i * 1.56; add(b, cyl(0.29, 0.33, 3.5, 24), mat('#ffffff'), x, 2.75, 1.2); add(b, rbox(0.86, 0.2, 0.86, 0.04), mat('#ffffff'), x, 4.6, 1.2); add(b, rbox(0.86, 0.18, 0.86, 0.04), mat('#ffffff'), x, 1, 1.2); }
    add(b, rbox(9.6, 0.7, 3.6, 0.06), mat('#4b3f78'), 0, 5.05, 0.3); sign(b, 'Aladin Bank', 5, 0.56, 0, 5.05, 2.12, { bg: '#4b3f78', fg: '#ffe2a8', size: 52 });
    add(b, prism(10, 1.7, 3.6), mat('#ffffff'), 0, 5.4, 0.3); add(b, cyl(0.5, 0.5, 0.12, 30), mat('#f0b84a', { metalness: 0.5, roughness: 0.35 }), 0, 6, 2.15, Math.PI / 2);
    add(b, rbox(1.4, 2.7, 0.12, 0.05), mat('#6a4a34'), 0, 2.2, 0.74);
    const coin = mat('#f0b84a', { metalness: 0.45, roughness: 0.35 });
    [[2, 5], [2.9, 8], [3.8, 3], [10.8, 6]].forEach(([x, n]) => { for (let i = 0; i < n; i++) add(g, cyl(0.4, 0.4, 0.13, 28), coin, x + Math.sin(i * 2.3) * 0.04, 0.08 + i * 0.145, -3); });
    // safe
    add(g, rbox(1.9, 1.9, 1.5, 0.1), mat('#55607a'), 8.4, 0.98, -3.2); add(g, rbox(1.5, 1.5, 0.1, 0.06), mat('#6f7b98'), 8.4, 0.98, -2.44); const d = add(g, cyl(0.34, 0.34, 0.12, 28), mat('#e3e7f0', { metalness: 0.6, roughness: 0.3 }), 8.4, 1, -2.34, Math.PI / 2); add(d, rbox(0.8, 0.1, 0.09, 0.03), mat('#e3e7f0')); add(d, rbox(0.09, 0.1, 0.8, 0.03), mat('#e3e7f0'));
    building(g, -5, -13, 6, 9, 3, '#a99ad0', '#fbe3c0'); building(g, 14.5, -12, 5, 7.4, 3, '#b7a9da', '#fbe3c0'); tree(g, -3, -6, 1.2, '#7c9f8c'); tree(g, 13, -5.6, 1.2, '#7c9f8c');
  },
  // 7 Two teams: a server swarm on one side, a phone and its data pipe on the other
  (g, fx) => {
    for (let r = 0; r < 3; r++) {
      const x = 1.75 + r * 1.27; add(g, rbox(1.15, 3.7, 1.2, 0.07), mat('#2c2f4c'), x, 1.85, -4.6);
      for (let k = 0; k < 6; k++) { add(g, rbox(0.95, 0.42, 0.06, 0.03), mat('#474c74'), x, 0.6 + k * 0.52, -3.98); const l = add(g, ball(0.055, 8), glow(k % 3 === r % 3 ? '#ffc24a' : '#5cf0c0', 1.3), x + 0.33, 0.6 + k * 0.52, -3.93); fx.blink.push([l, r * 1.3 + k]); add(g, rbox(0.42, 0.05, 0.03, 0.01), mat('#8c93c4'), x - 0.18, 0.6 + k * 0.52, -3.93); }
    }
    sign(g, 'Unirsal', 2.4, 0.6, 3, 4.15, -4.2, { bg: '#2a3f8a', fg: '#ffffff', size: 92 });
    const ph = new Group(); ph.position.set(6.5, 2.25, -4.4); ph.rotation.y = -0.2; ph.scale.setScalar(0.88); g.add(ph);
    add(ph, rbox(2.4, 4.7, 0.3, 0.14), mat('#1f2233')); add(ph, new THREE.PlaneGeometry(2.12, 4.3), glow('#fff3e6', 0.35), 0, 0, 0.16);
    sign(ph, 'Corgee', 1.7, 0.5, 0, 1.6, 0.18, { bg: '#ff8d6b', fg: '#ffffff', size: 104 });
    [0.62, 0.95, 0.45, 1.2, 0.8].forEach((h, i) => add(ph, rbox(0.24, h, 0.05, 0.03), mat(['#5b62c4', '#ff8d6b'][i % 2]), -0.72 + i * 0.36, -1.45 + h / 2, 0.19));
    for (let i = 0; i < 3; i++) add(ph, rbox(1.7, 0.26, 0.05, 0.03), mat('#e3d5ea'), 0, 0.98 - i * 0.4, 0.18);
    const c = new THREE.CatmullRomCurve3([new Vector3(3, 0.6, -4), new Vector3(3.2, 0.5, -2.7), new Vector3(4.4, 0.3, -2.3), new Vector3(5.8, 0.3, -2.5), new Vector3(6.5, 0.45, -4)]);
    add(g, new THREE.TubeGeometry(c, 40, 0.2, 12), mat('#c9c3ea', { transparent: true, opacity: 0.45, roughness: 0.2 })).castShadow = false;
    for (let i = 0; i < 9; i++) fx.flow.push([add(g, ball(0.1, 10), glow('#ff8d6b', 1)), c, i / 9]);
    building(g, -5.5, -13, 6, 8, 3, '#7c72b4', '#ffd2a8', 0.5); building(g, 1.5, -14, 5, 10.5, 3, '#6b63a6', '#ffd2a8', 0.5); building(g, 13, -13, 6, 9, 3, '#7c72b4', '#ffd2a8', 0.5); building(g, 7.4, -15, 5, 7.6, 3, '#8a80c0', '#ffd2a8', 0.5);
  },
  // 8 Harbour
  (g, fx) => {
    const s = new Group(); s.position.set(6, 0.1, -17); g.add(s); fx.ship = s;
    const hull = new THREE.Shape(); hull.moveTo(-10, 2.6).lineTo(10.6, 2.6).lineTo(9, -0.6).lineTo(-9.4, -0.6).lineTo(-10, 2.6);
    add(s, new THREE.ExtrudeGeometry(hull, { depth: 3.6, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 2 }), mat('#b8403c'), 0, 0, -1.8); add(s, rbox(20.4, 0.34, 4.1, 0.08), mat('#ffffff'), 0.2, 2.6, 0);
    const cs = ['#e8a23a', '#2f8f86', '#3a5fa8', '#e06a4a', '#f0e2c4'];
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2 + ((i * 7) % 3); k++) add(s, rbox(2.2, 1.05, 3.4, 0.05), mat(cs[(i * 3 + k * 2) % 5]), -3.2 + i * 2.28, 3.3 + k * 1.08, 0);
    add(s, rbox(2.8, 5, 3.4, 0.1), mat('#fff6ea'), -7.2, 5.2, 0); add(s, rbox(3.4, 0.9, 3.8, 0.06), mat('#33406a', { roughness: 0.2 }), -7.2, 7, 0); add(s, cyl(0.45, 0.5, 1.6), mat('#e8a23a'), -7.8, 8.4, 0);
    // gantry crane
    const c = new Group(); c.position.set(12.5, 0, -6.4); g.add(c); const y = mat('#f0b23a');
    for (const x of [-1.6, 1.6]) for (const z of [-1.3, 1.3]) add(c, rbox(0.3, 8, 0.3, 0.05), y, x, 4, z);
    add(c, rbox(3.6, 0.3, 0.3, 0.05), y, 0, 4, 1.3); add(c, rbox(3.6, 0.4, 3, 0.05), y, 0, 8, 0); add(c, rbox(14, 0.45, 0.6, 0.06), y, -4, 8.4, 0); add(c, rbox(1.2, 0.9, 1.1, 0.08), mat('#33406a'), 0.6, 8.9, 0);
    const hook = new Group(); hook.position.set(-6.5, 0, 0); c.add(hook); fx.hook = hook; for (const x of [-0.8, 0.8]) add(hook, cyl(0.025, 0.025, 3, 6), mat('#30343f'), x, 6.8, 0); add(hook, rbox(2.2, 1.05, 1.2, 0.05), mat('#2f8f86'), 0, 4.9, 0);
    for (const x of [-9, -4.5, 0, 4.5, 9]) { add(g, cyl(0.2, 0.24, 0.55), mat('#33406a'), x, 0.28, -3.7); add(g, cyl(0.3, 0.3, 0.12), mat('#33406a'), x, 0.6, -3.7); }
    add(g, rbox(3.4, 0.86, 0.12, 0.05), mat('#33406a'), 2.6, 1.6, -3.3); sign(g, 'Marinetechs', 3.1, 0.68, 2.6, 1.6, -3.22, { bg: '#33406a', fg: '#ffffff', size: 80 }); for (const x of [1.4, 3.8]) add(g, cyl(0.06, 0.06, 1.6), mat('#33406a'), x, 0.8, -3.34);
    lamp(g, -2.6, -3.2); lamp(g, 7, -3.2);
  },
  // 9 Pier gate
  (g) => {
    for (const x of [-0.6, 6.4]) { add(g, rbox(0.7, 6, 0.7, 0.1), mat('#6a4aa8'), x, 3, -3.6); add(g, ball(0.42), glow('#ff6f8b', 1.1), x, 6.35, -3.6); }
    add(g, rbox(7.7, 1.6, 0.5, 0.12), mat('#e8486c'), 2.9, 5, -3.6); sign(g, 'After hours', 6, 1.2, 2.9, 5, -3.32, { bg: '#e8486c', fg: '#fff3d0', size: 82, emissive: 1 });
    for (let i = 0; i < 14; i++) for (const y of [5.92, 4.08]) add(g, ball(0.09, 10), glow('#ffe39a', 1.8), -0.8 + i * 0.57, y, -3.3);
    // ferris wheel far behind
    const w = new Group(); w.position.set(9.5, 8.2, -22); g.add(w); w.userData.wheel = true; add(w, new THREE.TorusGeometry(6, 0.14, 8, 56), glow('#7ad7ff', 0.7)); add(w, new THREE.TorusGeometry(3.4, 0.08, 8, 40), glow('#ff8fb0', 0.7));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(w, cyl(0.05, 0.05, 6), mat('#8f95d0'), Math.cos(a) * 3, Math.sin(a) * 3, 0, 0, 0, a + Math.PI / 2); add(w, ball(0.62), glow(['#ffd166', '#ff6f8b', '#49d0c4'][i % 3], 0.8), Math.cos(a) * 6, Math.sin(a) * 6, 0); }
    for (const s of [-1, 1]) add(g, rbox(0.4, 10, 0.4, 0.05), mat('#4b4f8c'), 9.5 + s * 2.2, 3.4, -23, 0, 0, s * 0.42);
  },
];

// ---- Game booths: a big screen with a real screenshot, and one small scene from that game ----
const booths = [
  { c: '#e8913a', name: 'Backstep', img: 'backstep-1', prop: (g) => { for (const x of [-3.7, 6.3]) { add(g, cyl(0.07, 0.12, 4.2), mat('#2a2238'), x, 2.1, -1.9); add(g, rbox(0.55, 0.75, 0.55, 0.08), glow('#ffb648', 1.8), x, 4.5, -1.9); add(g, new THREE.ConeGeometry(0.52, 0.4, 4), mat('#2a2238'), x, 5.05, -1.9, 0, Math.PI / 4); } boxStack(g, 5.2, -1, [[0, 0, 0.9, '#a86a3a'], [0.1, 0.8, 0.6, '#c98a4c']]); } },
  { c: '#2fb5b0', name: 'Pipkin', img: 'pipkin-1', prop: (g) => { palm(g, -3.9, -2.4, 1.35); palm(g, 6.3, -2.2, 1.2); const r = new Group(); r.position.set(5.2, 0, -0.9); r.rotation.y = -0.4; g.add(r); add(r, ball(0.42), mat('#ffffff', { roughness: 0.3 }), 0, 1.15, 0).scale.set(1.1, 0.95, 1); add(r, rbox(0.62, 0.42, 0.2, 0.09), mat('#1b2333', { roughness: 0.15 }), 0, 1.17, 0.34); for (const s of [-1, 1]) { add(r, ball(0.06), glow('#6ff0ff', 2), s * 0.14, 1.19, 0.45); add(r, rbox(0.18, 0.24, 0.26, 0.06), mat('#ff7d5c'), s * 0.15, 0.12, 0.03); add(r, ball(0.1), mat('#ff7d5c'), s * 0.38, 0.58, 0.05); } add(r, ball(0.28), mat('#ffffff', { roughness: 0.3 }), 0, 0.52, 0); add(r, cyl(0.02, 0.02, 0.28, 6), mat('#8a94a8'), 0, 1.65, 0); add(r, ball(0.08), glow('#6ff0ff', 1.8), 0, 1.82, 0); r.userData.bob = 1; } },
  { c: '#7a4a35', name: 'No Stairs', img: 'no-stairs-1', prop: (g) => { add(g, rbox(1.7, 3.5, 0.24, 0.05), mat('#4a2f22'), 5.9, 1.75, -1.7, 0, -0.25); add(g, rbox(1.35, 3.1, 0.12, 0.04), mat('#120c0a'), 5.88, 1.6, -1.62, 0, -0.25); add(g, rbox(1.3, 3.05, 0.1, 0.04), mat('#8a5d3e'), 5.55, 1.6, -1.05, 0, -1.25); for (const s of [-0.13, 0.13]) add(g, ball(0.055), glow('#fff2c0', 2.4), 6.05 + s, 2.35, -1.52); add(g, rbox(1, 0.8, 0.7, 0.06), mat('#5a3a28'), -3.7, 0.4, -1.4); add(g, cyl(0.05, 0.1, 0.5), mat('#c9a36a'), -3.7, 1.05, -1.4); add(g, cyl(0.2, 0.38, 0.45), glow('#ffd08a', 1.2), -3.7, 1.5, -1.4); } },
  { c: '#4c5a66', name: 'Pale Birch', img: 'pale-birch-2', prop: (g) => { birch(g, -3.7, -2.2, 7); birch(g, -4.6, -3.4, 8); birch(g, 5.7, -1.8, 7.4); birch(g, 7.2, -2.8, 8); birch(g, 8.3, -2, 6.6); const h = add(g, ball(0.26), mat('#dcd8ca'), 6.45, 3.9, -2.6); h.scale.set(0.8, 1.7, 0.8); add(g, cyl(0.1, 0.16, 3.6), mat('#dcd8ca'), 6.45, 1.8, -2.6); for (const s of [-1, 1]) { add(g, ball(0.045), glow('#ffffff', 3), 6.45 + s * 0.09, 4, -2.38); add(g, cyl(0.035, 0.06, 2), mat('#dcd8ca'), 6.45 + s * 0.62, 3.9, -2.6, 0, 0, -s * 0.7); } } },
  { c: '#3f7a4c', name: 'Forest Explorer', img: 'forest-1', prop: (g) => { pine(g, -3.9, -2.4, 1.3); pine(g, -5.4, -3.6, 1.6, '#3f7a4c'); pine(g, 6.2, -2, 1.2, '#3f7a4c'); pine(g, 7.6, -3.2, 1.6); for (let i = 0; i < 3; i++) add(g, cyl(0.12, 0.12, 1.3), mat('#7a5233'), 5, 0.14 + (i === 2 ? 0.2 : 0), -0.9 + (i === 1 ? 0.24 : i === 2 ? 0.12 : 0), 0, 0, Math.PI / 2); const f = add(g, new THREE.ConeGeometry(0.28, 0.75, 12), glow('#ff9d3a', 2), 5, 0.72, -0.78); f.userData.fire = true; } },
  { c: '#ef6f8f', name: 'Food Tower', img: 'food-tower-1', prop: (g) => { const f = new Group(); f.position.set(5.9, 0, -1.4); g.add(f); [['#e0a458', 0.95, 0.5], ['#7cc05a', 1.02, 0.14], ['#7a4326', 0.95, 0.34], ['#ffd04a', 1.04, 0.1], ['#e0a458', 0.95, 0.42]].reduce((y, [c, r, h]) => { add(f, cyl(r, r, h, 28), mat(c), 0, y + h / 2, 0); return y + h; }, 0); const d = add(f, new THREE.TorusGeometry(0.6, 0.3, 16, 32), mat('#ff8fb4', { roughness: 0.35 }), 0, 1.82, 0, Math.PI / 2); for (let i = 0; i < 14; i++) add(d, new THREE.CapsuleGeometry(0.03, 0.1, 3, 6), mat(['#ffffff', '#ffd04a', '#5cc8f0'][i % 3]), Math.cos(i * 0.45) * 0.6, Math.sin(i * 0.45) * 0.6, -0.29, 0, 0, i); add(f, ball(0.4), mat('#fff1dc'), 0, 2.42, 0); add(f, ball(0.13), mat('#e0342f', { roughness: 0.2 }), 0, 2.86, 0); const b = add(g, ball(0.85), mat('#ffffff'), -3.8, 0.5, -1.7); b.scale.y = 0.6; add(g, cyl(0.86, 0.7, 0.2), mat('#4aa6d8'), -3.8, 0.6, -1.7); for (let i = 0; i < 4; i++) add(g, ball(0.2), mat('#a8683f'), -3.8 + Math.cos(i * 1.6) * 0.4, 1, -1.7 + Math.sin(i * 1.6) * 0.35); } },
  { c: '#5d7c78', name: 'Night Shift: Ward 13', img: 'night-shift-1', prop: (g, fx) => { for (let i = 0; i < 3; i++) { const x = 5.1 + i * 0.98; add(g, rbox(0.92, 3.1, 0.8, 0.05), mat('#6f908b'), x, 1.55, -1.8); for (let k = 0; k < 3; k++) add(g, rbox(0.5, 0.05, 0.04, 0.01), mat('#2f403e'), x, 2.6 - k * 0.14, -1.38); add(g, rbox(0.05, 0.24, 0.06, 0.02), mat('#d9e2e0'), x + 0.3, 1.5, -1.37); } add(g, rbox(0.8, 1.3, 0.3, 0.05), mat('#454f4e'), -3.6, 2, -1.8); for (let i = 0; i < 5; i++) add(g, rbox(0.09, 0.55, 0.08, 0.02), glow('#e6f24a', 1.6), -3.84 + i * 0.12, 2.1, -1.63); add(g, cyl(0.06, 0.08, 1.5), mat('#454f4e'), -3.6, 0.7, -1.85); const l = add(g, rbox(1.6, 0.14, 0.4, 0.05), glow('#d8fff2', 1.8), 6.1, 3.7, -1.4); fx.blink.push([l, 20]); } },
];

function booth(g, b, fx, loader) {
  const W = 6, H = 3.375, y = 3.55, z = -2.6, cx = 1.5;
  add(g, rbox(W + 0.7, H + 0.7, 0.5, 0.18), mat(b.c), cx, y, z - 0.3);
  add(g, rbox(W + 0.24, H + 0.24, 0.1, 0.06), mat('#12142a'), cx, y, z - 0.06);
  const screen = new THREE.MeshBasicMaterial({ color: '#2b2f55' });
  const m = add(g, new THREE.PlaneGeometry(W, H), screen, cx, y, z + 0.02);
  m.castShadow = m.receiveShadow = false;
  m.userData.game = b.name;
  g.userData.load = () => loader.load(`story/games/${b.img}.jpg`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    screen.map = t; screen.color.set('#ffffff'); screen.needsUpdate = true;
  });
  add(g, rbox(4.6, 0.86, 0.4, 0.14), mat(b.c), cx, y + H / 2 + 0.72, z - 0.1);
  sign(g, b.name, 4.2, 0.62, cx, y + H / 2 + 0.72, z + 0.12, { bg: b.c, fg: '#ffffff', size: 56, emissive: 1 });
  for (const s of [-1, 1]) add(g, rbox(0.4, 2.1, 0.4, 0.08), mat('#2b2f55'), cx + s * 2.5, 0.9, z - 0.3);
  const n = 15;
  for (let i = 0; i < n; i++) fx.blink.push([add(g, ball(0.07, 8), glow('#ffe39a', 1.9), cx - W / 2 - 0.1 + (i * (W + 0.2)) / (n - 1), y - H / 2 - 0.24, z + 0.02), i * 0.5]);
  b.prop(g, fx);
}

// ---- Earlier Unity experiments: five small arcade cabinets ----
function arcade(g, loader) {
  const bird = loader.load('story/games/bird.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; });
  [['Flappy\nCupcakke', '#e8486c', 1], ['Flappy\nBlorb', '#6a4aa8', 1], ['3D Survival\nGame', '#4f8a4a'], ['Ghost\nHunter', '#3a6fb5'], ['Ray\nGun', '#e8913a']].forEach(([name, c, flappy], i) => {
    const a = new Group(); a.position.set([-1.75, 1.5, 3.08, 4.66, 6.24][i], 0, -2.8); a.scale.setScalar(0.84); a.rotation.y = -i * 0.03; g.add(a);
    add(a, rbox(1.7, 1.5, 1.3, 0.08), mat(c), 0, 0.75, 0); add(a, rbox(1.7, 2.1, 0.8, 0.08), mat(c), 0, 2.4, -0.25); add(a, rbox(1.7, 0.7, 1.1, 0.08), mat(c), 0, 3.6, -0.1);
    add(a, rbox(1.62, 0.14, 0.7, 0.04), mat('#1b1d38'), 0, 1.55, 0.36, 0.2); add(a, cyl(0.03, 0.03, 0.24, 8), mat('#d9dcea'), -0.4, 1.72, 0.36); add(a, ball(0.09), mat('#ff5d73'), -0.4, 1.86, 0.36);
    for (let k = 0; k < 3; k++) add(a, cyl(0.07, 0.07, 0.06, 14), glow(['#ffd166', '#49d0c4', '#ff8fb0'][k], 0.9), 0.1 + k * 0.22, 1.66, 0.38, 0.2);
    sign(a, name, 1.4, 1.2, 0, 2.42, 0.17, { bg: flappy ? '#fff3dc' : '#15183a', fg: flappy ? '#2a1550' : '#9fe8ff', size: flappy ? 86 : 92, emissive: 1 }).position.y = 2.45;
    if (flappy) { const b = add(a, new THREE.PlaneGeometry(0.62, 0.72), new THREE.MeshBasicMaterial({ map: bird, transparent: true }), 0, 3.66, 0.48); b.castShadow = false; b.userData.bob = i * 2; }
    else add(a, rbox(1.3, 0.36, 0.05, 0.03), glow('#ffe39a', 1.1), 0, 3.6, 0.46);
  });
  lamp(g, -4.6, -3); lamp(g, 9, -3);
}

// ---- End of the pier ----
function pierEnd(g, fx) {
  const l = new Group(); l.position.set(5.9, 0, -6.4); l.scale.setScalar(0.8); g.add(l);
  add(l, cyl(2.2, 2.6, 0.8, 30), mat('#6d6f9c'), 0, 0.4, 0);
  for (let i = 0; i < 5; i++) add(l, cyl(1.28 - i * 0.13, 1.41 - i * 0.13, 1.3, 30), mat(i % 2 ? '#e8486c' : '#fff6ea'), 0, 1.45 + i * 1.3, 0);
  add(l, cyl(1.05, 1.05, 0.2, 30), mat('#33406a'), 0, 7.4, 0); add(l, cyl(0.55, 0.55, 1, 24), glow('#ffe39a', 2), 0, 8, 0); add(l, new THREE.ConeGeometry(0.95, 0.8, 28), mat('#e8486c'), 0, 8.9, 0);
  const beam = new Group(); beam.position.set(0, 8, 0); l.add(beam); fx.beam = beam;
  // Added light that fades to nothing along its length
  const cone = new THREE.CylinderGeometry(0.3, 1.9, 15, 24, 1, true), cp = cone.attributes.position, cc = [];
  for (let i = 0; i < cp.count; i++) { const k = cp.getY(i) > 0 ? 0.11 : 0; cc.push(k, k * 0.85, k * 0.6); }
  cone.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const bm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const s of [-1, 1]) { const c = add(beam, cone, bm, s * 7.5, 0, 0, 0, 0, s * Math.PI / 2); c.castShadow = c.receiveShadow = false; }
  add(g, rbox(0.9, 1.1, 0.7, 0.2), mat('#e8486c'), 2.1, 1.5, -1.7); add(g, rbox(0.55, 0.08, 0.05, 0.02), mat('#2b1020'), 2.1, 1.72, -1.33); add(g, cyl(0.09, 0.11, 1), mat('#33406a'), 2.1, 0.5, -1.7);
  add(g, rbox(0.62, 0.42, 0.05, 0.02), mat('#fffdf5'), 2.1, 1.98, -1.32, -0.25, 0, 0.12);
  lamp(g, -3.4, -3);
}

export function createWorld(scene, { mobile }) {
  const loader = new THREE.TextureLoader();
  const fx = { blink: [], flow: [] };
  const stations = STOPS.map((x, i) => {
    const g = new Group();
    g.position.x = x;
    if (i < 10) builders[i](g, fx);
    else if (i < 17) booth(g, booths[i - 10], fx, loader);
    else if (i === 17) arcade(g, loader);
    else pierEnd(g, fx);
    scene.add(g);
    return g;
  });

  // Ground and path carry each chapter's colours in their vertices, so they blend as you walk.
  const L = {};
  const strip = (from, to, z0, z1, y, key, seg = 1.5) => {
    const n = Math.ceil((to - from) / seg), geo = new THREE.PlaneGeometry(to - from, z1 - z0, n, 1);
    geo.rotateX(-Math.PI / 2); geo.translate((from + to) / 2, y, (z0 + z1) / 2);
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = lookAt(p.getX(i), L)[key]; c.set([k.r, k.g, k.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    m.receiveShadow = true;
    scene.add(m);
  };
  strip(-70, SEA_FROM, -90, 14, 0, 'ground');
  strip(SEA_FROM, END + 70, -4.4, 14, 0, 'ground');
  strip(-70, END + 70, -1.5, 1.5, 0.012, 'path');
  const quay = add(scene, new THREE.BoxGeometry(END + 70 - SEA_FROM, 0.34, 0.5), mat('#8f86a6'), (END + 70 + SEA_FROM) / 2, 0, -4.4);
  quay.castShadow = false;
  for (let x = 224; x < END + 60; x += 1.1) if (!mobile || x % 2.2 < 1.1) { const p = add(scene, new THREE.BoxGeometry(0.05, 0.012, 3), mat('#6d6894'), x, 0.022, 0); p.castShadow = false; }

  const sea = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, deep: { value: new Color() }, sky: { value: new Color() }, sun: { value: new Color() }, sx: { value: 0 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform float t, sx; uniform vec3 deep, sky, sun;
      void main(){ float d = clamp((-w.z-4.)/85.,0.,1.);
        float r = sin(w.x*1.1+sin(w.z*.7+t*.8)*1.6+t*.5)*sin(w.z*(2.6-d*1.9)+t*.9);
        vec3 c = mix(deep, sky, pow(d,.55)*.85);
        c = mix(c, sky, smoothstep(.72,.98,r)*.35*(1.-d));
        float glint = exp(-pow((w.x-sx)/(2.5+d*7.),2.))*smoothstep(.1,.9,r)*(.25+d*.75);
        c = mix(c, sun, glint*.8);
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(END + 140 - SEA_FROM, 86), sea);
  water.rotation.x = -Math.PI / 2; water.position.set((END + 140 + SEA_FROM) / 2, -0.1, -47.4);
  scene.add(water);
  add(scene, new THREE.BoxGeometry(0.6, 0.3, 86), mat('#a08c96'), SEA_FROM, 0, -47.4);

  // Far layers: mountains around Bandung, then the city, then open sea. Distance gives the parallax.
  const layers = [
    { z: -78, amp: 1.5, seed: 1.7, mix: 0.45, base: 6 }, { z: -58, amp: 1, seed: 5.1, mix: 0.18, base: 2.2 },
  ].map(({ z, amp, seed, mix, base }) => {
    const s = new THREE.Shape(); s.moveTo(-120, -2);
    for (let x = -120; x <= SEA_FROM + 6; x += 2) {
      const mountain = Math.max(0, 1 - Math.max(0, x - 30) / 50), fade = Math.min(1, Math.max(0, (SEA_FROM + 4 - x) / 24));
      const ridge = base + amp * (4 + 4.5 * Math.abs(Math.sin(x * 0.045 + seed)) + 1.6 * Math.sin(x * 0.13 + seed * 2));
      const hills = 2 + amp * 1.5 * Math.sin(x * 0.07 + seed);
      s.lineTo(x, (hills + (ridge - hills) * mountain) * fade - (1 - fade) * 2);
    }
    s.lineTo(SEA_FROM + 6, -2);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ fog: false }));
    m.position.z = z; m.userData.mix = mix; scene.add(m);
    return m;
  });
  const cityMat = new THREE.MeshBasicMaterial({ fog: false }), cityN = 70;
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, cityN), M = new THREE.Matrix4();
  for (let i = 0; i < cityN; i++) { const x = 52 + i * 1.95, h = 5 + 7 * Math.abs(Math.sin(i * 1.7)) + 5 * Math.abs(Math.sin(i * 0.53)); city.setMatrixAt(i, M.makeScale(2 + (i % 3) * 0.7, h, 2).setPosition(x, h / 2, -44 - (i % 4) * 3)); }
  city.frustumCulled = false;
  scene.add(city);

  // Clouds
  const clouds = new Group(); scene.add(clouds);
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, fog: false });
  for (let i = 0; i < 26; i++) {
    const c = new Group(); c.position.set(-30 + i * 16 + (i % 3) * 5, 10.5 + ((i * 7) % 5) * 1.5, -30 - ((i * 5) % 4) * 6); clouds.add(c);
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(ball(1.1 + ((i + k) % 3) * 0.4, 14), cloudMat); b.position.set(k * 1.4 - 2, (k % 2) * 0.55, 0); b.scale.y = 0.72; c.add(b); }
  }

  const tmp = new Color();
  return {
    stations, fx,
    update(t, camX, look, still) {
      stations.forEach((s, i) => {
        s.visible = Math.abs(s.position.x - camX) < (i === 8 || i === 9 ? 44 : 34);
        if (s.userData.load && Math.abs(s.position.x - camX) < 50) { s.userData.load(); s.userData.load = null; }
      });
      for (const l of layers) l.material.color.copy(look.far).lerp(look.hor, l.userData.mix);
      cityMat.color.copy(look.far).lerp(look.hor, 0.3);
      cloudMat.opacity = 0.95 - look.night * 0.75;
      cloudMat.emissive.copy(look.hor); cloudMat.emissiveIntensity = 0.35;
      sea.uniforms.deep.value.copy(look.top).lerp(tmp.set('#1c6f8c'), 0.3); sea.uniforms.sky.value.copy(look.hor); sea.uniforms.sun.value.copy(look.sun);
      sea.uniforms.sx.value = camX + 12;
      if (still) return;
      sea.uniforms.t.value = t;
      clouds.position.x = Math.sin(t * 0.02) * 6;
      for (const s of stations) if (s.visible) for (const c of s.children) {
        if (c.userData.bob !== undefined) c.position.y += Math.sin(t * 1.5 + c.userData.bob) * 0.0022;
        if (c.userData.sway !== undefined) c.rotation.z = Math.sin(t * 0.9 + c.userData.sway) * 0.018;
        if (c.userData.wheel) c.rotation.z = t * 0.08;
        if (c.userData.truck) c.position.y = Math.abs(Math.sin(t * 9)) * 0.012;
        if (c.userData.fire) c.scale.set(1, 1 + Math.sin(t * 13) * 0.12, 1);
      }
      for (const [m, k] of fx.blink) m.visible = Math.sin(t * 2.4 + k * 1.9) > -0.72;
      for (const [m, c, o] of fx.flow) c.getPoint((t * 0.16 + o) % 1, m.position);
      if (fx.ship) { fx.ship.position.y = 0.1 + Math.sin(t * 0.6) * 0.09; fx.ship.rotation.z = Math.sin(t * 0.45) * 0.006; }
      if (fx.hook) fx.hook.position.x = -5.6 + Math.sin(t * 0.25) * 2.2;
      if (fx.beam) fx.beam.rotation.y = t * 0.35;
    },
  };
}

export function createSky(scene) {
  const u = { top: { value: new Color() }, hor: { value: new Color() }, sun: { value: new Color() }, pos: { value: new THREE.Vector2() }, night: { value: 0 }, aspect: { value: 1 }, line: { value: 0.4 }, drift: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 top, hor, sun; uniform vec2 pos; uniform float night, aspect, line, drift;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ float y = clamp((v.y-line)/(1.-line),0.,1.);
        vec3 c = mix(hor, top, pow(y,.72));
        vec2 d = (v-pos)*vec2(aspect,1.); float r = length(d);
        c = mix(c, sun, exp(-r*r*9.)*.5*(1.-night*.6));
        float disc = smoothstep(.062,.058,r);
        float bite = night*smoothstep(.05,.056,length(d-vec2(.026,.012)));
        c = mix(c, mix(vec3(1.,.97,.86), vec3(.93,.94,1.), night), disc*mix(1.,bite,step(.5,night)));
        vec2 g = (v+vec2(drift,0.))*vec2(aspect,1.)*46.; vec2 id = floor(g); float s = h(id);
        float st = step(.93,s)*smoothstep(.09+.09*h(id+3.),.0,length(fract(g)-.5-(vec2(h(id+1.),h(id+2.))-.5)*.6));
        c += st*night*y*.9;
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  scene.add(m);
  return u;
}
