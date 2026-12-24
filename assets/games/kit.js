// Shared parts of the games: saved data, the board, the background brain, and the panel beside each game.
const Kit = (() => {
  const { $, esc, store, calm } = Site;
  const KEY = 'iqeq.games';
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayNumber = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const load = () => ({ names: ['Player 1', 'Player 2'], wins: [0, 0], lead: {}, close: true, set: {}, best: {}, played: {}, solved: {}, seat: {}, ...(store.get(KEY) || {}) });
  let data = load();
  const save = (change) => { data = load(); change(data); store.set(KEY, data); };
  const played = (game) => save((d) => { const k = dayKey(); (d.played[k] = d.played[k] || {})[game] = (d.played[k][game] || 0) + 1; });
  // Keeps a record; returns true when it is a new best.
  function best(game, value) { const old = load().best[game]; if (old !== undefined && old >= value) return false; save((d) => { d.best[game] = value; }); return old !== undefined; }

  const GAMES = {}; // filled by each game: key -> { title, open(host, option) }
  let leave = [];
  const onLeave = (fn) => leave.push(fn);
  const stop = () => { leave.forEach((f) => f()); leave = []; };
  function open(key, option) {
    stop();
    GAMES[key].open($('app'), option);
  }

  // Runs a rules engine in a background worker, so the page stays smooth while the computer thinks.
  function serve(kind, make, search) {
    const e = make(), s = search && search(e.G);
    return ({ task, fen, moves = [], opts = {} }) => {
      if (kind === 'caro') { e.load(moves, opts.strict); return task === 'chain' ? e.chain(opts.side, opts.n, opts.ms) : e.think(opts.side, opts.level, opts); }
      e.load(fen); for (const m of moves) e.make(m);
      if (task === 'check') { e.make(opts.move); return s.holds(opts.n); }
      if (task === 'solve') return s.forcedWins(opts.n, false)[0] || 0;
      if (task === 'stubborn') return s.stubborn(opts.n);
      if (task === 'level') return opts.level === 1 ? s.casual({ depth: 1, blur: 170 }) : opts.level === 2 ? s.casual({ depth: 3, blur: 45, ms: 1200 }) : s.think({ ms: 1300 });
      return s.think(opts);
    };
  }
  function brain(kind, make, search) {
    let worker = null, id = 0, local = null; const waiting = new Map();
    const slow = (job) => new Promise((ok) => setTimeout(() => { local = local || serve(kind, make, search); ok(local(job)); }, 60));
    try {
      const src = `const run=(${serve})(${JSON.stringify(kind)},${make},${search || null});onmessage=(e)=>postMessage([e.data[0],run(e.data[1])]);`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = (e) => { const w = waiting.get(e.data[0]); waiting.delete(e.data[0]); if (w) w.ok(e.data[1]); };
      worker.onerror = () => { worker = null; for (const w of waiting.values()) slow(w.job).then(w.ok); waiting.clear(); };
    } catch { worker = null; }
    onLeave(() => worker && worker.terminate());
    return (job) => (worker ? new Promise((ok) => { waiting.set(++id, { ok, job }); worker.postMessage([id, job]); }) : slow(job));
  }

  // A board of buttons over a drawing. Arrow keys move between squares.
  function board({ host, cols, rows, art, label, name, tap }) {
    host.innerHTML = `<div class="board" style="--c:${cols};--r:${rows}"><svg class="under" viewBox="0 0 ${cols * 100} ${rows * 100}" aria-hidden="true">${art}</svg><div class="cells" role="group" aria-label="${esc(name)}"></div></div>`;
    const cells = host.querySelector('.cells'), list = [];
    let turned = false, at = 0;
    const pos = (i) => (turned ? cols * rows - 1 - i : i);
    for (let k = 0; k < cols * rows; k++) { const b = document.createElement('button'); b.tabIndex = -1; cells.append(b); list.push(b); }
    const el = (i) => list[pos(i)];
    const aim = (i, focus) => { el(at).tabIndex = -1; at = i; el(at).tabIndex = 0; if (focus) el(at).focus(); };
    el(0).tabIndex = 0;
    cells.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const i = pos(list.indexOf(b)); aim(i); tap(i); });
    cells.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return;
      e.preventDefault(); const p = pos(at), r = ((p / cols) | 0) + d[0], c = (p % cols) + d[1];
      if (r >= 0 && c >= 0 && r < rows && c < cols) aim(pos(r * cols + c), true);
    });
    const now = [];
    return {
      // view(i) -> { html, cls, say }
      draw(view) { for (let i = 0; i < cols * rows; i++) { const v = view(i), b = el(i), id = (v.html || '') + '|' + (v.cls || ''); if (now[pos(i)] !== id) { now[pos(i)] = id; b.innerHTML = v.html || ''; b.className = v.cls || ''; } b.setAttribute('aria-label', `${label(i)}${v.say ? ', ' + v.say : ''}`); } },
      slide(from, to) {
        const p = el(to).firstElementChild; if (!p || calm) return;
        const a = el(from).getBoundingClientRect(), b = el(to).getBoundingClientRect();
        el(to).style.zIndex = 3;
        p.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.3,0,.2,1)' }).onfinish = () => { el(to).style.zIndex = ''; };
      },
      turn(on) { if (on === turned) return; const keep = at; el(at).tabIndex = -1; turned = on; now.length = 0; at = keep; el(at).tabIndex = 0; host.firstElementChild.classList.toggle('turned', on); },
      get turned() { return turned; },
    };
  }

  const choice = (name, label, options, value) => `<fieldset class="pick"><legend>${label}</legend>${options.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(value) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
  const toggle = (name, label, on) => `<label class="flip"><input type="checkbox" name="${name}"${on ? ' checked' : ''}><span></span>${label}</label>`;
  const LEAD = ['None', 'Small', 'Medium', 'Big'];

  // The frame around a game: stage on the left, panel on the right.
  // spec: { key, title, intro, two, solo, levels, leads: [none, small, medium, big], extra(saved), begin(cfg), help }
  function table(host, spec) {
    host.innerHTML = `<main class="table${spec.wide ? ' wide' : ''}"><div class="stage" id="stage"></div><aside class="panel"><a class="back" href="#">All games</a><h1>${spec.title}</h1><div id="side"></div><div id="more"></div></aside></main>`;
    const side = $('side'), stage = $('stage'), more = $('more');
    if (spec.help) more.innerHTML = `<details class="how"><summary>How to play</summary><ul>${spec.help.map((h) => `<li>${h}</li>`).join('')}</ul></details>`;
    let cfg = null;
    function setup() {
      const s = { mode: spec.two ? 'two' : 'cpu', level: 2, ...(data.set[spec.key] || {}) }, lead = data.lead[spec.key] || 0;
      side.innerHTML = `<p class="intro">${spec.intro}</p><form id="setup">
        ${spec.two && spec.solo ? choice('mode', 'Who is playing?', [['two', 'Two of us'], ['cpu', spec.solo]], s.mode) : ''}
        ${spec.two ? `<div class="for-two"><div class="names"><label>First player<input name="a" maxlength="14" autocomplete="off" value="${esc(data.names[0])}"></label><label>Second player<input name="b" maxlength="14" autocomplete="off" value="${esc(data.names[1])}"></label></div>
        ${spec.leads ? `${choice('who', 'Head start for', [[-1, `<b data-n="0"></b>`], [1, `<b data-n="1"></b>`]], lead < 0 ? -1 : 1)}${choice('lead', 'How big?', LEAD.map((t, i) => [i, t]), Math.abs(lead))}<p class="tip" id="leadText" aria-live="polite"></p>${toggle('close', 'Keep it close: whoever loses gets a little more help next time', data.close)}` : ''}</div>` : ''}
        ${spec.levels ? `<div class="for-one">${choice('level', 'Computer level', [[1, 'Easy'], [2, 'Medium'], [3, 'Hard']], s.level)}</div>` : ''}
        ${spec.extra ? spec.extra(s) : ''}
        <button class="go" type="submit">Start</button></form>`;
      const f = $('setup');
      const sync = () => {
        const v = new FormData(f), two = spec.two && (!spec.solo || v.get('mode') === 'two');
        f.dataset.mode = two ? 'two' : 'cpu';
        f.querySelectorAll('[data-n]').forEach((b) => { b.textContent = f.elements[b.dataset.n === '0' ? 'a' : 'b'].value || `Player ${+b.dataset.n + 1}`; });
        if ($('leadText')) $('leadText').textContent = spec.leads[+v.get('lead')];
        if (spec.preview) spec.preview(v, two);
      };
      f.addEventListener('input', sync); sync();
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = new FormData(f), two = f.dataset.mode === 'two';
        cfg = { ...Object.fromEntries(v), two, level: +(v.get('level') || 2) };
        save((d) => {
          if (spec.two && two) { d.names = [v.get('a').trim() || 'Player 1', v.get('b').trim() || 'Player 2']; if (spec.leads) { d.lead[spec.key] = +v.get('lead') * +v.get('who'); d.close = v.has('close'); } }
          const keep = { ...cfg }; for (const k of ['a', 'b', 'two', 'lead', 'who', 'close']) delete keep[k];
          d.set[spec.key] = keep;
        });
        start();
      });
    }
    function start() {
      // lead > 0 helps the second player, lead < 0 the first.
      cfg.lead = cfg.two && spec.leads ? data.lead[spec.key] || 0 : 0;
      cfg.names = cfg.two ? data.names : ['You', 'Computer'];
      cfg.game = data.seat[spec.key] || 0; // alternates who begins
      save((d) => { d.seat[spec.key] = (d.seat[spec.key] || 0) + 1; });
      spec.begin(cfg);
      if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' }); // small screens: bring the board back into view
    }
    // winner: 0 or 1, -1 for a draw, undefined for a shared or solo result
    function finish(winner, text, extra = '') {
      played(spec.key);
      let note = '';
      if (cfg && cfg.two && winner !== undefined) {
        const old = data.lead[spec.key] || 0;
        save((d) => {
          if (winner >= 0) d.wins[winner]++;
          if (winner >= 0 && spec.leads && d.close) d.lead[spec.key] = Math.max(-3, Math.min(3, old + (winner === 0 ? 1 : -1)));
        });
        const l = data.lead[spec.key] || 0;
        if (spec.leads && l !== old) note = l ? `Next game, ${esc(data.names[l > 0 ? 1 : 0])} gets a ${LEAD[Math.abs(l)].toLowerCase()} head start.` : 'Next game is even, with no head start.';
      }
      side.innerHTML = `<div class="over" role="status"><h2>${text}</h2>${extra}${cfg && cfg.two && winner !== undefined ? `<p class="tally"><b>${esc(data.names[0])}</b><i>${data.wins[0]} : ${data.wins[1]}</i><b>${esc(data.names[1])}</b><small>All games together</small></p>` : ''}${note ? `<p>${note}</p>` : ''}</div><div class="acts"><button class="go" id="again">Play again</button><button class="alt" id="change">Change settings</button></div>`;
      $('again').onclick = start; $('change').onclick = () => { setup(); if (spec.reset) spec.reset(); };
    }
    return { side, stage, more, setup, finish, start, get cfg() { return cfg; } };
  }

  // Hides the screen while the device changes hands.
  function pass(host, name, text, button = 'I’m ready') {
    return new Promise((ok) => {
      host.innerHTML = `<div class="pass on-blue"><div class="mosaic" aria-hidden="true">${Site.pattern(dayNumber() + name.length, 12).map(Site.tile).join('')}</div><h2>Pass to ${esc(name)}</h2><p>${text}</p><button class="go">${button}</button></div>`;
      const b = host.querySelector('button'); b.focus({ preventScroll: true }); b.onclick = () => ok();
    });
  }
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { GAMES, open, stop, onLeave, brain, board, table, pass, choice, toggle, played, best, save, wait, shuffle, dayKey, dayNumber, get data() { return data; }, reload: () => (data = load()) };
})();
