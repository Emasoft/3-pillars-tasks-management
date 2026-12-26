"""Run this plugin's Node/TypeScript suite from pytest (TRDD-P3A58658).

WHY this file exists: the plugin's product is TypeScript bundled into bin/lib/*.mjs, and its real checks are
`npm run lint` (eslint), `npm run typecheck` (tsc against tests/typecheck-baseline.txt) and `npm test`
(scripts/check-bundles.mjs, the build, then `node --test tests/*.test.mjs`).
The CPV canonical pipeline runs only pytest: scripts/publish.py stage 4 and gate G4, and the test jobs of
.github/workflows/ci.yml and release.yml. Without this file that pipeline would go green having run none of
the Node suite.

The hooks-kit case runs `npm run test:hooks` (`node scripts/test-hooks.mjs`, which runs
`claude plugin test` on the git file set, the mods kit tests under hooks/tests/, TRDD-HDBB2NNO): it
FAILS under CI when the claude CLI is missing and skips only on a local machine without it.
A missing npm or node_modules/ FAILS here and never skips: a suite that did not run is not a suite that passed.
`npm test` rebuilds bin/lib/ in place; when bin/lib/ already matches src/ (which scripts/check-bundles.mjs, the first
step of `npm test`, enforces) the rebuild writes identical bytes, so the tree publish.py checks stays clean.
"""

import os
import shutil
import subprocess
from pathlib import Path

import pytest
from own_temp import own_temp_folder

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.parametrize(
    "npm_args",
    [["run", "lint"], ["run", "typecheck"], ["test"], ["run", "test:hooks"]],
    ids=["eslint", "tsc", "npm-test", "hooks-kit"],
)
def test_node_suite(npm_args: list[str]) -> None:
    """Each Node check of the plugin exits 0 (eslint, tsc baseline gate, the node --test suite, the hooks kit tests)."""
    # TRDD-HDBB2NNO: hooks/tests/*.test.ts run only under `claude plugin test` (here via
    # scripts/test-hooks.mjs, which runs it on the git file set); without this case no
    # gate (npm test, publish.py, CI) ran them. Under CI (GitHub sets CI=true) a missing claude CLI
    # FAILS, so CI cannot go green without the kit having run; on a local machine without the CLI it
    # skips, because it is a separate install that ci.yml sets up.
    if npm_args == ["run", "test:hooks"] and shutil.which("claude") is None:
        if os.environ.get("CI"):
            pytest.fail("claude is not on PATH in CI, so `claude plugin test` cannot run the hooks kit tests")
        pytest.skip("claude is not on PATH, so `claude plugin test` cannot run the hooks kit tests")
    npm = shutil.which("npm")
    assert npm is not None, "npm is not on PATH, so the Node suite cannot run"
    assert (ROOT / "node_modules").is_dir(), "node_modules/ is missing: run `npm ci --ignore-scripts` first"
    with own_temp_folder() as env:
        result = subprocess.run(
            [npm, *npm_args],
            cwd=ROOT,
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
    assert result.returncode == 0, (
        f"npm {' '.join(npm_args)} exited {result.returncode}\n"
        f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}"
    )
