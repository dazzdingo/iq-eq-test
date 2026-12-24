// Short solo drills: grid memory, look back, ink colors, and make 24 (also a race for two).
(() => {
  const { $, esc, calm } = Site, { GAMES, table, choice, wait, shuffle, best, onLeave } = Kit;
  const pct = (x) => Math.round(x * 100);
  const score = (key, value, unit) => { const up = best(key, value), b = Kit.data.best[key]; return `<p>${up ? 'That is a new personal best.' : b > value ? `Your best is ${b}${unit}.` : ''}</p>`; };
  const card = (html) => `<div class="drill on-blue">${html}</div>`;
  const idle = (ui, tiles = 9) => { ui.stage.innerHTML = card(`<div class="pads" style="--n:${Math.sqrt(tiles)}" aria-hidden="true">${Array.from({ length: tiles }, (_, i) => `<i${[1, 3, 8].includes(i) ? ' class="lit"' : ''}></i>`).join('')}</div>`); };

  // ---- grid memory (Corsi blocks)
  GAMES.grid = { title: 'Grid memory', open(host) {
    let run = 0; onLeave(() => { run = -1; });
    const ui = table(host, {
      key: 'grid', title: 'Grid memory', intro: 'Watch the tiles light up, then repeat the order. It gets longer each time you’re right. Two misses at the same length end the round.',
      extra: (s) => choice('way', 'Repeat it', [['f', 'In the same order'], ['b', 'Backward (harder)']], s.way || 'f'),
      help: ['Most adults manage about five or six in the same order.', 'Try saying a path in your head, such as “corner, center, corner”.'],
      reset() { run++; idle(ui, 16); }, begin: (c) => play(c),
    });
    async function play(cfg) {
      const me = ++run; let len = 3, miss = 0, top = 0;
      ui.stage.innerHTML = card(`<p class="big" id="count" role="status"></p><div class="pads" style="--n:4">${Array.from({ length: 16 }, (_, i) => `<button aria-label="row ${(i >> 2) + 1}, column ${i % 4 + 1}"></button>`).join('')}</div>`);
      const pads = [...ui.stage.querySelectorAll('.pads button')], say = (t) => { $('count').textContent = t; };
      ui.side.innerHTML = '<p class="now" id="info"></p><div class="acts"><button class="alt" id="quit">Stop</button></div>'; $('quit').onclick = () => { run++; idle(ui, 16); ui.setup(); };
      while (miss < 2) {
        $('info').textContent = `Length ${len}`; say('Watch'); pads.forEach((p) => { p.disabled = true; });
        const seq = []; while (seq.length < len) { const n = Math.floor(Math.random() * 16); if (seq[seq.length - 1] !== n && !(len < 16 && seq.includes(n))) seq.push(n); }
        await wait(700);
        for (const n of seq) { if (run !== me) return; pads[n].classList.add('lit'); await wait(520); pads[n].classList.remove('lit'); await wait(220); }
        if (run !== me) return;
        say(cfg.way === 'b' ? 'Now backward' : 'Your turn'); pads.forEach((p) => { p.disabled = false; });
        const want = cfg.way === 'b' ? seq.slice().reverse() : seq;
        const ok = await new Promise((done) => { let k = 0; pads.forEach((p, i) => { p.onclick = () => { const hit = want[k] === i; p.classList.add(hit ? 'lit' : 'bad'); setTimeout(() => p.classList.remove('lit', 'bad'), 220); if (!hit) done(false); else if (++k === want.length) done(true); }; }); });
        if (run !== me) return;
        say(ok ? 'Right' : 'Not quite'); if (ok) { top = len; len++; miss = 0; } else miss++;
        await wait(650); if (run !== me) return;
      }
      idle(ui, 16);
      ui.finish(undefined, top ? `You remembered ${top} in a row` : 'That was a hard one', score(cfg.way === 'b' ? 'gridBack' : 'grid', top, ''));
    }
    idle(ui, 16); ui.setup();
  } };

  // ---- look back (n-back)
  GAMES.back = { title: 'Look back', open(host) {
    let run = 0, press = null; const key = (e) => { if (e.code === 'Space' && press && !e.target.closest('input,summary,.panel button')) { e.preventDefault(); if (!e.repeat) press(); } };
    addEventListener('keydown', key); onLeave(() => { run = -1; removeEventListener('keydown', key); });
    const ui = table(host, {
      key: 'back', title: 'Look back', intro: 'A tile lights up every few seconds. Tap Match when it’s in the same place as it was a set number of steps before.',
      extra: (s) => choice('n', 'Look back', [[1, '1 step'], [2, '2 steps'], [3, '3 steps'], [4, '4 steps']], Kit.data.best.backNext || s.n || 2),
      help: ['With 2 steps: compare each tile with the one before the last one.', 'Press Space or tap Match. Do nothing when it isn’t a match.', 'At 80% or better, the next round goes one step up. Below 50%, it goes one down.'],
      reset() { run++; idle(ui); }, begin: (c) => play(+c.n),
    });
    async function play(n) {
      const me = ++run, len = 20 + n, hits = new Set(shuffle([...Array(20).keys()]).slice(0, 6).map((i) => i + n)), seq = [];
      for (let i = 0; i < len; i++) { let v; if (hits.has(i)) v = seq[i - n]; else do v = Math.floor(Math.random() * 9); while (v === seq[i - n]); seq.push(v); }
      ui.stage.innerHTML = card(`<p class="big" id="count">${n} ${n > 1 ? 'steps' : 'step'} back</p><div class="pads" style="--n:3" aria-hidden="true">${'<i></i>'.repeat(9)}</div><button class="go wide" id="match">Match</button>`);
      ui.side.innerHTML = '<p class="now" id="info">Get ready</p><div class="acts"><button class="alt" id="quit">Stop</button></div>'; $('quit').onclick = () => { run++; press = null; idle(ui); ui.setup(); };
      const pads = [...ui.stage.querySelectorAll('.pads i')]; let hit = 0, wrong = 0, now = -1, done = false;
      press = () => { if (now < 0 || done) return; done = true; const ok = hits.has(now); ok ? hit++ : wrong++; $('match').classList.add(ok ? 'yes' : 'no'); };
      $('match').onclick = () => press && press();
      await wait(1200);
      for (let i = 0; i < len; i++) {
        if (run !== me) return; now = i; done = false; $('match').classList.remove('yes', 'no'); $('info').textContent = `${i + 1} of ${len}`;
        pads[seq[i]].classList.add('lit'); await wait(900); if (run !== me) return; pads[seq[i]].classList.remove('lit'); await wait(1300);
      }
      if (run !== me) return; press = null;
      const acc = Math.max(0, (hit - wrong) / 6), next = Math.max(1, Math.min(4, n + (acc >= 0.8 ? 1 : acc < 0.5 ? -1 : 0)));
      Kit.save((d) => { d.best.backNext = next; }); if (acc >= 0.8) best('back', n);
      idle(ui); ui.finish(undefined, `${hit} of 6 found`, `<p>${wrong ? `${wrong} wrong ${wrong > 1 ? 'taps' : 'tap'}. ` : 'No wrong taps. '}${next > n ? `Next time, try ${next} steps.` : next < n ? `Go back to ${next} ${next > 1 ? 'steps' : 'step'} and build up again.` : 'Stay at this level once more.'}</p>`);
      ui.start = null; $('again').onclick = () => { ui.setup(); $('setup').requestSubmit(); };
    }
    idle(ui); ui.setup();
  } };

  // ---- ink colors (Stroop)
  GAMES.ink = { title: 'Ink colors', open(host) {
    const INK = [['Blue', '#8fc3ff'], ['Yellow', '#f2c14e'], ['Red', '#ff9a85'], ['White', '#ffffff']];
    let run = 0, pick = null; const key = (e) => { const n = +e.key - 1; if (pick && n >= 0 && n < 4) pick(n); };
    addEventListener('keydown', key); onLeave(() => { run = -1; removeEventListener('keydown', key); });
    const ui = table(host, { key: 'ink', title: 'Ink colors', intro: 'Name the color of the ink and ignore what the word says. You have 45 seconds. Trains you to stop your first impulse.', help: ['Use the buttons or the keys 1 to 4.', 'A wrong answer costs one point.', 'This task depends on telling colors apart. Skip it if that is hard for you.'], reset() { run++; rest(); }, begin: play });
    const rest = () => { ui.stage.innerHTML = card(`<p class="ink" style="color:${INK[1][1]}">Blue</p><p>Here the answer is <b>Yellow</b>.</p>`); };
    async function play() {
      const me = ++run; let ok = 0, bad = 0, ink = -1;
      ui.stage.innerHTML = card(`<p class="big" id="count" role="timer">45</p><p class="ink" id="word"></p><div class="inks">${INK.map(([n, c], i) => `<button data-i="${i}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`);
      ui.side.innerHTML = '<p class="now" id="info" role="status">0 right</p><div class="acts"><button class="alt" id="quit">Stop</button></div>'; $('quit').onclick = () => { run++; pick = null; rest(); ui.setup(); };
      const next = () => { let i; do i = Math.floor(Math.random() * 4); while (i === ink); ink = i; const w = Math.random() < 0.25 ? i : (i + 1 + Math.floor(Math.random() * 3)) % 4; $('word').textContent = INK[w][0]; $('word').style.color = INK[i][1]; if (!calm) $('word').animate([{ opacity: 0.2 }, { opacity: 1 }], 120); };
      pick = (i) => { if (i === ink) ok++; else bad++; $('info').textContent = `${ok} right${bad ? `, ${bad} wrong` : ''}`; $('word').parentNode.classList.toggle('oops', i !== ink); next(); };
      ui.stage.querySelector('.inks').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b && pick) pick(+b.dataset.i); };
      next(); const end = Date.now() + 45000;
      while (Date.now() < end) { await wait(200); if (run !== me) return; $('count').textContent = Math.max(0, Math.ceil((end - Date.now()) / 1000)); }
      pick = null; const pts = Math.max(0, ok - bad); rest();
      ui.finish(undefined, `${pts} points`, `<p>${ok} right and ${bad} wrong${ok + bad ? `, ${pct(ok / (ok + bad))}% correct` : ''}.</p>${score('ink', pts, ' points')}`);
    }
    rest(); ui.setup();
  } };

  // ---- make 24
  const OPS = [['+', (a, b) => a + b], ['−', (a, b) => a - b], ['×', (a, b) => a * b], ['÷', (a, b) => (b ? a / b : NaN)]];
  function solve(list) { // list of [value, text]; returns the text of a solution or null
    if (list.length === 1) return Math.abs(list[0][0] - 24) < 1e-6 ? list[0][1] : null;
    for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) if (i !== j) for (const [s, f] of OPS) {
      if ((s === '+' || s === '×') && i > j) continue;
      const v = f(list[i][0], list[j][0]); if (!Number.isFinite(v)) continue;
      const r = solve([...list.filter((_, k) => k !== i && k !== j), [v, `(${list[i][1]} ${s} ${list[j][1]})`]]); if (r) return r;
    }
    return null;
  }
  Kit.solve24 = (n) => { const r = solve(n.map((x) => [x, String(x)])); return r && r.slice(1, -1); };
  GAMES.make24 = { title: 'Make 24', open(host) {
    let run = 0, tick = 0; const stop = () => { run++; clearInterval(tick); }; onLeave(stop);
    const ui = table(host, {
      key: 'make24', title: 'Make 24', two: true, solo: 'Just me',
      intro: 'Use all four numbers once, with +, −, × and ÷, to make exactly 24. Trains flexible thinking with numbers.',
      leads: ['Both start at 0 points. First to 5 wins.', 'This player starts with 1 point. First to 5 wins.', 'This player starts with 2 points. First to 5 wins.', 'This player starts with 3 points. First to 5 wins.'],
      help: ['Tap a number, a sign, and another number. The two become one new number.', 'For two: whoever sees it first taps their name, then has 45 seconds to show it. If it fails, the other one gets a try.', 'Work backward from pairs that make 24, such as 3 × 8, 4 × 6 or 12 × 2.'],
      reset() { stop(); rest(); }, begin: play,
    });
    const rest = () => { ui.stage.innerHTML = card(`<div class="nums24">${[4, 7, 8, 8].map((n) => `<i>${n}</i>`).join('')}</div><p>(7 − 8 ÷ 8) × 4 = 24</p>`); };
    const time = (secs, me, on, end) => { clearInterval(tick); const till = Date.now() + secs * 1000; const f = () => { if (run !== me) return clearInterval(tick); const s = Math.ceil((till - Date.now()) / 1000); if (s <= 0) { clearInterval(tick); end(); } else on(s); }; tick = setInterval(f, 250); f(); };
    function play(cfg) {
      stop(); const me = run, pts = [0, 0]; let nums, cells, a = -1, op = -1, past = [], buzz = -1, tried = [], solved = 0;
      if (cfg.lead) pts[cfg.lead > 0 ? 1 : 0] = Math.abs(cfg.lead);
      const fresh = () => { do nums = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 9)); while (!Kit.solve24(nums)); cells = nums.map((v) => ({ v, t: String(v) })); a = op = -1; past = []; buzz = -1; tried = []; };
      const show = (v) => { if (Number.isInteger(v)) return v; for (let d = 2; d < 1000; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-6) return `${Math.round(v * d)}/${d}`; return v.toFixed(2); };
      const locked = () => cfg.two && buzz < 0;
      function paint(msg = '') {
        ui.stage.innerHTML = card(`<p class="big" id="count" role="timer"></p><div class="nums24">${cells.map((c, i) => (c ? `<button data-c="${i}" aria-pressed="${i === a}"${locked() ? ' disabled' : ''}>${show(c.v)}</button>` : '<i class="gone"></i>')).join('')}</div>
          <div class="ops">${OPS.map(([s], i) => `<button data-o="${i}" aria-pressed="${i === op}" aria-label="${['plus', 'minus', 'times', 'divided by'][i]}"${locked() ? ' disabled' : ''}>${s}</button>`).join('')}</div><p class="msg" role="status">${msg}</p>
          ${locked() ? `<div class="buzz">${[0, 1].map((p) => `<button class="go" data-b="${p}"${tried.includes(p) ? ' disabled' : ''}>${esc(cfg.names[p])}</button>`).join('')}</div>` : `<div class="row"><button class="alt" data-x="undo"${past.length ? '' : ' disabled'}>Undo</button>${cfg.two ? '' : '<button class="alt" data-x="skip">Skip</button>'}</div>`}`);
        panel();
      }
      function panel() {
        ui.side.innerHTML = `${cfg.two ? `<ul class="seats">${[0, 1].map((p) => `<li${buzz === p ? ' class="on"' : ''}><b>${esc(cfg.names[p])}</b><span></span><em>${pts[p]}</em></li>`).join('')}</ul><p class="tip">First to 5 points.</p>` : `<p class="now" role="status">${solved} solved</p>`}<div class="acts">${cfg.two && buzz < 0 ? '<button class="alt" id="giveup">Nobody sees it</button>' : ''}<button class="alt" id="quit">End game</button></div>`;
        $('quit').onclick = () => { stop(); rest(); ui.setup(); };
        if ($('giveup')) $('giveup').onclick = () => { const s = Kit.solve24(nums); fresh(); paint(`It was ${s}. Here is a new one.`); };
      }
      function fail() {
        tried.push(buzz); const s = Kit.solve24(nums); clearInterval(tick); buzz = -1; cells = nums.map((v) => ({ v })); past = []; a = op = -1;
        if (tried.length > 1) { fresh(); paint(`It was ${s}. Here is a new one.`); } else paint('Time’s up. Now the other player can try.');
      }
      function win() {
        if (!cfg.two) { solved++; fresh(); return paint('24. Next one.'); }
        clearInterval(tick); pts[buzz]++;
        if (pts[buzz] >= 5) { const w = buzz; stop(); rest(); return ui.finish(w, `${esc(cfg.names[w])} wins ${pts[w]} to ${pts[1 - w]}`); }
        const n = cfg.names[buzz]; fresh(); paint(`Point for ${esc(n)}.`);
      }
      ui.stage.onclick = (e) => {
        if (run !== me) return; const b = e.target.closest('button'); if (!b) return; const { c, o, x, b: z } = b.dataset;
        if (z) { buzz = +z; paint(`${esc(cfg.names[buzz])}, show it.`); return time(45, me, (s) => { if ($('count')) $('count').textContent = s; }, fail); }
        const left = $('count').textContent;
        if (x === 'undo') { cells = past.pop(); a = op = -1; } else if (x === 'skip') { const s = Kit.solve24(nums); fresh(); paint(`It was ${s}.`); $('count').textContent = left; return; }
        else if (o) { if (a >= 0) op = +o; }
        else if (c) {
          if (a < 0 || op < 0 || +c === a) a = +c === a && op < 0 ? -1 : +c;
          else { const v = OPS[op][1](cells[a].v, cells[+c].v); if (Number.isFinite(v)) { past.push(cells.slice()); cells[a] = null; cells[+c] = { v }; a = +c; op = -1; } }
        }
        const rest1 = cells.filter(Boolean);
        if (rest1.length === 1 && Math.abs(rest1[0].v - 24) < 1e-6) { win(); if (!cfg.two && $('count')) $('count').textContent = left; return; }
        paint(rest1.length === 1 ? 'That isn’t 24. Undo and try another way.' : ''); $('count').textContent = left;
      };
      fresh(); paint(cfg.two ? 'Tap your name as soon as you see it.' : '');
      if (!cfg.two) time(180, me, (s) => { if ($('count')) $('count').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, () => { stop(); const s = Kit.solve24(nums); rest(); ui.finish(undefined, `${solved} solved in 3 minutes`, `<p>The last one was ${s} = 24.</p>${score('make24', solved, '')}`); });
    }
    rest(); ui.setup();
  } };
})();
