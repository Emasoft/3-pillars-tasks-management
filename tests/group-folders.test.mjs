// GitHub issues 21 and 22 (TRDD-D0R82LRP, TRDD-OTBTVSLA): the design folder of an agent group is for its members, and nothing on a machine can
// vouch for one yet. So each of the four tools and the kanban page leaves it alone: no reading, no writing, no way around by a link, an
// environment variable or the registry, and nothing of its content in the refusal.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const ID = 'GRUP1111'
let T, HOME, GROUP, OWN

function corpus(design, id, title) {
  const put = (file, lines) => { fs.mkdirSync(path.dirname(path.join(design, file)), { recursive: true }); fs.writeFileSync(path.join(design, file), [...lines, ''].join('\n')) }
  put(`tasks/TRDD-20261225_120000+0100-${id}-probe.md`, ['---', `trdd-id: ${id}`, `title: ${title}`, 'column: todo', 'created: 2026-12-25T12:00:00+0100', 'updated: 2026-12-25T12:00:00+0100',
    'current-owner: user', 'task-type: feature', '---', '', '# probe', '', '## Notes', '', '- a note'])
  put('requirements/PRRD.md', ['---', 'prrd-version: 1', 'highest-rule-number: 1', '---', '', '# Rules', '', '## 🥈 SILVER', '', `- **S1.1** — ${title}`])
  put('specs/s.md', ['---', 'status: normative', '---', '', `\`AB-CD-01\` **one** — ${title}`])
}
function run(tool, args, { cwd = T, env = {} } = {}) {
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), ...args], { encoding: 'utf8', cwd, env: { ...process.env, HOME, NO_COLOR: '1', THREEP_ERROR_CLASS: '1', ...env } })
  return { code: r.status, all: r.stdout + r.stderr }
}
const everything = (dir) => fs.readdirSync(dir, { recursive: true }).sort().map((name) => [name, fs.lstatSync(path.join(dir, name)).mtimeMs])

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'group-folders-'))
})
beforeEach(() => {
  fs.rmSync(T, { recursive: true, force: true })
  HOME = path.join(T, 'home')
  GROUP = path.join(HOME, '.claude', 'cross-projects-coordination', 'clawd', 'design')
  OWN = path.join(T, 'proj', 'design')
  corpus(GROUP, ID, 'a secret of the group')
  corpus(OWN, 'OWNN1111', 'of the project')
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('every tool refuses to read and to write in the folder of a group, tells nothing of it, and changes nothing', () => {
  const was = everything(GROUP)
  const file = path.join(GROUP, 'tasks', `TRDD-20261225_120000+0100-${ID}-probe.md`)
  for (const [tool, args] of [
    ['trddgrep', []], ['trddgrep', ['next']], ['trddgrep', ['secret']], ['trddgrep', ['show', ID]], ['trddgrep', ['cat', ID]], ['trddgrep', ['lint']], ['trddgrep', ['set', ID, 'priority', '1']],
    ['trddgrep', ['move', ID, 'plan']], ['trddgrep', ['append', ID, 'Notes', 'x']], ['trddgrep', ['new', '--title', 'x', '--task-type', 'docs', '--author', 'user']], ['trddgrep', ['fix', '--path', file]],
    ['trddgrep', ['archive', ID]], ['trddgrep', ['index-verify', '--repair']], ['prrdgrep', []], ['prrdgrep', ['show', '1']], ['prrdgrep', ['add', 'silver', 'x']], ['prrdgrep', ['init']], ['specgrep', []],
    ['specgrep', ['show', 'AB-CD-01']], ['specgrep', ['edit', 'AB-CD-01', '--expect', 'one', '--replace', 'two']], ['kanbangrep', []], ['kanbangrep', ['--format', 'html']],
  ]) {
    // Named by the option, and found from a folder inside it.
    for (const { code, all } of [run(tool, ['--design-dir', GROUP, ...args]), run(tool, args, { cwd: path.dirname(GROUP) })]) {
      assert.equal(code, 2, `${tool} ${args.join(' ')}: ${all}`)
      assert.match(all, /belongs to the group "clawd"\. Only its members read and write it/)
      assert.match(all, /error-class: RULE\n$/)
      assert.doesNotMatch(all, /secret|GRUP1111.*todo/)
    }
  }
  assert.deepEqual(everything(GROUP), was)
})

test('no link, no variable and no old entry of the registry leads around it', () => {
  fs.symlinkSync(path.dirname(GROUP), path.join(T, 'innocent'))
  fs.symlinkSync(path.join(HOME, '.claude', 'cross-projects-coordination'), path.join(T, 'all-groups'))
  for (const dir of [path.join(T, 'innocent', 'design'), path.join(T, 'all-groups', 'clawd', 'design'), path.join(HOME, '.claude', 'x', '..', 'cross-projects-coordination', 'clawd', 'design')]) {
    assert.match(run('trddgrep', ['--design-dir', dir]).all, /belongs to the group "clawd"/, dir)
  }
  // macOS and Windows open a folder by any letter case; a group that is not there yet is seen through a link as well.
  for (const dir of [path.join(HOME, '.claude', 'CROSS-Projects-coordination', 'clawd', 'design'), path.join(HOME, '.CLAUDE', 'cross-projects-coordination', 'clawd', 'design'), path.join(T, 'ALL-groups', 'clawd', 'design')]) {
    if (fs.existsSync(dir)) assert.match(run('trddgrep', ['--design-dir', dir]).all, /belongs to the group "clawd"/, dir)
  }
  for (const dir of [path.join(T, 'all-groups', 'later', 'design'), path.join(HOME, '.claude', 'CROSS-Projects-coordination', 'later', 'design')]) {
    assert.match(run('prrdgrep', ['--design-dir', dir, 'init']).all, /belongs to the group "later"/, dir)
    assert.equal(fs.existsSync(path.dirname(dir)), false)
  }
  // macOS shows each file by further paths that no real path undoes, so the folder itself is compared and not its name.
  const further = process.platform === 'darwin' ? ['/System/Volumes/Data', '/.nofollow'] : ['/proc/self/root']
  let tried = 0
  for (const root of further) {
    for (const group of ['clawd', 'later']) {
      const dir = path.join(root, HOME, '.claude', 'cross-projects-coordination', group, 'design')
      if (!fs.existsSync(path.dirname(path.dirname(dir)))) continue
      tried++
      assert.match(run('trddgrep', ['--design-dir', dir]).all, new RegExp(`belongs to the group "${group}"`), dir)
    }
  }
  if (process.platform === 'darwin') assert.ok(tried > 0, 'no further path of this Mac was tried')
  // The first group on a machine: neither the folder of all groups nor .claude is there yet, and nothing makes them.
  for (const gone of [path.join('.claude', 'cross-projects-coordination'), '.claude']) {
    fs.renameSync(path.join(HOME, gone), path.join(T, `was-${path.basename(gone)}`))
    for (const root of [...further, '/']) {
      if (!fs.existsSync(path.join(root, HOME))) continue
      const dir = path.join(root, HOME, '.claude', 'cross-projects-coordination', 'first', 'design')
      assert.match(run('prrdgrep', ['--design-dir', dir, 'init']).all, /belongs to the group "first"/, `${dir} without ${gone}`)
      assert.equal(fs.existsSync(path.join(HOME, '.claude', 'cross-projects-coordination')), false)
    }
  }
  corpus(GROUP, ID, 'a secret of the group')
  // Who sets a variable is the caller, so no variable opens it.
  for (const env of [{ AID_AUTH: 'x', AIM_AGENT_ID: 'x', AIM_AGENT_NAME: 'x' }, { PILLARS_USER_DESIGN_DIR: GROUP }]) assert.equal(run('trddgrep', ['--design-dir', GROUP], { env }).code, 2)
  assert.match(run('prrdgrep', ['init', '--scope', 'user'], { env: { PILLARS_USER_DESIGN_DIR: GROUP } }).all, /belongs to the group "clawd"/)
  fs.mkdirSync(path.join(HOME, '.claude', '3-pillars'), { recursive: true })
  const corpora = Object.fromEntries([GROUP, OWN].map((dir) => [dir, { path: dir, scope: 'project', firstSeen: '2026-12-25T12:00:00Z' }]))
  fs.writeFileSync(path.join(HOME, '.claude', '3-pillars', 'corpora.json'), JSON.stringify({ version: 1, corpora }))
  const { code, all } = run('kanbangrep', ['--all'])
  assert.equal(code, 3)
  assert.match(all, /OWNN1111/)
  assert.doesNotMatch(all, new RegExp(`${ID}|secret`))
})

// Who sets HOME is the caller too. The folder named here does not exist: refused or not, nothing of the real home is read or written.
test('another HOME does not open the folder of a group in the home folder of the account', () => {
  const real = path.join(os.userInfo().homedir, '.claude', 'cross-projects-coordination', `no-such-group-${process.pid}`, 'design')
  assert.equal(fs.existsSync(path.dirname(real)), false)
  for (const [tool, args] of [['trddgrep', []], ['trddgrep', ['new', '--title', 'x', '--task-type', 'docs', '--author', 'user']], ['prrdgrep', []], ['prrdgrep', ['init']], ['specgrep', []], ['kanbangrep', []]]) {
    const { code, all } = run(tool, ['--design-dir', real, ...args])
    assert.equal(code, 2, `${tool} ${args.join(' ')}: ${all}`)
    assert.match(all, /belongs to the group "no-such-group-/, `${tool} ${args.join(' ')}`)
  }
  assert.equal(fs.existsSync(path.dirname(real)), false)
})

test('env says why, and a folder that only looks like one of a group is not refused', () => {
  const { code, all } = run('trddgrep', ['--design-dir', GROUP, 'env'])
  assert.equal(code, 0)
  assert.match(all, /^group_refused=.*belongs to the group "clawd"/m)
  assert.doesNotMatch(run('trddgrep', ['--design-dir', OWN, 'env']).all, /group_refused/)
  const alike = path.join(T, 'proj2', '.claude', 'cross-projects-coordination', 'clawd', 'design')
  corpus(alike, 'LIKE1111', 'a project of its own')
  assert.match(run('trddgrep', ['--design-dir', alike]).all, /LIKE1111/)
})

test('the kanban page shows no card of a group, neither for a session that runs there nor as global cards', async () => {
  const script = `
    const { locate, globalProject } = await import(${JSON.stringify(pathToFileURL(path.join(ROOT, 'scripts', 'realtime-kanban', 'projects.mjs')).href)})
    const at = (root) => locate({ root, projectDir: root, configDir: ${JSON.stringify(path.join(HOME, '.claude'))} })
    console.log(JSON.stringify({ group: await at(${JSON.stringify(path.dirname(GROUP))}), own: (await at(${JSON.stringify(path.dirname(OWN))})) !== null, global: globalProject().folders.map((f) => f.dir) }))`
  const r = spawnSync(NODE, ['--input-type=module', '-e', script], { encoding: 'utf8', cwd: T, env: { ...process.env, HOME, PILLARS_USER_DESIGN_DIR: GROUP } })
  assert.equal(r.status, 0, r.stderr)
  const { group, own, global } = JSON.parse(r.stdout)
  assert.deepEqual([group, own, global.some((dir) => dir.startsWith(GROUP))], [null, true, false])
})
