// Plays the cờ ca rô levels against each other. Run: node tests/games-strength.js [stronger] [weaker] [games]
const assert = require('assert'), g = require('../assets/games/caro-engine.js')();
const [a, b, n] = process.argv.slice(2).map(Number).concat([2, 1, 20].slice(process.argv.length - 2));
let seed = 7 * a + b; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let win = 0, loss = 0;
for (let k = 0; k < n; k++) {
  g.load([[112 + (k % 3) - 1 + 15 * ((k >> 1) % 3), 1]]);
  const lv = k % 2 ? { 1: a, '-1': b } : { 1: b, '-1': a };
  for (let i = 0, s = -1; i < 120; i++, s = -s) {
    const m = g.think(s, lv[s], { ms: 150, random: rnd });
    assert.ok(!g.at(m)); g.play(m, s);
    if (g.line(m)) { if (lv[s] === a) win++; else loss++; break; }
  }
}
console.log(`level ${a} beat level ${b} ${win} to ${loss}, ${n - win - loss} drawn`);
assert.ok(win > loss);
