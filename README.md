# planner

A personal life planner: calendar, tasks, goals, habits, money, journal, vision board and prayer board.

- `index.html` is the whole planner.
- `manifest.webmanifest`, `sw.js` and `icons/` make it installable as an app that opens offline.

- `cloud.js` adds optional email sign-in and syncing with Firebase. `vendor/` holds the Firebase library.
- `firestore.rules` is what keeps each planner private. Paste it into Firebase > Firestore > Rules.

Entries are never stored in this repository. Without an account they stay in the browser on that
device. With one, they are saved to the Firebase project and sync between devices.

## Backtest

`backtest/` is a separate app for testing forex and futures ideas on past prices, with a rule tester and
a candle-by-candle replay. It shares nothing with the planner. Price files stay in the browser.
`engine.js` does the calculations, `charts.js` draws, `app.js` is the screens. Check the calculations
with `cd backtest && node --test`.
