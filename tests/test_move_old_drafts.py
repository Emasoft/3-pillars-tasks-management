"""Tests for move_old_drafts.py: every test runs the script as a subprocess on real files and git repositories in tmp_path."""

import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from test_requirements_drafts import SUBPROCESS_TIMEOUT_S

SCRIPTS = Path(__file__).resolve().parent.parent / "skills/mods-requirements-drafts-list/scripts"
MOVE = SCRIPTS / "move_old_drafts.py"
LIST = SCRIPTS / "drafts.py"
END = "<!-- requirements-drafts:end -->"
# Written by hand, not read from the script: the tests state where a moved draft must land.
DRAFTS_FOLDER = "design/requirements-drafts"


def _find_git() -> str:
    """The absolute path of git, resolved once: a bare "git" in a subprocess argv is bandit B607; no git is an error."""
    found = shutil.which("git")
    if found is None:
        raise RuntimeError("git not found on PATH")
    return found


GIT = _find_git()
NAME = "20260101_100000+0200-abcdef123456.md"


def _env(home: Path, ceiling: Path) -> dict[str, str]:
    """No GIT_ variable (GIT_DIR from a git hook defeats the ceiling), HOME and the ceiling inside tmp_path, no bytecode."""
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.pop("REQUIREMENTS_DRAFTS_DIR", None)
    env.update(HOME=str(home), GIT_CEILING_DIRECTORIES=str(ceiling), PYTHONDONTWRITEBYTECODE="1")
    return env


def _world(tmp_path: Path) -> tuple[Path, Path, dict[str, str]]:
    """Return (tmp_path resolved, the old drafts folder under a fake home, the environment)."""
    root = tmp_path.resolve()
    home = root / "home"
    source = home / ".claude" / "requirements-drafts"
    source.mkdir(parents=True)
    return root, source, _env(home, root.parent)


def _draft(source: Path, name: str, project: str, text: str = "a requirement", complete: bool = True) -> Path:
    """Write a draft as the mod does: JSON-quoted frontmatter values, the message, then the end line."""
    tail = f"\n{END}\n" if complete else "\n"
    path = source / name
    path.write_text(f"---\nid: {json.dumps(name)}\nproject-root: {json.dumps(project)}\n---\n\n{text}{tail}", encoding="utf-8")
    return path


def _move(source: Path, env: dict[str, str], cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(MOVE), "--source", str(source), *args],
        capture_output=True,
        text=True,
        env=env,
        cwd=cwd,
        check=False,
        timeout=SUBPROCESS_TIMEOUT_S,
    )


def _kept(source: Path) -> list[Path]:
    return sorted(source.parent.glob("requirements-drafts-moved-*"))


def _rows(stdout: str) -> dict[str, tuple[str, str, str]]:
    """Map draft name to (recorded project, result, destination) from the table rows."""
    rows = {}
    for line in stdout.split("\n")[2:]:
        if not line.startswith("| "):
            break
        name, recorded, result, destination = (cell.strip() for cell in line.strip("|").split("|"))
        rows[name] = (recorded, result, destination)
    return rows


def _git(repo: Path, env: dict[str, str], *args: str) -> None:
    # The fake HOME holds no git identity, and `git worktree add` needs a commit to check out.
    identity = ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false"]
    subprocess.run(
        [GIT, *identity, *args], cwd=repo, env=env, check=True, capture_output=True, timeout=SUBPROCESS_TIMEOUT_S
    )


def test_plan_mode_writes_nothing(tmp_path: Path) -> None:
    """Without --apply the table shows the move and no file, folder or kept folder is created or changed."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    original = _draft(source, NAME, str(project))
    before = original.read_bytes()
    result = _move(source, env, root)
    assert result.returncode == 0, result.stderr
    assert result.stdout.startswith("| draft | recorded project | result | destination |\n| --- | --- | --- | --- |\n")
    assert _rows(result.stdout)[NAME] == (str(project), "move", str(project / DRAFTS_FOLDER / NAME))
    assert "1 move" in result.stdout
    assert original.read_bytes() == before
    assert not (project / "design").exists() and _kept(source) == []


def test_apply_moves_a_draft_byte_identical_and_keeps_the_original(tmp_path: Path) -> None:
    """--apply writes the draft byte-identical into the project and renames the original into the dated kept folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    (project / DRAFTS_FOLDER).mkdir(parents=True)
    before = _draft(source, NAME, str(project)).read_bytes()
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert (project / DRAFTS_FOLDER / NAME).read_bytes() == before
    assert not (source / NAME).exists()
    (kept,) = _kept(source)
    assert re.fullmatch(r"requirements-drafts-moved-\d{8}_\d{6}[+-]\d{4}", kept.name)
    assert (kept / NAME).read_bytes() == before
    assert f"Originals kept in: {kept}" in result.stdout


