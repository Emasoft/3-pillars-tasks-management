// TRDD-2O8HNC2Y: a document that names a command keeps naming it after the option is gone. So every whole command line in a code block of the skill,
// the README and the shipped rules is run here against a small corpus, and has to be one that the tool understands. A refusal by a rule or a
// search without a hit is an answer; a wrong command line (class USAGE) is not. A sentence may name a command in passing, without all it needs,
// so of a code span in a sentence only an option that the tool does not know counts.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const A = 'AAAA1111'
const B = 'BBBB2222'
const DOCUMENTS = ['README.md', 'skills/trdd-prrd-spec-commands/SKILL.md', 'docs/claude-rules/pillar-cli-usage.md',
  ...['rules', 'rules/references'].flatMap((dir) => fs.readdirSync(path.join(ROOT, dir)).filter((name) => name.endsWith('.md')).map((name) => `${dir}/${name}`))]
let T

/** The command lines of the code blocks, and in the skill those of its table too: there each code span is a whole command. `named`: every other span. */
function commandsOf(name) {
  const text = fs.readFileSync(path.join(ROOT, name), 'utf8').replaceAll('{{3P_BIN_DIR}}/', '')
  const blocks = [...text.matchAll(/^```(?:bash|sh|text)?\n([^]*?)^```$/gm)].flatMap((m) => m[1].split('\n'))
  const table = name.endsWith('SKILL.md') ? text.split('\n').filter((line) => line.startsWith('|')).flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1])) : []
  const spans = [...text.replace(/^```[^]*?^```$/gm, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1])
  const commands = (lines) => [...new Set(lines.map((line) => line.trim()).filter((line) => /^(trddgrep|prrdgrep|specgrep|kanbangrep)( |$)/.test(line)))]
  return { whole: commands([...blocks, ...table]), named: commands(spans.filter((span) => !table.includes(span))) }
}
/** A command line with something real in each place that the document leaves open; null where it shows a form (`[--x]`, `a|b`, dots). */
function filledIn(line) {
  const filled = line.replace(/\s+#.*$/, '').replaceAll('TRDD-<id>', `TRDD-${B}`).replaceAll('TRDD-<other>', `TRDD-${B}`).replace(/^((?:trddgrep|kanbangrep)\b.*?)<id>/, `$1${A}`)
    .replace(/<id>|<number>/, '1').replaceAll('<text>', 'a text').replaceAll('<file>', 'design/requirements/PRRD.md').replaceAll('<clause>', 'AB-CD-01').replace(/<N>/, '3')
  return /<|…|\.\.\.|\[-|\|/.test(filled.replace(/< line\.txt$/, '')) ? null : filled
}

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'documented-'))
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

/** A project of its own for each document, because the commands write. */
function project(name) {
  const at = path.join(T, name.replace(/\W/g, '-'))
  const put = (file, lines) => { fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true }); fs.writeFileSync(path.join(at, file), [...lines, ''].join('\n')) }
  for (const id of [A, B]) {
    put(`design/tasks/TRDD-20261225_120000+0100-${id}-probe.md`, ['---', `trdd-id: ${id}`, 'title: a login page probe', 'column: dev', 'created: 2026-12-25T12:00:00+0100', 'updated: 2026-12-25T12:00:00+0100',
      'current-owner: user', 'task-type: feature', 'priority: 2', '---', '', '# probe', '', '## Notes', '', '- a note', '', '## Acceptance', '', '- [ ] a box'])
  }
  put('design/requirements/PRRD.md', ['---', 'prrd-version: 1', 'project-id: probe', 'highest-rule-number: 2', 'updated: 2026-12-25T12:00:00+0100', '---', '', '# Project Requirements & Rules', '', '## 🥇 GOLDEN', '', '- **G1.1** — golden credentials', '', '## 🥈 SILVER', '', '- **S2.1** — old'])
  put('design/specs/s.md', ['---', 'status: normative', '---', '', '`AB-CD-01` **one** — an exit code'])
  put('card.md', ['A text with `ticks` and $HOME.'])
  put('line.txt', ['- from a file'])
  // The bare names of the documents, each running the bundle under test.
  for (const tool of ['trddgrep', 'prrdgrep', 'specgrep', 'kanbangrep']) {
    put(`bin/${tool}`, ['#!/bin/sh', `THREEP_ERROR_CLASS=1 exec '${NODE}' '${path.join(ROOT, 'bin', 'lib', `${tool}.mjs`)}' "$@"`])
    fs.chmodSync(path.join(at, 'bin', tool), 0o755)
  }
  return at
}

for (const name of DOCUMENTS) {
  const { whole, named } = commandsOf(name)
  if (whole.length + named.length === 0) continue
  test(`${name}: every command that it tells a reader to run is one that the tools understand`, () => {
    const at = project(name)
    const env = { ...process.env, HOME: at, NO_COLOR: '1', PATH: `${path.join(at, 'bin')}${path.delimiter}${process.env.PATH}` }
    const run = (lines, isWrong) => lines.map(filledIn).filter((line) => line !== null).flatMap((line) => {
      const r = spawnSync('sh', ['-c', line], { cwd: at, env, encoding: 'utf8' })
      return isWrong(r) ? [`${line}: exit ${r.status}: ${r.stderr.trim()}`] : []
    })
    assert.deepEqual(run(whole, (r) => r.status !== 0 && r.status !== 1 && !/error-class: (RULE|NOT-FOUND|STALE)\n$/.test(r.stderr)), [])
    assert.deepEqual(run(named, (r) => /unknown option|unrecognised option|unrecognised argument|belongs to/.test(r.stderr)), [])
  })
}

test('the test has teeth: a command with an option that is gone is found', () => {
  assert.equal(filledIn('trddgrep move <id> testing   # a comment'), `trddgrep move ${A} testing`)
  assert.equal(filledIn('trddgrep fix <id> [--dry-run]'), null)
  const at = project('teeth')
  const r = spawnSync('sh', ['-c', 'trddgrep lint --was-here-once'], { cwd: at, env: { ...process.env, HOME: at, PATH: `${path.join(at, 'bin')}${path.delimiter}${process.env.PATH}` }, encoding: 'utf8' })
  assert.match(r.stderr, /error-class: USAGE\n$/)
})
