// Shared by every page: storage, navigation, tile art and the improvement plan.
const Site = (() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
    del(key) { try { localStorage.removeItem(key); } catch { /* storage is blocked */ } },
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The tests in the order they are shown.
  const TESTS = [
    { key: 'iq', href: 'iq.html', name: 'IQ test', title: 'How you solve problems', text: 'Patterns, numbers, logic, memory and speed, with an estimated IQ.', time: '20 or 50 min' },
    { key: 'eq', href: 'eq.html', name: 'EQ test', title: 'How you handle emotions', text: 'Read faces, understand feelings and choose what helps.', time: '7 or 15 min' },
    { key: 'personality', href: 'personality.html', name: 'Personality type', title: 'Which of the 16 types you are', text: 'Your four letters, such as INFJ, plus assertive or turbulent.', time: '4 or 8 min' },
    { key: 'values', href: 'values.html', name: 'Values', title: 'What matters most to you', text: 'Your top values, and which ones get too little room right now.', time: '4 min' },
    { key: 'stress', href: 'stress.html', name: 'Stress habits', title: 'What you do under pressure', text: 'The habits that help you and the ones that drain you.', time: '3 min' },
    { key: 'relationships', href: 'relationships.html', name: 'Closeness', title: 'How you connect with people', text: 'How comfortable you are with closeness, and how much you worry about it.', time: '3 min' },
    { key: 'interests', href: 'interests.html', name: 'Work interests', title: 'What kind of work suits you', text: 'Your three strongest interests and jobs that use them.', time: '5 min' },
  ];

  // ---- tile art
  const COLORS = ['#183a42', '#f2c14e', '#ffffff', '#c9dcd9', '#3c7580', '#e07a5f'];
  const SHAPES = [
    'M0 0A100 100 0 0 1 100 100H0Z',
    'M0 0H100A50 50 0 0 1 0 0ZM0 100H100A50 50 0 0 0 0 100Z',
    'M50 16A34 34 0 1 1 49.9 16Z',
    'M0 0H100L0 100Z',
    'M0 0H50V50H100V100H50V50H0Z',
    'M50 0L100 50L50 100L0 50Z',
    'M0 100A100 100 0 0 1 100 0V34A66 66 0 0 0 34 100ZM66 100A34 34 0 0 1 100 66V100Z',
  ];
  const piece = ([bg, fg, shape, turn = 0], x = 0, y = 0) =>
    `<g transform="translate(${x} ${y})"><path d="M0 0H100V100H0Z" fill="${COLORS[bg]}"/><path d="${SHAPES[shape]}" fill="${COLORS[fg]}" transform="rotate(${turn * 90} 50 50)"/></g>`;
  const tile = (t) => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${piece(t)}</svg>`;
  const art = (tiles, cols) =>
    `<svg viewBox="0 0 ${cols * 100} ${Math.ceil(tiles.length / cols) * 100}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${tiles.map((t, i) => piece(t, (i % cols) * 100, Math.floor(i / cols) * 100)).join('')}</svg>`;
  // Repeatable random numbers, so a page always draws the same picture.
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const PAIRS = [[0, 1], [4, 2], [3, 5], [2, 0], [5, 1], [3, 0], [4, 1], [1, 0], [2, 4], [0, 3], [5, 3], [1, 4]];
  function pattern(seed, count) {
    const r = random(seed), list = [];
    let last = -1;
    for (let i = 0; i < count; i++) {
      let p;
      do p = Math.floor(r() * PAIRS.length); while (p === last);
      last = p;
      list.push([...PAIRS[p], Math.floor(r() * SHAPES.length), Math.floor(r() * 4)]);
    }
    return list;
  }

  // ---- header and footer
  function header(current) {
    const links = [['index', 'index.html', 'Tests'], ['profile', 'profile.html', 'Profile'], ['daily', 'daily.html', 'Daily'], ['games', 'games.html', 'Games']];
    $('site-head').innerHTML = `<header class="site-head on-blue pad"><div class="wrap"><a class="brand" href="index.html" aria-label="Know yourself, home">${art([[4, 1, 0], [1, 0, 2], [5, 2, 3], [3, 0, 0, 2]], 2)}<span>Know yourself</span></a><nav aria-label="Main">${links.map(([key, href, name]) => `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav></div></header>`;
    if ($('site-foot')) $('site-foot').innerHTML = '<footer class="site-foot pad"><div class="wrap"><p>These tests are for learning about yourself. They are estimates, not a diagnosis, and shouldn’t be used for hiring. Your answers stay in this browser. Nothing is sent anywhere.</p></div></footer>';
  }

  // ---- improvement plan
  const PLAN = 'iqeq.plan';
  const plan = {
    all: () => { const p = store.get(PLAN); return Array.isArray(p) ? p : []; },
    has: (text) => plan.all().some((s) => s.text === text),
    toggle(text, from) {
      const now = plan.all(), keep = now.filter((s) => s.text !== text);
      if (keep.length === now.length) keep.push({ id: Date.now().toString(36) + keep.length, text, from, done: false, t: Date.now() });
      store.set(PLAN, keep);
    },
    save: (list) => store.set(PLAN, list),
  };
  const stepsHTML = (steps, from) => `<ul class="steps">${steps.map((s) => `<li><span>${esc(s)}</span><button data-step="${esc(s)}" data-from="${esc(from)}" aria-pressed="${plan.has(s)}">${plan.has(s) ? 'In your plan' : 'Add to my plan'}</button></li>`).join('')}</ul>`;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    plan.toggle(b.dataset.step, b.dataset.from);
    const on = plan.has(b.dataset.step);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? 'In your plan' : 'Add to my plan';
    document.dispatchEvent(new CustomEvent('planchange'));
  });

  const summary = (key) => {
    if (key !== 'iq') { const s = store.get(`iqeq.summary.${key}`); return s && s.headline ? s : null; }
    const saved = store.get('iqeq.iq');
    if (saved && Number.isFinite(+saved.iq)) return { t: +saved.t, headline: `IQ ${+saved.iq}`, line: `${saved.kind === 'full' ? 'Full assessment' : 'Quick test'}, most likely between ${+saved.lo} and ${+saved.hi}.`, steps: [], scores: { iq: +saved.iq } };
    // Results from before the shared format was added.
    const tries = store.get('iq20.tries'), last = Array.isArray(tries) && tries[tries.length - 1];
    return last && Number.isFinite(+last.iq) ? { t: +last.t, headline: `IQ ${+last.iq}`, line: `${last.kind === 'full' ? 'Full assessment' : 'Quick test'}, ${+last.ok} of ${+(last.n || 26)} right.`, steps: [], scores: { iq: +last.iq } } : null;
  };
  const day = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  return { $, esc, store, calm, TESTS, COLORS, tile, art, pattern, random, header, plan, stepsHTML, summary, day };
})();
