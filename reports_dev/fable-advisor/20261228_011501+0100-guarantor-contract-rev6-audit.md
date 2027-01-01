# Sixth audit of the guarantor contract (revision 6, sha256 f5071024…8ba58c33)

## BLOCKER

**R1. GC-95 "By name" L776-779 with "Same" L96, L771-772 ("links followed"): a link named `.claude/cross-projects-coordination` makes its target a groups folder, so ordinary projects below it are refused. Lock-out only.**
- Basis: reasoned from the text; one link shape measured; git's part taken from its manual. Steps not run: no link may be made.
- Condition (a), no second account: the main checkout R holds `R/.claude/cross-projects-coordination -> worktrees` (or `local`, `../packages/x`).
  - One tracked entry of mode 120000 does it. `man gitignore` L11: "Files already tracked by Git are not affected"; the checkout itself not run (git 2.98.0).
  - Or any process that writes `R/.claude`; here git shows nothing (`.gitignore:32:/.claude/`).
- Steps:
  - q = `R/.claude/worktrees` is a folder above `R/.claude/worktrees/<name>/design`.
  - `q/../../.claude/cross-projects-coordination`, link followed, is q. So q is a groups folder (L776-777), `<name>` a group folder (L770).
  - Mode table not used (L89). No `groups` guarantor, also Standalone: `GC_OFFLINE` (L811-812); else `GC_GROUP`.
  - Four tools, page, mods, index refuse; boards and searches leave the project out without a word (L814).
- `-> local`: the local corpus `R/.claude/local/design` of every checkout. If a file counts as "it" (L785), `-> ../design/tasks` refuses every card of the main corpus.
- Condition (b), a second account that writes the folder two above the project top (root of a `noowners` volume, a sticky folder): the main corpus. As old B1; on such a volume that account can delete the files anyway.
- Measured:
  - `/System/Library/Frameworks/AppKit.framework/Versions/Current -> C`: `C` and `C/../../Versions/Current` both `16777230:1152921500312151271`. One shape, other names.
  - Here exist `.claude/worktrees/biark/design`, `.claude/worktrees/release-next/design`, `.claude/local/design`; no such link; 0 tracked links.
  - `<disk>`: `noowners`, `drwxrwxr-x`.
- Read: `scratch/trial6n.mjs` L20 uses `statSync`; none of its 25 cases links that name to a folder two below its holder (L32 links it to `/`). `rev6-answers.md` cites `trial6.mjs` (23 cases, default rule `text`, L11), not `trial6n.mjs`. No CT has the case; CT-103 L956 has a real folder of that name only.
- Not a way in: "Use" L803-804 opens only the caller's own home.
- Why blocker: question 4, third part, under (a). The text's own bar is that one merged line must not lock a project (L214, L877). B1 was graded so while conditional and reasoned.
- Undo: the victim deletes the link; a tracked one returns with each checkout.
- R1 falls if:
  - "By name" is meant without following links (the text says "the same as");
  - git does not check out such an entry; the second way of (a) then stays;
  - one trial says "ordinary": the link in a scratch repository, then `judge` of `trial6n.mjs` on `…/.claude/worktrees/x/desk`.
- Change L776-777: "…when it is the same as `.claude/cross-projects-coordination` in the folder two above it and neither of these two entries is a symbolic link there (`lstat`); a link of that name counts only where the path as given goes through it."
- T-28 gains: "or when `cross-projects-coordination` itself is such a link".
- CT-103 "not refused" gains: "a project in `.claude/worktrees/<name>` and a local corpus in `.claude/local` while `.claude/cross-projects-coordination` beside them is a link to `worktrees`, `local` or `../design/tasks`".

## 1. B1 and W1 of the fifth audit

- **B1: closed as written** (L773-775, L803-804, CT-103 first case). Reasoned.
  - B owns no folder above the victim's project, so B's home does not count.
  - An owner of a folder above can lock by `chmod` anyway: no new power.
  - The author's run used a table of homes (`trial6.mjs` L2, L10-13), no second account.
  - The same result is back by L776-779: R1.
- **W1: the two readings of the fifth audit are closed.** The new sentence has a slip of its own, R2.
  - (a) Measured: root owns `/`, so its home counts on every path. `/var/root` gives `16777230 16419` without entering, its groups folder `EACCES`, and it is above no project: counts for none (L780-782).
  - (b) L782 "when that cannot be compared … MUST refuse". Reasoned.
  - "Not there" kept apart from "may not look at" (L780): right.
  - Left over: R3, R7.

