# Plan — the 3-pillars Guarantor Contract (TRDD-BKF4CA49)

## 1. Context

USER order of 2026-11-19 (verbatim on TRDD-BKF4CA49): the plugin must not refuse ai-maestro agent
identities. It must define a contract that any sufficiently secure agent identity system (a
"guarantor") can fulfil and be tested against. The goals:

- assign TRDDs to other Claude Code instances;
- let any agent learn another agent's identity and title;
- have MANAGER and CHIEF-OF-STAFF judges sign approve and reject verdicts that nobody can forge;
- reject injected tasks.

My reading of the directive: its first sentence says "there is concrete need to refuse"; the
closing sentence, "you must not refuse the aim id system … generalize the interface", decides it.

Today every identity is a self-declaration. Read by the main session:

- `src/lib/trdd-identity.ts` says it outright ("The CLI cannot authenticate its caller").
- `--author`, `--approver` and `--authority` go through a grammar check only (`trddgrep.mjs` 1620-1623,
  1671, 1901, 2078).
- `user` and `maestro` rank 4, above `manager` (`trdd-vocabulary.ts` 336-343), so typing `user` is
  the known forgery path (TRDD-TJ5EON8O).
- The token fields are record-only (`trdd-candidate.ts:224`). No code minting or verifying them
  was found; the searches covered `src` at two commits.

## 2. Principals and modes

**Principals:**
- **Agent:** has a stable opaque AgentID and an Ed25519 key that it cannot export.
- **USER (human):** an identity credentialed by the guarantor with title USER. The credential is
  bound to a key that needs physical presence to sign (passkey or Touch ID). *USER answer
  2026-11-19.*
- **Guarantor:** an identity service that issues signed credentials and notarizes verdicts.
- **Adapter:** the guarantor's executable. It only carries data: the plugin checks every
  signature itself and never trusts the adapter's yes or no.
- **Judge:** a credentialed agent with a directive title, who signs verdicts.

**Mode** comes from the USER-scope trust store, never from card or repository text:
- **Standalone** (no guarantor pinned for this project):
  - Allowed identities: `user` and `main-agent@<project-id>` only. Subagents act under the main
    agent.
  - A cross-instance `name#uuid` is refused as author, approver and assignee. This settles the
    open F541RZWA question.
  - Approvals are marked `approval-assurance: self-declared`.
  - Approver, open with default "as today": the main agent self-approves inside its mandate; anything
    else waits for the USER.
- **Guaranteed:**
  - Every identity comes from a verified credential.
  - A typed `user` or `--user` is refused.
  - A project-scope card enters the approved or work zones only with a valid notarized verdict.
  - Self-declared approvals are refused, so no downgrade is possible.

## 3. The contract `3p-guarantor/1`

Each MUST is marked [T] (the conformance suite tests it) or [A] (the guarantor's maker attests it;
the USER accepts that at pinning).

- **C1 Identity [T].** The AgentID is unique and stable, at most 128 printable ASCII characters. It
  is bound to one current Ed25519 key.
- **C2 Credential [T].** JWS compact, `alg: EdDSA`, `typ: 3p-cred+jwt`, signed by an anchor key.
  Claims:
  - `iss`, `sub`, `name`, `titles[]`, `scope[]`
  - `cnf.jkt` (RFC 7638 thumbprint of the agent key)
  - `iat`, `nbf`, `exp` (at most 24 h), `jti`, `ver`
- **C3 Anchors [T].** Ed25519; fingerprint = SHA-256 of the raw 32-byte key; `kid` = fingerprint;
  rotation keeps an overlap.
- **C4 Status [T].** A signed `good|revoked` statement per `jti`, at most 5 minutes old at a
  decision point.
- **C5 Proof of possession [T].** The adapter signs bytes with the calling agent's key. Every payload
  starts with `3p-guarantor/1\0<context>\0`. Contexts: `approval-request`, `verdict`,
  `assignment`, `mandate`, `challenge`.
- **C6 Title authority [T].** Only the guarantor's administration sets titles. A title change issues
  a new credential and revokes the old one. An unknown title counts as a member title.
- **C7 Notary [T].** A countersignature `typ: 3p-notary+jwt` over a verdict. It carries the verdict
  hash, the trusted time `notarized_at`, and the judge credential's `jti` with its status. It is
  refused when the signer holds no directive title for that project.
- **C11 Key custody and caller binding [T + A].**
  - [T] The adapter signs only as the agent whose session calls it.
  - [T] Agent B's session cannot obtain a signature, a notarization or a credential issued to A.
  - [A] Private keys never sit on an agent-readable filesystem, in environment variables, on
    command lines or in logs: they live in a separate process that authenticates its caller, in an
    OS keychain with an ACL, or in hardware.
  - [T] The USER key needs presence; the suite checks that the credential declares it.
- **C12 Test realm [T].** The adapter MUST serve a test realm with fixed fixtures:
  - agents: a MANAGER, a CHIEF-OF-STAFF, a CODER, a revoked agent, and an agent outside the
    project scope;
  - an expired credential;
  - a test USER.

  This is how the suite exercises the guarantor's side: revoked, expired, wrong scope, notarize by
  a non-judge, cross-agent isolation.
