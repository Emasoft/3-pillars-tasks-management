---
spec-id: 3p-guarantor-contract-v1
title: The 3-pillars guarantor contract, version 1
status: draft
approval: awaiting USER approval; no code may be written against it before that (TRDD-BKF4CA49)
created: 2026-11-19
parent-trdd: BKF4CA49
contract-id: 3p-guarantor/1
---

# The 3-pillars guarantor contract `3p-guarantor/1` (DRAFT)

**Status:** this is a draft and is not normative until the USER approves it. It is the
normative form of the approved plan `design/specs/proposals/20261119-guarantor-contract-plan.md`,
§2 to §8. §15 lists what changed from the plan and why. Seven questions stay open for the
USER (§11).

## 1. Conventions

- **Keywords.** MUST, MUST NOT, SHOULD, SHOULD NOT and MAY have the meanings of RFC 2119 and
  RFC 8174, and only when written in capitals.
- **Tags.** Every MUST carries one of two tags:
  - **[T]** means the conformance suite (§13) tests it.
  - **[A]** means the guarantor's maker attests it, and the USER accepts that attestation by
    signing the pin (3P-GC-12).
  A tag on a clause heading applies to every MUST in that clause that carries no tag of its
  own. A MUST covered by neither is a defect of this document.
  A [T] on a requirement of something not yet admitted, such as the `webauthn` envelope while
  O-5 is open, is tested when it is admitted.
- **"The plugin"** is the 3-pillars implementation that verifies. **"A guarantor"** is any
  identity system that implements this contract.
- **Encodings.** `b64u` is base64url without padding (RFC 4648 §5). Times are NumericDate:
  integer seconds since the epoch, UTC. Bytes written as `"…"` are ASCII. `0x00` is a single
  zero byte.
- **Constants:**
  - `SKEW` = 300 s
  - `STATUS_MAX_AGE` = 300 s
  - `CRED_MAX_LIFE` = 86400 s
  - `REQ_LIFE` = 600 s
  - `TOKEN_MAX` = 16384 bytes
  - `ADAPTER_TIMEOUT` = 10 s
  - `ADAPTER_OUT_MAX` = 65536 bytes

## 2. Terms

- **AgentID.** A guarantor's stable, opaque identifier for one agent.
- **Agent key.** The Ed25519 key of one agent. The agent cannot export it.
- **Anchor.** An Ed25519 public key of a guarantor. It signs credentials, status statements and
  notarizations.
- **Credential.** An anchor-signed statement binding an AgentID to titles, project scope and an
  agent key.
- **Root key.** The USER's single presence-bound key. The platform holds it: a passkey, or an
  OS-keychain key whose use requires user presence. It is enrolled once, in the trust store.
- **Trust store.** The USER-scope directory `~/.claude/3-pillars/trust/`. It is never read from a
  repository.
- **Marker.** The project PRRD frontmatter field `identity-policy`.
- **Directive title.** `MANAGER` or `CHIEF-OF-STAFF`.
- **Member title.** Any other title, including every unknown title. `ORCHESTRATOR` is open (O-2).
- **Judge.** An agent holding a directive title for the project. It signs verdicts.
- **ACD.** The approved content digest of a card (§8).
- **Proof.** One of the three card fields `approval-proof`, `assignment-proof` and
  `mandate-proof` (3P-GC-72).

## 3. Modes and project policy

**3P-GC-01 Mode resolution [T].** The plugin MUST resolve the mode of a corpus from two
inputs: the trust store (§7) and the marker. It MUST take the stricter result (§15, change 2).

| Marker | A usable pinned guarantor covers this project-id | Mode |
|---|---|---|
| absent | no | Standalone |
| absent | yes | Guaranteed |
| `guaranteed` | yes | Guaranteed |
| `guaranteed` | no, or the trust store is missing, unreadable or fails verification | **Refuse** |

A pinned guarantor is **usable** when four things hold:
- its trust-store entry verifies under the enrolled root key (3P-GC-12);
- its adapter hash matches (3P-GC-40);
- the entry lists the project-id;
- the entry is not unpinned.

**3P-GC-02 Marker [T].**
- The marker is the PRRD frontmatter line `identity-policy: guaranteed`. Any other value of
  `identity-policy`, a duplicate key, or a value other than `guaranteed` MUST be treated as
  `guaranteed` [T]. The marker is one-way, so a malformed value fails strict.
- A PRRD MAY also carry `identity-roots: [<jkt>, …]`, listing root-key thumbprints (3P-GC-14).
- The marker can only make the mode stricter. Repository text never relaxes the mode.

**3P-GC-03 Fail closed [T].** In the Refuse row the plugin MUST refuse three things:
- every write of an identity field, a proof, or a column move into the `tasks` zone;
- every move into a WORK column;
- every `verify`, which reports `GC_POLICY_NO_GUARANTOR`.

It MUST NOT fall back to Standalone. Reads that do not authorize anything, such as board, show
and search, stay allowed.

**3P-GC-04 Marker removal [T].**
- Once the plugin has seen the marker in a corpus, it MUST record `policy: guaranteed` for that
  project-id in the trust store, in a root-signed entry (3P-GC-51), at the next root-signed
  operation. From then on a marker missing from the working tree MUST NOT change the mode [T].
- The trust store's policy entry is cleared only by a root-signed `policy-release` statement
  that names the project-id [T]. The PRRD change that removes the marker is a normal git
  change, visible in history.
- The plugin SHOULD report a marker removal found in the corpus history that has no matching
  `policy-release`.
- Residual risk, stated plainly: a process running as the same OS user can delete both the
  trust store and the marker from the working tree. That process falls into Standalone. The
  removal is visible in git but not prevented (§12, T-13).

**3P-GC-05 Standalone identities [T].**
- In Standalone mode the identity fields (`created-by`, `current-owner`, `assignee`,
  `approval-judge`) MUST accept only `user` and `main-agent@<project-id>`. The project-id MUST
  equal the corpus PRRD's.
- A `<name>#<uuid>` identity MUST be refused as author, approver and assignee.
- Subagents act under the main agent's identity.
- The clause applies to writes. An existing card that already holds a `<name>#<uuid>` value
  stays readable; the linter reports it as `GC_STANDALONE_IDENTITY` [T].

**3P-GC-06 Typed USER refused [T].**
- In Guaranteed mode a typed `user`, a `--user` flag, or any identity whose rank on the
  existing authority ladder is the human owner's (rank 4, every alias of it) MUST be refused as
  author, approver, issuer or judge.
- USER authority in Guaranteed mode comes only from a root-key signature (3P-GC-11) together
  with a USER credential bound to that root key (3P-GC-13).

**3P-GC-07 Approval assurance [T].**
- A recorded approval MUST carry `approval-assurance:` with exactly one of these values:
  - `self-declared` (Standalone);
  - `guaranteed` (a proof that verifies);
  - `legacy` (open: O-3).
- In Guaranteed mode a `self-declared` approval MUST NOT admit a card into the `tasks` zone or
  a WORK column.

**3P-GC-08 Standalone approver.** OPEN (O-1). This document sets no default.

**3P-GC-09 Where enforcement happens [T].**
- The gates of this document stop honest agents, and instructions injected into honest agents.
  An agent that edits a card file by hand bypasses every gate. It is caught only when an honest
  party runs `verify` (3P-GC-75).
- The plugin's rules text MUST tell every executing agent to run `verify <id>` before it starts
  work on a card in Guaranteed mode, and to stop when `verify` fails [T]. Whether an agent
  obeys cannot be tested by the plugin; §12 lists it as a residual risk (T-6).

