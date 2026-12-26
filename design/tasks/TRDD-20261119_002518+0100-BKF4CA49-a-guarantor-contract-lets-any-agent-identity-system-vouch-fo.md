---
trdd-id: BKF4CA49
title: a guarantor contract lets any agent identity system vouch for agent identity and title and sign TRDD approvals
column: design
status: tasked
created: 2026-11-19T00:25:18+0100
updated: 2026-12-26T20:14:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T00:25:18+0100
---

# a guarantor contract lets any agent identity system vouch for agent identity and title and sign TRDD approvals

## USER directive (2026-11-19)
USER, verbatim: "actually there is concrete need to refuse the ai-maestro agents. the agent authentication is not supported by the 3-pillars system but it is compatible with it. when the ai-maestro system is in place, assignement of TRDD will be possible towards  other agents in different instances. only when ai-maestro is not online the assignement can be only done to the same claude instance, and specifically to subagents spawned by the main agent of that instance. authentication opens the door to assign TRDDs to other claude code instances, that is other main agents. And ai-maestro should not be the only app able to authenticate its agents with the 3-pillars system. any harness can offer its own authentication system, and the 3-pillars plugin should have a way to interface with all of them. they just need to comply with the 3-pillars interface, that is the contract that requires an agent to have a guarantoor of its identity that the other agents can use to verify the identity of the other agents. the AID criptographic signature used by ai-maestro is a goid example. the server of ai-maestro is the guarantoor, so any agent using the 3-pillars system can verify the identity of the other agents sending requests and messages to them, and more importantly, identify their role. Only agents with the title of MANAGER or of CHIEF-OF-STAFF can give directives, while agents with other titles (ARCHITECT, INTEGRATOR, RESEARCHER, CODER, WEB-DESIGNER, MOD-EXPERT, IOS-MOBILE-EXPERT, MAINTAINER, etc.) can only follow the instructions. There is also rhe ORCHESTRATOR role, in the middle between CHIEF-OF-STAFF and the other roles, inheriting part of the CHIEF-OF-STAFF authority. How an agent can know who to trust? that is why a identification system is needed for external agents. An interface must be provided to the agents to inquiry the identity and title of an agent, since only certain agent can be trusted or obeyed, or responsable for a special job like repo maintainance or design. The server will be the guarantoor of their identity. it will also do something unique of our 3-pillars system: the approval requests for TRDDs. No project scoped TRDDs can be executed without the approval of the MANAGER or of the CHIEF-OF-STAFF. So every agent must have a sacure protocol to submit TRDDs for approval, ensuring that the judge (a figure unique of the 3-pillars system) will sign with his unique signature a TRDD to be approved or rejected. The server again make sure that the exchange will happen with a real judge and not an agent posing as a judge. And the server will autheticate the digital signature of a TRDD to ensure that is the TRDD approved by the judge, and not a false task injected by malicious actors. So you must not refuse the aim id system. but you must generalize the interface and make it a contract that any sufficiently secure agents identification system will fulfill. only those having the contract requisites and passing the contract test can be accepted as guarantoors and id method. strong cryptography and agent to agent communications are also prerequisites  of any agent ident system. so go in plan mode and develop the interface well. maximum security must be guaranteed."
## Issue
Commit f879197 (TRDD-F541RZWA) removed the ai-maestro agent registry and AID_AUTH lookup; since then a typed `--author` or `--approver` agent name is recorded unchecked, and no tool can tell a real MANAGER, CHIEF-OF-STAFF or judge from an agent posing as one. The USER rules (above) that the plugin must not refuse ai-maestro identities, and must instead define a contract any sufficiently secure identity system (a guarantor) can fulfil and be tested against.
## Task
Design in plan mode, then split into TRDDs: the guarantor contract (identity, title, verification by other agents), its conformance test, the standalone fallback (same instance and its subagents only), and the signed TRDD approval protocol with the judge.
## Acceptance
- [ ] A plan approved by the USER defines the contract, its conformance test and the signed approval protocol, and is split into TRDDs.

## Approval log

- 2026-11-19T00:25:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## USER answers (2026-11-19)

Question asked in plan mode: when a guarantor covers a project, how should the human USER prove who they are? USER chose, verbatim: "Guarantor key, presence (Recommended)". The option text read: the guarantor issues the human a credential with title USER, bound to a key that needs physical presence to sign (passkey or Touch ID); a typed `user` or `--user` is refused in guaranteed mode; pinning or removing a guarantor also needs that key. Three more questions came back unanswered: who approves in standalone mode, which part of the CHIEF-OF-STAFF authority an ORCHESTRATOR inherits, and what happens to self-approved cards when a guarantor is first pinned. The plan takes, open and changeable by the USER: the main agent self-approves inside its mandate as today; an ORCHESTRATOR assigns approved work only; cards approved at or before a commit recorded at pin time stay valid as legacy.
Second round (plan mode, 2026-11-19): a review found the plan's trust root circular; the fix adds one presence-bound key that the USER enrolls on the machine, which signs every pin and unpin and to which every guarantor's USER credential must be bound. USER chose, verbatim: "Accept local root key (Recommended)". The standalone-approver question was asked again and came back unanswered; the P0 spec keeps it open (O-1). The defaults of the paragraph above (self-approval as today; an ORCHESTRATOR assigns approved work only; grandfather by commit) are superseded: the spec marks all three open (O-1, O-2, O-3).

