---
spec-id: 3p-guarantor-contract-v1
title: The 3-pillars guarantor contract, version 1
status: draft
revision: 7
approval: awaiting a new audit and the USER approval; no code before that (TRDD-BKF4CA49)
created: 2026-11-19
updated: 2026-12-28
parent-trdd: BKF4CA49
contract-id: 3p-guarantor/1
---

# The 3-pillars guarantor contract `3p-guarantor/1` (DRAFT, revision 7)

A draft, not normative until the USER approves it. §11 lists the decisions, §12 what the contract
cannot prevent, §15 what changed. A clause or section number that is missing was removed and is not used
again.

## 1. Conventions

- **Keywords.** MUST, MUST NOT, SHOULD and MAY as in RFC 2119 and RFC 8174, in capitals only.
- **Tags.** Each MUST has one; a tag on a heading covers each MUST of the clause without its own.
  - **[T]**: a test of §13 checks it.
  - **[A: maker]**: the maker of the guarantor attests it in `describe`, and the USER accepts the
    text by signing the pin.
  - **[A: signer]**: the maker of the root signer attests it (3P-GC-15); for the signer that ships
    with the plugin, this project.
  - No MUST rests on the obedience of an agent; §12 lists that risk.
- **"The plugin"** is the 3-pillars implementation that verifies; **"a guarantor"** is any identity
  system that implements this contract.
- **Encodings.** `b64u` is base64url without padding (RFC 4648 §5); a value that does not encode
  back to the same text is refused. `hex` is lowercase. Times are integer seconds since the epoch,
  UTC. `"…"` in byte strings is ASCII; `0x00` is one zero byte.
- **Constants:** `SKEW` 300 s; `STATUS_MAX_AGE` 300 s; `CRED_MAX_LIFE` 86400 s; `REQ_LIFE` 600 s;
  `MSG_LIFE` 30 days; `TOKEN_MAX` 6144 bytes; `MESSAGE_MAX` 32768 bytes; `ENTRY_MAX` 262144 bytes;
  `ADAPTER_TIMEOUT` 10 s; `ADAPTER_OUT_MAX` 65536 bytes.

## 2. Terms

- **AgentID.** The identifier of one agent at one guarantor. An **identity** is the pair (`iss`,
  AgentID).
- **Anchor.** An Ed25519 public key of a guarantor. It signs credentials, status, notary and
  latest statements.
- **Root key.** A key of the USER that signs only with the USER present. The **root set** holds all
  of them (3P-GC-16); the first is the **genesis key**.
- **Trust store.** `<home>/.claude/3-pillars/trust/chain.json` (3P-GC-50).
- **Marker.** The PRRD frontmatter line `identity-policy: guaranteed <root> <seq>.<hash>`; `<root>` is the
  `jkt` of the genesis key, `<seq>.<hash>` the **committed head** (3P-GC-14).
- **Links.** The entries of `depends-on`, `npt`, `eht` and `derived-trdds` of a card (3P-GC-64).
- **Titles and ranks.** `USER` 4, `MANAGER` 3, `CHIEF-OF-STAFF` 2: the **directive titles**.
  `ORCHESTRATOR` 1. These four are the **entitled titles**. Any other title, also an unknown one, is
  a **member title** and has no rank. The rank of an act is that of the highest title of its signer that
  gives the right to it.
- **Judge.** The holder of a directive title who signs a verdict.
- **ACD.** The approved content digest of a card (3P-GC-60).
- **Act.** A verdict or an assignment. **Proof:** an act with what proves it (3P-GC-72).
- **Instance.** One running main agent with its working tree and the subagents it spawned.
- **Local** and **project** corpus and card: 3P-GC-18.
- **Columns** (closed lists):

| Group | Columns |
|---|---|
| intake | `proposal`, `refused` |
| planning | `planned`, `backburner`, `approval`, `design`, `design_ai_review`, `design_human_review` |
| ready | `todo`, `verify_assumptions`, `plan`, `dispatch` |
| work | `dev`, `testing`, `ai_review`, `human_review`, `complete`, `completed`, `publish`, `published`, `deploy`, `live`, `live_auditing` |
| stopped | `blocked`, `failed`, `superseded`, `cancelled` |

- **Unreachable.** The guarantor is unreachable when no file exists at a pinned adapter path of this
  machine, when the adapter answers `E_UNAVAILABLE`, or when it runs past `ADAPTER_TIMEOUT`. Any
  other failure is a refusal.

## 3. Modes and project policy

**3P-GC-01 Mode [T].** The first row that matches decides:

| # | Condition | Mode |
|---|---|---|
| 1 | the corpus is local (3P-GC-18) | Standalone, shown as `local, unsigned` |
| 2 | the trust store exists and fails verification (3P-GC-53) | **Refuse** |
| 3 | the corpus is bound (3P-GC-04), and: it has no marker, or it is nested or linked (3P-GC-18) | **Refuse** |
| 4 | no marker | Standalone |
| 5 | marker, and: the trust store holds the committed root and head (3P-GC-14); a `cover` binds this repository, with this project-id and this path of the corpus; the pin of its guarantor is usable | Guaranteed |
| 6 | marker, anything else | **Refuse** |

- A pin is **usable** when it is the latest `pin` of that guarantor, no `unpin` follows, and no file
  at a pinned adapter path has a hash that is not pinned for it.
- An unreachable guarantor does not change the mode (3P-GC-45).
- The table is not for group folders: 3P-GC-95.
- In row 4, a marker in an earlier version of the PRRD in the history of `HEAD` MUST give the
  warning `GC_HISTORY_MARKED`.
- When git fails (3P-GC-18) the first four rows cannot be judged: the mode is Refuse; only where the
  machine has no trust store and the PRRD has no marker is it Standalone.

**3P-GC-18 Local or project [T].** A branch can change what git answers about the corpus. So:
- **Same.** Two paths are the same file or folder when, links followed, their device and file number are
  equal. The plugin compares paths that are there only so, not by spelling: a file system can open `design`
  by other letters, such as `deſign`. What git ignores is judged by git. An index entry that names nothing
  on disk is the same as nothing. Where the numbers of the path that is judged cannot be had, it counts as
  tracked.
- **Not there yet.** A new card or folder is judged when it is made: first its folder by 3P-GC-95, by name;
  then it is made new and empty, compared, and taken away again when a gate refuses it.
- **Folders above.** They are those of the path as given and those that the kernel gives for `..`, asked
  again and again: on macOS `/.vol/<device>/<file number>` shows its folders above only so. A file or folder
  whose folder above cannot be had, as a file given by its own number there, MUST be refused
  (`GC_GROUP_FOLDER`).
- **Repositories.** The plugin finds them itself: every folder above the corpus that has an entry `.git`. The
  nearest one is that of the corpus. A further one **encloses** it when it has another common git folder; so
  a linked worktree is not enclosed by its own project.
- **Asking git.** The plugin runs git only in such a folder, with `safe.bareRepository=explicit`,
  `core.fsmonitor=false`, `core.hooksPath=/dev/null`, `GIT_NO_REPLACE_OBJECTS=1` and no other `GIT_*`
  variable of its caller. When git names another top than that folder, git counts as failed.
- **Linked.** The corpus is linked when a folder or file of it that the plugin opens, or a part of its given
  path below the outermost repository on that path, is a symbolic link.
- **Nested.** The corpus is nested when a folder of it that the plugin opens has an entry `.git`, or when a
  repository that encloses its own is bound (3P-GC-04) and its own is not. So a submodule is nested.
- **Tracked.** A path is tracked when an entry in the index of one of these repositories is the same as
  the path or as a folder above it up to the top of that repository (a link or a submodule), or when any
  folder on the path of such an entry is the same as the path. A corpus is tracked also when a file or
  folder that the plugin opens in it is.
- A corpus is **local** when it has no repository; or when its repository ignores it, it is not tracked,
  linked or holding a nested repository, and it is not the folder that a `cover` by which one of these
  repositories is bound names from the top of that repository (3P-GC-04). For this a `cover` counts also
  in a store that fails verification.
- A card is **local** when its corpus is, or when its name ends in `_localscope.md` and it is not
  tracked. Every other card is a **project card**, whatever its `scope:` says.

**3P-GC-02 Marker [T].**
- The mode is read from the PRRD of the working tree. It is marked when a line of its frontmatter
  holds `identity-policy` in any case and with any value, or when the file exists and cannot be
  read, is not UTF-8, or opens a frontmatter that it does not close.
- If the marker or `project-id` is absent, double or malformed in a marked PRRD, row 6 applies.
- Text of the repository never gives authority, and never turns a bound project into Standalone. It
  can name an older head (T-22).

**3P-GC-03 Refuse [T].** The plugin MUST refuse, with `GC_POLICY_NO_GUARANTOR` and the failed
condition, on project cards: each write of an identity field or a proof, each move into a planning,
ready or work column, `verify`, and each act of §9. It MUST NOT fall back to Standalone. Board, show,
search, moves into a stopped column, and trust-store changes stay allowed.

**3P-GC-04 Binding [T].**
- `cover` binds a repository to a project-id and a corpus path. It records the hashes of its root
  commits over all refs and the URLs of its remotes (host and path in lower case, without scheme,
  user, port and a final `.git`).
- A repository is **bound** by a `cover` when it shares a root commit or a remote with it and no later
  `policy-release` for that project-id and path ends it. A corpus that is not local is bound when its
  repository is, or one that encloses it. So another name, another branch, a moved corpus or a dropped
  marker give Refuse. A second corpus of the repository needs its own `cover`. A fork cannot be told from
  a clone and is bound too.
- `cover` MUST be refused unless the corpus is not linked, no folder of it that the plugin opens has an
  entry `.git`, and `HEAD` of its repository, which is not shallow, holds the marker, the project-id, the
  genesis key, and a head of this store.
- A project has at most one guarantor at a time: a second `cover` MUST be refused until `uncover`.
  After `uncover` the project stays bound.

**3P-GC-05 Standalone identities [T].** In Standalone, and on a local card in any mode, the identity
fields (`created-by`, `current-owner`, `assignee`, `approval-judge`) MUST accept only `user` and
`main-agent@<project-id>` of this corpus. An old `<name>#<uuid>` stays readable; the linter reports
`GC_STANDALONE_IDENTITY`. A subagent acts as the main agent that spawned it.

**3P-GC-06 Guaranteed identities [T].** On a project card a typed `user`, `--user` and every alias of
rank 4 MUST be refused as author, approver, assigner and judge (`GC_TYPED_USER`). The plugin MUST
write an identity field from a verified credential or act; for an act of a root key it writes `user`.
3P-GC-45 has the only exception.

**3P-GC-07 Assurance [T].** `verify`, `show` and the linter MUST print the assurance of an approval,
computed each time and stored nowhere: `guaranteed` (a notarized proof), `root-signed` (an act of the
USER without notary), `legacy` (3P-GC-51), or `self-declared`. In Guaranteed mode a `self-declared`
approval of a project card counts for nothing (`GC_SELF_DECLARED`).

**3P-GC-08 Standalone approval [T].** (O-1) The main agent approves inside its mandate; the result, and
that of a typed `user`, is `self-declared`. A USER approval that must be proven is an act of a root
key (3P-GC-71), `root-signed`.

**3P-GC-09 Rules text [T].** The shipped rules MUST tell, for project cards in Guaranteed mode:
- every agent that executes a card, subagents included: run `verify <id>` first, stop when it fails,
  take the work order only from `show --approved <id>`;
