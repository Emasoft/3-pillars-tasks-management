# The header guard

Every command of `trddgrep` that writes a TRDD, and `trddgrep edit`, passes one check before the file is written: `headerWriteRefusal` in `src/lib/pillar/trdd-header-guard.ts`. It reads the header before and after the write with the parser that every reader uses, so a field cannot be changed by a spelling that a search for lines would miss: a quoted or escaped key, a blank before the colon, a merge key, a value that swallows the next line, or a second closing line.

## What it protects

- The record of an approval, of a mandate and of who made the TRDD, the columns to return to, and `column`. Only the command whose task it is changes them.
- `min-approval-requirement`. Filling and raising it are free. Lowering it takes an order of the user, given as `set <id> min-approval-requirement <authority> --approver user --reason "<what the user said>"`. The tool cannot check who types that. It makes a lowering visible in the Approval log; it does not prevent a false claim. Of an old text that is no authority, the highest one in it counts.

## A healthy header

- A protected field reads the same after the write as before, unless it is the one the command writes.
- A line that looks like a protected field and does nothing today, for example inside a quoted value, is refused too: a later write could bring it to life.
- `edit` writes only lines that can be read on their own, and no value is spread over several lines, except as a block (`|`, `>`) or a list. A list that already runs over several lines is not edited line by line: `set` writes the whole value on one line.

## A damaged header

A header is damaged when it does not parse, or when the reader and the writers find different closing lines. Every command but `edit` refuses such a TRDD. `edit` repairs it, under these rules, at every step and not only at the last one:

1. The lines of a protected field stay. Of several `column:` lines the first one counts, and an identical second line may go.
2. Every line that can hold the value of a protected field stays as it is, byte for byte: the line of the field, and each indented line and list item after it, also behind a broken line. Where that broken line looks like a field itself, nobody can tell whose the lines after it are, so it stays as well. No protected field may appear that was not there, in any spelling that the reader understands.
3. The value that these lines hold stays the same. If it cannot be read, the blank lines and comments between them stay too.
4. Once the header can be read again, each protected field holds what the TRDD held before.

The price is that a broken line that can hold the value of a protected field is not repaired by `edit`. The refusal says so, and a person repairs it by hand. A guess at what the line meant was tried several times during the reviews of 2026-12-18, and each guess could be used to change an approval in two steps.

## How it is tested

`tests/biark-header-guard.test.mjs` holds single cases and a search: from damaged headers with every style of value, it tries sequences of edits, repairs the broken lines, and compares each header that can be read with what the TRDD held. Each of 22 parts of the guard was taken out alone, on 2026-12-25 and 26. A test of that file fails for 21 of them, for one of these only since it got a case of its own on the second day, and for the last one, the rule that a line which is healthy by itself cuts nothing off, in `tests/write-verbs-locks.test.mjs`. The search finds some of these only with luck, because it tries another set of edits after each change of its lists, so a new rule needs a case of its own that only this rule refuses. `tests/approval-floor-lowering.test.mjs` holds the rule for `min-approval-requirement` on the commands themselves.