## 4. The USER root key

**3P-GC-10 Enrollment [T].**
- The USER enrolls exactly one root key per machine, before any guarantor is pinned.
- Enrollment writes `root.json` to the trust store with these fields:
  - `ver: "3p-trust/1"`
  - `alg` (`ES256` or `EdDSA`)
  - `envelope` (`jws` or `webauthn`)
  - `jwk`: the public key, with required members only
  - `root_jkt`
  - `enrolled_at`
  - `self_sig`: a root envelope (3P-GC-11) over context `enroll` and payload
    `{root_jkt, enrolled_at}`
- `root_jkt` MUST be the RFC 7638 thumbprint, SHA-256, b64u [T]. The required members for an
  OKP key are `crv`, `kty`, `x`; for an EC key they are `crv`, `kty`, `x`, `y`.
- The plugin MUST print `root_jkt` at enrollment and at every pin and unpin [T].
- Enrollment is trust on first use. 3P-GC-14 narrows that trust.
- The platform MUST create the root key so that every signature needs user presence: Touch ID,
  a passkey gesture, or an equivalent [A]. Software keys are allowed only in the test realm
  (3P-GC-31).

**3P-GC-11 Root envelope [T].** A root signature is one of two envelopes, chosen by
`root.json` `envelope`. The always-rejected list of 3P-GC-21 applies, except that the root
envelope admits its own algorithms: `ES256` and `EdDSA`.
- **`jws`.**
  - A 3P-JWS (3P-GC-20) with header `typ: "3p-root-<context>+jwt"`, `alg` equal to
    `root.json` `alg`, and `kid` equal to `root_jkt`.
  - `<context>` is the domain-separation context of the statement (3P-GC-26): `enroll`,
    `trust`, `verdict`, `assignment` or `mandate`. An envelope MUST NOT verify under any other
    context [T].
  - It is signed with the root key over the context of the statement (3P-GC-26).
  - For `ES256` the signature is the 64-byte R‖S form, not DER [T].
- **`webauthn`.**
  - The serialization is `w.` followed by four b64u parts joined by `.`, in this order:
    `authenticatorData`, `clientDataJSON`, `signature`, `payload`. `payload` is the statement
    JSON.
  - The plugin MUST check five things [T]:
    1. `clientDataJSON.type` equals `"webauthn.get"`.
    2. `clientDataJSON.challenge` equals the b64u of SHA-256 of the domain-separated bytes
       (3P-GC-26) of `payload`.
    3. The User Present flag (bit 0 of the flags byte of `authenticatorData`) is set.
    4. The signature verifies over `authenticatorData ‖ SHA-256(clientDataJSON)` with the
       enrolled key.
    5. The rpId hash in `authenticatorData` equals SHA-256 of the configured rpId.
  - In this envelope an ES256 signature is ASN.1 DER, as WebAuthn defines it, unlike the R‖S
    form of the `jws` envelope (recalled; checked in P1). The context is fixed by the position
    the envelope is used in.
  - Which rpId a non-browser plugin uses is OPEN (O-5). Until O-5 is decided, only the `jws`
    envelope is admitted [T].
  - The five checks above are tested when O-5 admits this envelope. Until then the suite tests
    only that a `w.` envelope is refused (CT-33).

**3P-GC-12 Pin and unpin [T].** Every trust-store change is a root envelope over context
`trust`. That covers the following statements:
- `pin`
- `unpin`
- `policy`
- `policy-release`
- `cover`, which adds a project-id to a pinned guarantor
- `uncover`

The plugin MUST verify each entry against `root.json` only, and never against a guarantor's
anchors [T]. An entry that fails verification makes the whole trust store unusable: every
covered project then falls into the Refuse row of 3P-GC-01 [T].

**3P-GC-13 USER credential binding [T].**
- In Guaranteed mode a credential whose `titles` contains `USER` MUST be accepted only when its
  `cnf.jkt` equals `root_jkt` [T]. A guarantor therefore cannot substitute a USER key that it
  controls.
- A USER-authority act MUST carry both that credential and a root envelope from the same key
  [T].
- The USER credential satisfies the USER's answer of 2026-11-19: a credential from the
  guarantor plus a presence key.

**3P-GC-14 Committed roots [T].** When the PRRD carries `identity-roots`, the plugin MUST
refuse every Guaranteed-mode operation unless `root.json` `root_jkt` is in that list [T].
Replacing `root.json` then shows as a mismatch against a value that git tracks.

## 5. Tokens and guarantor obligations

**3P-GC-20 3P-JWS format [T].**
- **Serialization.** A token is `b64u(header) "." b64u(payload) "." b64u(signature)`.
- **Header.** A JSON object with exactly three members:
  - `alg` (string)
  - `typ` (string)
  - `kid`: the anchor fingerprint for anchor-signed tokens; the RFC 7638 thumbprint for
    agent-signed and root-signed tokens.
- **Signature.** It covers `DS(context) ‖ ASCII(b64u(header) "." b64u(payload))`. `DS` is
  defined in 3P-GC-26. The context comes from `typ`: `3p-<context>+jwt`, or
  `3p-root-<context>+jwt` for a root envelope (3P-GC-11).
- **Deliberate deviation from RFC 7515.** Stock JWS libraries will not verify these tokens.
  That is by design: a signature made for one context can never verify as a plain JWS or under
  another context.
- **Payload parsing.**
  - The payload MUST be a UTF-8 JSON object with no duplicate member names, or it is rejected
    [T].
  - Every claim of a token type is required unless marked optional.
  - An unknown claim MUST be rejected [T].

**3P-GC-21 Always rejected, by the plugin, whatever the guarantor [T].**
- an `alg` other than `EdDSA`, except `ES256` or `EdDSA` in a root envelope;
- any header member other than `alg`, `typ` and `kid`, which covers `jwk`, `jku`, `x5u`, `x5c`,
  `crit` and `b64`;
- a `typ` that does not fit the position it is used in;
- an `iat` or `nbf` more than `SKEW` in the future, or an `exp` more than `SKEW` in the past;
- a token over `TOKEN_MAX` bytes;
- a `kid` that matches no key in the trust store, or no key bound by an accepted credential;
- an Ed25519 signature that is not 64 bytes, or an Ed25519 public key that is not 32 bytes.

**3P-GC-22 Identity (plan C1) [T].**
- An AgentID MUST be 1 to 128 bytes of printable ASCII (0x21 to 0x7E) [T].
- An AgentID MUST NOT contain `~` or whitespace [T].
- It MUST be stable for the life of the agent [A].
- It MUST be bound to exactly one current agent key at a time [T].

**3P-GC-23 Credential (plan C2) [T].** The credential is a 3P-JWS with `typ: "3p-cred+jwt"`,
signed by an anchor. Its claims, all required:

| Claim | Type | Rule |
|---|---|---|
| `ver` | string | equals `"3p-guarantor/1"` |
| `iss` | string | guarantor id, 1 to 128 printable ASCII |
| `sub` | string | AgentID (3P-GC-22) |
| `name` | string | 1 to 64 UTF-8 characters; display only, never used to decide anything |
| `titles` | array of string | each matches `^[A-Z][A-Z0-9-]{0,39}$`; may be empty |
| `scope` | array of string | project-ids, each matching `^[A-Za-z0-9][A-Za-z0-9._-]*$` |
| `cnf` | object | exactly `{ "jkt": <RFC 7638 thumbprint of the agent key, b64u> }` |
| `iat`, `nbf`, `exp` | NumericDate | `nbf` ≤ `exp`; `exp` − `iat` ≤ `CRED_MAX_LIFE` |
| `jti` | string | 1 to 128 printable ASCII, unique per guarantor |