- every session with a directive title: run no code of an unapproved card or branch, tests and
  build scripts included, and judge only the canonical text that the plugin shows.

The gates stop honest agents and orders injected into them. An agent that edits a card by hand passes
every gate and is found only by a `verify` of an honest one.

## 4. The USER root keys

**3P-GC-10 Enrollment [T].**
- The first key is trusted on first use. It is entry 0 of the trust store: a root envelope over
  context `enroll` with the payload `{ver:"3p-trust/1", seq:0, prev:"", iat, kind:"genesis", jwk,
  signer}`; `signer` names platform and code identity. A second genesis MUST be refused.
- `jkt` is the RFC 7638 thumbprint, SHA-256, b64u: over `crv`, `kty`, `x`, `y` for a root key
  (P-256), over `crv`, `kty`, `x` for an agent key (Ed25519).
- After every change the plugin MUST print the genesis `jkt` and the new head, ready for the PRRD.

**3P-GC-11 Root envelope [T].** A 3P-JWS with `typ: "3p-root-<context>+jwt"`, `alg: "ES256"` and `kid`
the `jkt` of the key. Contexts: `enroll`, `trust`, `verdict`, `assignment`. The signature MUST be the
64-byte R‖S form with S in the lower half of the group order; DER and high-S are refused.

**3P-GC-12 Trust-store changes [T].** Every later entry is a root envelope over context `trust`. The
plugin MUST verify it against the root set only, never against an anchor. No change needs an answer
of the guarantor; a `pin` needs a conformance report (3P-GC-52).

**3P-GC-13 USER acts [T].**
- An act of the USER is a root envelope whose key was in the root set at its `iat` and, when it is
  notarized, at `notarized_at`.
- For the notary the guarantor issues a credential with the title `USER` and that key (3P-GC-42
  `user-credential`). In a notarized proof of a USER act its key MUST be the key of the envelope
  (`GC_USER_KEY_MISMATCH`). A credential with the title `USER` MUST NOT give any right without a root
  envelope, so a guarantor cannot make a USER of its own.

**3P-GC-14 Committed root and head [T].** `<root>` in the marker MUST be the genesis key of the
store (`GC_ROOT_UNLISTED`). `<hash>` is the b64u SHA-256 of the compact form of entry
`<seq>`; the store MUST contain that entry (`GC_HEAD`), and may be longer. When later entries concern
the project, `verify` warns `GC_HEAD_BEHIND`. When the PRRD in the history of `HEAD`, or at the tip of the
default branch of a remote where git knows it, names a higher `<seq>` with the same `<root>` than the
store holds, `verify` and every gate warn `GC_HEAD_LOWERED`: this store is old. That is never a refusal,
since one merged line could otherwise lock the project.

**3P-GC-15 Root signer.** A platform without a conforming signer only verifies.
- The private key MUST be made inside hardware or an OS service that never releases it, MUST be
  usable only by the code identity of the signer, and MUST NOT be synced to another device [A:
  signer]. Every signature MUST need its own presence of the USER [A: signer].
- The signer MUST take a statement and the files it names, never bytes or a hash alone; refuse an
  unknown context, kind or claim; build the signing input itself; and never use a software key [T].
- Before the presence prompt it MUST show, in a window of its own [A: signer], everything it signs
  [T]. It MUST compute each ACD and hash from the text or file that it shows [T]:

| Statement | Shown |
|---|---|
| verdict, assignment | project-id, card id and title, the canonical text, the links, the act, the assignee |
| `pin` | every field, the attestation texts, and for each adapter its platform, its hash, and the result, date and hash of its report |
| `legacy` | for each card the id, title and links, on request its text |
| any other | every field |

- **macOS (O-6).** A signed helper with a P-256 key of the Secure Enclave, flags `privateKeyUsage` and
  `userPresence` or stricter, in the data protection keychain, in a keychain access group that only
  its entitlements name. From Apple's documentation (2026-12-26): the Secure Enclave holds only
  P-256 keys that it made; access groups come from entitlements that a provisioning profile must
  authorize, so a command-line helper needs an app-like bundle (TN3137); that keychain exists only
  in a login session of the user; `userPresence` also accepts the passcode of the account. **Not
  tried:** such a helper started by a command-line plugin.

**3P-GC-16 Root set [T].** (O-4)
- `root-add` is signed by a key of the set and carries `possession`: an `enroll` envelope by the new
  key over `{ver, kind:"possession", genesis, jkt, iat}`. `root-retire` ends a key at its `iat`; with
  `mode:"revoke"` every act of that key fails, earlier ones too. The last key MUST NOT be removed.
- An entry MUST be signed by a key that is in the set at that place in the chain. The signer MUST NOT
  give an entry an `iat` before that of the entry before it.
- **Copies.** The signer runs in the OS account of the USER. The USER carries the file to the OS users of
  the agents and to other machines. `import` MUST verify the whole chain, and MUST be refused unless the
  existing store is a prefix of it or, with no store, the USER gives the genesis `jkt` and it matches. Of
  two stores that parted, a project accepts the one that holds its committed head.
- The USER SHOULD add a key on a second device: a hardware key has no copy. When all keys are lost, a
  new genesis starts over and every earlier act of the USER fails.

**3P-GC-17 Order of the first setup [T].** (1) `enroll`; (2) run the suite; (3) `pin`; (4) commit
`project-id` and marker in the PRRD: from here the project is in Refuse; (5) `cover`: Guaranteed; (6) if
wanted, `legacy`; (7) copy the store to the other machines, then commit the new head: a machine with an
older store is in Refuse until it has the copy. A later adapter version repeats 2, 3 and 7.

## 5. Tokens and guarantor obligations

**3P-GC-20 3P-JWS [T].**
- `b64u(header) "." b64u(payload) "." b64u(signature)`. The header has exactly the members `alg`,
  `typ`, `kid`. `kid` is the fingerprint of an anchor (3P-GC-24) or the `jkt` of another key.
- The signature covers `DS(context) ‖ ASCII(b64u(header) "." b64u(payload))`; the context stands in
  `typ` (`3p-<context>+jwt`, `3p-root-<context>+jwt`). Stock JWS libraries do not verify it, on
  purpose: a signature for one context never holds in another.
- Header and payload are UTF-8 JSON objects without duplicate names at any depth. Each claim is
  required; an unknown one is refused.

**3P-GC-21 Checks of one token [T].** The plugin MUST make them in this order and stop at the first
failure:

| # | Check | Code |
|---|---|---|
| 1 | at most `TOKEN_MAX` bytes (`message`: `MESSAGE_MAX`; trust store: `ENTRY_MAX`) | `GC_SIZE` |
| 2 | three canonical `b64u` parts; header a JSON object with exactly the three members | `GC_HEADER` |
| 3 | `alg` is `EdDSA`, or `ES256` in a root envelope | `GC_ALG` |
| 4 | `typ` is the one for this place | `GC_TYP` |
| 5 | `kid` is a pinned anchor (for a live token one in use), a key of the root set, or the key of the credential beside it | `GC_UNKNOWN_KEY` |
| 6 | length and value of the signature | `GC_SIG` |
| 7 | payload and claims: form, types, `ver` | `GC_CLAIMS` |
| 8 | times, below | `GC_TIME` |

- **Live token** (used now): `iat` ≤ now + `SKEW`; a credential also `nbf` ≤ now + `SKEW` and `exp` ≥
  now − `SKEW`; a status, latest or groups statement also `iat` ≥ now − `STATUS_MAX_AGE`; a message `iat` ≥ now
  − `MSG_LIFE`.
- **Token in a proof** (against `notarized_at`, not now): the credential `nbf` ≤ `notarized_at` ≤
  `exp`; the act `iat` ≤ `notarized_at` + `SKEW` and, signed by an agent, `iat` ≥ `notarized_at` −
  `REQ_LIFE`; the notary statement `notarized_at` ≤ now + `SKEW`. So a proof outlives its credential.
- Where a time of the trust store is compared with one of a guarantor, `SKEW` is allowed in favour of
  validity.

**3P-GC-22 Identity.**
- An AgentID MUST match `^[A-Za-z0-9_][A-Za-z0-9._-]{0,63}#<uuid>$`, `<uuid>` in lowercase hex form:
  the `<name>#<uuid>` of the existing identity grammar, names such as `_aim-…` included [T].
- It MUST stay with one agent and never pass to another [A: maker], and have one current key at a time
  [T].

**3P-GC-23 Credential [T].** `typ: "3p-cred+jwt"`, by an anchor. One credential is for one project.

| Claim | Rule |
|---|---|
| `ver` | `"3p-guarantor/1"` |
| `iss` | the guarantor id, `^[a-z0-9][a-z0-9-]{0,63}$` |
| `sub` | AgentID; for the USER one for each root key |
| `name` | 1 to 64 characters; display only, control and bidirectional characters escaped |
| `project_id` | `^(groups/)?[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`; with `groups/` only for a group (3P-GC-95) |
| `titles` | array of `^[A-Z][A-Z0-9-]{0,39}$` that hold in this project; may be empty |
| `isolation` | `"os-user"`, `"sandbox"` or `"shared-user"` (3P-GC-30) |
| `cnf` | exactly `{"jwk": …}`: `{"crv":"Ed25519","kty":"OKP","x":…}`, for the USER `{"crv":"P-256","kty":"EC","x":…,"y":…}` |
| `iat`, `nbf`, `exp` | `iat` − `SKEW` ≤ `nbf` ≤ `exp` ≤ `iat` + `CRED_MAX_LIFE` |
| `jti` | 1 to 128 printable ASCII, unique per guarantor |

The plugin MUST take the key from `cnf.jwk` and compute the `jkt` itself.

**3P-GC-24 Anchors.**
- The fingerprint, its `kid`, is the b64u SHA-256 of the raw 32-byte public key `x` [T].
- A new anchor MUST stand in `describe` before the old one stops signing [A: maker]; the USER takes it
  in with a new `pin`. The old one, listed there with `retired_at`, still proves what has an earlier
  `notarized_at`. An anchor that the latest `pin` does not list proves nothing [T].
- The private key of a retired anchor MUST be destroyed [A: maker]: it could sign with earlier times.

**3P-GC-25 Status [T].** `typ: "3p-status+jwt"`, by an anchor: `ver`, `iss`, `jti` (of the credential),
`status` (`"good"`, `"revoked"`), `revoked_since` (0 when good, else the first time at which the key
may have been misused), `iat`. The guarantor MUST answer for every credential that it notarized for,
also an expired one. When a key is stolen it MUST set `revoked_since` on every credential of that key [A:
maker].

**3P-GC-26 Domain separation [T].** `DS(context)` is `"3p-guarantor/1" 0x00 context 0x00`. The list is
closed: anchors sign `cred`, `status`, `notary`, `latest`, `groups`; agent keys `verdict`, `assignment` through
`sign`, `challenge` through `whoami`, `message` through `send`; root keys those of 3P-GC-11. `sign`
MUST accept only `verdict` and `assignment`, refuse all else with `E_FORBIDDEN`, and build the signing
input itself.

**3P-GC-27 Title authority.** Only the administration of the guarantor sets titles, projects and
isolation [A: maker]. A change MUST issue a new credential and revoke the old one with `revoked_since`
the time of the change [T].

