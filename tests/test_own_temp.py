"""The temp folder of a run of the Node suite goes with the run, also when the run is killed (TRDD-MIONPPG9)."""

import os
import signal
import subprocess
import sys
import time
from pathlib import Path

import pytest
from own_temp import own_temp_folder, remove_left_over

# A run in a process group of its own: it takes a folder, starts a child that outlives it, and says both.
RUN = """
import subprocess, sys
from own_temp import own_temp_folder
with own_temp_folder() as env:
    child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(300)"], env=env)
    print(env["TMPDIR"], child.pid, flush=True)
    child.wait()
"""


def _start(base: Path) -> tuple[subprocess.Popen[str], Path, int]:
    env = {**os.environ, "TMPDIR": str(base), "PYTHONPATH": str(Path(__file__).parent)}
    run = subprocess.Popen(
        [sys.executable, "-c", RUN], env=env, stdout=subprocess.PIPE, text=True, start_new_session=True
    )
    assert run.stdout is not None
    folder, child = run.stdout.readline().split()
    return run, Path(folder), int(child)


def _until_gone(group: int) -> None:
    for _ in range(3000):
        try:
            os.killpg(group, 0)
        except ProcessLookupError:
            return
        except PermissionError:
            # macOS says so while an ended process waits to be cleared away. The cleanup takes that for a process that is there, so
            # this waits it out too (very likely what failed on a runner of GitHub, 2026-12-25).
            pass
        time.sleep(0.02)
    pytest.fail("the processes of the run did not end")


def test_the_folder_of_a_killed_run_goes_once_its_last_process_is_gone(tmp_path: Path) -> None:
    run, folder, child = _start(tmp_path)
    try:
        assert folder.parent == tmp_path and folder.is_dir()
        remove_left_over(tmp_path)
        assert folder.is_dir(), "the folder of a run that goes on was removed"
        run.kill()
        run.wait()
        remove_left_over(tmp_path)
        assert folder.is_dir(), "a child of the killed run still works in it"
        os.kill(child, signal.SIGKILL)
        _until_gone(run.pid)
        remove_left_over(tmp_path)
        assert not folder.exists()
    finally:
        try:
            os.killpg(run.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            pass


def test_the_folder_goes_at_the_end_and_nothing_else_is_touched(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr("tempfile.tempdir", str(tmp_path))
    # No process group has this number: it is above the limit of macOS (99998) and of Linux (4194304).
    others = [tmp_path / name for name in ("3p-t-", "3p-other-99999999-x", "x-3p-t-99999999-x")]
    for other in others:
        other.mkdir()
    target = tmp_path / "target"
    target.mkdir()
    (tmp_path / "3p-t-99999999-link").symlink_to(target)
    (tmp_path / "3p-t-99999999-old").mkdir()
    with own_temp_folder() as env:
        folder = Path(env["TMPDIR"])
        assert folder.is_dir() and env["TMP"] == env["TEMP"] == str(folder)
        assert not (tmp_path / "3p-t-99999999-old").exists()
    assert not folder.exists()
    assert all(other.is_dir() for other in [*others, target])


def test_a_folder_that_cannot_be_removed_is_named_and_stops_nothing(tmp_path: Path) -> None:
    if os.getuid() == 0:
        pytest.skip("root can remove every folder")
    locked = tmp_path / "3p-t-99999999-locked"
    (locked / "inner").mkdir(parents=True)
    (locked / "inner" / "file").touch()
    (locked / "inner").chmod(0o500)
    (tmp_path / "3p-t-99999999-z").mkdir()
    try:
        with pytest.warns(UserWarning, match="3p-t-99999999-locked not removed"):
            remove_left_over(tmp_path)
        assert not (tmp_path / "3p-t-99999999-z").exists()
    finally:
        (locked / "inner").chmod(0o700)
