---
spec-id: 3p-trdd-fields-v1
title: The header fields of a TRDD, version 1
status: normative
created: 2026-12-23
parent-trdd: 8S2Q4MOA
---

# The header fields of a TRDD

This spec is **normative**. It defines every field that the header of a TRDD may hold. A field that is not defined
here does not exist: no tool writes it, no tool reads it, and it is removed.

USER, 2026-12-23: "You must define the required field in the specs, and the specs are NORMATIVE, so if something is not
in the specs, it must be removed."

MUST, MUST NOT and MAY have the meaning of RFC 2119 when they are written in capitals. Each clause is one line that
starts with its id. `trddgrep` is "the tool".

## 1. The set of fields

`3P-FLD-01` **closed-set** — A header MUST hold only fields that sections 2 to 7 define. The tool MUST refuse a write that would add any other field, and lint MUST report one on an open TRDD as an error that names it.

`3P-FLD-02` **new-field** — A new field MUST be defined in this spec before any tool, rule or TRDD uses it. A field that only a rule text, an example or the code knows is a defect of that text or code.

`3P-FLD-03` **deterministic** — The value of a field MUST be a literal: an id, a name, a date, a number, a commit, a line of text, or a word of a fixed list. It MUST NOT be a command, a search pattern, a file to look at, or a condition to evaluate.

`3P-FLD-04` **form** — One field per line. A list is written `[a, b]`; an empty list is `[]`. A date is `YYYY-MM-DDTHH:MM:SS+HHMM` with the local offset. A line holds no comment and no space at its end.

`3P-FLD-05` **archived** — A TRDD in `design/archived/` keeps the header it was archived with. Lint MUST NOT report 3P-FLD-01 there, and no repair touches it.

## 2. Identity

Every TRDD MUST hold the fields of this section, except `scope` and `project-id`.

`3P-FLD-10` **trdd-id** — Eight characters of `A-Z0-9`, unique in every scope. Set at creation, never changed.

`3P-FLD-11` **title** — One line without a colon that says what the task is.

`3P-FLD-12` **column** — The place of the TRDD on the board: one of the 27 columns. It is the only state of the task. Only a move changes it.

`3P-FLD-13` **status** — The folder of the TRDD in one word: `proposed` in `proposals/`, `tasked` in `tasks/`, `archived` in `archived/`. It never says how far the task is.

`3P-FLD-14` **task-type** — One of `feature`, `bugfix`, `refactor`, `docs`, `infra`, `security`, `artifact`, `spike`, `audit`.

`3P-FLD-15` **created** — The date of creation. Set once, never changed.

`3P-FLD-16` **updated** — The date of the last change of what the TRDD says. A repair of form alone does not change it.

`3P-FLD-17` **scope** — `project`, `local` or `user`. Optional. The folder and the file name decide the scope; the field MUST agree with them.

`3P-FLD-18` **project-id** — The name of the project that owns the TRDD, equal to `project-id` in its PRRD. Only on a TRDD of project scope.

## 3. People and approval

`3P-FLD-20` **created-by** — Who wrote the TRDD. Required. Set once, never changed. The writer is responsible for naming what the task depends on (3P-FLD-40).

`3P-FLD-21` **current-owner** — Who may change the text of the TRDD now. Required.

`3P-FLD-22` **assignee** — Who does the work. Required from `dev` on.

`3P-FLD-23` **min-approval-requirement** — The lowest authority that may approve the TRDD: `none`, `orchestrator`, `chief-of-staff`, `manager` or `user`. Required.

`3P-FLD-24` **approved** — `true`, `false` or `rejected`. Only an approval or a refusal changes it.

`3P-FLD-25` **approval-judge** — Who gave the approval or the refusal. Written by the tool together with `approved`.

`3P-FLD-26` **approval-datetime** — When it was given. Written by the tool together with `approved`.

`3P-FLD-27` **mandate** — `true` when the writer had the authority to start the task without asking, else `false`. Written by the tool at creation.

`3P-FLD-28` **mandated-by** — The authority behind the mandate, one of the words of 3P-FLD-23. Written by the tool at creation.

## 4. Dependencies

A task depends on another task when it cannot be completed before the other one is. "Blocked by" and "dependent on the
completion of" mean the same.

`3P-FLD-40` **writer-names-them** — Whoever writes a TRDD MUST name in it every task that has to be completed before it can be designed or developed. When a need is found later, during the work, the TRDD that satisfies it is created first, and then its id is added to the TRDD that needs it.

`3P-FLD-41` **a-dependency-is-named** — A dependency MUST be named by one of the three forms of 3P-FLD-42. Nothing else can block a TRDD: no pattern, no command, no date, no file, no free text, no label. Something that is not a TRDD yet, such as an issue in a repository, a decision of a person or a delivery that is awaited, gets a TRDD of its own, and that TRDD is named.

`3P-FLD-42` **blocked-by** — The list of the tasks and projects that this TRDD waits for now. Each entry is one of: `TRDD-<id>`, a TRDD of the same corpus; `<project-id>:TRDD-<id>`, a TRDD of another project; `<project-id>`, a whole project. The tool MUST refuse any other form, and an id that names no TRDD of the same corpus.

