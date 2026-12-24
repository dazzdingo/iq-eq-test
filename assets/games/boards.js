// Chess, xiangqi and cờ ca rô: playing together, against the computer, and the puzzle of the day.
(() => {
  const { $, esc, calm } = Site, { GAMES, board, brain, table, choice, toggle, wait } = Kit;

  // ---- piece drawings
  const BASE = '<path d="M27 80H73L78 91H22Z"/>';
  const MAN = {
    1: `<path d="M38 80C41 66 46 60 45 48H55C54 60 59 66 62 80Z"/><circle cx="50" cy="38" r="13.5"/>${BASE}`,
    2: `<path d="M33 80C32 65 47 61 48 48C41 53 36 59 29 57C22 55 21 47 25 42L38 27L39 14L51 22C72 27 77 52 69 80Z"/><circle class="dot" cx="43.5" cy="34" r="3.2"/><path class="cut" d="M56 30C65 37 67 52 64 68"/>${BASE}`,
    3: `<path d="M50 19C65 31 69 43 61 54L57 59L62 80H38L43 59L39 54C31 43 35 31 50 19Z"/><circle cx="50" cy="15" r="5.5"/><path class="cut" d="M50 32V48M42 40H58"/>${BASE}`,
    4: '<path d="M28 20H39V28H45V20H55V28H61V20H72V39L65 45V69L71 80H29L35 69V45L28 39Z"/><path class="cut" d="M35 47H65M35 67H65"/>' + BASE,
    5: '<path d="M22 32L36 55L36 25L47 52L50 20L53 52L64 25L64 55L78 32L68 68L72 80H28L32 68Z"/><circle cx="21" cy="29" r="5"/><circle cx="36" cy="21" r="5"/><circle cx="50" cy="16" r="5"/><circle cx="64" cy="21" r="5"/><circle cx="79" cy="29" r="5"/><path class="cut" d="M33 69H67"/>' + BASE,
    6: '<path d="M46 9H54V17H62V25H54V37H46V25H38V17H46Z"/><path d="M31 80L33 68C16 56 22 36 38 36C45 36 50 42 50 47C50 42 55 36 62 36C78 36 84 56 67 68L69 80Z"/><path class="cut" d="M34 69H66M50 47V68"/>' + BASE,
  };
  const chessman = (p) => `<svg class="man ${p > 0 ? 'w' : 'b'}" viewBox="0 0 100 100" aria-hidden="true">${MAN[Math.abs(p)]}</svg>`;
  const HAN = { 1: '帥', 2: '仕', 3: '相', 4: '傌', 5: '俥', 6: '炮', 7: '兵', '-1': '將', '-2': '士', '-3': '象', '-4': '馬', '-5': '車', '-6': '砲', '-7': '卒' };
  const disc = (p) => `<svg class="disc ${p > 0 ? 'w' : 'b'}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="44" class="edge"/><circle cx="50" cy="49" r="44"/><circle cx="50" cy="49" r="37" class="ring"/><text x="50" y="50">${HAN[p]}</text></svg>`;

  // ---- board drawings, 100 units per square
  let chessArt = '';
  for (let i = 0; i < 64; i++) chessArt += `<path class="${((i >> 3) + i) % 2 ? 'dk' : 'lt'}" d="M${(i % 8) * 100} ${(i >> 3) * 100}h100v100h-100z"/>`;
  chessArt += [...'abcdefgh'].map((c, i) => `<text class="co ${i % 2 ? 'on-lt' : 'on-dk'}" x="${i * 100 + 92}" y="792" text-anchor="end">${c}</text><text class="co ${i % 2 ? 'on-dk' : 'on-lt'}" x="8" y="${i * 100 + 24}">${8 - i}</text>`).join('');
  let xqArt = '<path class="wood" d="M0 0H900V1000H0Z"/><path class="river" d="M50 450H850V550H50Z"/>', lines = '';
  for (let r = 0; r < 10; r++) lines += `M50 ${r * 100 + 50}H850`;
  for (let c = 0; c < 9; c++) lines += c % 8 ? `M${c * 100 + 50} 50V450M${c * 100 + 50} 550V950` : `M${c * 100 + 50} 50V950`;
  lines += 'M350 50L550 250M550 50L350 250M350 750L550 950M550 750L350 950';
  for (const [r, c] of [[2, 1], [2, 7], [7, 1], [7, 7], ...[0, 2, 4, 6, 8].flatMap((x) => [[3, x], [6, x]])]) for (const [y, x] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) if (c + x * 0.5 > 0 && c + x * 0.5 < 8) lines += `M${c * 100 + 50 + x * 9} ${r * 100 + 50 + y * 25}v${-y * 16}h${x * 16}`;
  xqArt += `<path class="ln" d="${lines}"/><path class="ln fat" d="M36 36H864V964H36Z"/><text class="rv" x="250" y="503">楚 河</text><text class="rv" x="650" y="503">漢 界</text>`;

  const SPECS = {
    chess: {
      make: ChessEngine, art: chessArt, man: chessman, title: 'Chess', sides: ['White', 'Black'],
      names: ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], worth: [0, 1, 3, 3, 5, 9, 0],
      square: (i) => 'abcdefgh'[i % 8] + (8 - (i >> 3)),
      // squares taken off the stronger player's side, as White and as Black
      off: [[], [57], [56], [59]], offBlack: [[], [1], [0], [3]],
      leads: ['Both sides start with all their pieces.', 'The other player starts without a knight.', 'The other player starts without a rook.', 'The other player starts without the queen.'],
      help: ['Tap a piece, then tap a marked square.', 'Win by attacking the king so that it can’t escape.', 'In a two-player game you take turns on the same screen, and colors swap every game.', 'With the coach on, you’re told when a move gives something away, and you can take it back.'],
      intro: 'Trains planning: before each move, ask what your partner wants to do next.',
    },
    xiangqi: {
      make: XiangqiEngine, art: xqArt, man: disc, title: 'Chinese chess', sides: ['Red', 'Black'],
      names: ['', 'general', 'advisor', 'elephant', 'horse', 'chariot', 'cannon', 'soldier'], worth: [0, 0, 1, 1, 3, 6, 3, 1],
      square: (i) => `column ${i % 9 + 1}, row ${(i / 9 | 0) + 1}`,
      off: [[], [82], [81], [81, 82]], offBlack: [[], [7], [8], [7, 8]],
      leads: ['Both sides start with all their pieces.', 'The other player starts without a horse.', 'The other player starts without a chariot.', 'The other player starts without a chariot and a horse.'],
      help: ['Cờ tướng, or xiangqi. Tap a piece, then tap a marked point.', 'Win by trapping the general. A player with no legal move loses.', 'The horse can be blocked, the cannon needs a piece to jump over when it captures, and the two generals may never face each other on an open column.', 'Giving check over and over to repeat the position loses the game.'],
      intro: 'Trains planning and spotting threats across the whole board.',
    },
  };

  function strip(fen, squares, cols) { // removes pieces from a start position
    const parts = fen.split(' '), rows = parts[0].split('/').map((r) => r.replace(/\d/g, (n) => ' '.repeat(+n)).split(''));
    for (const s of squares) rows[(s / cols) | 0][s % cols] = ' ';
    parts[0] = rows.map((r) => r.join('').replace(/ +/g, (g) => g.length)).join('/');
    if (cols === 8 && parts[2]) { // no castling with a rook that isn't there
      const gone = { 56: 'Q', 63: 'K', 0: 'q', 7: 'k' }; for (const s of squares) if (gone[s]) parts[2] = parts[2].replace(gone[s], '');
      parts[2] = parts[2] || '-';
    }
    return parts.join(' ');
  }

  function openBoard(kind, host, option) {
    const S = SPECS[kind], E = S.make(), cols = E.cols;
    let ui, ask, brd, token = 0, start = E.START, list = [], sel = -1, targets = [], last = null, over = false, busy = false, names = ['', ''], cfg = null, mine = 0, log = [], before = null, coach = false, tip = null, puzzle = null;
    let alive = true; Kit.onLeave(() => { alive = false; });
    const seatOf = (side) => (cfg.game % 2 ? (side > 0 ? 1 : 0) : side > 0 ? 0 : 1); // which player has this color
    const colorOf = (side) => S.sides[side > 0 ? 0 : 1];

    ui = table(host, {
      key: kind, title: S.title, intro: S.intro, two: true, solo: 'Me and the computer', levels: true, leads: S.leads, help: S.help,
      extra: (s) => `<div class="for-one">${choice('color', 'You play', [['0', S.sides[0]], ['1', S.sides[1]], ['x', 'Take turns']], s.color ?? 'x')}${toggle('coach', 'Coach: tell me when a move gives something away', s.coach !== undefined || !Kit.data.set[kind] ? true : false)}</div>
        <div class="for-two">${toggle('turn', 'Turn the board for each player', !!s.turn)}</div>`,
      preview(v, two) { if (cfg && !over) return; const lead = two ? +v.get('lead') * +v.get('who') : 0; E.load(handicap(lead, Kit.data.seat[kind] || 0)); last = null; sel = -1; targets = []; paint(); },
      reset() { over = true; token++; },
      begin(c) {
        cfg = c; token++; puzzle = null; over = false; list = []; log = []; last = null; sel = -1; targets = []; busy = false; tip = null; before = null;
        start = handicap(cfg.lead, cfg.game); E.load(start);
        mine = cfg.two ? 0 : cfg.color === '0' ? 1 : cfg.color === '1' ? -1 : cfg.game % 2 ? -1 : 1;
        if (!cfg.two) cfg.game = mine > 0 ? 0 : 1;
        coach = !cfg.two && cfg.coach === 'on'; names = cfg.names;
        brd.turn(mine < 0); paint(); panel(); next();
      },
    });
    // The side without the head start gives up pieces.
    function handicap(lead, game) {
      const n = Math.abs(lead); if (!n) return E.START;
      const giver = lead > 0 ? 0 : 1, first = game % 2 ? 1 : 0; // `first` has the first color
      return strip(E.START, giver === first ? S.off[n] : S.offBlack[n], cols);
    }
    ask = brain(kind, S.make, BoardSearch);
    brd = board({ host: ui.stage, cols, rows: E.rows, art: S.art, name: S.title + ' board', label: S.square, tap });
    ui.stage.classList.add(kind);

    function paint() {
      const st = E.status(), checked = st.check || st.why === 'checkmate' ? E.kingAt(E.side()) : -1;
      brd.draw((i) => {
        const p = E.at(i), hit = targets.find((t) => t.to === i), cls = [];
        if (i === sel) cls.push('sel'); if (hit) cls.push(p || hit.take >= 0 ? 'take' : 'move'); if (last && (i === last.from || i === last.to)) cls.push('last'); if (i === checked) cls.push('check'); if (tip && (i === tip.from || i === tip.to)) cls.push('tip');
        return { html: p ? S.man(p) : '', cls: cls.join(' '), say: [p && `${colorOf(p)} ${S.names[Math.abs(p)]}`, hit && 'can move here'].filter(Boolean).join(', ') };
      });
    }
    const myTurn = () => !over && !busy && (cfg?.two || E.side() === mine || puzzle);
    function tap(i) {
      if ((!cfg && !puzzle) || !myTurn()) return;
      const hits = targets.filter((t) => t.to === i);
      if (hits.length) return hits.length > 1 ? promote(hits) : play(hits[0]);
      const p = E.at(i);
      if (p * E.side() > 0 && i !== sel) { sel = i; targets = E.legal().map(E.show).filter((m) => m.from === i); } else { sel = -1; targets = []; }
      paint();
    }
    function promote(hits) {
      const d = document.createElement('dialog');
      d.innerHTML = `<h2>Your pawn becomes a</h2><div class="promo">${[5, 4, 3, 2].map((p) => `<button data-p="${p}">${chessman(p * E.side())}<span>${S.names[p]}</span></button>`).join('')}</div>`;
      document.body.append(d); d.showModal();
      d.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { d.close(); play(hits.find((h) => h.promo === +b.dataset.p)); } };
      d.onclose = () => d.remove();
    }
    function apply(m) {
      const v = E.show(m); log.push(E.name(m)); E.make(m); list.push(m); last = v; sel = -1; targets = []; tip = null;
      paint(); brd.slide(v.from, v.to);
    }
    async function play(v) {
      if (puzzle) return tryMove(v);
      const was = before; before = null;
      apply(v.m); panel();
      if (ended()) return;
      if (!cfg.two) reply(was, v.m); else next();
    }
    function ended() {
      const st = E.status(); if (!st.over) return false;
      over = true; token++; paint();
      const w = st.winner ? seatOf(st.winner) : -1, why = `${st.why[0].toUpperCase()}${st.why.slice(1)}.`;
      ui.finish(w, w < 0 ? 'It’s a draw' : cfg.two ? `${esc(names[w])} wins` : w === 0 ? 'You win' : 'The computer wins', `<p>${why} ${Math.ceil(list.length / 2)} moves.</p>`);
      return true;
    }
    async function next() {
      if (cfg.two) { if (cfg.turn === 'on') { const t = token; await wait(calm ? 0 : 260); if (t === token) { brd.turn(E.side() < 0); paint(); } } return; }
      if (E.side() !== mine) return reply();
      if (coach) { const t = token, n = list.length; ask({ task: 'think', fen: start, moves: list.slice(), opts: { ms: 450 } }).then((r) => { if (alive && t === token && n === list.length) before = r; }); }
    }
    async function reply(was, move) {
      const t = token; busy = true; panel();
      const base = { fen: start, moves: list.slice() }, t0 = Date.now();
      let slip = null;
      if (coach && was && was.move !== move) {
        const now = await ask({ ...base, task: 'think', opts: { ms: 450 } });
        if (!alive || t !== token) return;
        const lost = was.score + now.score; // both scores are from the side to move
        if (lost > 170 && was.score > -500) slip = { lost, best: was.move, mate: now.score > 9e4 };
      }
      const r = await ask({ ...base, task: 'level', opts: { level: cfg.level } });
      await wait(Math.max(0, 420 - (Date.now() - t0)));
      if (!alive || t !== token) return;
      busy = false; apply(r.move);
      if (slip) { slip.at = list.length; E.unmake(); E.unmake(); slip.name = E.name(slip.best); slip.show = E.show(slip.best); E.make(list[list.length - 2]); E.make(list[list.length - 1]); }
      if (ended()) return;
      panel(slip); next();
    }
    function back() {
      if (busy || !list.length) return;
      const n = cfg.two ? 1 : E.side() === mine ? 2 : 1; if (list.length < n) return;
      token++; for (let i = 0; i < n; i++) { E.unmake(); list.pop(); log.pop(); }
      last = null; sel = -1; targets = []; tip = null; before = null;
      if (cfg.two && cfg.turn === 'on') brd.turn(E.side() < 0);
      paint(); panel(); if (!cfg.two) next();
    }
    async function hint() {
      const t = token, n = list.length; busy = true; panel();
      const r = await ask({ task: 'think', fen: start, moves: list.slice(), opts: { ms: 700 } });
      if (!alive || t !== token || n !== list.length) return;
      busy = false; tip = E.show(r.move); sel = -1; targets = []; paint(); panel(null, `Look at ${E.name(r.move)}. What does it threaten or protect?`);
    }
    // Pieces each side has captured, as a simple points lead.
    function lead() { let v = 0; for (let i = 0; i < cols * E.rows; i++) { const p = E.at(i); v += Math.sign(p) * S.worth[Math.abs(p)]; } return v; }
    function panel(slip, say) {
      const side = E.side(), who = seatOf(side), v = lead(), st = E.status();
      const row = (s) => `<li${side === s ? ' class="on"' : ''}><i class="${s > 0 ? 'w' : 'b'}"></i><b>${esc(names[seatOf(s)])}</b><span>${colorOf(s)}</span><em>${v * s > 0 ? '+' + v * s : ''}</em></li>`;
      const turnText = busy ? (cfg.two || side === mine ? 'Looking…' : 'The computer is thinking…') : cfg.two ? `${esc(names[who])} to move` : 'Your move';
      ui.side.innerHTML = `<ul class="seats">${row(brd.turned ? 1 : -1)}${row(brd.turned ? -1 : 1)}</ul><p class="now" role="status">${turnText}${st.check ? '. <b>Check</b>' : ''}</p>
        ${slip ? `<div class="coach"><b>${slip.mate ? 'That move lets the computer force mate.' : `That move gave away about ${Math.max(2, Math.round(slip.lost / 100))} points.`}</b><p>A better idea was ${slip.name}. Take it back and see if you can find out why.</p><button class="alt" id="takeback">Take it back</button></div>` : ''}${say ? `<div class="coach"><p>${say}</p></div>` : ''}
        <div class="acts"><button class="alt" id="back"${list.length ? '' : ' disabled'}>Undo</button><button class="alt" id="hint">Hint</button><button class="alt" id="flip">Turn board</button><button class="alt" id="quit">End game</button></div>
        <ol class="log" tabindex="0" aria-label="Moves">${log.reduce((h, m, i) => h + (i % 2 ? ` ${m}</li>` : `<li>${m}`), '')}</ol>`;
      const lg = ui.side.querySelector('.log'); lg.scrollTop = lg.scrollHeight;
      $('back').onclick = back; $('hint').onclick = () => !busy && hint();
      $('flip').onclick = () => { brd.turn(!brd.turned); paint(); panel(slip, say); };
      $('quit').onclick = () => { token++; over = true; cfg = null; busy = false; ui.setup(); };
      if ($('takeback')) $('takeback').onclick = back;
    }

    // ---- puzzles
    function openPuzzle(n) {
      const all = PUZZLES[kind], [fen, moves] = all[((n % all.length) + all.length) % all.length];
      token++; puzzle = { n, left: moves, total: moves, tries: 0 }; cfg = { two: true, game: 0 }; over = false; busy = false; start = fen; list = []; log = []; last = null; sel = -1; targets = []; tip = null;
      E.load(fen); mine = E.side(); brd.turn(mine < 0); paint(); puzzlePanel();
    }
    function puzzlePanel(msg = '', tone = '') {
      const daily = puzzle.n === Kit.dayNumber(), won = puzzle.left === 0;
      ui.side.innerHTML = `<p class="kicker">${daily ? 'Puzzle of the day' : 'Extra puzzle'}</p><h2>${colorOf(mine)} to play and mate in ${puzzle.total}</h2>
        <p class="intro">${won ? '' : `Find the move that wins by force, whatever the other side does. ${puzzle.total > 1 && puzzle.left < puzzle.total ? `<b>${puzzle.left} ${puzzle.left > 1 ? 'moves' : 'move'} to go.</b>` : ''}`}</p>
        <p class="say ${tone}" role="status">${msg}</p><div class="acts">${won ? '<button class="go" id="more1">Another puzzle</button>' : '<button class="alt" id="clue">Hint</button><button class="alt" id="solve">Show the move</button><button class="alt" id="more1">Another puzzle</button>'}<button class="alt" id="full">Play a full game</button></div>`;
      $('more1').onclick = () => openPuzzle(daily ? Math.floor(Math.random() * 1e6) : puzzle.n + 1);
      $('full').onclick = () => { puzzle = null; cfg = null; over = false; token++; brd.turn(false); ui.setup(); };
      if ($('clue')) { $('clue').onclick = () => reveal(false); $('solve').onclick = () => reveal(true); }
    }
    async function reveal(all) {
      if (busy) return; busy = true; const t = token;
      const m = await ask({ task: 'solve', fen: start, moves: list.slice(), opts: { n: puzzle.left } });
      if (!alive || t !== token) return; busy = false; puzzle.tries++;
      const v = E.show(m); tip = all ? v : { from: v.from, to: v.from }; paint();
      puzzlePanel(all ? `Play ${E.name(m)}.` : 'The marked piece starts it.');
    }
    async function tryMove(v) {
      const t = token; busy = true; const h = list.slice();
      apply(v.m);
      const ok = await ask({ task: 'check', fen: start, moves: h, opts: { move: v.m, n: puzzle.left - 1 } });
      if (!alive || t !== token) return;
      if (!ok) { await wait(500); if (t !== token) return; E.unmake(); list.pop(); log.pop(); last = null; busy = false; puzzle.tries++; paint(); return puzzlePanel('Not that one. The other side can still get out. Try again.', 'no'); }
      puzzle.left--;
      if (!E.legal().length) {
        over = true; busy = false; puzzle.left = 0; paint();
        Kit.played(kind);
        if (puzzle.n === Kit.dayNumber()) Kit.save((d) => { const k = Kit.dayKey(); d.solved[k] = [...new Set([...(d.solved[k] || []), kind])]; });
        return puzzlePanel(puzzle.tries ? 'Solved. Look at it once more: which piece made it possible?' : 'Solved on the first try.', 'yes');
      }
      const r = await ask({ task: 'stubborn', fen: start, moves: list.slice(), opts: { n: puzzle.left } });
      await wait(350); if (!alive || t !== token) return;
      apply(r); busy = false; puzzlePanel('Good. Now finish it.', 'yes');
    }
    if (option === 'puzzle') openPuzzle(Kit.dayNumber()); else ui.setup();
  }
  GAMES.chess = { title: 'Chess', open: (h, o) => openBoard('chess', h, o) };
  GAMES.xiangqi = { title: 'Chinese chess', open: (h, o) => openBoard('xiangqi', h, o) };

  // ---- cờ ca rô
  const N = 15;
  let caroArt = '<path class="paper" d="M0 0H1500V1500H0Z"/>', cl = '';
  for (let i = 0; i <= N; i++) cl += `M0 ${i * 100}H1500M${i * 100} 0V1500`;
  caroArt += `<path class="ln" d="${cl}"/>`;
  const mark = (s) => (s > 0 ? '<svg class="mark x" viewBox="0 0 100 100" aria-hidden="true"><path d="M24 24L76 76M76 24L24 76"/></svg>' : '<svg class="mark o" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="27"/></svg>');
  Kit.art = { chess: chessman, xiangqi: disc, mark };
  GAMES.caro = { title: 'Cờ ca rô', open(host, option) {
    const E = CaroEngine(); let cfg = null, side = 1, over = true, busy = false, token = 0, last = -1, won = [], tip = -1, free = 0, puzzle = null, strict = true, alive = true;
    Kit.onLeave(() => { alive = false; });
    const ask = brain('caro', CaroEngine);
    const ui = table(host, {
      key: 'caro', title: 'Cờ ca rô', two: true, solo: 'Me and the computer', levels: true,
      intro: 'Five in a row. Trains you to see your own plan and your partner’s plan at the same time.',
      leads: ['Players take turns to go first.', 'This player always goes first.', 'This player goes first with two marks at once.', 'This player goes first with three marks at once.'],
      help: ['Take turns placing a mark. Five in a row wins, in any direction. Six or more also counts.', 'With the blocked rule, five in a row doesn’t win if the other side stands at both ends. This is the usual way to play in Vietnam.', 'Three in a row with both ends open is already a serious threat. Answer it at once.'],
      extra: (s) => toggle('strict', 'Five blocked at both ends doesn’t win', s.strict !== undefined || !Kit.data.set.caro),
      reset() { E.load([]); last = -1; won = []; over = true; paint(); },
      begin(c) {
        cfg = c; token++; puzzle = null; strict = cfg.strict === 'on'; E.load([], strict); last = tip = -1; won = []; over = false; busy = false;
        const l = cfg.lead, first = l ? (l > 0 ? 1 : 0) : cfg.game % 2;
        cfg.x = first; side = 1; free = Math.max(0, Math.abs(l) - 1); paint(); panel(); next();
      },
    });
    const who = (s) => (s > 0 ? cfg.x : 1 - cfg.x);
    const brd = board({ host: ui.stage, cols: N, rows: N, art: caroArt, name: 'Cờ ca rô board', label: (i) => `row ${(i / N | 0) + 1}, column ${i % N + 1}`, tap });
    ui.stage.classList.add('caro');
    const paint = () => brd.draw((i) => ({ html: E.at(i) ? mark(E.at(i)) : '', cls: [i === last && 'last', won.includes(i) && 'won', i === tip && 'tip'].filter(Boolean).join(' '), say: E.at(i) ? (E.at(i) > 0 ? 'X' : 'O') : '' }));
    function put(i) { E.play(i, side); last = i; tip = -1; if (free > 0) free--; else side = -side; const l = E.line(i); if (l) won = l; paint(); return l; }
    function tap(i) {
      if (over || busy || E.at(i)) return;
      if (puzzle) return tryMove(i);
      const s = side;
      if (put(i)) return end(who(s)); if (E.full()) return end(-1);
      panel(); next();
    }
    function end(w) { over = true; token++; ui.finish(w, w < 0 ? 'It’s a draw' : cfg.two ? `${esc(cfg.names[w])} wins` : w === 0 ? 'You win' : 'The computer wins', `<p>${w < 0 ? 'The board is full.' : `Five in a row after ${E.moves().length} marks.`}</p>`); }
    async function next() {
      if (cfg.two || who(side) === 0) return;
      const t = token, t0 = Date.now(); busy = true; panel();
      const m = await ask({ task: 'move', moves: E.moves(), opts: { strict, side, level: cfg.level, ms: 1100 } });
      await wait(Math.max(0, 380 - (Date.now() - t0))); if (!alive || t !== token) return;
      busy = false; const s = side; if (put(m)) return end(who(s)); if (E.full()) return end(-1); panel();
    }
    function back() {
      if (busy) return; const list = E.moves(), n = cfg.two ? 1 : 2; if (list.length < n || (cfg.two && list.length <= Math.abs(cfg.lead) - 1)) return;
      token++; for (let i = 0; i < n; i++) side = E.undo()[1]; last = E.last(); tip = -1; paint(); panel(); }
    function panel() {
      const row = (s) => `<li${side === s ? ' class="on"' : ''}><i class="xo">${mark(s)}</i><b>${esc(cfg.names[who(s)])}</b><span>${s > 0 ? 'X' : 'O'}</span></li>`;
      ui.side.innerHTML = `<ul class="seats">${row(1)}${row(-1)}</ul><p class="now" role="status">${busy ? 'The computer is thinking…' : cfg.two ? `${esc(cfg.names[who(side)])} to play${free ? ` (${free + 1} marks)` : ''}` : 'Your move'}</p><div class="acts"><button class="alt" id="back">Undo</button><button class="alt" id="hint">Hint</button><button class="alt" id="quit">End game</button></div>`;
      $('back').onclick = back; $('quit').onclick = () => { token++; busy = false; cfg = null; over = true; ui.setup(); };
      $('hint').onclick = async () => { if (busy) return; busy = true; const t = token, m = await ask({ task: 'move', moves: E.moves(), opts: { strict, side, level: 3, ms: 500 } }); if (!alive || t !== token) return; busy = false; tip = m; paint(); };
    }
    // Puzzles: keep making fours until the win can't be stopped.
    function openPuzzle(n) {
      const all = PUZZLES.caro, [me, op, k] = all[n % all.length];
      token++; puzzle = { n, k, tries: 0, base: [...me.map((i) => [i, 1]), ...op.map((i) => [i, -1])] }; strict = true; busy = false; restart(); say();
    }
    function restart() { E.load(puzzle.base); side = 1; free = 0; last = tip = -1; won = []; over = false; puzzle.left = puzzle.k; paint(); }
    function say(msg = '', tone = '') {
      const daily = puzzle.n === Kit.dayNumber();
      ui.side.innerHTML = `<p class="kicker">${daily ? 'Puzzle of the day' : 'Extra puzzle'}</p><h2>X to play and win</h2><p class="intro">Make one four after another, so that O must always answer, until O can’t stop you. Five blocked at both ends doesn’t count.</p><p class="say ${tone}" role="status">${msg}</p><div class="acts">${over ? '' : '<button class="alt" id="solve">Show a move</button>'}<button class="${over ? 'go' : 'alt'}" id="more1">Another puzzle</button><button class="alt" id="full">Play a full game</button></div>`;
      $('more1').onclick = () => openPuzzle(daily ? Math.floor(Math.random() * 1e6) : puzzle.n + 1);
      $('full').onclick = () => { puzzle = null; token++; busy = false; over = true; E.load([]); last = -1; won = []; paint(); ui.setup(); };
      if ($('solve')) $('solve').onclick = async () => { if (busy) return; busy = true; const t = token, m = await ask({ task: 'chain', moves: E.moves(), opts: { strict, side: 1, n: 7, ms: 3000 } }); if (!alive || t !== token) return; busy = false; puzzle.tries++; if (m >= 0) { tip = m; paint(); say('Play the marked square.'); } };
    }
    async function tryMove(i) {
      busy = true; const t = token; put(i);
      if (won.length) {
        over = true; busy = false; Kit.played('caro');
        if (puzzle.n === Kit.dayNumber()) Kit.save((d) => { const k = Kit.dayKey(); d.solved[k] = [...new Set([...(d.solved[k] || []), 'caro'])]; });
        return say(puzzle.tries ? 'Solved. Try to see the whole chain in your head next time.' : 'Solved on the first try.', 'yes');
      }
      const list = E.moves(), threats = E.wins(1), own = E.wins(-1);
      // O takes a win if there is one, otherwise the answer that holds out longest.
      let bad = own.length > 0 || !threats.length, answer = own[0] ?? -1;
      if (!bad) {
        const d = E.defences(1, threats); answer = d.length ? d[0] : threats[0];
        for (const x of d) { const m = await ask({ task: 'chain', moves: [...list, [x, -1]], opts: { strict, side: 1, n: 7, ms: 2500 } }); if (!alive || t !== token) return; if (m < 0) { bad = true; answer = x; break; } }
      }
      await wait(350); if (t !== token) return;
      if (bad) { puzzle.tries++; busy = false; if (answer >= 0) { put(answer); await wait(700); if (t !== token) return; } restart(); return say(threats.length ? 'O gets out of that one. Start again.' : 'That doesn’t force O to answer. Start again.', 'no'); }
      put(answer); busy = false; say('Good. Keep going.', 'yes');
    }
    paint();
    if (option === 'puzzle') openPuzzle(Kit.dayNumber()); else ui.setup();
  } };
})();
