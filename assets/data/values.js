// Values test, built on Schwartz’s ten basic human values. All statements are original.
const Values = (() => {
  // name, meaning, two statements, the question about the past month, an if-then plan
  const VALUES = {
    freedom: ['Freedom', 'Thinking and choosing for yourself', ['Making my own choices matters a lot to me.', 'I want to form my own opinions, even if they are unpopular.'], 'Making your own choices',
      'When someone asks for my time this week, I will check what I want before I answer.'],
    adventure: ['Adventure', 'Novelty, challenge and excitement', ['I want a life with surprises in it.', 'I look for new things to try, even if they might go badly.'], 'Trying something new',
      'When I plan my weekend, I will add one thing that I have never done before.'],
    joy: ['Joy', 'Pleasure and enjoying life', ['Having fun is an important part of my life.', 'I think it’s right to treat myself to things I enjoy.'], 'Doing things just because you enjoy them',
      'When I finish work on Friday, I will spend one hour on something I do only for fun.'],
    success: ['Success', 'Getting good at things and being recognized', ['I want to be very good at what I do.', 'It matters to me that people notice what I have achieved.'], 'Achieving something you are proud of',
      'When I start my day, I will do one hour on my most important goal before I open my messages.'],
    influence: ['Influence', 'Having a say, status and resources', ['I like to be the one who decides what happens.', 'Having money and influence matters to me.'], 'Having a real say in what happens',
      'When a decision affects me, I will say clearly what I want before the discussion ends.'],
    safety: ['Safety', 'Stability and security for you and those close to you', ['I want to feel that my home and income are secure.', 'I avoid risks that could upset a stable life.'], 'Feeling safe and secure',
      'When I get paid, I will put a small fixed amount aside before I spend anything.'],
    respect: ['Respect', 'Good manners, self-control and shared rules', ['I follow the rules, even when nobody is watching.', 'I try hard not to annoy or upset people.'], 'Behaving in a way that you respect',
      'When I’m late or make a mistake, I will say so before anyone asks.'],
    tradition: ['Tradition', 'Customs, faith and family ways', ['I want to keep the customs of my family or culture alive.', 'Beliefs that were handed down to me guide how I live.'], 'Keeping up customs that matter to you',
      'When the next family or cultural date comes up, I will plan one custom for it and invite someone.'],
    care: ['Care', 'Looking after the people close to you', ['Helping the people close to me comes before most other things.', 'I want my friends to know they can always count on me.'], 'Being there for the people close to you',
      'When I think of a friend I haven’t talked to lately, I will message them that same minute.'],
    fairness: ['Fairness', 'Equality, nature and the wider world', ['I want people I will never meet to be treated fairly.', 'Protecting nature is something I feel responsible for.'], 'Doing something for fairness or nature',
      'When the month starts, I will give one hour or a small sum to a cause I believe in.'],
  };
  const KEYS = Object.keys(VALUES);

  // 20 statements about what matters, then 10 about how much room each value had lately.
  const ITEMS = [
    ...[0, 1].flatMap((n) => KEYS.map((key) => ({ key, part: 'matters', text: VALUES[key][2][n] }))),
    ...KEYS.map((key) => ({ key, part: 'lived', text: VALUES[key][3] })),
  ];

  // Answers are 1 to 6. People differ in how high they rate everything, so each value is
  // compared with the person’s own average, as in Schwartz’s scoring instructions.
  function score(answers) {
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const pick = (key, part) => ITEMS.map((it, i) => [it, answers[i]]).filter(([it]) => it.key === key && it.part === part).map(([, v]) => v);
    const base = mean(answers.slice(0, 20)), livedBase = mean(answers.slice(20));
    const list = KEYS.map((key, order) => {
      const matters = mean(pick(key, 'matters')), lived = pick(key, 'lived')[0];
      return { key, order, name: VALUES[key][0], matters, lived, centered: matters - base, gap: matters - base - (lived - livedBase) };
    }).sort((x, y) => y.centered - x.centered || x.order - y.order);
    const top = list.slice(0, 3);
    // Values in the top five that get less room than they deserve.
    const gaps = list.slice(0, 5).filter((v) => v.lived < 5 && v.gap > 0.5).sort((x, y) => y.gap - x.gap).slice(0, 3);
    return { list, top, gaps, flat: Math.max(...answers.slice(0, 20)) - Math.min(...answers.slice(0, 20)) < 1 };
  }
  const steps = (r) => (r.gaps.length ? r.gaps : r.top).map((v) => VALUES[v.key][4]);
  return { VALUES, KEYS, ITEMS, score, steps };
})();
if (typeof module !== 'undefined') module.exports = Values;
