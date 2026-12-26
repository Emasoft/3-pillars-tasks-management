#!/usr/bin/env python3
"""Move the requirement drafts that older releases saved in one machine-wide folder into the projects.

Older releases saved every draft in ONE folder (default ~/.claude/requirements-drafts). Now each draft belongs
in `<project>/design/requirements-drafts/` of the project named by its `project-root` frontmatter field. For
each `*.md` of the source folder this decides one result (incomplete, no project recorded, skipped, project
folder not found, a no-project reason, already at destination, destination differs, move) and prints a table.
A recorded root <repo>/.claude/worktrees/<name> that is gone counts as <repo> while <repo> exists.
Without --apply NOTHING is written: that is the plan. With --apply a draft is copied (never over an existing
file), read back and compared byte for byte, and only then is the original moved into the kept folder
`<parent of source>/requirements-drafts-moved-<stamp>/`. The originals are KEPT, nothing is ever deleted, and a
moved draft is byte-identical to its original. No git command is run except the read-only one in default_base;
nothing is staged or committed.
"""

from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime
from pathlib import Path

from drafts import (
    DRAFTS_FOLDER,
    END_MARKER,
    cell,
    default_base,
    no_project_reason,
    split_frontmatter,
)

DEFAULT_SOURCE = "~/.claude/requirements-drafts"


def is_under(real: str, root: str) -> bool:
    """True when the real path `real` equals `root` or lies below it, compared by path parts, not by string prefix."""
    # By parts: a sibling `/x/ab` must not count as below `/x/a`, which a string prefix test would say.
    parts = Path(real).parts
    root_parts = Path(root).parts
    return parts[: len(root_parts)] == root_parts


def repository_of_removed_worktree(recorded: str) -> str | None:
    """<repo> when `recorded` is <repo>/.claude/worktrees/<name>, that folder is gone and <repo> is there, else None.

    Such a worktree was removed after its work, and its drafts belong to the repository (TRDD-HR2XXX8C).
    """
    worktree = Path(recorded)
    if os.path.exists(recorded) or worktree.parts[-3:-1] != (".claude", "worktrees"):
        return None
    repository = str(worktree.parents[2])
    # Not Path.is_dir: before Python 3.14 it raises for a folder that may not be looked at, which would end the whole run.
    return repository if os.path.isdir(repository) else None


def decide(source_file: Path, skip_roots: list[str]) -> tuple[str, str, Path | None, bool]:
    """Decide one draft of the source folder.

    Returns (recorded project root, result, destination file or None, whether a removed worktree counts as
    its repository).
    """
    data = source_file.read_bytes()
    text = data.decode("utf-8", errors="replace").rstrip()
    # The same completeness test as drafts.parse: only the LAST non-empty line being the end marker means the
    # mod finished writing; a file still being written must not be moved.
    if text.split("\n")[-1].strip() != END_MARKER:
        return "", "incomplete", None, False
    fields, _ = split_frontmatter(text)
    recorded = fields.get("project-root", "").strip()
    if not recorded:
        return "", "no project recorded", None, False
    # A relative root would be read against this script's working directory, which is no project of that draft.
    # It is refused before the skip test, because realpath below would resolve it against that working directory.
    if not os.path.isabs(recorded):
        return recorded, "project folder not found", None, False
    # Real paths, because a recorded root can be reached through a link; by parts, see is_under.
    real = os.path.realpath(recorded)
    if any(is_under(real, skip) for skip in skip_roots):
        return recorded, "skipped", None, False
    root, removed = recorded, False
    if not os.path.isdir(recorded):
        repository = repository_of_removed_worktree(recorded)
        # Any other folder that is gone leaves nowhere to move the draft.
        if repository is None:
            return recorded, "project folder not found", None, False
        root, removed = repository, True
    # The main working tree of the repository that holds the root, also for a subfolder or a linked worktree:
    # the folder the mod saves under; else the root itself.
    base = default_base(cwd=root)
    reason = no_project_reason(base)
    if reason is not None:
        return recorded, reason, None, removed
    destination = Path(base) / DRAFTS_FOLDER / source_file.name
    if destination.exists():
        # Same bytes: the draft is already there and only the original is left to keep. Other bytes: two drafts
        # share a name but differ, so neither is overwritten and the original stays where it is.
        if destination.read_bytes() == data:
            return recorded, "already at destination", destination, removed
        return recorded, "destination differs", destination, removed
    return recorded, "move", destination, removed


