// The daily page: a quote, today's exercises chosen from the test results, a question for two, and the mosaic of days.
(() => {
  const { $, esc, store, summary, tile, pattern, calm } = Site;
  Site.header('daily');
  const KEY = 'iqeq.daily', P = DAILY.practices;
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const back = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return key(d); };
  const today = back(0), num = (() => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); })();
  const load = () => ({ days: {}, notes: [], cards: [], short: false, skip: 0, ...(store.get(KEY) || {}) });
  let data = load();
  const save = (f) => { data = load(); f(data); store.set(KEY, data); };
  const games = () => store.get('iqeq.games') || {};

  // ---- what the test results point to
  function focus() {
    const boost = {}, why = {}, game = {}, gameWhy = {}, add = (ids, text) => ids.forEach((id) => { boost[id] = (boost[id] || 0) + 1; why[id] = why[id] || text; });
    const iq = store.get('iqeq.iq'), areas = iq && iq.areas ? Object.entries(iq.areas).filter(([, v]) => Number.isFinite(v)) : [];
    const low = (o, keys) => keys.filter((k) => Number.isFinite(+o[k])).sort((a, b) => o[a] - o[b])[0];
    if (areas.length > 1) {
      areas.sort((a, b) => a[1] - b[1]); const [k, v] = areas[0], NAMES = { verbal: 'words', visual: 'shapes and space', reasoning: 'reasoning', memory: 'memory', speed: 'speed' };
      if (areas[areas.length - 1][1] - v >= 10) {
        (DAILY.games[k] || []).forEach((g) => { game[g] = 2; gameWhy[g] = `Because ${NAMES[k]} had the most room to grow in your IQ test.`; });
        if (k === 'verbal' || k === 'memory') add(['recall'], `Because ${NAMES[k]} had the most room to grow in your IQ test.`);
      }
    }
    const eq = summary('eq'), pe = summary('personality'), st = summary('stress'), re = summary('relationships'), va = summary('values');
    if (eq && eq.scores) {
      const k = low(eq.scores, ['see', 'know', 'self', 'others']);
      if (k) add({ see: ['faces', 'faces', 'ask'], know: ['label', 'reframe', 'faces'], self: ['label', 'reframe', 'sit', 'diary'], others: ['ask', 'reach', 'diary'] }[k], `Because ${{ see: 'reading faces', know: 'understanding emotions', self: 'managing your own emotions', others: 'handling emotions with others' }[k]} was the lowest part of your EQ test.`);
    }
    if (st && st.scores) {
      const s = st.scores, k = low(s, ['act', 'reach', 'reframe', 'rest']), d = ['avoid', 'dwell'].filter((x) => s[x] >= 50).sort((a, b) => s[b] - s[a])[0];
      if (d) add(d === 'dwell' ? ['diary', 'sit', 'label'] : ['plan', 'label'], d === 'dwell' ? 'Because you tend to replay things under stress.' : 'Because you tend to put things off under stress.');
      if (k) add({ act: ['plan'], reach: ['reach', 'ask'], reframe: ['reframe', 'diary'], rest: ['sleep', 'walk', 'sit'] }[k], 'Because this habit had the most room to grow in your stress test.');
    }
    if (re && re.scores) { if (re.scores.avoidance >= 3.5) add(['ask', 'reach'], 'Because opening up takes you some effort, according to your closeness test.'); if (re.scores.anxiety >= 3.5) add(['label', 'diary'], 'Because worry about closeness came up in your closeness test.'); }
    if (pe && pe.scores) { if (pe.scores.AT < 45) add(['diary', 'sit'], 'Because your type ends in T, which often means being hard on yourself.'); if (pe.scores.JP < 45) add(['plan'], 'Because you like to keep things open, and one clear plan helps the important things happen.'); }
    if (va && va.scores && (va.scores.gaps || []).length) add(['plan'], `Because ${String(va.scores.gaps[0])} gets too little room right now.`);
    return { boost, why, game, gameWhy, count: [iq, eq, pe, st, re, va].filter(Boolean).length };
  }
  const F = focus();

  function draw(ids, weight, seed, not = []) { // a repeatable weighted choice
    let list = ids.filter((i) => !not.includes(i)); if (!list.length) list = ids;
    const w = list.map((i) => 1 + 2 * (weight[i] || 0)); let r = Site.random(seed)() * w.reduce((a, b) => a + b, 0);
    return list.find((_, i) => (r -= w[i]) < 0) || list[0];
  }
  const slotIds = (s) => Object.keys(P).filter((k) => P[k].slot === s);
  const due = () => data.cards.filter((c) => c.next <= today && c.last !== today);
  function choose() {
    if (data.days[today] && data.days[today].set) return;
    const y = (data.days[back(1)] || {}).set || {};
    save((d) => {
      d.days[today] = { done: [], ...(d.days[today] || {}), set: { body: num % 3 === 2 ? 'sleep' : draw(['walk'], {}, num), learn: 'recall', feel: draw(slotIds('feel'), F.boost, num * 7 + 1, [y.feel]), game: draw(DAILY.games.all.concat(Object.keys(F.game).filter((g) => !DAILY.games.all.includes(g))), F.game, num * 7 + 2, [y.game]) } };
      for (const k of Object.keys(d.days)) if (k < back(400)) delete d.days[k];
    });
  }
  choose();
  const day = () => data.days[today];
  const isDone = (slot) => day().done.includes(slot) || (slot === 'game' && Object.keys((games().played || {})[today] || {}).length > 0);
  const slots = () => (data.short ? ['feel', 'game'] : ['body', 'learn', 'feel', 'game']);
  function mark(slot, on = true) { save((d) => { const x = d.days[today]; x.done = x.done.filter((s) => s !== slot); if (on) x.done.push(slot); }); }

  // ---- page
  const SURE = { 3: 'Well supported', 2: 'Some good studies', 1: 'Early or weak evidence' };
  const NAMES = { body: 'Body', learn: 'Learning', feel: 'Feelings and people', game: 'Game' };
  let open = null, timer = null;
  $('app').innerHTML = `<main class="daily">
    <section class="on-blue pad top"><div class="wrap"><div><p class="date">${new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1 class="sr">Daily practice</h1><blockquote id="quote" aria-live="polite"></blockquote><button class="alt" id="other">Another quote</button></div><div class="ring" id="ring"></div></div></section>
    <section class="sec pad"><div class="wrap"><div class="headline"><div><h2>Today</h2><p class="lead" id="basis"></p></div><fieldset class="pick" id="len"><legend class="sr">How much time do you have?</legend><label><input type="radio" name="len" value="full"><span>Full day</span></label><label><input type="radio" name="len" value="short"><span>Short day</span></label></fieldset></div><ul class="tasks" id="tasks"></ul></div></section>
    <section class="sec pad" id="planBox"><div class="wrap"><h2>Your own steps</h2><p class="lead">The steps you added from your test results. Tick one when you did it today. It comes back tomorrow.</p><ul class="plan" id="plan"></ul></div></section>
    <section class="pad two"><div class="wrap"><div><h2>For the two of you tonight</h2><p id="talk"></p><div class="row"><a class="go" id="duo"></a><a class="alt" href="games.html#talk/today">More questions</a></div></div><div class="mosaic" aria-hidden="true">${pattern(num, 8).map(tile).join('')}</div></div></section>
    <section class="sec pad"><div class="wrap split"><div><h2 id="runTitle"></h2><p class="lead" id="runText"></p></div><div><ol class="days" id="days"></ol></div></div></section>
    <section class="sec pad"><div class="wrap"><h2>What really helps</h2><p class="lead">No exercise is a shortcut to a much higher IQ. These things do make you sharper, calmer or better with people, in order of how sure researchers are.</p><ul class="proof">${DAILY.evidence.map(([a, b, c, u]) => `<li><b>${a}</b><em class="${b.toLowerCase()}">${b}</em><span>${c} <a href="${u}" target="_blank" rel="noopener">Source</a></span></li>`).join('')}</ul></div></section>
    <section class="sec pad" id="notesBox"><div class="wrap"><details class="old"><summary><h2>Your earlier notes</h2></summary><ul id="notes"></ul></details></div></section></main>`;

  function quote() { const [q, who, src] = DAILY.quotes[(num + data.skip) % DAILY.quotes.length], long = q.length > 90; $('quote').innerHTML = `<p class="${long ? 'long' : ''}">${q}</p><footer><b>${who}</b>${src}</footer>`; }
  $('other').onclick = () => { save((d) => { d.skip++; }); quote(); if (!calm) $('quote').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 220); };

  function ring() {
    const s = slots(), n = s.filter(isDone).length, art = pattern(num + 3, 4);
    $('ring').innerHTML = `<div class="four" style="--k:${s.length > 2 ? 2 : 1}" aria-hidden="true">${s.map((k, i) => `<span class="${isDone(k) ? 'on' : ''}">${tile(art[i])}</span>`).join('')}</div><p role="status">${n === s.length ? 'All done for today' : `${n} of ${s.length} done`}</p>`;
  }
  function task(slot) {
    const id = day().set[slot];
    if (slot === 'game') { const [t, href, m, text] = DAILY.gameText[id]; return { id, title: t, mins: m, text, href: `games.html${href}`, because: F.gameWhy[id] }; }
    if (slot === 'learn' && due().length && !day().done.includes('learn')) { const c = due()[0]; return { id: 'again', title: `Remember: ${c.topic}`, mins: 3, tool: 'again', card: c, how: ['Write what you still know, without looking.', 'Then compare it with your first note.'], why: P.recall.why, src: P.recall.src, sure: 3, because: 'You learned this earlier. Now is a good moment to bring it back.' }; }
    return { id, ...P[id], because: F.why[id] };
  }
  function tasks() {
    $('len').querySelector(`[value=${data.short ? 'short' : 'full'}]`).checked = true;
    const mins = slots().reduce((n, s) => n + task(s).mins, 0);
    $('basis').textContent = `${slots().length} things, about ${mins} minutes. ${F.count ? 'Chosen with your test results in mind.' : 'Take a test or two, and this list will adapt to your results.'}`;
    $('tasks').innerHTML = slots().map((s) => {
      const t = task(s), done = isDone(s), on = open === s;
      return `<li class="${done ? 'done' : ''}${on ? ' open' : ''}" data-s="${s}"><div class="line"><button class="tick" data-do="tick" aria-pressed="${done}" aria-label="${esc(t.title)}: ${done ? 'done' : 'mark as done'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5L10 17.5L19 7"/></svg></button><div><small>${NAMES[s]}, ${t.mins} min</small><h3>${esc(t.title)}</h3>${t.because ? `<p>${esc(t.because)}</p>` : t.text ? `<p>${t.text}</p>` : ''}</div>${t.href ? `<a class="alt" href="${t.href}">Play</a>` : `<button class="alt" data-do="open" aria-expanded="${on}">${on ? 'Close' : 'Open'}</button>`}</div>${on ? `<div class="in">${body(s, t)}</div>` : ''}</li>`;
    }).join('');
    if (open) wire(open, task(open));
    ring();
  }
  const note = (id) => (data.notes.find((n) => n.d === today && n.id === id) || {}).text || '';
  const can = { feel: true, body: true, game: false };
  function body(s, t) {
    const tool = {
      timer: () => `<div class="clock"><b id="left" role="timer">${(t.times || [t.mins])[(t.times || [0]).indexOf(t.mins)] || t.mins}:00</b><div class="row">${t.times.map((m) => `<button class="min" data-min="${m}" aria-pressed="${m === t.mins}">${m} min</button>`).join('')}<button class="go" data-do="run">Start</button></div></div>`,
      write: () => `<label class="field">${t.ask}<textarea rows="5" id="text">${esc(note(t.id))}</textarea></label><button class="go" data-do="write">Save and finish</button>`,
      feel: () => `<div class="moods">${DAILY.feelings.map(([g, l]) => `<fieldset><legend>${g}</legend>${l.map((w) => `<label><input type="radio" name="mood" value="${w}"${note('label').startsWith(`I feel ${w} `) ? ' checked' : ''}><span>${w}</span></label>`).join('')}</fieldset>`).join('')}</div><label class="field">I feel this because…<textarea rows="2" id="text">${esc((note('label').split(' because ')[1]) || '')}</textarea></label><p class="err" id="err" role="alert"></p><button class="go" data-do="mood">Save and finish</button>`,
      plan: () => '<div class="ifthen"><label class="field">If…<input id="if" placeholder="I put the kettle on in the morning"></label><label class="field">then I will…<input id="then" placeholder="write down my first task"></label></div><p class="err" id="err" role="alert"></p><button class="go" data-do="plan">Add to my steps</button>',
      bed: () => '<label class="field">I need to get up at<input type="time" id="up" value="07:00"></label><p class="bed" id="bed" aria-live="polite"></p><button class="go" data-do="tick2">I set the alarm</button>',
      recall: () => '<label class="field">What did you learn about?<input id="topic" maxlength="80" placeholder="How vaccines work"></label><label class="field">What you remember, without looking<textarea rows="5" id="text"></textarea></label><p class="err" id="err" role="alert"></p><button class="go" data-do="learn">Save and ask me again</button>',
      again: () => `<label class="field">What you still know about ${esc(t.card.topic)}<textarea rows="4" id="text"></textarea></label><button class="go" data-do="show">Compare with my note</button><div id="reveal" hidden><p class="was">${esc(t.card.text)}</p><div class="row"><button class="go" data-do="knew">I remembered most of it</button><button class="alt" data-do="forgot">I forgot most of it</button></div></div>`,
      check: () => '<button class="go" data-do="tick2">I did it</button>',
    }[t.tool]();
    return `<ol class="how2">${t.how.map((h) => `<li>${h}</li>`).join('')}</ol><div class="tool">${tool}</div><p class="because"><b>${SURE[t.sure]}.</b> ${t.why} <a href="${t.src[1]}" target="_blank" rel="noopener">${t.src[0]}</a></p>${can[s] ? '<button class="swap" data-do="swap">Give me a different one</button>' : ''}`;
  }
  function wire(s, t) {
    if (t.tool === 'bed') { const f = () => { const [h, m] = ($('up').value || '07:00').split(':').map(Number), at = (n) => { const x = ((h * 60 + m - n) % 1440 + 1440) % 1440; return `${(x / 60 | 0) % 12 || 12}:${String(x % 60).padStart(2, '0')} ${x < 720 ? 'AM' : 'PM'}`; }; $('bed').innerHTML = `Be in bed by <b>${at(8 * 60)}</b>, and no later than <b>${at(7 * 60 + 20)}</b>.`; }; $('up').oninput = f; f(); }
    if (timer && timer.s === s) paintTimer();
  }
  const keep = (id, title, text) => save((d) => { d.notes = d.notes.filter((n) => !(n.d === today && n.id === id)); if (text) d.notes.unshift({ d: today, id, title, text }); d.notes = d.notes.slice(0, 300); });
  const finish = (s) => { mark(s); open = null; tasks(); mosaic(); notes(); const b = document.querySelector(`[data-s=${s}] .tick`); if (b) b.focus({ preventScroll: true }); };
  function stopTimer() { if (timer) clearInterval(timer.i); timer = null; }
  function paintTimer() { if (!timer || !$('left')) return; const s = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)); $('left').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; const r = document.querySelector('[data-do=run]'); if (r) r.textContent = 'Stop'; }
  function chime(ac) { if (!ac) return; [523, 659, 784].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.22; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.4); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.5); }); }

  $('tasks').addEventListener('click', (e) => {
    const b = e.target.closest('button'), li = e.target.closest('li[data-s]'); if (!b || !li) return;
    const s = li.dataset.s, t = task(s), act = b.dataset.do;
    if (b.dataset.min) { stopTimer(); li.querySelectorAll('.min').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('left').textContent = `${b.dataset.min}:00`; li.querySelector('[data-do=run]').textContent = 'Start'; return; }
    if (act === 'open') { open = open === s ? null : s; tasks(); const o = document.querySelector(`[data-s=${s}] [data-do=open]`); o && o.focus({ preventScroll: true }); }
    if (act === 'tick') { mark(s, !day().done.includes(s)); tasks(); mosaic(); document.querySelector(`[data-s=${s}] .tick`).focus({ preventScroll: true }); }
    if (act === 'tick2') finish(s);
    if (act === 'swap') { stopTimer(); const now = day().set[s], ids = slotIds(s), next = ids[(ids.indexOf(now) + 1) % ids.length]; save((d) => { d.days[today].set[s] = next; }); tasks(); const w = document.querySelector('[data-do=swap]'); w && w.focus({ preventScroll: true }); }
    if (act === 'run') {
      if (timer) { stopTimer(); return tasks(); }
      const m = +li.querySelector('.min[aria-pressed=true]').dataset.min; let ac = null; try { ac = new AudioContext(); } catch { /* no sound */ }
      timer = { s, end: Date.now() + m * 60000 }; timer.i = setInterval(() => { paintTimer(); if (Date.now() >= timer.end) { stopTimer(); chime(ac); finish(s); } }, 500); paintTimer();
    }
    if (act === 'write') { keep(t.id, t.title, $('text').value.trim()); finish(s); }
    if (act === 'mood') { const m = li.querySelector('[name=mood]:checked'); if (!m) { $('err').textContent = 'Choose the word that fits best first.'; return; } const x = $('text').value.trim(); keep('label', 'What you felt', `I feel ${m.value}${x ? ` because ${x}` : ' '}`); finish(s); }
    if (act === 'plan') { const a = $('if').value.trim().replace(/^if /i, ''), z = $('then').value.trim().replace(/^(then )?(i will )?/i, ''); if (!a || !z) { $('err').textContent = 'Fill in both parts first.'; return; } const text = `If ${a}, then I will ${z}${/[.!?]$/.test(z) ? '' : '.'}`; if (!Site.plan.has(text)) Site.plan.toggle(text, 'Daily practice'); finish(s); plan(); }
    if (act === 'learn') { const a = $('topic').value.trim(), x = $('text').value.trim(); if (!a || !x) { $('err').textContent = 'Write the topic and what you remember first.'; return; } save((d) => { d.cards.unshift({ topic: a, text: x, step: 0, last: today, next: back(-1) }); d.cards = d.cards.slice(0, 200); }); keep('recall', `Learned: ${a}`, x); finish(s); }
    if (act === 'show') { $('reveal').hidden = false; b.hidden = true; $('reveal').querySelector('button').focus(); }
    if (act === 'knew' || act === 'forgot') { const c = t.card; save((d) => { const x = d.cards.find((y) => y.topic === c.topic && y.text === c.text), GAP = [1, 3, 7, 21, 60]; x.step = act === 'knew' ? Math.min(GAP.length - 1, x.step + 1) : 0; x.last = today; x.next = back(-GAP[x.step]); }); finish(s); }
  });
  $('tasks').addEventListener('input', () => { if ($('err')) $('err').textContent = ''; });
  $('len').onchange = (e) => { save((d) => { d.short = e.target.value === 'short'; }); open = null; stopTimer(); tasks(); };

  // ---- own steps: ticks are for today only and stay in this page's data
  function plan() {
    const list = Site.plan.all().filter((s) => !s.done), did = day().steps || [];
    $('planBox').hidden = !list.length;
    $('plan').innerHTML = list.map((s) => `<li><label><input type="checkbox" value="${esc(s.id)}"${did.includes(s.id) ? ' checked' : ''}><span>${esc(s.text)}</span></label></li>`).join('');
  }
  $('plan').onchange = (e) => { save((d) => { const x = d.days[today]; x.steps = (x.steps || []).filter((i) => i !== e.target.value); if (e.target.checked) x.steps.push(e.target.value); }); mosaic(); };

  // ---- for two
  const talk = Kit.todayTalk(), duo = [['mind', 'Play Read my mind'], ['caro', 'Play Cờ ca rô'], ['words', 'Play Secret words'], ['domino', 'Play Dominoes'], ['pairs', 'Play Matching pairs'], ['chess', 'Play Chess'], ['xiangqi', 'Play Chinese chess']][num % 7];
  $('talk').textContent = talk.q; $('duo').href = `games.html#${duo[0]}`; $('duo').textContent = duo[1];

  // ---- the mosaic of days: a missed day leaves a gap but doesn't end the run
  const active = (k) => { const d = data.days[k]; return !!((d && (d.done.length || (d.steps || []).length)) || Object.keys((games().played || {})[k] || {}).length); };
  function mosaic() {
    const art = pattern(2026, 28), base = num % 28;
    let run = 0, miss = 0; for (let i = active(today) ? 0 : 1; i < 400 && miss < 2; i++) if (active(back(i))) { run++; miss = 0; } else miss++;
    const list = Array.from({ length: 28 }, (_, i) => back(27 - i)), n = list.filter(active).length;
    $('days').innerHTML = list.map((k, i) => { const on = active(k), d = new Date(k + 'T12:00'); return `<li class="${on ? 'on' : ''}${k === today ? ' now' : ''}" title="${d.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}: ${on ? 'practiced' : 'no practice'}">${on ? tile(art[(base + i) % 28]) : `<i>${d.getDate()}</i>`}</li>`; }).join('');
    $('days').setAttribute('aria-label', `${n} of the last 28 days practiced`);
    $('runTitle').textContent = run > 1 ? `${run} days in your current run` : n ? 'You’ve started' : 'Your first tile is waiting';
    $('runText').textContent = 'Every day with some practice adds a tile. Missing one day doesn’t end your run. In a study of new habits, a single missed day made no real difference, and it took 66 days on average until a habit felt automatic.';
  }
  function notes() { $('notesBox').hidden = !data.notes.length; $('notes').innerHTML = data.notes.slice(0, 40).map((n) => `<li><small>${new Date(n.d + 'T12:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}</small><b>${esc(n.title)}</b><p>${esc(n.text)}</p></li>`).join(''); }
  function all() { quote(); tasks(); plan(); mosaic(); notes(); }
  all();
  // Coming back from a game, or the next morning.
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  addEventListener('visibilitychange', () => { if (!document.hidden && key(new Date()) !== today) location.reload(); });
})();