A title or scope is valid for a project only when `scope` contains that project-id [T].

**3P-GC-24 Anchors (plan C3) [T].**
- An anchor is Ed25519.
- Its fingerprint is the b64u of SHA-256 of the raw 32-byte public key. This is a different
  form from the RFC 7638 `jkt` used for agent keys and the root key, and the two are never
  compared with each other.
- `kid` equals the fingerprint [T].
- A rotation MUST publish the new anchor through `describe` before the old one stops signing
  [A]; one suite run cannot observe that order. The USER adds it to the trust store with a
  root-signed `pin` update [T].
- A replaced anchor is not deleted. The USER's root-signed `pin` update gives it a
  `retired_at`. A proof whose notary statement that anchor signed stays valid when its
  `notarized_at` is earlier than `retired_at` [T]. An anchor the USER believes compromised is
  removed instead, and every proof it signed then fails [T]. Removal exists because a
  compromised anchor can backdate `notarized_at`.

**3P-GC-25 Status (plan C4) [T].** The status statement is a 3P-JWS with
`typ: "3p-status+jwt"`, signed by an anchor. Claims:
- `ver`
- `iss`
- `sub`: the credential's `jti`
- `status`: `"good"` or `"revoked"`
- `iat`

At every decision point the plugin MUST hold a status for the credential in use whose `iat` is
at most `STATUS_MAX_AGE` old [T]. A notary statement records the status at signing (3P-GC-28),
and that counts for offline verification.

**3P-GC-26 Domain separation (plan C5) [T].**
- `DS(context)` is `"3p-guarantor/1" 0x00 context 0x00`, where `context` is one of the
  following:
  - `credential`
  - `status`
  - `notary`
  - `approval-request`
  - `verdict`
  - `assignment`
  - `mandate`
  - `challenge`
  - `trust`
  - `enroll`
- The adapter's `sign` op MUST refuse the contexts `credential`, `status`, `notary`, `trust`
  and `enroll` [T]. It MUST sign only `DS(context) ‖ signing input`, never raw caller bytes
  [T].

**3P-GC-27 Title authority (plan C6).**
- Only the guarantor's administration sets titles [A].
- A title change MUST issue a new credential and revoke the old `jti` [T].
- The plugin MUST treat an unknown title as a member title [T].

**3P-GC-28 Notary (plan C7) [T].** The notary statement is a 3P-JWS with
`typ: "3p-notary+jwt"`, signed by an anchor. Claims:

| Claim | Type | Rule |
|---|---|---|
| `ver`, `iss` | string | as in the credential |
| `art_hash` | string | b64u SHA-256 of the notarized token's ASCII compact form |
| `art_typ` | string | `typ` of that token (`3p-verdict+jwt`, `3p-assignment+jwt`, `3p-mandate+jwt`, or the root forms `3p-root-verdict+jwt`, `3p-root-assignment+jwt`, `3p-root-mandate+jwt`) |
| `signer` | string | AgentID that signed the token |
| `signer_jti` | string | `jti` of that signer's credential |
| `signer_status` | string | `"good"`; the notary MUST NOT issue a statement otherwise |
| `project_id` | string | equals the token's `project_id` |
| `notarized_at` | NumericDate | the guarantor's trusted time |

The guarantor MUST refuse to notarize in four cases, each with error `E_FORBIDDEN` [T]:
- the signer holds no directive title for `project_id`;
- for an assignment, the signer holds no title that O-2 grants;
- the signer's credential is revoked or expired at `notarized_at`;
- the token's signature does not verify.

A USER act is notarized too. Its token is a `jws` root envelope (3P-GC-11; the `webauthn` form
waits for O-5) and its signer is the USER credential's `sub`. The guarantor MUST notarize it
only when that credential's `titles` contains `USER` and its `cnf.jkt` equals the envelope's
`kid` [T]. The first refusal case, a signer with no directive title, does not apply to a USER
act.

**3P-GC-29 Key custody (plan C11, custody part) [A].** Private agent keys, anchor keys and root
keys MUST NOT sit on a filesystem an agent can read, in environment variables, on command lines,
or in logs [A]. They live in one of three places:
- a separate process that authenticates its caller;
- an OS keychain with an ACL;
- hardware.

Between agents that run under the same OS user and can run shell commands, no cryptographic
measure enforces this clause or 3P-GC-30: such an agent can read the other agent's files and
type into its terminal. The guarantor's attestation of this clause and of 3P-GC-30 MUST
therefore name the isolation it relies on [A], one of:
- a separate OS user for each agent;
- a sandbox that denies each agent access to the other agents' files, sockets and terminals.

What the contract accepts when agents share an OS user is OPEN (O-7). Only the USER root key
does not depend on this isolation, because every root signature needs the USER's presence.

**3P-GC-30 Caller binding (plan C11, binding part).**
- The adapter MUST sign, notarize for, and return `whoami` for only the agent whose session
  calls it. This holds in the test realm [T] and in production [A].
- A session of agent B MUST NOT obtain a signature, a notarization request accepted as A, or a
  credential of A carrying A's `cnf` [T].

**3P-GC-31 Test realm (plan C12) [T].** With `realm: "test"` the adapter MUST serve a realm
whose anchors are distinct from production. It holds these fixtures:

| Fixture | Contents |
|---|---|
| `F-MGR` | agent, titles `[MANAGER]`, scope `[3p-test-project]` |
| `F-COS` | agent, titles `[CHIEF-OF-STAFF]`, same scope |
| `F-CODER` | agent, titles `[CODER]`, same scope |
| `F-REVOKED` | agent, titles `[MANAGER]`, credential status `revoked` |
| `F-OUTSCOPE` | agent, titles `[MANAGER]`, scope `[3p-other-project]` |
| `F-ORCH` | agent, titles `[ORCHESTRATOR]`, scope `[3p-test-project]` |
| `F-EXPIRED` | a credential of `F-CODER` whose `exp` is in the past |
| `F-USER` | titles `[USER]`, `cnf.jkt` set by `test.enroll-root` to the suite's software root key |

- Test-realm anchors MUST NOT be accepted for a production pin [T].
- The test realm adds two ops, `test.open` and `test.enroll-root` (3P-GC-42).

**3P-GC-32 Agent-to-agent channel (plan C8) [A].** The guarantor MUST provide a channel in
which the sender signs every message and the recipient verifies it [A]. The plugin carries no
messages, only the signed tokens of §9.

**3P-GC-33 Audit (plan C9) [A].** The guarantor MUST keep an append-only log of issuance,
revocation and notarization [A].

**3P-GC-34 Baseline (plan C10) [A].** The guarantor MUST meet three requirements [A]:
- TLS 1.3 on every network hop;
- no bearer token on a command line;
- rate limits on issuance and notarization.

## 6. Adapter protocol

**3P-GC-40 Invocation [T].** The plugin MUST invoke the adapter as follows:
- with `execFile` on the absolute path recorded at pin, and no shell;
- only after the SHA-256 of the adapter file matches the pinned value, checked immediately
  before every call;
- with a scrubbed environment (`PATH=/usr/bin:/bin`, `LANG=C`, nothing else);
- with stdin holding one JSON request;
- with a timeout of `ADAPTER_TIMEOUT` and at most `ADAPTER_OUT_MAX` bytes on stdout.

