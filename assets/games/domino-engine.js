// Two-hand draw dominoes with a double-six set. A tile is [low, high]; ids run 0-27.
function DominoEngine() {
  const TILES = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) TILES.push([a, b]);
  const pips = (t) => TILES[t][0] + TILES[t][1], sum = (h) => h.reduce((n, t) => n + pips(t), 0);
  const shuffle = (a, random = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // chain holds {t, flip}: read left to right, flip means the high number comes first.
  function deal(random = Math.random, first = -1) {
    const d = shuffle(TILES.map((_, i) => i), random);
    const s = { hands: [d.slice(0, 7), d.slice(7, 14)], stock: d.slice(14), chain: [], ends: [-1, -1], turn: 0, lacks: [new Set(), new Set()], passes: 0, log: [] };
    if (first >= 0) s.turn = first;
    else { // the highest double starts, or the heaviest tile when nobody has a double
      const rank = (t) => (TILES[t][0] === TILES[t][1] ? 100 + TILES[t][0] : pips(t));
      const best = s.hands.map((h) => Math.max(...h.map(rank)));
      s.turn = best[0] > best[1] ? 0 : 1;
      s.mustOpen = s.hands[s.turn].find((t) => rank(t) === best[s.turn]);
    }
    return s;
  }
  // Legal plays for a hand: [tile, end], end 0 left, 1 right.
  function plays(hand, ends) {
    if (ends[0] < 0) return hand.map((t) => [t, 1]);
    const out = [];
    for (const t of hand) { const [a, b] = TILES[t]; if (a === ends[0] || b === ends[0]) out.push([t, 0]); if ((a === ends[1] || b === ends[1]) && ends[0] !== ends[1]) out.push([t, 1]); }
    return out;
  }
  const legal = (s) => { const p = plays(s.hands[s.turn], s.ends); return s.mustOpen !== undefined && !s.chain.length ? p.filter((x) => x[0] === s.mustOpen) : p; };
  function nextEnds(ends, t, end) {
    const [a, b] = TILES[t];
    if (ends[0] < 0) return [a, b];
    const v = a === ends[end] ? b : a;
    return end ? [ends[0], v] : [v, ends[1]];
  }
  function play(s, t, end) {
    const h = s.hands[s.turn]; h.splice(h.indexOf(t), 1);
    const [a] = TILES[t];
    if (!s.chain.length) s.chain.push({ t, flip: false });
    else if (end) s.chain.push({ t, flip: a !== s.ends[1] });
    else s.chain.unshift({ t, flip: a === s.ends[0] });
    s.ends = nextEnds(s.ends, t, end); s.passes = 0; s.log.push([s.turn, t]); s.turn = 1 - s.turn;
  }
  function draw(s) { // the drawer had neither number at this moment
    s.lacks[s.turn].add(s.ends[0]).add(s.ends[1]);
    const t = s.stock.pop(); s.hands[s.turn].push(t);
    // The new tile is unknown to the other side, so only certain knowledge stays: what was lacking before it.
    s.fresh = s.fresh || [0, 0]; s.fresh[s.turn]++;
    return t;
  }
  function pass(s) { s.lacks[s.turn] = new Set([...s.lacks[s.turn], s.ends[0], s.ends[1]]); if (s.fresh) s.fresh[s.turn] = 0; s.passes++; s.turn = 1 - s.turn; }
  function result(s) {
    for (const p of [0, 1]) if (!s.hands[p].length) return { winner: p, points: sum(s.hands[1 - p]), why: 'out' };
    const stuck = !plays(s.hands[0], s.ends).length && !plays(s.hands[1], s.ends).length && s.chain.length;
    if (stuck && !s.stock.length) { const [a, b] = s.hands.map(sum); return { winner: a === b ? -1 : a < b ? 0 : 1, points: Math.abs(a - b), why: 'blocked' }; }
    return null;
  }

  // Simple good play: shed weight and keep numbers you can answer.
  function sensible(hand, ends, options) {
    let best = null, top = -1e9;
    for (const [t, e] of options) {
      const left = hand.filter((x) => x !== t), n = nextEnds(ends, t, e);
      const cover = left.filter((x) => TILES[x].some((v) => v === n[0] || v === n[1])).length;
      const v = pips(t) + cover * 3 + (TILES[t][0] === TILES[t][1] ? 4 : 0);
      if (v > top) { top = v; best = [t, e]; }
    }
    return best;
  }
  // The computer sees only its own hand, the table and what the other side could not play.
  function think(s, level, random = Math.random) {
    const me = s.turn, options = legal(s);
    if (options.length < 2) return options[0];
    if (level === 1) return options[Math.floor(random() * options.length)];
    if (level === 2) return sensible(s.hands[me], s.ends, options);
    const seen = new Set([...s.hands[me], ...s.chain.map((c) => c.t)]), hidden = TILES.map((_, i) => i).filter((t) => !seen.has(t));
    const n = s.hands[1 - me].length, fresh = (s.fresh && s.fresh[1 - me]) || 0, lacks = s.lacks[1 - me];
    const totals = options.map(() => 0), rounds = 160;
    for (let r = 0; r < rounds; r++) {
      const pool = shuffle(hidden.slice(), random);
      // Tiles held since the last failed turn cannot contain the missing numbers.
      const old = pool.filter((t) => !TILES[t].some((v) => lacks.has(v))).slice(0, Math.max(0, n - fresh)), rest = pool.filter((t) => !old.includes(t));
      const hand = old.concat(rest.splice(0, n - old.length));
      options.forEach(([t, e], i) => { totals[i] += playout(s.hands[me], hand, rest, s.ends, t, e); });
    }
    return options[totals.indexOf(Math.max(...totals))];
  }
  function playout(mine, theirs, stock, ends, t, e) {
    const h = [mine.filter((x) => x !== t), theirs.slice()], pile = stock.slice();
    ends = nextEnds(ends, t, e); let turn = 1, stuck = 0;
    while (h[0].length && h[1].length && stuck < 2) {
      let o = plays(h[turn], ends);
      while (!o.length && pile.length) { h[turn].push(pile.pop()); o = plays(h[turn], ends); }
      if (!o.length) stuck++;
      else { stuck = 0; const m = sensible(h[turn], ends, o); h[turn] = h[turn].filter((x) => x !== m[0]); ends = nextEnds(ends, m[0], m[1]); }
      turn = 1 - turn;
    }
    return sum(h[1]) - sum(h[0]) + (h[0].length ? 0 : 15) - (h[1].length ? 0 : 15);
  }
  // How many tiles with this number the player at `me` has not seen yet.
  const unseen = (s, me, v) => 7 - [...s.hands[me], ...s.chain.map((c) => c.t)].filter((t) => TILES[t].includes(v)).length;
  return { TILES, pips, sum, deal, legal, plays, play, draw, pass, result, think, unseen, shuffle };
}
if (typeof module !== 'undefined') module.exports = DominoEngine;
