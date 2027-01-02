# How a change gets to the players

| Link | Branch | What it is |
|---|---|---|
| https://ahrenfullstop.github.io/alpha-z-game/ | `main` | the game: every test has passed |
| https://ahrenfullstop.github.io/alpha-z-game/next/ | `next` | the preview: it starts, and that is all anybody knows yet |

1. Push to `next`.
2. `next.yml` has the preview published (`pages.yml`, always run from `main`, because only `main` may publish). A preview that does not start is not shown; the last good one stays.
3. At the same time it runs the tests the change needs, side by side. `tests/needs.mjs` works out which: it follows the imports of both pages, and looks where a changed file is used. What it cannot place needs everything.
4. When all of them have passed, `main` moves forward to the same commit and is published. If one fails, the game stays as it is.

A newer push to `next` stops the tests of the older one. `built-online` opens a real room at purrnet.dev and sends a friend into it; when no room opens although purrnet.dev is there, nothing is released. Only when that service itself is away is it just a warning.

**The preview keeps to itself.** It takes a copy of the save the first time, and then has its own (`next:` in front of every name, see `vite.config.ts`); its offline cache has its own shelves too (`tools/sw.js`). To play together, everybody has to be on the same link.

**Tests by hand:** `npm ci --prefix tests`, then `node tests/run.mjs story 7`, `mp`, or `built` after a build. `node tests/needs.mjs origin/main` says what a change needs. A failed test gets one more try by itself; GitHub shows a warning if it needed it.
