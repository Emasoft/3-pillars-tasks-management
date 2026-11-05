# presence-parity fixture

Source copy of the shared presence-test fixture, agreed with the ai-maestro-janitor session: 43 cases (27 + 16).

Each directory is one case:
- installed_plugins.json maps to CFG/plugins/installed_plugins.json, where CFG is the Claude config dir.
- settings.json (optional) maps to CFG/settings.json.
- expected.txt is the verdict (PRESENT, ABSENT or CANNOT TELL) plus one LF.

A file absent from the case is absent in CFG. Default key: 3-pillars-tasks-management@emasoft-plugins.

MANIFEST.sha256 is in sha256sum format, sorted by path in C byte order (LC_ALL=C), and covers every file here, README.md included.
