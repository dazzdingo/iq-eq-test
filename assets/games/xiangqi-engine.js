// Xiangqi (Chinese chess, cờ tướng) rules and evaluation.
// Squares outside this file are 0-89: row * 9 + column, row 0 is Black's back rank.
function XiangqiEngine() {
  const K = 1, A = 2, E = 3, H = 4, R = 5, C = 6, P = 7;
  const START = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';
  const LET = '.KABNRCP', VAL = [0, 0, 110, 110, 280, 600, 290, 40];
  const ORTH = [-16, -1, 1, 16], DIAG = [-17, -15, 15, 17];
  const HORSE = [[-16, -33, -31], [16, 31, 33], [-1, -18, 14], [1, -14, 18]]; // leg, then the two landing squares
  const board = new Int8Array(256), king = { 1: 0, '-1': 0 }, ON = new Uint8Array(256), PAL = new Uint8Array(256);
  const SQ = []; // the 90 board squares
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) { const s = (r + 3) * 16 + c + 3; ON[s] = 1; SQ.push(s); if (c > 2 && c < 6 && (r < 3 || r > 6)) PAL[s] = 1; }
  const row = (s) => (s >> 4) - 3, col = (s) => (s & 15) - 3, inn = (s) => row(s) * 9 + col(s), out = (i) => SQ[i];
  const crossed = (s, c) => (c > 0 ? row(s) < 5 : row(s) > 4);

  let side = 1, h1 = 0, h2 = 0, stack = [], seen = [], chk = [], quietFor = 0;
  let seed = 77345112;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const Z1 = Int32Array.from({ length: 15 * 256 }, rnd), Z2 = Int32Array.from({ length: 15 * 256 }, rnd), S1 = rnd(), S2 = rnd();

  // Position bonuses from Red's side.
  const PST = Array.from({ length: 8 }, (_, p) => {
    const a = new Int16Array(256);
    for (const s of SQ) {
      const r = row(s), c = col(s), mid = 4 - Math.abs(c - 4);
      let v = 0;
      if (p === P) v = r > 4 ? (c === 4 ? 6 : 0) : r === 0 ? 20 : 30 + mid * 9 + (4 - Math.abs(r - 2)) * 7;
      if (p === H) v = mid * 5 + (r < 7 ? 14 : 0) + (r < 5 && r > 0 ? 12 : 0) - (r === 9 ? 12 : 0) - (r === 8 && c === 4 ? 20 : 0);
      if (p === R) v = mid * 3 + (r < 5 ? 10 : 0) - (r === 9 && (c === 0 || c === 8) ? 14 : 0) + (r === 1 ? 6 : 0);
      if (p === C) v = (c === 4 ? 16 : mid * 2) + (r === 0 ? 8 : 0);
      if (p === K) v = r === 9 ? (c === 4 ? 12 : 4) : r === 8 ? -12 : -30;
      if (p === A) v = r === 8 ? 5 : 0;
      if (p === E) v = c === 4 ? 8 : 0;
      a[s] = v;
    }
    return a;
  });
  const flip = (s) => ((15 - (s >> 4)) << 4) | (s & 15);

  const zi = (p, s) => (p + 7) * 256 + s;
  function put(s, p) { board[s] = p; h1 ^= Z1[zi(p, s)]; h2 ^= Z2[zi(p, s)]; if (p === K || p === -K) king[p] = s; }
  function lift(s) { const p = board[s]; board[s] = 0; h1 ^= Z1[zi(p, s)]; h2 ^= Z2[zi(p, s)]; return p; }
  function load(fen) {
    board.fill(0); h1 = h2 = 0; stack = []; seen = []; chk = []; quietFor = 0;
    const [rows, s] = fen.split(' ');
    rows.split('/').forEach((line, r) => { let c = 0; for (const ch of line) { if (ch > '0' && ch <= '9') c += +ch; else { const p = LET.indexOf(ch.toUpperCase()); put(SQ[r * 9 + c], ch === ch.toUpperCase() ? p : -p); c++; } } });
    side = s === 'b' ? -1 : 1;
    if (side < 0) { h1 ^= S1; h2 ^= S2; }
    seen.push(h1, h2); chk.push(inCheck());
  }
  function fen() {
    let s = '';
    for (let r = 0; r < 10; r++) {
      let gap = 0;
      for (let c = 0; c < 9; c++) { const p = board[SQ[r * 9 + c]]; if (!p) gap++; else { if (gap) s += gap; gap = 0; const l = LET[Math.abs(p)]; s += p > 0 ? l : l.toLowerCase(); } }
      if (gap) s += gap; if (r < 9) s += '/';
    }
    return `${s} ${side > 0 ? 'w' : 'b'}`;
  }

  // Is this king attacked? Generals facing each other on an open file counts too.
  function attackedKing(c) {
    const s = king[c], e = -c;
    for (const d of ORTH) {
      let t = s + d, screens = 0;
      while (ON[t]) {
        const p = board[t];
        if (p) {
          if (!screens) {
            if (p === e * R || (p === e * K && (d === 16 || d === -16))) return true;
            if (p === e * P && t === s + d && (d === 1 || d === -1 || d === -16 * c)) return true;
          } else { if (p === e * C) return true; break; }
          screens++;
        }
        t += d;
      }
    }
    for (const d of DIAG) { // a horse is blocked by the piece next to it, so the leg is beside the horse
      const leg = s + d;
      if (!ON[leg] || board[leg]) continue;
      const v = d > 0 ? 16 : -16, w = d - v;
      if (board[leg + v] === e * H && ON[leg + v]) return true;
      if (board[leg + w] === e * H && ON[leg + w]) return true;
    }
    return false;
  }
  const inCheck = () => attackedKing(side);

  function gen(capsOnly) {
    const mv = [];
    const step = (f, t) => { const q = board[t] * side; if (q < 0 || (!q && !capsOnly)) mv.push(f | (t << 8)); };
    for (const s of SQ) {
      const p = board[s] * side;
      if (p <= 0) continue;
      switch (p) {
        case K: for (const d of ORTH) if (PAL[s + d]) step(s, s + d); break;
        case A: for (const d of DIAG) if (PAL[s + d]) step(s, s + d); break;
        case E: for (const d of DIAG) { const t = s + 2 * d; if (ON[t] && !board[s + d] && !crossed(t, side)) step(s, t); } break;
        case H: for (const [leg, a, b] of HORSE) if (ON[s + leg] && !board[s + leg]) { if (ON[s + a]) step(s, s + a); if (ON[s + b]) step(s, s + b); } break;
        case P: { const t = s - 16 * side; if (ON[t]) step(s, t); if (crossed(s, side)) { if (ON[s - 1]) step(s, s - 1); if (ON[s + 1]) step(s, s + 1); } break; }
        case R: for (const d of ORTH) { let t = s + d; while (ON[t]) { step(s, t); if (board[t]) break; t += d; } } break;
        case C: for (const d of ORTH) {
          let t = s + d;
          while (ON[t] && !board[t]) { if (!capsOnly) mv.push(s | (t << 8)); t += d; }
          t += d; while (ON[t] && !board[t]) t += d;
          if (ON[t] && board[t] * side < 0) mv.push(s | (t << 8));
        }
      }
    }
    return mv;
  }
  function make(m) {
    const f = m & 255, t = (m >> 8) & 255, o1 = h1, o2 = h2, cap = board[t] ? lift(t) : 0;
    put(t, lift(f));
    stack.push([m, cap, o1, o2, quietFor]);
    h1 ^= S1; h2 ^= S2; quietFor = cap ? 0 : quietFor + 1;
    const bad = attackedKing(side);
    side = -side; seen.push(h1, h2); chk.push(!bad && attackedKing(side));
    if (bad) { unmake(); return false; }
    return true;
  }
  function unmake() {
    const [m, cap, o1, o2, q] = stack.pop(), f = m & 255, t = (m >> 8) & 255;
    side = -side; seen.length -= 2; chk.pop();
    put(f, lift(t)); if (cap) put(t, cap);
    h1 = o1; h2 = o2; quietFor = q;
  }
  function makeNull() { stack.push([0, 0, h1, h2, quietFor]); h1 ^= S1; h2 ^= S2; side = -side; quietFor = 0; seen.push(h1, h2); chk.push(false); }
  function unmakeNull() { const [, , a, b, q] = stack.pop(); h1 = a; h2 = b; quietFor = q; side = -side; seen.length -= 2; chk.pop(); }

  function evaluate() {
    let v = 0, rg = 0, bg = 0, ratk = 0, batk = 0;
    for (const s of SQ) {
      const p = board[s]; if (!p) continue;
      if (p > 0) { v += VAL[p] + PST[p][s]; if (p === A || p === E) rg++; if (p >= H && p < P) { ratk += p === R ? 2 : 1; if (p === R || p === H) v += mobility(s, p); } }
      else { v -= VAL[-p] + PST[-p][flip(s)]; if (p === -A || p === -E) bg++; if (p <= -H && p > -P) { batk += p === -R ? 2 : 1; if (p === -R || p === -H) v -= mobility(s, -p); } }
    }
    // Missing guards matter more while the other side still has attackers.
    v -= (4 - rg) * batk * 5; v += (4 - bg) * ratk * 5;
    return side * v + 6;
  }
  function mobility(s, a) {
    let n = 0;
    if (a === R) for (const d of ORTH) { let t = s + d; while (ON[t] && !board[t]) { n++; t += d; } }
    else for (const [leg, x, y] of HORSE) if (ON[s + leg] && !board[s + leg]) n += 4 * (ON[s + x] + ON[s + y]);
    return n;
  }
  // 0 no repeat, 1 draw, 2 good for the side to move (the other side checks for ever), 3 bad for it.
  function repetition(times = 1) {
    let n = 0;
    for (let i = seen.length - 4, back = 1; i >= 0 && back <= quietFor; i -= 2, back++) {
      if (seen[i] !== h1 || seen[i + 1] !== h2) continue;
      if (++n < times) continue;
      let mine = true, theirs = true; // did each side give check on every move since then?
      for (let j = chk.length - 1, k = 0; k < back; j--, k++) if (!chk[j]) { if (k % 2) mine = false; else theirs = false; }
      return theirs && !mine ? 2 : mine && !theirs ? 3 : 1;
    }
    return quietFor >= 120 ? 1 : 0;
  }

  const G = {
    gen, make, unmake, makeNull, unmakeNull, evaluate, inCheck, h1: () => h1, h2: () => h2, noMoves: true, repetition,
    mvv: (m) => { const c = Math.abs(board[(m >> 8) & 255]); return c ? VAL[c] * 16 + 1000 - VAL[Math.abs(board[m & 255])] : 0; },
    canNull: () => { let n = 0; for (const s of SQ) { const p = board[s] * side; if (p >= H && p < P) n++; } return n > 1; },
  };
  const legal = () => gen(false).filter((m) => make(m) && (unmake(), true));
  const show = (m) => ({ m, from: inn(m & 255), to: inn((m >> 8) & 255), take: board[(m >> 8) & 255] ? inn((m >> 8) & 255) : -1 });
  // WXF style: piece, column from the mover's right, direction, then column or distance.
  function name(m) {
    const f = m & 255, t = (m >> 8) & 255, p = Math.abs(board[f]), c = side;
    const file = (s) => (c > 0 ? 9 - col(s) : col(s) + 1), dr = (row(f) - row(t)) * c;
    const twin = SQ.find((s) => s !== f && board[s] === board[f] && col(s) === col(f));
    const L = { [K]: 'K', [A]: 'A', [E]: 'E', [H]: 'H', [R]: 'R', [C]: 'C', [P]: 'P' }[p];
    const head = twin !== undefined && p > E ? ((row(f) - row(twin)) * c < 0 ? '+' : '-') + L : L + file(f);
    make(m);
    const end = inCheck() ? (legal().length ? ' check' : ' wins') : legal().length ? '' : ' wins';
    unmake();
    return head + (dr === 0 ? '=' + file(t) : (dr > 0 ? '+' : '-') + (col(f) === col(t) ? Math.abs(dr) : file(t))) + end;
  }
  function status() {
    if (!legal().length) return { over: true, winner: -side, why: inCheck() ? 'checkmate' : 'no move left' };
    const r = repetition(2);
    if (r === 2) return { over: true, winner: side, why: 'the other side gave check over and over' };
    if (r === 3) return { over: true, winner: -side, why: 'the other side gave check over and over' };
    if (r) return { over: true, winner: 0, why: quietFor >= 120 ? '60 moves each without a capture' : 'the same position three times' };
    if (!SQ.some((s) => Math.abs(board[s]) >= H)) return { over: true, winner: 0, why: 'no attacking pieces left' };
    return { over: false, check: inCheck() };
  }
  load(START);
  return { START, G, load, fen, legal, make, unmake, show, name, status, cols: 9, rows: 10, side: () => side, at: (i) => board[SQ[i]], kingAt: (c) => inn(king[c]) };
}
if (typeof module !== 'undefined') module.exports = XiangqiEngine;
