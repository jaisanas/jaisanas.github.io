/* Notices when a player is stuck. Backtracking is normal here, so "progress" means getting
 * somewhere new, or doing something for the first time. Thinking while standing still counts
 * slowly, and paused time never counts, because only play ticks are fed in. */
(function (G) {
  'use strict';
  const K = { ASK: 40, AUTO: 100, DEATHS: 3, STILL: 0.35 };
  const create = () => ({ t: 0, deaths: 0, best: -1e9, seen: {}, stage: 0 });
  const bump = m => { m.t = 0; m.deaths = 0; m.stage = 0; };
  function feed(m, S, dt) { // stage 0 fine, 1 offer a hint, 2 just show it
    let p = false; const f = S.x + 2 * S.y;
    if (S.on !== -2 && f > m.best + 0.5) { m.best = f; p = true; }
    const mark = k => { if (!m.seen[k]) { m.seen[k] = 1; p = true; } };
    for (const k in S.flags) if (S.flags[k]) mark('f' + k);
    for (const k in S.taken) mark('t' + k);
    if (S.pin >= 0) mark('p' + S.pin);
    if (p) bump(m); else m.t += Math.abs(S.vx) > 0.3 || S.on === -2 ? dt : dt * K.STILL;
    m.stage = m.t > K.AUTO || m.deaths >= K.DEATHS * 2 ? 2 : m.t > K.ASK || m.deaths >= K.DEATHS ? 1 : 0;
    return m.stage;
  }
  G.Stuck = { K, create, feed, died: m => { m.deaths++; } };
})(typeof window !== 'undefined' ? window : globalThis);