## 2. S1 to S8 and the NITs

Tags: [r] reasoned from the text; [m] measured here; [a] the author's trial, read, not re-run.

- S1, GC-18 L115-117: closed [r, a `trial6b.mjs`].
- S2, GC-18 L98-99, CT-93 L915: closed [r, a].
- S3, GC-18 L100-101: closed for a card [r; author: not run]; new folder and order against GC-95 unsaid (R4).
- S4, GC-18 L117-118: closed [r, a].
- S5, T-14 L871: named, not ruled, no O-number [r].
- S6, GC-95 L773-775: closed [r; m: `id -P 0` ninth field `/var/root`, `id -P 4242424` exit 1]. Linux not run by anyone.
- S7, GC-95 L787-792: closed [r, a]. Owner missing from the duty. [m] `~/.claude/cross-projects-coordination` is `drwxr-xr-x`, empty.
- S8, O-7 L832, O-15 (a) L840: sentence added; not ruled; no test (R10) [r].
- NIT L784: L807-808, closed [r].
- NIT L768/L789: L787, closed [r].
- NIT L766: L782 `GC_GROUP_FOLDER`, closed [r]; the new L104 has no code.
- NIT CT-98: L953, closed [r]; `shared-user` is not `F-CODER`.
- NIT L110: L116, closed [r, a].
- NIT L710: L719-720, defined [r]; a merge with swapped parents changes the chain; report only.
- NIT L142: L148, closed [r].
- Claim "never by spelling": true for paths (L97, L772); "ignores it" (L119) is still git's spelling; harmless [r].
- Claim T-28 "The plugin refuses": not true under R3 and R9 [r].
- Claim §15: does not name L776-784, L148, L364-365, L719-720, T-28 [m, by `diff` of revisions 5 and 6].

## 3. What revision 6 brought

- 18: R3, R4.
- 30: R7.
- 95: R1, R2, R5, R6, R8, R9.
- O-7: carried by L349, L363-367; no test (R10); decision 1.
- O-15: (a) does not say that it shuts out every credential on a one-account machine.
- T-14, T-28, CT-98, CT-101, CT-102, CT-103: the NIT list. None tests R1.

## 4. Question 4

- **A non-member reads or writes group cards:** not found for the tools alone. By a second reading: R4, R3, R9. The T-28 cases all need direct access to the files.
- **An agent acts with an approval it does not have:** nothing new found in the changes. R8 is a second reading.
- **An ordinary project is refused:** yes, R1. By declared defaults also decisions 3, 4, 5.

## SHOULD-FIX

- **R2, L781 "the folder":** read as the groups folder, every command is refused. Not a blocker: under that reading the condition can never hold, L783-784 ("a project in that home") says which folder is meant, and CT-103 "not refused" fails on every real machine. Wording: "neither the folder that is judged nor one above it".
- **R3, L102-104 with L780-782:** a folder whose folder above cannot be had is unsaid; `trial6n.mjs` L7 ends the chain silently. A closed `.claude` then hides its group, and the cards run as Standalone. Needs a way past the closed folder (`/.vol`, an inherited working folder: not run) and a group folder without 0700. Wording: "A file or folder whose folder above cannot be had MUST be refused (`GC_GROUP_FOLDER`)."
- **R4, L100-101 against L772, L813, CT-101:** order unsaid; an 18-first build writes through a linked zone folder into another group; a local corpus not there yet counts as tracked (L99). Wording: "A new card or folder is judged when it is made: first its folder by 3P-GC-95, by name; then it is made new and empty, compared, and taken away again when a gate refuses it."
- **R5, L776-779:** a candidate by name that cannot be looked at is unsaid; here `/private/tmp/.claude` is `drwx------`. Wording: "A candidate that cannot be looked at counts for none."
- **R6, L780 against L772, L817-818:** Wording: "A groups folder that is not there holds no group but those named so (Folder)."
- **R7, L364-365, L782-784:** the duty names one groups folder; L773 counts each owner's home, so a sandbox that hides `/var/root` refuses all. Wording: "MUST let the plugin look (`stat`) at the home, its `.claude` and the groups folder of the caller and of each owner on the path; so MUST the OS user of an agent. Such a sandbox stays `sandbox`; the plugin refuses with `GC_GROUP_FOLDER`."
- **R8, L785-786, L815-816:** a member's Standalone project with `design/proposals` linked into its own group: which mode gates those cards is unsaid. Wording: "A folder or file of a group folder is opened only through that group's own corpus; from another corpus it is refused for a member too (`GC_GROUP_FOLDER`)."
- **R9, L805-806:** no test; CT-97 L952 does not say whose page. CT-100 gains: "the page of a member answers no other OS user and no request without the secret given to its starter."
- **R10, L832:** CT-72 gains, if O-7 stays: "a USER credential with `shared-user`: `notarize` `E_FORBIDDEN`, `verify` `GC_ISOLATION`; the same envelope as a bare proof counts offline."

