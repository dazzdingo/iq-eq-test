// EQ test: questions and scoring. All questions are original.
// Runs in the browser as window.EQ and in Node through require().
const EQ = (() => {
  // The four areas follow the ability model of emotional intelligence.
  const AREAS = {
    see: { name: 'Reading faces', short: 'Which emotion a face shows' },
    know: { name: 'Understanding emotions', short: 'What causes a feeling and what it turns into' },
    self: { name: 'Managing your own emotions', short: 'What helps when a feeling is yours' },
    others: { name: 'Managing emotions with others', short: 'What helps when a feeling is someone else’s' },
  };

  // Every option is [text, credit]. Credit runs from 0 to 1.
  // easy = the share of the credit an average adult is expected to earn. This is a design estimate.
  // quick = the question is also in the quick test.
  const face = (id, look, easy, quick, options, why) => ({
    id, area: 'see', face: look, easy, quick, q: 'What does this face show most clearly?',
    options: options.map((text, i) => [text, i ? 0 : 1]), why,
  });
  const one = (id, easy, quick, story, q, options, why) => ({
    id, area: 'know', easy, quick, story, q, options: options.map((text, i) => [text, i ? 0 : 1]), why,
  });
  const act = (area) => (id, easy, quick, story, q, options, why) => ({ id, area, easy, quick, story, q, options, why, graded: true });
  const self = act('self'), others = act('others');

  const ITEMS = [
    face('f1', 'joy', 0.93, false, ['Real enjoyment', 'Polite smile', 'Surprise', 'Contempt', 'Relief', 'Pride'],
      'The mouth corners go up and the cheeks push the lower eyelids into a curve. That change around the eyes is the usual sign of real enjoyment.'),
    face('f2', 'sad', 0.86, true, ['Sadness', 'Fear', 'Anger', 'Disgust', 'Boredom', 'Contempt'],
      'The inner ends of the eyebrows are pulled up, the eyelids droop and the mouth corners turn down. Those three together point to sadness.'),
    face('f3', 'anger', 0.85, false, ['Anger', 'Disgust', 'Sadness', 'Fear', 'Surprise', 'Embarrassment'],
      'The eyebrows are pulled down and together, the eyes are narrowed and the lips are pressed into a line. That is the classic pattern for anger.'),
    face('f4', 'surprise', 0.78, false, ['Surprise', 'Fear', 'Joy', 'Anger', 'Disgust', 'Sadness'],
      'The eyebrows are raised in smooth curves, the eyes are wide and the jaw drops open in a relaxed oval. Fear looks similar, but it pulls the eyebrows together and stretches the mouth sideways.'),
    face('f5', 'fear', 0.6, true, ['Fear', 'Surprise', 'Sadness', 'Anger', 'Disgust', 'Joy'],
      'The eyes are wide as in surprise, but the eyebrows are raised and pulled together, and the mouth is stretched sideways. Fear and surprise are the two faces people mix up most.'),
    face('f6', 'disgust', 0.68, true, ['Disgust', 'Anger', 'Fear', 'Sadness', 'Contempt', 'Surprise'],
      'The nose is wrinkled and the upper lip is raised. Anger also lowers the eyebrows, but it leaves the nose smooth and presses the lips together.'),
    face('f7', 'polite', 0.62, true, ['Polite smile', 'Real enjoyment', 'Sadness', 'Surprise', 'Fear', 'Disgust'],
      'Only the mouth is smiling. The cheeks and eyelids have not moved, which is typical of a smile made to be polite.'),
    face('f8', 'contempt', 0.5, false, ['Contempt', 'Real enjoyment', 'Sadness', 'Fear', 'Surprise', 'Disgust'],
      'One corner of the mouth is tightened and raised while the other stays still. A one-sided mouth like this is the usual sign of contempt.'),

    one('u1', 0.9, false, 'Minh has waited a week for a medical result and expects bad news. The doctor calls to say everything is clear.',
      'What is Minh most likely to feel first?', ['Relief', 'Pride', 'Hope', 'Guilt', 'Boredom'],
      'Relief comes when something bad that you expected does not happen. Hope comes before you know the result, and pride needs something you achieved.'),
    one('u2', 0.88, true, 'Priya spent a month on a report. In a meeting, a coworker presents it as their own work.',
      'What is Priya most likely to feel?', ['Anger', 'Guilt', 'Shame', 'Regret', 'Fear'],
      'Anger comes when someone else causes a loss and it seems unfair. Guilt, shame and regret all need Priya to see herself as the cause.'),
    one('u3', 0.68, true, 'Tom forgot to pick up his sister, and she waited an hour in the rain. He keeps thinking, “That was a bad thing to do, and I want to make it up to her.”',
      'Which word fits Tom’s feeling best?', ['Guilt', 'Shame', 'Envy', 'Sadness', 'Disappointment'],
      'Guilt is about something you did, and it pushes you to repair it. Shame is about who you are, and it pushes you to hide.'),
    one('u4', 0.62, true, 'Sofia fails an exam that everyone else passed. She thinks, “There is something wrong with me,” and avoids her classmates for days.',
      'Which word fits Sofia’s feeling best?', ['Shame', 'Guilt', 'Regret', 'Anger', 'Jealousy'],
      'She is judging her whole self and wants to hide, which is shame. Guilt would be about one action, such as not studying enough.'),
    one('u5', 0.76, false, 'Lan turned down a job in May. By October the company is doing very well, and she keeps replaying the day she said no.',
      'What is Lan most likely to feel?', ['Regret', 'Guilt', 'Contempt', 'Jealousy', 'Relief'],
      'Regret comes from comparing what happened with what would have happened if you had chosen differently. Nobody was harmed, so guilt does not fit.'),
    one('u6', 0.8, false, 'Karim has looked forward to an outdoor concert for months. A storm hits, and the concert is called off.',
      'What is Karim most likely to feel?', ['Disappointment', 'Regret', 'Guilt', 'Contempt', 'Shame'],
      'Disappointment comes when something good that you expected does not happen. Regret would need a choice of his own to look back on.'),
    one('u7', 0.6, true, 'Omar’s best friend now spends every weekend with someone new. Omar worries that he is losing his place.',
      'Which word fits Omar’s feeling best?', ['Jealousy', 'Envy', 'Guilt', 'Contempt', 'Regret'],
      'Jealousy is the fear of losing a relationship to a third person. Envy is wanting something that another person has.'),
    one('u8', 0.52, false, 'Grace watches a colleague flatter the boss again. She isn’t upset. She has simply decided that he is not worth taking seriously.',
      'Which word fits Grace’s feeling best?', ['Contempt', 'Anger', 'Envy', 'Disgust', 'Fear'],
      'Contempt is cool. It means looking down on someone rather than wanting to confront them. Anger would push her to change what he does.'),
    one('u9', 0.82, false, 'Ella hugs her son goodbye as he moves to another city for his first job, the one he worked years to get.',
      'Which mix is Ella most likely to feel?', ['Pride and sadness', 'Guilt and relief', 'Envy and joy', 'Anger and pride', 'Fear and contempt'],
      'His success brings pride and his leaving brings sadness. Two opposite feelings can be real at the same moment.'),
    one('u10', 0.7, true, 'Sam is a little annoyed that a flatmate never washes up. Sam has asked twice, nothing has changed, and a month goes by without a word about it.',
      'If nothing changes, what is the annoyance most likely to become?', ['Resentment', 'Guilt', 'Fear', 'Surprise', 'Embarrassment'],
      'Annoyance that keeps being triggered and never gets dealt with builds into resentment, which is a stored anger about being treated unfairly.'),
    one('u11', 0.56, true, 'Two people hear that their company may close an office. Ben feels anxious. Ruth feels sad.',
      'Which belief best explains the difference?',
      ['Ben thinks it might still go either way, and Ruth thinks the loss is certain', 'Ben thinks it is his fault, and Ruth thinks it is not', 'Ben thinks it is unfair, and Ruth thinks it is fair', 'Ben likes his job, and Ruth does not', 'Ben has been told more than Ruth has'],
      'Anxiety is about a threat that is still uncertain. Sadness is about a loss that feels final.'),
    one('u12', 0.72, false, 'Dev is furious because Ana didn’t come to their meeting.',
      'Which fact would most likely turn the anger into worry?',
      ['Ana has never missed a meeting before, and her phone is off', 'Ana was also late last week', 'Ana said the meeting was not important', 'The meeting had taken a long time to arrange', 'Other people were annoyed too'],
      'Anger needs someone to blame. This fact suggests that something has happened to Ana, so the blame drops away and a possible danger takes its place.'),

    self('s1', 0.72, true, 'You get a harsh email from a colleague at 5 pm. You are angry, and you have a reply half written in your head.',
      'What would help most?', [
        ['Write the reply but don’t send it, then read both emails again in the morning', 1],
        ['Ask a friend to read the email with you and tell you how it sounds to them', 0.7],
        ['Decide it doesn’t matter and try not to think about it', 0.3],
        ['Reply now, while you still remember exactly what you want to say', 0]],
      'Anger fades with time, and a delay lets you check what the email really says. Trying not to think about something usually brings it back.'),
    self('s2', 0.7, true, 'You have a big presentation tomorrow and your heart is racing.',
      'What would help most?', [
        ['Practice once more, and tell yourself the energy means your body is getting ready', 1],
        ['Go for a walk to burn off some of the tension', 0.7],
        ['Tell yourself to calm down and stop being silly', 0.3],
        ['Avoid looking at the slides so that you don’t get more nervous', 0]],
      'Seeing nerves as energy is easier than forcing yourself to be calm, and practice deals with the cause. Avoiding the slides feels better tonight and worse tomorrow.'),
    self('s3', 0.74, false, 'You didn’t get a promotion that you wanted very much.',
      'What would help most over the next week?', [
        ['Let yourself be disappointed, then ask what would make you a stronger candidate', 1],
        ['Talk it over with someone you trust', 0.8],
        ['Keep extra busy so there is no time to think about it', 0.3],
        ['Go over every mistake you may have made, again and again', 0]],
      'Accepting the feeling and then acting on the cause works best. Going over the same mistakes without a next step keeps the low mood going.'),
    self('s4', 0.66, true, 'You have felt flat and tired for two weeks and have stopped seeing friends.',
      'Which first step would help most?', [
        ['Plan one small thing you used to enjoy, and do it even if you don’t feel like it', 1],
        ['Tell someone close to you how you have been feeling', 0.9],
        ['Wait until you feel more like yourself, then get back in touch', 0.2],
        ['Tell yourself that other people have it worse', 0]],
      'In a low mood, action usually comes before motivation, so one small planned activity helps. Telling someone is nearly as good. If a low mood lasts, a doctor or counselor can help.'),
    self('s5', 0.68, false, 'A friend makes a joke about you in front of others, and it hurts.',
      'What would help most?', [
        ['Tell your friend in private, later, that the joke hurt', 1],
        ['Ask yourself whether they meant harm before you decide what to do', 0.7],
        ['Laugh along and say nothing about it, then or later', 0.2],
        ['Make a sharper joke about them on the spot', 0]],
      'A private, direct word deals with the hurt and protects the friendship. Hiding the feeling tends to leave it in place, and the same joke may come back.'),
    self('s6', 0.65, false, 'You keep worrying at night about a problem you can’t solve until Monday.',
      'What would help most?', [
        ['Write down the worry and the first thing you will do on Monday', 1],
        ['Get up and do something quiet until you feel sleepy', 0.8],
        ['Try hard to push the thought out of your mind', 0.2],
        ['Think through every way that it could go wrong', 0]],
      'A written next step tells your mind that the problem is being handled. Pushing a thought away tends to bring it back more strongly.'),
    self('s7', 0.7, true, 'You shouted at your partner after a bad day at work. An hour later you feel guilty.',
      'What would help most?', [
        ['Say sorry, name what you did, and explain without using the bad day as an excuse', 1],
        ['Say sorry and promise that it will never happen again', 0.6],
        ['Be extra nice for the evening and hope that it blows over', 0.3],
        ['Point out that they also shout sometimes', 0]],
      'Guilt is useful when it leads to repair. A specific apology does that. A promise you can’t be sure to keep may damage trust later.'),
    self('s8', 0.6, false, 'A close friend buys the kind of home you have wanted for years. You feel envy, and you don’t like that you feel it.',
      'What would help most?', [
        ['Admit the envy to yourself, and use it as a sign of what you want to work toward', 1],
        ['Congratulate your friend and think about what you like in your own life', 0.8],
        ['Tell yourself that a good friend would never feel this', 0.2],
        ['See less of your friend until the feeling passes', 0]],
      'Naming a feeling makes it easier to handle, and envy says something about your goals. Judging yourself for having it adds shame on top.'),

    others('o1', 0.72, true, 'A friend calls you in tears because their relationship has just ended.',
      'What is the best thing to do first?', [
        ['Listen, and say that it makes sense to feel this bad', 1],
        ['Ask if they want company tonight', 0.8],
        ['Tell them they will find someone better', 0.3],
        ['Explain what went wrong, so that they can learn from it', 0]],
      'People who are very upset need to feel understood before they can use advice. “You will find someone better” is kind, but it skips past the pain.'),
    others('o2', 0.68, true, 'A teammate who is usually reliable has missed two deadlines and seems quiet.',
      'What is the best thing to do?', [
        ['Ask in private how they are, and mention what you have noticed', 1],
        ['Offer to take one task off their list this week', 0.7],
        ['Say nothing and hope that things improve', 0.2],
        ['Bring up the missed deadlines in the team meeting', 0]],
      'A change in someone’s usual behavior often has a cause you can’t see. A private question opens the door, and raising it in public would add embarrassment.'),
    others('o3', 0.66, false, 'An angry customer says your company has wasted a whole day of their time.',
      'What is the best way to begin?', [
        ['“You lost a whole day, and I can see why you’re angry. Let me find out what happened.”', 1],
        ['“I’m sorry about that. Let me look into it.”', 0.8],
        ['“If you could calm down, I will be able to help you.”', 0.1],
        ['“That isn’t my department, but I can give you a number.”', 0]],
      'Naming the loss shows that you heard it, which lowers anger faster than a general apology. Being told to calm down usually makes people angrier.'),
    others('o4', 0.7, false, 'Two friends you like equally are in an argument. One of them asks whose side you are on.',
      'What is the best answer?', [
        ['“I care about you both. Tell me how it has been for you.”', 1],
        ['“I would rather stay out of it, but I hope you two can talk.”', 0.7],
        ['“Yours, of course,” and then you say the same to the other one', 0],
        ['“You are both being childish.”', 0.1]],
      'You can take the feeling seriously without taking a side. Agreeing with both in secret works until they compare notes.'),
    others('o5', 0.6, true, 'You have to tell a colleague that their work needs major changes. They tried very hard on it.',
      'What is the best approach?', [
        ['Meet in private, be clear about what must change and why, and plan the next step together', 1],
        ['Do it in private, but start with a lot of praise and mention the changes briefly at the end', 0.5],
        ['Send a detailed list of the problems by email, so they can read it alone', 0.4],
        ['Fix it yourself so they don’t get hurt', 0]],
      'Clear and kind beats vague and kind. Too much praise can hide the message, and fixing it in secret takes away the chance to improve.'),
    others('o6', 0.67, false, 'A child is crying hard because a toy broke.',
      'What is the best first response?', [
        ['“You really liked that toy. It’s sad that it broke.”', 1],
        ['Give them a hug and wait until the crying slows down', 0.9],
        ['“Don’t cry, we can buy another one.”', 0.3],
        ['“It’s only a toy. Big kids don’t cry about that.”', 0]],
      'Naming the feeling teaches a child what it is and that it is allowed. Quick fixes and “don’t cry” teach them to hide it.'),
    others('o7', 0.56, false, 'Your friend is about to start a job they are excited about. You think it is a mistake, but the contract is signed.',
      'What is the best thing to say when they share the news?', [
        ['Share their excitement, and ask what they are looking forward to most', 1],
        ['Say congratulations and change the subject', 0.4],
        ['Say you are happy for them, then list your concerns', 0.3],
        ['Say that you would not have taken it', 0]],
      'The decision is made, so doubts now only cost them joy. Showing real interest in good news strengthens a relationship as much as support in bad times.'),
    others('o8', 0.62, true, 'In a meeting, a new colleague suggests an idea and nobody responds. They go quiet and look down.',
      'What is the best thing to do?', [
        ['Say, “I would like to go back to that idea. Can you tell us more?”', 1],
        ['Tell them after the meeting that you liked the idea', 0.7],
        ['Send them a smile and move on', 0.4],
        ['Suggest the same idea later in clearer words', 0]],
      'Bringing the idea back while everyone is there repairs the moment and gives them the credit. Praise afterward is kind, but the group never hears it.'),
  ];

  // Self-rating, 1 (not like me) to 5 (very like me). flip = agreeing means a lower rating.
  const rate = (area, text, flip = false) => ({ area, text, flip });
  const SELF = [
    rate('see', 'I can usually tell when someone is upset, even when they say they are fine.'),
    rate('know', 'When my mood changes, I can usually say what caused it.'),
    rate('self', 'When I’m angry, I say things that I wish I hadn’t.', true),
    rate('others', 'People often come to me when they need to talk.'),
    rate('see', 'Other people’s reactions often take me by surprise.', true),
    rate('know', 'I can feel two opposite things at once and name them both.'),
    rate('self', 'I can stay steady when a plan falls apart.'),
    rate('others', 'I don’t know what to say when someone starts to cry.', true),
    rate('see', 'I notice small changes in a person’s voice.'),
    rate('know', 'Often I feel bad and have no idea why.', true),
    rate('self', 'After bad news, I find a way to get going again.'),
    rate('others', 'I can calm a tense conversation down.'),
    rate('see', 'I can sense the mood of a room soon after I walk in.'),
    rate('know', 'I can guess how a friend will feel about news before I share it.'),
    rate('self', 'One bad moment can ruin my whole day.', true),
    rate('others', 'I can give someone bad news without making it worse.'),
  ];

  // ---- scoring
  // The published situational tests of emotional understanding and management report
  // reliabilities of .48 (42 items) and .67 (44 items). That equals an average
  // correlation between items of about .02 to .04. This test is assumed to sit at the
  // upper end, because it covers four areas with fewer items that differ more in difficulty.
  const ITEM_R = 0.04;
  const GRADED_SD = 0.3; // spread of the credit on one graded question
  const itemSd = (item) => (item.graded ? GRADED_SD : Math.sqrt(item.easy * (1 - item.easy)));
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  // Average and spread of the total for a set of questions, from classical test theory.
  function norm(items) {
    const sds = items.map(itemSd), own = sum(sds.map((s) => s * s));
    const shared = ITEM_R * (sum(sds) ** 2 - own), n = items.length;
    const variance = own + shared;
    return { mean: sum(items.map((i) => i.easy)), sd: Math.sqrt(variance), reliability: (n / (n - 1)) * (shared / variance) };
  }

  // answers[id] is the index of the chosen option in item.options, or undefined.
  const credit = (item, answer) => (item.options[answer] ? item.options[answer][1] : 0);

  function score(items, answers) {
    const n = norm(items), raw = sum(items.map((i) => credit(i, answers[i.id])));
    const eq = clamp(Math.round(100 + (15 * (raw - n.mean)) / n.sd), 55, 145);
    const margin = Math.round(1.2816 * 15 * Math.sqrt(1 - n.reliability)); // 80% range
    const areas = {};
    for (const key of Object.keys(AREAS)) {
      const mine = items.filter((i) => i.area === key);
      areas[key] = {
        pct: Math.round((100 * sum(mine.map((i) => credit(i, answers[i.id])))) / mine.length),
        typical: Math.round((100 * sum(mine.map((i) => i.easy))) / mine.length),
        n: mine.length,
      };
    }
    return { eq, lo: Math.max(55, eq - margin), hi: Math.min(145, eq + margin), raw, max: items.length, reliability: n.reliability, areas };
  }

  // ratings[i] is 1 to 5 for SELF[i]. Gives the average out of 5 for each area.
  function selfScore(ratings) {
    const value = (r, i) => (SELF[i].flip ? 6 - r : r), areas = {};
    for (const key of Object.keys(AREAS)) {
      const mine = ratings.map((r, i) => [value(r, i), i]).filter(([, i]) => SELF[i].area === key).map(([v]) => v);
      areas[key] = sum(mine) / mine.length;
    }
    return { all: sum(ratings.map(value)) / ratings.length, areas };
  }

  // One small if-then plan per idea. The first one of an area is the easiest to start with.
  const STEPS = {
    see: ['When I start a conversation today, I will look at the person’s eyes and eyebrows first and guess the feeling before I speak.',
      'When I’m not sure how someone feels, I will ask, “You seem a bit tense, is that right?” instead of guessing.'],
    know: ['When I notice a strong feeling, I will name it with one exact word and write down what set it off.',
      'When someone’s reaction surprises me, I will ask myself what they must believe for that feeling to make sense.'],
    self: ['When I feel angry at a message, I will write my reply, save it, and read it again after an hour.',
      'When a worry keeps coming back, I will write down the worry and one next action with a time.'],
    others: ['When a friend tells me about a problem, I will say what I think they feel before I give any advice.',
      'When someone shares good news, I will ask two questions about it before I talk about myself.'],
  };

  const itemsFor = (kind) => (kind === 'quick' ? ITEMS.filter((i) => i.quick) : ITEMS);
  return { AREAS, ITEMS, SELF, STEPS, itemsFor, norm, credit, score, selfScore };
})();
if (typeof module !== 'undefined') module.exports = EQ;
