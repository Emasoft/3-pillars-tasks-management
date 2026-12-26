"""Tests for the requirements-drafts list and search script, run on real files in tmp_path."""

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parent.parent / "skills/mods-requirements-drafts-list/scripts/drafts.py"
END = "<!-- requirements-drafts:end -->"
# Written by hand, not read from the script: the tests that build a project folder state where drafts must be.
DRAFTS_FOLDER = "design/requirements-drafts"
# The one limit of every process these tests and those of the mover start: a hang fails the test (TRDD-D1VBBJC3).
SUBPROCESS_TIMEOUT_S = 120


def _find_git() -> str:
    """The absolute path of git, resolved once: a bare "git" in a subprocess argv is bandit B607; no git is an error."""
    found = shutil.which("git")
    if found is None:
        raise RuntimeError("git not found on PATH")
    return found


GIT = _find_git()


def _draft(folder: Path, stamp: str, text: str, project: str = "/proj/a", complete: bool = True) -> Path:
    path = folder / f"{stamp}-abcdef123456.md"
    tail = f"\n{END}\n" if complete else "\n"
    path.write_text(f"---\nid: id-{stamp}\nproject-root: {project}\n---\n{text}{tail}", encoding="utf-8")
    return path


def _clean_env(**extra: str) -> dict[str, str]:
    """The environment without any GIT_ variable: GIT_DIR exported by a git hook defeats GIT_CEILING_DIRECTORIES."""
    return {**{k: v for k, v in os.environ.items() if not k.startswith("GIT_")}, **extra}


def _run(folder: Path, *args: str) -> subprocess.CompletedProcess[str]:
    env = _clean_env(REQUIREMENTS_DRAFTS_DIR=str(folder))
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        capture_output=True,
        text=True,
        env=env,
        check=False,
        timeout=SUBPROCESS_TIMEOUT_S,
    )


def _project_env(home: Path, ceiling: Path) -> dict[str, str]:
    """The environment with no folder override, so the script works the folder out from the project.

    HOME and GIT_CEILING_DIRECTORIES keep the home rule and git's search for a repository inside tmp_path.
    """
    env = _clean_env(HOME=str(home), GIT_CEILING_DIRECTORIES=str(ceiling))
    # Dropped, not merely left unset: _clean_env copies the caller's environment, which may hold an override.
    env.pop("REQUIREMENTS_DRAFTS_DIR", None)
    return env


def _drafts_of(base: Path) -> Path:
    """Create and return the drafts folder of the project at `base`."""
    folder = base / DRAFTS_FOLDER
    folder.mkdir(parents=True)
    return folder


def _run_in(cwd: Path, env: dict[str, str], *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        capture_output=True,
        text=True,
        env=env,
        cwd=cwd,
        check=False,
        timeout=SUBPROCESS_TIMEOUT_S,
    )


def test_newest_first(tmp_path: Path) -> None:
    """Drafts are listed newest first."""
    _draft(tmp_path, "20260101_100000+0200", "old one")
    _draft(tmp_path, "20260301_100000+0200", "new one")
    out = _run(tmp_path, "list").stdout
    assert out.index("new one") < out.index("old one")


def test_project_reads_that_projects_folder(tmp_path: Path) -> None:
    """--project PATH lists the drafts of that project's folder, not those of the working directory."""
    _draft(_drafts_of(tmp_path / "a"), "20260101_100000+0200", "in a")
    _draft(_drafts_of(tmp_path / "b"), "20260102_100000+0200", "in b")
    env = _project_env(tmp_path / "fakehome", tmp_path)
    result = _run_in(tmp_path / "b", env, "list", "--project", str(tmp_path / "a"))
    assert result.returncode == 0
    assert "in a" in result.stdout and "in b" not in result.stdout


def test_all_is_refused(tmp_path: Path) -> None:
    """--all is gone: list and search exit 2 with a usage error and list nothing."""
    _draft(tmp_path, "20260101_100000+0200", "in a")
    for args in (("list", "--all"), ("search", "in", "--all")):
        result = _run(tmp_path, *args)
        assert result.returncode == 2, args
        assert "unrecognized arguments: --all" in result.stderr, args
        assert "in a" not in result.stdout, args


def test_since(tmp_path: Path) -> None:
    """--since drops drafts older than the date."""
    _draft(tmp_path, "20260101_100000+0200", "january")
    _draft(tmp_path, "20260301_100000+0200", "march")
    out = _run(tmp_path, "list", "--since", "2026-02-01").stdout
    assert "march" in out and "january" not in out