## NIT

- L104: add "(`GC_GROUP_FOLDER`)".
- L811-814: add "A group folder outside the caller's own groups folder is `GC_GROUP`, also when its name is in the claim."
- L773-775: add "Where the command cannot be run or gives no absolute path, the owner counts as without entry."
- L791-792: "MUST give it 0700 and the member as owner".
- L871: "on a machine with a trust store" belongs to the `.git` case only; the other two need a bound repository. Give "open for the USER" a number in §11.
- L881: "on a disk without owners" becomes "where no folder above it belongs to the account whose home has the link".
- L953: "`F-SHARED` for `shared-user`"; add "not the caller's, itself a link, a nested repository".
- L954: add "`proofs`, `design` itself, a new card".
- L955: add "on macOS" and the code.
- L956: "in a home that counts"; say that these cases use a table of homes and mounts.
- L1019-1023: name what the claim on §15 above lists.
- L97: add "what git ignores is judged by git".

## The USER decides

1. **O-7 and O-15 (a).**
   - Measured: 1 account with uid ≥ 500. 81 processes whose command line contains `claude` run under it; the count of agents is not measured.
   - The USER is `shared-user` as soon as one agent runs in that account (L365-366), the agents as soon as two do (L363). Then: no USER approval through the notary, no judge, no ORCHESTRATOR right, no group.
   - A missing floor is 4 (L747), so no card with the default floor passes online.
   - The same envelope counts offline (L661-662, L689), and a deleted adapter file is "offline" (L69, T-24).
   - The isolation of a USER credential guards nothing that presence does not (L352, GC-15).
   - Choices: keep; the alternative of O-15 (a); or "The isolation of a USER credential is not judged."
2. **O-15 (b):** hidden, or only refused.
3. **"By name" always on (L776-779):** with R1's change, or dropped (T-28 then gains the cases without owner). It refuses what lies in a real folder of that name.
4. **"Closed homes" (L780-784):** a project in a counted home whose `.claude` the caller may not look at is refused. Here `~/.claude` is `drwxr-xr-x`, the home `drwxr-x---`.
5. **T-14 "Refused though harmless":** an own project inside a covered one; a link below an outer repository; an entry `.git` that is no repository.

## Not run

- R1's steps, any link, checkout or repository trial: no file may be made.
- A second account, `sandbox-exec`, `/.vol` past a closed folder, Linux (`getent`, access lists).
- `trial6.mjs`, `trial6b.mjs`, `trial6n.mjs`, `check6.mjs`: read only, they write under `/tmp`. The author's "0 wrong" on the vectors is not checked.
- The four tools, the page, the mods: no code of the contract exists.
- Ran, writing nothing: `shasum -a 256` (matched `f50710246b2d72a8bbae965ede902299dbb42f495e6525b116e73b2c8ba58c33`), `tldr body` (revision 6 whole, 1045 lines), `gh issue view 21`, `diff`, `mount`, `ls -lde`, `stat`, `id -P`, `dscl`, `pgrep`, `mdfind`, `man gitignore`, `git ls-files`, `git check-ignore`, one `node -e` with `statSync`.

## Answers to the review of this turn

1. Grade of R2 kept, reason now in R2; the W1 line is reworded.
2. Fixed: each verdict of section 2 carries its tag.
3. Fixed: decision 1.
4. Fixed: R1 states its basis and what makes it fall.
5. Fixed: section 3 and the NIT list no longer repeat.
6. For the parent: the first call ran `shasum -a 256`; lines 521-790 came back whole from `tldr body`, lines 791-1045 through the saved tool result.
7. No change.

FAIL (1 blockers)
