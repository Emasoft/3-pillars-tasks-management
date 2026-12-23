---
spec-id: 3p-trdd-fields-v1
title: The header fields of a TRDD, version 1
status: normative
created: 2026-12-23
parent-trdd: 8S2Q4MOA
---

# The header fields of a TRDD

This spec is **normative**. It defines every field that the header of a TRDD may hold.

USER, 2026-12-23: "the fields are all been defined, just updated and added in subsequent versions, but the resulting
schema is binding and cannot be modified at all unless I decide to change something." And: "the specs are NORMATIVE, so if
something is not in the specs, it must be removed."

MUST, MUST NOT and MAY have the meaning of RFC 2119 when they are written in capitals. Each clause is one line that starts
with its id. "The tool" is `trddgrep`. "Completed" is defined in 3P-FLD-206. A field is optional unless its clause says
that it is required.

## 1. The schema

`3P-FLD-100` **closed-schema** — A header MUST hold only fields that this spec defines. The tool MUST refuse a write that would add any other field, and lint MUST report one on an open TRDD as an error that names it. Until the USER has decided on them (section 11), no tool adds, removes or reports these as unknown: `unblock-when`, `verdict-token`, `approval-token`, `mandate-token`, `ticket-severity`, `ticket-kind`, `ticket-origin`, `ticket-dedupe-key`, `ticket-evidence`.

`3P-FLD-101` **only-the-user-changes-it** — Only the USER adds, changes or removes a field. An agent that needs one asks the USER. A rule text, an example, a tool or another project cannot define a field.

`3P-FLD-102` **literal-values** — The value of a field MUST be a literal: an id, a name, a date, a number, a commit, a text, or a word of a fixed list. It MUST NOT be a command or a search pattern.

`3P-FLD-103` **form** — One field per line. A list is written `[a, b]`; an empty list is `[]`. A date with a time is `YYYY-MM-DDTHH:MM:SS+HHMM` with the local offset. An absent field and `null` mean the same. A line holds no comment and no space at its end.

`3P-FLD-104` **archived** — A TRDD in `design/archived/` keeps the header it was archived with. No repair touches it, and 3P-FLD-100 is not reported there.

## 2. Dependencies

A TRDD depends on another TRDD when it cannot be completed before the other one is.

`3P-FLD-200` **the-task-decides** — What a TRDD depends on is decided by the task itself, as the body of the TRDD describes it. `depends-on` only records it, so that it is remembered. The agent that writes the TRDD evaluates the task and MUST name every TRDD that has to be completed first. Whoever changes the body, in the design, the development, a test or a review, MUST evaluate the task again and correct `depends-on` in the same turn. A dependency can show at any time, for example when a test fails and another part of the project turns out to be needed first: its TRDD is created if there is none, and its id is recorded.

`3P-FLD-201` **depends-on** — The true list of the dependencies of this TRDD, each named explicitly: the id of a TRDD, written `TRDD-<id>`, or `<project-id>:TRDD-<id>` when another project owns it; or the name of a whole project, `<project-id>`. An entry stays in the list after it is completed. The tool MUST refuse any other form, and an id that names no TRDD of the same corpus. Something that has no TRDD yet, such as an issue or a decision of a person, gets one first.

`3P-FLD-202` **blocked-by** — The entries of `depends-on` that are not completed yet. Every entry of `blocked-by` MUST be present in `depends-on`; the opposite is not true. The tool computes it from the `column` of each named TRDD on every read and at every write of either TRDD; nobody writes it by hand.

`3P-FLD-203` **blocked-column** — A TRDD is moved to the column `blocked` when something it depends on, a TRDD or a whole project, is not yet completed, that is, when its `blocked-by` is not empty. Nothing else moves a TRDD into `blocked`. It returns to its former column when `blocked-by` is empty. A blocked TRDD MAY still be cancelled, superseded or marked as failed.

`3P-FLD-204` **pre-block-column** — The column the TRDD had before `blocked`. The tool writes it on entry and removes it when the TRDD leaves.

