# Answers to the sixth audit (revision 7 of the guarantor contract)

Audit: `reports_dev/fable-advisor/20261228_011501+0100-guarantor-contract-rev6-audit.md`. Numbers are clauses `3P-GC-nn` of `3p-guarantor-contract-v1-rev7.md`; "95, 4" is question 4 of its list. "Run" means a program of the author in `scratch/` (`trial7.mjs`, `enemy7.mjs`), not the plugin.

| Finding | Clause | Check |
|---|---|---|
| audit R1 | 95, 3 and 4, "Who makes one"; T-28; O-21; CT-103 | run: a link of that name, in a project or in the own home, to `/`, `..`, `../..`, the folder of the projects, `worktrees` (in a project also `local`, `../desk/tasks`, `../packages`) leaves ordinary projects ordinary; the path through the link is in a group; the real place of a moved groups folder is ordinary. Registration: not run |
| audit R2 | 95, 3: "that home is one of the folders of 1" | run |
| audit R3 | 18 "Folders above"; 95, 1; CT-102 | run: by `/.vol` past a folder without search right |
| audit R4 | 18 "Not there yet"; CT-101 | run for the path only; making and taking away: not run |
| audit R5 | 95, 4 "may not be looked at: no"; CT-103 | run |
| audit R6 | 95, 3 "Not there" | run |
| audit R7 | 30; 95 "Closed homes". **Worded otherwise**: the folders above too, see 1; and "not hide", since the OS itself closes the home of root to others | run with `sandbox-exec` |
| audit R8 | 95, 8; CT-101 | run |
| audit R9 | CT-100 | not run |
| audit R10 | CT-72 | not run |
| NIT L104 code | 18 | run |
| NIT L811 | 95, 7 | run |
| NIT L773 | 95, 2 | run for "no entry" |
| NIT L791 | 95 "Who makes one" | not run |
| NIT L871 | T-14, O-20 | not run |
| NIT L881 | T-28 | run |
| NIT L953, L954, L955, L956 | CT-98, CT-101, CT-102, CT-103 | the paths run, the tests do not exist |
| NIT L1019 | not applied: §15 now describes the step from revision 6, so that list is gone | |
| NIT L97 | 18 "Same" | not run |
| The USER decides, 1 to 5 | O-16 to O-20, not ruled; O-15 keeps only the decision | |

## 1. R7: the folders above count too

With only the home, its `.claude` and the groups folder visible, a sandbox that hides the rest of the home still refuses every project in it, since question 1 asks for the folders above. 30 therefore names them as well.

| `sandbox-exec` | Answer |
|---|---|
| nothing hidden, project in the home | in no group |
| `.claude` hidden, project in the home | 3, `GC_GROUP_FOLDER` |
| `.claude` hidden but for `stat` | in no group |
| `.claude` hidden, project elsewhere | in no group |
| the home hidden but the project | 1, `GC_GROUP_FOLDER` |
| the home hidden, project elsewhere | 3, `GC_GROUP_FOLDER`: the home cannot be compared |
| home of root hidden | 3, `GC_GROUP_FOLDER` |

## 2. The list by hand

| Question | Closed home of root, own project | Caller without a groups folder | Sandbox that hides `.claude`, project in that home | A group by `/.vol`, no member | A member, own group |
|---|---|---|---|---|---|
| 1 | all folders up to `/` | all | all | the kernel gives them by `..` | all |
| 2 | caller and root (owner of `/`) | caller, root | caller, root | caller, owner, root | caller, root |
| 3 | root: may not be looked at; `/var/root` can be compared and is none of the folders: counts for none. Caller: not there | not there, the path has no missing names: no | may not be looked at, and that home is one of the folders: **refuse** | found by the owner: in the group | found in the own home: in the group |
| 4 | no | no | | | |
| 5 | **in no group** | **in no group** | | | |
| 6 to 10 | | | | 6 claim, 7 not in it: **`GC_GROUP`** | 6, 7, 8, 9 pass: **opened** |

The program gives the same for each. On the disk of this project the program opens the member's folder, where 95, 9 refuses: it knows neither volumes without owners nor access lists nor nested repositories. Those parts of 9 were not run here.

## 3. Read as an enemy

**18**
- Path with `..` behind a link (`way/../desk`): the kernel and `path.resolve` lead to different folders. Run. Answer: 95, 1 judges the path "as the plugin will open it".
- Card by its own number, folder past a closed one: refused. Run.
- `/.vol` for a covered corpus and a local one, long s, deleted entries, hard link to a tracked file: run again (`trial6b.mjs`), as wanted.
- A new card is compared only after it was made: for a moment there is an empty file in a place that the folder rule of 95 already allowed. Accepted.

**30**
- The first wording let a sandbox pass that hides the folders above: see 1.
- An OS user with a closed home (0700) is no harm: the home can be compared without entering it. Run with the home of root.

**95**
- A link to itself: "may not be looked at", projects in that home are refused. A link to nothing: not there. Both run.
- The groups folder itself taken for a corpus: its `tasks/` is then a group named `tasks`: refused. Run.
- The same group name in another home, a member of the own one: 7 refuses. Run.
- Closed `.claude` of an owner whose groups folder is a link to another place: read as ordinary. Run. Stands in T-28.
- Between the question and the opening the path can be changed by whoever owns a folder on it. Whoever can do that to the caller's own files can also read them directly (T-28). Not run.
- A link in the own home: see 4.

## 4. The link in question 3, ruled on 2026-12-28 (the USER may change it, O-21)

Before the ruling a link `~/.claude/cross-projects-coordination` made its target a groups folder: to `/`, every project of the account was refused (run). Where `~/.claude` is a git repository of its own, one merged line can do that (reasoned, not run).

**Two ways to close it**, both run beside the text (`scratch/propose7.mjs`, `trial7p.mjs`; the 74 cases stay as wanted with either):

| In question 3 | Closes | Leaves |
|---|---|---|
| 1: a groups folder that is itself a link counts only when its target is neither that home, nor above it, nor in its `.claude` | `worktrees`, `/`, `..`, `../..` | `../Code` and the like: a link to the folder that holds the projects still refuses them all |
| **2 (taken into 95, 3): a groups folder that is itself a link counts only where the path as given goes through it, as in question 4** | all of them | a groups folder kept on another disk by such a link is an ordinary corpus at its real place (T-28). So whoever makes one MUST make a real folder; a linked home or `.claude` still counts |

## Run on 2026-12-28

- `scratch/trial7.mjs`: 74 cases, each in /tmp and in `scratch/` on the `noowners` disk; `scratch/enemy7.mjs`: 14; `scratch/trial6b.mjs`: 14; `scratch/git7.mjs`: a branch that tracks the link in an ignored `.claude/` is merged, with four targets: git makes the link, `git status` shows nothing, and all 5 corpora or folders of each are in no group (without the `lstat` rule the worktree and the local corpus are refused, each by the link to its folder). As wanted. The folders were removed. No folder named design was made; the corpus is named `desk`.
- Real paths, read-only: the corpora of this repository, a linked worktree, both spellings of its path and `/System/Volumes/Data`: in no group; a path below `~/.claude/cross-projects-coordination`: in a group.
- Vectors, the 8 changes of §14 and 824 cards against the text of revision 7: 0 wrong (own reference code).

## Not run

- Linux; a real second account; access lists and volumes without owners in 95, 9; the tools, the page, the mods. No code of the contract exists.