`3P-FLD-43` **npt** — The list of the TRDDs that must be completed before this one enters `dispatch` or `dev` (necessary prerequisite tasks). Entries are `TRDD-<id>` of the same corpus. The tool MUST refuse those moves while one of them is not completed.

`3P-FLD-44` **eht** — The list of the TRDDs that handle the effects of this one (effects handling tasks). Entries are `TRDD-<id>` of the same corpus. The tool MUST refuse `complete` while one of them is open.

`3P-FLD-45` **completed** — A task is completed when its `column` is `complete`, `completed`, `published` or `live`. A cancelled or superseded task is not completed: whoever writes the dependent TRDD decides, by naming the task that takes its place or by removing the entry.

`3P-FLD-46` **project-completed** — No field says that a whole project is completed. An entry `<project-id>` holds until the writer of the TRDD removes it. The tool MUST NOT release it on its own.

`3P-FLD-47` **blocked-column** — A TRDD is in the column `blocked` if and only if `blocked-by` is not empty. A move into `blocked` with an empty list MUST be refused. Setting a list on an open TRDD moves it there.

`3P-FLD-48` **pre-block-column** — The column the TRDD had before `blocked`. Written by the tool on entry, removed when the TRDD leaves.

`3P-FLD-49` **release** — The tool judges a block only by the `column` of each named TRDD. When every one is completed, lint reports it and a move back is allowed. No other source decides.

## 5. Lineage

`3P-FLD-50` **parent-trdd** — The one TRDD that this one was split off from or derived from, as `TRDD-<id>`.

`3P-FLD-51` **derived** — `true` when the TRDD is in the `npt` or `eht` of its parent. A derived TRDD has no `npt` and no `eht` of its own.

`3P-FLD-52` **derived-kind** — `npt` or `eht`: the list of the parent that holds it. Only with `derived: true`.

`3P-FLD-53` **supersedes** — The list of the TRDDs that this one replaces.

`3P-FLD-54` **superseded-by** — The list of the TRDDs that replace this one. Required in the column `superseded`.

`3P-FLD-55` **relevant-rules** — The numbers of the PRRD rules that constrain the task, such as `[3, 64.2]`.

`3P-FLD-56` **pre-fail-column** — The column the TRDD had before `failed`. Written by the tool on entry, removed when the TRDD leaves.

## 6. Design and review

`3P-FLD-60` **design-included** — `true` when the text holds a design part after the line `<!-- @trdd:design-body -->`, else `false`. It MUST agree with the text.

`3P-FLD-61` **design-approved** — `true` when the design passed its review. Only with `design-included: true`.

`3P-FLD-62` **first-design-draft** — When the design part was first written. Set once.

`3P-FLD-63` **last-design-revision** — When a review last sent the design back. Written by the move from a design review to `design`.

`3P-FLD-64` **review-requirements** — `[human-review]` when a person must review the work; the TRDD then passes through `human_review`. No other value.

## 7. Delivery and board

`3P-FLD-70` **release-via** — How the result reaches its users: `publish`, `deploy` or `none`. Absent means `none`. It decides the columns after `complete`.

`3P-FLD-71` **implementation-commits** — The list of the commits that hold the work, at least seven characters each.

`3P-FLD-72` **priority** — A digit from `0`, first, to `9`, last. It orders the TRDDs that can be worked. Absent means no priority.

`3P-FLD-73` **labels** — A list of words that people search and group by. No tool decision may depend on a label.

## 8. Removed

`3P-FLD-80` **removed-blocking** — `blocker-probe`, `blocker-holds-if`, `blocker-probe-canary` and `unblock-when` are removed: they held commands, patterns or conditions (3P-FLD-03, 3P-FLD-41). `review-after` is removed: a TRDD that waits for a date is not blocked, it stands in `backburner`. The labels `hub-blocked` and `fleet-ask` have no effect on the board.

`3P-FLD-81` **removed-blocker-forms** — In `blocked-by`, the forms `gh:<owner>/<repo>#<number>` and `decision:<name>` are removed. The issue or the decision gets a TRDD (3P-FLD-41).

`3P-FLD-82` **removed-unused** — These were described in a rule text and used by no tool: `host-id`, `repo`, `severity`, `effort`, `artifact-kinds`, `delivery`, `target-branch`, `feature-branch`, `merge-strategy`, `must-pass-tests-before-merge`, `publish-target`, `publish-channel`, `deploy-target`, `soak-duration`, `test-requirements`, `audit-requirements`, `fixtures`, `required-credentials`, `runtime-targets`, `docker-image`, `impacts`, `migration-direction`, `attempts`, `test-failures`, `last-test-result`, `last-test-at`, `pr-url`, `ci-runs`, `published-version`, `published-at`, `live-since`, `audit-trigger`, `audit-target`, `audit-evidence`, `audit-conclusion`, `external-refs`. What they were meant to say is written in the text of the TRDD.

`3P-FLD-83` **removed-legacy** — `approval-tier` is replaced by `min-approval-requirement`. `verdict-token`, `approval-token` and `mandate-token` do not exist until a normative spec defines them.

`3P-FLD-84` **removed-foreign** — `ticket-severity`, `ticket-kind`, `ticket-origin`, `ticket-dedupe-key` and `ticket-evidence`, written by the janitor plugin, are not fields of a TRDD. A TRDD made from a ticket holds the ticket in its text.
