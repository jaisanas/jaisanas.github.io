import { createCharacter } from './character.js';
import { createWorld, createSky, lookAt, STOPS } from './world.js';
import { games } from './games.js';

const THREE = globalThis.THREE;
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const sections = $$('[data-stop]');
const root = document.documentElement;

// ---- Rail: one dot per section ----
const rail = $('#rail');
const dots = sections.map((s) => {
  const a = document.createElement('a');
  a.href = '#' + s.id;
  a.innerHTML = '<i></i><span></span>';
  a.setAttribute('aria-label', s.dataset.rail);
  a.title = s.dataset.rail;
  $('span', a).textContent = s.dataset.rail;
  rail.append(a);
  return a;
});

// ---- Scroll position to a place in the story ----
let marks = [];
function measure() {
  marks = sections.map((s) => { const r = s.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; });
  // Cards stick centred; a card taller than the window sticks once its end is in view.
  for (const c of $$('.card')) c.style.setProperty('--stick', Math.min((innerHeight - c.offsetHeight) / 2, innerHeight - c.offsetHeight - 84) + 'px');
}
// Returns a float: 2.0 means standing at section 2, 2.5 is halfway to section 3.
function storyAt(y) {
  const mid = y + innerHeight * 0.5;
  let i = marks.findIndex((m) => mid < m.top + m.h);
  if (i < 0) i = marks.length - 1;
  const p = Math.min(1, Math.max(0, (mid - marks[i].top) / marks[i].h));
  const rest = 0.24, ease = (t) => t * t * (3 - 2 * t);
  let v = i;
  if (p < 0.5 - rest) v = i - 0.5 + ease(p / (0.5 - rest) / 2 + 0.5) - 0.5 + 0;
  else if (p > 0.5 + rest) v = i + ease((p - 0.5 - rest) / (0.5 - rest) / 2);
  return Math.min(marks.length - 1, Math.max(0, v));
}
const xAt = (v) => { const i = Math.min(STOPS.length - 2, Math.floor(v)); return STOPS[i] + (STOPS[i + 1] - STOPS[i]) * (v - i); };