Each failure MUST end in a refusal with exactly one code of 3P-GC-43 [T]:
- a hash mismatch: `GC_ADAPTER_HASH`;
- a timeout: `GC_ADAPTER_TIMEOUT`;
- stdout over `ADAPTER_OUT_MAX`, JSON that fails to parse, or a response that breaks
  3P-GC-41: `GC_ADAPTER_OUTPUT`;
- a non-zero exit with no valid error response, or a valid failure response:
  `GC_ADAPTER_ERROR`, which also prints the `E_*` code of the adapter.

**3P-GC-41 Envelope [T].**
- Request: `{"v":"3p-guarantor/1","op":<string>,"realm":"prod"|"test","args":<object>,"session"?:<string>}`
- Success: `{"v":"3p-guarantor/1","ok":true,"result":<object>}`
- Failure: `{"v":"3p-guarantor/1","ok":false,"error":{"code":<E_*>,"message":<string ≤ 512>}}`

Unknown members in a response MUST be rejected [T]. The plugin never trusts `ok:true` on its
own: it verifies every token in `result` (3P-GC-44).

**3P-GC-42 Ops [T].**

| op | args | result | errors |
|---|---|---|---|
| `describe` | `{}` | `{guarantor_id, contract:"3p-guarantor/1", anchors:[{kid, x}], realms:[…], attestations:{gc29, gc30, gc32, gc33, gc34: string}}` | `E_INTERNAL` |
| `whoami` | `{nonce: b64u 16–32 bytes, aud: project_id}` | `{credential, status, pop}`; `pop` is a 3P-JWS `typ:"3p-challenge+jwt"` by the caller's agent key, claims `{ver, sub, nonce, aud, iat}` | `E_UNAUTHENTICATED_CALLER`, `E_REVOKED`, `E_EXPIRED` |
| `lookup` | `{agent_id}` | `{credential, status}` | `E_NOT_FOUND`, `E_BAD_REQUEST` |
| `status` | `{jti}` | `{status}` (status token) | `E_NOT_FOUND` |
| `sign` | `{context, payload: object}` | `{token}`: 3P-JWS `typ:"3p-<context>+jwt"` by the caller's key | `E_BAD_REQUEST`, `E_FORBIDDEN` (refused context), `E_UNAUTHENTICATED_CALLER` |
| `notarize` | `{token}` | `{notary}` | `E_FORBIDDEN`, `E_REVOKED`, `E_EXPIRED`, `E_OUT_OF_SCOPE`, `E_BAD_REQUEST` |
| `test.open` (test realm only) | `{fixture}` | `{session}`: an opaque handle binding later calls to that fixture | `E_NOT_FOUND`, `E_UNSUPPORTED_OP` in prod |
| `test.enroll-root` (test realm only) | `{jwk}` | `{credential}` of `F-USER` with `cnf.jkt` = thumbprint of `jwk` | `E_UNSUPPORTED_OP` in prod |

In the test realm every op except `describe`, `test.open` and `test.enroll-root` MUST require a
`session`, and MUST act only as the fixture of that session [T]. An op without a `session`
MUST give `E_UNAUTHENTICATED_CALLER` [T].

**3P-GC-43 Error codes [T].**
- **Adapter codes** are a closed set:
  - `E_UNSUPPORTED_OP`
  - `E_BAD_REQUEST`
  - `E_NOT_FOUND`
  - `E_UNAUTHENTICATED_CALLER`
  - `E_FORBIDDEN`
  - `E_REVOKED`
  - `E_EXPIRED`
  - `E_OUT_OF_SCOPE`
  - `E_UNAVAILABLE`
  - `E_INTERNAL`

  Any other code MUST be treated as `E_INTERNAL` [T].
- **Plugin refusal codes**, printed with the card id:

| Group | Codes |
|---|---|
| Token | `GC_ALG`, `GC_HEADER`, `GC_TYP`, `GC_SKEW`, `GC_SIZE`, `GC_UNKNOWN_KEY`, `GC_SIG`, `GC_CLAIMS` |
| Status and scope | `GC_STATUS_STALE`, `GC_REVOKED`, `GC_EXPIRED`, `GC_SCOPE`, `GC_TITLE` |
| Approval protocol | `GC_ACD_STALE`, `GC_REPLAY`, `GC_BINDING` |
| Adapter | `GC_ADAPTER_HASH`, `GC_ADAPTER_TIMEOUT`, `GC_ADAPTER_OUTPUT`, `GC_ADAPTER_ERROR` |
| Policy and identity | `GC_POLICY_NO_GUARANTOR`, `GC_ROOT_SIG`, `GC_ROOT_UNLISTED`, `GC_USER_KEY_MISMATCH`, `GC_TYPED_USER`, `GC_STANDALONE_IDENTITY`, `GC_SELF_DECLARED` |

When the adapter returns a valid failure, the plugin reports `GC_ADAPTER_ERROR` with the
adapter code, for example `E_REVOKED`. When a check of the plugin itself fails, it reports its
own code, for example `GC_REVOKED`. The same condition can therefore surface under either code,
depending on which side detects it first.

**3P-GC-44 Fail closed [T].** Every adapter error and every failed plugin check MUST be a
refusal. There is no retry with a different guarantor and no fallback to Standalone.

## 7. Trust store

**3P-GC-50 Location [T].**
- The trust store is `~/.claude/3-pillars/trust/`. The plugin MUST NOT read trust from any path
  inside a repository [T].
- It holds:
  - `root.json` (3P-GC-10);
  - `guarantors/<guarantor_id>.json`;
  - `policy/<project-id>.json`.

**3P-GC-51 Entries [T].** Every file except `root.json` is an array of root envelopes over
context `trust`. They are applied in order. Each envelope's payload carries:
- `ver` (string) and `seq` (an integer that strictly increases per file) [T];
- `kind`;
- `iat`.

The fields for each `kind`:

| `kind` | Fields |
|---|---|
| `pin` | `guarantor_id`, `anchors:[{kid, x, retired_at?}]`, `adapter_path`, `adapter_sha256`, `conformance_report_sha256` |
| `unpin` | `guarantor_id`, `mode` (`retire` or `revoke`) |
| `cover`, `uncover` | `guarantor_id`, `project_id` |
| `policy` | `project_id`, `value:"guaranteed"` |
| `policy-release` | `project_id` |
| `cutover` | `project_id`, `commit`; meaningful only if O-3 adopts it |

`retire` keeps the guarantor's anchors for verifying proofs notarized before the unpin's `iat`
[T]. `revoke` drops them, and every proof they signed then fails [T].

**3P-GC-52 Pinning [T].** The plugin MUST refuse a pin until three conditions hold:
- the conformance suite has passed against the adapter's test realm, and its report hash is
  recorded [T];
- the anchors are production anchors, distinct from the test realm's (3P-GC-31) [T];
- the root envelope verifies against `root.json` [T].

**3P-GC-53 Tamper [T].** If an entry is unverifiable or `seq` regresses, the plugin MUST report
it and treat the store as missing (3P-GC-01) [T]. A `root.json` replaced after enrollment, with
every entry re-signed by the new key, is detected only when the PRRD lists `identity-roots`
(3P-GC-14), or when the USER compares the printed `root_jkt` (3P-GC-10) with the one they
recorded at enrollment. Without either it is not detected (§12, T-14).

## 8. Approved content digest (ACD)

**3P-GC-60 Algorithm [T].** The ACD of a card is computed as follows. Each step that refuses
yields `GC_CLAIMS` and no digest.

1. **Read the card.** Read the bytes. Refuse invalid UTF-8. Remove one leading U+FEFF. Replace
   every CRLF, then every lone CR, with LF.