`3P-FLD-205` **project-dependency** — No field says that a whole project is completed. An entry `<project-id>` stays in `blocked-by` until the writer takes it out of `depends-on`.

`3P-FLD-206` **completed** — A TRDD is completed when its `column` is `complete`, `completed`, `published` or `live`. A cancelled or superseded TRDD is not: the writer names what takes its place, or takes the entry out.

`3P-FLD-207` **npt** — Necessary prerequisite tasks: the TRDDs that must be completed before this one enters `dispatch` or `dev`. Each is also in `depends-on`.

`3P-FLD-208` **eht** — Effects handling tasks: the TRDDs that handle the effects of this one. This TRDD cannot enter `complete` while one is open. An open one is added to `depends-on` when it is all that keeps this TRDD from being completed.

## 3. Search

`3P-FLD-300` **key-phrases** — The phrases by which this TRDD is found, such as `[frontend-testing, database-security-audit, incident-response-testing]`. A key-phrase names one precise subject in lower-case words joined by hyphens; it is rarely a single word. Similar key-phrases exclude each other: `frontend-testing` is not `backend-testing`. The tool searches them and the indexer stores them, each as a whole: a search for one finds the TRDDs that hold exactly that phrase, never one that shares a word with it. They serve only the search: no state, dependency or decision is read from them.

`3P-FLD-301` **labels** — Words that group TRDDs, such as `[auth, refactor]`. No tool decision depends on a label.

## 4. Identity

`3P-FLD-400` **trdd-id** — Required. Eight characters of `A-Z0-9`, unique in every scope. Never changed.

`3P-FLD-401` **title** — Required. One line without a colon that says what the task is.

`3P-FLD-402` **column** — Required. The place of the TRDD on the board, one of the 27 column values. It is the only state of the task. Only a move changes it.

`3P-FLD-403` **status** — The life stage: `proposed` in `proposals/`, `tasked` in `tasks/`, `archived` in `archived/`. It never says how far the task is.

`3P-FLD-404` **task-type** — Required. `feature`, `bugfix`, `refactor`, `docs`, `infra`, `security`, `artifact`, `spike` or `audit`.

`3P-FLD-405` **artifact-kinds** — The kinds of artifact, such as `[icon, sound, html]`. Only with `task-type: artifact`.

`3P-FLD-406` **created** — Required. When the TRDD was created. Never changed.

`3P-FLD-407` **updated** — Required. When what the TRDD says last changed. A repair of form alone does not change it.

`3P-FLD-408` **review-after** — A day, `YYYY-MM-DD`, until which checks for stale TRDDs leave this one alone. It blocks nothing.

`3P-FLD-409` **scope** — `project`, `local` or `user`. The folder and the file name decide the scope; the field agrees with them.

`3P-FLD-410` **project-id** — The name of the project that owns the TRDD, as in its PRRD. Only with project scope.

`3P-FLD-411` **host-id** — The machine whose board holds the TRDD. Only with user scope.

`3P-FLD-412` **repo** — The repository this TRDD touches, in a project that has several.

## 5. People and approval

`3P-FLD-500` **created-by** — Who wrote the TRDD. The tool writes it at creation and lint reports its absence. Never changed.

`3P-FLD-501` **current-owner** — Required. Who may change its text now.

`3P-FLD-502` **assignee** — Required. Who does the work. USER, 2026-07-23: "every TRDD must have assignee, blocked-by (if blocked) AND column fields filled with the value."

`3P-FLD-503` **min-approval-requirement** — The lowest authority that may approve it: `none`, `orchestrator`, `chief-of-staff`, `manager`, `user`, or `maestro`, which ranks with `user`. The tool writes it at creation and lint reports its absence.

`3P-FLD-504` **approved** — `true`, `false` or `rejected`. Only an approval or a refusal changes it.

`3P-FLD-505` **approval-judge** — Who gave that approval or refusal. The tool writes it together with `approved`.

