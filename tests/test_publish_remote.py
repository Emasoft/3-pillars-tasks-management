"""Tests of publish._publish_remote, the publish-remote resolver (TRDD-72U6HB6I, CPV canon 5.32.1).

The resolver takes no flag argument: `--remote` reaches it through the module global `_publish_remote_override`
(main sets it right after the repo root is known), so these tests set that global. Offline: scratch git repos under
tmp_path, remotes are URLs that are never contacted.
"""

from __future__ import annotations

import importlib.util
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
sys.path.insert(0, str(SCRIPTS))
_SPEC = importlib.util.spec_from_file_location("publish_under_test_remote", SCRIPTS / "publish.py")
assert _SPEC is not None and _SPEC.loader is not None
pub = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(pub)


def git(repo: Path, *args: str) -> str:
    # nosec B607: git is resolved to its absolute path; the bare name is only a fallback when git is not on PATH.
    result = subprocess.run(
        [shutil.which("git") or "git", *args], cwd=str(repo), capture_output=True, text=True, check=True, timeout=60,
    )
    return result.stdout.strip()


@pytest.fixture()
def repo(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    root = tmp_path / "scratch"
    root.mkdir()
    git(root, "init", "-q")
    git(root, "remote", "add", "origin", "https://example.invalid/own/repo.git")
    git(root, "remote", "add", "fork", "https://example.invalid/fork/repo.git")
    # The resolver caches its answer and reads two inputs: reset all three for every test.
    monkeypatch.setattr(pub, "_publish_remote_cache", None)
    monkeypatch.setattr(pub, "_publish_remote_override", None)
    monkeypatch.delenv(pub._PUBLISH_REMOTE_ENV, raising=False)
    return root


def test_default_is_origin(repo: Path) -> None:
    assert pub._publish_remote(repo) == "origin"
    assert pub._publish_remote_source() == "default"


def test_default_is_returned_unchecked_without_an_origin_remote(tmp_path: Path, repo: Path) -> None:
    bare = tmp_path / "no-remote"
    bare.mkdir()
    git(bare, "init", "-q")
    assert pub._publish_remote(bare) == "origin"


def test_env_wins_over_the_default(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(pub._PUBLISH_REMOTE_ENV, "fork")
    assert pub._publish_remote(repo) == "fork"
    assert pub._publish_remote_source() == "$CPV_PUBLISH_REMOTE"


def test_empty_env_counts_as_unset(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(pub._PUBLISH_REMOTE_ENV, "")
    assert pub._publish_remote(repo) == "origin"


def test_flag_wins_over_env(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(pub._PUBLISH_REMOTE_ENV, "origin")
    monkeypatch.setattr(pub, "_publish_remote_override", "fork")
    assert pub._publish_remote(repo) == "fork"
    assert pub._publish_remote_source() == "--remote"


@pytest.mark.parametrize("bad", ["-x", "--upload-pack=evil", "", "a b"])
def test_invalid_name_is_refused(repo: Path, monkeypatch: pytest.MonkeyPatch, bad: str) -> None:
    monkeypatch.setattr(pub, "_publish_remote_override", bad)
    with pytest.raises(SystemExit) as exc:
        pub._publish_remote(repo)
    assert exc.value.code == 1


def test_unconfigured_remote_is_refused(repo: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]) -> None:
    monkeypatch.setenv(pub._PUBLISH_REMOTE_ENV, "nowhere")
    with pytest.raises(SystemExit) as exc:
        pub._publish_remote(repo)
    assert exc.value.code == 1
    assert "is not configured in this repository" in capsys.readouterr().out


def test_resolved_name_is_cached(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(pub, "_publish_remote_override", "fork")
    assert pub._publish_remote(repo) == "fork"
    monkeypatch.setattr(pub, "_publish_remote_override", "origin")
    assert pub._publish_remote(repo) == "fork"


@pytest.fixture()
def upstream_repo(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A repo whose ONLY remote is `upstream`: any leftover hardcoded `origin` has nothing to read."""
    root = tmp_path / "upstream-only"
    root.mkdir()
    git(root, "init", "-q")
    git(root, "remote", "add", "upstream", "https://github.com/acme/widget.git")
    monkeypatch.setattr(pub, "_publish_remote_cache", None)
    monkeypatch.setattr(pub, "_publish_remote_override", "upstream")
    monkeypatch.delenv(pub._PUBLISH_REMOTE_ENV, raising=False)
    return root


def test_slug_helpers_read_the_publish_remote_url(upstream_repo: Path) -> None:
    assert pub._get_remote_slug(upstream_repo) == "acme/widget"
    assert pub._current_repo_slug(upstream_repo) == "acme/widget"
    assert pub._resolve_owner_repo(upstream_repo) == ("acme", "widget")


def _record_git_argv(monkeypatch: pytest.MonkeyPatch, stdout: str = "") -> list[list[str]]:
    """Replace subprocess.run (offline) with a recorder that answers every call with exit 0."""
    calls: list[list[str]] = []

    def fake_run(cmd: list[str], *args: object, **kwargs: object) -> subprocess.CompletedProcess[str]:
        calls.append([str(part) for part in cmd])
        return subprocess.CompletedProcess(cmd, 0, stdout=stdout, stderr="")

    monkeypatch.setattr(pub.subprocess, "run", fake_run)
    return calls


def test_remote_tag_state_asks_the_publish_remote(upstream_repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    assert pub._publish_remote(upstream_repo) == "upstream"  # primes the cache before git is recorded
    calls = _record_git_argv(monkeypatch, stdout="abc123\trefs/tags/v1\n")
    assert pub._remote_tag_state(upstream_repo, "v1") is True
    assert [argv[1:] for argv in calls] == [["ls-remote", "--tags", "upstream", "refs/tags/v1"]]


def test_read_remote_version_reads_publish_remote_refs(upstream_repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    assert pub._publish_remote(upstream_repo) == "upstream"
    calls = _record_git_argv(monkeypatch, stdout="{\"version\": \"1.2.3\"}")
    assert pub._read_remote_version(upstream_repo) == "1.2.3"
    assert calls and all(argv[2].startswith("upstream/") for argv in calls)


def test_main_sets_the_override_from_the_flag(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # --install-hook returns 1 at once here (no git-hooks/ in the scratch repo); the point is the
    # order: the remote is chosen from --remote before any mode runs.
    monkeypatch.chdir(repo)
    monkeypatch.setattr(sys, "argv", ["publish.py", "--install-hook", "--remote", "fork"])
    assert pub.main() == 1
    assert pub._publish_remote_override == "fork"
    assert pub._publish_remote_cache == "fork"


def test_main_refuses_an_unconfigured_flag_remote_before_any_mode(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.chdir(repo)
    monkeypatch.setattr(sys, "argv", ["publish.py", "--install-hook", "--remote", "nowhere"])
    with pytest.raises(SystemExit) as exc:
        pub.main()
    assert exc.value.code == 1



def test_push_argv_and_gate_child_env_carry_the_publish_remote(upstream_repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    assert pub._publish_remote(upstream_repo) == "upstream"
    pushes: list[tuple[list[str], dict[str, str] | None]] = []

    def fake_git_with_retry(cmd: list[str], **kwargs: object) -> subprocess.CompletedProcess[str]:
        pushes.append((list(cmd), kwargs.get("env")))  # type: ignore[arg-type]
        return subprocess.CompletedProcess(cmd, 0, stdout="", stderr="")

    monkeypatch.setattr(pub, "git_with_retry", fake_git_with_retry)
    monkeypatch.setattr(pub, "_dependency_tag_name", lambda root, ver: None)
    monkeypatch.setattr(pub, "_head_commit_message", lambda root: "chore: bump version to 1.0.0")
    monkeypatch.setattr(pub, "_git_porcelain_clean", lambda root: True)
    monkeypatch.setattr(pub, "_local_tag_exists", lambda root, tag: True)
    monkeypatch.setattr(pub, "_ensure_tag_at_head", lambda root, tag, message: True)
    monkeypatch.setattr(pub, "_ensure_gh_auth", lambda owner, repo: None)
    monkeypatch.setattr(pub, "_remote_tag_exists", lambda root, tag: True)
    pub.stage_commit_and_push(upstream_repo, "1.0.0", False)
    assert [cmd[-4:] for cmd, _ in pushes] == [["--atomic", "upstream", "HEAD", "v1.0.0"]]
    env = pushes[0][1]
    assert env is not None and env[pub._PUBLISH_REMOTE_ENV] == "upstream"
    assert pub._PUBLISH_REMOTE_ENV not in os.environ  # the child env only, never os.environ (#231)


def test_gh_release_is_pinned_to_the_publish_remote_repo(upstream_repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    assert pub._publish_remote(upstream_repo) == "upstream"
    calls: list[list[str]] = []

    def fake_gh_with_retry(cmd: list[str], **kwargs: object) -> subprocess.CompletedProcess[str]:
        calls.append(list(cmd))
        return subprocess.CompletedProcess(cmd, 0, stdout="", stderr="")

    monkeypatch.setattr(pub, "gh_with_retry", fake_gh_with_retry)
    monkeypatch.setattr(pub, "_ensure_gh_auth", lambda owner, repo: None)
    monkeypatch.setattr(pub.shutil, "which", lambda name: "/usr/bin/" + name)
    pub.stage_gh_release(upstream_repo, "1.0.0", False)
    assert calls and calls[0][calls[0].index("--repo") + 1] == "acme/widget"