let active = -1;
function setActive(i) {
  if (i === active) return;
  active = i;
  root.classList.toggle('at-start', i === 0);
  dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
  const r = dots[i];
  rail.scrollTo({ left: r.offsetLeft - rail.clientWidth / 2 + r.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' });
}

// ---- Game window ----
const dlg = $('#game');
let shots = [], shot = 0;
function showShot(i) {
  shot = (i + shots.length) % shots.length;
  $('#gameImg').src = shots[shot].src;
  $('#gameImg').alt = shots[shot].alt;
  $$('#gameThumbs button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === shot)));
}
function openGame(name, play) {
  const g = games[name];
  if (!g) return;
  dlg.classList.toggle('playing', !!play);
  $('#gameName').textContent = name;
  $('#gameMade').textContent = g.made;
  $('#gameBody').replaceChildren(...g.body.map((t) => Object.assign(document.createElement('p'), { textContent: t })));
  shots = g.shots;
  $('#gameThumbs').replaceChildren(...shots.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Picture ${i + 1}: ${s.alt}`);
    const im = Object.assign(new Image(), { src: s.src, alt: '' });
    b.append(im);
    b.onclick = () => showShot(i);
    return b;
  }));
  $('#gameThumbs').hidden = shots.length < 2;
  showShot(0);
  $('#gamePlay').hidden = !g.play;
  $('#gamePlay').onclick = () => openGame(name, true);
  $('#gameFrame').replaceChildren();
  if (play && g.play) {
    const f = document.createElement('iframe');
    f.src = g.play; f.title = name; f.allow = 'fullscreen; gamepad; autoplay';
    f.onload = () => f.focus();
    $('#gameFrame').append(f);
  }
  if (!dlg.open) dlg.showModal();
}
$('#gameClose').onclick = () => dlg.close();
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => $('#gameFrame').replaceChildren());
dlg.addEventListener('keydown', (e) => {
  if (dlg.classList.contains('playing')) return;
  if (e.key === 'ArrowRight') showShot(shot + 1);
  if (e.key === 'ArrowLeft') showShot(shot - 1);
});
$$('[data-game]').forEach((b) => b.addEventListener('click', () => openGame(b.dataset.game, b.hasAttribute('data-play'))));

// ---- The 3D story ----
function start3D() {
  const canvas = $('#scene');
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffffff', 26, 110);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 200);
  const sky = createSky(scene);
  const world = createWorld(scene, { mobile });
  const hero = createCharacter();
  scene.add(hero.root);

  const sun = new THREE.DirectionalLight('#ffffff', 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -8, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  const hemi = new THREE.HemisphereLight('#ffffff', '#8a7a70', 1.4);
  const lantern = new THREE.PointLight('#ffd9a0', 0, 13, 1.4);
  const fill = new THREE.DirectionalLight('#ffffff', 0.7);
  scene.add(sun, sun.target, hemi, lantern, fill, fill.target);

  // Confetti for each change of outfit
  const N = 70, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
  const bit = Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: Math.random() * 6 }));
  const hues = ['#ff5d73', '#ffd166', '#49d0c4', '#5b8def', '#ffffff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) bits.setColorAt(i, hues[i % hues.length]);
  bits.frustumCulled = false;
  scene.add(bits);
  let party = 0;
  const burst = (x) => {
    party = 2.4;
    for (const b of bit) {
      const a = Math.random() * Math.PI * 2, s = 1.4 + Math.random() * 2.6;
      b.p.set(x, 1.7, 0); b.v.set(Math.cos(a) * s, 2.6 + Math.random() * 3.6, Math.sin(a) * s * 0.7);
    }
  };
  const dummy = new THREE.Object3D();

  let W = 0, H = 0, tall = false, dist = 17, sharp = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2);
  function resize() {
    W = innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(sharp);
    renderer.setSize(W, H, false);
    const aspect = W / H;
    tall = aspect < 1.05;
    dist = tall ? 18 : aspect < 1.5 ? 17.5 : 15.8;
    camera.aspect = aspect;
    // Slide the picture so the character stands beside the card (wide) or above it (tall).
    if (tall) camera.setViewOffset(W, H, 0, H * 0.2, W, H);
    else camera.setViewOffset(W, H, -W * 0.09, 0, W, H);
    camera.updateProjectionMatrix();
    sky.aspect.value = aspect;
    measure();
  }

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const hit = (e) => {
    v2.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    ray.setFromCamera(v2, camera);
    if (ray.intersectObject(hero.root, true).some((h) => h.object.visible)) return 'hero';
    const st = world.stations.filter((s) => s.visible);
    const g = ray.intersectObjects(st, true).find((h) => h.object.userData.game);
    return g ? g.object.userData.game : null;
  };
  const isPage = (t) => t.closest?.('.card, header, #rail, dialog, a, button');
  addEventListener('click', (e) => {
    if (dlg.open || isPage(e.target)) return;
    const h = hit(e);
    if (h === 'hero') { hero.hop(); } else if (h) openGame(h);
  });
  let hoverAt = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || performance.now() - hoverAt < 90) return;
    hoverAt = performance.now();
    document.body.style.cursor = !dlg.open && !isPage(e.target) && hit(e) ? 'pointer' : '';
  }, { passive: true });

  const L = {};
  let x = 0, camX = 0, last = 0, first = true, frames = 0, slow = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (document.hidden || dlg.open) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000, still = calm.matches;
    // Slow graphics chip: draw fewer pixels rather than fewer frames.
    slow = now - last > 36 && now - last < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && sharp > 1) { sharp = Math.max(1, sharp - 0.4); slow = 0; resize(); }
    last = now;
    const v = storyAt(scrollY), goal = xAt(v);
    const before = x;
    x = first || still ? goal : x + (goal - x) * (1 - Math.exp(-5.5 * dt));
    if (Math.abs(goal - x) < 0.004) x = goal;
    const dx = first || still ? 0 : x - before;
    camX = first || still ? x : camX + (x - camX) * (1 - Math.exp(-9 * dt));

    const near = STOPS.reduce((b, s, i) => (Math.abs(s - x) < Math.abs(STOPS[b] - x) ? i : b), 0);
    setActive(Math.round(v));
    const wear = near === 18 ? 8 : Math.min(near, 9);
    if (hero.setOutfit(wear, !first && !still)) burst(x);

    if (!still) { ptr.sx += (ptr.x - ptr.sx) * 0.06; ptr.sy += (ptr.y - ptr.sy) * 0.06; }
    hero.look(ptr.sx - (tall ? 0 : 0.25), ptr.sy);
    hero.update(dt, t, dx, { still, greetLoop: near === 18 && Math.abs(dx) < 0.01 });
    hero.root.position.x = x;

    lookAt(x, L);
    scene.fog.color.copy(L.hor);
    sky.top.value.copy(L.top); sky.hor.value.copy(L.hor); sky.sun.value.copy(L.sun); sky.night.value = L.night;
    sky.drift.value = camX * 0.0016;
    sky.line.value = tall ? 0.6 : 0.41;
    sky.pos.value.set(tall ? 0.8 : 0.9 - (camX % 60) * 0.0004, sky.line.value + L.sunY * (0.93 - sky.line.value));
    sun.color.copy(L.sun); sun.intensity = L.power;
    hemi.intensity = L.hemi; hemi.color.copy(L.hor).lerp(L.top, 0.25); hemi.groundColor.copy(L.ground).lerp(L.hor, 0.6);
    sun.position.set(x + 7, 7 + L.sunY * 9, 10); sun.target.position.set(x + 1, 0, -1);
    fill.color.copy(L.hor); fill.intensity = 0.75 - L.night * 0.3; fill.position.set(x - 8, 5, 14); fill.target.position.set(x, 1, 0);
    lantern.intensity = L.night * 26; lantern.position.set(x + 1.2, 4.4, 3.4);
    world.update(t, camX, L, still && !first);

    camera.position.set(camX + (tall ? 0.6 : 0.4) + ptr.sx * 0.5, 3.5 + ptr.sy * 0.25, dist);
    camera.lookAt(camX + (tall ? 0.6 : 0.4), tall ? 2.5 : 2.75, 0);

    if (party > 0) {
      party -= dt;
      bit.forEach((b, i) => {
        b.v.y -= 6.2 * dt; b.v.multiplyScalar(1 - 1.1 * dt); b.p.addScaledVector(b.v, dt);
        if (b.p.y < 0.03) { b.p.y = 0.03; b.v.set(0, 0, 0); }
        dummy.position.copy(b.p); dummy.rotation.set(b.r + t * 5 * (b.p.y > 0.04), b.r, b.p.y > 0.04 ? t * 4 : 0); if (b.p.y <= 0.04) dummy.rotation.x = Math.PI / 2;
        dummy.scale.setScalar(Math.min(1, Math.max(0, party * 1.6))); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    }
    bits.visible = party > 0;
    renderer.render(scene, camera);
    if (++frames === 2) root.classList.add('ready');
    first = false;
  };
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(tick);
}

measure();
addEventListener('load', measure);
new ResizeObserver(measure).observe($('main'));
$$('details').forEach((d) => d.addEventListener('toggle', measure));

const fonts = document.fonts?.load ? Promise.race([document.fonts.load('700 40px Gabarito'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fonts.catch(() => {}).then(() => {
  try {
    if (!THREE) throw new Error('three.js did not load');
    start3D();
    root.classList.add('three');
  } catch (err) {
    // No WebGL: the page still reads as a normal page.
    console.warn('3D story unavailable:', err);
    root.classList.add('flat');
    addEventListener('scroll', () => setActive(Math.round(storyAt(scrollY))), { passive: true });
    setActive(0);
  }
});