- **C8 Authenticated agent-to-agent channel [A],** signed by sender and verified by recipient. The
  plugin carries no messages, only the signed artifacts.
- **C9 Append-only audit log [A].**
- **C10 Baseline [A].** TLS 1.3; no bearer token on a command line; rate limits.
- **Always rejected by the plugin, independent of the guarantor:**
  - an `alg` other than EdDSA;
  - header `jwk`, `jku`, `x5u` or `x5c`;
  - an unknown `crit`;
  - clock skew over 5 minutes;
  - a token over 16 KiB;
  - a key not in the trust store.

## 4. Adapter protocol and trust store

- **Calls:**
  - `execFile` with an absolute path and no shell; the adapter's sha256 is re-checked before every
    call.
  - 10 s timeout, 64 KiB output, a scrubbed environment.
  - JSON on stdin and stdout.
  - Ops: `describe`, `whoami`, `lookup {agent_id}`, `status {jti}`, `sign {context, payload}`,
    `notarize {verdict}`, plus `--realm test`.
  - Fail closed: an error or a failed check is a refusal, with no fallback.
- **Trust store**, USER scope (`~/.claude/3-pillars/trust/`), never read from a repository. Per
  guarantor it records:
  - the anchors;
  - the adapter path and its sha256;
  - the conformance report hash;
  - the covered project ids;
  - the cutover commit (§6).
- **Pinning and unpinning a guarantor:**
  - Both are signed by the USER's presence-bound key, verified against the anchors being pinned.
  - The first pin uses the test realm's USER fixture only to run the suite. It then needs the real
    USER credential and its presence signature.
- **Stated residual risk:** a process running as the same OS user can delete the trust store. It
  cannot forge a USER signature, so a tampered store fails closed and is reported.

## 5. Signed protocols

1. **Approved content digest (ACD).**
   - SHA-256 over the whole card, LF-normalized, minus two closed lists:
     - volatile frontmatter: `column`, `updated`, the approval and assignment record fields,
       `implementation-commits`, `pre-block-column`, `blocked-by`;
     - the append-only record sections: `## Approval log`, `## STATE`, `## Result…`,
       `## Progress…`.
   - Any other edit makes the approval STALE: the lint flags it and the move gate refuses.
   - Content outside the ACD is non-directive. The rules will say that, in Guaranteed mode, an
     executing agent takes no instruction from it; STATE records state, not new scope.
   - `trddgrep show --approved` prints only the signed region.
2. **Request.** `request-approval <id>`: `{trdd_id, project_id, acd, submitter, nonce, iat}`,
   signed in context `approval-request` and carried over C8.
3. **Verdict**, on the judge's side, `verdict <id> approve|reject --request <env>`. It:
   - verifies the request;
   - recomputes the ACD from its own copy;
   - checks its own directive title;
   - signs `{trdd_id, project_id, acd, verdict, judge, judge_jti, request_nonce, iat}`;
   - gets the notarization.

   It records `approval-proof: <judge-credential>~<verdict>~<notary>`. The judge's credential is
   embedded, so offline verification still works after it expires. Validity is evaluated at
   `notarized_at`.
4. **Assignment.** `assign <id> <agent-id>`:
   - signed in context `assignment` over `{trdd_id, project_id, acd, assignee, assigner, nonce, iat}`
     by a directive title, or by ORCHESTRATOR (§7);
   - notarized, and recorded as `assignment-proof`.
   - The receiving agent's move into `dev` requires a proof whose assignee matches its own `whoami`.
5. **Mandate.** A pre-approved card needs `mandate-proof` (context `mandate`, a directive title).
   Without it the card is a proposal.
6. **Verify.** `verify <id>`, and the same check in lint and every move gate. Fully offline, it
   checks:
   - the anchor;
   - the embedded credential at `notarized_at` (signature, title, scope, `cnf`);
   - the verdict signature;
   - the notary and the status it recorded;
   - the ACD;
   - the project-id against the corpus PRRD.
7. **Replay.**
   - Everything is bound to the trdd id, project id, ACD and a nonce.
   - The request lifetime is 10 minutes, with a nonce cache on the judge's side.
   - Domain separation stops reuse across contexts.

## 6. Cutover (open, default "grandfather by commit")

- At pin time the git HEAD commit is recorded in the trust store, signed by the USER.
- Cards approved at or before that commit carry `approval-assurance: legacy`. They may finish in
  their current zone, but any change to their ACD needs a signed verdict.
- A date would be forgeable by backdating; a commit recorded outside the repository is not.

## 7. Titles

- **Directive:** MANAGER and CHIEF-OF-STAFF. They judge, mandate and assign.
- **ORCHESTRATOR** (open, default "assign approved work only"): it signs assignments of
  already-approved cards. It neither judges nor mandates.
- **Member:** every other title (ARCHITECT, INTEGRATOR, RESEARCHER, CODER, WEB-DESIGNER,
  MOD-EXPERT, IOS-MOBILE-EXPERT, MAINTAINER, …) and every unknown title. Members only follow.
