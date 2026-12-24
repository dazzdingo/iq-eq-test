// Run with: node --test tests/scoring.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const data = (name) => require(`../assets/data/${name}.js`);
const EQ = data('eq'), Personality = data('personality'), Values = data('values'), Interests = data('interests'), Relationships = data('relationships'), Stress = data('stress');

const eqAnswers = (items, credit) => Object.fromEntries(items.map((q) => [q.id, q.options.findIndex((o) => o[1] === credit)]));

test('EQ: every question has exactly one best answer and distinct options', () => {
  assert.equal(new Set(EQ.ITEMS.map((q) => q.id)).size, EQ.ITEMS.length);
  for (const q of EQ.ITEMS) {
    assert.equal(q.options.filter((o) => o[1] === 1).length, 1, q.id);
    assert.equal(q.options.filter((o) => o[1] === 0).length >= 1, true, q.id);
    assert.equal(new Set(q.options.map((o) => o[0])).size, q.options.length, q.id);
    assert.ok(q.why && q.easy > 0 && q.easy < 1, q.id);
  }
});

test('EQ: best answers score high, worst answers score low, both lengths', () => {
  for (const kind of ['full', 'quick']) {
    const items = EQ.itemsFor(kind);
    const best = EQ.score(items, eqAnswers(items, 1)), worst = EQ.score(items, eqAnswers(items, 0));
    assert.ok(best.eq >= 135 && best.eq <= 145);
    assert.equal(worst.eq, 55);
    for (const key of Object.keys(EQ.AREAS)) { assert.equal(best.areas[key].pct, 100); assert.equal(worst.areas[key].pct, 0); }
  }
});

test('EQ: simulated average adults land near 100 with a spread near 15', () => {
  const items = EQ.itemsFor('full'), scores = [];
  let s = 1;
  const rand = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const normal = () => Math.sqrt(-2 * Math.log(rand())) * Math.cos(2 * Math.PI * rand());
  for (let n = 0; n < 3000; n++) {
    const skill = normal() * 0.2, answers = {};
    for (const q of items) {
      const p = Math.min(0.99, Math.max(0.01, q.easy + skill * Math.sqrt(q.easy * (1 - q.easy))));
      // Credit is spread over the options so that the expected credit is p.
      const ranked = q.options.map((o, i) => [o[1], i]).sort((a, b) => a[0] - b[0]);
      let lo = 0;
      while (lo < ranked.length - 2 && ranked[lo + 1][0] <= p - 0.3) lo++;
      const [a, b] = [ranked[lo], ranked[ranked.length - 1]];
      answers[q.id] = rand() < (p - a[0]) / (b[0] - a[0]) ? b[1] : a[1];
    }
    scores.push(EQ.score(items, answers).eq);
  }
  const mean = scores.reduce((a, b) => a + b) / scores.length, sd = Math.sqrt(scores.reduce((a, x) => a + (x - mean) ** 2, 0) / scores.length);
  assert.ok(Math.abs(mean - 100) < 2, `mean ${mean}`);
  assert.ok(Math.abs(sd - 15) < 2.5, `sd ${sd}`);
});

test('EQ: self-rating reverses the negative statements', () => {
  assert.equal(EQ.selfScore(EQ.SELF.map((s) => (s.flip ? 1 : 5))).all, 5);
  assert.equal(EQ.selfScore(EQ.SELF.map(() => 3)).all, 3);
});

test('Personality: all 32 codes can be reached, on both lengths', () => {
  for (const kind of ['full', 'quick']) {
    const items = Personality.itemsFor(kind), seen = new Set();
    for (let mask = 0; mask < 32; mask++) {
      const want = Personality.SCALES.map((s, i) => ((mask >> i) & 1 ? s.b : s.a));
      const at = Object.fromEntries(Personality.SCALES.map((s, i) => [s.key, want[i]]));
      const r = Personality.score(items, items.map((q) => (q.toward === at[q.scale] ? 7 : 1)));
      assert.equal(r.code, `${want.slice(0, 4).join('')}-${want[4]}`);
      assert.ok(r.scales.every((s) => s.pct === 100));
      assert.equal(r.alternative, null);
      assert.equal(Personality.steps(r).filter(Boolean).length, 3);
      seen.add(r.code);
    }
    assert.equal(seen.size, 32);
  }
  assert.equal(Object.keys(Personality.TYPES).length, 16);
});

test('Personality: scales are balanced, so agreeing with everything gives 50%', () => {
  for (const kind of ['full', 'quick']) {
    const items = Personality.itemsFor(kind);
    for (const v of [1, 4, 7]) {
      const r = Personality.score(items, items.map(() => v));
      assert.ok(r.scales.every((s) => s.pct === 50 && s.close));
      assert.ok(Personality.TYPES[r.alternative]);
    }
  }
});

test('Values: order follows the answers, and gaps need a high value with little room', () => {
  const answers = Values.ITEMS.map((q) => (q.part === 'matters' ? (['care', 'joy'].includes(q.key) ? 6 : 3) : q.key === 'joy' ? 1 : 5));
  const r = Values.score(answers);
  assert.deepEqual(r.top.slice(0, 2).map((v) => v.key).sort(), ['care', 'joy']);
  assert.equal(r.gaps[0].key, 'joy');
  assert.ok(!r.gaps.some((v) => v.key === 'care'));
  // Rating everything higher by one point leaves the order alone.
  const low = answers.map((a) => Math.max(1, a - 1));
  assert.deepEqual(Values.score(low).list.slice(0, 2).map((v) => v.key), r.list.slice(0, 2).map((v) => v.key));
});

test('Interests: the code lists the three highest types', () => {
  const like = { I: 5, A: 4, S: 3, R: 2, E: 1, C: 1 };
  const r = Interests.score(Interests.ITEMS.map((q) => like[q.letter]));
  assert.equal(r.code, 'IAS');
  assert.equal(r.list[0].pct, 100);
  assert.equal(r.list[5].pct, 0);
});

test('Relationships: both scales are balanced and all four corners can be reached', () => {
  const run = (anxiety, avoidance) => Relationships.score(Relationships.ITEMS.map((q) => { const v = q.scale === 'anxiety' ? anxiety : avoidance; return q.flip ? 8 - v : v; }));
  assert.equal(run(1, 1).style, 'secure');
  assert.equal(run(7, 1).style, 'anxious');
  assert.equal(run(1, 7).style, 'avoidant');
  assert.equal(run(7, 7).style, 'both');
  const flat = Relationships.score(Relationships.ITEMS.map(() => 7));
  assert.equal(flat.anxiety, 4); assert.equal(flat.avoidance, 4);
});

test('Stress: helpful and draining habits are kept apart', () => {
  const r = Stress.score(Stress.ITEMS.map((q) => ({ act: 5, reach: 1, reframe: 3, rest: 4, avoid: 2, dwell: 5 })[q.key]));
  assert.equal(r.best.key, 'act'); assert.equal(r.weakest.key, 'reach'); assert.equal(r.drain[0].key, 'dwell');
  assert.equal(Stress.steps(r).length, 3);
});
