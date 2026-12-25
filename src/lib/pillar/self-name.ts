/**
 * The command that runs THIS copy of a pillar tool (TRDD-L75NW63W).
 *
 * WHY: `trddgrep`, `prrdgrep` and `specgrep` are generic names, and on a host where another product launcher of the
 * same name comes first on PATH, a reader who follows a message saying "run `trddgrep help`" starts the OTHER tool
 * (TRDD-0NOVKVWW). So every message that tells the reader to RUN a tool prints this prefix instead: the path of the
 * script actually running (process.argv[1]), which by construction runs this copy.
 *
 * The sibling lookup covers a message that names another pillar (`specgrep` telling the reader to run `prrdgrep`):
 * the launchers of one install sit side by side, so the sibling of argv[1] is found without hard-coding any path.
 * A caller with no usable argv[1] (an in-process test, `node -e`) gets the bare name: there is nothing to resolve.
 */
import fs from "fs"
import path from "path"

/** `s` as one shell word: bare when it needs no quoting, single-quoted otherwise (`'` becomes `'\\''`). */
export function shellWord(s: string): string {
  return /^[A-Za-z0-9_@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`
}

/** The invocation prefix for `name` (a bare tool name such as `trddgrep`), resolved from `argv1` (default process.argv[1]). */
export function toolCommand(name: string, argv1: string | undefined = process.argv[1]): string {
  if (!argv1) return name
  const abs = path.resolve(argv1)
  const dir = path.dirname(abs)
  const here = path.basename(abs)
  // A message may name ANOTHER pillar (specgrep telling the reader to run prrdgrep): the entries of one install sit
  // side by side in bin/lib, so the sibling is found without hard-coding any path.
  const candidates: string[] = []
  if (here === `${name}.mjs`) candidates.push(abs)
  candidates.push(path.join(dir, `${name}.mjs`), path.join(dir, name))
  for (const cand of candidates) {
    try {
      if (fs.statSync(cand).isFile()) return shellWord(path.normalize(cand))
    } catch {
      // not there: try the next spelling
    }
  }
  return name
}

/** Does the file at `hit` run the tool of THIS install: its launcher, its bundle, or the shim that the plugin-setup mod writes for it? */
function runsThisCopy(hit: string, name: string, bundle: string): boolean {
  const launcher = path.join(path.dirname(bundle), "..", name)
  const real = fs.realpathSync(hit)
  if ([bundle, launcher, `${launcher}.mjs`].some((own) => fs.existsSync(own) && fs.realpathSync(own) === real)) return true
  if (fs.statSync(real).size > 65536) return false
  const text = fs.readFileSync(real, "utf8")
  return text.includes(launcher) || text.includes(shellWord(launcher))
}

/**
 * The lines of `env` about the copy that runs (TRDD-J8K7NWG5): `binary=`, and `shadowed-by=` when the bare name runs ANOTHER copy, because
 * that one comes first on PATH. A reader who gets an unknown option or an old answer from the bare name sees here why.
 */
export function runningCopyLines(name: string, argv1: string | undefined = process.argv[1], searched: string = process.env.PATH ?? ""): string[] {
  if (!argv1) return []
  const bundle = path.resolve(argv1)
  const lines = [`binary=${bundle}`]
  for (const dir of searched.split(path.delimiter)) {
    const hit = path.join(dir || ".", name)
    try {
      fs.accessSync(hit, fs.constants.X_OK)
      if (!fs.statSync(hit).isFile()) continue
      if (!runsThisCopy(hit, name, bundle)) lines.push(`shadowed-by=${hit}`)
      break
    } catch {
      // not there, or not runnable: the shell passes over it too
    }
  }
  return lines
}
