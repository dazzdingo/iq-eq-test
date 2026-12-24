// The games start page, and the links between games (games.html#chess, games.html#chess/puzzle and so on).
(() => {
  const { $, esc } = Site, { GAMES, dayKey } = Kit;
  Site.header('games');
  // Small pictures of each game, 400 x 200.
  const sq = (a, b, w = 400, h = 200, s = 50) => { let o = ''; for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) o += `<path fill="${(x + y) % 2 ? a : b}" d="M${x * s} ${y * s}h${s}v${s}h-${s}z"/>`; return o; };
  const at = (svg, x, y, w, h = w) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
  const man = { chess: Kit.art.chess, xq: Kit.art.xiangqi, mark: Kit.art.mark };
  const line = (d, c, w = 3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
  const ART = {
    mind: '<path fill="#24505a" d="M0 0H400V200H0Z"/><path d="M90 200V150C56 116 74 40 134 40C186 40 200 74 198 106L210 130L196 135V162H166V200Z" fill="#f2c14e"/><path d="M330 200V150C364 116 346 40 286 40C234 40 220 74 222 106L210 130L224 135V162H254V200Z" fill="#c9dcd9"/><circle cx="136" cy="94" r="24" fill="#24505a"/><path d="M286 68L312 94L286 120L260 94Z" fill="#e07a5f"/>',
    words: `<path fill="#183a42" d="M0 0H400V200H0Z"/>${Array.from({ length: 20 }, (_, i) => `<rect x="${14 + (i % 5) * 76}" y="${14 + (i / 5 | 0) * 45}" width="68" height="37" rx="7" fill="${[1, 7, 13, 15].includes(i) ? '#f2c14e' : i === 9 ? '#e07a5f' : i === 11 || i === 3 ? '#86b8b5' : '#fff'}"/>`).join('')}`,
    talk: '<path fill="#e07a5f" d="M0 0H400V200H0Z"/><rect x="92" y="34" width="120" height="150" rx="14" fill="#183a42" transform="rotate(-12 150 110)"/><rect x="190" y="30" width="120" height="150" rx="14" fill="#f2c14e" transform="rotate(10 250 105)"/><rect x="140" y="24" width="120" height="152" rx="14" fill="#fff"/><path d="M178 78C178 48 224 50 224 78C224 98 201 96 201 116" stroke="#14262b" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="201" cy="140" r="8" fill="#14262b"/>',
    pairs: `<path fill="#c9dcd9" d="M0 0H400V200H0Z"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g transform="translate(${24 + (i % 4) * 92} ${14 + (i / 4 | 0) * 90})"><rect width="78" height="78" rx="10" fill="#24505a"/>${i === 1 || i === 6 ? '<path d="M12 12H66L12 66Z" fill="#f2c14e"/>' : i === 3 ? '<circle cx="39" cy="39" r="24" fill="#e07a5f"/>' : ''}</g>`).join('')}`,
    chess: sq('#86b8b5', '#e4edeb') + at(man.chess(6), 96, 46, 108) + at(man.chess(-5), 210, 46, 108),
    xiangqi: `<path fill="#f3dfae" d="M0 0H400V200H0Z"/>${line('M0 40H400M0 100H400M0 160H400M40 0V200M100 0V200M160 0V200M220 0V200M280 0V200M340 0V200', '#8a6a24')}${at(man.xq(1), 90, 32, 112)}${at(man.xq(-4), 210, 62, 112)}`,
    caro: `<path fill="#fff" d="M0 0H400V200H0Z"/>${line('M0 20H400M0 60H400M0 100H400M0 140H400M0 180H400M40 0V200M80 0V200M120 0V200M160 0V200M200 0V200M240 0V200M280 0V200M320 0V200M360 0V200', '#b4c7c4', 2)}${[[2, 0], [3, 1], [4, 2], [5, 3]].map(([x, y]) => at(man.mark(1), x * 40, y * 40 + 20, 40)).join('')}${[[4, 1], [3, 2], [5, 1], [6, 2]].map(([x, y]) => at(man.mark(-1), x * 40, y * 40 + 20, 40)).join('')}`,
    domino: `<path fill="#24505a" d="M0 0H400V200H0Z"/><g transform="rotate(-10 200 100)">${at(Kit.domino(6, 5), 105, 30, 70, 140)}${at(Kit.domino(5, 2), 180, 18, 70, 140)}${at(Kit.domino(2, 2), 255, 34, 70, 140)}</g>`,
    grid: `<path fill="#183a42" d="M0 0H400V200H0Z"/>${Array.from({ length: 32 }, (_, i) => `<rect x="${10 + (i % 8) * 48}" y="${8 + (i / 8 | 0) * 47}" width="42" height="41" rx="8" fill="${[10, 19, 13].includes(i) ? '#f2c14e' : '#2f616c'}"/>`).join('')}`,
    back: '<path fill="#c9dcd9" d="M0 0H400V200H0Z"/><circle cx="90" cy="100" r="46" fill="#24505a"/><circle cx="200" cy="100" r="46" fill="#86b8b5"/><circle cx="310" cy="100" r="46" fill="#24505a"/><path d="M296 44C270 4 130 4 104 44" stroke="#b23c2a" stroke-width="7" fill="none"/><path d="M92 26L104 48L126 36" stroke="#b23c2a" stroke-width="7" fill="none"/>',
    ink: '<path fill="#14262b" d="M0 0H400V200H0Z"/><text x="200" y="98" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="58" fill="#f2c14e">Blue</text><text x="200" y="164" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="44" fill="#ff9a85">White</text>',
    make24: '<path fill="#f2c14e" d="M0 0H400V200H0Z"/><text x="200" y="142" text-anchor="middle" font-family="Unbounded,sans-serif" font-weight="700" font-size="118" fill="#14262b">24</text>',
  };
  const TEXT = {
    mind: ['Read my mind', 'Guess each other’s answers. You score as a team.', 'Team, 10 min'],
    words: ['Secret words', 'Link words with one clue. In English or Vietnamese.', 'Team, 15 min'],
    talk: ['Talk cards', 'Questions from light to deep. Nothing to win.', 'Any time'],
    pairs: ['Matching pairs', 'Find the matching tiles. Memory and a bit of luck.', '5 min'],
    chess: ['Chess', 'Play each other or the computer.', '15 min or more'],
    xiangqi: ['Chinese chess', 'Cờ tướng, for two or against the computer.', '15 min or more'],
    caro: ['Cờ ca rô', 'Five in a row, with the blocked rule if you like.', '5 min'],
    domino: ['Dominoes', 'Match the ends and count what is missing.', '10 min'],
    grid: ['Grid memory', 'Repeat a growing path of lights.', 'Memory, 3 min'],
    back: ['Look back', 'Was it in the same place two steps ago?', 'Focus, 1 min'],
    ink: ['Ink colors', 'Name the color and ignore the word.', 'Speed, 45 sec'],
    make24: ['Make 24', 'Four numbers, one target. Alone or as a race.', 'Numbers, 3 min'],
  };
  const pic = (k) => `<span class="art"><svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[k]}</svg></span>`;
  const cards = (keys, cls = '') => `<ul class="games ${cls}">${keys.map((k) => `<li><a href="#${k}">${pic(k)}<span class="body"><strong>${TEXT[k][0]}</strong><span>${TEXT[k][1]}</span><em>${TEXT[k][2]}</em></span></a></li>`).join('')}</ul>`;

  function hub() {
    const d = Kit.reload(), sum = d.wins[0] + d.wins[1], solved = d.solved[dayKey()] || [], talk = Kit.todayTalk();
    document.title = 'Brain games';
    $('app').innerHTML = `<main class="hub">
      <section class="on-blue pad top"><div class="wrap"><div><h1>Games for two, and for your brain</h1><p>Sit down together with one screen. A head start keeps every match close, and the team games have no loser.</p>
        <div class="row"><a class="go" href="#mind">Play Read my mind</a>${sum ? `<p class="tally"><b>${esc(d.names[0])}</b><i>${d.wins[0]} : ${d.wins[1]}</i><b>${esc(d.names[1])}</b></p>` : ''}</div></div>
        <a class="tonight" href="#talk/today"><small>A question for tonight</small><b>${talk.q}</b><span>More talk cards</span></a></div></section>
      <section class="sec pad"><div class="wrap"><h2>Play as a team, or test your memory</h2>${cards(['mind', 'words', 'talk', 'pairs'])}</div></section>
      <section class="sec pad"><div class="wrap"><h2>Play against each other</h2><p class="lead">All four also work against the computer, at three levels. Give one player a head start, and it adjusts after every game to keep things close.</p>${cards(['chess', 'xiangqi', 'caro', 'domino'])}</div></section>
      <section class="sec pad"><div class="wrap"><h2>Puzzles of the day</h2><p class="lead">One position each. Look for the winning move before you touch anything.</p><ul class="puzzles">${[['chess', 'Chess'], ['xiangqi', 'Chinese chess'], ['caro', 'Cờ ca rô']].map(([k, n]) => `<li><a href="#${k}/puzzle">${pic(k)}<strong>${n}</strong><em class="${solved.includes(k) ? 'done' : ''}">${solved.includes(k) ? 'Solved today' : 'Solve it'}</em></a></li>`).join('')}</ul></div></section>
      <section class="sec pad"><div class="wrap"><h2>Short drills for one</h2><p class="lead">Drills mostly make you better at the drill itself, so treat them as a warm-up. Harder games, learning new things, exercise and sleep do more for daily life.</p>${cards(['grid', 'back', 'ink', 'make24'])}</div></section></main>`;
  }
  function route() {
    const [key, option] = location.hash.slice(1).split('/');
    document.querySelectorAll('dialog').forEach((d) => d.close());
    if (GAMES[key]) { document.title = `${GAMES[key].title} | Brain games`; Kit.open(key, option); } else { Kit.stop(); hub(); }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route); route();
})();
