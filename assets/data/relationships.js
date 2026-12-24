// Closeness test, built on the two dimensions of adult attachment: anxiety and avoidance.
// All statements are original.
const Relationships = (() => {
  // flip = agreeing means a lower score on the scale
  const ITEMS = [
    { scale: 'anxiety', text: 'I worry that people I love will lose interest in me.' },
    { scale: 'avoidance', text: 'I keep my deepest worries to myself, even with people I trust.' },
    { scale: 'anxiety', text: 'I feel sure of my place in the lives of people close to me.', flip: true },
    { scale: 'avoidance', text: 'It feels natural to lean on someone when I’m struggling.', flip: true },
    { scale: 'anxiety', text: 'A slow reply to a message can make me doubt the relationship.' },
    { scale: 'avoidance', text: 'I pull back when someone wants to get very close.' },
    { scale: 'anxiety', text: 'After an argument, I still trust that we will be fine.', flip: true },
    { scale: 'avoidance', text: 'I tell the people close to me how I really feel.', flip: true },
    { scale: 'anxiety', text: 'I need a lot of reassurance that I’m loved.' },
    { scale: 'avoidance', text: 'I would rather handle everything alone than depend on someone.' },
    { scale: 'anxiety', text: 'I can enjoy time apart without wondering what it means.', flip: true },
    { scale: 'avoidance', text: 'I enjoy it when someone gets to know me well.', flip: true },
    { scale: 'anxiety', text: 'I often care more about people than they seem to care about me.' },
    { scale: 'avoidance', text: 'I feel uneasy when someone depends on me emotionally.' },
    { scale: 'anxiety', text: 'I rarely think about being left.', flip: true },
    { scale: 'avoidance', text: 'I find it easy to ask for a hug or for comfort.', flip: true },
  ];
  // Averages on a 1 to 7 scale from more than 17,000 people who took a published
  // questionnaire on the same two dimensions (ECR-R, Fraley). The questions here differ,
  // so the averages are a rough guide.
  const TYPICAL = { anxiety: { mean: 3.56, sd: 1.12 }, avoidance: { mean: 2.92, sd: 1.19 } };
  const STYLES = {
    secure: ['Close and steady', 'You are mostly comfortable with closeness and don’t worry much about losing it. You can ask for support and give it.',
      ['When someone I love is upset with me, I will ask what they need before I explain myself.', 'When a week has been busy, I will plan one unhurried hour with someone close to me.']],
    anxious: ['Close and watchful', 'You value closeness a lot and notice small signs that it might be at risk. Your care is a strength, and the worry can be tiring for you.',
      ['When a slow reply makes me worry, I will write down two harmless reasons before I send another message.', 'When I need reassurance, I will ask for it directly: “I could use a kind word today.”']],
    avoidant: ['Independent', 'You rely on yourself and like some distance. You handle a lot alone, and people may not know when you need them.',
      ['When someone asks how I am, I will share one true thing instead of saying “fine”.', 'When I have a small problem this week, I will ask one person for help with it.']],
    both: ['Careful with closeness', 'You want closeness and also find it risky, so you may move toward people and then pull away. This often comes from past hurt, and it can change.',
      ['When I feel the urge to pull away, I will say, “I need an evening to myself, and I will call you tomorrow.”', 'When I start to trust someone, I will share one small thing and notice how they respond.']],
  };
  // Answers are 1 to 7.
  function score(answers) {
    const avg = (scale) => {
      const mine = ITEMS.map((it, i) => [it, answers[i]]).filter(([it]) => it.scale === scale).map(([it, v]) => (it.flip ? 8 - v : v));
      return mine.reduce((a, b) => a + b, 0) / mine.length;
    };
    const anxiety = avg('anxiety'), avoidance = avg('avoidance');
    const hiA = anxiety > TYPICAL.anxiety.mean, hiV = avoidance > TYPICAL.avoidance.mean;
    const near = Math.abs(anxiety - TYPICAL.anxiety.mean) < 0.4 || Math.abs(avoidance - TYPICAL.avoidance.mean) < 0.4;
    return { anxiety, avoidance, near, style: hiA ? (hiV ? 'both' : 'anxious') : hiV ? 'avoidant' : 'secure' };
  }
  const steps = (r) => STYLES[r.style][2];
  return { ITEMS, TYPICAL, STYLES, score, steps };
})();
if (typeof module !== 'undefined') module.exports = Relationships;