def test_since_rejects_anything_but_a_real_yyyy_mm_dd_date(tmp_path: Path) -> None:
    """--since 2026-1-5, 20260105, 2026-13-01, 2026-02-30 or a word exits 2 naming YYYY-MM-DD; nothing is listed."""
    _draft(tmp_path, "20260101_100000+0200", "january")
    for value in ("2026-1-5", "20260105", "2026-13-01", "2026-02-30", "yesterday", "2026-01-0x", ""):
        result = _run(tmp_path, "list", "--since", value)
        assert result.returncode == 2, value
        assert "YYYY-MM-DD" in result.stderr, value
        assert "january" not in result.stdout, value


def test_all_keywords_must_match(tmp_path: Path) -> None:
    """Search returns only drafts that contain every keyword."""
    _draft(tmp_path, "20260101_100000+0200", "login and token")
    _draft(tmp_path, "20260102_100000+0200", "login only")
    out = _run(tmp_path, "search", "login", "token").stdout
    assert "login and token" in out and "login only" not in out


def test_search_is_case_insensitive(tmp_path: Path) -> None:
    """Search matches regardless of letter case."""
    _draft(tmp_path, "20260101_100000+0200", "Needs OAuth Support")
    out = _run(tmp_path, "search", "oauth", "SUPPORT").stdout
    assert "Needs OAuth Support" in out


def test_incomplete_file_is_reported_not_listed(tmp_path: Path) -> None:
    """A file without the end line is reported as incomplete and never as a draft."""
    partial = _draft(tmp_path, "20260101_100000+0200", "half written", complete=False)
    out = _run(tmp_path, "list").stdout
    assert "0 of 0" in out and "Incomplete files" in out
    assert f"- {partial}" in out and "| half written" not in out


def test_missing_folder_is_an_error(tmp_path: Path) -> None:
    """A missing drafts folder exits non-zero with a clear message."""
    result = _run(tmp_path / "nope", "list")
    assert result.returncode != 0
    assert "folder not found" in result.stderr


SESSION = "11111111-2222-3333-4444-555555555555"


def _mod_draft(folder: Path, draft_id: str, project: str, message_id: str, via: str, surface: str, text: str) -> Path:
    """Hand copy of renderDraft in hooks/requirements-drafts/logic.ts; test_mod_copy_matches_logic_ts checks only its field keys, their order and the end line, not the rest of the layout."""
    q = json.dumps
    created = f"{draft_id[0:4]}-{draft_id[4:6]}-{draft_id[6:8]}T{draft_id[9:11]}:{draft_id[11:13]}:{draft_id[13:15]}{draft_id[15:20]}"
    lines = [
        "---",
        f"id: {q(draft_id)}",
        f"created: {q(created)}",
        f"project-root: {q(project)}",
        f"repo: {q(str())}",
        f"session: {q(SESSION)}",
        f"message-id: {q(message_id)}",
        f"via: {q(via)}",
        f"surface: {q(surface)}",
        "---",
        "",
        text.rstrip(),
        "",
        END,
        "",
    ]
    path = folder / f"{draft_id}.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def test_mod_format_row_and_command_paths(tmp_path: Path) -> None:
    """Drafts in the mod exact format (JSON-quoted values, empty surface on the command path) decode cleanly."""
    # Built from tmp_path so the source holds no literal absolute path.
    project = str(tmp_path / "home" / "project")
    _mod_draft(
        tmp_path,
        "20261023_101010+0200-aaaaaaaaaaaa",
        project,
        "msg-1",
        "row",
        "terminal",
        "row path message",
    )
    _mod_draft(tmp_path, "20261023_111111+0200-bbbbbbbbbbbb", project, "", "command", "", "command path message")
    out = _run(tmp_path, "list").stdout
    assert "| 20261023_101010+0200-aaaaaaaaaaaa | 20261023_101010+0200 | row path message |" in out
    assert "| 20261023_111111+0200-bbbbbbbbbbbb | 20261023_111111+0200 | command path message |" in out
    assert "2 of 2" in out


def test_quoted_values_are_json_decoded(tmp_path: Path) -> None:
    """An id holding a quote is decoded by json.loads: its cell shows the id as given, without the JSON escape."""
    draft_id = "20261023_101010+0200-aaaa" + chr(34) + "aaaaaaa"
    _mod_draft(tmp_path, draft_id, str(tmp_path / "project"), "", "command", "", "quoted")
    out = _run(tmp_path, "list").stdout
    assert f"| {draft_id} | 20261023_101010+0200 | quoted |" in out


