"""Unit tests of scripts/build_tools.py (TRDD-P0F9IGRW).

Covers the Node pick, the argument and deps-folder refusals, the default deps folder (the data dir derived from the
plugin cache path, as the bin/ launchers derive it), and the build manifest against the root manifest. Offline: no npm,
no network and no build run here. Fake node binaries (small scripts) answer the version probe. The real build is checked
by the export run recorded in the TRDD and by CI.
"""

from __future__ import annotations

import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "build_tools.py"
_SPEC = importlib.util.spec_from_file_location("build_tools", SCRIPT)
assert _SPEC is not None and _SPEC.loader is not None
bt = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(bt)


def fake_node(folder: Path, version: str, exit_code: int = 0) -> str:
    """An executable that prints version for any arguments and exits with exit_code."""
    if os.name == "nt":
        path = folder / f"node-{version}-{exit_code}.cmd"
        path.write_text(f"@echo {version}\r\n@exit /b {exit_code}\r\n")
    else:
        path = folder / f"node-{version}-{exit_code}"
        path.write_text(f"#!/bin/sh\necho {version}\nexit {exit_code}\n")
        path.chmod(0o755)
    return str(path)


def run_cli(*args: str) -> subprocess.CompletedProcess:
    # Without CLAUDE_PLUGIN_DATA: this session may carry another plugin's value, and the default deps dir reads it.
    env = {k: v for k, v in os.environ.items() if k != "CLAUDE_PLUGIN_DATA"}
    return subprocess.run([sys.executable, str(SCRIPT), *args], capture_output=True, text=True, timeout=60, env=env)


def test_engine_range_comes_from_the_root_package_json() -> None:
    """The Node range is read from package.json engines.node: >=22.0.0 <27.0.0 means majors 22 to 26."""
    spec = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["engines"]["node"]
    assert bt.engine_range(spec) == (22, 26)
    assert bt.engine_range(">=20 <21") == (20, 20)


@pytest.mark.parametrize("spec", ["^22", ">=22", "22.x", ">=22.0.0 <22.0.0", ">=22.0.0 <27.1.0"])
def test_engine_range_refuses_any_other_form(spec: str) -> None:
    """A range the parser does not know exactly is refused, never guessed."""
    with pytest.raises(bt.BuildError):
        bt.engine_range(spec)


def test_pick_node_returns_the_first_candidate_in_range(tmp_path: Path) -> None:
    """Majors outside 22-26 are skipped and the first in range wins, with the version it reported."""
    nodes = [fake_node(tmp_path, v) for v in ("20.1.0", "27.0.0", "24.1.0", "26.2.0")]
    assert bt.pick_node(nodes, 22, 26) == (nodes[2], "24.1.0")


def test_pick_node_skips_missing_failing_and_malformed_candidates(tmp_path: Path) -> None:
    """An absent path, a node that exits non-zero and one that prints no version are skipped, not fatal."""
    good = fake_node(tmp_path, "22.3.0")
    candidates = ["", str(tmp_path / "absent"), fake_node(tmp_path, "24.0.0", exit_code=1), fake_node(tmp_path, "v24"),
                  good]
    assert bt.pick_node(candidates, 22, 26) == (good, "22.3.0")


@pytest.mark.skipif(os.name == "nt", reason="no execute bit on Windows")
def test_pick_node_skips_a_file_that_is_not_executable(tmp_path: Path) -> None:
    """A file without the execute bit is not run."""
    plain = Path(fake_node(tmp_path, "24.1.0"))
    plain.chmod(0o644)
    assert bt.pick_node([str(plain)], 22, 26) is None


def test_pick_node_returns_none_without_a_node_in_range(tmp_path: Path) -> None:
    """No candidate in range gives None, and the caller turns it into exit 2."""
    assert bt.pick_node([fake_node(tmp_path, "18.0.0"), fake_node(tmp_path, "27.0.0")], 22, 26) is None


def test_node_candidates_threep_list_replaces_the_fixed_candidates(tmp_path: Path) -> None:
    """THREEP_NODE_CANDIDATES, set, replaces the fixed list (the same test seam as scripts/find-node.sh)."""
    env = {"PATH": str(tmp_path), "THREEP_NODE_CANDIDATES": os.pathsep.join(["/a/node", "/b/node"]),
           "NVM_DIR": str(tmp_path / "no-nvm")}
    assert list(bt.node_candidates(22, 26, env)) == ["/a/node", "/b/node"]
    env["THREEP_NODE_CANDIDATES"] = ""
    assert list(bt.node_candidates(22, 26, env)) == []


