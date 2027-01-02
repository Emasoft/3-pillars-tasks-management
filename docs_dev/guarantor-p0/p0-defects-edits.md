# Edit list for design/specs/3p-guarantor-contract-v1.md (P0 defects 1-11, TRDD-BKF4CA49)

Apply every edit below to the spec file. Each edit names its anchor by clause id or heading and
gives the new text verbatim. Keep every other line of the file byte-identical. "Append" means
add after the last line of the named clause, before the next clause or heading.

## E1. Preamble (the paragraph that starts `**Status:** this is a draft`)
Replace the sentence pair
`Three of the plan's flaws are corrected here (§15). Five questions stay open for the
USER (§11).`
with
`§15 lists what changed from the plan and why. Seven questions stay open for the USER (§11).`

## E2. 3P-GC-05 — append this bullet
- The clause applies to writes. An existing card that already holds a `<name>#<uuid>` value
  stays readable; the linter reports it as `GC_STANDALONE_IDENTITY` [T].

## E3. New clause, inserted after 3P-GC-07 and before 3P-GC-08
**3P-GC-09 Where enforcement happens [T].**
- The gates of this document stop honest agents, and instructions injected into honest agents.
  An agent that edits a card file by hand bypasses every gate. It is caught only when an honest
  party runs `verify` (3P-GC-75).
- The plugin's rules text MUST tell every executing agent to run `verify <id>` before it starts
  work on a card in Guaranteed mode, and to stop when `verify` fails [T]. Whether an agent
  obeys cannot be tested by the plugin; §12 lists it as a residual risk (T-6).

## E4. 3P-GC-11
- In the `jws` bullet, replace `typ: "3p-root+jwt"` with `typ: "3p-root-<context>+jwt"`, and
  add this sub-bullet after the `typ` sub-bullet:
  - `<context>` is the domain-separation context of the statement (3P-GC-26): `enroll`,
    `trust`, `verdict`, `assignment` or `mandate`. An envelope MUST NOT verify under any other
    context [T].
- In the `webauthn` bullet, add this sub-bullet before the rpId sub-bullet:
  - In this envelope an ES256 signature is ASN.1 DER, as WebAuthn defines it, unlike the R‖S
    form of the `jws` envelope (recalled; checked in P1). The context is fixed by the position
    the envelope is used in.

## E5. 3P-GC-20 — in the **Signature** bullet
Replace `The context comes from `typ`: `3p-<context>+jwt`.` with
`The context comes from `typ`: `3p-<context>+jwt`, or `3p-root-<context>+jwt` for a root
envelope (3P-GC-11).`

## E6. 3P-GC-24 — append this bullet
- A replaced anchor is not deleted. The USER's root-signed `pin` update gives it a
  `retired_at`. A proof whose notary statement that anchor signed stays valid when its
  `notarized_at` is earlier than `retired_at` [T]. An anchor the USER believes compromised is
  removed instead, and every proof it signed then fails [T]. Removal exists because a
  compromised anchor can backdate `notarized_at`.

## E7. 3P-GC-28
- In the table row for `art_typ`, replace
  `(`3p-verdict+jwt`, `3p-assignment+jwt`, `3p-mandate+jwt`)` with
  `(`3p-verdict+jwt`, `3p-assignment+jwt`, `3p-mandate+jwt`, or the root forms `3p-root-verdict+jwt`, `3p-root-assignment+jwt`, `3p-root-mandate+jwt`)`
- Append this paragraph after the four-case refusal list:

A USER act is notarized too. Its token is a `jws` root envelope (3P-GC-11; the `webauthn` form
waits for O-5) and its signer is the USER credential's `sub`. The guarantor MUST notarize it
only when that credential's `titles` contains `USER` and its `cnf.jkt` equals the envelope's
`kid` [T]. The first refusal case, a signer with no directive title, does not apply to a USER
act.

## E8. 3P-GC-29 — append after the three-place list

Between agents that run under the same OS user and can run shell commands, no cryptographic
measure enforces this clause or 3P-GC-30: such an agent can read the other agent's files and
type into its terminal. The guarantor's attestation of this clause and of 3P-GC-30 MUST
therefore name the isolation it relies on [A], one of:
- a separate OS user for each agent;
- a sandbox that denies each agent access to the other agents' files, sockets and terminals.

What the contract accepts when agents share an OS user is OPEN (O-7). Only the USER root key
does not depend on this isolation, because every root signature needs the USER's presence.

## E9. 3P-GC-31 — add this row to the fixture table, after `F-OUTSCOPE`
| `F-ORCH` | agent, titles `[ORCHESTRATOR]`, scope `[3p-test-project]` |

## E10. 3P-GC-51 — in the `kind` table
- `pin` row: replace `anchors:[{kid, x}]` with `anchors:[{kid, x, retired_at?}]`
- `unpin` row: replace `guarantor_id` with `guarantor_id`, `mode` (`retire` or `revoke`)
- Append this paragraph after the table:

`retire` keeps the guarantor's anchors for verifying proofs notarized before the unpin's `iat`
[T]. `revoke` drops them, and every proof they signed then fails [T].

## E11. 3P-GC-53 — replace the whole clause body
Replace
`If an entry is unverifiable, `seq` regresses, or `root.json` changes after enrollment, the plugin MUST report it and treat the store as missing (3P-GC-01) [T].`
(it may wrap over two lines) with

If an entry is unverifiable or `seq` regresses, the plugin MUST report it and treat the store
as missing (3P-GC-01) [T]. A `root.json` replaced after enrollment, with every entry re-signed
by the new key, is detected only when the PRRD lists `identity-roots` (3P-GC-14), or when the
USER compares the printed `root_jkt` (3P-GC-10) with the one they recorded at enrollment.
Without either it is not detected (§12, T-14).

## E12. 3P-GC-73 — in the second bullet
Replace `It is signed by a holder of a directive title [T], or by an ORCHESTRATOR if O-2 grants that.`
with
`It is signed by a holder of a directive title [T], by the USER through a root envelope (3P-GC-11) [T], or by an ORCHESTRATOR if O-2 grants that.`

## E13. 3P-GC-74 — in the second bullet
Replace `The issuer MUST hold a directive title for the project [T].` with
`The issuer MUST hold a directive title for the project, or be the USER acting through a root envelope (3P-GC-11) [T].`

## E14. 3P-GC-75 — replace step 1
`1. The anchor `kid` of the credential and of the notary is in a usable pin (3P-GC-01).` becomes
`1. The anchor `kid` of the credential and of the notary is in a usable pin (3P-GC-01), or is a retired anchor (3P-GC-24) or an anchor of a guarantor unpinned with `retire` (3P-GC-51) whose retirement is later than the notary's `notarized_at`.`

## E15. §11 — append after O-5

**O-6, the root signer on each platform.** The plugin verifies root envelopes with the
standard library, but signing needs a presence-gated key that the standard library cannot
reach. On macOS the default is a small compiled helper that signs with a Secure Enclave key
under user presence. The Secure Enclave holds P-256 keys only, which is why the root envelope
admits ES256 (recalled; checked in P1). The plugin would then ship a binary. Other platforms
are open.

**O-7, agents that share an OS user.** Several agent instances often run under one OS user, and
there 3P-GC-29 and 3P-GC-30 cannot be attested (3P-GC-29). Two options:
- **(a)** The contract requires OS isolation: a guarantor whose agents share an OS user cannot
  be pinned.
- **(b)** The contract states the limit and accepts such a guarantor at a lower assurance
  level, which `whois` and `verify` show as `shared-user`.

## E16. §12 threat table
- T-10 residual: replace `an adapter that withholds service (denial of service only)` with
  `an adapter that withholds service (denial of service only); a race between the hash check and the exec, harmless because the plugin verifies every token`
- T-14 residual: replace `if there is no `identity-roots`, trust on first use` with
  `without `identity-roots`, a replaced `root.json` with re-signed entries is not detected (GC-53)`
- Add two rows after T-16:
| T-17 | An agent impersonates another agent that runs under the same OS user: it reads that agent's files or types into its terminal | GC-29 isolation attestation, O-7 | not preventable by cryptography; it depends on the isolation the guarantor attests [A] |
| T-18 | A compromised anchor backdates `notarized_at` | GC-24 removal, GC-51 `revoke` | proofs are accepted until the USER removes the anchor |

## E17. §13 tests
- Append to the first table (adapter tests), after CT-22:
| CT-44 | GC-28 USER case | F-USER, the suite root key | a USER verdict as a root envelope is notarized; one whose `kid` differs from F-USER's `cnf.jkt` gives `E_FORBIDDEN` |
- Append to the plugin-side table, after CT-29:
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
- Append to the broken-adapters table:
| a notary that accepts a USER act signed by a non-root key | CT-44 |

## E18. §14 — append this bullet at the end of the list
- P1 measures the size of real tokens. A proof line can reach about 49 KB; if that is too long
  for the frontmatter, P1 proposes another place for the proofs.

## E19. §15
- In item 4, replace `ORCHESTRATOR authority (O-2; treated as a member until decided) and cutover (O-3).`
  with `ORCHESTRATOR authority (O-2; treated as a member until decided), cutover (O-3) and the root signer (O-6).`
- Append these items after item 5:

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
9. **Where enforcement happens, and tests.** GC-09 says where enforcement happens. Every [T]
   clause now has a test in §13 (CT-30 to CT-45).

## E20. §16 table
- Row `C3`: `GC-24` becomes `GC-24, GC-51`
- Row `C11`: `GC-29, GC-30, GC-13` becomes `GC-29, GC-30, GC-13, O-7`
- Row `§8 threat model`: `§12` becomes `§12 (T-1 to T-18)`
