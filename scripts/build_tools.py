#!/usr/bin/env python3
"""Build the tool bundles bin/lib/<tool>.mjs from src/ (TRDD-P0F9IGRW). Written to run on macOS, Linux and Windows;
run so far on macOS only (the Linux and Windows CI run is increment 6 of the TRDD).

    python3 scripts/build_tools.py [--check] [--deps-dir DIR] [--node PATH]

    (no option)  build bin/lib/<tool>.mjs for this platform
    --check      build in memory and compare with bin/lib/ (scripts/check-bundles.mjs); writes nothing in bin/lib/, but
                 still fills the deps folder
    --deps-dir   the build-deps folder; default <data dir>/build-deps. An installed copy derives its data dir from its own
                 path, as the bin/ launchers do (<config>/plugins/data/<plugin>-<marketplace>); a dev checkout uses
                 CLAUDE_PLUGIN_DATA when that data dir is this plugin's own, else <plugin>/.deps/build-deps
    --node       the Node to run; default: the first Node in the range of package.json engines.node found on PATH, in
                 THREEP_NODE_CANDIDATES (or the fixed candidates), in nvm, or through fnm

Exit 0: built, or the check passed. Exit 1: the build or the check failed. Exit 2: a usage or environment error (no
Node in range, no npm, a refused deps folder, a lock held by another build).

WHY this script exists: the plugin ships its bundles prebuilt, so a normal install never builds. This script is for a
user who changed src/ or wants to recompile, and for CI. It is plain Python with the standard library only (no bash, so
it runs on Windows) and stays Python 3.8 compatible (macOS ships python3 3.9).

WHY the build-deps folder: the build-only libraries (esbuild, gray-matter, js-yaml) are installed there by npm ci from
scripts/build-deps/, and only when a build or a check runs. Nothing is written into the plugin's own node_modules, which
an installed plugin does not have. The folder also gets a fresh copy of src/ and tsconfig.json, and build-options.mjs
builds from it (THREEP_BUILD_DEPS): esbuild writes every module's path into the bundle relative to its working
directory, so src/ and node_modules must sit side by side under one root for the bundles to match the tracked ones
byte for byte. scripts/build-deps/package.json says "type": "module" like the plugin root: without it esbuild treats
src/ as CommonJS-interop code and every bundle differs by a few bytes (measured 2026-11-28).

WHY the deps folder guard: the copy of src/ replaces <deps>/src. A folder that is not empty and has no marker file
written by this script is refused, so --deps-dir pointing at a source tree can never delete real files.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Iterable, Iterator, List, Mapping, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_DIR = ROOT / "scripts" / "build-deps"
MANIFEST_FILES = ("package.json", "package-lock.json")
# Written into every folder this script owns; its presence is what allows <deps>/src to be replaced.
MARKER = ".build-tools-deps"
MARKER_HEAD = "build-deps folder of scripts/build_tools.py; generated, safe to delete\n"
LOCK = ".build-tools.lock"
LOCK_WAIT_S = 120
LOCK_STALE_S = 600
PROBE_TIMEOUT_S = 15
NPM_TIMEOUT_S = 900
BUILD_TIMEOUT_S = 600
POSIX_NODE_CANDIDATES = ("/opt/homebrew/opt/node@22/bin/node", "/opt/homebrew/bin/node", "/usr/local/bin/node")


class BuildError(Exception):
    """An environment or usage problem: the script exits 2 with this message."""


def say(message: str) -> None:
    print(f"build_tools: {message}", file=sys.stderr, flush=True)


def read_json(path: Path, *keys: str) -> Any:
    """The value at keys in the JSON file at path. A missing file, bad JSON or a missing key exits 2, not a traceback."""
    try:
        value: Any = json.loads(path.read_text(encoding="utf-8"))
        for key in keys:
            value = value[key]
    except (OSError, ValueError, KeyError, TypeError) as err:
        raise BuildError(f"cannot read {'.'.join(keys)} from {path}: {err!r}") from None
    return value


def engine_range(spec: str) -> Tuple[int, int]:
    """The Node majors allowed by an engines.node string of the form ">=A[.x[.y]] <B[.0[.0]]", as (A, B - 1).

    One source for the range: package.json. Any other form is refused instead of guessed."""
    m = re.fullmatch(r">=(\d+)(?:\.\d+){0,2}\s+<(\d+)(?:\.0){0,2}", spec.strip())
    if not m:
        raise BuildError(f"package.json engines.node is {spec!r}; expected the form >=A.0.0 <B.0.0")
    lo, hi = int(m.group(1)), int(m.group(2)) - 1
    if hi < lo:
        raise BuildError(f"package.json engines.node {spec!r} allows no Node major")
    return lo, hi


def node_version(node: str) -> Optional[str]:
    """The version a Node binary reports (for example "26.13.1"), or None when it does not answer."""
    try:
        # ubs:ignore probes a Node candidate (list argv, no shell); candidates come from --node, PATH and the documented dirs.
        out = subprocess.run([node, "-p", "process.versions.node"], capture_output=True, text=True,
                             timeout=PROBE_TIMEOUT_S, check=False)
    except (OSError, subprocess.SubprocessError):
        return None
    version = out.stdout.strip()
    return version if out.returncode == 0 and re.fullmatch(r"\d+\.\d+\.\d+", version) else None


def pick_node(candidates: Iterable[str], lo: int, hi: int) -> Optional[Tuple[str, str]]:
    """The first candidate that is an executable file reporting a major in lo..hi, as (path, version)."""
    for cand in candidates:
        if not cand or not os.path.isfile(cand) or not os.access(cand, os.X_OK):
            continue
        version = node_version(cand)
        if version is not None and lo <= int(version.split(".")[0]) <= hi:
            return cand, version
    return None


def _version_key(name: str) -> Tuple[int, ...]:
    return tuple(int(p) for p in re.findall(r"\d+", name)) or (0,)


def node_candidates(lo: int, hi: int, env: Optional[Mapping[str, str]] = None) -> Iterator[str]:
    """Where to look for a Node, in the order scripts/find-node.sh uses: PATH, THREEP_NODE_CANDIDATES (which, when set,
    even empty, replaces the fixed list), nvm newest first, then fnm by major. A generator: later sources are only
    probed when the earlier ones gave no Node in range."""
    env = os.environ if env is None else env
    on_path = shutil.which("node", path=env.get("PATH"))
    if on_path:
        yield on_path
    if "THREEP_NODE_CANDIDATES" in env:
        fixed = [c for c in env["THREEP_NODE_CANDIDATES"].split(os.pathsep) if c]
    elif os.name == "nt":
        fixed = [str(Path(env.get("ProgramFiles", r"C:\Program Files")) / "nodejs" / "node.exe")]
    else:
        fixed = list(POSIX_NODE_CANDIDATES)
    yield from fixed
    nvm: Optional[Path] = None
    exe = "node.exe" if os.name == "nt" else "bin/node"
    if os.name == "nt":
        if env.get("NVM_HOME"):
            nvm = Path(env["NVM_HOME"])
    else:
        nvm = Path(env.get("NVM_DIR") or Path.home() / ".nvm") / "versions" / "node"
    if nvm is not None and nvm.is_dir():
        for version_dir in sorted((d for d in nvm.iterdir() if d.name.startswith("v")), key=lambda d: _version_key(d.name),
                                  reverse=True):
            yield str(version_dir / exe)
    fnm = shutil.which("fnm", path=env.get("PATH"))
    if fnm:
        for major in range(hi, lo - 1, -1):
            try:
                # ubs:ignore runs the user's own fnm (list argv, no shell) to ask where its Node of this major is.
                out = subprocess.run([fnm, "exec", f"--using={major}", "node", "-p", "process.execPath"],
                                     capture_output=True, text=True, timeout=PROBE_TIMEOUT_S, check=False)
            except (OSError, subprocess.SubprocessError):
                continue
            if out.returncode == 0 and out.stdout.strip():
                yield out.stdout.strip()


def find_npm(node: str) -> str:
    """The npm installed beside the picked Node, else the npm on PATH."""
    beside = Path(node).parent / ("npm.cmd" if os.name == "nt" else "npm")
    if beside.is_file():
        return str(beside)
    on_path = shutil.which("npm")
    if on_path:
        return on_path
    raise BuildError(f"no npm beside {node} or on PATH; npm installs the build libraries")


def _inside(child: Path, parent: Path) -> bool:
    try:
        child.relative_to(parent)
        return True
    except ValueError:
        return False


def check_deps_dir(deps: Path) -> Optional[str]:
    """Why deps cannot be the build-deps folder, or None when it can: absent, empty, or carrying the marker file, and
    neither the plugin root, nor a folder that holds it, nor a folder inside its src/."""
    if deps == ROOT or _inside(ROOT, deps):
        return f"{deps} is the plugin root or holds it"
    if _inside(deps, ROOT / "src"):
        return f"{deps} is inside the plugin's src/"
    if deps.exists():
        if not deps.is_dir():
            return f"{deps} is not a folder"
        if not (deps / MARKER).is_file() and any(deps.iterdir()):
            return f"{deps} is not empty and has no {MARKER} marker, so this script does not own it"
    return None


def installed_data_dir(root: Path) -> Optional[Path]:
    """The data dir Claude Code gives the installed copy at root, or None when root is not an installed copy.

    An installed plugin lives at <config>/plugins/cache/<marketplace>/<plugin>/<version>, and its data dir is
    <config>/plugins/data/<id>, id being "<plugin>@<marketplace>" with every byte outside [A-Za-z0-9_-] replaced by "-".
    This is the derivation of the bin/ launchers, written down in bin/trddgrep; the node entries bin/<tool>.mjs apply it too,
    and tests/launcher-entry.test.mjs checks that the three agree.

    WHY the LAST /plugins/cache/ segment: a CLAUDE_CONFIG_DIR may itself sit under a path that holds /plugins/cache/, and
    the cache layout is always the tail of the path."""
    text = root.as_posix()
    segment = "/plugins/cache/"
    at = text.rfind(segment)
    if at < 0:
        return None
    start = at + len(segment)
    parts = text[start:].split("/")
    if len(parts) != 3 or not all(parts):
        return None
    marketplace, plugin, _version = parts
    # Per UTF-8 byte, as the launcher's tr does (measured on macOS: "café" gives "caf--"), so both name one dir.
    ident = re.sub(rb"[^A-Za-z0-9_-]", b"-", f"{plugin}@{marketplace}".encode("utf-8")).decode("ascii")
    # String concatenation, not Path(prefix) / ...: an empty prefix must give /plugins/data/<id>, as in the launcher.
    return Path(text[:at] + "/plugins/data/" + ident)


def default_deps_dir(env: Optional[Mapping[str, str]] = None, root: Path = ROOT) -> Path:
    """<data dir>/build-deps, the data dir being the one the bin/ launchers use; <root>/.deps/build-deps when a dev
    checkout has no data dir of its own.

    WHY an installed copy derives its data dir and ignores CLAUDE_PLUGIN_DATA: Claude Code documents the variable for
    hooks and MCP servers, not for a command run from the Bash tool, which has none or inherits another plugin's value; a
    hook of another plugin runs with that plugin's value too, and its name can even start with this plugin's name. Without
    the derivation, a bare run from the Bash tool put the build libraries into <plugin>/.deps inside the plugin cache. WHY a
    dev checkout keeps the name test: it has no cache path to derive from, and its own hook runs with a data dir named
    <name>-<marketplace>."""
    env = os.environ if env is None else env
    data = env.get("CLAUDE_PLUGIN_DATA", "")
    installed = installed_data_dir(root)
    if installed is not None:
        if data and Path(data) != installed:
            say(f"CLAUDE_PLUGIN_DATA is not the data dir of this installed copy; using {installed}")
        return installed / "build-deps"
    name = str(read_json(root / ".claude-plugin" / "plugin.json", "name"))
    if data and Path(data).name.startswith(f"{name}-"):
        return Path(data) / "build-deps"
    if data:
        fallback = root / ".deps"
        say(f"CLAUDE_PLUGIN_DATA={data} is not a data dir of {name}; using {fallback}")
    return root / ".deps" / "build-deps"


def manifest_stamp() -> str:
    """Hash of the build manifest and lockfile plus the platform: npm ci runs again when any of them changes."""
    digest = hashlib.sha256()
    for name in MANIFEST_FILES:
        digest.update((MANIFEST_DIR / name).read_bytes())
    return f"{digest.hexdigest()} {sys.platform} {platform.machine()}"


class DepsLock:
    """mkdir is atomic, so two builds into one folder never run npm ci or the copy at once. A lock older than
    LOCK_STALE_S belongs to a dead build and is broken."""

    def __init__(self, deps: Path) -> None:
        self.path = deps / LOCK

    def __enter__(self) -> "DepsLock":
        deadline = time.monotonic() + LOCK_WAIT_S
        while True:
            try:
                self.path.mkdir()
                return self
            except FileExistsError:
                try:
                    if time.time() - self.path.stat().st_mtime > LOCK_STALE_S:
                        self.path.rmdir()
                        continue
                except FileNotFoundError:
                    continue
                if time.monotonic() > deadline:
                    raise BuildError(f"another build holds {self.path} for over {LOCK_WAIT_S} s") from None
                time.sleep(1)

    def __exit__(self, *exc: object) -> None:
        try:
            self.path.rmdir()
        except FileNotFoundError:
            pass


def install_libraries(deps: Path, node: str, npm: str) -> None:
    """npm ci of scripts/build-deps/ into deps, skipped while the stamp in the marker matches."""
    stamp = manifest_stamp()
    marker = deps / MARKER
    if marker.read_text(encoding="utf-8") == MARKER_HEAD + stamp + "\n" and (deps / "node_modules" / "esbuild").is_dir():
        return
    for name in MANIFEST_FILES:
        shutil.copyfile(MANIFEST_DIR / name, deps / name)
    env = dict(os.environ, PATH=str(Path(node).parent) + os.pathsep + os.environ.get("PATH", ""))
    say(f"installing the build libraries into {deps} (npm ci)")
    # --ignore-scripts: no install script of a dependency runs; esbuild finds its platform binary without one.
    # ubs:ignore runs the npm beside the picked Node, else on PATH (list argv, no shell); installing the libraries is its job.
    run = subprocess.run([npm, "ci", "--ignore-scripts", "--no-fund"], cwd=str(deps), env=env, timeout=NPM_TIMEOUT_S,
                         check=False)
    if run.returncode != 0:
        raise BuildError(f"npm ci in {deps} failed (exit {run.returncode})")
    marker.write_text(MARKER_HEAD + stamp + "\n", encoding="utf-8")


def stage_sources(deps: Path) -> None:
    """A fresh copy of src/ and tsconfig.json beside the build libraries (why: the module docstring)."""
    if not (deps / MARKER).is_file():
        raise BuildError(f"{deps} has no {MARKER} marker; refusing to replace its src/")
    if (deps / "src").exists():
        shutil.rmtree(deps / "src")
    shutil.copytree(ROOT / "src", deps / "src")
    shutil.copyfile(ROOT / "tsconfig.json", deps / "tsconfig.json")
    # build-options.mjs routes gray-matter's lib/engines.js (an `eval` CPV flags) and js-yaml's three !!js types (a `new Function`
    # CPV flags) to these files under the build root.
    (deps / "scripts").mkdir(exist_ok=True)
    for name in ("gray-matter-engines.cjs", "js-yaml-js-function.cjs", "js-yaml-js-regexp.cjs", "js-yaml-js-undefined.cjs"):
        shutil.copyfile(ROOT / "scripts" / name, deps / "scripts" / name)


def parse_args(argv: Optional[List[str]]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="build_tools.py", description="Build or check bin/lib/<tool>.mjs from src/.")
    parser.add_argument("--check", action="store_true", help="compare a fresh build with bin/lib/; write nothing there")
    parser.add_argument("--deps-dir", type=Path, help="the build-deps folder (default: see the module docstring)")
    parser.add_argument("--node", help="the Node binary to run")
    return parser.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> int:
    args = parse_args(argv)
    try:
        deps = Path(os.path.realpath(args.deps_dir or default_deps_dir()))
        refusal = check_deps_dir(deps)
        if refusal:
            raise BuildError(f"refusing --deps-dir: {refusal}")
        lo, hi = engine_range(str(read_json(ROOT / "package.json", "engines", "node")))
        if args.node:
            picked = pick_node([args.node], lo, hi)
            if picked is None:
                found = node_version(args.node) if os.path.isfile(args.node) else None
                shown = found or "no version"
                raise BuildError(f"--node {args.node} is not a Node {lo}-{hi} (it reports {shown})")
        else:
            picked = pick_node(node_candidates(lo, hi), lo, hi)
            if picked is None:
                raise BuildError(f"no Node {lo}-{hi} found (PATH, THREEP_NODE_CANDIDATES, nvm, fnm); pass --node")
        node, version = picked
        npm = find_npm(node)
        say(f"Node {version} at {node}; build libraries in {deps}")
        deps.mkdir(parents=True, exist_ok=True)
        with DepsLock(deps):
            marker = deps / MARKER
            if not marker.is_file():
                marker.write_text(MARKER_HEAD, encoding="utf-8")
            install_libraries(deps, node, npm)
            stage_sources(deps)
            script = ROOT / "scripts" / ("check-bundles.mjs" if args.check else "build.mjs")
            env = dict(os.environ, THREEP_BUILD_DEPS=str(deps))
            # ubs:ignore runs the Node this script picked (list argv, no shell); finding and running it is its job.
            run = subprocess.run([node, str(script)], cwd=str(ROOT), env=env, timeout=BUILD_TIMEOUT_S, check=False)
    except BuildError as err:
        say(str(err))
        return 2
    except subprocess.TimeoutExpired as err:
        say(f"{err.cmd[0]} did not finish within {err.timeout} s")
        return 1
    return 0 if run.returncode == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
