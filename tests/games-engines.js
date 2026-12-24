// Checks the rules engines against published move counts (perft) and some known positions.
// Run: node tests/games-engines.js
const assert = require('assert');
const dir = '../assets/games/';
const Search = require(dir + 'search.js'), Chess = require(dir + 'chess-engine.js'), Xiangqi = require(dir + 'xiangqi-engine.js');
const perft = (e, d) => { if (!d) return 1; let n = 0; for (const m of e.G.gen(false)) if (e.make(m)) { n += perft(e, d - 1); e.unmake(); } return n; };
const counts = (e, fen, list) => { e.load(fen); const f0 = e.fen(), h0 = e.G.h1(); list.forEach((n, i) => assert.strictEqual(perft(e, i + 1), n, `${fen} depth ${i + 1}`)); assert.strictEqual(e.fen(), f0); assert.strictEqual(e.G.h1(), h0); };

const c = Chess();
counts(c, c.START, [20, 400, 8902, 197281]);
counts(c, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]);
counts(c, '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]);
counts(c, 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]);
counts(c, 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]);
const x = Xiangqi();
counts(x, x.START, [44, 1920, 79666]);
console.log('ok  move counts match for chess (5 positions) and xiangqi');

// Hashes stay in step with the position through random play.
for (const make of [Chess, Xiangqi]) {
  const e = make(), f = make();
  for (let g = 0; g < 20; g++) {
    e.load(e.START);
    for (let i = 0; i < 80 && !e.status().over; i++) { const l = e.legal(); e.make(l[(g * 31 + i * 17) % l.length]); }
    f.load(e.fen());
    assert.strictEqual(e.G.h1(), f.G.h1(), 'hash drift ' + e.fen()); assert.strictEqual(e.G.h2(), f.G.h2());
  }
}
console.log('ok  position hashes');

// Endings.
const st = (e, fen) => { e.load(fen); return e.status(); };
assert.deepStrictEqual(st(c, 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'), { over: true, winner: -1, why: 'checkmate' });
assert.strictEqual(st(c, '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').why, 'stalemate');
assert.strictEqual(st(c, '8/8/4k3/8/8/3KN3/8/8 w - - 0 1').why, 'not enough pieces to win');
c.load(c.START);
for (let i = 0; i < 2; i++) for (const s of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) c.make(c.legal().find((m) => c.name(m) === s));
assert.strictEqual(c.status().why, 'the same position three times');
// Two generals may not face each other.
x.load('3k5/9/9/9/9/9/9/9/9/4K4 w');
assert.ok(!x.legal().some((m) => x.show(m).to === 9 * 9 + 3), 'flying general');
// Checking for ever loses in xiangqi.
x.load('4k4/9/9/9/9/9/9/9/4p4/R2K5 w');
const go = (from, to) => { const m = x.legal().find((k) => { const s = x.show(k); return s.from === from && s.to === to; }); assert.ok(m, from + '>' + to); x.make(m); };
go(81, 0); let guard = 0;
while (!x.status().over && guard++ < 6) { go(4, 13); if (x.status().over) break; go(0, 9); if (x.status().over) break; go(13, 4); if (x.status().over) break; go(9, 0); }
assert.strictEqual(x.status().winner, -1, 'perpetual check loses');
console.log('ok  endings and repetition');

// The search finds forced wins and does not hang pieces.
const cs = Search(c.G), xs = Search(x.G);
c.load('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
assert.strictEqual(c.name(cs.think({ ms: 1000 }).move), 'Rd8#');
c.load('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
assert.strictEqual(c.name(cs.think({ ms: 1000 }).move), 'Qxf7#');
c.load('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
assert.strictEqual(c.name(cs.think({ ms: 500 }).move), 'exd5');
x.load(x.START); const r = xs.think({ ms: 1500 }); assert.ok(r.move && Math.abs(r.score) < 200);
console.log('ok  search (xiangqi opening depth ' + r.depth + ', ' + r.nodes + ' nodes)');
c.load(c.START); const q = cs.think({ ms: 1500 }); console.log('    chess opening ' + c.name(q.move) + ' depth ' + q.depth + ', ' + q.nodes + ' nodes');
