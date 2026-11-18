---
trdd-id: BKF4CA49
title: a guarantor contract lets any agent identity system vouch for agent identity and title and sign TRDD approvals
column: design
status: tasked
created: 2026-11-19T00:25:18+0100
updated: 2026-11-19T00:49:41+0100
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

## Plan (approved 2026-11-19)

The USER approved the plan on 2026-11-19 (exit from plan mode). Its text, copied byte-identical from the plan-mode file: `design/specs/proposals/20261119-guarantor-contract-plan.md`. Next: P0, the normative spec `design/specs/3p-guarantor-contract-v1.md`, which the USER approves before any code; phases P1 to P7 become child TRDDs of this card.