def test_end_line_inside_message_does_not_cut_it(tmp_path: Path) -> None:
    """A message that contains the end line keeps its text; only the last non-empty line marks completeness."""
    text = f"before\n{END}\nafter the marker"
    _mod_draft(tmp_path, "20261023_101010+0200-aaaaaaaaaaaa", str(tmp_path / "project"), "", "command", "", text)
    out = _run(tmp_path, "search", "after", "the", "marker").stdout
    assert "1 of 1" in out and "Incomplete" not in out


def test_text_after_the_end_line_means_incomplete(tmp_path: Path) -> None:
    """A file whose last non-empty line is not the end line is incomplete."""
    path = _mod_draft(
        tmp_path, "20261023_101010+0200-aaaaaaaaaaaa", str(tmp_path / "project"), "", "command", "", "cut off"
    )
    path.write_text(path.read_text(encoding="utf-8") + "partial tail\n", encoding="utf-8")
    out = _run(tmp_path, "list").stdout
    assert "0 of 0" in out and f"- {path}" in out


def test_limit_must_be_positive(tmp_path: Path) -> None:
    """--limit 0 and a negative --limit are argument errors."""
    for value in ("0", "-3"):
        result = _run(tmp_path, "list", "--limit", value)
        assert result.returncode == 2
        assert "must be >= 1" in result.stderr


def test_limit_caps_rows(tmp_path: Path) -> None:
    """--limit 1 shows one row and counts the rest."""
    _draft(tmp_path, "20260101_100000+0200", "one")
    _draft(tmp_path, "20260102_100000+0200", "two")
    assert "1 of 2" in _run(tmp_path, "list", "--limit", "1").stdout


def test_negative_offset_date_survives(tmp_path: Path) -> None:
    """A stamp with a negative offset keeps the whole timestamp in the date column."""
    _draft(tmp_path, "20260101_100000-0500", "west")
    out = _run(tmp_path, "list").stdout
    assert "| 20260101_100000-0500 |" in out


def test_pipes_are_escaped_in_every_cell(tmp_path: Path) -> None:
    """A pipe in the message or the path is escaped so the table keeps four columns."""
    folder = tmp_path / "a|b"
    folder.mkdir()
    _draft(folder, "20260101_100000+0200", "left | right")
    row = next(ln for ln in _run(folder, "list").stdout.split("\n") if "left" in ln)
    assert "left \\| right" in row and "a\\|b" in row
    assert len(row.replace("\\|", "").split("|")) == 6


def test_table_headers(tmp_path: Path) -> None:
    """The columns are id, date, first line (search: first line // first line with a keyword) and path; no project."""
    _draft(tmp_path, "20260101_100000+0200", "hello")
    listed = _run(tmp_path, "list").stdout.split("\n")
    assert listed[:2] == ["| id | date | first line | path |", "| --- | --- | --- | --- |"]
    searched = _run(tmp_path, "search", "hello").stdout.split("\n")
    assert searched[:2] == [
        "| id | date | first line // first line with a keyword | path |",
        "| --- | --- | --- | --- |",
    ]


def test_draft_with_empty_project_root_is_listed(tmp_path: Path) -> None:
    """A draft whose project-root is empty, bare or JSON-quoted as the mod writes it, is listed."""
    _draft(tmp_path, "20260101_100000+0200", "bare empty", "")
    _mod_draft(tmp_path, "20261023_101010+0200-aaaaaaaaaaaa", "", "", "command", "", "quoted empty")
    out = _run(tmp_path, "list").stdout
    assert "bare empty" in out and "quoted empty" in out and "2 of 2" in out


def test_draft_naming_another_project_root_is_listed(tmp_path: Path) -> None:
    """A draft whose project-root names another folder (pushed from another clone) is listed: the folder is the project."""
    project = tmp_path / "project"
    _draft(_drafts_of(project), "20260101_100000+0200", "from another clone", str(tmp_path / "another-clone"))
    env = _project_env(tmp_path / "fakehome", tmp_path)
    out = _run_in(tmp_path, env, "list", "--project", str(project)).stdout
    assert "from another clone" in out and "1 of 1" in out


