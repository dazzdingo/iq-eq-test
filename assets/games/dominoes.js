// Dominoes for two people on one device, or against the computer.
(() => {
  const { $, esc } = Site, { GAMES, table, toggle, choice, wait } = Kit;
  const SPOTS = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]];
  const half = (n, y) => SPOTS[n].map(([c, r]) => `<circle cx="${22 + c * 28}" cy="${y + 22 + r * 28}" r="8.5"/>`).join('');
  // An upright tile, 100 x 200, with a on top.
  const face = (a, b) => `<rect x="3" y="3" width="94" height="194" rx="16"/><path d="M16 100H84"/>${half(a, 0)}${half(b, 100)}`;
  const tile = (a, b, cls = '') => `<svg class="dom ${cls}" viewBox="0 0 100 200" aria-hidden="true">${face(a, b)}</svg>`;

  // Lays the chain out in rows that snake back and forth. Units: half a tile is 1.
  function layout(chain, TILES, width) {
    const out = [], links = []; let x = 0, row = 0, dir = 1;
    for (const c of chain) {
      const [lo, hi] = TILES[c.t], [a, b] = c.flip ? [hi, lo] : [lo, hi], dbl = a === b, len = dbl ? 1 : 2;
      if (x + len > width) { links.push([row, dir]); row++; dir = -dir; x = 0; }
      const left = dir > 0 ? x : width - x - len;
      out.push({ t: c.t, a, b, dbl, left, row, dir, len }); x += len;
    }
    return { out, links, rows: row + 1 };
  }

  GAMES.domino = { title: 'Dominoes', open(host) {
    const E = DominoEngine(); let cfg = null, s = null, scores = [0, 0], token = 0, sel = -1, view = 0, shown = true, busy = false, note = '', asked = false, coach = false, quiz = null, alive = true, fresh = -1;
    Kit.onLeave(() => { alive = false; });
    const ui = table(host, {
      key: 'domino', title: 'Dominoes', wide: true, two: true, solo: 'Me and the computer', levels: true,
      intro: 'A game with some luck, so either of you can win. Trains counting and working out what the other person is holding.',
      leads: ['Both start at 0 points.', 'This player starts with 15 points.', 'This player starts with 30 points.', 'This player starts with 45 points.'],
      help: ['Match a tile to either open end of the line. If you can’t, draw until you can.', 'The first to run out of tiles wins the round and scores the dots left in the other hand. If nobody can play, the lighter hand wins the difference.', 'Watch when the other player draws. It tells you which numbers they don’t have.', 'Two players share one screen. Tiles stay hidden until the right person taps the button.'],
      extra: (v) => `${choice('goal', 'Play to', [[50, '50 points'], [100, '100 points']], v.goal || 50)}<div class="for-one">${toggle('coach', 'Ask me to count hidden tiles once a round', v.coach !== undefined || !Kit.data.set.domino)}</div>`,
      reset() { s = null; blank(); },
      begin(c) { cfg = c; scores = [0, 0]; if (cfg.lead) scores[cfg.lead > 0 ? 1 : 0] = Math.abs(cfg.lead) * 15; coach = !cfg.two && cfg.coach === 'on'; deal(-1); },
    });
    ui.stage.classList.add('domino');
    function blank() { ui.stage.innerHTML = `<div class="felt idle"><div class="fan">${[[6, 6], [5, 3], [4, 1], [6, 2], [0, 5]].map(([a, b], i) => `<span style="--i:${i - 2}">${tile(a, b)}</span>`).join('')}</div></div>`; }
    function deal(first) { token++; s = E.deal(Math.random, first); sel = -1; note = ''; asked = false; quiz = null; busy = false; fresh = -1; view = s.turn; shown = !cfg.two; if (!cfg.two) view = 0; step(); }
    const name = (p) => esc(cfg.names[p]);

    async function step() {
      const r = E.result(s); if (r) return roundOver(r);
      const t = token;
      if (cfg.two) {
        if (view !== s.turn || !shown) {
          shown = false; view = s.turn; panel();
          await Kit.pass(ui.stage, cfg.names[s.turn], `${note ? note + ' ' : ''}The other player looks away.`, 'Show my tiles');
          if (!alive || t !== token) return; shown = true;
        }
        note = ''; draw(); return panel();
      }
      if (s.turn === 0) {
        if (coach && !asked && s.chain.length >= 7 && s.hands[0].length > 1) { asked = true; const v = s.ends[0]; quiz = { v, answer: E.unseen(s, 0, v) }; }
        draw(); return panel();
      }
      busy = true; draw(); panel(); await wait(650); if (!alive || t !== token) return;
      let o = E.legal(s), drew = 0;
      while (!o.length && s.stock.length) { E.draw(s); drew++; o = E.legal(s); }
      if (drew) { note = `The computer drew ${drew}.`; draw(); panel(); await wait(650); if (!alive || t !== token) return; }
      busy = false;
      if (!o.length) { E.pass(s); note = `${note} The computer passed.`; } else { const m = E.think(s, cfg.level); fresh = m[0]; E.play(s, ...m); }
      step();
    }
    function put(t, end) { note = ''; quiz = null; sel = -1; fresh = t; E.play(s, t, end); if (cfg.two) shown = false; step(); }
    function pick(t) {
      if (busy || s.turn !== view) return;
      const o = E.legal(s).filter((m) => m[0] === t); if (!o.length) return;
      if (o.length === 1) return put(...o[0]);
      sel = sel === t ? -1 : t; draw();
    }
    function draw() {
      const w = ui.stage.clientWidth < 560 ? 11 : 19, L = layout(s.chain, E.TILES, w), H = Math.max(L.rows * 2.5 + 0.6, 5), k = 50;
      const y = (r) => (r * 2.5 + 1.3 + (H - L.rows * 2.5 - 0.6) / 2) * k, open = E.legal(s), mine = s.turn === view && !busy;
      const tiles = L.out.map((c) => {
        const cx = (c.left + c.len / 2 + 0.6) * k, cy = y(c.row), rot = c.dbl ? 0 : c.dir > 0 ? -90 : 90;
        return `<g class="dom${c.t === fresh ? ' new' : ''}" transform="translate(${cx} ${cy})"><g transform="rotate(${rot}) scale(.5) translate(-50 -100)">${face(c.a, c.b)}</g></g>`;
      }).join('');
      const links = L.links.map(([r, d]) => { const x = d > 0 ? (w + 0.75) * k : 0.45 * k; return `<path class="link" d="M${x} ${y(r)}V${y(r + 1)}"/>`; }).join('');
      const hand = s.hands[view], other = s.hands[1 - view].length;
      ui.stage.innerHTML = `<div class="felt"><div class="foe" role="img" aria-label="${name(1 - view)} holds ${other} tiles">${'<i></i>'.repeat(other)}</div>
        <svg class="line" viewBox="0 0 ${(w + 1.2) * k} ${H * k}" role="img" aria-label="${s.chain.length ? `Table: ${L.out.map((c) => c.a + '-' + c.b).join(', ')}` : 'The table is empty'}">${links}${tiles}</svg>
        <div class="ends">${sel >= 0 ? `<button class="go" data-end="0">Play at the ${s.ends[0]} end</button><button class="go" data-end="1">Play at the ${s.ends[1]} end</button>` : s.chain.length ? `<p>Open ends: <b>${s.ends[0]}</b> and <b>${s.ends[1]}</b></p>` : '<p>The table is empty</p>'}</div>
        <div class="hand" role="group" aria-label="Your tiles">${hand.map((t) => { const ok = mine && open.some((m) => m[0] === t); return `<button data-t="${t}" class="${ok ? 'ok' : ''}${t === sel ? ' sel' : ''}" aria-label="${E.TILES[t].join(' and ')}${ok ? '' : ', can’t be played now'}"${ok ? '' : ' aria-disabled="true"'}>${tile(...E.TILES[t])}</button>`; }).join('')}</div></div>`;
      ui.stage.querySelector('.hand').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) pick(+b.dataset.t); };
      ui.stage.querySelector('.ends').onclick = (e) => { const b = e.target.closest('[data-end]'); if (b) put(sel, +b.dataset.end); };
    }
    function board() { return `<ul class="seats">${[0, 1].map((p) => `<li${s && s.turn === p ? ' class="on"' : ''}><b>${name(p)}</b><span>${s ? `${s.hands[p].length} tiles` : ''}</span><em>${scores[p]}</em></li>`).join('')}</ul><p class="tip">First to ${cfg.goal} points. ${s.stock.length} tiles left to draw.</p>`; }
    function panel() {
      const mine = s.turn === view && !busy && shown, stuck = mine && !E.legal(s).length;
      ui.side.innerHTML = `${board()}<p class="now" role="status">${note ? `${note} ` : ''}${busy ? 'The computer is thinking…' : !shown ? '' : cfg.two ? `${name(view)}, your turn.` : 'Your turn.'}${stuck ? ' Nothing fits.' : ''}</p>
        ${quiz ? `<div class="coach"><b>Quick count</b><p>There are seven tiles with a ${quiz.v}. How many can’t you see, because they are in the other hand or not drawn yet?</p><div class="nums">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button data-q="${n}">${n}</button>`).join('')}</div></div>` : ''}
        <div class="acts">${stuck ? (s.stock.length ? '<button class="go" id="draw">Draw a tile</button>' : '<button class="go" id="skip">Pass</button>') : ''}<button class="alt" id="quit">End game</button></div>`;
      if ($('draw')) $('draw').onclick = () => { E.draw(s); draw(); panel(); };
      if ($('skip')) $('skip').onclick = () => { note = `${name(view)} passed.`; E.pass(s); if (cfg.two) shown = false; step(); };
      $('quit').onclick = () => { token++; cfg = null; s = null; blank(); ui.setup(); };
      ui.side.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { const ok = +b.dataset.q === quiz.answer; note = ok ? `Right, ${quiz.answer}.` : `It was ${quiz.answer}. Count the ${quiz.v}s on the table and in your hand, then take that from seven.`; quiz = null; panel(); }; });
    }
    function roundOver(r) {
      token++; if (r.winner >= 0) scores[r.winner] += r.points;
      const done = scores.some((x) => x >= +cfg.goal), title = r.winner < 0 ? 'Nobody wins this round' : cfg.two ? `${name(r.winner)} wins the round` : r.winner ? 'The computer wins the round' : 'You win the round';
      fresh = -1;
      const left = [0, 1].map((p) => `<div><b>${name(p)}</b><div class="hand small">${s.hands[p].length ? s.hands[p].map((t) => tile(...E.TILES[t])).join('') : '<span>No tiles left</span>'}</div></div>`).join('');
      view = 0; draw(); ui.stage.querySelector('.hand').remove(); ui.stage.querySelector('.foe').remove(); ui.stage.querySelector('.ends').innerHTML = `<div class="left">${left}</div>`;
      const why = `<p>${r.why === 'blocked' ? 'Nobody can play, so the lighter hand wins.' : ''} ${r.points} points.</p>`;
      if (done) { const w = scores[0] > scores[1] ? 0 : 1; return ui.finish(w, cfg.two ? `${name(w)} wins ${Math.max(...scores)} to ${Math.min(...scores)}` : w ? `The computer wins ${scores[1]} to ${scores[0]}` : `You win ${scores[0]} to ${scores[1]}`, why); }
      ui.side.innerHTML = `<div class="over" role="status"><h2>${title}</h2>${why}</div>${board()}<div class="acts"><button class="go" id="next">Next round</button></div>`;
      $('next').onclick = () => deal(r.winner < 0 ? -1 : r.winner);
    }
    blank(); ui.setup();
  } };
  Kit.domino = tile;
})();