- **USER:** above all, through presence signatures only.
- `whois <agent-id>` prints a verified identity, titles, guarantor, validity and assurance.

## 8. Threat model

| Threat | Defeated by |
|---|---|
| An agent poses as a judge, MANAGER or USER | C2, C6, C11; typed `user` refused in Guaranteed mode |
| A forged or injected approval or assignment (PR, branch, hand edit) | signatures checked against the pinned anchors |
| A card changed after approval, an injected unsigned section | whole-card ACD; STALE; non-directive rule |
| An approval copied to another card, replay, cross-protocol reuse | trdd/project/ACD/nonce binding; domain separation |
| A stolen agent key | key custody C11; credentials of at most 24 h; status; notary status at signing |
| Agent B signs as agent A through the adapter | C11 caller binding, tested in the C12 realm |
| A malicious or swapped adapter | plugin-side verification; pinned sha256; fail closed |
| Downgrade or a malicious anchor | mode and anchors only in the trust store, which only the USER changes, by presence signature |
| Algorithm confusion, embedded keys | the always-rejected list |
| The trust store deleted by the same OS user | fails closed and is reported; it cannot be forged |

## 9. Phases (each a TRDD, a child of BKF4CA49, one commit or more each)

- **First, already queued:**
  1. Rerun rules-text and installer on the PE8YA3Z1 text.
  2. Correct spec 144's test line and apply it.
  3. Commit PE8YA3Z1, BKF4CA49 and the corrections.
  4. Record the USER's answers verbatim on BKF4CA49.
- **P0 Spec.** `design/specs/3p-guarantor-contract-v1.md`, the normative form of §2-§8 with test
  vectors. The USER approves it before any code.
- **P1 Crypto core.** `src/lib/identity/`:
  - a strict JWS EdDSA parse, verify and build, on `node:crypto` only (no new dependency);
  - the RFC 7638 thumbprint;
  - domain separation;
  - the ACD canonicalizer.

  Tests: the RFC 8037 vectors and negative cases.
- **P2 Trust store and modes.** Verbs `guarantor list|show|add|remove`, USER-signed; mode
  resolution; the cutover record.
- **P3 Adapter runner and conformance suite.** `guarantor test <adapter>` over every [T] MUST,
  against the C12 realm. In `tests/fixtures/`: a reference test guarantor, plus broken adapters
  that the suite must reject (forger, cross-agent signer, stale status, `alg=none`).
- **P4 Identity.**
  - Rewrite `resolveCliIdentity`, standalone and Guaranteed.
  - Gate the flags in `trddgrep.mjs` (1620-1623, 1671, 1901, 2078).
  - Refuse typed `user` in Guaranteed mode.
  - Add `whois`.
- **P5 Approval, assignment, mandate.**
  - Verbs `request-approval`, `verdict`, `assign`, `verify`, and `show --approved`.
  - The proof fields join `RECORD_ONLY_FIELDS` (`trdd-candidate.ts:224`).
  - Gates in `trdd-store.ts` (`advanceColumn`, `promoteTrdd`, `archiveTrdd`).
  - Lint rules in `trdd-doctor.ts`: replace `APPROVAL-NO-TOKEN` (closes XMSRU7BZ); add `-INVALID`,
    `-STALE`, `-UNVERIFIED-UNDER-POLICY`, and an assignment check.
- **P6 Texts.** The rules `universal-kanban`, `trdd-design-tasks` and `prrd-design-rules` with
  their references, and the README: the modes, the titles, the judge, the non-directive rule, the
  verbs. No product names.
- **P7 ai-maestro gap report (leads, unverified).** A proposal for the USER; nothing is filed
  outward without the USER's word. Research leads from one read-only pass, to be re-checked:
  - no published anchor;
  - IBCT lacks titles, `cnf` and challenge proof of possession;
  - revocation is per agent only;
  - approval tokens are host-signed over token fields, not content, and the approver's key signs
    nothing;
  - external register has no proof of possession;
  - the fingerprint is computed two ways;
  - the bearer token sits on curl's command line;
  - AMP signatures have no nonce, and hash differently on the sender and the server;
  - the ledger check is off by default.
- **Proposal, outside the directive:** in Guaranteed mode, golden PRRD writes also need a USER
  presence signature. Built only if the USER asks.

## 10. Verification

- Per phase: its own test files run alone. Typecheck. Build, then check the bundle is
  byte-identical on a rebuild.
- End to end, in a scratch corpus with the reference test guarantor:
  1. Pin the guarantor, USER-signed.
  2. `whoami` and `whois`.
  3. Request, verdict, assign; the card moves into `todo` and then `dev`.
  4. These must be refused:
     - an edit of `## Task` (STALE);
     - a verdict pasted from another card;
     - a CODER's verdict;
     - B signing as A;
     - a swapped adapter;
     - a revoked judge;
     - a typed `user`.
  5. Delete the trust store: fails closed.
  6. Unpin: standalone mode, where a `name#uuid` assignee is refused.

The full suite runs before any push; none is planned.