## Plan (approved 2026-11-19)

The USER approved the plan on 2026-11-19 (exit from plan mode). Its text, copied byte-identical from the plan-mode file: `design/specs/proposals/20261119-guarantor-contract-plan.md`. Next: P0, the normative spec `design/specs/3p-guarantor-contract-v1.md`, which the USER approves before any code; phases P1 to P7 become child TRDDs of this card.

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19

Where it stands: the plan is approved. The P0 spec `design/specs/3p-guarantor-contract-v1.md` is written (aee6a75, the worker draft; 1d5e325, the defects the main session found, from `docs_dev/guarantor-p0/p0-defects-edits.md`; fcc5ef1, wording; 9590a68, tests for the untested [T] requirements; 27c6012 and 8c11309, exact error codes) and waits for USER approval. No code may be written before that.
Corrections to the plan; where the plan copy `design/specs/proposals/20261119-guarantor-contract-plan.md` and the P0 spec differ, the spec wins. (1) The pin of plan §4, "verified against the anchors being pinned", was circular: a USER root key, enrolled once and presence-gated, now signs every trust-store change (3P-GC-10 to 3P-GC-14). (2) The claims of the plan that a deleted trust store "fails closed" (§4, §8, §10) were false, since the mode came only from the store. With the one-way PRRD marker `identity-policy: guaranteed`, deleting the store while the marker is present now refuses (3P-GC-01, 3P-GC-03); deleting both the store and the marker is visible in git, not prevented (3P-GC-04). (3) The standalone approver is open (O-1), not "as today".
Open for the USER, listed in §11 of the spec: O-1 the standalone approver, O-2 ORCHESTRATOR authority, O-3 cutover at the first pin, O-4 root keys on several machines, O-5 the passkey rpId, O-6 the root signer on each platform, O-7 agents that share an OS user.
NEXT ACTION: the Fable audit of 2026-12-07 FAILED the spec (sha256 59e61730…), so the draft is NOT approved. Its 9 blockers (B1 project-id rename drops to Standalone; B2 unsigned STATE is shipped as authoritative; B3 approval floor not checked; B4 expiry vs stored proofs; B5 Guaranteed without marker reverts silently; B6 trust root forgeable by a same-user process; B7 USER root per machine only; B8 no caller binding for agents sharing an OS user; B9 nothing for golden rules 66 to 78) and the O-1 to O-7 recommendations went to the USER the same day. Main agent checked B2 (src/scripts/trddgrep.mjs:1371,1383), B3 (src/lib/trdd-vocabulary.ts:336-343) and the project-id source of B1 (src/lib/trdd-identity.ts:27-29); the rest rests on the audit report, kept private, not in git, at reports_dev/fable-advisor/20261207_082419+0100-guarantor-contract-v1-audit.md. Wait for the USER: a revision of the spec needs a new audit before approval.
Gotchas: (a) workers spawned in this session were shown a stale plan-mode notice and stopped, or wrote to a plan file; state in every worker prompt that plan mode is off. (b) The USER directive's first sentence reads "there is concrete need to refuse"; its closing "you must not refuse the aim id system" decides the reading, which the main session told the USER (no correction yet). (c) This STATE block sits at the end of the card because `trddgrep append --create` can only append there (TRDD-39Z8EMI9).
USER, 2026-12-07, verbatim: "i approve the draft only if it passes the audit of the fable advisor." The audit runs on the spec with sha256 59e6173024b3884d6699686f9f6da673f92a0b0754185486c3537768696eef1d. Reading of the main agent: a pass approves that text; a later change of substance needs a new audit, while the status line and the answers of the USER to O-1 to O-7 do not.

## Notes

2026-11-19 (main session): the USER decision on approval tokens stays open here. TRDD-XMSRU7BZ (archived, f875870) only reworded APPROVAL-NO-TOKEN to an interim text: this plugin mints no tokens, so the warning cannot be cleared on a standalone corpus. Whether the lint stays, goes, or becomes the guarantor check is the USER's call on this card.
2026-12-26: revision 2 of the spec answers every finding of the audit of 2026-12-07. It lies in design_dev/guarantor-contract (sha256 22503f7b1007..., not tracked) and goes to design/specs only after the Fable audit, which runs now. The main agent decided the open questions by default, on the order of the USER of 2026-12-25 to decide all issues: O-1 self-declared approval in Standalone; O-2 an ORCHESTRATOR assigns approved work only; O-3 older approvals count only through one envelope of the USER; O-4 one set of USER keys, copied to other machines for checking; O-5 no passkeys in version 1; O-6 macOS signs first, other systems check; O-7 directive titles need an OS user or sandbox of their own; O-8 from the directive: when the server is away, approved work goes on in the same instance only; O-9 one guarantor for a project at a time. The USER may change each.