def test_node_candidates_puts_node_on_path_first_and_nvm_newest_first(tmp_path: Path) -> None:
    """PATH comes first, then the candidates, then the nvm versions from the newest down."""
    if os.name == "nt":
        pytest.skip("the nvm layout differs on Windows (NVM_HOME)")
    on_path = tmp_path / "path"
    on_path.mkdir()
    (on_path / "node").write_text("#!/bin/sh\n")
    (on_path / "node").chmod(0o755)
    nvm = tmp_path / "nvm"
    for version in ("v22.1.0", "v26.0.0", "v24.10.0"):
        (nvm / "versions" / "node" / version / "bin").mkdir(parents=True)
    env = {"PATH": str(on_path), "THREEP_NODE_CANDIDATES": "/c/node", "NVM_DIR": str(nvm)}
    versions = nvm / "versions" / "node"
    assert list(bt.node_candidates(22, 26, env)) == [
        str(on_path / "node"), "/c/node", str(versions / "v26.0.0" / "bin/node"), str(versions / "v24.10.0" / "bin/node"),
        str(versions / "v22.1.0" / "bin/node")]


def test_cli_refuses_an_unknown_argument() -> None:
    """argparse refuses an unknown option with exit 2."""
    r = run_cli("--no-such-option")
    assert r.returncode == 2
    assert "unrecognized arguments: --no-such-option" in r.stderr


def test_cli_refuses_a_node_outside_the_range(tmp_path: Path) -> None:
    """--node naming a Node 20 exits 2 with the version it reported, before any folder is created."""
    deps = tmp_path / "deps"
    r = run_cli("--node", fake_node(tmp_path, "20.1.0"), "--deps-dir", str(deps))
    assert r.returncode == 2, r.stderr
    assert "is not a Node 22-26 (it reports 20.1.0)" in r.stderr
    assert not deps.exists()


def test_cli_refuses_a_folder_it_does_not_own_and_leaves_it_untouched(tmp_path: Path) -> None:
    """The deletion guard: a non-empty --deps-dir without the marker is refused, and its src/ stays as it was."""
    foreign = tmp_path / "project"
    (foreign / "src").mkdir(parents=True)
    (foreign / "src" / "keep.txt").write_text("real source\n")
    r = run_cli("--node", fake_node(tmp_path, "24.1.0"), "--deps-dir", str(foreign))
    assert r.returncode == 2, r.stderr
    assert f"has no {bt.MARKER} marker" in r.stderr
    assert (foreign / "src" / "keep.txt").read_text() == "real source\n"
    assert not (foreign / bt.MARKER).exists()


def test_cli_refuses_the_plugin_root_and_its_src(tmp_path: Path) -> None:
    """The plugin root, a folder that holds it, and a folder inside its src/ are never a deps folder."""
    for deps in (ROOT, ROOT.parent, ROOT / "src" / "lib"):
        r = run_cli("--node", fake_node(tmp_path, "24.1.0"), "--deps-dir", str(deps))
        assert r.returncode == 2, (deps, r.stderr)
        assert "refusing --deps-dir" in r.stderr


def test_check_deps_dir_accepts_an_absent_an_empty_and_a_marked_folder(tmp_path: Path) -> None:
    """The folders the script may fill: one that does not exist yet, an empty one, and one it marked before."""
    empty = tmp_path / "empty"
    empty.mkdir()
    marked = tmp_path / "marked"
    (marked / "src").mkdir(parents=True)
    (marked / bt.MARKER).write_text(bt.MARKER_HEAD)
    for deps in (tmp_path / "absent", empty, marked):
        assert bt.check_deps_dir(deps) is None
    stray = tmp_path / "file"
    stray.write_text("x")
    assert "is not a folder" in (bt.check_deps_dir(stray) or "")


def _cache_copy(config: Path, marketplace: str, plugin: str, version: str = "0.1.0") -> Path:
    return config / "plugins" / "cache" / marketplace / plugin / version


def test_installed_data_dir_follows_the_launcher_derivation(tmp_path: Path) -> None:
    """<config>/plugins/cache/<marketplace>/<plugin>/<version> gets <config>/plugins/data/<id>, id "<plugin>@<marketplace>"
    with every byte outside [A-Za-z0-9_-] turned into "-", as bin/trddgrep derives it."""
    config = tmp_path / ".claude"
    data = config / "plugins" / "data"
    root = _cache_copy(config, "emasoft-plugins", "3-pillars-tasks-management")
    assert bt.installed_data_dir(root) == data / "3-pillars-tasks-management-emasoft-plugins"
    assert bt.installed_data_dir(_cache_copy(config, "my.mkt", "a_b")) == data / "a_b-my-mkt"
    # Two UTF-8 bytes, two dashes: the launcher's tr replaces bytes, not characters.
    assert bt.installed_data_dir(_cache_copy(config, "mkt", "café")) == data / "caf---mkt"
    # A cache at the filesystem root keeps the leading slash, as the launcher does.
    assert bt.installed_data_dir(Path("/plugins/cache/mkt/plug/0.1.0")) == Path("/plugins/data/plug-mkt")


