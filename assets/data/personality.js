// 16-type personality test with an assertive (-A) or turbulent (-T) ending.
// All statements and descriptions are original.
const Personality = (() => {
  // Each scale runs between two letters. An exact tie goes to the second letter.
  const SCALES = [
    { key: 'EI', a: 'E', b: 'I', names: ['Extraverted', 'Introverted'], ask: 'Where you get your energy', trait: 'Extraversion',
      about: ['You recharge around people and often think out loud.', 'You recharge alone and often think before you speak.'] },
    { key: 'SN', a: 'S', b: 'N', names: ['Observant', 'Intuitive'], ask: 'What you pay attention to', trait: 'Openness',
      about: ['You trust facts, details and what has worked before.', 'You look for patterns, ideas and what could be.'] },
    { key: 'TF', a: 'T', b: 'F', names: ['Thinking', 'Feeling'], ask: 'How you decide', trait: 'Agreeableness',
      about: ['You weigh the logic first, then the effect on people.', 'You weigh the effect on people first, then the logic.'] },
    { key: 'JP', a: 'J', b: 'P', names: ['Planning', 'Flexible'], ask: 'How you organize your life', trait: 'Conscientiousness',
      about: ['You like things decided, planned and finished.', 'You like to keep options open and adapt as you go.'] },
    { key: 'AT', a: 'A', b: 'T', names: ['Assertive', 'Turbulent'], ask: 'How sure of yourself you feel', trait: 'Emotional stability',
      about: ['You stay fairly calm under pressure and rarely replay mistakes.', 'You feel pressure strongly and push yourself to do better.'] },
  ];

  // [statement, letter you lean toward if you agree]
  // Letters alternate, so a habit of agreeing with everything cancels out.
  // The first six of each scale make up the quick test.
  const BANK = {
    EI: [
      ['After a long week, I would rather see a group of friends than spend the evening alone.', 'E'],
      ['I need quiet time after a party, even one I enjoyed.', 'I'],
      ['I find it easy to start talking to someone I have never met.', 'E'],
      ['I usually work out what I think before I say it out loud.', 'I'],
      ['In a group, I’m often one of the people who talk the most.', 'E'],
      ['I would rather have one long talk with a friend than meet five friends at once.', 'I'],
      ['I get restless if I spend a whole day by myself.', 'E'],
      ['I often let a phone call ring and reply with a message.', 'I'],
      ['People can usually tell right away how I feel about something.', 'E'],
      ['It takes people a while to get to know me.', 'I'],
      ['I like being where the action is.', 'E'],
      ['I do my best work when nobody is around.', 'I'],
    ],
    SN: [
      ['I would rather learn one useful skill than discuss a big theory.', 'S'],
      ['My mind often jumps from one idea to something that seems unrelated.', 'N'],
      ['I follow instructions step by step when I put something together.', 'S'],
      ['I often wonder what the world will be like in a hundred years.', 'N'],
      ['I notice when a small thing in a room has been moved.', 'S'],
      ['I enjoy films and books that leave the meaning open.', 'N'],
      ['I trust experience more than a clever idea.', 'S'],
      ['I get excited about possibilities before I think about the practical side.', 'N'],
      ['I describe things as they are, not with comparisons.', 'S'],
      ['I look for a hidden pattern behind what happens.', 'N'],
      ['I prefer a method that is proven to one that is new.', 'S'],
      ['I get bored with routine tasks sooner than most people do.', 'N'],
    ],
    TF: [
      ['When a friend has a problem, my first thought is how to fix it.', 'T'],
      ['I find it hard to give criticism, because it may hurt.', 'F'],
      ['A fair rule should apply to everyone, even if someone gets upset.', 'T'],
      ['I often change my mind when I see how a decision affects someone.', 'F'],
      ['I enjoy a good debate, even with people I like.', 'T'],
      ['It matters more to me that people get along than that I’m right.', 'F'],
      ['I would rather hear a hard truth than a kind half-truth.', 'T'],
      ['I pick up the feelings of the people around me.', 'F'],
      ['I can put my feelings aside when I make a big decision.', 'T'],
      ['I think about what would be kind before I think about what would be efficient.', 'F'],
      ['A weak argument bothers me, even when I agree with the conclusion.', 'T'],
      ['I go with my heart when my head disagrees.', 'F'],
    ],
    JP: [
      ['I feel better once a plan is settled.', 'J'],
      ['I often start something new before I finish the last thing.', 'P'],
      ['I like to finish my work well before the deadline.', 'J'],
      ['I would rather decide on the day than plan a trip in detail.', 'P'],
      ['I keep lists, and I use them.', 'J'],
      ['A sudden change of plans is more fun than annoying.', 'P'],
      ['My things usually have a fixed place.', 'J'],
      ['I do my best work in the last hours before a deadline.', 'P'],
      ['I find it hard to relax while there is still work to do.', 'J'],
      ['I like to keep my options open for as long as I can.', 'P'],
      ['I would rather make a decision too early than too late.', 'J'],
      ['My days rarely follow the same pattern.', 'P'],
    ],
    AT: [
      ['I stay calm when many things go wrong at once.', 'A'],
      ['I replay conversations in my head and wish I had said something else.', 'T'],
      ['I rarely worry about what other people think of me.', 'A'],
      ['Even when I do well, I notice what could have been better.', 'T'],
      ['I feel sure that I can handle whatever comes next.', 'A'],
      ['My mood can change a lot in one day.', 'T'],
      ['Once I make a decision, I don’t look back.', 'A'],
      ['Criticism stays with me for days.', 'T'],
      ['I sleep well before an important day.', 'A'],
      ['I compare myself with people who are doing better than I am.', 'T'],
      ['I’m happy with who I am, faults included.', 'A'],
      ['I worry about things that will probably never happen.', 'T'],
    ],
  };

  // name, one line, description, strengths, watch out for, at work, with people
  const TYPES = {
    ISTJ: ['The Cornerstone', 'Steady, exact and true to your word.', 'You like to know the facts, make a plan and carry it out. People rely on you because you do what you said you would do, often without mentioning it.',
      ['Follows through', 'Careful with facts', 'Calm sense of duty'], ['Can hold on to a method too long', 'May carry too much without asking for help', 'Can seem distant when focused'],
      'Clear goals, clear standards and time to do things properly.', 'You show care through reliable actions more than words. Say it out loud sometimes, too.'],
    ISFJ: ['The Caretaker', 'Warm, watchful and quietly dependable.', 'You notice what people need and remember the details that matter to them. You work hard in the background and like a stable, friendly setting.',
      ['Remembers what matters to people', 'Patient', 'Thorough'], ['Finds it hard to say no', 'Hides hurt feelings', 'Can resist change'],
      'A team that values care and gives you a real thank you.', 'You give a lot. Let people know what you need before you run low.'],
    INFJ: ['The Lighthouse', 'Private, idealistic and guided by purpose.', 'You look for meaning and quickly sense what is going on under the surface. You care deeply about a few causes and people, and you like to turn a vision into a plan.',
      ['Reads people well', 'Strong principles', 'Sees the long view'], ['Sets very high ideals', 'Withdraws when hurt', 'Can burn out while helping others'],
      'Work with a purpose, quiet time to think and few interruptions.', 'You want depth more than numbers. Tell people what you see and feel, because they may not guess.'],
    INTJ: ['The Planner', 'Independent, strategic and hard to distract.', 'You see how things could work better and build a plan to get there. You trust good reasoning over tradition, and you hold yourself to a high standard.',
      ['Long-range thinking', 'Independent judgment', 'Learns fast'], ['Can dismiss feelings as noise', 'Impatient with small talk and slow steps', 'May skip explaining the reasons'],
      'Hard problems, freedom over the method and capable colleagues.', 'You are loyal to a few. Ask how someone feels before you offer the solution.'],
    ISTP: ['The Tinkerer', 'Calm, practical and good in a crisis.', 'You learn by taking things apart, trying them and seeing what happens. You stay cool when others panic, and you like freedom more than fuss.',
      ['Solves real problems', 'Cool under pressure', 'Adapts fast'], ['Gets bored with long commitments', 'Shares little of what you feel', 'May take needless risks'],
      'Hands-on problems, few meetings and room to work your own way.', 'You show love by helping and by being there. A short update on your mood helps others trust the silence.'],
    ISFP: ['The Free Hand', 'Gentle, present and quietly original.', 'You live by your own values and enjoy what is in front of you. You would rather show who you are through what you make and do than explain it.',
      ['Open-minded', 'Good eye for beauty and detail', 'Kind without making a show of it'], ['Avoids conflict until it grows', 'Long-term plans can slip', 'Takes criticism to heart'],
      'Creative or practical work with freedom and a friendly tone.', 'You give people space and hope for the same. Speak up early, while a problem is still small.'],
    INFP: ['The Dreamer', 'Idealistic, curious and true to your values.', 'You have a rich inner world and want your life to match what you believe in. You see the good in people and put real heart into the things you care about.',
      ['Deep empathy', 'Imagination', 'Strong sense of what is right'], ['Can get lost in ideas and not start', 'Takes things personally', 'Is hard on yourself'],
      'Meaningful work, creative freedom and kind feedback.', 'You listen without judging. Share your own needs as well, not only your support.'],
    INTP: ['The Puzzler', 'Curious, precise and always asking why.', 'You enjoy ideas for their own sake and want to know how everything fits together. You question assumptions, including your own.',
      ['Original analysis', 'Open to being proved wrong', 'Honest'], ['Can think for too long before acting', 'Forgets practical details', 'May sound critical without meaning to'],
      'Open questions, few rules and time to think.', 'You connect through ideas. Remember that some people want comfort before a correction.'],
    ESTP: ['The Spark', 'Bold, quick and ready for action.', 'You read a situation fast and act while others are still discussing it. You like energy, honest talk and learning by doing.',
      ['Acts fast', 'Persuasive', 'Sees practical chances'], ['Can act before checking the risk', 'Loses patience with theory', 'May miss quiet signals'],
      'Fast results, variety and real stakes.', 'You bring the fun. Slow down now and then to ask a second question.'],
    ESFP: ['The Host', 'Warm, lively and generous with your energy.', 'You make a room more fun and help people feel welcome. You live in the moment, notice style and mood, and like to share what you enjoy.',
      ['Lifts the mood', 'Practical help', 'Notices people'], ['Puts off dull tasks', 'Avoids hard talks', 'Can overspend time or money'],
      'People, variety and visible results.', 'You are easy to love. Let trusted people see your serious side as well.'],
    ENFP: ['The Explorer', 'Enthusiastic, imaginative and people-minded.', 'You see possibilities everywhere, especially in people. You connect ideas quickly and inspire others with your energy.',
      ['Creative ideas', 'Makes people feel seen', 'Adapts easily'], ['Starts more than you finish', 'Overcommits', 'Struggles with routine'],
      'New projects, freedom and people who share your excitement.', 'You go deep fast. Keep the small promises too, because they build trust.'],
    ENTP: ['The Challenger', 'Quick, inventive and fond of a good debate.', 'You enjoy turning an idea around to see if it breaks. You are at your best with a new problem and people who can keep up.',
      ['Fast thinking', 'Finds new angles', 'Confident with change'], ['May argue for fun when others are serious', 'Drops projects once the puzzle is solved', 'Skips details'],
      'Hard problems, variety and room to question things.', 'You show interest by challenging people. Tell them that, or they may hear an attack.'],
    ESTJ: ['The Organizer', 'Direct, responsible and good at getting things done.', 'You like order, clear roles and results. You step up when something needs to be organized, and you expect people to keep their word.',
      ['Decisive', 'Reliable', 'Clear communicator'], ['Can be too blunt', 'Finds it hard to let go of control', 'May judge unusual approaches early'],
      'Clear authority, clear goals and visible progress.', 'You protect and provide. Ask what kind of help someone wants before you take over.'],
    ESFJ: ['The Connector', 'Caring, sociable and keen to bring people together.', 'You notice how everyone is doing and work to keep the group happy. You value loyalty, tradition and good manners.',
      ['Builds community', 'Practical kindness', 'Keeps promises'], ['Needs approval', 'Takes conflict hard', 'May put your own needs last'],
      'Teamwork, thanks and a clear way to help.', 'You remember everyone. Check that the giving goes both ways.'],
    ENFJ: ['The Mentor', 'Encouraging, persuasive and driven by people’s growth.', 'You see what people could become and help them get there. You communicate well and like to lead a group toward something that matters.',
      ['Inspires others', 'Reads a group', 'Organized care'], ['Takes on other people’s problems', 'Sensitive to criticism', 'May push people before they are ready'],
      'Leading, teaching or coaching with a clear purpose.', 'You invest in people. Leave room for them to choose a different path.'],
    ENTJ: ['The Driver', 'Confident, strategic and focused on results.', 'You see the goal, set the course and get people moving. You enjoy a challenge and would rather fix a problem than talk around it.',
      ['Leads with clarity', 'Plans on a large scale', 'High energy for goals'], ['Impatient', 'Can overlook feelings', 'Finds it hard to rest'],
      'Big goals, real responsibility and strong colleagues.', 'You push people because you believe in them. Say that part, too.'],
  };

  const ENDING = {
    A: ['Assertive', 'You tend to trust your decisions, recover quickly and leave mistakes behind. The risk is missing a warning sign, so ask for honest feedback before a big step.'],
    T: ['Turbulent', 'You tend to question yourself, feel stress more strongly and use it to improve. The risk is never feeling good enough, so write down what went well, not only what went wrong.'],
  };

  // One if-then plan for each letter. A strong preference is a good place to stretch.
  const STEPS = {
    E: 'When I’m asked for an opinion in a group, I will count to three and invite one quiet person to speak first.',
    I: 'When I have an idea in a meeting or group chat, I will share it before it feels finished.',
    S: 'When I solve a problem the usual way, I will write down one completely different way it could be done.',
    N: 'When I get excited about an idea, I will write down the first practical step and a date.',
    T: 'When someone tells me about a problem, I will ask, “Do you want ideas, or do you want me to listen?”',
    F: 'When I feel I should say yes to keep the peace, I will say, “Let me get back to you tomorrow.”',
    J: 'When a plan changes, I will wait ten minutes before I try to fix it.',
    P: 'When I start a new project, I will first finish or cancel one old one.',
    A: 'When I’m about to make a big decision, I will ask one honest person what I might be missing.',
    Tu: 'When I replay a mistake at night, I will write down one lesson and one thing I did well, then stop.',
  };

  const itemsFor = (kind) => {
    const n = kind === 'quick' ? 6 : 12, list = [];
    for (let i = 0; i < n; i++) for (const s of SCALES) list.push({ scale: s.key, text: BANK[s.key][i][0], toward: BANK[s.key][i][1] });
    return list;
  };

  // Standard error of a scale, in percentage points. This is a design estimate: one answer
  // varies by about 27 points and answers on a scale correlate about .25 with each other.
  const errorOf = (n) => (27 * Math.sqrt(1 - 0.25)) / Math.sqrt(n);

  // answers[i] is 1 (strongly disagree) to 7 (strongly agree) for items[i].
  function score(items, answers) {
    const scales = SCALES.map((s) => {
      const mine = items.map((it, i) => [it, answers[i]]).filter(([it]) => it.scale === s.key);
      const total = mine.reduce((sum, [it, v]) => sum + (it.toward === s.a ? v - 1 : 7 - v), 0);
      const toA = (100 * total) / (6 * mine.length), first = toA > 50, pct = first ? toA : 100 - toA;
      return { key: s.key, letter: first ? s.a : s.b, other: first ? s.b : s.a, side: first ? 0 : 1, toA, pct: Math.round(pct), close: pct - 50 < errorOf(mine.length) };
    });
    const type = scales.slice(0, 4).map((s) => s.letter).join(''), ending = scales[4].letter;
    // The type you would get if the closest letter had gone the other way.
    const nearest = scales.slice(0, 4).filter((s) => s.close).sort((x, y) => x.pct - y.pct)[0];
    const alternative = nearest ? scales.slice(0, 4).map((s) => (s === nearest ? s.other : s.letter)).join('') : null;
    return { type, ending, code: `${type}-${ending}`, scales, alternative };
  }

  // Steps for the most one-sided preferences.
  const steps = (result) => [...result.scales].sort((x, y) => y.pct - x.pct).slice(0, 3)
    .map((s) => STEPS[s.key === 'AT' && s.letter === 'T' ? 'Tu' : s.letter]);

  return { SCALES, BANK, TYPES, ENDING, STEPS, itemsFor, score, steps, errorOf };
})();
if (typeof module !== 'undefined') module.exports = Personality;
