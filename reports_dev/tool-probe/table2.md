## Ask the tools first

A question about the tasks, the rules or the specs of a project, and every change of them, goes to one of four tools, before `git`, `find`, `grep` or the reading of a file under `design/`:

| About | Run |
|---|---|
| the tasks of this project: board, search, what is next | `{{3P_BIN_DIR}}/trddgrep`, `trddgrep "word"`, `trddgrep next` |
| one task: its text, what it waits for | `{{3P_BIN_DIR}}/trddgrep cat <id>`, `trddgrep why <id>` |
| a new task, bug or idea; a change of one | `{{3P_BIN_DIR}}/trddgrep new`, `trddgrep move`, `trddgrep set` |
| the tasks of all projects of this machine, numbers, an export | `{{3P_BIN_DIR}}/kanbangrep --all`, with `--column`, `--counts` or `--format` |
| what the project allows, forbids or demands; a new rule | `{{3P_BIN_DIR}}/prrdgrep "word"`, `prrdgrep add` |
| how something was designed or specified | `{{3P_BIN_DIR}}/specgrep "word"` |

`<tool> help` prints the options. More examples and the traps: the skill `3-pillars-tasks-management:trdd-prrd-spec-commands`.

