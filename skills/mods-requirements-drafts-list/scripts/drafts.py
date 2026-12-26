#!/usr/bin/env python3
"""List or search requirements drafts saved by the requirements-drafts mod.

Draft folder: <project>/design/requirements-drafts/ (override: env REQUIREMENTS_DRAFTS_DIR names the
folder itself). The project is --project PATH, else the git main working tree (a bare repository has
none), else the working directory; the home folder and a filesystem root are no project. Exit status 2
means the run could not be made.
Each draft is `<YYYYMMDD_HHMMSS+zzzz>-<hash12>.md`: YAML frontmatter, the verbatim message,
and a last line `<!-- requirements-drafts:end -->`. A file without that last line is still
being written and is reported separately, never as a draft.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import NoReturn

END_MARKER = "<!-- requirements-drafts:end -->"
FIRST_LINE_WIDTH = 80
# A git that hangs (a lock, a prompt, a network file system) would hang the skill with no message (TRDD-D1VBBJC3).
GIT_TIMEOUT_S = 30
# Under the project folder; the same text as DRAFTS_FOLDER in hooks/requirements-drafts/logic.ts (a test compares them).
DRAFTS_FOLDER = "design/requirements-drafts"


@dataclass
class Draft:
    path: Path
    id: str
    date: str
    body: str


def stop(reason: str) -> NoReturn:
    """End a run that could not be made: one `error:` line and exit status 2."""
    print(f"error: {reason}", file=sys.stderr)
    sys.exit(2)


def default_base(cwd: str | None = None) -> str:
    """The project folder when --project is not given: the git main working tree, else the working directory.

    The first `worktree <path>` line of `git worktree list --porcelain` names the main working tree, also
    from a subfolder and from a linked worktree: that is the repository root the mod saves under
    (draftsFolder in hooks/requirements-drafts/logic.ts). `git rev-parse --show-toplevel` would answer a
    linked worktree's own folder, where the mod never writes. A bare repository has no main working tree,
    so there the working directory is the answer.
    `cwd` is the folder git is asked from and the fallback answer; None means the working directory.
    """
    # Resolved once and passed absolute: a bare "git" in the argv is bandit B607 (partial executable path).
    # No git on PATH, or a git that does not answer, is an error, never a silent fallback to the working directory
    # (TRDD-4MAG5EIW, TRDD-D1VBBJC3).
    git = shutil.which("git")
    if git is None:
        stop("git not found on PATH")
    try:
        result = subprocess.run(
            [git, "worktree", "list", "--porcelain"],
            capture_output=True,
            text=True,
            check=False,
            cwd=cwd,
            timeout=GIT_TIMEOUT_S,
        )
    except subprocess.TimeoutExpired:
        stop(f"git did not answer within {GIT_TIMEOUT_S} s")
    # The first entry, which ends at the first empty line, is the main working tree.
    entry = result.stdout.split("\n\n", 1)[0].split("\n")
    first = entry[0]
    # Only a line that starts with `worktree ` names a folder: with any other first line, or none, git named no main tree.
    # An entry marked `bare` names the repository folder, which holds no project files (TRDD-VKULA5PF).
    if result.returncode == 0 and first.startswith("worktree ") and "bare" not in entry:
        main_tree = first.removeprefix("worktree ")
        # A repository whose root is the home folder holds dotfiles, not a project, so there the working directory
        # stays the base. Real paths on both sides, never spellings: the home folder can be reached through a link.
        if os.path.realpath(main_tree) != os.path.realpath(Path.home()):
            return main_tree
    return cwd if cwd is not None else os.getcwd()


def no_project_reason(base: str) -> str | None:
    """Why `base` is no project, or None when it is one: the refusals of draftsFolder in logic.ts."""
    real = os.path.realpath(base)
    # By real path, never by spelling: a link to the home folder is the home folder, and a drafts folder there
    # would be ~/design, which belongs to no project.
    if real == os.path.realpath(Path.home()):
        return "the home folder is no project"
    # A folder that is its own parent is a filesystem root ("/", "C:\\"). By real path: a link can lead to one.
    if os.path.dirname(real) == real:
        return "the top of the filesystem is no project"
    return None


def split_frontmatter(text: str) -> tuple[dict[str, str], str]:
    """Return the top-level `key: value` frontmatter pairs and the text after the closing fence.

    The mod writes every value JSON-quoted (logic.ts renderDraft), so a quoted value is decoded
    with json.loads; a value that is not quoted is kept raw.
    """
    lines = text.split("\n")
    if not lines or lines[0].strip() != "---":
        return {}, text
    fields: dict[str, str] = {}
    for index in range(1, len(lines)):
        if lines[index].strip() == "---":
            return fields, "\n".join(lines[index + 1 :])
        key, sep, value = lines[index].partition(":")
        if sep and not key.startswith(" "):
            fields[key.strip()] = decode_value(value.strip())
    return {}, text


def decode_value(raw: str) -> str:
    """JSON-decode a quoted frontmatter value; anything else is returned as written."""
    if raw.startswith('"'):
        try:
            decoded = json.loads(raw)
        except json.JSONDecodeError:
            return raw
        if isinstance(decoded, str):
            return decoded
    return raw


def parse(path: Path) -> Draft | None:
    """Parse a complete draft; None unless the LAST non-empty line is the end marker."""
    text = path.read_text(encoding="utf-8", errors="replace")
    stripped = text.rstrip()
    if stripped.split("\n")[-1].strip() != END_MARKER:
        return None
    fields, rest = split_frontmatter(stripped)
    body = rest.rsplit(END_MARKER, 1)[0].strip("\n")
    # The name is `<stamp>-<hash12>.md`; the stamp itself may hold a `-` (offset -0500), so cut at the LAST one.
    stamp = path.name.removesuffix(".md").rsplit("-", 1)[0]
    return Draft(path, fields.get("id", path.stem), stamp, body)


def snippet(body: str, keywords: list[str]) -> str:
    """First body line that contains any keyword, cut to the table width."""
    for line in body.split("\n"):
        if any(word.lower() in line.lower() for word in keywords):
            return line.strip()[:FIRST_LINE_WIDTH]
    return ""


def cell(value: str) -> str:
    return value.replace("|", "\\|").replace("\n", " ")


def run(args: argparse.Namespace) -> int:
    override = os.environ.get("REQUIREMENTS_DRAFTS_DIR")
    if override:
        # The override names the drafts folder itself, so no project is worked out: git is not asked and the
        # no-project rule is not applied.
        folder = Path(override)
    else:
        # An empty --project names no folder and counts as not given, as it did before.
        base: str = args.project or default_base()
        reason = no_project_reason(base)
        # Asked before the folder is looked for: a drafts folder that exists under the home folder is still not read.
        if reason is not None:
            print(f"error: {reason}, so it has no {DRAFTS_FOLDER} folder: {base}", file=sys.stderr)
            return 2
        folder = Path(base) / DRAFTS_FOLDER
    if not folder.is_dir():
        print(f"error: requirements drafts folder not found: {folder}", file=sys.stderr)
        return 2
    keywords: list[str] = getattr(args, "keywords", [])
    since: str | None = args.since
    chosen: list[Draft] = []
    incomplete: list[Path] = []
    for path in sorted(folder.glob("*.md"), reverse=True):
        draft = parse(path)
        if draft is None:
            incomplete.append(path)
            continue
        if since and draft.date[:8] < since:
            continue
        haystack = draft.body.lower()
        if all(word.lower() in haystack for word in keywords):
            chosen.append(draft)
    shown = chosen[: args.limit]
    heading = "first line // first line with a keyword" if keywords else "first line"
    print(f"| id | date | {heading} | path |")
    print("| --- | --- | --- | --- |")
    for draft in shown:
        first = next((ln for ln in draft.body.split("\n") if ln.strip()), "")[:FIRST_LINE_WIDTH]
        if keywords:
            first = f"{first} // {snippet(draft.body, keywords)}"
        print(f"| {cell(draft.id)} | {cell(draft.date)} | {cell(first)} | {cell(str(draft.path))} |")
    print(f"\n{len(shown)} of {len(chosen)} matching drafts shown.")
    if incomplete:
        print("\nIncomplete files (still being written, not drafts):")
        for path in incomplete:
            print(f"- {path}")
    return 0


def positive_int(raw: str) -> int:
    value = int(raw)
    if value < 1:
        raise argparse.ArgumentTypeError("must be >= 1")
    return value


def since_date(raw: str) -> str:
    """--since as the YYYYMMDD the file name stamp starts with; only a real YYYY-MM-DD date is accepted.

    Stripping the dashes from any text used to turn 2026-1-5 into 202615, which then compared as a
    string against the stamps and filtered wrongly without an error (review finding 7, 2026-10-24).
    The fixed shape is checked first because date.fromisoformat also accepts 20260105 and other forms.
    """
    digits = raw[:4] + raw[5:7] + raw[8:]
    shaped = (
        len(raw) == 10
        and raw[4] == "-"
        and raw[7] == "-"
        and len(digits) == 8
        and all(c in "0123456789" for c in digits)
    )
    if shaped:
        try:
            date.fromisoformat(raw)
        except ValueError:
            shaped = False
    if not shaped:
        raise argparse.ArgumentTypeError(f"must be a date written YYYY-MM-DD, got {raw!r}")
    return digits


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    for name in ("list", "search"):
        p = sub.add_parser(name)
        if name == "search":
            p.add_argument("keywords", nargs="+", metavar="KEYWORD")
        p.add_argument(
            "--project",
            help="the project whose design/requirements-drafts folder is read "
            "(default: the git main working tree, else the working directory)",
        )
        p.add_argument("--limit", type=positive_int, default=20)
        p.add_argument("--since", type=since_date, help="YYYY-MM-DD")
        p.set_defaults(func=run)
    args = parser.parse_args()
    code: int = args.func(args)
    return code


if __name__ == "__main__":
    sys.exit(main())
