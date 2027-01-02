# 3-pillars-tasks-management

A Claude Code plugin: TRDD cards, the PRRD and specs, the CLIs `trddgrep`, `prrdgrep`, `specgrep` and `kanbangrep` (which only reads: the TRDDs are the kanban), and mods in `hooks/`. The README says what each part does. The cards of this project are in `design/`; read and change them only with the CLIs in `bin/`.

- `npm ci --ignore-scripts` installs what the build, the tests and the lint need. No install script of a package runs, here or on GitHub: esbuild is the only package with one, and it finds its program without it.
- `uv sync --extra dev` installs what the Python side needs: pytest, ruff and mypy, for `scripts/` and the `tests/*.py` files. Without `--extra dev` none of them is installed. Then `uv run pytest tests/<file>.py` runs one test file.
- `bin/lib/*.mjs` is built from `src/`: run `npm run build` after a change there and commit both.
- `docs/worker-common-rules.md` holds the rules for every worker; rules 4 to 6 (reading, searching, editing) bind the main session too. Read it before the first edit and name it in every brief.
- `node --test tests/<file>.test.mjs` runs one test file. `npm run test:hooks` runs the tests of the mods, and `npm run test:hooks -- hooks/tests/<file>.test.ts` one file of them.

## Files that are downloaded or generated

A new clone has none of these. Git ignores them all: never commit one. Each can be deleted at any time, because its command makes it again.

| Path | Needed for | Made again by |
|---|---|---|
| `node_modules/` | build, lint, type checks, Node tests | `npm ci --ignore-scripts` |
| `.venv/` | `scripts/`, the Python tests, ruff, mypy | `uv sync --extra dev` |
| `.claude-plugin/types/` | `npm run typecheck:hooks` | Claude Code, when it loads this folder as a plugin in an interactive session |
| `.deps/build-deps/` | the rebuild skill, in a development checkout only | `scripts/build_tools.py`, when the skill `rebuild-binaries` runs |
| `__pycache__/`, `.pytest_cache/`, `.ruff_cache/`, `.mypy_cache/` | nothing, they only save time | the tool that uses them |
| `*_index_3ps.db*` | nothing, they only save time | `trddgrep` |

`npm ci` and `uv sync` need the network; after that the build works offline. To set up a new clone: `npm ci --ignore-scripts`, `npm run build`, `uv sync --extra dev`.

`bin/lib/*.mjs` is generated too, but it is tracked and ships with the plugin: never delete it, build it again with `npm run build` and commit it.

## Realtime kanban page

`/3-pillars-tasks-management:show-realtime-kanban` opens one page in the browser with the cards of every running Claude Code session on the machine. The page never changes a card. What the reader can do with it is in the README.

How it works:

1. The skill runs `scripts/realtime-kanban/open.sh --detach`, which finds a Node and runs `open.mjs`. That makes sure that the one helper runs and the one page is open; when both are, it does nothing.
2. The helper, `server.mjs`, listens on `127.0.0.1` only. Its port and secret are in `~/.claude/3-pillars/kanban-live/run.json`, readable by the user alone, with a copy in each other config folder that called the skill. It stops 10 minutes after the page is closed. When it ends, it writes why into `end.json` in that folder; it has no other output.
3. It finds the sessions in `<config dir>/sessions/` of these folders (`sessions.mjs`). The mod `hooks/kanban-live` also reports its own session, and takes it off the page when its switch is off. Never read the `.key` files in that folder: they are secrets.
4. `projects.mjs` reads and watches the card folders of each project (project, LOCAL and Global) and its Git remote. Whether a header is damaged is judged by trddgrep's own reader (`bin/lib/card-graph.mjs`), never by a rule of the page. A file that a folder watch names is read alone, at once; changes that follow within a second share a scan each 0.3 s. macOS loses watch events on a busy machine, so the time of each folder is also looked at every 2 s, and a folder whose time changed is read whole; a full scan every 20 s catches a file that was changed in place.
5. The page gets the cards as events from `/events`, and the full text of one card from `/card`.
6. A program that shows the page itself, such as the button in Herdr (TRDD-DNFV62OL, `mods/kanban-view` of the repository emasoft-herdr-setup), calls `bin/realtime-kanban --json`: one line of JSON with a state (`yours` with an address and an id, `open`, `coming`, `failed`), and no browser. `--stop --json --id <id>` ends the helper once that page is closed, never under an open page. With `#still` at the end of the address the halos do not pulse. These answers are a contract with another repository: add to them, change none.

The page is in `scripts/realtime-kanban/web/`: `app.js` (board, motion, selection), `logic.js` (rules without a browser), `halo.js` (how long ago a card changed), `viewer.js` and `markdown.js` (the open card), `glow.js` (what is new in the open card), `tips.js` (tooltips) and `app.css`.

Rules to keep:

- **One helper and one page on the machine** (order of the USER, TRDD-3YR4FPV5). The port is the lock (`single.mjs`): it depends on the user alone, and a helper that finds another one there ends with code 3. A helper that does not answer is still the helper. Only the helper grants a page (`POST /open`), to one caller, and never while one is open or on its way. Tests must set `THREEP_KANBAN_PORTS`, `THREEP_KANBAN_HOME` and `HOME`, or they meet the reader's own helper.
- **One update at a time.** The board takes all waiting changes as one update, lets the cards land (0.7 s), then rests for 0.3 s (`PAUSE_MS`). A click of the reader is shown at once.
- **No layer on a card at rest.** `position`, `z-index`, `::before` and `::after` belong only to a card that moves, glows or is selected. Each lane is one layer. With 5,700 cards, layers on every card cost Safari's engine 81% of a core while cards changed, instead of 11%. Measure Safari and Chrome after any change of this: what helps one can hurt the other.
- **The halo is a signal, not decoration** (order of the USER, TRDD-AFS5HTNJ). Every card whose file changed in the last hour has one, however many they are, and no other card has. It loses strength and turns from cyan to purple with the age of the change. To save work, change how it is drawn, never which cards have it: a halo out of sight does not pulse. It lies behind all cards, so that its light does not fall on a neighbour. A file that was written again with the same content did not change.
- **What makes a large board fast**: the colour of a project is one style rule that its cards share, not a value on each card; the first screen of a new board is drawn before the rest is added (`addBelow`), and anything that moves or measures cards completes the board first; `content-visibility` is not used, because each move then cost Chrome three to four times the work.
- **No size limit and no inner scrollbar**, except in the open card.
- **Text goes in as text**, never as HTML, and no inline script or style: the page's policy blocks them.
- A new script in `web/` must also be in the list in `server.mjs`; a new column needs a text in `tips.js`. Tests check both.

Tests: `tests/realtime-kanban-{server,open,page}.test.mjs` and `hooks/tests/kanban-live*.test.ts`. A change of the page also needs a look in a real browser, light and dark. After a change in `web/`, reload the page; after a change of the helper, stop it and run the skill again.
