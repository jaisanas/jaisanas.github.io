/* All sound is synthesised. The score is rendered once per theme, forwards and reversed, and
 * played like tape: its speed follows how fast world time is moving, so it slows to a stop
 * with you and runs backwards when you walk back. */
(function () {
  'use strict';
  let ctx, master, mus, sfx, lp, drone, noiseBuf, cur = null, tape = null, rate = 0, wantDir = 1, pos = 0;
  const vol = { music: .7, sfx: .8 }, cache = {};
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const SCORES = {
    quay: { bpm: 96, ch: [[50, 57, 62, 65], [46, 53, 62, 65], [53, 57, 60, 65], [48, 55, 60, 64]], mel: [74, 0, 77, 76, 74, 0, 69, 0, 70, 0, 74, 72, 70, 0, 65, 0, 69, 0, 72, 77, 76, 0, 72, 0, 74, 72, 71, 0, 67, 0, 69, 71] },
    roofs: { bpm: 104, ch: [[52, 59, 64, 67], [48, 55, 64, 67], [45, 52, 60, 64], [47, 54, 59, 63]], mel: [79, 0, 78, 76, 0, 71, 0, 74, 76, 0, 74, 72, 0, 67, 0, 71, 72, 0, 76, 79, 0, 81, 79, 76, 78, 0, 75, 71, 0, 69, 71, 0] },
    tower: { bpm: 84, ch: [[48, 55, 60, 63], [44, 51, 60, 63], [53, 56, 60, 65], [43, 50, 59, 62]], mel: [72, 75, 79, 0, 77, 75, 74, 72, 72, 0, 75, 80, 79, 0, 75, 0, 77, 80, 84, 0, 82, 80, 79, 77, 79, 0, 77, 74, 71, 0, 74, 0] }
  };
  function render(id) {
    if (cache[id]) return cache[id];
    const sc = SCORES[id], b = 60 / sc.bpm, len = b * 16 * 2, sr = 32000, off = new OfflineAudioContext(2, Math.ceil(len * sr), sr);
    const out = off.createGain(); out.gain.value = .8; out.connect(off.destination);
    const dly = off.createDelay(1), fb = off.createGain(), dg = off.createGain(); dly.delayTime.value = b * .75; fb.gain.value = .36; dg.gain.value = .3; dly.connect(fb).connect(dly); dly.connect(dg).connect(out);
    const pluck = (t, n, g, p, br) => { if (t >= len) return; for (const [m, a, d] of [[1, 1, 1], [2.997, .22 * br, .4], [5.02, .1 * br, .2]]) { const o = off.createOscillator(), e = off.createGain(), pn = off.createStereoPanner(); o.frequency.value = hz(n) * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * a, t + .004); e.gain.exponentialRampToValueAtTime(.0004, t + 1.3 * d); pn.pan.value = p; o.connect(e).connect(pn); pn.connect(out); pn.connect(dly); o.start(t); o.stop(t + 1.4 * d); } };
    const pad = (t, n, d, g) => { for (const det of [-6, 5]) { const o = off.createOscillator(), f = off.createBiquadFilter(), e = off.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = 520; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + d * .3); e.gain.setValueAtTime(g, t + d * .75); e.gain.linearRampToValueAtTime(0, Math.min(len, t + d * 1.02)); o.connect(f).connect(e).connect(out); o.start(t); o.stop(Math.min(len, t + d * 1.05)); } };
    const nb = off.createBuffer(1, sr * .1, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const tick = (t, f, g) => { const s = off.createBufferSource(), q = off.createBiquadFilter(), e = off.createGain(); s.buffer = nb; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 9; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0005, t + .05); s.connect(q).connect(e).connect(out); s.start(t); };
    for (let bar = 0; bar < 8; bar++) { const c = sc.ch[bar % 4], t0 = bar * 4 * b; c.forEach((n, i) => pad(t0, n, 4 * b, i ? .035 : .07)); for (let i = 0; i < 8; i++) { const n = c[[0, 2, 1, 3, 2, 3, 1, 2][i]] + 12; pluck(t0 + i * b / 2, n, .085, i % 2 ? .45 : -.45, .5); const m = sc.mel[((bar % 4) * 8 + i)]; if (m && (bar >= 4 || i % 4 < 2)) pluck(t0 + i * b / 2, m + (bar > 5 ? 0 : 0), .15, .05, 1); } for (let i = 0; i < 4; i++) { tick(t0 + i * b, 2600, .5); tick(t0 + (i + .5) * b, 1700, .28); } pluck(t0, c[0] - 12, .24, 0, .1); pluck(t0 + 2.5 * b, c[0] - 12, .13, 0, .1); }
    return cache[id] = off.startRendering().then(f => { const r = ctx.createBuffer(2, f.length, f.sampleRate); for (let c = 0; c < 2; c++) { const a = f.getChannelData(c), d = r.getChannelData(c); for (let i = 0; i < a.length; i++) d[i] = a[a.length - 1 - i]; } return { f, r, len: f.duration }; });
  }
  function startTape(dir) {
    const now = ctx.currentTime; if (cur) { cur.g.gain.cancelScheduledValues(now); cur.g.gain.setTargetAtTime(0, now, .03); cur.s.stop(now + .2); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = dir > 0 ? tape.f : tape.r; s.loop = true; s.playbackRate.value = .05; g.gain.value = 0; s.connect(g).connect(lp);
    s.start(now, dir > 0 ? pos : tape.len - pos); cur = { s, g, dir };
  }
  const A = window.Snd = {
    vol, get on() { return !!ctx; },
    init() {
      if (ctx) { ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.connect(ctx.destination);
      mus = ctx.createGain(); sfx = ctx.createGain(); lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; lp.connect(mus); mus.connect(master); sfx.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = ctx.createBufferSource(), f = ctx.createBiquadFilter(); drone = ctx.createGain(); drone.gain.value = .045; w.buffer = noiseBuf; w.loop = true; f.type = 'lowpass'; f.frequency.value = 300; w.connect(f).connect(drone).connect(mus); w.start(); A.setVol();
    },
    setVol() { if (!ctx) return; mus.gain.value = vol.music * .9; sfx.gain.value = vol.sfx; },
    async theme(id) { if (!ctx) return; const t = await render(id); if (tape === t) return; tape = t; pos = 0; startTape(1); },
    // v: world-time speed in metres/second (signed); called every frame
    time(v, hood, dt) {
      if (!ctx || !tape || !cur) return; const now = ctx.currentTime, target = Math.min(1.15, Math.abs(v) / 5); if (Math.abs(v) > .3) wantDir = Math.sign(v);
      if (wantDir !== cur.dir) { rate *= .3; startTape(wantDir); }
      rate += (target - rate) * (1 - Math.exp(-(target > rate ? 11 : 6) * dt)); const r = Math.max(.02, rate);
      cur.s.playbackRate.setTargetAtTime(r, now, .02); cur.g.gain.setTargetAtTime(Math.min(1, rate * 1.4) * (cur.dir < 0 ? .85 : 1), now, .04);
      pos = ((pos + cur.dir * r * dt) % tape.len + tape.len) % tape.len; lp.frequency.setTargetAtTime(hood ? 380 : cur.dir < 0 ? 3600 : 9000, now, .08); drone.gain.setTargetAtTime(hood ? .16 : .05, now, .2);
    },
    sleep(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); },
    hush() { if (cur) cur.g.gain.setTargetAtTime(0, ctx.currentTime, .1); }
  };
  const N = (f, q, g, d, type, f2) => { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), e = ctx.createGain(); s.buffer = noiseBuf; b.type = type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(e).connect(sfx); s.start(t, Math.random()); s.stop(t + d + .02); };
  const O = (f, f2, g, d, type, at, atk) => { if (!ctx) return; const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(), e = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + (atk || .005)); e.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(e).connect(sfx); o.start(t); o.stop(t + d + .02); };
  Object.assign(A, {
    step(h) { const v = Math.random(); N(h ? 420 : 900 + v * 500, 1.2, h ? .1 : .15, .06); N(180 + v * 40, 1, .16, .07, 'lowpass'); },
    jump() { N(700, .8, .1, .14, 'bandpass', 1900); O(210, 330, .05, .12, 'triangle'); }, land() { N(240, .8, .34, .12, 'lowpass'); N(1300, 1, .07, .06); },
    lever() { N(1500, 3, .35, .06); O(170, 90, .22, .16, 'square'); setTimeout(() => { N(800, 4, .4, .1); O(120, 70, .25, .2, 'square'); }, 130); },
    pin() { [81, 88, 93].forEach((n, i) => O(hz(n), 0, .12, 1.1, 'sine', i * .05)); N(2400, 2, .1, .5, 'bandpass', 5200); }, recall() { [93, 86, 81].forEach((n, i) => O(hz(n), 0, .08, .5, 'sine', i * .05)); },
    hood() { N(500, .7, .26, .16, 'lowpass', 160); O(130, 65, .14, .25); }, unhood() { N(300, .7, .18, .15, 'bandpass', 1500); }, nope() { O(150, 120, .08, .1, 'square'); },
    oil() { [76, 81, 85, 88].forEach((n, i) => O(hz(n), 0, .1, .5, 'triangle', i * .06)); }, dead() { O(320, 60, .2, .5, 'sawtooth'); N(900, .6, .3, .5, 'bandpass', 200); },
    whir() { O(90, 700, .07, .7, 'sawtooth'); N(400, 2, .16, .7, 'bandpass', 3800); }, thud(g) { N(130, .7, .75 * g, .4, 'lowpass', 45); N(700, .6, .22 * g, .22); O(70, 34, .4 * g, .4); }, unthud(g) { if (!ctx) return; O(34, 90, .22 * g, .32, 'sine', 0, .28); },
    light() { [62, 69, 74, 77, 81, 86].forEach((n, i) => O(hz(n), 0, .11, 2.6, 'triangle', i * .09, .02)); N(3000, 1, .1, 1, 'bandpass', 7000); }, bell() { [1, 2.01, 2.74, 4.1, 5.4].forEach((m, i) => O(98 * m, 0, .24 / (i + 1), 5 / (1 + i * .5), 'sine', 0, .008)); }, ui() { O(660, 880, .05, .08, 'triangle'); }
  });
})();
