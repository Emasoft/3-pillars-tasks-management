---
trdd-id: 4GUJM70U
title: The converter logic rests on a rule-check reply and a stdin request form that were never seen from a real run
column: backburner
status: tasked
created: 2026-11-18T11:06:50+0100
updated: 2026-11-18T11:23:20+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:06:50+0100
---

# The converter logic rests on a rule-check reply and a stdin request form that were never seen from a real run

## Issue

Left open by increment 1 of the converter (TRDD-WYTB5TM5, commit 08aa602). `hooks/requirements-converter/logic.ts` builds the argument list of `llm-ext classify rule-check --json --min_confidence 0.6 --conflict 0.6` with the request on stdin, and `readRuleCheck` reads the reply. Both were written from the reference of llm-externalizer 14.7.1 only: no rule-check call, no Haiku call and no `prrdgrep add` call was made; by the builder's report a paths-only search for `confident_new_count` under `reports_dev/`, `reports/` and `docs_dev/` found no saved reply (other folders were not searched). Not verified, by the builder's report: (1) the JSON around `decision`; (2) what `stopped` holds on a normal run (absent, null, false and the empty string are accepted, anything else is read as a failure of every check); (3) what a candidate without an answer carries (`label` null and `confidence` null are accepted, a missing key is read as `bad-decision`, not as uncertain); (4) that the request is taken on stdin in the form built; (5) which outcome the tool prints when the phrase contradicts a rule and another rule is a confident `new`: the reader has one exception for that case (`onlyContradictedNew`) and any other difference between the tool's outcome and the recount is a failure. Also not measured: the three timeouts (15 s, 45 s, 120 s) and the 64 KiB cap. By the TRDD the `llm-ext` on PATH was 14.6.4, which has no `rule-check`; not checked again.

## Task

1. With an `llm-ext` that has `rule-check` (the USER updates the install; this session does not), run the command once on a small fixed request against a temporary PRRD, with no credential-bearing file, and save the whole reply under `reports_dev/`.
2. Compare the saved reply with each of the five points; correct the reader where it differs, with a test built from the saved reply.
3. Ask the USER point 5 if the run does not answer it.
RUN on 2026-11-18 by a Sonnet worker (its report and the saved requests and replies stay on the authoring machine, in the gitignored reports folder): four real runs of `classify rule-check` with the released llm-externalizer 14.7.1 by its absolute path in the plugin cache, default profile, invented rules of a made-up shop, the flags of `ruleCheckCall` plus `--command_timeout 180`; each exit 0 in 5 to 10 s, answered by the remote model typesafe/jev-1.14-20261014, about 1140 input tokens and 0.00005 USD per run. The main session read the report whole, the four replies whole, and the request and the command of the fourth run. POINT 1 VERIFIED: the top-level keys are schema, decision, snapshots, usage, cost, warnings, degraded, stopped; the keys of decision are outcome, rule_id, ambiguous, conflict, unanswered, candidates, confident_new_count, reason; a candidate has id, label, confidence, probabilities, contradicts, unanswered, invalid. POINT 2 VERIFIED: `stopped` is present and null on a normal run (4 of 4). POINT 3 NOT SEEN: no run gave a candidate without an answer. POINT 4 VERIFIED IN PART: the request with `phrase` and `rules` on stdin was taken; a request with the `context` key was not sent. POINT 5, one sample: a phrase that contradicts rule G1.1 gave the outcome `updated_version`, rule_id G1.1, conflict true, one candidate whose `contradicts.yes` is true, confident_new_count 3; by a walk of `readRuleCheck` by hand (not executed) that reply gives uncertain with the reason conflict and the rule id. LIMITS: one run per case, easy phrases, confidences 0.98 to 1; the walk of the code is by hand; the unanswered and the stopped paths, the `context` key and any exit other than 0 were not seen; the defect of llm-externalizer's own TRDD-FS5WW86J (an earlier version reported as uncertain) was not tried. The `llm-ext` on PATH is 14.6.4 (read with `--version` by the main session), which by this TRDD has no `rule-check`; `ruleCheckCall` takes the program as a parameter, so which build the converter calls is decided at the wiring. LEFT: a test that feeds the saved replies to `readRuleCheck`; a run with `context`.

## Acceptance

- [ ] A saved real reply exists and a test feeds it to `readRuleCheck`.
- [ ] Each of the five points is marked verified or corrected on this TRDD.

## Approval log

- 2026-11-18T11:06:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