`3P-FLD-506` **approval-datetime** — When it was given. The tool writes it together with `approved`.

`3P-FLD-507` **mandate** — `true` when the writer had the authority to start without asking. The tool writes it at creation.

`3P-FLD-508` **mandated-by** — The authority behind the mandate. The tool writes it at creation.

## 6. Lineage and rules

`3P-FLD-600` **parent-trdd** — The TRDD that this one was split off from.

`3P-FLD-601` **derived** — `true` when this TRDD is in the `npt` or `eht` of its parent. Its own `npt` and `eht` are then empty.

`3P-FLD-602` **derived-kind** — `npt` or `eht`: the list of the parent that holds it. Only with `derived: true`.

`3P-FLD-603` **supersedes** — The TRDDs that this one replaces.

`3P-FLD-604` **superseded-by** — The TRDDs that replace this one. Required in the column `superseded`.

`3P-FLD-605` **pre-fail-column** — The column the TRDD had before `failed`. The tool writes it on entry and removes it when the TRDD leaves.

`3P-FLD-606` **relevant-rules** — The PRRD rules that constrain the task, by number, such as `[3, 64.2]`; `rule:<name>` names a shipped rule file.

`3P-FLD-607` **derived-trdds** — The TRDDs that were created to bridge or cover the holes that the implementation of this TRDD would open. The agent creates every TRDD that is needed for this one to work without breaking the program and without leaving a vulnerability or a hole in the design, and MUST list each here. It creates them together with this TRDD, and adds one whenever the design, the development or a test shows another hole.

`3P-FLD-608` **derived-lists** — A TRDD is derived from this one when its `parent-trdd` names this one. Each derived TRDD is also in `npt`, when it has to be completed before the work of this one, or in `eht`, when it handles an effect of that work. The opposite is not true: `npt` may name a TRDD that was not created for this one, and that is a dependency, not a derived TRDD.

## 7. Design

`3P-FLD-700` **design-included** — `true` when the text holds a design part after the line `<!-- @trdd:design-body -->`, else `false`.

`3P-FLD-701` **design-approved** — `true` when that design passed its review.

`3P-FLD-702` **first-design-draft** — When the design part was first written. Never changed.

`3P-FLD-703` **last-design-revision** — When a review last sent the design back. The tool writes it with that move.

## 8. Planning and requirements

`3P-FLD-800` **priority** — A digit from `0`, first, to `9`, last.

`3P-FLD-801` **severity** — `CRITICAL`, `HIGH`, `MEDIUM`, `LOW` or `NIT`.

`3P-FLD-802` **effort** — A rough size: `S`, `M`, `L` or `XL`.

`3P-FLD-803` **test-requirements** — A subset of `unit`, `integration`, `e2e`, `dev-browser-headless`, `performance`, `lint`, `typecheck`.

`3P-FLD-804` **audit-requirements** — A subset of `security-scan`, `adversarial-scan`, `dependency-audit`, `license-check`, `accessibility`.

`3P-FLD-805` **review-requirements** — A subset of `human-review`, `human-evaluation`, `code-review`, `design-review`. With `human-review` the TRDD passes through `human_review`.

`3P-FLD-806` **fixtures** — The named test data that the tests need.

`3P-FLD-807` **required-credentials** — The names of the credentials that the USER must supply. Never their values.

`3P-FLD-808` **runtime-targets** — The platforms on which the result must work, such as `[macos, linux]`.

`3P-FLD-809` **docker-image** — The image to use. Only with `docker` in `runtime-targets`.

`3P-FLD-810` **impacts** — A subset of `install-script`, `dependencies`, `config-schema`, `migration`, `public-api`, `ci-pipeline`.

`3P-FLD-811` **migration-direction** — `forward`, `backward` or `both`. Only with `migration` in `impacts`.

## 9. Delivery and evidence

`3P-FLD-900` **release-via** — How the result reaches its users: `publish`, `deploy` or `none`. Absent means `none`. It decides the columns after `complete`.