def test_outside_git_the_working_directory_folder_is_read(tmp_path: Path) -> None:
    """Without git and without --project, the working directory's drafts folder is read, not one above or below it."""
    work = tmp_path / "work"
    _draft(_drafts_of(work), "20260101_100000+0200", "at work")
    _draft(_drafts_of(work / "sub"), "20260102_100000+0200", "in subfolder")
    # HOME and GIT_CEILING_DIRECTORIES keep git from finding a repository above tmp_path.
    env = _project_env(tmp_path / "fakehome", tmp_path)
    out = _run_in(work, env, "list").stdout
    assert "at work" in out and "in subfolder" not in out
    out = _run_in(work / "sub", env, "list").stdout
    assert "in subfolder" in out and "at work" not in out


def test_in_a_repository_the_root_folder_is_read_also_from_a_subfolder(tmp_path: Path) -> None:
    """In a git repository without --project, the repository root's drafts folder is read, also from a subfolder."""
    repo = tmp_path / "repo"
    _draft(_drafts_of(repo), "20260101_100000+0200", "at root")
    # A decoy: the subfolder has a drafts folder of its own, which a rule that reads the working directory would list.
    _draft(_drafts_of(repo / "sub"), "20260102_100000+0200", "in subfolder")
    env = _project_env(tmp_path / "fakehome", tmp_path.parent)
    subprocess.run([GIT, "init", "-q"], cwd=repo, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S)
    for cwd in (repo, repo / "sub"):
        out = _run_in(cwd, env, "list").stdout
        assert "at root" in out and "in subfolder" not in out, cwd


def test_a_repository_at_the_home_folder_reads_the_working_directory_folder(tmp_path: Path) -> None:
    """A git repository whose root is HOME is no project root: from a subfolder, that subfolder's drafts folder is read."""
    home = tmp_path / "home"
    # A decoy: the drafts folder a rule that takes the repository root would read.
    _draft(_drafts_of(home), "20260101_100000+0200", "at root")
    _draft(_drafts_of(home / "sub"), "20260102_100000+0200", "in subfolder")
    env = _project_env(home, tmp_path.parent)
    subprocess.run([GIT, "init", "-q"], cwd=home, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S)
    out = _run_in(home / "sub", env, "list").stdout
    assert "in subfolder" in out and "at root" not in out


def test_linked_worktree_reads_the_main_working_trees_folder(tmp_path: Path) -> None:
    """From a linked git worktree, also from a subfolder of it, the main working tree's drafts folder is read."""
    repo = tmp_path / "repo"
    linked = tmp_path / "linked"
    repo.mkdir()
    env = _project_env(tmp_path / "fakehome", tmp_path.parent)
    # The fake HOME holds no git identity, and `git worktree add` needs a commit to check out.
    identity = ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false"]
    subprocess.run([GIT, "init", "-q"], cwd=repo, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S)
    subprocess.run(
        [GIT, *identity, "commit", "-q", "--allow-empty", "-m", "first"],
        cwd=repo,
        env=env,
        check=True,
        timeout=SUBPROCESS_TIMEOUT_S,
    )
    subprocess.run(
        [GIT, "worktree", "add", "-q", str(linked)], cwd=repo, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S
    )
    _draft(_drafts_of(repo), "20260101_100000+0200", "in main tree")
    # A decoy: the linked worktree's own drafts folder, which `git rev-parse --show-toplevel` would lead to.
    _draft(_drafts_of(linked), "20260102_100000+0200", "in linked tree")
    for cwd in (linked, linked / "design"):
        out = _run_in(cwd, env, "list").stdout
        assert "in main tree" in out and "in linked tree" not in out, cwd


def test_home_folder_is_no_project(tmp_path: Path) -> None:
    """The home folder as base (the default, --project, through a link, a repository there) exits 2 with one error line."""
    home = tmp_path / "home"
    # The folder exists and holds a draft, so exit 2 cannot come from "folder not found" and a read would show a row.
    _draft(_drafts_of(home), "20260101_100000+0200", "in home")
    link = tmp_path / "link-to-home"
    link.symlink_to(home)
    env = _project_env(home, tmp_path.parent)
    runs = [
        _run_in(home, env, "list"),
        _run_in(tmp_path, env, "list", "--project", str(home)),
        _run_in(tmp_path, env, "search", "home", "--project", str(link)),
    ]
    subprocess.run([GIT, "init", "-q"], cwd=home, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S)
    runs.append(_run_in(home, env, "list"))
    for number, result in enumerate(runs):
        assert result.returncode == 2, number
        assert result.stderr.startswith("error: the home folder is no project"), number
        assert result.stderr.count("\n") == 1, number
        assert result.stdout == "", number


