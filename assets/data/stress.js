// Stress habits test, built on research about coping styles. All statements are original.
const Stress = (() => {
  // good = the habit usually helps in the long run
  const HABITS = {
    act: { name: 'Taking action', good: true, about: 'Working on the cause of the stress.',
      items: ['I break the problem into smaller steps.', 'I decide what I can change and start there.', 'I make a plan before I react.', 'I deal with the hardest part first.'],
      step: 'When I feel overwhelmed, I will write down the problem and do the first ten minutes of one step.' },
    reach: { name: 'Reaching out', good: true, about: 'Using other people for support and advice.',
      items: ['I talk to someone about how I feel.', 'I ask someone for advice.', 'I let people help me.', 'I spend time with people who are good for me.'],
      step: 'When a day has been hard, I will call or message one person before dinner.' },
    reframe: { name: 'Finding perspective', good: true, about: 'Accepting what you can’t change and looking for meaning in it.',
      items: ['I look for something I can learn from it.', 'I accept the parts that I can’t change.', 'I remind myself of hard times I got through.', 'I ask myself if it will still matter in a year.'],
      step: 'When something goes wrong, I will write one sentence that starts with “What I can learn from this is”.' },
    rest: { name: 'Recharging', good: true, about: 'Looking after your body so that you can cope.',
      items: ['I protect my sleep, even when I’m busy.', 'I move my body to let off tension.', 'I take short breaks before I’m worn out.', 'I do something calming, such as breathing slowly or walking.'],
      step: 'When I finish lunch, I will walk outside for ten minutes without my phone.' },
    avoid: { name: 'Avoiding', good: false, about: 'Putting distance between you and the problem.',
      items: ['I put off dealing with it.', 'I scroll, watch or play for hours so I don’t have to think.', 'I tell people that everything is fine when it isn’t.', 'I eat, drink or shop to feel better.'],
      step: 'When I reach for my phone to avoid something, I will set a timer for five minutes and start on it first.' },
    dwell: { name: 'Dwelling', good: false, about: 'Going over the problem or blaming yourself.',
      items: ['I go over the same thoughts again and again.', 'I blame myself for things I didn’t control.', 'I imagine the worst that could happen.', 'I stay angry about it for a long time.'],
      step: 'When I notice the same thought for the third time, I will write it down and pick one action or let it wait until tomorrow at 5 pm.' },
  };
  const KEYS = Object.keys(HABITS);
  const ITEMS = [0, 1, 2, 3].flatMap((n) => KEYS.map((key) => ({ key, text: HABITS[key].items[n] })));
  // Answers are 1 (almost never) to 5 (almost always). Each habit is an average turned into 0 to 100.
  function score(answers) {
    const list = KEYS.map((key) => {
      const mine = ITEMS.map((it, i) => [it, answers[i]]).filter(([it]) => it.key === key).map(([, v]) => v);
      return { key, name: HABITS[key].name, good: HABITS[key].good, pct: Math.round(25 * (mine.reduce((a, b) => a + b, 0) / mine.length - 1)) };
    });
    const good = list.filter((h) => h.good).sort((x, y) => y.pct - x.pct), drain = list.filter((h) => !h.good).sort((x, y) => y.pct - x.pct);
    const avg = (l) => Math.round(l.reduce((a, h) => a + h.pct, 0) / l.length);
    return { list, good, drain, helps: avg(good), drains: avg(drain), best: good[0], weakest: good[good.length - 1] };
  }
  const steps = (r) => [r.weakest, r.drain[0], r.good[r.good.length - 2]].map((h) => HABITS[h.key].step);
  return { HABITS, KEYS, ITEMS, score, steps };
})();
if (typeof module !== 'undefined') module.exports = Stress;