def test_installed_data_dir_anchors_on_the_last_cache_segment(tmp_path: Path) -> None:
    """A config dir that itself sits under a path holding /plugins/cache/ keeps its whole prefix."""
    config = tmp_path / "plugins" / "cache" / "outer" / ".claude"
    assert bt.installed_data_dir(_cache_copy(config, "mkt", "plug")) == config / "plugins" / "data" / "plug-mkt"


def test_installed_data_dir_is_none_outside_the_cache_layout(tmp_path: Path) -> None:
    """A dev checkout, a cache path one level short and one a level too deep derive nothing."""
    cache = tmp_path / "plugins" / "cache"
    for root in (tmp_path / "Code" / "plugin", cache / "mkt" / "plug", cache / "mkt" / "plug" / "0.1.0" / "extra"):
        assert bt.installed_data_dir(root) is None, root


def test_default_deps_dir_of_an_installed_copy_ignores_an_inherited_data_dir(tmp_path: Path) -> None:
    """A bare run from the Bash tool and a run with another plugin's CLAUDE_PLUGIN_DATA, even a sibling whose name starts
    with this plugin's, both use the derived data dir: never <plugin>/.deps inside the plugin cache."""
    config = tmp_path / ".claude"
    root = _cache_copy(config, "emasoft-plugins", "3-pillars-tasks-management")
    own = config / "plugins" / "data" / "3-pillars-tasks-management-emasoft-plugins"
    inherited = [
        "",
        str(own),
        str(config / "plugins" / "data" / "3-pillars-tasks-management-kanban-mkt"),
        str(config / "plugins" / "data" / "ai-maestro-janitor-ai-maestro-plugins"),
    ]
    for data in inherited:
        env = {"CLAUDE_PLUGIN_DATA": data} if data else {}
        assert bt.default_deps_dir(env, root) == own / "build-deps", data


def test_default_deps_dir_of_a_dev_checkout(tmp_path: Path) -> None:
    """A dev checkout takes CLAUDE_PLUGIN_DATA only when that dir is named after this plugin, else <root>/.deps."""
    root = tmp_path / "checkout"
    (root / ".claude-plugin").mkdir(parents=True)
    (root / ".claude-plugin" / "plugin.json").write_text(json.dumps({"name": "3-pillars-tasks-management"}))
    own = tmp_path / "data" / "3-pillars-tasks-management-local"
    assert bt.default_deps_dir({"CLAUDE_PLUGIN_DATA": str(own)}, root) == own / "build-deps"
    assert bt.default_deps_dir({}, root) == root / ".deps" / "build-deps"
    other = {"CLAUDE_PLUGIN_DATA": str(tmp_path / "data" / "ai-maestro-janitor-ai-maestro-plugins")}
    assert bt.default_deps_dir(other, root) == root / ".deps" / "build-deps"


def _root_and_build_manifests() -> tuple[dict, dict]:
    root = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    build = json.loads((ROOT / "scripts" / "build-deps" / "package.json").read_text(encoding="utf-8"))
    return root, build


def test_build_manifest_pins_equal_the_root_dev_dependencies() -> None:
    """Each build library is pinned to the version the dev checkout builds with, so both builds match."""
    root, build = _root_and_build_manifests()
    assert set(build["dependencies"]) == {"esbuild", "gray-matter", "js-yaml"}
    for name, pin in build["dependencies"].items():
        assert root["devDependencies"][name] == pin, name


def test_build_manifest_is_an_es_module_like_the_root() -> None:
    """Without type module esbuild bundles src/ as CommonJS interop and every bundle differs (measured 2026-11-28)."""
    root, build = _root_and_build_manifests()
    assert build["type"] == root["type"] == "module"


def test_build_lockfile_matches_the_root_lockfile() -> None:
    """Every package of the build lockfile has the version, integrity and source of the same package in the root
    lockfile, so the transitive libraries bundled into bin/lib/ are the same in both builds."""
    root = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))["packages"]
    build = json.loads((ROOT / "scripts" / "build-deps" / "package-lock.json").read_text(encoding="utf-8"))["packages"]
    names = [k for k in build if k]
    assert "node_modules/esbuild" in names and "node_modules/gray-matter" in names
    for key in names:
        for field in ("version", "integrity", "resolved"):
            assert build[key].get(field) == root[key].get(field), (key, field)
