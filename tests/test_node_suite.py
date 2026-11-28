"""Run this plugin's Node/TypeScript suite from pytest (TRDD-P3A58658).

WHY this file exists: the plugin's product is TypeScript bundled into bin/lib/*.mjs, and its real checks are
`npm run lint` (eslint), `npm run typecheck` (tsc against tests/typecheck-baseline.txt) and `npm test`
(scripts/check-bundles.mjs, the better-sqlite3 binding check, the build, then `node --test tests/*.test.mjs`).
The CPV canonical pipeline runs only pytest: scripts/publish.py stage 4 and gate G4, and the test jobs of
.github/workflows/ci.yml and release.yml. Without this file that pipeline would go green having run none of
the Node suite.

A missing npm or node_modules/ FAILS here and never skips: a suite that did not run is not a suite that passed.
`npm test` rebuilds bin/lib/ in place; when bin/lib/ already matches src/ (which scripts/check-bundles.mjs, the first
step of `npm test`, enforces) the rebuild writes identical bytes, so the tree publish.py checks stays clean.
"""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.parametrize(
    "npm_args",
    [["run", "lint"], ["run", "typecheck"], ["test"]],
    ids=["eslint", "tsc", "npm-test"],
)
def test_node_suite(npm_args: list[str]) -> None:
    """Each Node check of the plugin exits 0 (eslint, tsc baseline gate, the node --test suite)."""
    npm = shutil.which("npm")
    assert npm is not None, "npm is not on PATH, so the Node suite cannot run"
    assert (ROOT / "node_modules").is_dir(), "node_modules/ is missing: run `npm ci` first"
    result = subprocess.run(
        [npm, *npm_args],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, (
        f"npm {' '.join(npm_args)} exited {result.returncode}\n"
        f"--- stdout ---\n{result.stdout}\n--- stderr ---\n{result.stderr}"
    )
