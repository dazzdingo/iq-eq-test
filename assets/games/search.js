// Move search shared by chess and xiangqi: iterative deepening, alpha-beta,
// a transposition table, null-move pruning and a capture-only search at the leaves.
// Everything lives inside one function so the page can also run it in a background worker.
function BoardSearch(G) {
  const MATE = 100000, SIZE = 1 << 18, MASK = SIZE - 1;
  const ttKey = new Int32Array(SIZE), ttMove = new Int32Array(SIZE), ttScore = new Int32Array(SIZE);
  const ttInfo = new Int16Array(SIZE); // depth * 4 + bound
  const EXACT = 1, LOWER = 2, UPPER = 3, MAXPLY = 64;
  const killers = new Int32Array(MAXPLY * 2 + 8);
  let history = new Int32Array(1 << 16), nodes = 0, stopAt = 0, stopped = false, rootBest = 0;

  const slot = (m) => ((m & 255) << 8) | ((m >> 8) & 255);
  function ordered(moves, first, ply) {
    const s = new Array(moves.length);
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i], v = G.mvv(m);
      s[i] = m === first ? 1e9 : v ? 1e6 + v : m === killers[ply * 2] ? 9e5 : m === killers[ply * 2 + 1] ? 8e5 : history[slot(m)];
    }
    for (let i = 1; i < moves.length; i++) {
      const m = moves[i], v = s[i]; let j = i - 1;
      while (j >= 0 && s[j] < v) { s[j + 1] = s[j]; moves[j + 1] = moves[j]; j--; }
      s[j + 1] = v; moves[j + 1] = m;
    }
    return moves;
  }
  function tick() {
    if ((++nodes & 1023) === 0 && Date.now() > stopAt) stopped = true;
    return stopped;
  }

  function quiet(alpha, beta, ply) {
    if (tick()) return 0;
    const inCheck = ply < 40 && G.inCheck();
    let best = -MATE + ply;
    if (!inCheck) {
      best = G.evaluate();
      if (best >= beta || ply >= MAXPLY - 1) return best;
      if (best > alpha) alpha = best;
    }
    let legal = 0;
    for (const m of ordered(G.gen(!inCheck), 0, Math.min(ply, MAXPLY - 1))) {
      if (!G.make(m)) continue;
      legal++;
      const v = -quiet(-beta, -alpha, ply + 1);
      G.unmake();
      if (stopped) return 0;
      if (v > best) { best = v; if (v > alpha) { alpha = v; if (v >= beta) break; } }
    }
    return best;
  }

  function search(depth, alpha, beta, ply, nullOk) {
    if (tick()) return 0;
    if (ply) { const r = G.repetition(); if (r) return r === 2 ? MATE / 2 - ply : r === 3 ? ply - MATE / 2 : 0; }
    const inCheck = G.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return quiet(alpha, beta, ply);
    if (ply >= MAXPLY - 1) return G.evaluate();
    const i = G.h1() & MASK, key = G.h2();
    let first = 0;
    if (ttKey[i] === key && ttInfo[i]) {
      first = ttMove[i];
      const d = ttInfo[i] >> 2, b = ttInfo[i] & 3;
      let v = ttScore[i];
      if (v > MATE - 500) v -= ply; else if (v < -MATE + 500) v += ply;
      if (ply && d >= depth && Math.abs(v) < MATE / 2 - 500 && (b === EXACT || (b === LOWER && v >= beta) || (b === UPPER && v <= alpha))) return v;
    }
    if (nullOk && ply && !inCheck && depth >= 3 && beta < MATE / 2 && G.canNull()) {
      G.makeNull();
      const v = -search(depth - 3, -beta, -beta + 1, ply + 1, false);
      G.unmakeNull();
      if (stopped) return 0;
      if (v >= beta) return beta;
    }
    const alpha0 = alpha;
    let best = -MATE * 2, bestMove = 0, legal = 0;
    for (const m of ordered(G.gen(false), first, ply)) {
      const cap = G.mvv(m);
      if (!G.make(m)) continue;
      legal++;
      let v;
      if (legal === 1) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        const less = depth >= 3 && legal > 4 && !cap && !inCheck ? 1 : 0;
        v = -search(depth - 1 - less, -alpha - 1, -alpha, ply + 1, true);
        if (v > alpha && !stopped) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      G.unmake();
      if (stopped) return 0;
      if (v > best) {
        best = v; bestMove = m;
        if (!ply) rootBest = m;
        if (v > alpha) alpha = v;
        if (v >= beta) {
          if (!cap) {
            if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m; }
            history[slot(m)] += depth * depth;
          }
          break;
        }
      }
    }
    if (!legal) return inCheck ? -MATE + ply : G.noMoves ? -MATE + ply : 0;
    let store = best;
    if (store > MATE - 500) store += ply; else if (store < -MATE + 500) store -= ply;
    ttKey[i] = key; ttMove[i] = bestMove; ttScore[i] = store;
    ttInfo[i] = depth * 4 + (best >= beta ? LOWER : best > alpha0 ? EXACT : UPPER);
    return best;
  }

  function begin(ms) { stopAt = Date.now() + ms; stopped = false; nodes = 0; killers.fill(0); history.fill(0); ttInfo.fill(0); }

  // Best move within a time and depth limit.
  function think({ ms = 1000, depth = 30 } = {}) {
    begin(ms);
    let move = legalMoves()[0] || 0, score = 0, reached = 0;
    if (!move) return { move: 0, score: 0, depth: 0 };
    for (let d = 1; d <= depth; d++) {
      rootBest = 0;
      const v = search(d, -MATE * 2, MATE * 2, 0, false);
      if (stopped) break; // an unfinished pass is not trusted
      if (rootBest) move = rootBest;
      score = v; reached = d;
      if (Math.abs(v) > MATE - 500) break;
    }
    return { move, score, depth: reached, nodes };
  }

  // A weaker player: scores every move at a shallow depth, then blurs the scores.
  function casual({ depth = 1, blur = 100, ms = 1500, random = Math.random } = {}) {
    begin(ms);
    let best = null;
    for (const m of legalMoves()) {
      G.make(m);
      const v = -search(depth - 1, -MATE * 2, MATE * 2, 1, true);
      G.unmake();
      if (stopped) break;
      const s = v + (random() + random() - 1) * blur;
      if (!best || s > best.s) best = { s, move: m, score: v, depth };
    }
    return best || think({ ms: 200, depth: 1 });
  }

  function legalMoves() {
    const out = [];
    for (const m of G.gen(false)) if (G.make(m)) { G.unmake(); out.push(m); }
    return out;
  }

  // Can the side to move force mate in n of its own moves? Returns the winning first moves.
  function forcedWins(n, all = true) {
    const wins = [];
    let list = legalMoves();
    if (!all) { // checks first: they decide most of these positions
      const check = new Set(list.filter((m) => { G.make(m); const c = G.inCheck(); G.unmake(); return c; }));
      if (n < 2 && !G.noMoves) list = [...check]; else list = [...check, ...list.filter((m) => !check.has(m))];
    }
    for (const m of list) {
      G.make(m);
      const ok = defenderLost(n - 1);
      G.unmake();
      if (ok) { wins.push(m); if (!all) break; }
    }
    return wins;
  }
  function defenderLost(n) {
    const replies = legalMoves();
    if (!replies.length) return G.inCheck() || !!G.noMoves;
    if (n <= 0) return false;
    for (const r of replies) {
      G.make(r);
      const ok = forcedWins(n, false).length > 0;
      G.unmake();
      if (!ok) return false;
    }
    return true;
  }
  // The reply that holds out longest, for the computer's side in puzzles.
  function stubborn(n) {
    let pick = 0, most = -1;
    for (const r of legalMoves()) {
      G.make(r);
      let k = 1; while (k < n && !forcedWins(k, false).length) k++;
      G.unmake();
      if (k > most) { most = k; pick = r; }
    }
    return pick;
  }
  return { think, casual, legalMoves, forcedWins, stubborn, holds: defenderLost, MATE };
}
if (typeof module !== 'undefined') module.exports = BoardSearch;