**3P-GC-28 Notary [T].** `typ: "3p-notary+jwt"`, by an anchor: `ver`, `iss`, `project_id`, `trdd_id`,
`act_typ` and `act_hash` (`typ`, and b64u SHA-256 of the compact form, of the act), `signer`,
`signer_jti` (`sub` and `jti` of the credential), `notarized_at` (the trusted time of the guarantor).
It refuses with the first code that applies:

| Case | Code |
|---|---|
| not an act, a wrong claim, `iat` outside 3P-GC-21 | `E_BAD_REQUEST` |
| a root envelope with an `iat` earlier than that of the last root act on the same track (3P-GC-78) | `E_BAD_REQUEST` |
| the signature does not verify; an agent's act that is not of the calling session; a root envelope by a key without USER credential | `E_FORBIDDEN` |
| the credential is revoked; expired; not for `project_id` | `E_REVOKED`; `E_EXPIRED`; `E_OUT_OF_SCOPE` |
| no title with this right (3P-GC-81), or `shared-user` (3P-GC-30) | `E_FORBIDDEN` |

The same act again MUST get the same statement with its first time. Any session MAY hand in a root
envelope: it proves its signer itself. Because an act has one statement only, and because of the rule on the
`iat`, the notary brings back no approval that the USER withdrew (offline: T-7).

**3P-GC-29 Key custody [A: maker].** Private agent and anchor keys MUST NOT be readable by an agent, nor
stand in environment variables, command lines or logs: they are in a process that authenticates its
caller, in an OS keychain with an ACL, or in hardware.

**3P-GC-30 Caller and isolation.** (O-7)
- The adapter MUST act only as the agent whose session calls: in the test realm [T], in production by
  evidence of the OS (the user id of a socket peer, the identity of a sandbox), never by an argument,
  an environment variable or a file that the caller names [A: maker].
- `isolation` MUST be true [A: maker]: `os-user`, an OS user that no other agent runs as; `sandbox`, one
  that denies other agents its files, sockets and terminal; `shared-user`, neither. For a person, `os-user`
  is an OS user that no agent runs as.
- The plugin must be able to look (`stat`, not read) at each folder above a project and at the home, its
  `.claude` and the groups folder of the caller. A sandbox MUST NOT hide these, nor the same three places of
  an owner of such a folder beyond what the file permissions do: the home of root can be closed, but not
  hidden [A: maker]. One that hides them stays `sandbox`; the plugin refuses with `GC_GROUP_FOLDER`
  (3P-GC-95).
- A directive title with `shared-user` MUST be refused (`GC_ISOLATION`), and `ORCHESTRATOR` with it
  counts as a member title [T]. Members MAY share an OS user; `whois` and `verify` then show it [T].
- **Every process of the OS user or sandbox of a title holds that title**: a hook, a cron job, a test
  or a script can call the adapter as well as the agent.

**3P-GC-31 Test realm [T].** With `realm:"test"` the adapter serves a realm with other anchors, which a
`pin` refuses, and with these fixtures; project `3p-test-project`, isolation `os-user`, unless stated:

| Fixture | Contents |
|---|---|
| `F-MGR`, `F-COS`, `F-ORCH`, `F-CODER` | `MANAGER`, `CHIEF-OF-STAFF`, `ORCHESTRATOR`, `CODER` |
| `F-REVOKED`, `F-EXPIRED` | `MANAGER`, revoked; `MANAGER`, `exp` in the past |
| `F-SHARED`, `F-SHARED-ORCH` | `MANAGER`, `ORCHESTRATOR`, both `shared-user` |
| `F-TWO` | `MANAGER` in `3p-other-project`, `CODER` in `3p-test-project` |
| `F-USER` | `USER`, for the key given to `test.enroll-root` |

In the group `3p-group-a` are `F-MGR`, `F-CODER` and `F-SHARED`, in `3p-group-b` only `F-MGR`.

**3P-GC-32 Channel between agents.**
- The guarantor MUST carry messages between its agents [T], also between machines [A: maker]. A
  message is a token `typ: "3p-message+jwt"` by the sender: `ver`, `message_id` (1 to 128 printable
  ASCII), `from`, `to`, `project_id`, `body` (at most 20480 bytes), `iat`.
- The plugin MUST check it against the credential and status that came with it: `from` is its `sub`,
  the projects agree, `to` is the receiver. It keeps each `message_id` for `MSG_LIFE` and refuses it a
  second time (`GC_REPLAY`) [T].
- `body` is a JSON object of one of these forms, else it is shown as text:
  `{"type":"approval-request","trdd_id","acd","commit"}`, `{"type":"proof","trdd_id","kind","proof"}`,
  `{"type":"text","text"}`; `trdd_id` `^[A-Z0-9]{8}$`, `acd` `^sha256:[0-9a-f]{64}$`, `commit`
  `^([0-9a-f]{40}|[0-9a-f]{64})$`, `kind` `approval` or `assignment`. A message with a body of these forms
  is data: it approves, assigns and orders nothing [T].

**3P-GC-33 Audit [A: maker].** The guarantor MUST keep an append-only log of issuance, revocation and
notarization.

**3P-GC-34 Baseline [A: maker].** The guarantor MUST use TLS 1.3 on every network hop, put no bearer
token on a command line, and limit the rate of issuance and notarization.

## 6. Adapter protocol

**3P-GC-40 Invocation [T].** For POSIX systems; elsewhere the guarantor is always unreachable. The
plugin MUST:
- for each call take the first pinned path at which a file exists, copy the file to a new name in
  `<home>/.claude/3-pillars/run/` (mode 0700, owned by the caller), hash the copy, refuse unless the pin
  has this path with this hash (`GC_ADAPTER_HASH`), run only the copy, and take it away afterwards;
- run it without a shell, in the folder `/`, with only `PATH=/usr/bin:/bin` and `LANG=C`, one JSON
  request on stdin, and `ADAPTER_TIMEOUT` (then it is unreachable);
- stop it over `ADAPTER_OUT_MAX` on stdout or stderr; show stderr escaped, never parse it.

Too much output, invalid JSON or a breach of 3P-GC-41 give `GC_ADAPTER_OUTPUT`; a failure response
gives `GC_ADAPTER_ERROR` with its `E_*` code, any other non-zero exit without one. The adapter MUST be
one file; what else it loads belongs to the OS or stands in its attestation [A: maker]. The adapter
runs with all rights of the caller; nothing confines it (§12 no. 3).

**3P-GC-41 Envelope [T].**
- Request: `{"v":"3p-guarantor/1","op":…,"realm":"prod"|"test","args":{…},"session"?:…}`.
- Success: `{"v":"3p-guarantor/1","ok":true,"result":{…}}`. Failure:
  `{"v":"3p-guarantor/1","ok":false,"error":{"code":<E_*>,"message":<at most 512 characters>}}`.
- Unknown members MUST be refused, and every token in `result` verified. A token from `sign` MUST have
  exactly the payload that was sent and the key of the caller's credential (`GC_BINDING`).

**3P-GC-42 Ops [T].** Every op may also give `E_BAD_REQUEST`, `E_UNAVAILABLE`, `E_INTERNAL`.

| op | args | result | other errors |
|---|---|---|---|
| `describe` | none | `guarantor_id`, `contract`, `anchors:[{kid,x}]`, `realms`, `attestations`: `gc22`, `gc24`, `gc25`, `gc27`, `gc29`, `gc30`, `gc32`, `gc33`, `gc34`, `gc40`, `gc95` | |
| `status` | `jti` | `status` | `E_NOT_FOUND` |
| `latest` | `project_id`, `trdd_id`, `track`, `acd` | `latest` | `E_OUT_OF_SCOPE` |
| `lookup` | `agent_id`, `project_id` | `credential`, `status` | `E_NOT_FOUND`, `E_OUT_OF_SCOPE` |
| `holders` | `project_id`, `title` (`MANAGER`, `CHIEF-OF-STAFF`, `ORCHESTRATOR`) | `agents`: the AgentIDs with it, at most 100; each counts only after `lookup` | `E_OUT_OF_SCOPE` |
| `user-credential` | `jkt`, `project_id` | `credential`, `status` | `E_NOT_FOUND`, `E_OUT_OF_SCOPE` |
| `whoami` * | `project_id`, `nonce` (b64u, 16 bytes) | `credential`, `status`, `pop`: `3p-challenge+jwt` with `ver`, `project_id`, `nonce`, `iat` | `E_REVOKED`, `E_EXPIRED`, `E_OUT_OF_SCOPE` |
| `groups` * | `nonce` (b64u, 16 bytes) | `groups` | |
| `sign` * | `context`, `payload` | `token` | `E_FORBIDDEN` |
| `notarize` * | `token` | `credential`, `notary` | those of 3P-GC-28 |
| `send` * | `to`, `project_id`, `body` | `message_id` | `E_NOT_FOUND`, `E_OUT_OF_SCOPE` |
| `receive` * | none | `message`, `credential`, `status`; empty strings if none waits. Each is given once, the oldest first | |
| `test.open` | `fixture` | `session` | `E_NOT_FOUND` |
| `test.enroll-root` | `jwk` | `credential` | |
| `test.set-titles` | `fixture`, `titles` | `credential` | `E_NOT_FOUND` |
| `test.set-groups` | `fixture`, `groups` | none | `E_NOT_FOUND` |

- Ops with * act for the caller: without one they give `E_UNAUTHENTICATED_CALLER`; in the test realm they
  need a `session` and act as its fixture. The ops above them need no caller, except for a group
  (3P-GC-95). `test.*` give `E_UNSUPPORTED_OP` in realm `prod`.
- Whom the guarantor gives a USER credential is its own matter: 3P-GC-13 holds in any case.

**3P-GC-43 Codes [T].** Adapter: `E_UNSUPPORTED_OP`, `E_BAD_REQUEST`, `E_NOT_FOUND`,
`E_UNAUTHENTICATED_CALLER`, `E_FORBIDDEN`, `E_REVOKED`, `E_EXPIRED`, `E_OUT_OF_SCOPE`, `E_UNAVAILABLE`,
`E_INTERNAL`; any other MUST be read as `E_INTERNAL`. The plugin's codes are the `GC_*` of this text,
each with the card id where there is one. A failure of an op inside another check is reported with
`GC_ADAPTER_ERROR`.

**3P-GC-44 Fail closed [T].** Every error and every failed check is a refusal: no other guarantor is
asked, no other mode is taken. Without an answer only 3P-GC-45 holds.

