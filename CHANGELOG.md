# Changelog

## 0.2.0 (unreleased)

### Added

- `trddgrep`, `prrdgrep` and `specgrep` answer `--version` with `3-pillars-tasks-management <version>` (it must be the only argument).
- `--porcelain`: bare `trddgrep --porcelain` lists every card as TAB rows (path, id, column, zone, title); `prrdgrep` and `specgrep` print path, id, line, zone.
- `trddgrep show <id> --json` prints the whole card as one JSON object with frozen keys; the frontmatter in it is read with the FAILSAFE schema (scalars stay strings).
- Exit code 3 for a partial answer: a card or document whose frontmatter cannot be read is left out, named on stderr, and the rest is printed.
- SessionStart installs the `prrd-design-rules.md`, `trdd-design-tasks.md` and `universal-kanban.md` rules and their references, with a janitor coexistence gate; `/3p-uninstall-rules` removes them. See README.
- Node 22 to 26 are accepted, and the launchers run the Node that `better-sqlite3` was built for (when none matches, `trddgrep` answers without the index).

### Changed

- `trddgrep` verbs exit 2 on an extra or missing argument, an unknown flag, or a flag given twice (a missing id was exit 1 "no TRDD"); `trddgrep` `lint`, `validate`, `doctor`, `index-verify`, `next`, `roots` and `env`, and `prrdgrep`/`specgrep` `show`, `edit`, `list`, `lint`, `validate` and `env`, exit 2 on an extra argument (was 0), and `--help` on those `trddgrep` verbs exits 2 with the usage line (TRDD-WADR21A3, TRDD-M6CXTR4L).
- `trddgrep board` and `next` sort priority as a number, unprioritised last.
- A multi-word `trddgrep` search is one phrase; `edit` bumps `updated:` unless `--no-bump`.

### Security

- Card, PRRD and spec frontmatter never executes code: a frontmatter fence that names a language (`---js` and kin) is refused (TRDD-COME41V8).

### Notes

- `.claude-plugin/plugin.json` now carries repository, homepage and keywords; the version is bumped by the release step.