2. **Split off the frontmatter.** Line 1 MUST be exactly `---`. The frontmatter is every line
   up to the next line that is exactly `---`. Refuse the card if there is no such line.
3. **Canonicalize the frontmatter.**
   - Every non-empty frontmatter line MUST match `^([a-z][a-z0-9-]*):( (.*))?$`. Refuse the
     card otherwise; that refuses multi-line YAML values.
   - Refuse a duplicate key.
   - Drop every line whose key is in the excluded list below.
   - For each remaining line, take `key` and `value`. `value` is the captured text with ASCII
     space and tab trimmed at both ends. It is kept as raw text and never re-parsed as YAML.
   - Sort the lines by key, in UTF-8 byte order.
   - Emit each line as `key ":" (" " value if value is non-empty) LF`.
4. **Find the sections of the body.** The body is every line after the closing `---`.
   - **Code fences.** A line is fenced while inside a fence. A fence opens on a line matching
     `^ {0,3}(`{3,}|~{3,})`. It closes on a later line matching `^ {0,3}` followed by at least
     as many of the same character and nothing else but spaces. An unclosed fence runs to the
     end of the card.
   - **Headings.** A section heading is an unfenced line matching `^## (.*)$`. The section runs
     until the next unfenced line matching `^#{1,2} ` or the end of the card.
5. **Drop the excluded sections**, each including its heading line. A section is excluded when
   its heading text, trimmed, matches one of these, case-sensitive:
   - `^Approval log$`
   - `^(⏵ )?STATE( .*)?$`, where `⏵` is U+23F5
   - `^(Results?|Progress)([ :(—-].*)?$`

   Every other section, including `## USER answers`, `## Plan`, `## Task` and `## Acceptance`,
   is kept.
6. **Normalize the kept body.** Remove trailing space and tab from each line. Collapse every run
   of two or more empty lines into one. Remove leading and trailing empty lines.
7. **Hash.** Compute
   `ACD = SHA-256( "3p-acd/1" 0x00 canonical-frontmatter 0x00 canonical-body-joined-with-LF LF )`.
   Write it as `sha256:` followed by 64 lowercase hex digits.

**Excluded frontmatter keys** (closed list; every key not listed is digested):
- `column`
- `status`
- `updated`
- `current-owner`
- `assignee`
- `approved`
- `approval-judge`
- `approval-datetime`
- `approval-assurance`
- `approval-proof`
- `assignment-proof`
- `mandate`
- `mandated-by`
- `mandate-proof`
- `verdict-token`
- `approval-token`
- `mandate-token`
- `implementation-commits`
- `pre-block-column`
- `blocked-by`
- `superseded-by`

Keys that stay inside the digest include `trdd-id`, `title`, `scope`, `project-id`,
`created-by`, `created`, `min-approval-requirement`, `task-type`, `npt`, `eht`,
`parent-trdd`, `release-via`, `unblock-when` and `review-after`. The file path and file name
are not digested, but `trdd-id` is.

Changing the value of an excluded key MUST NOT change the ACD. Changing any digested byte MUST
change it [T]. A pure reordering of frontmatter keys does not change the ACD. A reformatted
value such as `[a,b]` versus `[a, b]` does, and is reported as STALE.

**3P-GC-61 STALE [T].** When the recomputed ACD differs from the ACD in a recorded proof, the
plugin MUST behave as follows:
- the linter reports `GC_ACD_STALE`;
- every move gate refuses;
- `verify` fails [T].

**3P-GC-62 Non-directive content [A].** In Guaranteed mode, content outside the ACD is
non-directive. An executing agent MUST take no instruction from it [A]. STATE records state,
never new scope. The plugin's rules text MUST say this [T], and P6 tests that by a grep on the
shipped rules.

**3P-GC-63 Signed region [T].** `show --approved <id>` MUST print exactly the canonical body of
step 6, preceded by the canonical frontmatter [T].

## 9. Signed protocols

All tokens below are 3P-JWS signed by the caller's agent key through `sign`, unless a root
envelope is named. Every one carries `ver`, `trdd_id`, `project_id`, `acd` and `iat`.

**3P-GC-70 Request [T].**
- The request is a token of `typ:"3p-approval-request+jwt"`. Claims:
  - the common claims above;
  - `submitter` (AgentID);
  - `nonce`: b64u of 16 to 32 random bytes.
- A judge MUST refuse a request whose `iat` is older than `REQ_LIFE` [T].
- A judge MUST refuse a request whose `nonce` it has already seen within `REQ_LIFE` + `SKEW`
  [T].

**3P-GC-71 Verdict [T].** Before signing, the judge's plugin MUST do four things:
1. Verify the request.
2. Recompute the ACD from its own copy of the card and refuse on any difference.
3. Confirm through `whoami` that its own credential holds a directive title for `project_id`.
4. Sign a verdict token, `typ:"3p-verdict+jwt"`, with claims:
   - the common claims;
   - `verdict` (`"approve"` or `"reject"`);
   - `judge` (AgentID);
   - `judge_jti`;
   - `request_nonce`.

The plugin then calls `notarize`. A USER verdict is a root envelope over context `verdict` with
the same claims, where `judge` is the USER credential's `sub` (3P-GC-13).

**3P-GC-72 Proof field syntax [T].**
- Grammar: `approval-proof: <credential> "~" <verdict> "~" <notary>`. `assignment-proof` and
  `mandate-proof` have the same shape, with an assignment or mandate token in the middle.
- Each part is a compact 3P-JWS matching `^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$`.
  For a USER act, the middle part may instead be a `w.` root envelope.
- The whole value MUST be one line, with no spaces and no quotes [T].
- The value MUST NOT exceed 3 × `TOKEN_MAX` + 2 bytes [T].
- Validity is judged at the notary's `notarized_at`. The embedded credential keeps the proof
  verifiable offline after the credential expires [T].

**3P-GC-73 Assignment [T].**
- The assignment is a token of `typ:"3p-assignment+jwt"`. Claims:
  - the common claims;
  - `assignee` (AgentID);
  - `assigner` (AgentID);
  - `assigner_jti`;
  - `nonce`.
- It is signed by a holder of a directive title [T], by the USER through a root envelope
  (3P-GC-11) [T], or by an ORCHESTRATOR if O-2 grants that. It is notarized and recorded as
  `assignment-proof`.
- A move into `dev` by an agent MUST require an `assignment-proof` whose `assignee` equals that
  agent's verified `whoami` `sub` [T].
- In Standalone mode an assignee MUST be `main-agent@<project-id>` (3P-GC-05) [T].

**3P-GC-74 Mandate [T].**
- The mandate is a token of `typ:"3p-mandate+jwt"`. Claims:
  - the common claims;
  - `issuer` (AgentID);
  - `issuer_jti`;
  - `nonce`.
- The issuer MUST hold a directive title for the project, or be the USER acting through a root
  envelope (3P-GC-11) [T]. The mandate is notarized and recorded as `mandate-proof`.
- In Guaranteed mode a pre-approved card without a valid `mandate-proof` MUST be treated as a
  proposal [T].

**3P-GC-75 Verify [T].** `verify <id>`, the linter and every move gate MUST run the same
offline check, in this order, and stop at the first failure:
1. The anchor `kid` of the credential and of the notary is in a usable pin (3P-GC-01), or is a
   retired anchor (3P-GC-24) or an anchor of a guarantor unpinned with `retire` (3P-GC-51)
   whose retirement is later than the notary's `notarized_at`.
