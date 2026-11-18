---
trdd-id: WIHPDJLZ
title: The report of a probe run reached the main session late and the run was cut after four of its six steps
column: backburner
status: tasked
created: 2026-11-18T11:44:22+0100
updated: 2026-11-18T12:13:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:44:22+0100
---

# The report of a probe run reached the main session late and the run was cut after four of its six steps

## Issue

Seen by the main session on 2026-11-18. The probe tool of the mods-expert-developer plugin (0.6.2) was called twice for TRDD-XHHL29MP with the same throwaway plugin. Run 1 (seven steps) was started by a subagent, and its report reached the MAIN session about two minutes later as a message. Run 2 (six steps) was started by the main session itself while run 1 was still in flight, which the main session had not checked. No report of run 2 had arrived at 11:38, and none was seen afterwards up to the time this TRDD was written. The start time of run 2 was not kept, so it is not established that the 10 minutes after which the tool stops a run had passed at 11:38. The tool gives no run id, so a run cannot be asked about. Not known: whether run 2 started at all, whether two runs at once are supported, whether its report was dropped, or whether the load of the machine (a load average of 180 on 14 cores a few minutes earlier, by the janitor's line) stopped it.

The same tool is the route for later probes of mods, so a report that can be lost without a trace is a risk for every later probe. The automatic-compaction probes of TRDD-XHHL29MP were given a runner of their own that writes its report to a file.
CORRECTION of the same day, a few minutes after this TRDD was written: the report of run 2 DID reach the main session (probe `probe-runner-if9dkbvr`, model haiku, 94 s). So the title is wrong in its words "did not reach it"; what stands is this. (1) LATE: by the pane the run was at its second reply at 11:30, and by the names of its record files its two dispatches came 104 s and 129 s after the first dispatch of run 1; the report was delivered after 11:38, at a time that was not measured, while the report of run 1 had come within minutes. What held it back is not known; the main session was in the middle of turns and of workers' notifications in that time. (2) CUT: only four of the six steps ran. The fifth, `/compact` with no text, is shown typed in the input field with the menu of slash commands open under it and was not submitted; the sixth does not appear. The same step was submitted and ran in run 1. The tool reported no error and no reason. (3) A RISK seen in that menu: `/autocompact` stands directly under `/compact`, and `/autocompact <value>` saves a value into the person's settings; nothing of the kind happened in this run. The key lines, copied verbatim, are in `reports_dev/mods-expert-developer-agent/XHHL29MP-probe/run2-key-lines.md` (gitignored). The task and the acceptance below hold with "late and cut" in place of "missing".
A LEAD for the cut run, by the report of the sonnet-worker of TRDD-XHHL29MP (2026-11-18; not verified by the main session in the code of the tool): at a load average near 70 the input field of a fresh session did not take typed keys for a long time after the prompt first showed, and two of its own sessions stopped at their first step for that reason until its runner waited 15 s after the prompt and up to 40 s for the typed text to show; the plugin's probe runner types after its first idle look and may lose a step the same way. Also seen there: a probe session had no Glob tool, so a step that asks for Glob must name another way to list files.

## Task

1. Read `scripts/probe.py` of the plugin whole (only its head and its run function were read so far) and find what happens to a second run started while one is in flight, and where a report goes when it cannot be delivered.
2. Reproduce with two short runs, one after the other and then two at once, on a quiet machine.
3. If the tool drops a report, write the finding for the owner of the mods-expert-developer plugin (the route to that owner is the USER's, as on TRDD-S59MRO4I); this repository makes no write in that plugin.

## Acceptance

- [ ] The cause of the missing report is named from a run or from the code, or the reproduction shows it does not recur.
- [ ] A rule for this project's probes is written where the briefs take it from: one probe run at a time, and the start time and the steps of each run kept on its TRDD.

## Approval log

- 2026-11-18T11:44:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
