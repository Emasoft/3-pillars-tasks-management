/**
 * Where the column of a named dependency is read (3P-FLD-202): a TRDD of this corpus, or of another project of this machine.
 *
 * Apart from ./trdd-dependencies because it reads files. The store imports it at call time, since it imports the store.
 */
import fs from 'fs'
import { inScratchDevFolder, registryPath, type RegistryEntry } from './pillar/registry'
import { corpusProjectNames } from './pillar/prrd-init'
import { findTrdd, findTrddAcrossRoots } from './trdd-store'
import { resolveTrddColumn } from './trdd-graph'
import { readProjectId } from './trdd-project-id'
import { dependenciesFromBlockedBy, dependencyList, declaresDependencies, type ColumnOf, type Dependency } from './trdd-dependencies'
import { SHIPPED, refValues } from './trdd-vocabulary'

/** The names a project answers to. One without Git was called "design" before, and a dependency may still say so (TRDD-H5RISNDC). */
function projectNamesOf(designDir: string): string[] {
  const own = readProjectId(designDir)
  return 'id' in own ? [own.id] : corpusProjectNames(designDir)
}

/** The design folders of the project named `project`, from the list of corpora the tools have opened. An unreadable list names none.
 *  A scratch copy of a project answers to its name and holds old columns, so it is left out (TRDD-16S4BFQT). */
function designDirsOf(project: string): string[] {
  let corpora: Record<string, RegistryEntry>
  try {
    corpora = (JSON.parse(fs.readFileSync(registryPath(), 'utf8')) as { corpora?: Record<string, RegistryEntry> }).corpora ?? {}
  } catch {
    // Without the list no TRDD of another project can be read, so each of them counts as open. That is the safe side.
    return []
  }
  return Object.values(corpora)
    .filter((c) => c.scope === 'project' && !inScratchDevFolder(c.path) && fs.existsSync(c.path) && projectNamesOf(c.path).includes(project))
    .map((c) => c.path)
}

/** One lookup per run: each answer is kept, so a corpus-wide lint reads a dependency once. */
export function columnLookup(designDir: string): ColumnOf {
  const known = new Map<string, string | null>()
  const dirs = new Map<string, string[]>()
  return (dep) => {
    if (dep.kind === 'project') return null
    let column = known.get(dep.text)
    if (column === undefined) {
      const columnIn = (card: ReturnType<typeof findTrdd>): string | null => (card ? resolveTrddColumn(card) : null)
      if (dep.kind === 'trdd') column = columnIn(findTrddAcrossRoots(designDir, dep.id))
      else {
        if (!dirs.has(dep.project)) dirs.set(dep.project, designDirsOf(dep.project))
        column = dirs.get(dep.project)!.map((dir) => columnIn(findTrdd(dir, dep.id))).find((c) => c !== null) ?? null
      }
      known.set(dep.text, column)
    }
    return column
  }
}

/** The local TRDDs that a TRDD waits for, whichever of its fields says so. */
function waitsFor(designDir: string, id: string): string[] {
  const card = findTrddAcrossRoots(designDir, id)
  if (!card || SHIPPED.has(card.column)) return []
  const fm = card.frontmatter ?? {}
  const named = declaresDependencies(fm)
    ? dependencyList(fm['depends-on']).deps
    : dependenciesFromBlockedBy(fm['blocked-by'], (x) => findTrddAcrossRoots(designDir, x) !== null).deps
  const npt = dependencyList(refValues(fm['npt']).map((r) => (/^TRDD-/i.test(r) ? r : `TRDD-${r}`))).deps
  return [...named, ...npt].flatMap((d) => (d.kind === 'trdd' ? [d.id] : []))
}

/** Why TRDD `id` cannot depend on `deps`, or null: an id that names no TRDD, itself or its own project, or a circle (3P-FLD-201). */
export function dependencyProblem(designDir: string, id: string, deps: readonly Dependency[]): string | null {
  // The old name, design, may mean any other project without Git. It means this one when the TRDD is here: taken for another project's,
  // a TRDD could wait for itself and no check of circles would see it (TRDD-DZ0JELE1).
  const [own, ...oldNames] = projectNamesOf(designDir)
  const isOwn = (dep: Extract<Dependency, { kind: 'other-project' }>): boolean =>
    dep.project === own || (oldNames.includes(dep.project) && findTrddAcrossRoots(designDir, dep.id) !== null)
  for (const dep of deps) {
    if (dep.kind === 'project' && dep.project === own) return `depends-on: ${dep.text} is this project itself. Name the TRDD that has to be completed first`
    if (dep.kind === 'other-project' && isOwn(dep)) return `depends-on: ${dep.text} is a TRDD of this project. Write it as TRDD-${dep.id}`
    if (dep.kind !== 'trdd') continue
    if (dep.id === id) return `depends-on: a TRDD cannot depend on itself (${dep.text})`
    if (!findTrddAcrossRoots(designDir, dep.id)) return `depends-on: ${dep.text} names no TRDD of this corpus. Create it first, then name it`
  }
  // A circle can never start: each TRDD in it waits for the next one.
  const seen = new Set<string>()
  const queue = deps.flatMap((d) => (d.kind === 'trdd' ? [{ at: d.id, trail: [id, d.id] }] : []))
  for (let step = queue.pop(); step; step = queue.pop()) {
    if (step.at === id) return `depends-on: these TRDDs would wait for each other and none could start: ${step.trail.map((t) => `TRDD-${t}`).join(' -> ')}`
    if (seen.has(step.at)) continue
    seen.add(step.at)
    for (const next of waitsFor(designDir, step.at)) queue.push({ at: next, trail: [...step.trail, next] })
  }
  return null
}