def test_destination_with_the_same_bytes_only_keeps_the_original(tmp_path: Path) -> None:
    """A destination with identical bytes is reported as already there and the original goes to the kept folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    (project / DRAFTS_FOLDER).mkdir(parents=True)
    before = _draft(source, NAME, str(project)).read_bytes()
    (project / DRAFTS_FOLDER / NAME).write_bytes(before)
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "already at destination"
    assert (project / DRAFTS_FOLDER / NAME).read_bytes() == before
    (kept,) = _kept(source)
    assert (kept / NAME).read_bytes() == before and not (source / NAME).exists()


def test_destination_with_other_bytes_is_not_overwritten(tmp_path: Path) -> None:
    """A destination with other bytes stays as it is, and the original stays in the source folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    (project / DRAFTS_FOLDER).mkdir(parents=True)
    before = _draft(source, NAME, str(project)).read_bytes()
    (project / DRAFTS_FOLDER / NAME).write_bytes(b"another draft with the same name")
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "destination differs"
    assert (project / DRAFTS_FOLDER / NAME).read_bytes() == b"another draft with the same name"
    assert (source / NAME).read_bytes() == before and _kept(source) == []


def test_incomplete_draft_is_left_alone(tmp_path: Path) -> None:
    """A draft whose last non-empty line is not the end line is reported incomplete and never moved."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    _draft(source, NAME, str(project), complete=False)
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "incomplete"
    assert (source / NAME).exists() and not (project / "design").exists() and _kept(source) == []


def test_empty_or_absent_project_root_is_left_alone(tmp_path: Path) -> None:
    """A draft with an empty project-root, or no frontmatter at all, is reported as no project recorded and never moved."""
    root, source, env = _world(tmp_path)
    other = "20260102_100000+0200-abcdef123456.md"
    _draft(source, NAME, "")
    (source / other).write_text(f"no frontmatter\n{END}\n", encoding="utf-8")
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    rows = _rows(result.stdout)
    assert rows[NAME][1] == "no project recorded" and rows[other][1] == "no project recorded"
    assert (source / NAME).exists() and (source / other).exists() and _kept(source) == []


def test_missing_project_folder_is_left_alone(tmp_path: Path) -> None:
    """A recorded project folder that does not exist is reported and the draft is never moved."""
    root, source, env = _world(tmp_path)
    gone = root / "gone"
    _draft(source, NAME, str(gone))
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME] == (str(gone), "project folder not found", "")
    assert (source / NAME).exists() and not gone.exists() and _kept(source) == []


def test_a_root_that_is_the_home_folder_is_refused(tmp_path: Path) -> None:
    """A draft whose project-root is the home folder gets the no-project reason and is never moved."""
    root, source, env = _world(tmp_path)
    home = root / "home"
    _draft(source, NAME, str(home))
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "the home folder is no project"
    assert (source / NAME).exists() and not (home / "design").exists() and _kept(source) == []


def test_a_root_in_a_subfolder_of_a_repository_goes_to_the_repository_root(tmp_path: Path) -> None:
    """A draft recorded for a subfolder of a git repository is moved into the repository root, not the subfolder."""
    root, source, env = _world(tmp_path)
    repo = root / "repo"
    (repo / "sub" / "deeper").mkdir(parents=True)
    _git(repo, env, "init", "-q")
    before = _draft(source, NAME, str(repo / "sub" / "deeper")).read_bytes()
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert (repo / DRAFTS_FOLDER / NAME).read_bytes() == before
    assert not (repo / "sub" / "design").exists() and not (repo / "sub" / "deeper" / "design").exists()


def test_a_root_in_a_linked_worktree_goes_to_the_main_working_tree(tmp_path: Path) -> None:
    """A draft recorded for a linked git worktree is moved into the main working tree, not the linked folder."""
    root, source, env = _world(tmp_path)
    repo = root / "repo"
    linked = root / "linked"
    repo.mkdir()
    _git(repo, env, "init", "-q")
    _git(repo, env, "commit", "-q", "--allow-empty", "-m", "first")
    _git(repo, env, "worktree", "add", "-q", str(linked))
    before = _draft(source, NAME, str(linked)).read_bytes()
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert (repo / DRAFTS_FOLDER / NAME).read_bytes() == before
    assert not (linked / "design").exists()


def test_skip_root_skips_the_root_and_below_but_not_a_sibling_with_the_same_start(tmp_path: Path) -> None:
    """--skip-root skips the root itself and a folder below it; a sibling whose name only starts the same is moved."""
    root, source, env = _world(tmp_path)
    skipped = root / "proj" / "a"
    below = skipped / "below"
    sibling = root / "proj" / "a-sibling"
    for folder in (below, sibling):
        folder.mkdir(parents=True)
    names = ("20260101_100000+0200-aaaaaaaaaaaa.md", "20260102_100000+0200-bbbbbbbbbbbb.md", "20260103_100000+0200-cccccccccccc.md")
    for name, project in zip(names, (skipped, below, sibling), strict=True):
        _draft(source, name, str(project))
    result = _move(source, env, root, "--apply", "--skip-root", str(skipped))
    assert result.returncode == 0, result.stderr
    rows = _rows(result.stdout)
    assert [rows[name][1] for name in names] == ["skipped", "skipped", "move"]
    assert (source / names[0]).exists() and (source / names[1]).exists() and not (source / names[2]).exists()
    assert (sibling / DRAFTS_FOLDER / names[2]).is_file()
    assert not (skipped / "design").exists() and not (below / "design").exists()


def test_a_project_with_no_design_folder_gets_one(tmp_path: Path) -> None:
    """The design/requirements-drafts folder is created when the project has no design folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    before = _draft(source, NAME, str(project)).read_bytes()
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert [p.name for p in (project / DRAFTS_FOLDER).iterdir()] == [NAME]
    assert (project / DRAFTS_FOLDER / NAME).read_bytes() == before