def test_filesystem_root_is_no_project(tmp_path: Path) -> None:
    """--project naming a filesystem root exits 2 with one error line that says why."""
    env = _project_env(tmp_path / "fakehome", tmp_path)
    result = _run_in(tmp_path, env, "list", "--project", tmp_path.anchor)
    assert result.returncode == 2
    assert result.stderr.startswith("error: the top of the filesystem is no project")
    assert result.stderr.count("\n") == 1
    assert result.stdout == ""


def test_override_is_read_even_under_the_home_folder(tmp_path: Path) -> None:
    """REQUIREMENTS_DRAFTS_DIR names the folder itself: it is read without the no-project rule, even under HOME."""
    home = tmp_path / "home"
    folder = _drafts_of(home)
    _draft(folder, "20260101_100000+0200", "in home")
    env = {**_project_env(home, tmp_path.parent), "REQUIREMENTS_DRAFTS_DIR": str(folder)}
    result = _run_in(home, env, "list")
    assert result.returncode == 0
    assert "in home" in result.stdout and "1 of 1" in result.stdout


def test_no_git_on_path_exits_2_with_one_error_line(tmp_path: Path) -> None:
    """Without git the project cannot be worked out: exit 2 and one error line; --project needs no git (TRDD-4MAG5EIW)."""
    empty = tmp_path / "empty-path"
    empty.mkdir()
    env = {**_project_env(tmp_path / "fakehome", tmp_path), "PATH": str(empty)}
    result = _run_in(tmp_path, env, "list")
    assert result.returncode == 2
    assert result.stderr == "error: git not found on PATH\n"
    assert result.stdout == ""
    _draft(_drafts_of(tmp_path / "project"), "20260101_100000+0200", "named")
    assert "named" in _run_in(tmp_path, env, "list", "--project", str(tmp_path / "project")).stdout


@pytest.mark.skipif(os.name == "nt", reason="the git that never answers is a POSIX shell script")
def test_a_git_that_does_not_answer_exits_2_with_one_error_line(tmp_path: Path) -> None:
    """A git that hangs is stopped by the script's own limit, with no fallback to the working directory (TRDD-D1VBBJC3)."""
    bin_folder = tmp_path / "bin"
    bin_folder.mkdir()
    slow = bin_folder / "git"
    slow.write_text("#!/bin/sh\nexec /bin/sleep 60\n", encoding="utf-8")
    slow.chmod(0o755)
    env = {**_project_env(tmp_path / "fakehome", tmp_path), "PATH": str(bin_folder), "PYTHONDONTWRITEBYTECODE": "1"}
    # The limit is lowered in the child, or this test would wait the full time of the script.
    code = "import sys; sys.path.insert(0, sys.argv.pop(1)); import drafts; drafts.GIT_TIMEOUT_S = 1; sys.exit(drafts.main())"
    result = subprocess.run(
        [sys.executable, "-c", code, str(SCRIPT.parent), "list"],
        capture_output=True,
        text=True,
        env=env,
        cwd=tmp_path,
        check=False,
        timeout=SUBPROCESS_TIMEOUT_S,
    )
    assert result.returncode == 2
    assert result.stderr == "error: git did not answer within 1 s\n"
    assert result.stdout == ""


def test_a_bare_repository_is_not_the_project(tmp_path: Path) -> None:
    """From a linked worktree of a bare repository the working directory is read, never the bare folder (TRDD-VKULA5PF)."""
    source = tmp_path / "source"
    bare = tmp_path / "bare.git"
    linked = tmp_path / "linked"
    source.mkdir()
    env = _project_env(tmp_path / "fakehome", tmp_path.parent)
    identity = ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false"]
    for cwd, args in (
        (source, ["init", "-q"]),
        (source, [*identity, "commit", "-q", "--allow-empty", "-m", "first"]),
        (tmp_path, ["clone", "-q", "--bare", str(source), str(bare)]),
        (bare, ["worktree", "add", "-q", str(linked)]),
    ):
        subprocess.run([GIT, *args], cwd=cwd, env=env, check=True, timeout=SUBPROCESS_TIMEOUT_S)
    # A decoy: the folder a rule that takes the first `worktree` line would read.
    _draft(_drafts_of(bare), "20260101_100000+0200", "in bare folder")
    _draft(_drafts_of(linked), "20260102_100000+0200", "in linked tree")
    out = _run_in(linked, env, "list").stdout
    assert "in linked tree" in out and "in bare folder" not in out