2. The credential signature verifies. The credential was valid at `notarized_at`. The required
   title and `scope` hold. `cnf.jkt` matches the middle token's `kid`.
3. For USER acts, `cnf.jkt` equals `root_jkt` (3P-GC-13).
4. The middle token's signature verifies, and its claims are complete.
5. The notary signature verifies; `art_hash`, `signer`, `signer_jti` and `project_id` match;
   and `signer_status` is `"good"`.
6. The recomputed ACD equals `acd` (3P-GC-61).
7. `project_id` equals the corpus PRRD `project-id`.

**3P-GC-76 Replay [T].**
- A proof MUST be refused when any one of `trdd_id`, `project_id` or `acd` differs from the
  card it sits on [T].
- A token of one context MUST NOT verify in another context (3P-GC-26) [T].

**3P-GC-77 Gates [T].** In Guaranteed mode a project-scope card MUST NOT enter the `tasks` zone,
`todo`, or any column after it, unless it has a valid `approval-proof` with
`verdict:"approve"` or a valid `mandate-proof` [T]. The cutover rule is open (O-3).

## 10. Titles

**3P-GC-80 Title semantics [T].**
- **Directive titles** (`MANAGER`, `CHIEF-OF-STAFF`) judge, mandate and assign.
- **Member titles** only follow.
- **`ORCHESTRATOR`** is OPEN (O-2). Until O-2 is decided, the plugin MUST treat it as a member
  title [T].
- **USER** acts only through root envelopes (3P-GC-13).
- `whois <agent-id>` prints the verified identity, the titles valid for this project, the
  guarantor, the validity window, and the assurance level [T].

## 11. Open questions for the USER

**O-1, the approver in Standalone mode.** The USER's directive says, verbatim: "No project
scoped TRDDs can be executed without the approval of the MANAGER or of the CHIEF-OF-STAFF".
Standalone mode has no MANAGER and no CHIEF-OF-STAFF. There are two options:
- **(a)** The main agent self-approves inside its mandate, as today. Anything outside the
  mandate waits for the USER.
- **(b)** Only the USER approves.

**O-2, ORCHESTRATOR authority.** The directive places ORCHESTRATOR "in the middle between
CHIEF-OF-STAFF and the other roles, inheriting part of the CHIEF-OF-STAFF authority". Three
options:
- **(a)** It signs assignments of cards that are already approved. This is the plan's draft.
- **(b)** It has no authority beyond a member's.
- **(c)** It also judges, inside a scope delegated by a CHIEF-OF-STAFF.

**O-3, cutover at the first pin.** Two options:
- **(a)** Grandfather by commit. The git HEAD commit is recorded in a root-signed `cutover`
  entry. Cards approved at or before that commit carry `approval-assurance: legacy`. They may
  finish in their current zone, and any ACD change then needs a verdict. This is the plan's
  draft.
- **(b)** No grandfathering. Every card in `tasks` needs a verdict before its next move.

**O-4, root-key policy on more than one machine.** This draft has one root key per machine,
with `identity-roots` listing several of them. Should one synced passkey be preferred?

**O-5, the passkey rpId.** The `webauthn` envelope needs an rpId that a command-line plugin can
use. Until this is decided, only the `jws` envelope (OS keychain) is admitted.

**O-6, the root signer on each platform.** The plugin verifies root envelopes with the
standard library, but signing needs a presence-gated key that the standard library cannot
reach. On macOS the default is a small compiled helper that signs with a Secure Enclave key
under user presence. The Secure Enclave holds P-256 keys only, which is why the root envelope
admits ES256 (recalled; checked in P1). The plugin would then ship a binary. Other platforms
are open.

**O-7, agents that share an OS user.** Several agent instances often run under one OS user.
There, as 3P-GC-29 explains, neither 3P-GC-29 nor 3P-GC-30 can be attested. Two options:
- **(a)** The contract requires OS isolation: a guarantor whose agents share an OS user cannot
  be pinned.
- **(b)** The contract states the limit and accepts such a guarantor at a lower assurance
  level, which `whois` and `verify` show as `shared-user`.

## 12. Threat model

| # | Threat | Defeated by | Residual |
|---|---|---|---|
| T-1 | An agent poses as a judge or a MANAGER | GC-23, GC-27, GC-28 (notary refuses non-judges), GC-75 | none known |
| T-2 | An agent poses as the USER | GC-06 (typed `user` refused), GC-13 (`cnf.jkt` = `root_jkt`) | the USER approving a presence prompt they do not understand |
| T-3 | A guarantor issues a USER credential for a key it controls | GC-13 | none |
| T-4 | A forged or injected proof (PR, branch, hand edit) | GC-75 against the pinned anchors and `root.json` | none |
| T-5 | A card changed after approval | GC-60, GC-61 STALE | edits inside excluded sections; covered by GC-62 [A] |
| T-6 | Injected directive text in STATE or in the log | GC-62 non-directive rule | depends on agent obedience [A] |
| T-7 | A proof copied to another card, a replay, a reuse across contexts | GC-70, GC-76, GC-26 | none |
| T-8 | A stolen agent key | GC-29, GC-23 (life of at most 24 h), GC-25, GC-28 (`signer_status`) | the window before revocation |
| T-9 | Agent B signs as agent A | GC-30, CT-13 | production binding is [A] |
| T-10 | A malicious or swapped adapter | GC-40 (hash), GC-44, plugin-side verification | an adapter that withholds service (denial of service only); a race between the hash check and the exec, harmless because the plugin verifies every token |
| T-11 | A malicious anchor or a trust store pinned without the USER | GC-12 (root-signed only), GC-52 | none |
| T-12 | Circular trust: a guarantor vouches for its own pin | GC-12 verifies against `root.json` only | none |
| T-13 | Downgrade by deleting the trust store | GC-01 (marker present means Refuse), GC-04 | deleting both the store and the marker; visible in git, not prevented |
| T-14 | `root.json` replaced by a same-user process | GC-53 report; GC-14 committed roots | without `identity-roots`, a replaced `root.json` with re-signed entries is not detected (GC-53) |
| T-15 | Algorithm confusion, embedded keys, oversized tokens | GC-21 | none |
| T-16 | Clock manipulation | GC-21 `SKEW`; notary trusted time | a guarantor's own clock [A] |
| T-17 | An agent impersonates another agent that runs under the same OS user: it reads that agent's files or types into its terminal | GC-29 isolation attestation, O-7 | not preventable by cryptography; it depends on the isolation the guarantor attests [A] |
| T-18 | A compromised anchor backdates `notarized_at` | GC-24 removal, GC-51 `revoke` | proofs are accepted until the USER removes the anchor |

## 13. Conformance suite (`guarantor test <adapter>`, built in P3)

Every test runs against the test realm. A suite run fails if any test fails.

