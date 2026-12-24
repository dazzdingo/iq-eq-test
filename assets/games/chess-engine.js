// Chess rules and evaluation. Squares outside this file are 0-63: row * 8 + column, row 0 is Black's back rank.
function ChessEngine() {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const VAL = [0, 100, 320, 330, 500, 950, 0];
  const LET = '.PNBRQK';
  const ND = [-33, -31, -18, -14, 14, 18, 31, 33], BD = [-17, -15, 15, 17], RD = [-16, -1, 1, 16], KD = [...BD, ...RD];
  const board = new Int8Array(128), king = { 1: 0, '-1': 0 };
  let side = 1, castle = 0, ep = -1, clock = 0, h1 = 0, h2 = 0, stack = [], seen = [];
  // castle bits: 1 white short, 2 white long, 4 black short, 8 black long
  const CLEAR = new Uint8Array(128).fill(15);
  CLEAR[0x70] = 13; CLEAR[0x77] = 14; CLEAR[0x74] = 12; CLEAR[0x00] = 7; CLEAR[0x07] = 11; CLEAR[0x04] = 3;

  let seed = 20240517;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const Z1 = Int32Array.from({ length: 13 * 128 }, rnd), Z2 = Int32Array.from({ length: 13 * 128 }, rnd);
  const S1 = rnd(), S2 = rnd(), C1 = Int32Array.from({ length: 16 }, rnd), C2 = Int32Array.from({ length: 16 }, rnd);
  const E1 = Int32Array.from({ length: 129 }, rnd), E2 = Int32Array.from({ length: 129 }, rnd);

  // Piece-square tables from White's side, row 0 is the far rank.
  const T = {
    [P]: '0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0',
    [N]: '-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50',
    [B]: '-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20',
    [R]: '0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0',
    [Q]: '-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20',
    [K]: '-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20',
    7: '-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50',
  };
  const PST = Array.from({ length: 8 }, (_, p) => {
    const a = new Int16Array(128);
    if (T[p]) T[p].split(' ').forEach((v, i) => { a[((i >> 3) << 4) | (i & 7)] = +v; });
    return a;
  });

  const inn = (s) => ((s >> 4) << 3) | (s & 7), out = (s) => ((s >> 3) << 4) | (s & 7);
  const zi = (p, s) => (p + 6) * 128 + s;
  function put(s, p) { board[s] = p; h1 ^= Z1[zi(p, s)]; h2 ^= Z2[zi(p, s)]; if (p === K || p === -K) king[p > 0 ? 1 : -1] = s; }
  function lift(s) { const p = board[s]; board[s] = 0; h1 ^= Z1[zi(p, s)]; h2 ^= Z2[zi(p, s)]; return p; }

  function load(fen) {
    board.fill(0); h1 = h2 = 0; stack = []; seen = [];
    const [rows, s, c, e, k] = fen.split(' ');
    rows.split('/').forEach((row, r) => { let f = 0; for (const ch of row) { if (ch > '0' && ch < '9') f += +ch; else { const p = LET.indexOf(ch.toUpperCase()); put(r * 16 + f, ch === ch.toUpperCase() ? p : -p); f++; } } });
    side = s === 'b' ? -1 : 1;
    castle = 0; for (const ch of c || '-') castle |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
    ep = e && e !== '-' ? (8 - +e[1]) * 16 + e.charCodeAt(0) - 97 : -1;
    clock = +k || 0;
    if (side < 0) { h1 ^= S1; h2 ^= S2; }
    h1 ^= C1[castle] ^ E1[ep + 1]; h2 ^= C2[castle] ^ E2[ep + 1];
    seen.push(h1, h2);
  }
  function fen() {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let gap = 0;
      for (let f = 0; f < 8; f++) { const p = board[r * 16 + f]; if (!p) gap++; else { if (gap) s += gap; gap = 0; const l = LET[Math.abs(p)]; s += p > 0 ? l : l.toLowerCase(); } }
      if (gap) s += gap; if (r < 7) s += '/';
    }
    const c = (castle & 1 ? 'K' : '') + (castle & 2 ? 'Q' : '') + (castle & 4 ? 'k' : '') + (castle & 8 ? 'q' : '');
    return `${s} ${side > 0 ? 'w' : 'b'} ${c || '-'} ${ep < 0 ? '-' : String.fromCharCode(97 + (ep & 7)) + (8 - (ep >> 4))} ${clock} 1`;
  }

  function attacked(s, by) {
    // A white pawn stands one row below what it attacks.
    let t = s + 16 * by;
    if (!((t - 1) & 0x88) && board[t - 1] === by * P) return true;
    if (!((t + 1) & 0x88) && board[t + 1] === by * P) return true;
    for (const d of ND) { t = s + d; if (!(t & 0x88) && board[t] === by * N) return true; }
    for (const d of KD) { t = s + d; if (!(t & 0x88) && board[t] === by * K) return true; }
    for (const d of BD) { t = s + d; while (!(t & 0x88)) { const p = board[t]; if (p) { if (p === by * B || p === by * Q) return true; break; } t += d; } }
    for (const d of RD) { t = s + d; while (!(t & 0x88)) { const p = board[t]; if (p) { if (p === by * R || p === by * Q) return true; break; } t += d; } }
    return false;
  }
  const inCheck = () => attacked(king[side], -side);

  // move = from | to << 8 | promotion << 16 | flag << 20 (1 en passant, 2 castle, 3 double step)
  function gen(capsOnly) {
    const mv = [], add = (f, t, pr, fl) => mv.push(f | (t << 8) | (pr << 16) | (fl << 20));
    const pawn = (f, t) => { const r = t >> 4; if (r === 0 || r === 7) { add(f, t, Q, 0); if (!capsOnly) { add(f, t, N, 0); add(f, t, R, 0); add(f, t, B, 0); } } else add(f, t, 0, 0); };
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s] * side;
      if (p <= 0) continue;
      if (p === P) {
        const d = -16 * side, t = s + d, last = (t >> 4) === 0 || (t >> 4) === 7;
        if (!board[t] && (!capsOnly || last)) {
          pawn(s, t);
          if (!capsOnly && (s >> 4) === (side > 0 ? 6 : 1) && !board[t + d]) add(s, t + d, 0, 3);
        }
        for (const x of [t - 1, t + 1]) if (!(x & 0x88)) { if (board[x] * side < 0) pawn(s, x); else if (x === ep) add(s, x, 0, 1); }
      } else if (p === N || p === K) {
        for (const d of p === N ? ND : KD) { const t = s + d; if (t & 0x88) continue; const q = board[t] * side; if (q < 0 || (!q && !capsOnly)) add(s, t, 0, 0); }
        if (p === K && !capsOnly) {
          const short = side > 0 ? 1 : 4, long = side > 0 ? 2 : 8;
          if (castle & short && !board[s + 1] && !board[s + 2] && !attacked(s, -side) && !attacked(s + 1, -side)) add(s, s + 2, 0, 2);
          if (castle & long && !board[s - 1] && !board[s - 2] && !board[s - 3] && !attacked(s, -side) && !attacked(s - 1, -side)) add(s, s - 2, 0, 2);
        }
      } else {
        for (const d of p === B ? BD : p === R ? RD : KD) {
          let t = s + d;
          while (!(t & 0x88)) { const q = board[t] * side; if (q > 0) break; if (q < 0) { add(s, t, 0, 0); break; } if (!capsOnly) add(s, t, 0, 0); t += d; }
        }
      }
    }
    return mv;
  }
  function make(m) {
    const f = m & 255, t = (m >> 8) & 255, pr = (m >> 16) & 15, fl = m >> 20;
    const o1 = h1, o2 = h2, cap = board[t] ? lift(t) : 0, p = lift(f);
    stack.push([m, cap, castle, ep, clock, o1, o2]);
    put(t, pr ? pr * side : p);
    if (fl === 1) lift(t + 16 * side);
    if (fl === 2) { const [a, b] = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; put(b, lift(a)); }
    h1 ^= C1[castle] ^ E1[ep + 1] ^ S1; h2 ^= C2[castle] ^ E2[ep + 1] ^ S2;
    castle &= CLEAR[f] & CLEAR[t];
    ep = -1;
    if (fl === 3) { const w = t + 16 * side; if ((!((t - 1) & 0x88) && board[t - 1] === -side * P) || (!((t + 1) & 0x88) && board[t + 1] === -side * P)) ep = w; }
    h1 ^= C1[castle] ^ E1[ep + 1]; h2 ^= C2[castle] ^ E2[ep + 1];
    clock = cap || p === P || p === -P ? 0 : clock + 1;
    side = -side; seen.push(h1, h2);
    if (attacked(king[-side], side)) { unmake(); return false; }
    return true;
  }
  function unmake() {
    const [m, cap, c, e, k, o1, o2] = stack.pop();
    const f = m & 255, t = (m >> 8) & 255, pr = (m >> 16) & 15, fl = m >> 20;
    seen.length -= 2; side = -side;
    const p = pr ? side * P : board[t];
    lift(t); put(f, p); if (cap) put(t, cap);
    if (fl === 1) put(t + 16 * side, -side * P);
    if (fl === 2) { const [a, b] = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; put(a, lift(b)); }
    castle = c; ep = e; clock = k; h1 = o1; h2 = o2;
  }
  function makeNull() { stack.push([0, 0, castle, ep, clock, h1, h2]); h1 ^= S1 ^ E1[ep + 1] ^ E1[0]; h2 ^= S2 ^ E2[ep + 1] ^ E2[0]; ep = -1; side = -side; seen.push(h1, h2); clock = 0; }
  function unmakeNull() { const [, , c, e, k, a, b] = stack.pop(); castle = c; ep = e; clock = k; h1 = a; h2 = b; side = -side; seen.length -= 2; }

  function evaluate() {
    let mat = 0, pos = 0, phase = 0, wb = 0, bb = 0, wk = 0, bk = 0;
    const wf = [0, 0, 0, 0, 0, 0, 0, 0], bf = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = board[s]; if (!p) continue;
      const a = p > 0 ? p : -p;
      if (a === K) { if (p > 0) wk = s; else bk = s; continue; }
      if (a > P) phase += a === Q ? 4 : a === R ? 2 : 1;
      if (p > 0) { mat += VAL[a]; pos += PST[a][s]; if (a === B) wb++; if (a === P) wf[s & 7]++; }
      else { mat -= VAL[a]; pos -= PST[a][s ^ 0x70]; if (a === B) bb++; if (a === P) bf[s & 7]++; }
    }
    if (wb > 1) pos += 30; if (bb > 1) pos -= 30;
    for (let f = 0; f < 8; f++) {
      if (wf[f]) { pos -= (wf[f] - 1) * 14; if (!wf[f - 1] && !wf[f + 1]) pos -= 12; }
      if (bf[f]) { pos += (bf[f] - 1) * 14; if (!bf[f - 1] && !bf[f + 1]) pos += 12; }
    }
    const g = Math.min(phase, 24) / 24;
    const mid = PST[K][wk] - PST[K][bk ^ 0x70];
    let end = PST[7][wk] - PST[7][bk ^ 0x70];
    if (phase < 10 && Math.abs(mat) > 350) { // drive the bare king to the edge
      const lose = mat > 0 ? bk : wk, win = mat > 0 ? wk : bk;
      const edge = Math.abs((lose & 7) * 2 - 7) + Math.abs((lose >> 4) * 2 - 7);
      const near = 14 - Math.abs((lose & 7) - (win & 7)) - Math.abs((lose >> 4) - (win >> 4));
      end += Math.sign(mat) * (edge * 6 + near * 5);
    }
    return Math.round(side * (mat + pos + mid * g + end * (1 - g))) + 8;
  }
  function times() { let n = 0; for (let i = seen.length - 2, k = clock; i >= 0 && k >= 0; i -= 2, k--) if (seen[i] === h1 && seen[i + 1] === h2) n++; return n; }
  function bare() {
    let minor = 0;
    for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const a = Math.abs(board[s]); if (a === P || a === R || a === Q) return false; if (a === N || a === B) minor++; }
    return minor < 2;
  }

  const G = {
    gen, make, unmake, makeNull, unmakeNull, evaluate, inCheck, h1: () => h1, h2: () => h2, noMoves: false,
    mvv: (m) => { const c = Math.abs(board[(m >> 8) & 255]), pr = (m >> 16) & 15; return c || pr || (m >> 20) === 1 ? VAL[c || (pr ? 0 : 1)] * 16 + VAL[pr] * 16 - Math.abs(board[m & 255]) + 8 : 0; },
    canNull: () => { for (let s = 0; s < 120; s++) { if (s & 0x88) { s += 7; continue; } const p = board[s] * side; if (p > P && p < K) return true; } return false; },
    repetition: () => (clock >= 100 || times() > 1 ? 1 : 0),
  };
  const legal = () => gen(false).filter((m) => make(m) && (unmake(), true));
  // The same move as plain data for the page.
  const show = (m) => ({ m, from: inn(m & 255), to: inn((m >> 8) & 255), promo: (m >> 16) & 15, castle: (m >> 20) === 2, take: (m >> 20) === 1 ? inn(((m >> 8) & 255) + 16 * side) : board[(m >> 8) & 255] ? inn((m >> 8) & 255) : -1 });
  function name(m) {
    const f = m & 255, t = (m >> 8) & 255, p = Math.abs(board[f]), pr = (m >> 16) & 15, fl = m >> 20;
    const sq = (s) => String.fromCharCode(97 + (s & 7)) + (8 - (s >> 4));
    let s;
    if (fl === 2) s = t > f ? 'O-O' : 'O-O-O';
    else {
      const cap = board[t] || fl === 1;
      s = p === P ? (cap ? sq(f)[0] : '') : LET[p];
      if (p !== P && p !== K) {
        const twins = legal().map((x) => x & 255).filter((x, i, a) => x !== f && Math.abs(board[x]) === p && a.indexOf(x) === i && legal().some((y) => (y & 255) === x && ((y >> 8) & 255) === t));
        if (twins.length) s += twins.every((x) => (x & 7) !== (f & 7)) ? sq(f)[0] : twins.every((x) => (x >> 4) !== (f >> 4)) ? sq(f)[1] : sq(f);
      }
      s += (cap ? 'x' : '') + sq(t) + (pr ? '=' + LET[pr] : '');
    }
    make(m);
    if (inCheck()) s += legal().length ? '+' : '#';
    unmake();
    return s;
  }
  function status() {
    if (!legal().length) return inCheck() ? { over: true, winner: -side, why: 'checkmate' } : { over: true, winner: 0, why: 'stalemate' };
    if (clock >= 100) return { over: true, winner: 0, why: 'fifty moves without a capture or pawn move' };
    if (times() >= 3) return { over: true, winner: 0, why: 'the same position three times' };
    if (bare()) return { over: true, winner: 0, why: 'not enough pieces to win' };
    return { over: false, check: inCheck() };
  }
  load(START);
  return { START, G, load, fen, legal, make, unmake, show, name, status, cols: 8, rows: 8, side: () => side, at: (s) => board[out(s)], kingAt: (c) => inn(king[c]) };
}
if (typeof module !== 'undefined') module.exports = ChessEngine;