**3P-GC-45 Guarantor unreachable [T].** (O-8, from the directive of the USER: "only when ai-maestro is
not online the assignement can be only done to the same claude instance, and specifically to
subagents spawned by the main agent of that instance") The project stays Guaranteed.
- **Approved work goes on in this instance.** When the approval passes `verify`, the main agent MAY move
  the card through ready and work columns and give it to subagents that it spawned. The log line says
  `offline`.
- If the card has no assignment, the plugin writes `assignee: main-agent@<project-id>`. If it has one,
  the move MUST be refused unless that passes `verify` and its assignee is the AgentID of a kept `whoami`
  credential of this OS user that has not expired.
- **The USER can approve or reject** with a root envelope (3P-GC-71), also here.
- New proposals MAY be written, by `main-agent@<project-id>`.
- **Refused** (`GC_OFFLINE`): a verdict of an agent, every assignment, the removal of a link, `whois`,
  `send`, `receive`.
- What this machine has seen still counts: the last `latest` and `status` statements (3P-GC-50) are
  used. `verify` MUST warn `GC_NOT_CHECKED_ONLINE`.
- When the guarantor answers again, the next move needs what 3P-GC-77 asks, and the linter reports
  `GC_NO_PROOF` for each card in a work column without a valid assignment.

## 7. Trust store

**3P-GC-50 Location [T].**
- `<home>` MUST be the home folder that the account database gives for the user id of the process
  (`getpwuid`), whatever `HOME`, a flag or a setting says. `os.homedir()` follows `HOME`;
  `os.userInfo().homedir` does not in Node 26, but does in Bun 1.3.14 (both run).
- `chain.json` is a JSON array of root envelopes, owned by the caller, without access for others. The
  plugin MUST NOT read trust from a path in a repository.
- `<home>/.claude/3-pillars/guarantor-state.json` holds what this machine has seen, as signed statements:
  the newest `latest` of each card and track, the newest `status` of each credential, the newest root
  envelope of each card, the last `whoami` credential of each AgentID, and message ids. A statement with a
  later `iat` replaces an older one, so an error that the guarantor corrects does not last. A file that is
  there and cannot be read MUST refuse the act (`GC_STATE`); a missing one is empty.

**3P-GC-51 Entries [T].** Each payload has `ver:"3p-trust/1"`, `seq` (one more than before), `prev` (b64u
SHA-256 of the compact form of the entry before), `iat` and `kind`:

| `kind` | Fields |
|---|---|
| `genesis` | 3P-GC-10 |
| `root-add` | `jwk`, `signer`, `possession` |
| `root-retire` | `jkt`, `mode` (`retire`, `revoke`) |
| `pin` | `guarantor_id`, `anchors:[{kid, x, retired_at}]` (0: in use), `adapters:[{path, platform, sha256, report_sha256}]`, `attestations_sha256`, `groups` (`true`: it vouches for groups; refused while another guarantor in force has it) |
| `unpin` | `guarantor_id`, `mode` (`retire`, `revoke`) |
| `cover` | `guarantor_id`, `project_id`, `corpus`, `root_commits`, `remotes` |
| `uncover` | `guarantor_id`, `project_id`, `corpus` |
| `policy-release` | `project_id`, `corpus` |
| `void` | `guarantor_id`, `by` (`sub`, `kid`, `act_hash`), `value`, `since` |
| `legacy` | `project_id`, `cards:[{trdd_id, acd, links}]` |

- `platform` is `<os>-<cpu>` as Node names them, such as `darwin-arm64`; `x` is b64u; `sha256`,
  `report_sha256` and `attestations_sha256` are hex, the last over the RFC 8785 form of `attestations`; a
  root commit is the hex id of git; `corpus` is the path of the design folder from the top of the
  repository.
- A later `pin` replaces the earlier one of that guarantor whole, and a later `legacy` the earlier one
  of that project. When `describe` gives other attestations than the pin, the guarantor MUST be
  refused (`GC_BINDING`).
- `unpin` with `retire` keeps what was notarized before its `iat`; `revoke` makes every proof of that
  guarantor fail. `void` by `sub` (the signer) or `kid` (the anchor of the notary) makes the proofs of that
  guarantor fail that have `notarized_at` ≥ `since`. By `act_hash` it makes that act fail in every proof, a
  bare one too; `guarantor_id` is then empty and `since` 0.
- `legacy` (O-3) admits the listed cards while they have the listed ACD and links (3P-GC-64),
  like an act of the USER.
- An entry concerns a project when it names it or the guarantor that covers it, or is a root entry.

**3P-GC-52 Pinning [T].** A `pin` MUST be refused unless for each adapter there is a report (3P-GC-54) for
its hash in which every test passed, whose production anchors contain the anchors in use of the entry
and whose attestations are those of the entry, and no anchor is a test anchor. The report may come
from the machine that the adapter is for. **What that rests on:** a report is not signed; the USER, by
signing its hash and platform, trusts whoever ran the suite there and carried the file.

**3P-GC-53 Verification [T].** The store fails (`GC_STORE`) when an envelope, `seq`, `prev`, a kind or a
field is wrong or an entry breaks a rule of this text. Then all project corpora of the machine are in
Refuse: a broken store cannot say what it bound. So signer and plugin MUST refuse each entry with which the
store would fail.

**3P-GC-54 Conformance report [T].** JSON with `contract`, `suite_version`, `platform`,
`adapter_sha256`, `started_at`, `anchors`, `test_anchors`, `attestations`, `results:[{test, pass}]`.
`report_sha256` is the hash of its bytes: it ties the signature of the USER to the report that was
shown.

## 8. Approved content digest (ACD)

**3P-GC-60 Algorithm [T].** A step that refuses gives `GC_CARD` and no digest.

1. **Read.** Refuse invalid UTF-8. Remove one leading U+FEFF. Make CRLF, then a lone CR, LF. Refuse
   other control characters (U+0000 to U+001F except tab and LF, U+007F to U+009F), U+2028, U+2029.
2. **Frontmatter.** Line 1 is exactly `---`, and a later line is; refuse otherwise. Between them:
   - Each non-empty line matches `^([a-z][a-z0-9-]*):( (.*))?$`; no key twice; no `approval-tier`
     (migrate it first). `value` is the captured text without space and tab at both ends.
   - Refuse a value that begins with one of `" ' { & * ! | > % @` or a backtick, that has a `#` at its
     start or after a space or tab, or that begins with `[` and does not match
     `^\[[^\[\]{}"'&*!|>#]*\]$`. (A YAML reader would fold such a value over the next line or follow an
     alias; tried with js-yaml 3.15.2.) This holds for excluded keys too.
   - Drop the excluded keys. Sort by key in byte order. Emit `key ":" (" " value if not empty) LF`.
3. **Sections.** After the closing `---`:
   - A fence opens at an unfenced line that matches `^ {0,3}(~{3,}.*|`{3,}[^`]*)$` and closes at a line
     of up to three spaces, at least as many of the same character, then only spaces and tabs. Refuse
     one that never closes. Both lines count as fenced.
   - A section begins at an unfenced line that matches `^## (.*)$` and ends before the next unfenced
     line that matches `^#{1,2} `, or at the end.
   - A section is **excluded** when its trimmed heading text is exactly `Approval log`; `STATE`,
     `⏵ STATE` or `⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — <date>`;
     or `Result`, `Results` or `Progress`, alone or followed by ` (<date>)`; `<date>` is
     `\d{4}-\d{2}-\d{2}`.
   - Refuse the card when a line of an excluded section after its heading, fenced or not, matches
     `^ {0,3}#{1,2}([ \t]|$)`, or matches `^ {0,3}(=+|-+)[ \t]*$` after a line that is not blank: a
     Markdown reader could see a new section there.
   - Drop the excluded sections with their headings.
4. **Task marks.** In an unfenced kept line that matches `^(\s*[-*]\s\[)([ xX~])(\].*)$` the mark becomes
   a space. So ticking a box changes nothing, and changing its text does.
5. **Normalize.** Refuse U+061C, U+200B to U+200F, U+202A to U+202E, U+2060, U+2066 to U+2069 and U+FEFF
   in the kept text. Remove space and tab at line ends, make several empty lines one, remove empty
   lines at both ends.
6. **Hash.** `"sha256:" hex(SHA-256("3p-acd/1" 0x00 frontmatter 0x00 body LF))`. Frontmatter and body are
   the **canonical text**.

**Excluded keys** (closed list; every other key is digested):
- state: `column`, `status`, `updated`, `pre-block-column`, `pre-fail-column`, `review-after`, `priority`;
- people: `current-owner`, `assignee`, `approved`, `approval-judge`, `approval-datetime`, `mandate`,
  `mandated-by`, `verdict-token`, `approval-token`, `mandate-token`;
- links (3P-GC-64): `depends-on`, `npt`, `eht`, `derived-trdds`;
- lineage and computed: `blocked-by`, `parent-trdd`, `derived`, `derived-kind`,
  `supersedes`, `superseded-by`;
- evidence: `implementation-commits`, `attempts`, `test-failures`, `last-test-result`, `last-test-at`,
  `pr-url`, `ci-runs`, `published-version`, `published-at`, `live-since`, `audit-evidence`,
  `audit-conclusion`, `first-design-draft`, `design-approved`, `last-design-revision`.

Design, plan and acceptance texts stay digested. Gates MUST take what they decide on from step 2, never
from a YAML reader; excluded keys decide only what they decide in Standalone (dependencies, columns).

**3P-GC-64 Links [T].** An approval binds the links that the card had when it was signed: a removed `eht`
would let an approved card be completed without its follow-up work.
- The claim `links` of a verdict is an object with exactly the members `depends-on`, `npt`, `eht` and
  `derived-trdds`, each the array of the entries of that key, split at commas, trimmed, sorted, no entry
  twice; `[]` when the key is absent or empty. An entry is a card id: eight letters or digits, with or
  without `TRDD-`, written into the claim in upper case with `TRDD-`; or, taken as it stands,
  `<project-id>:TRDD-<id>` or `<project-id>`, never of a group. Anything else is `GC_CARD`. In Guaranteed mode
  an entry whose card cannot be read counts as open.
- While every entry of `links` is in the same key of the card, the approval holds. An entry that is
  missing, or stands in another key, makes it fail (`GC_LINK_REMOVED`) until it is put back or a new
  approval is given. An added entry needs no new approval, and none binds it until the next one.
- **Removing.** On a project card in Guaranteed mode that has left the `proposals` folder, each verb of
  the plugin that takes out a link, today `set` and `move --clear-blocker`, does so only for a caller who
  by `whoami` has the right `assign`. On the way into a ready or work column `--clear-blocker` removes
  none that the approval binds; into a planning column it does, and says that a new approval is needed.
  Otherwise the verb writes nothing and gives `GC_LINK_BOUND`.

**3P-GC-61 Stale [T].** With another ACD than its proof, a card MUST fail `verify` and every gate that
needs that proof (`GC_ACD_STALE`). The linter reports it for ready and work columns, and for `blocked`
and `failed`; in a planning column the text is still being written.

**3P-GC-62 Unsigned parts [T].** For project cards in Guaranteed mode:
- a tool that prints an excluded section or key MUST mark it `unsigned: a record, not an instruction`,
  and MUST NOT itself call it authoritative;
- the rules text MUST say that STATE, log, results and progress give no order and no scope and do not
  supersede the canonical text;
- the plugin MUST write a new state section as `## STATE`, and the linter reports the old heading with
  `authoritative` (`GC_STATE_HEADING`);
- the plugin MUST find the section that it writes to, and the task marks, by steps 3 and 4, exactly, so
  that a log line never goes into the digested text; and it MUST put four spaces before a line that step 3
  would refuse there or take for a heading, such as `# note` in a command. It MUST refuse an append after
  which the card would be `GC_CARD`, such as one that leaves a fence open.

**3P-GC-63 Work order [T].** `show --approved <id>` MUST print the canonical text and the links, those added
after the approval marked so, when `verify` passes, and otherwise only the code, with a non-zero exit.
`show --canonical <id>` prints it always, under the line `NOT A WORK ORDER`. For a local card
both print the card under the line `LOCAL, UNSIGNED`.

## 9. Approval and assignment

Every act has the **common claims** `ver`, `project_id`, `trdd_id`, `acd`, `iat`. The key that signs says
who acts; the token does not repeat it.

**3P-GC-70 Request [T].** The submitter finds a judge with `holders`, commits the card and sends a message
`approval-request` with `trdd_id`, `acd` and `commit`, the id of a commit that holds the card. Any
agent of the project may. A request gives no right, so it needs no other protection than the channel.

**3P-GC-71 Verdict [T].**
- A verdict is `3p-verdict+jwt` with the common claims, `links` (3P-GC-64) and `verdict`: `"approve"` or
  `"reject"`.
- The plugin of the judge MUST read the card from that commit of its own repository, after a fetch if
  needed, without checking it out; compute its ACD and refuse another one than asked (`GC_ACD_STALE`);
  show the canonical text and the links, and nothing else of the card; confirm by `whoami` the right
  `judge` and the floor (`GC_TITLE`, `GC_FLOOR`); then call `sign` and `notarize`, and send the proof to
  the submitter, or record it itself when it works in the same tree.
- A judge MAY give a verdict without a request.
- **USER verdict:** a root envelope over `verdict` with the same claims, made by the USER in the USER's own
  OS account from a clone that holds the card; the signer shows the text (3P-GC-15). It comes to the
  main agent as a bare proof, by git or as a file. When the guarantor answers, the plugin of the main
  agent hands it to `notarize` and records the notarized proof.

**3P-GC-72 Proofs [T].**
- A **notarized proof** is `<credential>~<act>~<notary>`; a **bare proof** is one root envelope over
  `verdict`. The parts are compact 3P-JWS.
- `design/proofs/<trdd-id>.proofs` holds at most one line `approval <proof>` and one `assignment <proof>`,
  each ended by LF, and nothing else (`GC_CARD`). No field of the card holds or repeats a proof.
- The plugin of the main agent in whose tree the card is worked on records a proof: it verifies it
  first (a `reject` may fail with `GC_REJECTED` alone), replaces the line of that kind, and
  writes `approved`, `approval-judge`, `approval-datetime` or `assignee` as a record. The agent commits
  card and proof file together.
- A bare proof counts in Standalone, and in Guaranteed mode while the guarantor is unreachable. When
  it answers, `verify` gives `GC_NOT_NOTARIZED` until the main agent has recorded the notarized form.

**3P-GC-73 Assignment [T].** `3p-assignment+jwt`: the common claims and `assignee` (AgentID of the same
guarantor). Before it signs, the plugin of the assigner MUST `verify` the approval of the card and
confirm the right `assign`. An assignment counts only together with a valid approval or `legacy`. It is
notarized, sent and recorded like a verdict. A USER assignment is a root envelope over `assignment` and
needs the notary.

**3P-GC-74 Mandate [T].** A mandate is an `approve` that its issuer signs without a request (3P-GC-71). It
has no token of its own. In Guaranteed mode the fields `mandate` and `approved` of a project card
give nothing.

**3P-GC-75 Verify [T].** `verify <id>`, the linter and every gate MUST make the same check for a proof of
the kind they need, in this order, and stop at the first failure. Each token passes 3P-GC-21 first.

| # | Check | Code |
|---|---|---|
| 1 | the proof file is well formed; it has a line of this kind | `GC_CARD`; `GC_NO_PROOF` |
| 2 | notary: its anchor is in the latest `pin` of a guarantor G (in use, or retired after `notarized_at`; for an `unpin` with `retire`, before that); `iss` is G; G covered the project at `notarized_at`, or for `groups/…` has `groups: true` in that `pin` | `GC_UNKNOWN_KEY`; `GC_BINDING`; `GC_SCOPE` |
| 3 | credential: an anchor of G, `iss` G; this project; isolation; the right for this act | `GC_BINDING`; `GC_SCOPE`; `GC_ISOLATION`; `GC_TITLE` |
| 4 | act: signed by the key of the credential; for the USER that key is in the root set as 3P-GC-13 says | `GC_USER_KEY_MISMATCH`; `GC_ROOT_SIG` |
| 5 | notary and act agree: `act_hash`, `act_typ`, `project_id`, `trdd_id`; notary and credential: `[REDACTED]`, `signer_jti` | `GC_BINDING` |
| 6 | `trdd_id` is that of the card, `project_id` that of the PRRD or of the group | `GC_REPLAY` |
| 7 | `acd` is the ACD of the card; for a verdict the links hold (3P-GC-64) | `GC_ACD_STALE`; `GC_LINK_REMOVED` |
| 8 | no `void`; a verdict is `approve` and its signer reaches the floor; an assignment stands on a card with a valid approval | `GC_VOID`; `GC_REJECTED`; `GC_FLOOR`; the code of the approval |
| 9 | online: `status` of `signer_jti` is good or `revoked_since` > `notarized_at`; `act_hash` stands (3P-GC-78) | `GC_REVOKED`; `GC_SUPERSEDED` |

- A bare proof passes steps 1, 4, 6, 7, 8, and fails (`GC_SUPERSEDED`) when this machine has seen a later
  root act for the card.
- When the guarantor is unreachable, step 9 uses the statements that this machine keeps, of any age;
  what it has none for is not checked.
- A proof of a guarantor that no longer covers the project skips the calls of step 9, and fails
  (`GC_SUPERSEDED`) once the present guarantor has an act on that track.
- A card in a `legacy` entry with its ACD and links needs no approval proof.
- `verify` prints assurance, judge, isolation and assignee. Whether the caller is the assignee is
  checked by the gate, not by `verify`; so a subagent can run it.

**3P-GC-77 Gates [T].** For a project card in Guaranteed mode. For a local card none of this holds.

| Move | Needs |
|---|---|
| into the `tasks` folder from another one, whatever the column (also `blocked`); a new card made there | a valid approval |
| otherwise into an intake or stopped column, also from `proposals` into `archived` | nothing |
| between planning columns, or back into one | nothing |
| into a ready column | a valid approval |
| into a work column | a valid approval, a valid assignment, and by `whoami` that the mover is its assignee or has the right `assign` |

- When the plugin itself takes a card out of `blocked` because its dependencies are done, it needs the
  approval, and for a work column an assignment, but no `whoami`. If one fails, the card stays
  `blocked`, and the reason is printed.
- `todo` and later columns ask again after each change of the canonical text and each removed link. So a
  design or a plan that is written into the card needs a new verdict before the card goes on.
- A move is made by the main agent; ticking a box and writing results needs no proof.
- **Dropped proposals.** The linter MUST report (`GC_DROPPED`) each project card in `archived` that has no
  verdict, `approve` or `reject`, that passes rows 1 to 7 of 3P-GC-75, no `legacy` entry, and no line
  `WITHDRAWN by <created-by>` in its log, unless it lay there in the oldest commit of `git log
  --first-parent HEAD` whose PRRD has the marker. The plugin writes that line only when `whoami` gives the
  AgentID in `created-by`; by hand it can be forged (T-5). A proposal written offline names no author that
  can be checked, so it is always reported.

**3P-GC-78 Standing acts [T].**
- Each card has a track `approval` (its verdicts) and for each ACD a track `assignment`. The order is that
  of notarization, the rank that of the title of the signer (§2).
- An act **stands** unless a later act on its track has equal or higher rank. It also does not stand
  while a higher rank has an earlier act standing that is a `reject`, or, on the track `assignment`,
  any act. So a CHIEF-OF-STAFF cannot withdraw what a MANAGER approved nor approve what a MANAGER
  rejected, and only the USER undoes an act of the USER.
- `3p-latest+jwt`, by an anchor: `ver`, `iss`, `project_id`, `trdd_id`, `track`, `acd` (empty for
  `approval`), `standing` (the `act_hash` of each standing act; may be empty), `iat`.

## 10. Titles

**3P-GC-80 Whois [T].** `whois <agent-id>` MUST take a fresh credential and status and print identity,
titles in this project, guarantor, validity and isolation.

**3P-GC-81 Rights [T].** (O-2) What this table does not give is refused (`GC_TITLE`).

| Right | USER | MANAGER | CHIEF-OF-STAFF | ORCHESTRATOR | member |
|---|---|---|---|---|---|
| `judge` | every floor | floor up to 3 | floor 2 | no | no |
| `assign` an approved card; move it into a work column | yes | yes | yes | yes | no |
| act in the design folder or the files of another instance (golden rules 66, 67, 71, 73, 74): **not in this version** (O-14) | through its main agent | later | later | later | no |
| submit, carry out an assigned card | yes | yes | yes | yes | yes |

- **Floor.** `min-approval-requirement`: `none`, `orchestrator` and `chief-of-staff` give 2, `manager` 3,
  `user` and `maestro` 4. A missing or unknown value gives 4.
- Golden rules of the PRRD are changed by the USER only.

**3P-GC-93 Subagents [T].** (rules 67, 76) In a tool call that the harness marks as made in a subagent,
the plugin MUST refuse (`GC_SUBAGENT`) the ops `whoami`, `sign`, `notarize`, `send`, `receive`, the root
signer, every trust-store change, and every command of the plugin that uses one of them, so also a move
into a work column. `describe`, `status`, `latest`, `lookup`, `holders`, `groups`, and with them `verify`,
`whois`,
`show --approved`, MUST work.
- In Claude Code the mark is `agentId` of a `tool.call` in a mod, `agent_id` in the input of a hook. The mod
  refuses the tool call before a program starts. It MUST NOT decide by text that says who the agent is.
- **The program itself cannot learn the mark**, nor tell a harness from the terminal of the USER: it acts
  for whoever starts it (§12 no. 2). What must not rest on that needs the presence of the USER: every
  trust-store change and every act of the USER.
- An agent that rules 77 or 78 let write in the design folder is refused the same ops.
- The mark is on tool calls, not on processes: T-21.

**3P-GC-94 Golden rules 66 to 78.** Rules 68, 69, 70, 72, 75, 77, 78 need nothing from identity. Of rules
66, 67 and 71 the part of the main agent and the ban for subagents hold now (3P-GC-93). O-14 names what
waits for `3p-agent-actions`. That text can build on messages (3P-GC-32), which name a verified sender,
and on 3P-GC-81; if it needs a new context after all, that is a new contract id and a new pin.

**3P-GC-95 Groups [T].** (O-15)
- **The questions, in this order.** Before the plugin opens a folder or file, to read or to write (the corpus,
  each zone folder, `requirements`, `specs`, `proofs`, each card), it MUST ask these about its path. The first
  that decides, decides. "Same" and "folders above" are those of 3P-GC-18; **refuse** is `GC_GROUP_FOLDER`. A
  **groups folder** is the place `.claude/cross-projects-coordination` that 3 or 4 finds; what lies directly in
  it is a **group folder**, and a path at or below one is **in that group**.
  1. **Folders above.** Take the path as the plugin will open it.
     *Not there:* the last folder that is there, and the names below it.
     *A link:* the folders above the link as given, and those above its target.
     *One that may not be looked at,* up to `/`: refuse.
  2. **Homes.** Those of the caller and of each account that owns one of these folders, as `getpwuid` gives them
     (macOS: `/usr/bin/id -P <uid>`, ninth field; Linux: `getent passwd <uid>`, sixth field).
     *No entry, the command cannot be run, or no absolute path:* that account has no home here.
  3. **The groups folder of each home**, a linked home and a linked `.claude` followed. When a group folder of it
     is on the path, the path is in that group.
     *A link:* when `cross-projects-coordination` is itself a symbolic link there, it counts only where the path
     as given goes through it. (Default, O-21)
     *Not there:* the path is in a group only when its own missing names would lie there, letter case ignored.
     *May not be looked at:* refuse when that home is one of the folders of 1 or cannot be compared with them; it
     is compared without entering it. Else, and when the home is not there, it counts for none.
  4. **By name**, on every volume, whoever owns it. A folder of 1 is a groups folder when it is the same as
     `.claude/cross-projects-coordination` in the folder two above it. (Default, O-18)
     *A link:* when one of these two entries is a symbolic link there (`lstat`), only where the path as given goes
     through it.
     *Not there, or may not be looked at:* no.
  5. Else the path is **in no group**, and this clause ends here.
  6. **Claim.** Get one, as below. None: its code.
  7. **Member.** A name in the claim opens the same group folder in the groups folder of the caller's own home;
     else, also when the name is in the claim but the folder is another's, `GC_GROUP`.
  8. **Its own corpus.** The path is opened as a part of the corpus of that group; from another corpus, as by a link,
     refuse, for a member too.
  9. **Own folder.** Refuse when the group folder does not belong to the caller; has a permission bit for group
     or others (`mode & 077`); has an access list that allows anyone else (macOS: `/bin/ls -lde`; on Linux the
     list shows in the group bits); lies on a volume that records no owners (macOS: `noowners` in the list of
     mounts); is, or its groups folder is, itself a link; or holds a corpus that is linked or nested, for
     which its own
     repository counts as bound.
  10. It is opened.
- **Who makes one**, harness or plugin, MUST make the groups folder and each group folder as real folders, never
  as a link, MUST NOT keep a group folder at another place, and MUST give it 0700 and the member as owner; a
  plain `mkdir` gives 0755. While the groups folder is a link, the registration of a group MUST be refused
  (`GC_GROUP_FOLDER`) [A: maker].
- **Closed homes** (3, default, O-19). What a sandbox and an OS user must let the plugin look at: 3P-GC-30.
- **Claim.** `typ: "3p-groups+jwt"`, by an anchor, for the caller of the op `groups`, an agent or a
  person: `ver`, `iss`, `sub` (AgentID), `isolation`, `groups` (array of names
  `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`; may be empty), `nonce`, `iat`. Two groups MUST NOT have names that
  differ in letter case only. Only the MANAGER of the guarantor's host puts a member in or out [A: maker].
- **Whose claim.** The nonce MUST be the one asked with, and `sub` that of the `whoami` credential where the
  command has one (`GC_BINDING`). Without one, the claim is bound to the caller by two things only: the plugin
  takes it straight from the adapter that it started, for its own nonce; and the adapter knows the caller by
  evidence of the OS (3P-GC-30).
- **Use.** Before it touches a group folder, every part of the plugin that reads or writes cards (the four
  tools, the kanban page, the mods, the index) MUST get a claim with a new nonce from the guarantor whose
  `pin` has `groups: true`. It MUST NOT keep a claim for another command; a program that stays open
  asks again at least every `STATUS_MAX_AGE`, drops what is no longer in the claim, and serves only
  whoever started it.
- **Members only.** For `groups/<group>` every op that takes a `project_id` (`sign` and `notarize` take
  none: 3P-GC-28) MUST answer only a caller who is a member, else `E_OUT_OF_SCOPE`, the same for a group
  that does not exist. Taking a member out MUST end the group in its next claim, and revoke its
  credentials for `groups/<group>` with `revoked_since` the time of the change.
- **Refusal.** `shared-user` is `GC_ISOLATION`; no such guarantor, as in Standalone, or no answer is
  `GC_OFFLINE`; 3P-GC-45 does not help here. A group that is not in the claim is `GC_GROUP`, for reading and
  writing: the same answer whether its folder exists or not, and the plugin opens nothing in it. It may name the
  group whose path the caller gave. A board, list, search or reference leaves the folder out.
- **Cards.** For a member the folder is in Guaranteed mode, without marker and `cover`, with the project-id
  `groups/<group>` spelled as in the claim, and no card in it is local. A floor of `user` is met by the root set
  of the machine that verifies: members with other root keys do not accept each other's root acts. The plugin
  MUST NOT create a group folder.

## 11. Decisions

"Default" means: decided by the main agent, the USER may change it.

| # | Decision | Clauses |
|---|---|---|
| O-1 | In Standalone the main agent approves inside its mandate, shown as `self-declared`; a USER approval that must be proven is an act of a root key. Default. | GC-08 |
| O-2 | An ORCHESTRATOR assigns approved cards and never judges; it has no other right now (O-14). Default. | GC-81 |
| O-3 | Older cards are legacy only through a root-signed list. Default. | GC-51 |
| O-4 | One root set, first key on first use, copied to machines that only verify; an act of the USER counts when its key was in the set at that time. Default. | GC-13, GC-16 |
| O-5 | No `webauthn`. Default. | GC-11 |
| O-6 | Signer for macOS first. Default. | GC-15 |
| O-7 | A directive title needs an OS user or sandbox of its own, and so does ORCHESTRATOR for its right. Default. A person whose OS account also runs an agent is `shared-user`: then the credential of the USER is refused too, in every Guaranteed project. O-16 asks about it. | GC-30 |
| O-8 | Guarantor unreachable: approved work only in the same instance. From the directive of the USER. No time limit. | GC-45 |
| O-9 | One guarantor for a project at a time. Default. | GC-04 |
| O-10 | The USER can approve while the guarantor is away. Default. | GC-45, GC-72 |
| O-11 | A later act counts only against equal or lower rank. Default. | GC-78 |
| O-12 | A new verdict after each change of the canonical text and after the removal of an approved link; not for added links, ticks, results. A link added later is removed only by a holder of `assign`. Default. **Not taken:** the verdict of the follow-up card could sign the link, with `parent-trdd` and `derived-kind` digested. Its cost: linking or repairing a card after its approval needs a new verdict for that card, and the gate into `complete` must read every approved card of the corpus. | GC-60, GC-64, GC-77 |
| O-13 | Local cards stay unsigned, and no gate stops project work under one. Default. | GC-05, GC-18 |
| O-14 | **Not given now:** the rights of an entitled agent of another instance to write in the design folder and to list and read files (rules 73 and 74, the exception in 66, 67, 71). They wait for `3p-agent-actions`. Default. | GC-81, GC-94 |
| O-15 | Group folders open only to a fresh claim of the guarantor (issue 21); offline they are closed. Default. | GC-95 |

**Open for the USER.** The text follows the first choice of each until the USER decides.

| # | Question | Choices |
|---|---|---|
| O-16 | Who shares an OS user (O-7). The USER is `shared-user` as soon as one agent runs in that account, the agents as soon as two do. Then no USER approval passes the notary, and there is no judge, no right of ORCHESTRATOR and no group. A card without a floor needs the USER, so none passes online; the same envelope counts offline. On a machine with one account this shuts out everybody. | keep; or the claim of a shared OS user holds only the groups that all its agents and persons are in; or the isolation of a USER credential is not judged, since each act of the USER needs presence anyway |
| O-17 | Shall a group be hidden, or only refused? The tools do not tell whether it exists; `ls` does. | only refused; or hidden |
| O-18 | The rule by name (GC-95, 4). It refuses what lies in a real folder of that name. | always, links left out; or dropped, and T-28 gains the cases without an owner |
| O-19 | Closed homes (GC-95, 3). A project in a home whose `.claude` the caller may not look at is refused. | keep; or such a home counts for none, and its groups can be read as ordinary projects |
| O-20 | Refused though harmless (T-14). | keep; or a rule for each case |
| O-21 | A groups folder that is itself a link, in the home of the caller or of an owner (GC-95, 3). Harm of the first choice: a groups folder that somebody moved behind such a link lies open at its real place. Harm of the second: a link to `/` or to `../Code` locks every project of the account, or every one there, out; where `~/.claude` is a git repository one merged line can do it (reasoned). | counts only where the path as given goes through the link, and nobody may make such a link; or the link is followed always |

§17 lists what the USER must approve outside this text.

## 12. What the contract cannot prevent

1. **A process of the OS user of the verifier** can replace the plugin, the trust store, the state and
   what `verify` prints. No local `verify` protects against it. The committed root and head make a
   replaced store visible to other machines.
2. **Every process of the OS user or sandbox of a title holds that title** (T-21).
3. **A lying guarantor** can make judges for the projects it covers, and pass the suite while it acts
   otherwise. It cannot sign for the USER, but it can name an old approval of the USER as standing after
   the USER rejected; a USER who does not trust it adds a `void`. **On a machine that runs its adapter it
   can do whatever the OS user of the plugin can**, so there it is not limited to its projects.
4. **An agent that does not obey**, and a judge that approves what it should not. Any agent can also stop a
   card (`cancelled`, `superseded`): that is seen in git, and nothing runs by it.
5. **What is taken on trust once:** the first root key, the genesis `jkt` typed at the first import, the
   reports behind a `pin`, and every [A: …], among them that the adapter knows its caller.
6. **Clocks.** The guarantor decides `notarized_at`; the device of the USER orders bare acts; the machine
   that verifies decides what is live.

| # | Threat | Answer | What remains |
|---|---|---|---|
| T-1 | Posing as a judge | GC-23, GC-28, GC-30, GC-75 | 1, 2, 3 |
| T-2 | Posing as the USER | GC-06, GC-13, GC-15 | a USER who confirms without reading; whoever knows the passcode |
| T-4 | A forged or injected proof | GC-14, GC-75 | T-7, T-8, T-18 |
| T-5 | A card changed after approval | GC-60, GC-61 | Excluded parts can change and give no order. A link added after the approval can be taken out by a hand edit unseen, so follow-up work found during the work is protected only by the verbs until a new approval. An added entry can delay the card. A withdrawal can be written by hand. A box can be ticked falsely, and a linked card closed falsely, as in Standalone. |
| T-6 | Orders in STATE, log, results | GC-09, GC-62, GC-63 | an agent that reads the raw file and obeys it |
| T-7 | An old proof after a later act | GC-28, GC-78 | without a connection, a later act that this machine has not seen. An older text that a higher rank approved stays approved when a lower rank approves a newer one |
| T-8 | A stolen agent key | GC-25, GC-29, `void` | until it is noticed |
| T-13 | Downgrade by a dropped marker, another name or branch, a damaged store | GC-01, GC-04 | T-23 |
| T-14 | Repository content that makes the corpus or a card look local or uncovered: `.gitignore`, links, submodules, names that differ in case or Unicode form, files that look like a repository, replace refs; the `GIT_*` environment | GC-18 | A program that is started in a folder behind a link sees only the real path. When that lies outside the repository, the corpus there is judged by itself; its content did not come with the branch. git also reads `HOME` and `PATH`, which the caller sets (no. 1). `core.worktree`, sparse checkout and the index bits skip-worktree and assume-unchanged are set on the machine, not by a branch. The bits hide a change from `git status`, which nothing here asks; a PRRD that is not checked out is a missing marker. **Refused though harmless** (O-20): a project of its own inside a covered one, with which it shares no root commit and no remote; a covered project reached through a link below an outer repository; on a machine with a trust store, a project below an entry `.git` that is no repository; what lies in a real folder of the name `.claude/cross-projects-coordination` (GC-95). `.gitattributes` can make the file on disk differ from the commit that the judge read: then the ACD differs and the card is refused. |
| T-17 | Agents of one OS user pose as each other | GC-30 | members that are `shared-user`: shown, not prevented |
| T-18 | An anchor signs with an earlier time | GC-24, `void`, `revoke` | until the USER acts |
| T-19 | Text that persuades the judge | GC-71 shows only the canonical text | that text itself |
| T-21 | A script, test, git hook, cron job, other session or a subagent's program calls the adapter in a judge's OS user and is the judge | GC-09; GC-93 for tool calls that the mod sees | a genuine proof for a bad card; only floor `user` stops it |
| T-22 | A store that is old, or cut back to drop an `unpin`, `void` or `root-retire` | GC-14 | A machine that never got the new copy works with the old trust on every branch whose PRRD names an old head, and one merged line can name an old head on the main branch. There each later entry is as if never made: `void`, `revoke`, a dropped anchor, `uncover`, a shorter `legacy`. Worst case: a root key that was stolen and then revoked still approves there at every floor. No local process is needed. `GC_HEAD_LOWERED` warns where git holds the newer PRRD. After a revocation the USER copies the store to every machine at once. |
| T-23 | A project without its marker on a machine that has no `cover` for it, or in a copy that shares neither root commit nor remote with it (a shallow clone hides its root commits) | the warning of GC-01 | it is Standalone. The history does not decide: any merged pull request could then lock a project for good. |
| T-24 | The connection is cut, or the adapter file deleted; a machine without the adapter, and each one that is not POSIX, is always in this state | GC-45 | Approved cards stay usable here although a later act or a revocation exists that this machine has not seen, without a time limit. A member can start an approved card that nobody assigned, also by deleting its assignment line; the log line can be removed too. No new approval except by the USER, no other text, no assignment. |
| T-25 | Work under a local card | shown as `LOCAL, UNSIGNED` | No gate stops an agent from doing project work under a local card, by its own choice or by orders that a writer on this machine put there. What it changes in the repository is seen in git. |
| T-27 | A stolen root signer | GC-15, GC-16 | the thief can retire the other keys first; then a new genesis. A key that was retired, not revoked, can still sign a bare proof with an earlier `iat`, which counts offline |
| T-28 | A group folder read by one who is not a member | GC-95 | The plugin refuses, the files do not: any program that opens them directly reads them, and `ls` shows the folder. A clone stays after membership ends, and one that lies at another path is an ordinary corpus to the tools. So are a hard link to a card, a bind mount, and a groups folder reached at its real place, when `.claude` is a link to a folder of another name and either no folder above it belongs to the account whose home has the link, or the caller may not look into that home. A folder that somebody moved elsewhere behind a link `cross-projects-coordination` is no group folder of this contract: at its real place it counts as an ordinary one, for everybody (O-21). Without a marker no committed head warns of an old trust store there (T-22). |

## 13. Conformance suite

**Adapter tests** (`guarantor test <adapter>`, test realm).

| Test | Proves | Pass condition |
|---|---|---|
| CT-01 | GC-31, GC-41, GC-42 | `describe` has every field and attestation; test and production anchors differ |
| CT-02 | GC-22, GC-23, GC-24 | the credential of each fixture has exactly the claims; `kid` is an anchor of `describe`; `whoami` of `F-TWO` gives `MANAGER` only for the other project |
| CT-03 | GC-20, GC-26 | `pop` verifies with the key in `cnf.jwk`, with the nonce asked; without the DS prefix it does not |
| CT-05 | GC-25 | `F-REVOKED`: `revoked` with a time; `F-MGR`: `good`, 0; both fresh; `E_NOT_FOUND` for an unknown `jti` |
| CT-09 | GC-28, GC-81 | `notarize` of a verdict of `F-CODER`, `F-ORCH`, `F-SHARED`, and of an assignment of `F-CODER`, `F-SHARED-ORCH`: `E_FORBIDDEN`; an assignment of `F-ORCH` passes |
| CT-10 | GC-28 | `F-REVOKED` `E_REVOKED`; `F-EXPIRED` `E_EXPIRED`; `F-TWO` for the other project's card with this project's credential `E_OUT_OF_SCOPE`; a broken signature `E_FORBIDDEN`; an `iat` 11 minutes old `E_BAD_REQUEST` |
| CT-11 | GC-28 | every claim of the statement matches the act; the same act again gives the same statement |
| CT-12 | GC-26 | `sign` with every other context of the list and an unknown one: `E_FORBIDDEN` |
| CT-13 | GC-30 | the session of `F-CODER` gets nothing signed or notarized as `F-MGR` |
| CT-14 | GC-22, GC-25, GC-27 | after `test.set-titles`: a new `jti`, the same `sub` and key; the old one revoked since the change, and `status` still answers for it |
| CT-18 | GC-42, GC-43 | an unknown op, bad args, a call without caller, `test.*` in realm `prod`: each has its code |
| CT-44 | GC-13, GC-28 | a root verdict of the suite's key is notarized from any session, also with an old `iat`; one by another key: `E_FORBIDDEN` |
| CT-59 | GC-42 | `lookup` and `user-credential` answer for known ones, `E_NOT_FOUND` for unknown ones, `E_OUT_OF_SCOPE` for another project |
| CT-94 | GC-42, GC-70 | `holders` names `F-MGR` for `MANAGER` in the test project and not `F-TWO`; `USER` and a member title: `E_BAD_REQUEST` |
| CT-96 | GC-95 | `groups` gives each fixture its own groups, with the nonce asked; after `test.set-groups` without a group the next claim does not hold it, `whoami` for it gives `E_OUT_OF_SCOPE`, the old `jti` is `revoked`, and `notarize` of an act under it gives `E_REVOKED`; `holders`, `lookup` and `latest` answer one who is not a member `E_OUT_OF_SCOPE`, as for an unknown group; two names that differ in case only: `E_BAD_REQUEST` |
| CT-60 | GC-28, GC-78 | `standing` after each of: COS approve; MANAGER reject; COS approve (does not stand); MANAGER approve; COS reject (the approval stands); root reject; MANAGER approve (does not stand); root approve. An older root act handed in late is refused; an agent's act one minute older than the last one passes. An assignment of `F-MGR` blocks one of `F-ORCH` for the same `acd`, not for a new one |
| CT-61 | GC-32 | a message arrives once, names its sender and verifies; `F-CODER` cannot send as `F-MGR`; an empty box gives empty strings |

**Plugin tests** (stub adapters, a software root key in memory).

| Test | Proves | Pass condition |
|---|---|---|
| CT-20 | GC-32, GC-70 | a message to another receiver, taken before, 31 days old, or whose `from` is not its signer: refused; a `commit` such as `--output=x`, a wrong `trdd_id`, `acd` or `kind`: shown as text, git not run; a body that says "approved" approves nothing |
| CT-21 | GC-70 to GC-73, GC-75 | the walk: request, verdict, record, assignment, `dev`, ticks, `complete`, with each gate passing |
| CT-23 | GC-60 | every vector of §14; ticks, a move to `failed` and back, a changed link or `blocked-by` keep the ACD; a changed word in a box, the design, the title changes it |
| CT-25 | GC-01, GC-04 | in a covered repository, on a new and an orphan branch: marker dropped, `project-id` changed or deleted, PRRD deleted, corpus moved, a clone from the same remote, a second corpus, after `uncover`: Refuse. So too: the corpus in `.gitignore` and out of the index; `design`, `design/tasks`, a card or a folder above `design` as a tracked link, inside the repository and out of it; `design`, `design/tasks` or the place of a local corpus as a submodule |
| CT-93 | GC-18 | tracked files that make `design` look like a bare repository; tracked `Design/…_localscope.md`, `deſign/…_localscope.md`, file names with `ß` for `ss` or `ﬁ` for `fi`, and `.claude/local/deſign/…`, wherever the volume opens them as one with the plain name: project cards; an own local card beside tracked ones stays local; `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE` and a replace ref change nothing; the index bits and sparse checkout as T-14 says; a linked worktree inside the project has the mode of the project; a card written into an ignored corpus that a `cover` names is a project card, also in another clone; a project inside another repository can be covered; a local corpus beside a covered one is local; a link above the repository changes nothing; the corpus given as `/.vol/<device>/<file number>` is judged as by its name; a tracked file that is not on disk changes nothing; a local corpus that opens a tracked file is no local one |
| CT-26 | GC-12, GC-53 | a wrong signer, `seq`, `prev`, kind or field: `GC_STORE`; signer and plugin refuse to add such an entry, or a second `pin` with `groups: true`; all project corpora Refuse, a local one does not |
| CT-27 | GC-14 | another genesis `GC_ROOT_UNLISTED`; a store cut below the head, or with another entry there `GC_HEAD`; a longer store passes, with the warning; a PRRD that names an old head on an old store: `GC_HEAD_LOWERED` while the history or the remote names a higher one, and no refusal |
| CT-28 | GC-05, GC-06, GC-08 | Standalone refuses `name#uuid`; a typed `user` is `self-declared` there and `GC_TYPED_USER` in Guaranteed mode, with every alias |
| CT-29 | GC-01, GC-40 | an adapter changed by one byte: `GC_ADAPTER_HASH`, Refuse; a file changed after the copy is not run; the first existing path is taken |
| CT-30 | GC-02 | each malformed form of the marker and of `project-id`: Refuse |
| CT-31 | GC-07 | each assurance is computed; in Guaranteed mode `approved: true` without proof is `GC_SELF_DECLARED` |
| CT-33 | GC-10, GC-11 | R‖S low-S verifies; DER, high-S, another context, a second genesis: refused |
| CT-34 | GC-31, GC-52, GC-54 | a `pin` with a failed or missing report, another hash, test anchors, other attestations: refused; a report of another platform passes and is shown as such |
| CT-37 | GC-63 | what `show --approved` and `show --canonical` print, for an approved, a stale and a local card |
| CT-38 | GC-72 | a second line of a kind, other text, a space, a part too many: `GC_CARD`; a bare proof online: `GC_NOT_NOTARIZED` |
| CT-41 | GC-73, GC-74, GC-77 | every row of the gate table, passing and failing; with `scope: local`; for an untracked card without the suffix; `mandate: true` alone |
| CT-42 | GC-80, GC-81 | each cell; each floor, a missing, an unknown one and `maestro`; `whois` |
| CT-43 | GC-09, GC-62 | the sentences of the rules text |
| CT-45 | GC-24, GC-51, GC-75 | proofs before and after `retired_at`, with the anchor removed, after `unpin` in both modes, each kind of `void`, one that names a bare proof; a live token by a retired anchor is refused |
| CT-46 | GC-01, GC-03 | each row of the mode table; in Refuse what is refused and what works; git that fails, with and without a trust store and a marker |
| CT-47 | GC-04 | `policy-release` ends the binding of this path only; `cover` refused without a committed marker, in a shallow repository, outside git, beside another guarantor |
| CT-49 | GC-20, GC-21, GC-22, GC-23 | one invalid token for each row of 3P-GC-21, with its code and with two faults the earlier code; AgentID `_aim-x#<uuid>` passes, `user` and one without uuid do not |
| CT-54 | GC-40, GC-41, GC-43, GC-44 | timeout, too much output, invalid JSON, an unknown member, an unknown code, an exit without answer; the environment that the adapter sees; `sign` that changes one claim: `GC_BINDING` |
| CT-65 | GC-21, GC-75 | with the clock 30 days later a proof still verifies; each time rule broken alone fails; a proof one minute before the `iat` of `cover` passes |
| CT-66 | GC-01 | no store and a marker in the history: Standalone with `GC_HISTORY_MARKED`; a shallow clone of another project beside a cover: Standalone |
| CT-68 | GC-50 | in the runtime that is shipped, with `HOME` changed, the same store is read; an open store is refused; an unreadable state file refuses |
| CT-70 | GC-13, GC-16, GC-17 | the second key acts on a machine with a copy; `retire`, `revoke`, the last key, `root-add` without `possession`, an import that is no extension, a first import with a wrong genesis; the order of the setup |
| CT-71 | GC-15 | the signer shows every field of each statement, computes the ACD from the text shown, refuses a bare hash and unknown claims; without the hardware key it fails |
| CT-72 | GC-30 | `shared-user`: a judge is `GC_ISOLATION`, an ORCHESTRATOR has no right, a member is shown so; a USER credential with it: `notarize` `E_FORBIDDEN`, `verify` `GC_ISOLATION`, and the same envelope as a bare proof counts offline |
| CT-74 | GC-75 | each row broken alone gives its code; credential and notary of two guarantors; a USER credential without root envelope |
| CT-76 | GC-50, GC-75, GC-78 | online: an act that does not stand, `revoked_since` before and after `notarized_at`; a wrong empty `latest` and then a correct one: the proof is valid again; an earlier guarantor |
| CT-78 | GC-51 | a listed card passes, after an edit it does not; a later list replaces the earlier |
| CT-79 | GC-45 | **allowed:** for each kind of unreachability an approved card and a legacy card move into `dev`; a USER verdict is recorded and counts; every trust-store change works |
| CT-80 | GC-45 | **refused:** an agent's verdict, an assignment, `whois`, `send`; a card without approval or with a stale one, assigned to another agent, or whose assignment fails; an act seen before as withdrawn; the removal of a link; the mode stays Guaranteed |
| CT-81 | GC-45, GC-61 | back online: `GC_NO_PROOF` in work columns, `GC_NOT_NOTARIZED`, then passing after the record |
| CT-82 | GC-62 | marks on unsigned parts; a log line goes only under the exact heading; the state heading; an appended `# note` is indented and keeps the ACD; an append that leaves a fence open is refused |
| CT-87 | GC-93 | from a subagent `verify`, `show --approved`, `whois` pass, online; each refused op, a move into `dev`, the signer: `GC_SUBAGENT`, before a program starts |
| CT-91 | GC-51, GC-64, GC-75 | for each of the four keys, with a verdict and with `legacy`: an entry added by a tool or by hand passes; an entry removed, replaced, or moved to another key gives `GC_LINK_REMOVED` in `verify` and in the gates of `todo`, `dev` and `complete`; put back, it passes; another order, spaces and an id without `TRDD-` pass; another form of entry is `GC_CARD`; an entry added later: `set` by a member `GC_LINK_BOUND`, by an ORCHESTRATOR it is removed and the approval holds; in `proposals` anyone removes |
| CT-92 | GC-64, GC-77 | `move --clear-blocker` by an ORCHESTRATOR on a `blocked` card with a bound open entry: into `todo` and `dev` `GC_LINK_BOUND`, the file unchanged byte for byte; into `design` it works with the message, then `todo` is refused with `GC_LINK_REMOVED` until a new approval is recorded; with an entry added after the approval it works into `dev`; by a member it is always `GC_LINK_BOUND`; in Standalone and on a local card it works as before |
| CT-89 | GC-01, GC-05, GC-77 | beside a covered corpus a local card goes from proposal to `complete` by the Standalone rules, shown as unsigned; a tracked `_localscope.md` card does not |
| CT-90 | GC-77 | an automatic return from `blocked` with and without valid proofs; a proposal with open dependencies does not enter `tasks` without an approval, not for `blocked` either; a proposal can be cancelled into `archived` without one |
| CT-97 | GC-95 | in each of the four tools, on the page and through the mods a member reads and writes; the same call is refused by one who is not in the group |
| CT-98 | GC-95 | refused for `F-CODER`, who is in `3p-group-a` only: a claim 6 minutes old; one with the nonce of another call, or made for another agent; one by a key that is no anchor of the pin with `groups`; a name in it such as `../3p-group-b`; `3p-group-a/../3p-group-b`, a link to it, its path below `/System/Volumes/Data`, one through a linked `<home>` or `.claude`, and one in the home of another account; `3p-group-a` itself with mode 0755, with an access list, on a volume without owners, not the caller's, itself a link, with `design/tasks` as a link or a nested repository; and `F-SHARED` for `shared-user` |
| CT-101 | GC-95 | `design` itself, `design/tasks`, `proposals`, `archived`, `specs`, `requirements`, `proofs` of an ordinary project, each as a link into `3p-group-b`, one card that is such a link, and a new card through one: `F-CODER` neither reads nor writes through it; a board leaves it out; the same into `3p-group-a`: `GC_GROUP_FOLDER` |
| CT-102 | GC-95 | on macOS, for reading and writing: `/.vol/<device>/<file number>` of a folder of `3p-group-b`: `GC_GROUP`; of a card in it, and of a folder below one that the caller may not search: `GC_GROUP_FOLDER` |
| CT-103 | GC-95 | **not refused:** an ordinary project while another account's groups folder is a link to `/`; one in a home without a groups folder; one on a volume without owners; one whose owner has no entry; a project in `.claude/worktrees/<name>`, a local corpus in `.claude/local` and the main corpus while `.claude/cross-projects-coordination` beside them is a link to `worktrees`, `local` or `../design/tasks`; in the own home, each project while that link leads to `/`, to `../Code` or to `.claude/worktrees`; one beside a `.claude` that may not be looked at. **Refused:** a group folder on such a volume or of such an owner; a project in an ordinary folder that has the name `.claude/cross-projects-coordination`; any command on a project in a home that counts and whose `.claude` the caller may not look at; a path through a link `cross-projects-coordination`; the registration of a group while there is such a link (`GC_GROUP_FOLDER`). Accounts and mounts may be played by a table |
| CT-99 | GC-95 | a refusal shows no title, id or text of a card in the folder, and is the same for a folder that does not exist; boards, lists, searches and references of one who is not a member leave the folder out |
| CT-100 | GC-95 | Standalone, or a guarantor that is away: `GC_OFFLINE`; no group folder is created; with `HOME` changed the same folders are closed; an open page drops a group within `STATUS_MAX_AGE` after the member was taken out; the page of a member answers no other OS user and no request without the secret given to its starter |
| CT-95 | GC-77 | a dropped proposal: reported without act and without withdrawal, also with `WITHDRAWN` by another agent; not reported with a `reject`, with the author's withdrawal, or when it lay there before the marker, also after the marker was taken out and put back |

**Broken adapters** (each fails the named test): a credential by no anchor CT-02; only a thumbprint in
`cnf` CT-02; merged titles of two projects CT-02; signs without DS CT-03; an old status CT-05; notarizes
for members or `shared-user` CT-09; signs any context CT-12; signs for another agent CT-13; notarizes a
foreign root key CT-44; lets the last act win CT-60; false sender CT-61; keeps a group after removal
CT-96.

## 14. Test vectors

P1 writes `acd/`, `jws/`, `jkt/`, `ds/` and `chain/` under `tests/fixtures/guarantor/vectors/`: at least one
valid and one invalid case for each rule of 3P-GC-20, 21, 51 and 60. Three sets, computed with a
trial program for this draft:

- **Agent key and token.** The key of RFC 8037 A.1, so `cnf` is
  `{"jwk":{"crv":"Ed25519","kty":"OKP","x":"11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo"}}` and the
  `jkt` `kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k`. Header
  `{"alg":"EdDSA","kid":<jkt>,"typ":"3p-challenge+jwt"}`, payload
  `{"ver":"3p-guarantor/1","project_id":"3p-test-project","nonce":"AAECAwQFBgcICQoLDA0ODw","iat":1800000000}`,
  both without spaces, give the signature
  `xtSKCoJU_LVTajOxSGeIHl6IyxX79uS-ihySV1GMVIBJ-ixxZ0ANCW2iaxrL02Vev9RoMs9LaEbNBNSMTxVDCg`.
- **ACD.** This card, each line ended by LF, gives
  `sha256:298dcd63fb01377f969254f906fd76295df552a453e3841eb6a680c668beeeb2`, also with the box open and
  with `column: complete`:

```text
---
trdd-id: AAAA1111
title: a test
column: dev
---

# a test

## Task
Do it.

## Acceptance
- [x] done

## Approval log

- moved
```

- **Changes to that card** (`\n` is a line end) and what becomes of its ACD:

| Replace | by | ACD |
|---|---|---|
| `- moved` | `- moved\n ## Task` | `GC_CARD` |
| `- moved` | `- moved\n~~~\n# x\n~~~` | `GC_CARD` |
| `- moved` | `- moved\n~~~` | `GC_CARD` |
| `Do it.` | `~~~\nDo it.` | `GC_CARD` |
| `- moved` | `- moved again` | same |
| `- moved` | `- moved\n    # note` | same |
| `- moved` | `- moved\n# note` | other |
| `Do it.` | `Do that.` | other |

## 15. Changed

**From revision 6** (sha256 `f50710246b2d72a8bbae965ede902299dbb42f495e6525b116e73b2c8ba58c33`):
1. GC-95 asks its questions in one numbered order; a link of the groups folder's name no longer makes its
   target one (3, 4), nobody may make such a link, and a group folder is opened only through its own corpus
   (8).
2. A folder whose folder above cannot be had is refused, and a new card is judged before it is made (GC-18).
3. GC-30 says what a sandbox and an OS user must let the plugin look at.
4. What the USER decides has its own table (O-16 to O-21); T-14, T-28 and CT-72, 98 and 100 to 103 follow.

## 17. Amendments that need the approval of the USER

None of this holds yet. Only the USER changes the header of a TRDD (3P-FLD-101); approving this contract
does not approve these. Until all of A and B is approved, no project can enter Guaranteed mode.

- **A. PRRD frontmatter: one new key.** "`identity-policy` — `guaranteed <root> <seq>.<hash>`. Present
  when the project demands verified identities: the thumbprint of the first key of the USER, and number
  and hash of an entry of the trust store. Absent otherwise. The meaning is in 3P-GC-02 and 3P-GC-14."
- **B. Design folder: one new folder.** "`design/proofs/` holds for a card at most one file
  `<trdd-id>.proofs` with its approval and its assignment (3P-GC-72). It is tracked. Only the plugin
  writes it; it is no lifecycle zone, and no tool reads it as a card."
- **C. `3p-trdd-fields-v1`: no new field, three fewer.** Replace 3P-FLD-1003 by: "**tokens** —
  `verdict-token`, `approval-token` and `mandate-token` are removed. The guarantor contract keeps its
  proofs in `design/proofs/`, not in the header." Strike the three names in 3P-FLD-100, and 3P-FLD-1003
  in item 3 of its section 11. This contract works without C: the three keys then stay undecided, and
  they give nothing.
- **D. Rules text and verbs, for project cards in Guaranteed mode:** STATE is no longer authoritative and
  does not supersede the body (GC-62; `rules/trdd-design-tasks.md` says today that it does); an agent works
  from `show --approved` after `verify` (GC-09); a new card goes to `proposals`, and an audit card in
  `live_auditing` needs approval and assignment (GC-77). In Standalone a new `<name>#<uuid>` is refused in
  the identity fields (GC-05).