`3P-FLD-901` **delivery** — `pull-request` or `direct-push`.

`3P-FLD-902` **target-branch** — The branch that receives the work.

`3P-FLD-903` **feature-branch** — The branch on which the work is done.

`3P-FLD-904` **merge-strategy** — `squash`, `merge` or `rebase`.

`3P-FLD-905` **must-pass-tests-before-merge** — `true` or `false`.

`3P-FLD-906` **publish-target** — The registry or marketplace. Only with `release-via: publish`.

`3P-FLD-907` **publish-channel** — `stable`, `beta` or `nightly`. Only with `release-via: publish`.

`3P-FLD-908` **deploy-target** — Where it is deployed. Only with `release-via: deploy`.

`3P-FLD-909` **soak-duration** — How long it stays in `live_auditing`, such as `24h`.

`3P-FLD-910` **attempts** — How many times the work was tried.

`3P-FLD-911` **test-failures** — How many times its tests failed.

`3P-FLD-912` **last-test-result** — `not-run`, `pass`, `fail` or `partial`.

`3P-FLD-913` **last-test-at** — When the tests last ran.

`3P-FLD-914` **implementation-commits** — The commits that hold the work, at least seven characters each.

`3P-FLD-915` **pr-url** — The pull request.

`3P-FLD-916` **ci-runs** — The CI runs.

`3P-FLD-917` **published-version** — The version that carries the work.

`3P-FLD-918` **published-at** — When it was published.

`3P-FLD-919` **live-since** — When it went live.

`3P-FLD-920` **external-refs** — Addresses outside the corpus that concern the TRDD, such as an issue. They block nothing.

`3P-FLD-921` **audit-trigger** — `alert`, `sentry`, `log`, `scheduled`, `manual` or `user-report`. This and the next three only with `task-type: audit`.

`3P-FLD-922` **audit-target** — What is audited.

`3P-FLD-923` **audit-evidence** — Where the evidence is.

`3P-FLD-924` **audit-conclusion** — `benign` or `issue-confirmed`; absent while the audit runs.

## 10. Not fields of a TRDD

`3P-FLD-1000` **probe-fields** — `blocker-probe`, `blocker-holds-if` and `blocker-probe-canary` held commands and patterns. An agent added them on 2026-08-27 without an order of the USER. They were not key-phrases: nothing searched by them. They are removed (3P-FLD-102, 3P-FLD-202).

`3P-FLD-1001` **old-blocker-forms** — `gh:<owner>/<repo>#<number>` and `decision:<name>` are no entries of `blocked-by` (3P-FLD-201). The address of an issue goes in `external-refs`.

`3P-FLD-1002` **replaced** — `approval-tier` was replaced by `min-approval-requirement`.

`3P-FLD-1003` **tokens** — `verdict-token`, `approval-token` and `mandate-token` belong to the guarantor contract, which is a draft. The tool refuses them from a hand and writes none.

`3P-FLD-1004` **ticket-fields** — `ticket-severity`, `ticket-kind`, `ticket-origin`, `ticket-dedupe-key` and `ticket-evidence` are written by the janitor plugin into the TRDDs that it proposes. The schema of the USER does not have them.

## 11. What the USER has not decided yet

1. `unblock-when` is in the text of the schema: a list of conditions that release a blocked TRDD. By 3P-FLD-203 it has no effect in
   this plugin. The janitor plugin still acts on it: when every condition holds and no TRDD in
   `blocked-by` is open, it moves the TRDD out of `blocked`.
2. These parts of section 2 are the reading of the agent, not words of the USER: when a TRDD leaves `blocked`;
   how `derived-trdds` relates to `npt` and `eht` (3P-FLD-608); an id of `npt` is also in `depends-on`; an id of `eht`
   joins it at the end of the work; a cancelled or superseded TRDD is not completed; an entry for a whole project stays until the
   writer removes it; `review-after` alone no longer lets a TRDD stand in `blocked`.
3. The fields of 3P-FLD-1003 and 3P-FLD-1004.