def test_a_file_name_with_a_negative_offset_stamp_is_moved_under_the_same_name(tmp_path: Path) -> None:
    """A draft whose stamp holds a negative offset keeps its whole name at the destination and in the kept folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    name = "20260101_100000-0500-abcdef123456.md"
    before = _draft(source, name, str(project)).read_bytes()
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert (project / DRAFTS_FOLDER / name).read_bytes() == before
    (kept,) = _kept(source)
    assert (kept / name).read_bytes() == before


def test_a_second_apply_run_finds_nothing_left(tmp_path: Path) -> None:
    """After a move the source folder holds no draft, so a second --apply run lists nothing and makes no kept folder."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    _draft(source, NAME, str(project))
    assert _move(source, env, root, "--apply").returncode == 0
    (kept,) = _kept(source)
    second = _move(source, env, root, "--apply")
    assert second.returncode == 0, second.stderr
    assert second.stdout.strip().split("\n") == ["| draft | recorded project | result | destination |", "| --- | --- | --- | --- |"]
    assert _kept(source) == [kept]


def test_the_list_script_lists_a_moved_draft(tmp_path: Path) -> None:
    """After --apply, drafts.py list --project <project> lists the moved draft."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    _draft(source, NAME, str(project), text="a moved requirement")
    assert _move(source, env, root, "--apply").returncode == 0
    listed = subprocess.run(
        [sys.executable, str(LIST), "list", "--project", str(project)],
        capture_output=True,
        text=True,
        env=env,
        cwd=root,
        check=False,
        timeout=SUBPROCESS_TIMEOUT_S,
    )
    assert listed.returncode == 0, listed.stderr
    assert "a moved requirement" in listed.stdout and "1 of 1" in listed.stdout


def test_a_removed_worktree_counts_as_its_repository(tmp_path: Path) -> None:
    """A gone <repo>/.claude/worktrees/<name> goes to <repo> while <repo> exists, and the run says how many (TRDD-HR2XXX8C)."""
    root, source, env = _world(tmp_path)
    repo = root / "repo"
    repo.mkdir()
    _git(repo, env, "init", "-q")
    other = "20260102_100000+0200-abcdef123456.md"
    removed = repo / ".claude" / "worktrees" / "removed"
    before = _draft(source, NAME, str(removed)).read_bytes()
    _draft(source, other, str(root / "gone" / ".claude" / "worktrees" / "removed"))
    count = "drafts of a removed worktree, counted for its repository: 1"
    plan = _move(source, env, root)
    assert plan.returncode == 0, plan.stderr
    assert _rows(plan.stdout)[NAME] == (str(removed), "move", str(repo / DRAFTS_FOLDER / NAME))
    assert _rows(plan.stdout)[other][1] == "project folder not found"
    assert count in plan.stdout
    assert not (repo / "design").exists() and _kept(source) == []
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert count in result.stdout
    assert (repo / DRAFTS_FOLDER / NAME).read_bytes() == before
    assert (source / other).exists() and not (source / NAME).exists()


@pytest.mark.skipif(os.name == "nt" or os.getuid() == 0, reason="needs a folder this user cannot enter")
def test_a_removed_worktree_below_an_unreadable_folder_is_left_alone(tmp_path: Path) -> None:
    """A repository that cannot be looked at counts as not there; it does not end the run (TRDD-HR2XXX8C)."""
    root, source, env = _world(tmp_path)
    closed = root / "closed"
    removed = closed / "repo" / ".claude" / "worktrees" / "removed"
    (closed / "repo").mkdir(parents=True)
    _draft(source, NAME, str(removed))
    closed.chmod(0o000)
    try:
        plan = _move(source, env, root)
    finally:
        closed.chmod(0o755)
    assert plan.returncode == 0, plan.stderr
    assert _rows(plan.stdout)[NAME] == (str(removed), "project folder not found", "")


def test_a_kept_original_is_never_overwritten(tmp_path: Path) -> None:
    """When the kept folder already holds a file of that name the run stops and both files stay as they are (TRDD-CZRIZMOT)."""
    root, source, env = _world(tmp_path)
    project = root / "project"
    project.mkdir()
    before = _draft(source, NAME, str(project)).read_bytes()
    # The script names the kept folder after the second it runs in, and the run cannot outlast its time limit:
    # so an earlier original is put into the folder of every second the run can fall in.
    start = datetime.now().astimezone()
    held = []
    for second in range(-1, SUBPROCESS_TIMEOUT_S + 1):
        stamp = (start + timedelta(seconds=second)).strftime("%Y%m%d_%H%M%S%z")
        folder = source.parent / f"requirements-drafts-moved-{stamp}"
        folder.mkdir()
        (folder / NAME).write_bytes(b"an earlier original")
        held.append(folder / NAME)
    result = _move(source, env, root, "--apply")
    assert result.returncode == 1
    assert "kept folder already holds a file of that name" in result.stderr
    assert (source / NAME).read_bytes() == before
    assert all(path.read_bytes() == b"an earlier original" for path in held)


def test_a_relative_recorded_root_is_never_skipped_or_moved(tmp_path: Path) -> None:
    """A relative project-root is reported project folder not found, never skipped and never moved, with or without --skip-root."""
    root, source, env = _world(tmp_path)
    project = root / "proj"
    project.mkdir()
    before = _draft(source, NAME, "proj").read_bytes()
    result = _move(source, env, root, "--apply", "--skip-root", str(project))
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "project folder not found"
    assert (source / NAME).read_bytes() == before
    assert not (project / "design").exists() and _kept(source) == []
    result = _move(source, env, root, "--apply")
    assert result.returncode == 0, result.stderr
    assert _rows(result.stdout)[NAME][1] == "project folder not found"
    assert (source / NAME).read_bytes() == before
    assert not (project / "design").exists() and _kept(source) == []
