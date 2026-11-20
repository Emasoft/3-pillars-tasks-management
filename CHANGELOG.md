# Changelog

## 0.2.0 (unreleased)

### Added

- `trddgrep`, `prrdgrep` and `specgrep` answer `--version` with `3-pillars-tasks-management <version>` (it must be the only argument).
- `--porcelain`: bare `trddgrep --porcelain` lists every card as TAB rows (path, id, column, zone, title); `prrdgrep` and `specgrep` print path, id, line, zone.
- `trddgrep show <id> --json` prints the whole card as one JSON object with frozen keys; the frontmatter in it is read with the FAILSAFE schema (scalars stay strings).
- Exit code 3 for a partial answer: a card or document whose frontmatter cannot be read is left out, named on stderr, and the rest is printed.
- Exit code 141 when the reader hangs up early (`… | head -1`), and every byte of output reaches a pipe: stdout and stderr block on a pipe, so a listing is no longer truncated at the 64 KiB pipe buffer. A caller must read stdout and stderr together, with a timeout (TRDD-8WYTUN2F).
- SessionStart installs the `prrd-design-rules.md`, `trdd-design-tasks.md` and `universal-kanban.md` rules and their references, and the tool shims at `<CLAUDE_PLUGIN_DATA>/bin/{trddgrep,prrdgrep,specgrep}`, when `CLAUDE_PLUGIN_DATA` is set and not empty. When it is unset or blank, the installer writes nothing. When a reference fails to install, no rule is installed or updated in that session, and the shims are still written. `/3p-uninstall-rules` removes the rules, references and shims that carry the plugin marker; a file it cannot remove is reported as KEPT and the command exits 1. An unedited installed rule is rewritten at the next session start without a backup, an edited one is saved as `<name>.bak-<timestamp>` first, and a same-named file without the plugin marker is refused and left untouched. See README.
- Node 22 to 26 are accepted, and the launchers run the Node that `better-sqlite3` was built for (when none matches, `trddgrep` answers without the index). `NODE_PATH` and the ABI stamp come from the data directory derived from the launcher's own install path, so an installed copy ignores an inherited `CLAUDE_PLUGIN_DATA`; a dev checkout keeps one only when its last path segment starts with `3-pillars-tasks-management-`.
- Rules: every issue met while working becomes a TRDD in the turn it is met. It is step 16 of `trdd-design-tasks.md`, a bullet under TRDD discipline in `universal-kanban.md`, and a section of the TRDD reference. An unedited installed copy is rewritten at the next session start. (TRDD-2EE3BIQY)
- Rules: the TRDD is the unit of all work. Every piece of work is a TRDD before it starts, a small task gets a small TRDD, and the two rule files no longer call a TRDD a card. An unedited installed copy is rewritten at the next session start. (TRDD-JEYSRYVK)
- Rules: `design/handoffs/` is the one home of session handoffs; in a PROJECT design root the board, a search, lint, validate and show do not read a file there as a TRDD. (TRDD-X07RDUFF)

### Changed

- `trddgrep` verbs exit 2 on an extra or missing argument, an unknown flag, or a flag given twice (a missing id was exit 1 "no TRDD"); `trddgrep` `lint`, `validate`, `doctor`, `index-verify`, `next`, `roots` and `env`, and `prrdgrep`/`specgrep` `show`, `edit`, `list`, `lint`, `validate` and `env`, exit 2 on an extra argument (was 0), and `--help` on those `trddgrep` verbs exits 2 with the usage line (TRDD-WADR21A3, TRDD-M6CXTR4L).
- A bare `trddgrep` (the board) and `next` sort priority as a NUMBER, unprioritised last: `P2` now sorts before `P10`, and a card with no priority, or a non-integer one, sorts after every real priority; ties keep the order the cards arrived in (TRDD-60F1KFYY).
- A multi-word `trddgrep` search is ONE phrase, joined by a single space and matched in order, instead of matching only its first word. A switch that belongs to another verb is now refused with exit 2 rather than silently dropped from the phrase, an invalid regex exits 2 naming the pattern, and a multi-word miss prints a hint that the words are one phrase (TRDD-D70AP7A0).
- `trddgrep edit` bumps `updated:` by default, and `--no-bump` opts out: no bump when the edit changes no byte, the caller's value wins when the edit targets `updated:` itself, and a card with no `updated:` field is refused with exit 2 unless `--no-bump` is given (TRDD-76GAIRQV).

### Fixed

- A card whose frontmatter does not parse is refused by every write verb that reads the header (`set`, `append`, `check-box`, `move`, `archive`): exit 2, nothing written, the card byte-identical, and `trddgrep edit` named as the repair path. Before, such a card was read as an empty header, so the blocked-by gate, the open npt/eht completion gate and the archive route were all skipped (TRDD-A56JNREB).
- `trddgrep archive` runs no host governance authority: the verb no longer calls `decideTrddVerb`, `authorize`, the agent/team registries, the governance loader or the signed ledgers, so it cannot create any state under the host governance directory. An archive is refused (exit 2) when an `AID_AUTH` agent is the caller, before the lock and before any harness module is loaded. Measured before the fix: a refused archive still wrote `governance.json`, `governance.ledger.json` and a fresh Ed25519 host key into a fake HOME (TRDD-TJ5EON8O).

### Security

- Card, PRRD and spec frontmatter never executes code: a frontmatter fence that names a language (`---js` and kin) is refused, and the gray-matter `javascript`, `js`, `coffee`, `coffeescript` and `cson` engines are overridden to throw (TRDD-COME41V8). The follow-up hardening landed under TRDD-7UVVT1Q8: `show --json` parses the block with js-yaml's FAILSAFE schema instead of a second hand-written reader, `prrdgrep` and `specgrep` refuse a language-fenced file on every reading verb and on `add`/`edit`, a partial `list`/`search` never exits 0, and the echoed fence language and path have control characters stripped.

### Notes

- `.claude-plugin/plugin.json` now carries repository, homepage and keywords; the version is bumped by the release step.
