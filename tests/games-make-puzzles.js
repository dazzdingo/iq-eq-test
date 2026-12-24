// Finds puzzles in computer self-play and writes assets/games/puzzles.js.
// Run: node tests/games-make-puzzles.js part <kind> <seed> <seconds> <out.json>, then: ... join <files>
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../assets/games/');
const [mode, ...args] = process.argv.slice(2);
if (mode === 'join') {
  const all = { chess: [], xiangqi: [], caro: [] };
  for (const f of args) { const p = JSON.parse(fs.readFileSync(f)); all[p.kind].push(...p.list); }
  for (const k of Object.keys(all)) { const seen = new Set(); all[k] = all[k].filter((x) => { const id = JSON.stringify(x); return !seen.has(id) && seen.add(id); }); }
  // Mostly two-move wins with a longer one mixed in.
  const mix = (l, n, key) => { const two = l.filter((x) => x[key] === Math.min(...l.map((y) => y[key]))), more = l.filter((x) => !two.includes(x)); const out = []; while (out.length < n && (two.length || more.length)) out.push((out.length % 3 === 2 && more.length ? more : two.length ? two : more).shift()); return out; };
  const out = { chess: mix(all.chess, 60, 1), xiangqi: mix(all.xiangqi, 60, 1), caro: mix(all.caro, 60, 2) };
  fs.writeFileSync(dir + 'puzzles.js', `// Puzzles found by tests/games-make-puzzles.js and checked by tests/games-rules.js.\n// chess and xiangqi: [position, moves to mate], one correct first move. caro: [your stones, theirs, longest chain of moves].\nconst PUZZLES = ${JSON.stringify(out).replace(/\],\[/g, '],\n[')};\nif (typeof module !== 'undefined') module.exports = PUZZLES;\n`);
  console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
} else {
  const [kind, seed0, secs, file] = args; let seed = +seed0 * 7919 + 13;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, end = Date.now() + secs * 1000, list = [];
  if (kind === 'caro') {
    const g = require(dir + 'caro-engine.js')();
    while (Date.now() < end) {
      g.load([[112, 1]]); let s = -1;
      for (let i = 0; i < 60 && Date.now() < end; i++, s = -s) {
        if (i > 8 && !g.wins(s).length && !g.wins(-s).length && g.chain(s, 3, 200) < 0) {
          const n = [4, 5].find((k) => g.chain(s, k, 400) >= 0);
          if (n) { const st = g.moves(), me = st.filter((x) => x[1] === s).map((x) => x[0]), op = st.filter((x) => x[1] === -s).map((x) => x[0]); list.push([me, op, n]); break; }
        }
        const m = g.think(s, 2, { ms: 60, random: rnd }), alt = g.near(1);
        const mv = rnd() < 0.25 && !g.wins(-s).length ? alt[Math.floor(rnd() * alt.length)] : m;
        g.play(mv, s); if (g.line(mv)) break;
      }
    }
  } else {
    const e = require(dir + kind + '-engine.js')(), s = require(dir + 'search.js')(e.G);
    while (Date.now() < end) {
      e.load(e.START); let last = -99;
      for (let i = 0; i < 140 && Date.now() < end; i++) {
        if (e.status().over) break;
        const look = i > 14 ? s.think({ ms: 60, depth: 5 }) : null;
        if (look && look.score > s.MATE - 8 && i - last > 12) {
          const n = (s.MATE - look.score + 1) >> 1;
          if ((n === 2 || n === 3) && !s.forcedWins(n - 1).length && s.forcedWins(n).length === 1) { list.push([e.fen(), n]); last = i; }
        }
        e.make(s.casual({ depth: 2, blur: i < 10 ? 120 : 90, ms: 60, random: rnd }).move);
      }
    }
  }
  fs.writeFileSync(file, JSON.stringify({ kind, list })); console.log(kind, list.length);
}