def copy_checked(source_file: Path, destination: Path) -> str | None:
    """Create `destination` with the bytes of `source_file`; return an error text, or None when it reads back identical."""
    data = source_file.read_bytes()
    destination.parent.mkdir(parents=True, exist_ok=True)
    try:
        # Exclusive create: a file that appeared since the plan was made is never overwritten.
        with open(destination, "xb") as out:
            out.write(data)
    except FileExistsError:
        return f"destination appeared during the run, not overwritten: {destination}"
    # Read back before the original is touched: a short or altered write must stop the run with the original intact.
    if destination.read_bytes() != data:
        return f"destination differs from its source after writing: {destination}"
    return None


def keep_original(source_file: Path, kept: Path) -> str | None:
    """Rename `source_file` into the kept folder; return an error text if a file of that name is already there."""
    kept.mkdir(exist_ok=True)
    target = kept / source_file.name
    # A rename onto an existing file would silently replace it; the kept originals are never overwritten either.
    if target.exists():
        return f"kept folder already holds a file of that name: {target}"
    source_file.rename(target)
    return None


def run(args: argparse.Namespace) -> int:
    source = Path(os.path.expanduser(args.source))
    if not source.is_dir():
        print(f"error: source folder not found: {source}", file=sys.stderr)
        return 2
    skip_roots = [os.path.realpath(root) for root in args.skip_root]
    decisions = [(path, *decide(path, skip_roots)) for path in sorted(source.glob("*.md"))]
    print("| draft | recorded project | result | destination |")
    print("| --- | --- | --- | --- |")
    counts: dict[str, int] = {}
    for path, recorded, result, destination, _ in decisions:
        counts[result] = counts.get(result, 0) + 1
        print(f"| {cell(path.name)} | {cell(recorded)} | {cell(result)} | {cell(str(destination or ''))} |")
    print()
    for result in sorted(counts):
        print(f"{counts[result]} {result}")
    removed_worktrees = sum(removed for *_, removed in decisions)
    if removed_worktrees:
        print(f"drafts of a removed worktree, counted for its repository: {removed_worktrees}")
    if not args.apply:
        return 0
    # One kept folder per run, local time with offset and no colon (a colon breaks Windows file names); made only
    # when the first original is renamed.
    kept = source.parent / f"requirements-drafts-moved-{datetime.now().astimezone().strftime('%Y%m%d_%H%M%S%z')}"
    renamed = False
    for path, _, result, destination, _ in decisions:
        if result == "move" and destination is not None:
            error = copy_checked(path, destination)
            if error is not None:
                print(f"error: {error}", file=sys.stderr)
                return 1
        if result in ("move", "already at destination"):
            error = keep_original(path, kept)
            if error is not None:
                print(f"error: {error}", file=sys.stderr)
                return 1
            renamed = True
    # Only when this run renamed something: a run in the same second as an earlier one finds that earlier folder
    # already there, and naming it would claim originals this run did not keep.
    if renamed:
        print(f"\nOriginals kept in: {kept}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", default=DEFAULT_SOURCE, help=f"the old machine-wide drafts folder (default: {DEFAULT_SOURCE})")
    parser.add_argument("--apply", action="store_true", help="move the drafts; without it nothing is written (plan only)")
    parser.add_argument(
        "--skip-root",
        action="append",
        default=[],
        metavar="PATH",
        help="leave alone the drafts of this project root and everything below it (repeatable)",
    )
    code: int = run(parser.parse_args())
    return code


if __name__ == "__main__":
    sys.exit(main())
