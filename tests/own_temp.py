"""One temp folder for each run of the Node suite, and an end for the ones that killed runs left (TRDD-MIONPPG9).

The Node tests remove their temp folders in `after` hooks, which never run when the suite is killed: publish.py ends a
suite that runs past its time limit. So the whole run gets one folder, named after its process group, and the next run
removes the folders of the groups that are gone.
"""

import os
import re
import shutil
import tempfile
import warnings
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

_NAME = re.compile(r"3p-t-(\d+)-")


def _is_running(group: int) -> bool:
    # The group and not the process that made the folder: a killed pytest leaves npm and the tests going for a while.
    try:
        os.killpg(group, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def _remove(folder: Path) -> None:
    # Some tests take the rights away from a folder, and a killed one does not give them back.
    try:
        shutil.rmtree(folder)
    except OSError as error:
        # pytest shows a warning also when every test passes.
        warnings.warn(f"temp folder {folder} not removed: {error}", stacklevel=2)


def remove_left_over(base: Path) -> None:
    """Removes the folders in `base` whose run is gone. One that has a process left, or another owner, stays."""
    for folder in base.iterdir():
        made_by = _NAME.match(folder.name)
        try:
            ours = made_by is not None and not folder.is_symlink() and folder.stat().st_uid == os.getuid()
        except FileNotFoundError:
            continue  # another run was faster
        if made_by and ours and not _is_running(int(made_by[1])):
            _remove(folder)


@contextmanager
def own_temp_folder() -> Iterator[dict[str, str]]:
    """The environment of a run with a temp folder of its own, which goes when the run ends."""
    base = Path(tempfile.gettempdir())
    remove_left_over(base)
    folder = tempfile.mkdtemp(prefix=f"3p-t-{os.getpgrp()}-", dir=base)
    try:
        yield {**os.environ, "TMPDIR": folder, "TEMP": folder, "TMP": folder}
    finally:
        _remove(Path(folder))
