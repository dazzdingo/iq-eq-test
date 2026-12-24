// Work interests test, built on Holland’s six interest types (RIASEC). All activities are original.
const Interests = (() => {
  const TYPES = {
    R: { name: 'Making', holland: 'Realistic', about: 'Working with your hands, tools, machines, plants or animals.', jobs: ['Electrician', 'Mechanic', 'Chef', 'Farmer', 'Civil engineering technician', 'Pilot'],
      items: ['Repair a bicycle', 'Build a wooden shelf', 'Grow vegetables to sell', 'Install wiring in a new house', 'Drive or operate heavy machines', 'Set up solar panels on a roof'],
      step: 'When I have a free afternoon this month, I will build or repair one real thing and note whether I lost track of time.' },
    I: { name: 'Investigating', holland: 'Investigative', about: 'Finding out how things work through research, data and analysis.', jobs: ['Data analyst', 'Software developer', 'Doctor', 'Researcher', 'Pharmacist', 'Economist'],
      items: ['Run an experiment to test an idea', 'Look for patterns in a large set of data', 'Work out why a system keeps failing', 'Read about a new scientific discovery', 'Compare studies to see which one is right', 'Study how a disease spreads'],
      step: 'When a question bothers me this week, I will spend 30 minutes on finding the evidence and write down what I found.' },
    A: { name: 'Creating', holland: 'Artistic', about: 'Making something original with words, images, sound or design.', jobs: ['Designer', 'Writer', 'Photographer', 'Architect', 'Video editor', 'Musician'],
      items: ['Design a poster', 'Write a short story', 'Edit a video', 'Compose or arrange a piece of music', 'Choose colors and furniture for a room', 'Act or perform on a stage'],
      step: 'When I sit down on Sunday, I will make one small creative thing and show it to one person.' },
    S: { name: 'Helping', holland: 'Social', about: 'Teaching, guiding and caring for people.', jobs: ['Teacher', 'Nurse', 'Counselor', 'Social worker', 'Trainer', 'Physical therapist'],
      items: ['Teach someone to read', 'Help a new colleague settle in', 'Listen to someone who is having a hard time', 'Lead an activity for children', 'Help a patient recover after surgery', 'Volunteer at a community center'],
      step: 'When someone asks me how to do something this week, I will teach it to them instead of doing it for them.' },
    E: { name: 'Leading', holland: 'Enterprising', about: 'Starting things, persuading people and taking charge.', jobs: ['Sales manager', 'Founder', 'Lawyer', 'Project manager', 'Real estate agent', 'Marketing manager'],
      items: ['Start a small business', 'Convince a client to sign a contract', 'Lead a team toward a sales target', 'Give a speech to win support', 'Negotiate a better price', 'Manage a shop or restaurant'],
      step: 'When I see something that could be better at work, I will pitch one idea with a number in it.' },
    C: { name: 'Organizing', holland: 'Conventional', about: 'Keeping information, money and processes in good order.', jobs: ['Accountant', 'Office manager', 'Auditor', 'Payroll specialist', 'Logistics planner', 'Database administrator'],
      items: ['Keep a budget up to date', 'Check a report for mistakes', 'Set up a filing system that everyone can use', 'Plan a delivery schedule', 'Enter records and keep them accurate', 'Write a clear step-by-step procedure'],
      step: 'When one part of my work feels messy, I will write a checklist for it and use it for a week.' },
  };
  const LETTERS = Object.keys(TYPES);
  const ITEMS = [0, 1, 2, 3, 4, 5].flatMap((n) => LETTERS.map((letter) => ({ letter, text: TYPES[letter].items[n] })));

  // Answers are 1 (would dislike a lot) to 5 (would like a lot). The score is the sum for each type.
  function score(answers) {
    const list = LETTERS.map((letter, order) => {
      const mine = ITEMS.map((it, i) => [it, answers[i]]).filter(([it]) => it.letter === letter).map(([, v]) => v);
      const sum = mine.reduce((a, b) => a + b, 0);
      return { letter, order, name: TYPES[letter].name, sum, pct: Math.round((100 * (sum - 6)) / 24) };
    }).sort((x, y) => y.sum - x.sum || x.order - y.order);
    return { list, code: list.slice(0, 3).map((t) => t.letter).join(''), flat: list[0].sum - list[5].sum <= 4 };
  }
  const steps = (r) => r.list.slice(0, 3).map((t) => TYPES[t.letter].step);
  return { TYPES, LETTERS, ITEMS, score, steps };
})();
if (typeof module !== 'undefined') module.exports = Interests;
