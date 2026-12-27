// TRDD-F3A04NRW point 10: the git grep filter of the handoffs (hooks/handoffs, gitGrepArgs and grepHits) run with real git.
// WHY here and not in hooks/tests: the kit runs no process, so what git answers there is written out by the test; only real git
// shows that a pathspec that crosses a link finds nothing. The board is made in a temporary folder and deleted after.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'handoffs-git-grep-'))
after(() => fs.rmSync(T, { recursive: true, force: true }))
const outfile = path.join(T, 'build', 'logic.mjs')
buildSync({ entryPoints: [path.join(ROOT, 'hooks', 'handoffs', 'logic.ts')], outfile, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent' })
const { gitGrepArgs, grepHits, TASKS_FOLDER } = await import(pathToFileURL(outfile).href)

const IN_WORK = 'TRDD-20261227_100000+0100-AAAA1111-in-work.md'
const card = (id, column) => ['---', `trdd-id: ${id}`, `column: ${column}`, '---', '', `# TRDD-${id}`, ''].join('\n')

/** A git project whose tasks folder holds a card in work, a todo card, and a card in work one folder down; design/ a link to the board or a folder of its own. */
function project(name, linked) {
  const board = path.join(T, `${name}-board`)
  fs.mkdirSync(path.join(board, 'tasks', 'old'), { recursive: true })
  fs.writeFileSync(path.join(board, 'tasks', IN_WORK), card('AAAA1111', 'dev'))
  fs.writeFileSync(path.join(board, 'tasks', 'TRDD-20261227_100001+0100-BBBB2222-todo.md'), card('BBBB2222', 'todo'))
  fs.writeFileSync(path.join(board, 'tasks', 'old', 'TRDD-20261227_100002+0100-CCCC3333-old.md'), card('CCCC3333', 'dev'))
  const proj = path.join(T, name)
  fs.mkdirSync(proj)
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: proj }).status, 0, 'git init')
  if (linked) fs.symlinkSync(board, path.join(proj, 'design'))
  else fs.cpSync(board, path.join(proj, 'design'), { recursive: true })
  return proj
}

/** The filter as the mod runs it: git in the tasks folder (hooks/handoffs/register.ts, grepped), and the regular files listed there. */
function filtered(proj) {
  const tasks = path.join(proj, ...TASKS_FOLDER.split('/'))
  const run = spawnSync('git', gitGrepArgs(), { cwd: tasks, encoding: 'utf8' })
  const files = fs.readdirSync(tasks, { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => entry.name)
  return { hits: grepHits({ exitCode: run.status, stdout: run.stdout, isStdoutTruncated: false }, files), run: { status: run.status, stdout: run.stdout, stderr: run.stderr } }
}

test('through a design folder that is a link, the filter finds the card in work, and only that one', () => {
  const proj = project('linked', true)
  const { hits, run } = filtered(proj)
  assert.deepEqual(hits, [IN_WORK], JSON.stringify(run))
  // Why the filter runs in the tasks folder: from the project, with the folder as the pathspec, git does not follow the link.
  const pattern = gitGrepArgs()[gitGrepArgs().indexOf('-E') + 1]
  const old = spawnSync('git', ['grep', '--no-index', '-l', '-E', pattern, '--', TASKS_FOLDER], { cwd: proj, encoding: 'utf8' })
  assert.deepEqual([old.status, old.stdout], [1, ''], old.stderr)
})

test('in a project whose design folder is its own, the filter finds the card in work, and only that one', () => {
  const { hits, run } = filtered(project('plain', false))
  assert.deepEqual(hits, [IN_WORK], JSON.stringify(run))
})
