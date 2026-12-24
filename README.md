# Know yourself

Seven tests about how you think, feel, decide and connect, plus daily practice and brain games. Open `index.html` in a browser. There is nothing to install and no server is needed.

| Page | What it does |
| --- | --- |
| `index.html` | Home page with all the tests |
| `iq.html` | IQ test, full and quick |
| `eq.html` | EQ test: faces, situations and a self-rating |
| `personality.html` | 16-type test with an -A or -T ending |
| `values.html` | Ten values, and which ones get too little room |
| `stress.html` | Stress habits that help and that drain |
| `relationships.html` | Comfort with closeness, shown on a map |
| `interests.html` | Work interests (RIASEC) |
| `profile.html` | All results, patterns across tests, your plan and notes |
| `daily.html` | Daily practice |
| `games.html` | Twelve games and drills, most of them for two people, plus daily puzzles |

## How the scores work

- **EQ:** 36 questions with better and worse answers, as in ability tests such as the MSCEIT. The total is put on a scale where 100 is average and 15 is one standard deviation. The average comes from the expected difficulty of each question (`easy` in `assets/data/eq.js`), and the spread from the reliability of published tests of this kind. Both are design estimates, not norms from real test takers. The self-rating is shown separately and doesn't change the score.
- **Personality:** 12 statements per scale (6 in the quick test), half leaning each way. The side above 50% gives the letter.
- **Values:** each value is compared with the person's own average, as in Schwartz's scoring instructions.
- **Work interests:** the sum of six activities for each of the six types.
- **Closeness:** the average of eight statements on each of two scales. The typical values come from the published ECR-R sample.
- **Stress habits:** the average of four statements for each habit.

All questions are original. Each results page explains its method and links to its sources. The tests are for self-reflection, not diagnosis or hiring.

## Code

- `assets/site.css` and `assets/site.js`: shared design, navigation, storage and the plan
- `assets/quiz.js`: runs any of the question tests
- `assets/data/`: questions and scoring, usable in Node
- `assets/faces.js`: the drawn faces in the EQ test
- `assets/daily*` and `assets/games/`: daily practice and games
- `tests/`: run `node --test tests/scoring.test.js`, `node tests/iq-check.js`, `node tests/games-engines.js` and `node tests/games-rules.js`

Answers are saved only in the browser (`localStorage`, keys that start with `iqeq.` and `iq20.`).
