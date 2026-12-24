// Runs one test from start screen to results. Each page passes its own questions and results.
//
// Quiz.mount({
//   key, name, seed,                       storage key, name shown in the plan, art seed
//   heading, intro, facts, kinds,          start screen; kinds = [{ value, title, text }]
//   questions(run),                        list of { type: 'choice' | 'scale', part, text, ... }
//   results(run) -> { label, big, words, say, note, art, sections, steps, summary, copy }
// })
const Quiz = (() => {
  const { $, esc, store, calm, tile, pattern } = Site;

  function mount(test) {
    // The unfinished attempt and the last finished one are kept apart, so a retake never loses a result.
    const RUN = `iqeq.run.${test.key}`, LAST = `iqeq.last.${test.key}`, app = $('app');
    let run = null, questions = [], at = 0, timer = 0, built = [];

    const save = () => store.set(RUN, run);
    const open = (r) => { run = r; questions = test.questions(run); };
    const usable = (r) => r && r.v === 1 && Array.isArray(r.ans);
    const chrome = (on) => { $('site-head').hidden = !on; $('site-foot').hidden = !on; };

    // ---- start screen
    function start() {
      chrome(true);
      const old = store.get(RUN), live = usable(old) && old.ans.some((a) => a != null), last = store.get(LAST), seen = usable(last);
      app.innerHTML = `<main class="start on-blue"><div>
        <h1>${test.heading}</h1><p>${test.intro}</p>
        ${test.kinds ? `<fieldset class="kinds"><legend>Choose a length</legend>${test.kinds.map((k, i) => `<label><input type="radio" name="kind" value="${k.value}"${i ? '' : ' checked'}><b>${k.title}</b>${k.text}</label>`).join('')}</fieldset>` : ''}
        <div class="row"><button class="go" id="begin">Start</button>${live ? '<button class="alt" id="resume">Continue where you left off</button>' : ''}${seen ? '<button class="alt" id="last">See my last result</button>' : ''}</div>
        <p class="small">${test.facts}</p></div>
        <div class="mosaic" aria-hidden="true">${(test.tiles || pattern(test.seed, 24)).map(tile).join('')}</div></main>`;
      $('begin').onclick = () => {
        const kind = test.kinds ? document.querySelector('[name=kind]:checked').value : 'full';
        open({ v: 1, kind, seed: (Math.random() * 2 ** 31) | 0, ans: [], t: Date.now(), end: 0 });
        at = 0; save(); ask();
      };
      if ($('resume')) $('resume').onclick = () => {
        open(old);
        at = Math.max(0, questions.findIndex((_, i) => run.ans[i] == null)); ask();
      };
      if ($('last')) $('last').onclick = () => { open(last); results(); };
      scrollTo(0, 0);
    }

    // ---- questions
    const scaleHTML = (q) => {
      const n = q.labels.length, mid = (n + 1) / 2;
      return `<div class="scale"><div class="dots">${q.labels.map((label, i) => {
        const size = n % 2 ? 40 + 14 * (Math.abs(i + 1 - mid) / (mid - 1)) : 48;
        return `<button data-a="${i + 1}" aria-pressed="${run.ans[at] === i + 1}" aria-label="${i + 1}, ${esc(label)}" title="${esc(label)}"><i style="--d:${size}px">${i + 1}</i></button>`;
      }).join('')}</div><div class="ends" aria-hidden="true"><span>${esc(q.labels[0])}</span><span>${esc(q.labels[n - 1])}</span></div></div>`;
    };
    const choiceHTML = (q) => `<div class="opts">${q.order.map((o, i) => `<button data-a="${o}" aria-pressed="${run.ans[at] === o}"><i>${'ABCDEF'[i]}</i><span>${esc(q.options[o][0])}</span></button>`).join('')}</div>`;

    function ask() {
      chrome(false);
      const q = questions[at], n = questions.length;
      if (!$('stage')) {
        built = pattern(test.seed + 1, 24);
        app.innerHTML = `<main class="quiz"><header class="quiz-top on-blue pad"><div class="wrap"><div class="row"><b id="part"></b><b id="pos" class="num"></b></div><div class="track" aria-hidden="true"><i id="track"></i></div></div></header>
          <div id="stage" class="quiz-stage"></div>
          <footer class="quiz-bar pad"><div class="wrap"><div class="row"><button id="exit">Save and exit</button><button id="back">Back</button></div><span class="keys" id="keys"></span><div class="row"><button class="go" id="next">Next</button></div></div></footer></main>`;
        $('stage').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) answer(+b.dataset.a); };
        $('exit').onclick = () => { clearTimeout(timer); start(); };
        $('back').onclick = () => move(-1);
        $('next').onclick = () => move(1);
      }
      $('part').textContent = q.part;
      $('pos').textContent = `${at + 1} of ${n}`;
      $('track').style.transform = `scaleX(${at / n})`;
      const scale = q.type === 'scale';
      $('stage').className = `quiz-stage${scale ? ' solo' : ''}`;
      if (scale) {
        // One tile is added to the picture as you go.
        const shown = Math.ceil((at / n) * built.length);
        if (!$('build')) $('stage').innerHTML = `<section class="build" aria-hidden="true"><div class="mosaic" id="build">${built.map(tile).join('')}</div></section><section id="q"></section>`;
        [...$('build').children].forEach((el, i) => el.classList.toggle('off', (i * 7) % built.length >= shown));
        $('q').innerHTML = `<div class="enter">${q.lead ? `<p>${esc(q.lead)}</p>` : ''}<h1 tabindex="-1" id="qh">${esc(q.text)}</h1></div>${scaleHTML(q)}`;
      } else {
        $('stage').innerHTML = `<section class="enter">${q.figure || ''}${q.story ? `<p class="story">${esc(q.story)}</p>` : ''}<h1 tabindex="-1" id="qh">${esc(q.text)}</h1></section><section class="enter">${choiceHTML(q)}</section>`;
      }
      $('keys').textContent = scale ? `Keys: 1 to ${q.labels.length}, arrows` : `Keys: A to ${'ABCDEF'[q.order.length - 1]}, Enter, arrows`;
      $('back').disabled = at === 0;
      buttons();
      scrollTo(0, 0);
      $('qh').focus({ preventScroll: true });
    }
    const buttons = () => {
      $('next').disabled = run.ans[at] == null;
      $('next').textContent = at === questions.length - 1 ? 'See my results' : 'Next';
    };

    function answer(a) {
      run.ans[at] = a; save();
      for (const b of $('stage').querySelectorAll('[data-a]')) b.setAttribute('aria-pressed', +b.dataset.a === a);
      buttons();
      clearTimeout(timer);
      // Rating questions move on by themselves, except the last one.
      if (questions[at].type === 'scale' && at < questions.length - 1) timer = setTimeout(() => move(1), calm ? 120 : 260);
    }
    function move(step) {
      clearTimeout(timer);
      if (step > 0 && run.ans[at] == null) return;
      if (at + step < 0) return;
      if (at + step >= questions.length) {
        const gap = questions.findIndex((_, i) => run.ans[i] == null);
        if (gap >= 0) { at = gap; return ask(); }
        run.end = Date.now(); store.set(LAST, run); store.del(RUN); finish(); return results(true);
      }
      at += step; ask();
    }
    document.addEventListener('keydown', (e) => {
      if (!$('stage') || e.ctrlKey || e.metaKey || e.altKey) return;
      const q = questions[at], k = e.key.toUpperCase();
      if (q.type === 'scale' && +k >= 1 && +k <= q.labels.length) answer(+k);
      else if (q.type === 'choice' && k.length === 1 && 'ABCDEF'.indexOf(k) in q.order) answer(q.order['ABCDEF'.indexOf(k)]);
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !e.target.closest('button'))) move(1);
      else return;
      e.preventDefault();
    });

    // ---- results
    const HIST = `iqeq.history.${test.key}`;
    function finish() {
      const r = test.results(run), old = store.get(HIST);
      store.set(`iqeq.summary.${test.key}`, { t: run.end, ...r.summary, steps: r.steps });
      store.set(HIST, [...(Array.isArray(old) ? old : []), { t: run.end, headline: r.summary.headline }].slice(-20));
    }
    function results(fresh) {
      chrome(true);
      const r = test.results(run), old = store.get(HIST), tries = Array.isArray(old) ? old : [];
      const counts = {};
      run.ans.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
      const same = questions.every((q) => q.type === 'scale') && Math.max(...Object.values(counts)) > questions.length * 0.85;
      app.innerHTML = `<main><section class="hero on-blue pad"><div class="wrap"><div><h1 tabindex="-1" id="rh">${r.label}</h1><p class="big${r.words ? ' words' : ''}">${r.big}</p><p class="say">${r.say}</p>${r.note ? `<p class="note">${r.note}</p>` : ''}${same ? '<p class="note"><b>You gave nearly the same answer to every question, so this result says little.</b> Take it again when you have time to think about each one.</p>' : ''}</div>${r.chart ? '' : `<div class="emblem">${r.art || Site.art(pattern(test.seed + 2, 9), 3)}</div>`}</div>${r.chart || ''}</section>
        ${r.sections.map((s) => `<section class="sec pad"><div class="wrap">${s}</div></section>`).join('')}
        <section class="sec pad" id="try"><div class="wrap"><h2>Small steps to try</h2><p class="lead">Pick one or two, not all of them. They are written as “when this happens, I will do that”, because a review of 94 studies found that plans in this form help people reach their goals.</p>${Site.stepsHTML(r.steps, test.name)}</div></section>
        <section class="sec pad on-blue" style="padding-top:clamp(40px,6vw,72px)"><div class="wrap"><h2>How this is calculated</h2><div class="about" style="margin-top:14px">${r.about}</div>
        ${tries.length > 1 ? `<p style="margin-top:20px"><b>Your attempts:</b> ${tries.slice(-6).reverse().map((x) => `${esc(x.headline)} (${Site.day(+x.t)})`).join(', ')}</p>` : ''}
        <div class="row no-print" style="margin-top:28px"><a class="go" href="profile.html">See my profile</a><button class="alt" id="again">Take it again</button><button class="alt" id="copy">Copy results</button></div></div></section></main>`;
      $('again').onclick = start;
      $('copy').onclick = async () => {
        const label = $('copy');
        try { await navigator.clipboard.writeText([r.copy, '', 'Steps to try:', ...r.steps.map((s) => `- ${s}`)].join('\n')); label.textContent = 'Copied'; } catch { label.textContent = 'Copying was blocked'; }
        setTimeout(() => { label.textContent = 'Copy results'; }, 2000);
      };
      if (r.after) r.after(fresh && !calm);
      scrollTo(0, 0);
      if (fresh) $('rh').focus({ preventScroll: true });
    }

    const old = store.get(LAST);
    if (usable(old) && location.hash === '#result') { open(old); results(); } else start();
  }

  // ---- building blocks for results
  // rows: { name, pct, value, note, typical, tone }
  const bars = (rows) => `<ul class="bars">${rows.map((r) => `<li><strong>${esc(r.name)}</strong><div class="bar"><i class="${r.tone || ''}" style="width:${Math.max(1, r.pct)}%"></i>${r.typical == null ? '' : `<s style="left:${r.typical}%"></s>`}</div><b class="num">${esc(r.value)}</b>${r.note ? `<small>${esc(r.note)}</small>` : ''}</li>`).join('')}</ul>`;
  const list = (items, warn) => `<ul class="ticks${warn ? ' warn' : ''}">${items.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ul>`;
  const card = (title, body) => `<div class="card"><h3>${esc(title)}</h3>${body}</div>`;
  const link = (text, href) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

  // Bell curve made of dots, each one a share of people, as on the IQ test.
  function bell(canvas, score, animate) {
    const W = canvas.clientWidth, H = canvas.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
    if (!W) return;
    canvas.width = W * ratio; canvas.height = H * ratio;
    const g = canvas.getContext('2d');
    g.scale(ratio, ratio);
    const lo = 52, hi = 148, cols = W < 520 ? 33 : 49, step = W / cols, base = H - 34, rows = Math.floor((base - 46) / step);
    const x = (v) => ((v - lo) / (hi - lo)) * W, me = Math.min(cols - 1, Math.max(0, Math.floor(x(score) / step))), dots = [];
    for (let c = 0; c < cols; c++) {
      const v = lo + ((c + 0.5) / cols) * (hi - lo), n = Math.max(1, Math.round(rows * Math.exp(-(((v - 100) / 15) ** 2) / 2)));
      for (let k = 0; k < n; k++) dots.push({ c, k, mine: c === me && k === n - 1, delay: (((c * 7919 + k * 104729) % 1000) / 1000) * 0.75 + (k / rows) * 0.7 });
    }
    const t0 = performance.now();
    const draw = () => {
      if (!canvas.isConnected) return;
      const t = animate ? (performance.now() - t0) / 1000 : 99;
      let moving = false, mine = null;
      g.clearRect(0, 0, W, H);
      for (const d of dots) {
        const p = Math.min(1, Math.max(0, (t - d.delay) / 0.7)), fall = p * p;
        if (p < 1) moving = true;
        const y = (base - (d.k + 0.5) * step) * fall - (1 - fall) * 20, cx = (d.c + 0.5) * step;
        if (d.mine) { mine = [cx, y]; continue; }
        g.globalAlpha = d.c <= me ? 1 : 0.38; g.fillStyle = '#fff';
        g.beginPath(); g.arc(cx, y, step * 0.4, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      const [mx, my] = mine;
      g.fillStyle = g.strokeStyle = '#f2c14e';
      g.beginPath(); g.arc(mx, my, step * 0.62, 0, 7); g.fill();
      if (!moving) {
        g.lineWidth = 2; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx, 30); g.stroke();
        g.font = '700 16px Figtree, sans-serif'; g.textAlign = 'left';
        const label = `You, ${score}`, w = g.measureText(label).width;
        g.fillText(label, Math.min(W - w - 4, Math.max(4, mx - w / 2)), 22);
      }
      g.fillStyle = '#fff'; g.font = '600 14px Figtree, sans-serif'; g.textAlign = 'center';
      for (const v of [70, 85, 100, 115, 130]) g.fillText(v, x(v), H - 10);
      if (moving) requestAnimationFrame(draw);
    };
    draw();
  }

  return { mount, bars, list, card, link, bell };
})();
