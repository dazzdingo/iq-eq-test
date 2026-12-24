// Cờ ca rô (five in a row) on a 15 x 15 board.
// strict = the usual Vietnamese rule: five in a row blocked at both ends by the other side does not win.
function CaroEngine() {
  const N = 15, CELLS = N * N, DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const b = new Int8Array(CELLS);
  let strict = true, moves = [], stopAt = Infinity;
  const at = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? 2 : b[r * N + c]); // 2 = off the board

  // The winning line through a cell, or null.
  function line(i) {
    const s = b[i]; if (!s) return null;
    const r = (i / N) | 0, c = i % N;
    for (const [dr, dc] of DIRS) {
      let a = 0, z = 0;
      while (at(r - (a + 1) * dr, c - (a + 1) * dc) === s) a++;
      while (at(r + (z + 1) * dr, c + (z + 1) * dc) === s) z++;
      if (a + z + 1 < 5) continue;
      if (strict && at(r - (a + 1) * dr, c - (a + 1) * dc) === -s && at(r + (z + 1) * dr, c + (z + 1) * dc) === -s) continue;
      const out = []; for (let k = -a; k <= z; k++) out.push((r + k * dr) * N + c + k * dc);
      return out;
    }
    return null;
  }
  const winsAt = (i, s) => { b[i] = s; const w = !!line(i); b[i] = 0; return w; };

  function near(dist = 2) {
    if (!b.some((x) => x)) return [112];
    const out = [];
    for (let i = 0; i < CELLS; i++) {
      if (b[i]) continue;
      const r = (i / N) | 0, c = i % N; let hit = false;
      for (let y = Math.max(0, r - dist); y <= Math.min(N - 1, r + dist) && !hit; y++) for (let x = Math.max(0, c - dist); x <= Math.min(N - 1, c + dist); x++) if (b[y * N + x]) { hit = true; break; }
      if (hit) out.push(i);
    }
    return out;
  }
  const wins = (s, cells = near(1)) => cells.filter((i) => winsAt(i, s));

  // How much a stone of side s on empty cell i would build.
  function gain(i, s) {
    const r = (i / N) | 0, c = i % N; let total = 0;
    b[i] = s;
    for (const [dr, dc] of DIRS) {
      let fours = 0, last = -99, threes = 0, twos = 0, ones = 0, five = false;
      for (let k = -4; k <= 0; k++) {
        let n = 0, gap = 0, bad = false;
        for (let j = 0; j < 5; j++) { const v = at(r + (k + j) * dr, c + (k + j) * dc); if (v === s) n++; else if (v) { bad = true; break; } else gap = k + j; }
        if (bad) continue;
        if (strict && at(r + (k - 1) * dr, c + (k - 1) * dc) === -s && at(r + (k + 5) * dr, c + (k + 5) * dc) === -s) continue;
        if (n === 5) five = true; else if (n === 4) { if (gap !== last) fours++; last = gap; } else if (n === 3) threes++; else if (n === 2) twos++; else ones++;
      }
      total += five ? 1e7 : fours > 1 ? 1e6 : fours ? 16000 + threes * 200 : threes > 2 ? 12000 : threes === 2 ? 7000 : threes ? 900 : twos * 70 + ones * 6;
    }
    b[i] = 0;
    return total + 14 - Math.abs(r - 7) - Math.abs(c - 7);
  }

  // Whole-board score for side s from every window of five.
  const W = [0, 1, 14, 130, 900, 50000];
  function score(s) {
    let v = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of DIRS) {
      const er = r + 4 * dr, ec = c + 4 * dc;
      if (er >= N || ec >= N || ec < 0) continue;
      let me = 0, op = 0;
      for (let j = 0, i = r * N + c, d = dr * N + dc; j < 5; j++, i += d) { const x = b[i]; if (x === s) me++; else if (x) op++; }
      if (me && op) continue;
      if (strict && (me || op) && at(r - dr, c - dc) * at(er + dr, ec + dc) === 1 && at(r - dr, c - dc) === (me ? -s : s)) continue;
      if (me) v += W[me]; else if (op) v -= W[op] * 1.1;
    }
    return v;
  }

  // Win by a chain of fours, each of which must be answered. Returns the first move or -1.
  function chain(s, depth) {
    const now = wins(s); if (now.length) return now[0];
    if (depth < 2 || Date.now() > stopAt) return -1;
    const danger = wins(-s);
    let list = near(2);
    if (danger.length) { if (danger.length > 1 && !strict) return -1; list = list.filter((i) => danger.includes(i) || strict); }
    list = list.map((i) => [i, gain(i, s)]).filter((x) => x[1] >= 16000).sort((a, z) => z[1] - a[1]).slice(0, 12);
    for (const [i] of list) {
      b[i] = s;
      let ok = !wins(-s).length;
      if (ok) { const t = wins(s); ok = t.length > 0; if (ok) for (const d of defences(s, t)) { b[d] = -s; const go = chain(s, depth - 1); b[d] = 0; if (go < 0) { ok = false; break; } } }
      b[i] = 0;
      if (ok) return i;
    }
    return -1;
  }
  // Every reply that stops all immediate wins. Under the strict rule capping the far end can also work.
  function defences(s, threats) {
    const set = new Set(threats);
    if (strict) for (const t of threats) { const r = (t / N) | 0, c = t % N; for (const [dr, dc] of DIRS) for (let k = -5; k <= 5; k++) if (at(r + k * dr, c + k * dc) === 0) set.add((r + k * dr) * N + c + k * dc); }
    return [...set].filter((d) => { b[d] = -s; const safe = !threats.some((t) => t !== d && winsAt(t, s)); b[d] = 0; return safe; });
  }

  function search(s, depth, alpha, beta, width) {
    if (Date.now() > stopAt) return 0;
    if (depth <= 0) return score(s);
    const cand = near(2).map((i) => { const a = gain(i, s), d = gain(i, -s); return [i, a >= 1e7 ? 1e9 : d >= 1e7 ? 1e8 : a >= 1e6 ? 5e7 + a : a * 1.1 + d]; }).sort((x, y) => y[1] - x[1]).slice(0, width);
    if (!cand.length) return 0;
    if (cand[0][1] >= 1e9) return 1e6 + depth;
    let best = -Infinity;
    for (const [i] of cand) {
      b[i] = s; const v = -search(-s, depth - 1, -beta, -alpha, width); b[i] = 0;
      if (v > best) { best = v; if (v > alpha) alpha = v; if (v >= beta) break; }
    }
    return best;
  }

  // level 1 easy, 2 medium, 3 hard
  function think(s, level, { ms = 1200, random = Math.random } = {}) {
    if (!b.some((x) => x)) return 112;
    const cells = near(2), mine = wins(s), theirs = wins(-s);
    stopAt = Date.now() + ms;
    if (mine.length && (level > 1 || random() < 0.9)) return mine[0];
    if (theirs.length && (level > 1 || random() < 0.75)) { const d = defences(-s, theirs); return (d.length ? d : theirs).sort((x, y) => gain(y, s) + gain(y, -s) - gain(x, s) - gain(x, -s))[0]; }
    if (level > 1) {
      const a = chain(s, level > 2 ? 9 : 3); if (a >= 0) return a;
    }
    let list = cells.map((i) => [i, gain(i, s) * 1.1 + gain(i, -s)]).sort((x, y) => y[1] - x[1]);
    if (level === 1) { list = list.map(([i, v]) => [i, Math.log(v + 20) + random() * 4]).sort((x, y) => y[1] - x[1]); return list[0][0]; }
    if (level > 2) { // leave no winning chain for the other side
      const safe = list.slice(0, 18).filter(([i]) => { b[i] = s; const bad = !wins(s).length && chain(-s, 6) >= 0; b[i] = 0; return !bad; });
      if (safe.length) list = safe;
    }
    list = list.slice(0, level > 2 ? 12 : 8);
    stopAt = Date.now() + ms;
    let best = list[0][0];
    for (let d = 1; d <= (level > 2 ? 6 : 1); d++) {
      let top = -Infinity, pick = best;
      for (const [i] of list) { b[i] = s; const v = -search(-s, d, -Infinity, -top, 10); b[i] = 0; if (Date.now() > stopAt) break; if (v > top) { top = v; pick = i; } }
      if (Date.now() > stopAt) break;
      best = pick; if (top > 1e6) break;
      const k = list.findIndex((x) => x[0] === best); list.unshift(list.splice(k, 1)[0]);
    }
    return best;
  }

  function load(list, rule = true) { b.fill(0); strict = rule; moves = []; for (const [i, s] of list) play(i, s); }
  function play(i, s) { b[i] = s; moves.push([i, s]); }
  function undo() { const m = moves.pop(); if (m) b[m[0]] = 0; return m; }
  return {
    N, load, play, undo, think, line, wins, gain, defences, near,
    chain: (s, depth, ms = 1e9) => { stopAt = Date.now() + ms; return chain(s, depth); },
    at: (i) => b[i], moves: () => moves.slice(), full: () => b.every((x) => x), last: () => (moves.length ? moves[moves.length - 1][0] : -1),
  };
}
if (typeof module !== 'undefined') module.exports = CaroEngine;