def test_mod_copy_matches_logic_ts(tmp_path: Path) -> None:
    """The field keys of renderDraft in logic.ts, in order, equal those _mod_draft writes; END_LINE equals END."""
    source = (Path(__file__).resolve().parent.parent / "hooks/requirements-drafts/logic.ts").read_text(encoding="utf-8")
    body = source.split("export function renderDraft", 1)[1].split("\n}\n", 1)[0]
    ts_keys = re.findall(r"field\('([^']+)'", body)
    end_line = re.search(r"export const END_LINE = '([^']+)'", source)
    assert end_line is not None and end_line.group(1) == END
    written = _mod_draft(
        tmp_path, "20261023_101010+0200-aaaaaaaaaaaa", str(tmp_path / "project"), "m", "row", "terminal", "t"
    )
    py_keys = [ln.split(":", 1)[0] for ln in written.read_text(encoding="utf-8").split("\n")[1:9]]
    assert ts_keys == py_keys and len(ts_keys) == 8


def test_drafts_folder_matches_logic_ts() -> None:
    """DRAFTS_FOLDER of drafts.py equals DRAFTS_FOLDER of logic.ts, and both equal the folder these tests build."""
    root = Path(__file__).resolve().parent.parent
    mod_source = (root / "hooks/requirements-drafts/logic.ts").read_text(encoding="utf-8")
    in_mod = re.search(r"^export const DRAFTS_FOLDER = '([^']+)'$", mod_source, re.MULTILINE)
    in_script = re.search(r'^DRAFTS_FOLDER = "([^"]+)"$', SCRIPT.read_text(encoding="utf-8"), re.MULTILINE)
    assert in_mod is not None and in_script is not None
    assert in_mod.group(1) == in_script.group(1) == DRAFTS_FOLDER


def test_drafts_skills_grant_and_run_only_the_shipped_script() -> None:
    """Both drafts skills run and grant only ${CLAUDE_PLUGIN_ROOT}/skills/mods-requirements-drafts-list/scripts/drafts.py, which is executable; no bare Bash grant (TRDD-5K39BFLR)."""
    root = Path(__file__).resolve().parent.parent
    base = 'python3 -I "${CLAUDE_PLUGIN_ROOT}/skills/mods-requirements-drafts-list/scripts/drafts.py"'
    expected = {"list": {f"{base} list", f"{base} list *"}, "search": {f"{base} search *"}}
    for skill, verb in (("mods-requirements-drafts-list", "list"), ("mods-requirements-drafts-search", "search")):
        text = (root / f"skills/{skill}/SKILL.md").read_text(encoding="utf-8")
        grant = re.search(r"^allowed-tools: (.+)$", text, re.MULTILINE)
        assert grant is not None, skill
        rules = re.findall(r"Bash\(([^)]*)\)", grant.group(1))
        # A bare `Bash` grant lets the model run any command while the skill is active, so every
        # entry must be a scoped Bash(...) rule naming the one script this skill runs.
        assert rules and re.sub(r"Bash\([^)]*\)", "", grant.group(1)).strip(" ,") == "", skill
        # An exact set: a prefix match would accept list-evil or searchfoo.
        assert set(rules) == expected[verb], (skill, rules)
        paths = set(re.findall(r'\$\{CLAUDE_PLUGIN_ROOT\}/([^"\s`]+)', text))
        assert paths == {"skills/mods-requirements-drafts-list/scripts/drafts.py"}, (skill, paths)
        script = root / "skills/mods-requirements-drafts-list/scripts/drafts.py"
        assert script.is_file() and os.access(script, os.X_OK)


def test_every_button_in_the_mod_is_bracketed() -> None:
    """No Button in the mod sets `plain`, so the terminal draws each one as `[ label ]` (user ruling: CLI buttons are bracketed)."""
    mod = Path(__file__).resolve().parent.parent / "hooks/requirements-drafts"
    sources = sorted(mod.glob("*.ts"))
    assert sources
    buttons = 0
    for source in sources:
        text = source.read_text(encoding="utf-8")
        buttons += text.count("Button({")
        # Any `plain:` key in the mod source fails, not only one inside a Button call: no other element the
        # mod draws takes it, so the wider check cannot red on correct code and cannot miss a Button.
        assert re.search(r"\bplain\s*:", text) is None, f"{source.name} sets a plain prop"
    # The row button and the picker buttons: a guard that finds no Button checks nothing.
    assert buttons >= 2
