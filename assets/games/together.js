// Games made for two people: matching pairs, read my mind, secret words and talk cards.
(() => {
  const { $, esc, tile, calm } = Site, { GAMES, table, choice, toggle, wait, shuffle, pass } = Kit;

  // ---- matching pairs
  const FACES = [[0, 1, 0, 0], [4, 2, 2, 0], [5, 3, 5, 0], [1, 0, 3, 1], [2, 5, 1, 0], [3, 0, 6, 0], [0, 5, 4, 0], [1, 4, 2, 0], [4, 1, 5, 0], [2, 0, 0, 2], [5, 2, 3, 0], [3, 4, 1, 1], [0, 3, 2, 0], [1, 5, 6, 2], [4, 3, 4, 1]];
  GAMES.pairs = { title: 'Matching pairs', open(host) {
    let run = 0; Kit.onLeave(() => { run = -1; });
    const ui = table(host, {
      key: 'pairs', title: 'Matching pairs', two: true, solo: 'Just me',
      intro: 'Turn over two tiles and find the ones that match. Trains memory, and a lucky guess can always turn the game around.',
      leads: ['Both start at 0 pairs.', 'This player starts with 1 pair.', 'This player starts with 2 pairs.', 'This player starts with 4 pairs.'],
      extra: (s) => choice('size', 'Board', [[16, '16 tiles'], [20, '20 tiles'], [30, '30 tiles']], s.size || 20),
      help: ['A match earns another turn.', 'Say where you saw a tile out loud, or keep quiet and hope. That is part of the fun.'],
      reset() { run++; show(); }, begin: play,
    });
    const grid = (n, html) => { const c = n === 16 ? 4 : 5; ui.stage.innerHTML = `<div class="felt"><div class="cards" style="--n:${c}">${html}</div></div>`; };
    const show = () => grid(20, FACES.concat(FACES.slice(0, 5)).map((f, i) => `<button class="card2${i % 3 ? '' : ' up'}" tabindex="-1" aria-hidden="true"><span class="bk"></span><span class="fr">${tile(f)}</span></button>`).join(''));
    function play(cfg) {
      const me = ++run, n = +cfg.size, deck = shuffle(shuffle(FACES.map((_, i) => i)).slice(0, n / 2).flatMap((f) => [f, f]));
      const got = [0, 0], gone = new Set(); let open = [], turn = cfg.two ? cfg.game % 2 : 0, tries = 0, busy = false;
      if (cfg.lead) got[cfg.lead > 0 ? 1 : 0] = [0, 1, 2, 4][Math.abs(cfg.lead)];
      grid(n, deck.map((f, i) => `<button class="card2" data-i="${i}" aria-label="Tile ${i + 1}, face down"><span class="bk"></span><span class="fr">${tile(FACES[f])}</span></button>`).join(''));
      const cards = [...ui.stage.querySelectorAll('.card2')];
      const set = (i, up) => { cards[i].classList.toggle('up', up); cards[i].setAttribute('aria-label', up ? `Tile ${i + 1}, picture ${deck[i] + 1}` : `Tile ${i + 1}, face down`); };
      const panel = (msg = '') => {
        ui.side.innerHTML = `${cfg.two ? `<ul class="seats">${[0, 1].map((p) => `<li${turn === p ? ' class="on"' : ''}><b>${esc(cfg.names[p])}</b><span>pairs</span><em>${got[p]}</em></li>`).join('')}</ul><p class="now" role="status">${msg} ${esc(cfg.names[turn])}, your turn.</p>` : `<p class="now" role="status">${gone.size / 2} of ${n / 2} pairs, ${tries} tries</p>`}<div class="acts"><button class="alt" id="quit">End game</button></div>`;
        $('quit').onclick = () => { run++; show(); ui.setup(); };
      };
      ui.stage.firstElementChild.onclick = async (e) => {
        const b = e.target.closest('.card2'); if (!b || busy || run !== me) return; const i = +b.dataset.i;
        if (gone.has(i) || open.includes(i)) return;
        set(i, true); open.push(i); if (open.length < 2) return;
        busy = true; tries++; const [x, y] = open, hit = deck[x] === deck[y];
        await wait(hit ? 450 : 1100); if (run !== me) return;
        if (hit) { gone.add(x).add(y); cards[x].classList.add('won', 'p' + turn); cards[y].classList.add('won', 'p' + turn); got[turn]++; } else { set(x, false); set(y, false); if (cfg.two) turn = 1 - turn; }
        open = []; busy = false;
        if (gone.size === n) return ui.finish(cfg.two ? (got[0] === got[1] ? -1 : got[0] > got[1] ? 0 : 1) : undefined, cfg.two ? (got[0] === got[1] ? 'It’s a draw' : `${esc(cfg.names[got[0] > got[1] ? 0 : 1])} wins ${Math.max(...got)} to ${Math.min(...got)}`) : `All pairs in ${tries} tries`, cfg.two ? '' : `<p>${tries <= n * 0.75 ? 'That is very few.' : 'Fewer tries means you remembered more.'}</p>`);
        panel(hit ? 'A match. Go again.' : '');
      };
      panel();
    }
    show(); ui.setup();
  } };

  // ---- read my mind
  GAMES.mind = { title: 'Read my mind', open(host) {
    let run = 0; Kit.onLeave(() => { run = -1; });
    const ui = table(host, {
      key: 'mind', title: 'Read my mind', two: true,
      intro: 'One of you answers a question in secret and the other guesses the answer. You score as a team, so nobody loses.',
      extra: (s) => choice('rounds', 'Questions', [[6, '6'], [10, '10'], [16, '16']], s.rounds || 10),
      help: ['Answer honestly, not cleverly.', 'After each reveal, ask one thing about the answer. A wrong guess is the best part, because you learn something new.'],
      reset() { run++; rest(); }, begin: play,
    });
    const rest = () => { ui.stage.innerHTML = '<div class="drill on-blue"><div class="heads" aria-hidden="true"><svg viewBox="0 0 400 220"><path d="M60 220V150C20 110 40 30 110 30C170 30 190 70 186 108L200 134L184 140V170H150V220Z" fill="#f2c14e"/><path d="M340 220V150C380 110 360 30 290 30C230 30 210 70 214 108L200 134L216 140V170H250V220Z" fill="#c9dcd9"/><path d="M85 95A30 30 0 0 1 145 95A30 30 0 0 1 85 95Z" fill="#24505a"/><path d="M290 65L320 95L290 125L260 95Z" fill="#e07a5f"/></svg></div></div>'; };
    async function play(cfg) {
      const me = ++run, total = +cfg.rounds, seen = Kit.data.mindSeen || [], idx = TOGETHER.mind.map((_, i) => i);
      let pool = shuffle(idx.filter((i) => !seen.includes(i))); if (pool.length < total) { pool = pool.concat(shuffle(idx.filter((i) => seen.includes(i)))); Kit.save((d) => { d.mindSeen = []; }); }
      const qs = pool.slice(0, total); let hits = 0;
      ui.side.innerHTML = '<p class="now" id="info" role="status"></p><div class="acts"><button class="alt" id="quit">End game</button></div>'; $('quit').onclick = () => { run++; rest(); ui.setup(); };
      const ask = (head, q, small) => new Promise((ok) => {
        ui.stage.innerHTML = `<div class="drill on-blue asks"><p class="kick">${head}</p><h2>${q[0]}</h2>${small ? `<p>${small}</p>` : ''}<div class="answers">${q.slice(1).map((a, i) => `<button data-a="${i}">${a}</button>`).join('')}</div></div>`;
        ui.stage.querySelector('.answers').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) ok(+b.dataset.a); };
      });
      for (let k = 0; k < total; k++) {
        const q = TOGETHER.mind[qs[k]], who = (k + cfg.game) % 2, A = esc(cfg.names[who]), B = esc(cfg.names[1 - who]);
        $('info').textContent = `Question ${k + 1} of ${total}. ${hits} right so far.`;
        await pass(ui.stage, cfg.names[who], 'This question is about you. Answer in secret.'); if (run !== me) return;
        const a = await ask(`${A} answers`, q); if (run !== me) return;
        await pass(ui.stage, cfg.names[1 - who], `Now guess what ${A} chose.`); if (run !== me) return;
        const g = await ask(`${B} guesses`, q, `What did ${A} choose?`); if (run !== me) return;
        const ok = a === g; if (ok) hits++;
        Kit.save((d) => { d.mindSeen = [...new Set([...(d.mindSeen || []), qs[k]])]; });
        $('info').textContent = `Question ${k + 1} of ${total}. ${hits} right so far.`;
        await new Promise((next) => {
          ui.stage.innerHTML = `<div class="drill on-blue asks"><p class="kick">${ok ? 'You know each other' : 'Something new'}</p><h2>${A} chose “${q[a + 1]}”</h2><p>${ok ? `${B} guessed it. ${A}, when was the last time that was true?` : `${B} guessed “${q[g + 1]}”. ${A}, tell the story behind your answer.`}</p><button class="go">${k + 1 < total ? 'Next question' : 'See how you did'}</button></div>`;
          const b = ui.stage.querySelector('button'); b.focus({ preventScroll: true }); b.onclick = next;
        });
        if (run !== me) return;
      }
      rest(); ui.finish(undefined, `${hits} of ${total} as a team`, `<p>${hits / total >= 0.7 ? 'You know each other very well. Try the deep talk cards next.' : hits / total >= 0.4 ? 'With four choices, pure luck gives about one in four. You did better than that.' : 'Plenty of new things to find out. Which answer surprised you most?'}</p>`);
    }
    rest(); ui.setup();
  } };

  // ---- secret words: a team word game where each player sees a different key
  GAMES.words = { title: 'Secret words', open(host) {
    let run = 0; Kit.onLeave(() => { run = -1; });
    const ui = table(host, {
      key: 'words', title: 'Secret words', two: true,
      intro: 'You’re one team. Each of you knows which words the other must find. Give a one-word clue that connects several of them, and stay away from the traps.',
      extra: (s) => `${choice('lang', 'Words in', [['en', 'English'], ['vi', 'Tiếng Việt']], s.lang || 'en')}${choice('turns', 'Clues allowed', [[11, '11, relaxed'], [9, '9, normal'], [7, '7, hard']], s.turns || 9)}`,
      help: ['There are 25 words, and 15 of them are goals. Each of you sees nine goals and three traps for the other person. Three goals are on both keys.', 'Say one word and a number. “Water, 3” means that three of the words fit water.', 'A goal lets the guesser continue. An ordinary word ends the turn. A trap ends the game.', 'The clue may not be a word on the board, or part of one.'],
      reset() { run++; rest(); }, begin: play,
    });
    const rest = () => grid(shuffle(TOGETHER.words.en, Site.random(4)).slice(0, 25), (i) => ([2, 8, 11, 17, 19].includes(i) ? 'goal' : i === 13 ? 'trap' : ''), false);
    const grid = (list, cls, live, extra = '') => { ui.stage.innerHTML = `<div class="felt words">${extra}<div class="wordgrid">${list.map((w, i) => `<button data-w="${i}" class="${cls(i)}"${live ? '' : ' disabled'}>${esc(w)}</button>`).join('')}</div></div>`; };
    async function play(cfg) {
      const me = ++run, list = shuffle(TOGETHER.words[cfg.lang]).slice(0, 25), o = shuffle([...Array(25).keys()]);
      // key[p] is what player p sees: goals and traps for the other player.
      const key = [{ goal: new Set(o.slice(0, 9)), trap: new Set([o[9], o[15], o[16]]) }, { goal: new Set(o.slice(6, 15)), trap: new Set([o[0], o[15], o[17]]) }];
      const all = new Set(o.slice(0, 15)), found = new Set(), dull = [new Set(), new Set()]; let left = +cfg.turns, giver = cfg.game % 2;
      const info = (t) => { ui.side.innerHTML = `<ul class="facts"><li><b>${15 - found.size}</b> goals left</li><li><b>${left}</b> ${left === 1 ? 'clue' : 'clues'} left</li></ul><p class="now" role="status">${t}</p><div class="acts"><button class="alt" id="quit">End game</button></div>`; $('quit').onclick = () => { run++; rest(); ui.setup(); }; };
      const over = (title, text) => { grid(list, (i) => (found.has(i) ? 'found' : all.has(i) ? 'goal' : key[0].trap.has(i) || key[1].trap.has(i) ? 'trap' : ''), false); ui.finish(undefined, title, `<p>${text}</p>`); };
      while (left > 0) {
        if (![...key[giver].goal].some((i) => !found.has(i))) giver = 1 - giver;
        const g = 1 - giver, G = esc(cfg.names[giver]), H = esc(cfg.names[g]), k = key[giver];
        info(`${G} gives the clue.`);
        await pass(ui.stage, cfg.names[giver], `Only you may look. You’ll see the words that ${H} must find.`, 'Show my key'); if (run !== me) return;
        info(`${G}, think of a clue. Don’t say it yet.`);
        await new Promise((ok) => { grid(list, (i) => (found.has(i) ? 'found' : k.goal.has(i) ? 'goal' : k.trap.has(i) ? 'trap' : ''), false, '<p class="legend"><i class="goal"></i>goal <i class="trap"></i>trap <i class="found"></i>found</p>'); ui.stage.querySelector('.felt').insertAdjacentHTML('beforeend', '<button class="go wide">I have a clue. Hide the key</button>'); ui.stage.querySelector('.go').onclick = ok; }); if (run !== me) return;
        let hits = 0, end = '';
        info(`${G}, say your clue and the number. ${H}, tap the words you think of.`);
        await new Promise((ok) => {
          const draw = () => { grid(list, (i) => (found.has(i) ? 'found' : dull[g].has(i) ? 'dull' : ''), true); ui.stage.querySelector('.felt').insertAdjacentHTML('beforeend', `<button class="alt wide" id="stop">${hits ? 'Stop guessing' : 'Skip this clue'}</button>`); $('stop').onclick = ok; };
          ui.stage.onclick = (e) => {
            const b = e.target.closest('[data-w]'); if (!b || run !== me) return; const i = +b.dataset.w;
            if (found.has(i) || dull[g].has(i)) return;
            if (k.trap.has(i)) { end = 'trap'; return ok(); }
            if (k.goal.has(i)) { hits++; found.add(i); draw(); info(`Yes, that was one. ${H}, go on or stop.`); if (found.size === 15 || ![...k.goal].some((x) => !found.has(x))) ok(); return; }
            dull[g].add(i); end = list[i]; ok();
          };
          draw();
        });
        ui.stage.onclick = null; if (run !== me) return;
        left--;
        if (end === 'trap') return over('You hit a trap', `You found ${found.size} of 15 goals. The next clue will be a safer one.`);
        if (found.size === 15) return over('You found them all', `Every goal, with ${left} ${left === 1 ? 'clue' : 'clues'} to spare.`);
        info(end ? `“${esc(end)}” was an ordinary word, so the turn ends.` : `Turn over. ${hits} found.`);
        grid(list, (i) => (found.has(i) ? 'found' : ''), false); await wait(calm ? 900 : 1700); if (run !== me) return;
        giver = 1 - giver;
      }
      over('Out of clues', `You found ${found.size} of 15 goals. Try clues that join three words at once.`);
    }
    rest(); ui.setup();
  } };

  // ---- talk cards
  GAMES.talk = { title: 'Talk cards', open(host, option) {
    const S = TOGETHER.talk; let set = 0, at = 0, order = [];
    host.innerHTML = `<main class="table"><div class="stage talk" id="stage"></div><aside class="panel"><a class="back" href="#">All games</a><h1>Talk cards</h1><p class="intro">Questions to answer together, over dinner or on a walk. Both of you answer every card, and take turns going first. There is nothing to win.</p><div id="side"></div>
      <details class="how"><summary>Why this works</summary><p>In a well-known study by Arthur Aron and others (1997), pairs who asked each other more and more personal questions felt closer afterward than pairs who made small talk. Taking turns matters. <a href="https://ggia.berkeley.edu/practice/36_questions_for_increasing_closeness" target="_blank" rel="noopener">Read more at Greater Good in Action</a>.</p></details></aside></main>`;
    const mix = () => { order = shuffle(S[set].q.map((_, i) => i)); at = 0; };
    function draw(back) {
      const q = S[set].q[order[at]], first = Kit.data.names[(at + set) % 2];
      $('stage').innerHTML = `<div class="felt"><article class="talkcard s${set}"><div class="band" aria-hidden="true">${Site.pattern(set * 100 + order[at], 6).map(tile).join('')}</div><h2 aria-live="polite">${q}</h2><p>${esc(first)} goes first</p></article></div>`;
      if (!calm) $('stage').querySelector('article').animate([{ transform: `translateX(${back ? -40 : 40}px) rotate(${back ? -2 : 2}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
      $('side').innerHTML = `${choice('set', 'How deep?', S.map((s, i) => [i, s.name]), set)}<p class="tip">${S[set].text} Card ${at + 1} of ${order.length}.</p><div class="acts"><button class="go" id="nx">Next card</button><button class="alt" id="pv"${at ? '' : ' disabled'}>Back</button></div>`;
      $('nx').onclick = () => { if (!at) Kit.played('talk'); if (++at >= order.length) mix(); draw(); $('nx').focus(); };
      $('pv').onclick = () => { at--; draw(true); };
      $('side').querySelector('fieldset').onchange = (e) => { set = +e.target.value; mix(); draw(); $('side').querySelector(':checked').focus(); };
    }
    mix();
    if (option === 'today') { const t = Kit.todayTalk(); set = t.set; order = [t.i, ...shuffle(S[set].q.map((_, i) => i).filter((i) => i !== t.i))]; }
    draw();
  } };
  Kit.todayTalk = () => { const d = Kit.dayNumber(), set = [0, 0, 1, 0, 1, 1, 2][d % 7], n = TOGETHER.talk[set].q.length, i = (d * 7) % n; return { set, i, q: TOGETHER.talk[set].q[i] }; };
})();
