// Checks cờ ca rô, dominoes and every stored puzzle. Run: node tests/games-rules.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const dir = '../assets/games/';
const Caro = require(dir + 'caro-engine.js'), Domino = require(dir + 'domino-engine.js');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const g = Caro(), put = (s, ...cells) => cells.map(([r, c]) => [r * 15 + c, s]);
const five = [[7, 3], [7, 4], [7, 5], [7, 6], [7, 7]];
g.load(put(1, ...five)); assert.ok(g.line(7 * 15 + 5));
g.load([...put(-1, [7, 2], [7, 8]), ...put(1, ...five)]); assert.ok(!g.line(7 * 15 + 5), 'blocked at both ends');
g.load([...put(-1, [7, 2], [7, 8]), ...put(1, ...five)], false); assert.ok(g.line(7 * 15 + 5), 'free rule');
g.load([...put(-1, [7, 5]), ...put(1, ...[0, 1, 2, 3, 4].map((c) => [7, c]))]); assert.ok(g.line(7 * 15), 'the board edge is not a block');
g.load([...put(-1, [7, 2]), ...put(1, ...five, [7, 8])]); assert.ok(g.line(7 * 15 + 5), 'six in a row');
g.load([...put(1, [7, 4], [7, 5], [7, 6], [7, 7]), ...put(-1, [7, 3])]); assert.strictEqual(g.think(-1, 3) === 7 * 15 + 8 || g.think(-1, 3) === 7 * 15 + 9, true, 'stops a four');
g.load(put(1, [7, 5], [7, 6], [7, 7])); assert.ok(g.chain(1, 3) >= 0, 'open three wins with the move');

console.log('ok  cờ ca rô rules');

const d = Domino();
function round(la, lb) {
  const s = d.deal(rnd); let guard = 0;
  for (;;) {
    const r = d.result(s); if (r) { const all = [...s.hands[0], ...s.hands[1], ...s.stock, ...s.chain.map((c) => c.t)].sort((x, y) => x - y); assert.deepStrictEqual(all, d.TILES.map((_, i) => i)); return r; }
    assert.ok(guard++ < 200);
    let o = d.legal(s); while (!o.length && s.stock.length) { d.draw(s); o = d.legal(s); }
    if (!o.length) { d.pass(s); continue; }
    d.play(s, ...d.think(s, s.turn ? lb : la, rnd));
    for (let i = 1; i < s.chain.length; i++) { const v = (c, side) => d.TILES[c.t][side ^ (c.flip ? 1 : 0)]; assert.strictEqual(v(s.chain[i - 1], 1), v(s.chain[i], 0), 'numbers touch'); }
    assert.strictEqual(s.ends[0], d.TILES[s.chain[0].t][s.chain[0].flip ? 1 : 0]);
  }
}
const pts = (a, b, n) => { let x = 0, y = 0; for (let i = 0; i < n; i++) { const r = round(a, b); if (r.winner === 0) x += r.points; if (r.winner === 1) y += r.points; } return [x, y]; };
const [p2, p1] = pts(2, 1, 400), [p3, q2] = pts(3, 2, 200);
console.log(`ok  dominoes; points medium ${p2} easy ${p1}, hard ${p3} medium ${q2}`);
assert.ok(p2 > p1 && p3 > q2);

if (fs.existsSync(path.join(__dirname, dir, 'puzzles.js'))) {
  const Search = require(dir + 'search.js'), PZ = require(dir + 'puzzles.js');
  for (const [kind, make] of [['chess', require(dir + 'chess-engine.js')], ['xiangqi', require(dir + 'xiangqi-engine.js')]]) {
    const e = make(), s = Search(e.G);
    for (const [fen, n] of PZ[kind]) { e.load(fen); assert.strictEqual(s.forcedWins(n).length, 1, kind + ' ' + fen); assert.strictEqual(s.forcedWins(n - 1).length, 0, kind + ' faster win ' + fen); }
    console.log(`ok  ${PZ[kind].length} ${kind} puzzles, each with one first move`);
  }
  for (const [me, op, n] of PZ.caro) { g.load([...me.map((i) => [i, 1]), ...op.map((i) => [i, -1])]); assert.ok(g.chain(1, n) >= 0); assert.ok(g.chain(1, n - 1) < 0); assert.ok(!g.wins(1).length); }
  console.log(`ok  ${PZ.caro.length} cờ ca rô puzzles`);
}
