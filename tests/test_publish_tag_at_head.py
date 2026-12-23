"""Tests of publish._ensure_tag_at_head, the tag-at-HEAD check (TRDD-72U6HB6I, CPV canon 5.32.1).

The check must fail closed: a tag that cannot be resolved to a commit, or a tag behind HEAD whose remote cannot be
read, is a refusal and never "already at HEAD". Offline: every git call runs in a scratch repo under tmp_path, with
no remote configured.
"""

from __future__ import annotations

import importlib.util
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
sys.path.insert(0, str(SCRIPTS))
_SPEC = importlib.util.spec_from_file_location("publish_under_test", SCRIPTS / "publish.py")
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
    # publish.py names its remote in this variable for the pre-push hook, which runs these tests too. The scratch repo has no remote, so
    # with the variable set the check exits instead of answering, and every push of a release was refused (TRDD-OP62G7QK).
    monkeypatch.delenv("CPV_PUBLISH_REMOTE", raising=False)
    root = tmp_path / "scratch"
    root.mkdir()
    git(root, "init", "-q")
    git(root, "config", "user.name", "Test")
    git(root, "config", "user.email", "test@example.invalid")
    git(root, "config", "commit.gpgsign", "false")
    git(root, "config", "tag.gpgsign", "false")
    git(root, "config", "core.hooksPath", str(tmp_path / "no-hooks"))
    (root / "a.txt").write_text("one\n")
    git(root, "add", "a.txt")
    git(root, "commit", "-q", "-m", "first")
    return root


def test_annotated_tag_at_head_returns_true(repo: Path) -> None:
    git(repo, "tag", "-a", "v1", "-m", "release")
    assert pub._ensure_tag_at_head(repo, "v1", "release") is True


def test_tag_that_cannot_resolve_to_a_commit_returns_false(repo: Path) -> None:
    # A lightweight tag on a TREE object: it exists, but has no commit behind it.
    git(repo, "tag", "bad", "HEAD^{tree}")
    assert pub._ensure_tag_at_head(repo, "bad", "release") is False


def test_tag_behind_head_with_unreadable_remote_returns_false_and_stays(repo: Path) -> None:
    git(repo, "tag", "-a", "v1", "-m", "release")
    old_sha = git(repo, "rev-parse", "v1^{commit}")
    (repo / "a.txt").write_text("two\n")
    git(repo, "commit", "-q", "-am", "second")
    assert git(repo, "rev-parse", "HEAD") != old_sha
    assert pub._ensure_tag_at_head(repo, "v1", "release") is False
    assert git(repo, "rev-parse", "v1^{commit}") == old_sha


def test_unresolvable_head_returns_false(repo: Path) -> None:
    git(repo, "tag", "-a", "v1", "-m", "release")
    # Point HEAD at a branch that has no commit: the tag resolves, HEAD does not.
    git(repo, "symbolic-ref", "HEAD", "refs/heads/unborn")
    assert pub._ensure_tag_at_head(repo, "v1", "release") is False


def test_install_hook_returns_1_when_git_config_times_out(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # TRDD-72U6HB6I: a hung `git config core.hooksPath` must fail like a non-zero exit, not hang or raise.
    (repo / "git-hooks").mkdir()
    (repo / "git-hooks" / "pre-push").write_text("#!/bin/sh\nexit 0\n")

    def hung(cmd: list[str], **kwargs: object) -> None:
        assert kwargs.get("timeout") == pub._GIT_TIMEOUT_S
        raise subprocess.TimeoutExpired(cmd, pub._GIT_TIMEOUT_S)

    monkeypatch.setattr(pub.subprocess, "run", hung)
    assert pub.install_hook(repo) == 1
