# 3-pillars-tasks-management

A Claude Code plugin: TRDD cards, the PRRD and specs, the CLIs `trddgrep`, `prrdgrep` and `specgrep`, and mods in `hooks/`. The README says what each part does. The cards of this project are in `design/`; read and change them only with the CLIs in `bin/`.

- `bin/lib/*.mjs` is built from `src/`: run `npm run build` after a change there and commit both.
- `node --test tests/<file>.test.mjs` runs one test file. `npm run test:hooks` runs the tests of the mods.

## Realtime kanban page

`/3-pillars-tasks-management:show-realtime-kanban` opens one page in the browser with the cards of every running Claude Code session on the machine. The page never changes a card. What the reader can do with it is in the README.

How it works:

1. The skill runs `scripts/realtime-kanban/open.sh --detach`, which finds a Node and runs `open.mjs`. That makes sure that the one helper runs and the one page is open; when both are, it does nothing.
2. The helper, `server.mjs`, listens on `127.0.0.1` only. Its port and secret are in `~/.claude/3-pillars/kanban-live/run.json`, readable by the user alone, with a copy in each other config folder that called the skill. It stops 10 minutes after the page is closed. When it ends, it writes why into `end.json` in that folder; it has no other output.
3. It finds the sessions in `<config dir>/sessions/` of these folders (`sessions.mjs`). The mod `hooks/kanban-live` also reports its own session, and takes it off the page when its switch is off. Never read the `.key` files in that folder: they are secrets.
4. `projects.mjs` reads and watches the card folders of each project (project, LOCAL and Global) and its Git remote. Whether a header is damaged is judged by trddgrep's own reader (`bin/lib/card-graph.mjs`), never by a rule of the page. Changes that come within 0.3 s share one scan; macOS loses watch events on a busy machine, so the time of each folder is also looked at every 2 s, and a full scan every 20 s catches a file that was changed in place.
5. The page gets the cards as events from `/events`, and the full text of one card from `/card`.

The page is in `scripts/realtime-kanban/web/`: `app.js` (board, motion, selection), `logic.js` (rules without a browser), `viewer.js` and `markdown.js` (the open card), `glow.js`, `tips.js` (tooltips) and `app.css`.

Rules to keep:

- **One helper and one page on the machine** (order of the USER, TRDD-3YR4FPV5). The port is the lock (`single.mjs`): it depends on the user alone, and a helper that finds another one there ends with code 3. A helper that does not answer is still the helper. Only the helper grants a page (`POST /open`), to one caller, and never while one is open or on its way. Tests must set `THREEP_KANBAN_PORTS`, `THREEP_KANBAN_HOME` and `HOME`, or they meet the reader's own helper.
- **One update at a time.** The board takes all waiting changes as one update, lets the cards land (0.7 s), then rests for 0.3 s (`PAUSE_MS`). A click of the reader is shown at once.
- **No layer on a card at rest.** `position`, `z-index`, `::before` and `::after` belong only to a card that moves, glows or is selected. Each lane is one layer. With 5,700 cards, layers on every card cost Safari's engine 81% of a core while cards changed, instead of 11%. Measure Safari and Chrome after any change of this: what helps one can hurt the other.
- **No size limit and no inner scrollbar**, except in the open card.
- **Text goes in as text**, never as HTML, and no inline script or style: the page's policy blocks them.
- A new script in `web/` must also be in the list in `server.mjs`; a new column needs a text in `tips.js`. Tests check both.

Tests: `tests/realtime-kanban-{server,open,page}.test.mjs` and `hooks/tests/kanban-live*.test.ts`. A change of the page also needs a look in a real browser, light and dark. After a change in `web/`, reload the page; after a change of the helper, stop it and run the skill again.
