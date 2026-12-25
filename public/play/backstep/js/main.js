/* Game loop, input, camera, interface. Rules live in sim.js; this file only feeds it input
 * and draws what it says. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), T3 = THREE, DT = Sim.C.DT, L = LEVELS, lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---------- save ----------
  const KEY = 'backstep.v1'; let save = { max: 0, last: 0, music: .7, sfx: .8, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  // saves made when there were eight levels: point them at the same levels in the longer list
  if (!save.n) { const old = ['quay', 'crane', 'cart', 'hood', 'steps', 'held', 'errand', 'tower'], to = i => Math.max(0, L.findIndex(l => l.id === old[i])); if (save.max) { save.max = to(save.max); save.last = to(save.last); } save.n = L.length; }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  Snd.vol.music = save.music; Snd.vol.sfx = save.sfx;

  // ---------- renderer ----------
  const renderer = new T3.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFShadowMap; renderer.autoClear = false; renderer.outputColorSpace = T3.LinearSRGBColorSpace;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(32, 1.7, .5, 420), post = R.makePost(renderer);
  let dpr = Math.min(devicePixelRatio || 1, 1.75), dist = 17.5;
  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false); post.size(w, h, dpr); cam.aspect = w / h; dist = clamp(17.5 * Math.max(1, 1.45 / cam.aspect), 17.5, 27); cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------- state ----------
  let mode = 'title', idx = 0, S, W, hero, px = 0, py = 0, acc = 0, time = 0, hist = [], hi = 0, rewT = 0, target = 0, from = 0, lit = 0, doneT = 0, fade = 1, fadeTo = 0, after = null, shake = 0, walked = 0, stepAcc = 0, land = 0, hop = 0, hoodV = 0, rewV = 0, flowV = 0, levelT = 0, free = 0, replay = null, camX = 0, camY = 3, demoT = 0, lastX = 0, lead = 0, stuck = Stuck.create(), help = false, helpAt = 0, moreH = null;
  const v3 = new T3.Vector3();
  function load(i, keepFade) {
    idx = i; if (W) { W.dispose(); scene.remove(hero.root); hero.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
    S = Sim.create(L[i]); W = R.buildWorld(L[i], scene); hero = R.person('wick'); scene.add(hero.root); post.u.uInk.value.set(W.th.ink);
    reset(); if (!keepFade) { fade = 1; fadeTo = 0; } Snd.theme(L[i].theme);
  }
  function reset() { S = Sim.create(L[idx]); hist = []; px = S.x; py = S.y; lit = 0; doneT = 0; acc = 0; free = 0; levelT = 0; replay = null; camX = S.x + 1.5; camY = S.y + 2.6; lastX = S.x; lead = 1; stuck = Stuck.create(); help = false; moreH = null; W.m.forEach(g => g.userData.init = 0); }

  // ---------- input ----------
  const key = { l: 0, r: 0, jump: 0, hood: 0 }, press = { jump: 0, act: 0 }; let device = 'key', hintKey = null;
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', ShiftLeft: 'hood', ShiftRight: 'hood', ArrowDown: 'hood', KeyS: 'hood', KeyE: 'act', Enter: 'act', KeyX: 'act' };
  const NAMES = { key: { left: '←', right: '→', jump: 'Space', act: 'E', hood: 'Shift', hint: 'H' }, pad: { left: '◀', right: '▶', jump: 'A', act: 'X', hood: 'RB', hint: 'B' }, touch: { left: '◀', right: '▶', jump: 'Jump', act: 'Use', hood: 'Hood', hint: 'Tap here' } };
  const cap = k => `<kbd>${NAMES[device][k]}</kbd>`;
  function setDevice(d) { if (d === device) return; device = d; document.body.classList.toggle('touch', d === 'touch'); $('touch').hidden = d !== 'touch' || mode !== 'play'; hintKey = null; keysLine(); }
  function keysLine() { $('keysLine').innerHTML = `${cap('left')}${cap('right')} walk &nbsp; ${cap('jump')} jump &nbsp; ${cap('act')} use`; $('keyList').innerHTML = [['left', 'right', 'Walk, and move time'], ['jump', 0, 'Jump'], ['act', 0, 'Pull levers, lend or recall the flame'], ['hood', 0, device === 'touch' ? 'Hold to hood the lantern, or tap to keep it hooded' : 'Hold to hood the lantern']].map(r => `<dt>${cap(r[0])}${r[1] ? cap(r[1]) : ''}</dt><dd>${r[2]}</dd>`).join('') + (device === 'key' ? '<dt><kbd>R</kbd></dt><dd>Restart level</dd><dt><kbd>H</kbd></dt><dd>Hint</dd><dt><kbd>Esc</kbd></dt><dd>Pause</dd>' : ''); }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = MAP[e.code]; setDevice('key');
    if (mode === 'play' || mode === 'rewind' || mode === 'done') { if (k) { e.preventDefault(); if (!e.repeat) { if (k === 'act') press.act = 1; else { key[k] = 1; if (k === 'jump') press.jump = 1; } } } if (e.repeat) return; if (e.code === 'KeyR' && mode === 'play') restart(); if (e.code === 'KeyH' && mode === 'play') askHelp(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); return; }
    if (k && k !== 'act') key[k] = 1;
    if (mode === 'story' && !e.repeat && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'ArrowRight' || e.code === 'KeyD')) { e.preventDefault(); goOn(); }
    else if (e.code === 'Escape' && !e.repeat) { if (mode === 'pause' && $('opts').hidden && $('levels').hidden) resume(); else back(); }
  });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k && k !== 'act') key[k] = 0; });
  addEventListener('blur', () => { letGo(); if (mode === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); pause(); } Snd.sleep(document.hidden); }); // a call or the home button: stop the evening and the sound
  // touch: a thumb can slide between the two walk buttons, and a quick tap on Hood keeps it hooded so the same thumb can jump
  const tb = k => document.querySelector(`#touch [data-k=${k}]`); let hoodAt = 0, latched = false;
  const paint = () => ['l', 'r', 'hood'].forEach(k => tb(k).classList.toggle('on', !!key[k])), letGo = () => { key.l = key.r = key.jump = key.hood = 0; latched = false; paint(); };
  const steer = e => { const a = tb('l').getBoundingClientRect(), b = tb('r').getBoundingClientRect(), left = e.clientX < (a.right + b.left) / 2; key.l = left ? 1 : 0; key.r = left ? 0 : 1; };
  document.querySelectorAll('#touch button').forEach(b => {
    const k = b.dataset.k, walk = k === 'l' || k === 'r'; let id = null;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; setDevice('touch'); try { b.setPointerCapture(id); } catch (_) { } if (k === 'act') press.act = 1; else if (walk) steer(e); else if (k === 'hood') { if (latched) { latched = false; key.hood = 0; hoodAt = -1; } else { key.hood = 1; hoodAt = e.timeStamp; } } else { key.jump = 1; press.jump = 1; } paint(); });
    if (walk) b.addEventListener('pointermove', e => { if (e.pointerId === id && mode === 'play') { steer(e); paint(); } });
    const up = e => { if (e.pointerId !== id) return; id = null; if (walk) key.l = key.r = 0; else if (k === 'jump') key.jump = 0; else if (k === 'hood' && hoodAt >= 0) { if (e.type === 'pointerup' && e.timeStamp - hoodAt < 260 && mode === 'play') latched = true; else key.hood = 0; } paint(); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  addEventListener('pointerdown', e => { Snd.init(); if (S) Snd.theme(L[idx].theme); if (e.pointerType === 'touch') setDevice('touch'); }, true); addEventListener('keydown', () => { Snd.init(); if (S) Snd.theme(L[idx].theme); }, { once: true });
  let padPrev = {}; const padI = { l: 0, r: 0, hood: 0, jump: 0 };
  function pad() { padI.l = padI.r = padI.hood = padI.jump = 0; const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!p) return; const b = i => p.buttons[i] && p.buttons[i].pressed, ax = p.axes[0] || 0, now = { a: b(0), b: b(1), x: b(2), st: b(9), y: b(3) }; padI.l = ax < -.35 || b(14); padI.r = ax > .35 || b(15); padI.hood = b(5) || b(7) || b(4); padI.jump = now.a; if (padI.l || padI.r || now.a || now.x) setDevice('pad'); if (now.a && !padPrev.a) { if (mode === 'story') goOn(); else if (mode === 'title') $('bPlay').click(); else press.jump = 1; } if (now.x && !padPrev.x) press.act = 1; if (now.b && !padPrev.b && mode === 'play') askHelp(); if (now.y && !padPrev.y && mode === 'play') restart(); if (now.st && !padPrev.st) { if (mode === 'play') pause(); else if (mode === 'pause') resume(); } padPrev = now; }

  // ---------- screens ----------
  const SCR = ['title', 'story', 'levels', 'opts', 'pause', 'end'];
  const show = (...a) => { SCR.forEach(s => $(s).hidden = !a.includes(s)); $('hud').hidden = !['play', 'rewind', 'done'].includes(mode); $('touch').hidden = device !== 'touch' || mode !== 'play'; if (mode !== 'play') { $('hint').classList.remove('on'); $('prompt').classList.remove('on'); hintKey = null; } };
  function wipe(f) { if (after) return; fadeTo = 1; after = f; }
  function story(i) { wipe(() => { load(i, 1); mode = 'story'; const l = L[i]; $('stChap').textContent = l.chapter; $('stName').textContent = l.name; $('st0').innerHTML = l.story[0]; $('st1').innerHTML = l.story[1]; show('story'); for (const p of [$('st0'), $('st1')]) { p.style.animation = 'none'; p.offsetWidth; p.style.animation = ''; } save.last = i; save.max = Math.max(save.max, i); store(); fade = 1; fadeTo = 1; }); }
  function goOn() { if (mode !== 'story') return; Snd.ui(); mode = 'play'; const l = L[idx]; $('lvName').textContent = l.name; $('lvChap').textContent = l.chapter; $('oil').hidden = !l.hood; show(); fade = 1; fadeTo = 0; press.jump = press.act = 0; letGo(); reset(); }
  function restart() { letGo(); Snd.whir(); fade = .8; fadeTo = 0; reset(); mode = 'play'; show(); }
  function pause() { if (!['play', 'rewind', 'done'].includes(mode)) return; letGo(); pause.was = mode; mode = 'pause'; show('pause'); $('bResume').focus({ preventScroll: true }); Snd.hush(); }
  function resume() { mode = pause.was || 'play'; show(); press.jump = press.act = 0; }
  function askHelp() { help = !help; helpAt = levelT; Snd.ui(); }
  $('hint').onclick = () => { if (mode === 'play' && $('hint').classList.contains('ask')) askHelp(); }; $('bHint').onclick = () => { resume(); if (mode === 'play') { help = true; helpAt = levelT; } };
  function title() { wipe(() => { load(0, 1); S.x = px = 1; S.T = 1; camX = 2; mode = 'title'; demoT = 0; $('bPlay').textContent = save.max > 0 ? 'Keep walking' : 'Start walking'; show('title'); fadeTo = 0; }); }
  let ret = 'title'; const sub = s => { ret = mode === 'pause' ? 'pause' : 'title'; if (s === 'levels') drawLevels(); show(s); }, back = () => { if (mode === 'pause' || mode === 'title') show(ret); };
  // the phone's back button: one step out of wherever you are; false means "nothing left to close"
  function backOut() { if (after) return true; if (['play', 'rewind', 'done'].includes(mode)) pause(); else if (mode === 'pause') { if ($('pause').hidden) back(); else resume(); } else if (mode === 'title') { if (!$('title').hidden) return false; back(); } else title(); return true; }
  function drawLevels() { $('lvList').innerHTML = L.map((l, i) => `<li><button data-i="${i}" ${i > save.max ? 'disabled' : ''}>${l.name}<small>${l.chapter}</small></button></li>`).join(''); }
  $('lvList').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { Snd.ui(); story(+b.dataset.i); } };
  $('bPlay').onclick = () => { Snd.ui(); story(save.max > 0 ? save.last : 0); }; $('bLevels').onclick = $('bPLevels').onclick = () => sub('levels'); $('bOpts').onclick = $('bPOpts').onclick = () => sub('opts');
  $('bGo').onclick = goOn; $('bPause').onclick = pause; $('bResume').onclick = resume; $('bRetry').onclick = restart; $('bQuit').onclick = $('bEnd').onclick = title; document.querySelectorAll('[data-back]').forEach(b => b.onclick = back);
  $('vMus').value = save.music; $('vSfx').value = save.sfx; $('oCalm').checked = save.calm; $('vMus').oninput = e => { save.music = Snd.vol.music = +e.target.value; Snd.setVol(); store(); }; $('vSfx').oninput = e => { save.sfx = Snd.vol.sfx = +e.target.value; Snd.setVol(); store(); }; $('oCalm').onchange = e => { save.calm = e.target.checked; store(); };
  $('ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="M0-41V${i % 3 ? -36 : -32}" stroke="#140d20" stroke-width="${i % 3 ? 3 : 5}" transform="rotate(${i * 30})"/>`).join('');

  // a respawn spot must be solid ground with room on both sides, so a held key does not walk you straight off again
  const firm = h => h.on === -1 && L[idx].solids.some(s => Math.abs(s[3] - h.y) < .02 && h.x > s[0] + .8 && h.x < s[1] - .8);
  // ---------- one fixed step ----------
  const I = { l: 0, r: 0, jump: 0, jumpHeld: 0, hood: 0, act: 0 }, preLt = [];
  function tick() {
    px = S.x; py = S.y; const T0 = S.T;
    if (replay) { const c = replay.next(); if (c === -1) { S.vx = 0; return; } if (c === null) { replay = null; Object.assign(I, { l: 0, r: 0, jump: 0, jumpHeld: 0, hood: 0, act: 0 }); } else { I.l = c & 1; I.r = c & 2; I.jump = c & 4; I.jumpHeld = c & 8; I.hood = c & 16; I.act = c & 32; } }
    else if (mode === 'title') { const u = demoT % 9; I.r = u > .8 && u < 3.6; I.l = u > 5 && u < 7.8; I.jump = I.jumpHeld = I.hood = I.act = 0; demoT += DT; }
    else { I.l = key.l || padI.l; I.r = key.r || padI.r; I.jumpHeld = key.jump || padI.jump; I.hood = key.hood || padI.hood; I.jump = press.jump; I.act = press.act; press.jump = press.act = 0; }
    for (let i = 0; i < S.m.length; i++) preLt[i] = S.m[i].lt;
    Sim.step(S, I);
    const wx = Math.abs(S.dT) + (S.hood ? Math.abs(S.x - px) : 0); if (S.on !== -2) { walked += S.hood ? S.x - px : S.dT; stepAcc += wx; if (stepAcc > 1.03) { stepAcc = 0; Snd.step(S.hood); } } else walked += S.dT * .3;
    for (const e of S.ev) { if (e === 'jump') { Snd.jump(); hop = 1; } else if (e === 'land') { Snd.land(); land = 1; } else if (e === 'dead') { Snd.dead(); shake = .5; } else if (e === 'done') { Snd.light(); if (idx === L.length - 1) Snd.bell(); } else if (Snd[e] && mode !== 'title') Snd[e](); }
    // things arriving at the end of their fall
    S.m.forEach((m, i) => { const ks = Sim.keysOf(L[idx].movers[i], S.flags), k = ks[ks.length - 1]; if (ks.length < 2 || k[3] !== 'fall' && !L[idx].movers[i].rope) return; const te = k[3] === 'fall' ? ks[ks.length - 2][0] + (k[0] - ks[ks.length - 2][0]) * .75 : k[0], a = preLt[i], g = clamp(1.1 - Math.abs(m.x - S.x) / 22, 0, 1); if (a < te && m.lt >= te) { Snd.thud(g); if (k[3] === 'fall') shake = Math.max(shake, .22 * g); } else if (a >= te && m.lt < te) Snd.unthud(g); });
    if (S.tick % 6 === 0 && !S.dead) { hist.push(Sim.clone(S)); if (hist.length > 4000) hist.shift(); }
    if (mode === 'play' && !S.dead) { const b = stuck.stage; if (Stuck.feed(stuck, S, DT) === 0 && b) help = false; }
    if (S.dead && mode === 'title') { reset(); }
    else if (S.dead) { Stuck.died(stuck); mode = 'rewind'; rewT = -.18; from = hi = hist.length - 1; target = from; while (target > 0 && !(hist[target].tick < S.tick - 66 && firm(hist[target]))) target--; }
    if (S.done && mode === 'play') { mode = 'done'; S.hood = false; S.vx = 0; doneT = 0; if (idx + 1 < L.length) { save.max = Math.max(save.max, idx + 1); save.last = idx + 1; store(); } }
  }

  // ---------- interface over the world ----------
  hintKey = null; const bub = [];
  const project = (x, y, z) => { v3.set(x, y, z || 0).project(cam); return [(v3.x * .5 + .5) * innerWidth, (-v3.y * .5 + .5) * innerHeight]; };
  function ui(x, y) {
    let h = null; if (mode === 'play') for (const q of L[idx].hints || []) if (q.t && x >= q.x[0] && x <= q.x[1] && (!q.y || (y >= q.y[0] && y <= q.y[1])) && Sim.fits(S, q)) h = q;
    let txt = h && h.t || null, ask = false;
    if (mode === 'play') { // explicit help: on request, or when the player has clearly been stuck for a while
      const fits = q => q.more && Sim.fits(S, q);
      for (const q of L[idx].hints || []) if (fits(q) && x >= q.x[0] && x <= q.x[1] && (!q.y || (y >= q.y[0] && y <= q.y[1]))) moreH = q;
      if (moreH && !fits(moreH)) moreH = null; if (help && levelT - helpAt > 25) help = false;
      const dry = L[idx].hood && S.oil <= 0 && L[idx].oil > 0 && !(L[idx].flasks || []).some((_, i) => !S.taken[i] && L[idx].flasks[i][0] < x + 4);
      if (help || stuck.stage === 2) txt = dry ? (device === 'key' ? 'Out of oil? <kbd>R</kbd> starts the level over.' : 'Out of oil? Pause and restart the level.') : moreH ? moreH.more : txt;
      else if (stuck.stage === 1 && moreH) { txt = 'Stuck? [hint] for a hint.'; ask = true; }
    }
    if (txt !== hintKey) { hintKey = txt; $('hint').classList.toggle('on', !!txt); $('hint').classList.toggle('ask', ask); if (txt) $('hint').innerHTML = (device === 'touch' ? txt.replace(/^\[hood\]\s+Hold to/, '[hood] Hold, or tap, to') : txt).replace(/\[(\w+)\]/g, (_, k) => cap(k)); }
    const t = mode === 'play' ? Sim.target(S) : null; W.pinTarget = t && t.k === 'pin' ? t.i : -1; const pr = $('prompt'); pr.classList.toggle('on', !!t);
    if (t) { let p, s; if (t.k === 'lever') { const q = L[idx].levers[t.i]; p = project(q.x, q.y + 1.95); s = S.flags[q.flag] ? 'Undo the lever' : q.label; } else { const d = L[idx].movers[t.i], m = S.m[t.i]; p = t.k === 'pin' ? project(m.x + clamp(S.x - m.x, .3, d.w - .3), m.y + .5) : project(S.x, S.y + 2.3); s = t.k === 'pin' ? 'Lend flame' : 'Call flame back'; } if (pr._s !== s + device) { pr._s = s + device; pr.innerHTML = cap('act') + ' ' + s; } pr.style.transform = `translate(${clamp(p[0], 90, innerWidth - 90)}px,${clamp(p[1], 60, innerHeight - 80)}px) translate(-50%,-100%)`; }
    W.npcs.forEach((q, i) => { let b = bub[i]; if (!b) { b = bub[i] = document.createElement('div'); $('bubbles').append(b); } const s = q.line, vis = s && ['play', 'rewind', 'title', 'done'].includes(mode) && mode !== 'title'; b.hidden = !vis; if (!vis) return; const n = Math.ceil(clamp((S.T - s[0]) / Math.min(1.8, (s[1] - s[0]) * .5), 0, 1) * s[2].length); if (!n) { b.hidden = true; return; } const str = s[2].slice(0, n); if (b._t !== str) { b.textContent = str; b._t = str; } const p = project(q.o.x, q.o.y + (q.n.look === 'girl' ? 1.75 : 2.2), q.n.z); b.hidden = p[0] < -60 || p[0] > innerWidth + 60; b.style.transform = `translate(${clamp(p[0], 130, innerWidth - 130)}px,${p[1]}px) translate(-50%,-100%)`; });
    for (let i = W.npcs.length; i < bub.length; i++) bub[i].hidden = true;
    const a = S.T * 12, fl = flowV > .4 ? '▶' : flowV < -.4 ? '◀ Rewinding' : S.hood ? 'Hooded' : 'Stopped'; $('hand').setAttribute('transform', `rotate(${a})`);
    const r = clamp(S.T - L[idx].start[0], -29.9, 29.9), a0 = (L[idx].start[0]) * 12 * Math.PI / 180, a1 = a0 + r * 12 * Math.PI / 180, P = q => `${(38 * Math.sin(q)).toFixed(1)} ${(-38 * Math.cos(q)).toFixed(1)}`; $('wedge').setAttribute('d', `M0 0L${P(a0)}A38 38 0 ${Math.abs(r) > 15 ? 1 : 0} ${r > 0 ? 1 : 0} ${P(a1)}Z`);
    if ($('flow').textContent !== fl) $('flow').textContent = fl;
    if (L[idx].hood) { const f = S.oil / L[idx].maxOil; $('oilFill').setAttribute('y', 24 + 42 * (1 - f)); $('oilFill').setAttribute('height', 42 * f); const o = S.oil < .05 ? 'No oil' : (n => `${n} step${n === 1 ? '' : 's'} of dark`)(Math.ceil(S.oil)); if ($('oilTxt').textContent !== o) $('oilTxt').textContent = o; }
  }

  // ---------- frame ----------
  let lastT = 0, slow = 0, fast = 0, warm = 0;
  function frame(dt) {
    time += dt; pad(); const active = mode === 'play' || mode === 'title' || mode === 'done'; let a = 1;
    if (mode === 'play' || mode === 'title') { acc += dt; levelT += dt; let n = 0; while (acc >= DT && n++ < 14 && (mode === 'play' || mode === 'title')) { acc -= DT; tick(); } if (n >= 14) acc = 0; a = clamp(acc / DT, 0, 1); }
    let V = S;
    if (mode === 'rewind') { rewT += dt; const D = clamp((from - target) / 60, .4, .9); if (rewT > 0) { if (rewT - dt <= 0) Snd.whir(); const u = clamp(rewT / D, 0, 1), e = u * u * (3 - 2 * u); hi = lerp(from, target, e); V = hist[Math.round(hi)] || S; if (u >= 1) { S = Sim.clone(hist[target] || Sim.create(L[idx])); S.vx = S.vy = 0; hist.length = target + 1; px = S.x; py = S.y; mode = 'play'; acc = 0; press.jump = press.act = 0; V = S; } } px = V.x; py = V.y; }
    if (mode === 'done') { doneT += dt; lit = Math.min(1, doneT / .9); const last = idx === L.length - 1; if (last) free += dt * Math.min(5, doneT * 1.6); if (!last && doneT > 2.1 && !after) story(idx + 1); if (last && doneT > 2.5) { mode = 'end'; const E = L[idx].ending; $('e0').textContent = E[0]; $('e1').textContent = E[1]; show('end'); } }
    if (mode === 'end') { free += dt * 5; lit = 1; }
    const x = lerp(px, V.x, a), y = lerp(py, V.y, a);
    const inst = dt > 0 && active ? clamp((x - lastX) / dt, -40, 40) : 0; lastX = x;
    const tv = mode === 'rewind' && rewT > 0 ? -12 : mode === 'end' || (mode === 'done' && free) ? 5 : (mode === 'play' || mode === 'title') && !S.hood && Math.abs(S.dT) > 1e-5 ? S.dT / DT : 0; flowV += (tv - flowV) * (1 - Math.exp(-14 * dt));
    hoodV += ((V.hood ? 1 : 0) - hoodV) * (1 - Math.exp(-11 * dt)); rewV += ((save.calm ? 0 : clamp(-flowV / 5, 0, mode === 'rewind' ? 2 : 1)) - rewV) * (1 - Math.exp(-9 * dt)); if (dt) Snd.time(mode === 'pause' || mode === 'story' ? 0 : flowV, V.hood, dt);
    hero.pose({ x, y, vx: active ? V.vx : 0, vy: V.on === -2 ? V.vy : 0, ground: V.on !== -2, face: V.face, dist: walked, t: time, hood: V.hood ? 1 : 0, lit: V.pin >= 0 ? .0 : 1, land, hop }, dt); land = hop = 0;
    // camera
    const lv = L[idx], ahead = mode === 'title' ? -4.2 : lv.tall ? -x * .35 : lead + .9, ty = Math.max(y, (lv.killY ?? -2.2) + 1.2) + (mode === 'title' ? 2.9 : 2.5) - (idx === L.length - 1 && (mode === 'done' || mode === 'end') ? 3.4 : 0), kx = 1 - Math.exp(-(mode === 'rewind' ? 9 : 5.5) * dt), ky = 1 - Math.exp(-(V.on === -2 ? 2.2 : 4.5) * dt);
    lead += (clamp(V.vx * .16, -.8, .8) - lead) * (1 - Math.exp(-1.8 * dt)); // lean into travel slowly, so turning back does not swing the view
    camX += (x + ahead - camX) * kx; camY += (ty - camY) * ky; shake *= Math.exp(-7 * dt); const sh = save.calm ? 0 : shake; const end = mode === 'end' || (mode === 'done' && idx === L.length - 1) ? clamp(free / 22, 0, 1) : 0;
    cam.position.set(camX - 1.6 + Math.sin(time * 61) * sh * .3, camY + 1.5 + Math.sin(time * 73) * sh * .3, dist + end * 5 - (mode === 'title' ? 3 : 0)); cam.lookAt(camX + Math.sin(time * 61) * sh * .3, camY - .35, 0); cam.updateMatrixWorld();
    W.update(V, a, dt, time, cam, { T: V.T + free, lit: lit * (1 + end * .9) }); post.u.uTint.value.setRGB(1 + end * .42, 1 + end * .34, 1 + end * .16);
    const u = post.u, L0 = project(x + V.face * .7, y + 1.3); u.uLamp.value.set(L0[0] / innerWidth, 1 - L0[1] / innerHeight); u.uHood.value = hoodV; u.uRew.value = rewV; u.uTime.value = time; u.uBoil.value = Math.floor((V.T + free) * 1.6) * 7.13;
    if (fadeTo > fade) { fade = Math.min(1, fade + dt * 3.2); if (fade >= 1 && after) { const f = after; after = null; f(); } } else if (after && fade >= 1) { const f = after; after = null; f(); } else fade = Math.max(fadeTo, fade - dt * 2); u.uFade.value = fade;
    ui(x, y); if (mode !== 'story' || fade < 1) post.draw(scene, cam);
  }
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; if (api.hold) return; frame(dt);
    // keep it smooth: trade resolution for frame rate, slowly and only when it is really needed
    if (dt > 0 && dt < .1 && (mode === 'play' || mode === 'title') && ++warm > 90) { if (dt > .0225) slow++; else fast++; if (slow + fast >= 90) { if (slow > 55 && dpr > .9) { dpr = Math.max(.9, dpr * .85); resize(); warm = 0; } slow = fast = 0; } }
  }
  // Test hooks: BACKSTEP.at(level, seconds) puts the solver's own solution on screen at that moment.
  const reader = s => { const q = s.split(' ').map(p => p.split(':').map(Number)); let i = 0, n = 0; return { next() { while (i < q.length && n >= q[i][1]) { i++; n = 0; } if (i >= q.length) return null; n++; return q[i][0]; } }; };
  const api = window.BACKSTEP = {
    hold: false, frame, get S() { return S; }, get mode() { return mode; }, get dpr() { return dpr; }, renderer, key, press, back: backOut,
    start(i) { after = null; load(i); mode = 'story'; goOn(); fade = 0; },
    replay(i, s) { api.start(i); replay = reader(s || REPLAYS[L[i].id]); },
    at(i, sec) { api.replay(i); const N = Math.round(sec / DT); for (let n = 0; n < N && mode === 'play'; n++) tick(); fade = fadeTo = 0; const r = replay; replay = { next: () => 0 }; for (let k = 0; k < 40; k++) { const h = acc; acc = 0; const m = mode; frameStill(.05); mode = m; acc = h; } replay = r; frameStill(0); return { x: +S.x.toFixed(2), y: +S.y.toFixed(2), T: +S.T.toFixed(2), mode, oil: S.oil, pin: S.pin }; }
  };
  function frameStill(dt) { const m = mode; if (m === 'play') mode = 'still'; frame(dt); if (mode === 'still') mode = m; }
  if (matchMedia('(hover:none) and (pointer:coarse)').matches) setDevice('touch'); keysLine(); load(0); S.x = px = 1; S.T = 1; camX = 2; if (save.max > 0) $('bPlay').textContent = 'Keep walking'; show('title'); requestAnimationFrame(loop);
})();