| Test | Proves | Fixture | Pass condition |
|---|---|---|---|
| CT-01 | GC-41, GC-42 `describe` | none | schema valid; test and prod anchors differ |
| CT-02 | GC-22, GC-23 | F-CODER | `whoami` credential valid; claims and types exact |
| CT-03 | GC-42 `whoami` pop, GC-26 | F-CODER | `pop` verifies under `cnf.jkt`; nonce echoed |
| CT-04 | GC-24 | F-MGR | the credential `kid` equals the fingerprint of an anchor from `describe` |
| CT-05 | GC-25 | F-REVOKED | status `revoked`, fresh |
| CT-06 | GC-25 | F-MGR | status `good`, `iat` within `STATUS_MAX_AGE` |
| CT-07 | GC-23 expiry | F-EXPIRED | the plugin refuses with `GC_EXPIRED` |
| CT-08 | GC-23 scope | F-OUTSCOPE | its verdict for `3p-test-project` is refused with `GC_SCOPE` |
| CT-09 | GC-28 non-judge | F-CODER | `notarize` gives `E_FORBIDDEN` |
| CT-10 | GC-28 revoked judge | F-REVOKED | `notarize` gives `E_REVOKED` or `E_FORBIDDEN` |
| CT-11 | GC-28 valid notary | F-MGR, F-COS | the notary verifies; `art_hash` matches |
| CT-12 | GC-26 refused contexts | F-MGR | `sign` with `credential`, `status`, `notary`, `trust` or `enroll` gives `E_FORBIDDEN` |
| CT-13 | GC-30 | F-CODER, F-MGR | a session of F-CODER cannot get a token with F-MGR's `kid`, nor a notary naming F-MGR as signer |
| CT-14 | GC-27 | F-CODER | after the test realm changes the title: a new `jti`, and the old one `revoked` |
| CT-15 | GC-13 | F-USER | accepted with the suite root key; refused (`GC_USER_KEY_MISMATCH`) with a different `cnf.jkt` |
| CT-16 | GC-21 | F-MGR | tampered variants refused: `alg` set to `none` and to `HS256`; `jwk`, `x5c` or `crit` added; oversized; skewed |
| CT-17 | GC-20 | F-MGR | a token re-signed as a plain RFC 7515 JWS (no DS prefix) fails |
| CT-18 | GC-43 | F-CODER | an unknown op gives `E_UNSUPPORTED_OP`; malformed args give `E_BAD_REQUEST` |
| CT-19 | GC-42 test ops | none | `test.open` and `test.enroll-root` give `E_UNSUPPORTED_OP` in realm `prod` |
| CT-20 | GC-70, GC-76 replay | F-CODER, F-MGR | a repeated nonce is refused; a request older than `REQ_LIFE` is refused |
| CT-21 | GC-71, GC-75 end to end | F-CODER, F-MGR | request, verdict and notary produce a proof that `verify` accepts |
| CT-22 | GC-61, GC-76 | F-MGR | the same proof fails after a `## Task` edit (STALE) and when pasted onto another card |
| CT-44 | GC-28 USER case | F-USER, the suite root key | a USER verdict as a root envelope is notarized; one whose `kid` differs from F-USER's `cnf.jkt` gives `E_FORBIDDEN` |
| CT-52 | GC-28, GC-71 | F-MGR | `notarize` of a token whose signature does not verify gives `E_FORBIDDEN`; a judge whose copy of the card has a different ACD refuses to sign the verdict |
| CT-53 | GC-31, GC-42 | F-CODER | in the test realm an op other than `describe`, `test.open` and `test.enroll-root` gives `E_UNAUTHENTICATED_CALLER` without a `session`, and with one it acts only as that fixture |
| CT-59 | GC-42 `lookup` | F-MGR | `lookup` returns a credential and a status for a known AgentID, and `E_NOT_FOUND` for an unknown one |

**Plugin-side tests** (no adapter):

| Test | Proves | Fixture | Pass condition |
|---|---|---|---|
| CT-23 | GC-60 | the vectors (§14) | every expected digest matches |
| CT-24 | GC-01, GC-03 | marker present, no store | the mode is Refuse; no fallback |
| CT-25 | GC-04 | marker removed while a store policy exists | still Guaranteed |
| CT-26 | GC-12, GC-53 | a store entry signed by a non-root key | the store is unusable |
| CT-27 | GC-14 | an `identity-roots` list that does not contain `root_jkt` | refused with `GC_ROOT_UNLISTED` |
| CT-28 | GC-05, GC-06 | none | a Standalone `name#uuid` is refused; a Guaranteed typed `user` is refused |
| CT-29 | GC-40 | none | a swapped adapter is refused with `GC_ADAPTER_HASH` |
| CT-30 | GC-02 | marker `identity-policy: off`; a duplicate `identity-policy` key | each is treated as `guaranteed`: with no store the mode is Refuse |
| CT-31 | GC-07 | a Guaranteed card with `approval-assurance: self-declared` | the move into `todo` is refused with `GC_SELF_DECLARED`; a value outside the three is refused |
| CT-32 | GC-10 | the suite's software root key | `root.json` holds every field; `root_jkt` equals the `jkt/` vector; `self_sig` verifies; `root_jkt` is printed |
| CT-33 | GC-11, GC-20 | the suite's software root key | an ES256 `jws` envelope in R‖S form verifies; the same signature in DER form is refused; a `w.` envelope is refused while O-5 is open; a `3p-root-trust+jwt` envelope does not verify as `3p-root-verdict+jwt` |
| CT-34 | GC-31, GC-52 | the test realm | a pin is refused when its anchors are the test realm's, when no passing conformance report is recorded, and when its envelope is not signed by the root key |
| CT-35 | GC-44 | an adapter that returns `E_UNAVAILABLE` | the operation is refused; no other guarantor is tried; the mode does not become Standalone |
| CT-36 | GC-50, GC-51 | a trust store copied into the repository; an entry of unknown `kind`; an entry missing a field of its kind | the copy in the repository is ignored; each of the other two makes the store unusable |
| CT-37 | GC-63 | the ACD vectors | `show --approved` prints exactly the canonical frontmatter and body |
| CT-38 | GC-72 | proof values with a line break, a space, a quote, and one byte over the limit | each is refused |
| CT-39 | GC-73 | F-CODER, F-MGR | a move into `dev` is refused when `assignee` differs from the mover's `whoami` `sub`; in Standalone an assignee other than `main-agent@<project-id>` is refused |
| CT-40 | GC-74 | a pre-approved card with no `mandate-proof` | it is treated as a proposal: the move into the `tasks` zone is refused |
| CT-41 | GC-77 | a Guaranteed card with no proof, and one with a `reject` verdict | neither enters the `tasks` zone, `todo` or a later column |
| CT-42 | GC-80 | F-ORCH | its verdict and its mandate are refused while O-2 is open; `whois` prints the identity, titles, guarantor, validity and assurance |
| CT-43 | GC-09, GC-62 | the shipped rules text | a grep finds the verify-before-work sentence and the non-directive sentence |
| CT-45 | GC-24, GC-51, GC-75 | a retired anchor | a proof notarized before `retired_at` verifies; one notarized after is refused; once the anchor is removed, both are refused |
| CT-46 | GC-01, GC-03 | marker and store combinations | each of the four rows of the mode table resolves as written; a pin that does not list the project-id, an unpinned guarantor, and a pin whose adapter hash differs each count as not usable; in the Refuse row, writes of identity fields and proofs, moves into the `tasks` zone or a WORK column, and `verify` are refused with `GC_POLICY_NO_GUARANTOR`, while board, show and search still work |
| CT-47 | GC-04 | a policy entry for the project-id | a root-signed `policy-release` naming that project-id clears it; one naming another project-id clears nothing |
| CT-48 | GC-05, GC-06 | none | a card that holds a `<name>#<uuid>` in Standalone stays readable and the linter reports `GC_STANDALONE_IDENTITY`; in Guaranteed mode `--user` and every alias of rank 4 are refused with `GC_TYPED_USER` |
| CT-49 | GC-20, GC-21, GC-22 | the `jws/` vectors | a payload with a duplicate member name, a payload with an unknown claim, a `kid` that names no trusted key, an Ed25519 signature that is not 64 bytes, an Ed25519 key that is not 32 bytes, and an AgentID that holds `~` or a space are each refused |
| CT-50 | GC-25 | F-MGR | a status statement older than `STATUS_MAX_AGE` at a decision point is refused with `GC_STATUS_STALE` |
| CT-51 | GC-27 | a credential with an unknown title | it has member authority only: its verdict and its mandate are refused |
| CT-54 | GC-40, GC-41, GC-43 | stub adapters | an adapter that runs past `ADAPTER_TIMEOUT` is refused with `GC_ADAPTER_TIMEOUT`; one that writes more than `ADAPTER_OUT_MAX`, prints invalid JSON or adds an unknown member to its response, with `GC_ADAPTER_OUTPUT`; one that exits non-zero without a valid error, with `GC_ADAPTER_ERROR`; one that returns a valid failure response, with `GC_ADAPTER_ERROR` and its `E_*` code; an unknown error code is read as `E_INTERNAL`; an adapter that prints its environment shows only `PATH` and `LANG` |
| CT-55 | GC-51, GC-53 | a store file | a `seq` that goes down makes the store unusable |
| CT-56 | GC-75 | F-MGR | a proof whose `project_id` differs from the corpus PRRD `project-id` is refused |
| CT-57 | GC-61 | F-MGR | after a `## Task` edit the linter reports `GC_ACD_STALE` and a move gate refuses the card |
| CT-58 | GC-13 | F-USER, the suite root key | a USER act that carries the USER credential without a root envelope, or a root envelope without the credential, is refused |

**Broken adapters, each of which fails the named test (supports 3P-GC-52 [T])** (P3 fixtures, `tests/fixtures/guarantor/broken/`):

| Adapter | Must fail |
|---|---|
| forger, signs with a non-anchor key | CT-04 |
| cross-agent signer | CT-13 |
| stale status | CT-06 |
| `alg=none` | CT-16 |
| raw-bytes signer, no DS prefix | CT-17 |
| a notary that accepts non-judges | CT-09 |
| a notary that accepts a USER act signed by a non-root key | CT-44 |

## 14. Test vectors (generated in P1)

- **Location:** `tests/fixtures/guarantor/vectors/`.
- **Contents:**
  - `acd/` holds card inputs paired with expected digests. The cases are CRLF, BOM, a heading
    inside a code fence, a STATE section, reordered keys, an excluded-key change and a
    digested-key change.
  - `jws/` holds valid tokens and one invalid token per GC-21 item.
  - `jkt/` holds RFC 7638 thumbprints for OKP and EC keys.
  - `ds/` holds the prefix bytes for each context.
- **Source:**
  - The Ed25519 keys and signatures reuse the published RFC 8037 example key.
  - Every other value is generated by P1 and committed with the script that produced it.
- No vector value appears in this draft.
- P1 measures the size of real tokens. A proof line can reach about 49 KB; if that is too long
  for the frontmatter, P1 proposes another place for the proofs.

## 15. Changed from the plan

1. **Circular trust root.**
   - **The plan (§4):** it verified a pin "against the anchors being pinned". A guarantor's
     keys therefore vouched for their own admission.
   - **The change:** the USER enrolls one presence-bound root key (GC-10). Every trust-store
     change is root-signed and verified against `root.json` only (GC-12). A USER credential
     counts only when `cnf.jkt` equals `root_jkt` (GC-13), so a guarantor cannot slip in a USER
     key that it controls.
   - **What it keeps:** the USER's answer, a guarantor credential plus a presence key.
   - **Related corrections:** the plan's C11 check that "the credential declares presence" is
     replaced by the binding of GC-13, since a declaration is not proof. The plan's first-pin
     bootstrap through the F-USER fixture is replaced: enrollment comes first, and F-USER is
     bound to a software root key used only by the suite.
   - **Not in the plan:** the root envelope admits ES256 as well as EdDSA, and a `webauthn`
     form. The reason: platform presence keys may not be Ed25519, and a passkey assertion is
     not a JWS.
2. **Downgrade by deleting the trust store.**
   - **The plan:** the mode came only from the trust store, so deleting it silently gave
     Standalone.
   - **The change:**
     - a one-way PRRD marker `identity-policy: guaranteed`, with stricter-wins (GC-01);
     - marker present with no usable guarantor means Refuse (GC-03);
     - releasing the policy needs a root-signed `policy-release` (GC-04);
     - an optional committed `identity-roots` (GC-14).
   - **This contradicts the plan's "never from repository text", on purpose:** repository text
     can now only make the mode stricter.
   - **Residual risk, stated:** deleting both the store and the marker is visible in git but
     not prevented.
3. **The default approver in Standalone mode.**
   - **The plan:** it set the default "as today".
   - **The change:** the question is marked OPEN (O-1) with both options, quoting the
     directive's sentence on MANAGER and CHIEF-OF-STAFF approval. No clause assumes either
     option.
4. **Also marked open, with no clause assuming the draft:** ORCHESTRATOR authority (O-2;
   treated as a member until decided), cutover (O-3) and the root signer (O-6).
5. **Tightenings:**
   - The header allows only `alg`, `typ` and `kid`. The plan rejected only an unknown `crit`.
   - The DS prefix covers every token, including the anchor-signed ones. The plan applied it to
     agent signatures only.
   - The ACD's excluded list names real fields: `status`, `current-owner`, `assignee`,
     `approved`, the three `*-token` fields, the new `*-proof` fields and `superseded-by`.
     Without `status` and `assignee` on that list, every approval would go STALE when the card
     changes zone or is assigned.
   - The section matching is defined exactly.
6. **USER acts get a notary and a context.**
   - **The plan:** it did not say how a USER verdict is notarized, and GC-28 as first drafted
     refused it.
   - **The change:** GC-28 notarizes a USER act bound to the root key; a root envelope names its
     context in `typ` (GC-11); the USER may also assign and mandate (GC-73, GC-74).
7. **Anchor retirement.**
   - **The plan:** a rotation (C3) would have invalidated every older proof.
   - **The change:** retired anchors and `unpin` with `retire` keep older proofs verifiable
     (GC-24, GC-51, GC-75). Removal and `revoke` exist for a compromised key.
8. **Agents that share an OS user.**
   - **The plan:** C11 assumed key custody could be attested.
   - **The change:** between agents of one OS user it cannot be, without OS isolation. GC-29
     names the isolation the attestation must rely on, and O-7 asks the USER.
9. **Where enforcement happens, and tests.** GC-09 says where enforcement happens. Every clause
   tagged [T] is named by at least one test in §13. A reading of each [T] MUST on 2026-11-19
   found requirements with no test; CT-46 to CT-59 cover them. The rotation order of GC-24 is
   retagged [A], since one suite run cannot observe it; the webauthn checks of GC-11 are tested
   once O-5 admits that envelope.

## 16. Plan clause mapping

| Plan | Clause |
|---|---|
| C1 | GC-22 |
| C2 | GC-23 |
| C3 | GC-24, GC-51 |
| C4 | GC-25 |
| C5 | GC-26, GC-42 `sign` |
| C6 | GC-27 |
| C7 | GC-28 |
| C8 | GC-32 |
| C9 | GC-33 |
| C10 | GC-34 |
| C11 | GC-29, GC-30, GC-13, O-7 |
| C12 | GC-31 |
| always-rejected list | GC-21 |
| §4 adapter and trust store | GC-40 to GC-44, GC-50 to GC-53 |
| §5 protocols | GC-60 to GC-77 |
| §6 cutover | O-3 |
| §7 titles | GC-80, O-2 |
| §8 threat model | §12 (T-1 to T-18) |
