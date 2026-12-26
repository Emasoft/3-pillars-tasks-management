// TRDD-DZRRWNRH: the three 3-pillars rules and their references are shipped from rules/ by this plugin's
// installer (next increment), which substitutes {{3P_DATA_DIR}} and prepends its own marker line. WHY these checks: a
// shipped file carrying the janitor's provenance marker or rule-stamp would be overwritten or removed by the janitor's
// installer, the janitor's INERT callout would switch a rule off on every host without the janitor, and a FULL
// REFERENCE pointer naming a file this plugin does not ship, or an unknown {{...}} token, would leave a dead path.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const RULES = path.join(ROOT, 'rules')
const REFS = path.join(RULES, 'references')
const FILES = [
  'prrd-design-rules.md',
  'trdd-design-tasks.md',
  'universal-kanban.md',
  'references/prrd-design-rules-full.md',
  'references/trdd-design-tasks-full.md',
  'references/universal-kanban-3p300-columns.md',
]
const read = (rel) => fs.readFileSync(path.join(RULES, rel), 'utf8')

test('the six rule and reference files exist and are non-empty', () => {
  for (const rel of FILES) {
    const file = path.join(RULES, rel)
    assert.ok(fs.existsSync(file), `missing: rules/${rel}`)
    assert.ok(fs.statSync(file).size > 0, `empty: rules/${rel}`)
  }
})

test('no file carries the janitor marker, the janitor rule-stamp or the INERT callout', () => {
  const forbidden = ['ai-maestro-janitor:installed-rule', 'ai-maestro-janitor:rule-stamp', 'INERT unless the janitor is active', 'CONDITIONAL on the janitor being active', 'ai-maestro-janitor-ai-maestro-plugins/rules-reference/']
  for (const rel of FILES) {
    const text = read(rel)
    for (const s of forbidden) assert.ok(!text.includes(s), `rules/${rel} contains "${s}"`)
  }
})

test('every {{3P_DATA_DIR}}/rules-reference/<file> pointer names a file shipped in rules/references/', () => {
  let pointers = 0
  for (const rel of FILES) {
    for (const m of read(rel).matchAll(/\{\{3P_DATA_DIR\}\}\/rules-reference\/([^\s`'")]+)/g)) {
      pointers++
      assert.ok(fs.existsSync(path.join(REFS, m[1])), `rules/${rel} points at ${m[1]}, absent from rules/references/`)
    }
  }
  // The three rules each carry one pointer; zero would mean the regex silently stopped matching.
  assert.ok(pointers >= 3, `expected at least 3 reference pointers, found ${pointers}`)
})

test('no {{...}} token other than {{3P_DATA_DIR}} and {{3P_BIN_DIR}} appears', () => {
  for (const rel of FILES) {
    for (const m of read(rel).matchAll(/\{\{([^}]*)\}\}/g)) {
      assert.ok(['3P_DATA_DIR', '3P_BIN_DIR'].includes(m[1]), `rules/${rel} holds an unknown token {{${m[1]}}}`)
    }
  }
})

// TRDD-N7IYLXR1: on a host where another product's launcher of the same name comes first on PATH, a bare tool name in a
// command an agent is told to run starts the wrong tool; the installer turns {{3P_BIN_DIR}} into the absolute shim dir.
// A command is the tool name, after a line start, whitespace, a backtick, $, &, |, ; or (, followed by a verb or a flag; a tool named in
// prose ("trddgrep reads", "an older trddgrep on PATH") or as `prrdgrep` alone is not a command.
const BARE_TOOL = /(?:^|[\s`$&|;(])(?:prrdgrep|trddgrep|specgrep)\s+(?:--?[a-z]|(?:init|add|set|list|show|help|move|new|edit|lint|validate|fix|append|check-box|next|why|unblocks|roots|env|index-verify|doctor|board|archive)\b)/m
test('no command in a rule or reference runs a bare prrdgrep, trddgrep or specgrep: it names {{3P_BIN_DIR}}/<tool>', () => {
  let tokens = 0
  for (const rel of FILES) {
    const text = read(rel)
    const bare = text.match(BARE_TOOL)
    assert.ok(!bare, `rules/${rel} runs a bare tool name: ${bare && bare[0]}`)
    tokens += (text.match(/\{\{3P_BIN_DIR\}\}\/(?:prrdgrep|trddgrep|specgrep)\b/g) || []).length
  }
  assert.ok(tokens >= 10, `expected at least 10 {{3P_BIN_DIR}} commands, found ${tokens}`)
})

// The guard above can only fail if its pattern matches a bare command; this pins the pattern on seeded lines.
test('the bare-tool pattern matches seeded bare commands and ignores the token form and prose', () => {
  for (const s of ['`prrdgrep init --scope project`', '$ trddgrep show X1', '  trddgrep --design-dir d help', 'cd x && specgrep lint', '| trddgrep move X done', '- run prrdgrep add silver', 'prrdgrep list --json']) assert.match(s, BARE_TOOL, s)
  for (const s of ['`{{3P_BIN_DIR}}/prrdgrep init`', '{{3P_BIN_DIR}}/trddgrep show X1', 'trddgrep reads a field', 'an older trddgrep on PATH', '`prrdgrep` (this plugin write path)']) assert.doesNotMatch(s, BARE_TOOL, s)
})

// F1 (TRDD-DZRRWNRH follow-up): Claude Code does not clean ~/.claude/rules/ on uninstall, so each rule names the
// sign of a left-over copy right under its H1. WHY it must not switch the rule off: a missing DATA dir can also mean a
// broken install, and an inert rule would silently drop the governance it carries; the user decides, file by file.
test('the three rules carry the left-over notice right under the H1, rule kept in force, no janitor wording', () => {
  const RULE_FILES = ['prrd-design-rules.md', 'trdd-design-tasks.md', 'universal-kanban.md']
  const NOTICE = 'If the directory `{{3P_DATA_DIR}}` does not exist, this file may be left over from an uninstalled 3-pillars-tasks-management plugin'
  for (const rel of RULE_FILES) {
    const lines = read(rel).split('\n')
    assert.ok(lines[0].startsWith('# '), `rules/${rel}: line 1 is not the H1`)
    // Right under the H1: the first non-blank line after it opens the notice callout.
    const start = lines.findIndex((l, i) => i > 0 && l.trim() !== '')
    assert.ok(start > 0 && lines[start].startsWith('> ') && lines[start].includes('Left-over check'), `rules/${rel}: the line under the H1 is not the notice: ${lines[start]}`)
    const stop = lines.findIndex((l, i) => i > start && !l.startsWith('>'))
    const callout = lines.slice(start, stop).map((l) => l.replace(/^>\s?/, '')).join(' ')
    assert.ok(callout.includes(NOTICE), `rules/${rel}: notice text missing`)
    assert.ok(callout.includes('THIS rule file only') && callout.includes('design/') && callout.includes('memory store'), `rules/${rel}: delete scope missing`)
    assert.ok(callout.includes('The rule stays in force'), `rules/${rel}: notice must keep the rule in force`)
    assert.ok(!/inert|janitor/i.test(callout), `rules/${rel}: notice says inert or names the janitor`)
  }
})

// TRDD-2EE3BIQY: USER, 2026-11-18, "all issues you encounter must be converted into TRDDs to be solved." WHY these checks: the
// rule only works if it is in the shipped text where an agent reads it (step 16), is not undone by the "does not apply" section,
// is echoed by the kanban rule, and has its reasoning in the reference; a missing piece lets a later edit drop it unnoticed.
test('the every-issue rule is step 16 of the TRDD rule with the USER sentence, the kanban rule points at it, the reference has its section', () => {
  const SENTENCE = 'all issues you encounter must be converted into TRDDs to be solved.'
  const trdd = read('trdd-design-tasks.md')
  assert.match(trdd, /^16\. \*\*Every issue met while working becomes a TRDD, in the turn it is met\.\*\*/m, 'rules/trdd-design-tasks.md: step 16 heading missing')
  assert.ok(trdd.includes(SENTENCE), 'rules/trdd-design-tasks.md: the USER sentence is missing')
  // USER, 2026-12-07: janitor and repo-maintenance issues may go to a janitor ticket instead of a TRDD; held here so an edit cannot
  // drop it. Checked INSIDE step 16 (from its heading to step 17's), so the sentence cannot move to another step unnoticed.
  const step16At = trdd.search(/^16\. /m)
  const step17At = trdd.search(/^17\. /m)
  assert.ok(step16At >= 0 && step17At > step16At, 'rules/trdd-design-tasks.md: steps 16 and 17 missing or out of order')
  assert.ok(trdd.slice(step16At, step17At).replace(/\s+/g, ' ').includes('unless they are related to the janitor or to the repo maintainance, in which case just opening a janitor tiket would be enough'), 'rules/trdd-design-tasks.md: step 16 lacks the janitor-ticket exception')
  const notApplyAt = trdd.indexOf('## Does NOT apply to')
  assert.ok(notApplyAt >= 0, 'rules/trdd-design-tasks.md: the section "Does NOT apply to" is missing')
  assert.ok(trdd.slice(notApplyAt).includes('An ISSUE is never one'), 'rules/trdd-design-tasks.md: "Does NOT apply to" does not exclude issues ("An ISSUE is never one")')
  const kanban = read('universal-kanban.md')
  const from = kanban.indexOf('## TRDD discipline')
  const to = kanban.indexOf('## Why this exists')
  assert.ok(from >= 0 && to > from, 'rules/universal-kanban.md: the sections "TRDD discipline" and "Why this exists" are missing or out of order')
  const discipline = kanban.slice(from, to)
  assert.ok(discipline.includes('**Every issue is a TRDD.**'), 'rules/universal-kanban.md: the "Every issue is a TRDD" bullet is missing under TRDD discipline')
  assert.ok(discipline.includes('`trdd-design-tasks.md` step 16'), 'rules/universal-kanban.md: the bullet does not point at step 16 of trdd-design-tasks.md')
  assert.ok(discipline.replace(/\s+/g, ' ').includes('may go to a janitor ticket instead'), 'rules/universal-kanban.md: the bullet does not state the janitor-ticket exception of step 16')
  const reference = read('references/trdd-design-tasks-full.md')
  assert.ok(reference.split('\n').includes('## Every issue met while working becomes a TRDD'), 'rules/references/trdd-design-tasks-full.md: the section heading is missing')
  assert.ok(reference.includes('**Janitor and repo maintenance.**'), 'rules/references/trdd-design-tasks-full.md: the janitor-ticket exception paragraph is missing')
  // The reference wraps the quote across two lines, so compare with whitespace collapsed.
  assert.ok(reference.replace(/\s+/g, ' ').includes(SENTENCE), 'rules/references/trdd-design-tasks-full.md: the USER sentence is missing')
})

// TRDD-JEYSRYVK: USER, 2026-11-18, "everything is inside a TRDD and a TRDD can be anything." WHY these checks: the order widens the
// rule from non-trivial work to all work, and says a card is a scratch file, not a TRDD; a later edit that brings back the
// "non-trivial" scope, a "trivial same-session" exemption or the word card for a TRDD in the two rule files would undo it unnoticed.
test('the TRDD rule says everything is a TRDD, exempts no small task, and neither rule file calls a TRDD a card', () => {
  const SENTENCE = 'everything is inside a TRDD and a TRDD can be anything.'
  const trdd = read('trdd-design-tasks.md')
  assert.ok(trdd.includes(SENTENCE), 'rules/trdd-design-tasks.md: the USER sentence is missing')
  assert.ok(!trdd.includes('non-trivial'), 'rules/trdd-design-tasks.md: still scopes the rule to non-trivial work')
  const notApplyAt = trdd.indexOf('## Does NOT apply to')
  assert.ok(notApplyAt >= 0, 'rules/trdd-design-tasks.md: the section "Does NOT apply to" is missing')
  assert.ok(!trdd.slice(notApplyAt).includes('trivial same-session'), 'rules/trdd-design-tasks.md: "Does NOT apply to" still exempts a trivial same-session task')
  for (const rel of ['trdd-design-tasks.md', 'universal-kanban.md']) {
    const m = read(rel).match(/\bcards?\b/i)
    assert.ok(!m, `rules/${rel}: the word "${m && m[0]}" is back; a TRDD is not a card`)
  }
  const reference = read('references/trdd-design-tasks-full.md')
  assert.ok(reference.replace(/\s+/g, ' ').includes(SENTENCE), 'rules/references/trdd-design-tasks-full.md: the USER sentence is missing')
  assert.ok(reference.split('\n').includes('## Everything is a TRDD'), 'rules/references/trdd-design-tasks-full.md: the section "Everything is a TRDD" is missing')
})


// TRDD-X07RDUFF: USER, 2026-11-18, "All handoffs must go there." WHY these checks: the order makes design/handoffs/ the one home of
// handoffs; an earlier rule text sent session handoffs to docs_dev/ (that sentence is already gone from both files, so the last check
// is a guard against its return, not proof of a removal), and a later edit that drops the folder or brings that sentence back
// would undo the order unnoticed.
test('the TRDD rule and its reference name handoffs/ as the home of handoffs and no longer send them to docs_dev/', () => {
  const SENTENCE = 'All handoffs must go there.'
  const trdd = read('trdd-design-tasks.md')
  assert.ok(trdd.includes('`handoffs/`'), 'rules/trdd-design-tasks.md: the folder `handoffs/` is not named')
  assert.ok(trdd.includes(SENTENCE), 'rules/trdd-design-tasks.md: the USER sentence is missing')
  const reference = read('references/trdd-design-tasks-full.md')
  assert.ok(reference.replace(/\s+/g, ' ').includes(SENTENCE), 'rules/references/trdd-design-tasks-full.md: the USER sentence is missing')
  for (const [rel, text] of [['trdd-design-tasks.md', trdd], ['references/trdd-design-tasks-full.md', reference]]) {
    assert.ok(!/handoff[^.\n]*docs_dev/i.test(text), `rules/${rel}: sends session handoffs to docs_dev/ again`)
  }
})

// TRDD-SIADVR8L: USER, 2026-12-07, only the main agent writes in design/. WHY the exception is checked too: the USER first allowed any
// automation and then narrowed it, so a later edit that drops a half of the condition would let a subagent in through an automation.
test('the TRDD rule lets only the main agent write in design/, with the narrow exception, and the other two rules point at it', () => {
  const step = read('trdd-design-tasks.md').match(/^17\. [\s\S]*?(?=^(?:18\. |## ))/m)
  assert.ok(step, 'rules/trdd-design-tasks.md: step 17 is missing')
  const text = step[0].replace(/\s+/g, ' ')
  for (const s of [
    '**Only the main agent writes in a `design/` folder, whatever its model.**',
    'no subagent must write in the design folder. ever.',
    'invoked by the main agent',
    'with a registered guarantoor server, invoked by an entitled agent like MANAGER or CHIEF-OF-STAFF or ORCHESTRATOR',
    'never activated intentionally by subagents.',
    'A subagent that the main agent starts is not automation, and neither is a janitor agent invoked from a skill or a command: the main agent makes those changes itself.',
    'Background agents that a mod spawns, and janitor background agents that a mod or a cron fire spawns to run a chore or maintenance, count as automation and may write in `design/`',
    'Every issue a 3-pillars linter finds is fixed by the main agent itself or, where the ai-maestro-janitor plugin is installed, becomes a janitor ticket that the main agent opens',
    'a change or decision about the project, or a bug in its code, is a TRDD instead',
    'A subagent can still save the proposal files or mockups into the design_dev folder, and notify the main agent of the path.',
    'The main agent reads and evaluates those files, decides whether they are correct and follow its instructions',
    'the only one that can move those files into the design folder',
    'an entitled external agent that got the path of a file in `design_dev/` examines it and decides whether to have a mod move it.',
    'The mods that save requirement drafts and handoffs may write in `design/`',
    'a subagent must never be the one invoking explicitly the mods',
    '`design/` is git-tracked; `design_dev/`, like every `*_dev/` folder, is gitignored and never pushed.',
  ]) assert.ok(text.includes(s), `rules/trdd-design-tasks.md: step 17 lacks "${s}"`)
  for (const rel of ['universal-kanban.md', 'prrd-design-rules.md']) assert.match(read(rel), /`trdd-design-tasks\.md`\s+step\s+17/, `rules/${rel}: does not point at step 17`)
})

// TRDD-C46VJHN8: the schema block of the reference is what an agent copies, so it holds the fields of the spec and no other
// (3P-FLD-100). `unblock-when` stands in it although the USER has not decided on it: the tools leave that one alone too.
test('the schema in the TRDD reference names every field of the tool list and no other', () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
  const text = fs.readFileSync(path.join(root, 'rules', 'references', 'trdd-design-tasks-full.md'), 'utf8')
  const block = text.slice(text.indexOf('### Full schema')).match(/```yaml\n([^]*?)\n```/)[1]
  const named = [...block.matchAll(/^([a-z][a-z-]*):/gm)].map((m) => m[1]).filter((n) => n !== 'unblock-when')
  const source = fs.readFileSync(path.join(root, 'src', 'lib', 'trdd-fields.ts'), 'utf8')
  const list = [...source.match(/TRDD_FIELDS[^=]*= new Set\(\[([^]*?)\]\)/)[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
  assert.deepEqual(named.sort(), list.sort())
})

// TRDD-M2U9S8TR: the opening rule of the reference was copied from the rule file and pointed at numbered steps that the
// reference does not have. WHY names are checked against the headings: a renamed section would leave a dead pointer again.
test('the opening rule of the TRDD reference names sections that exist and says a PROJECT TRDD is a tracked artifact', () => {
  const reference = read('references/trdd-design-tasks-full.md')
  const opening = reference.match(/^\*\*Rule:\*\*[\s\S]*?\n\n/m)[0].replace(/\s+/g, ' ')
  assert.doesNotMatch(opening, /\bsteps? \d/)
  assert.doesNotMatch(reference, /\(step \d+\)|of step \d+/, 'the reference has no numbered steps of its own')
  assert.ok(opening.includes('A PROJECT TRDD is a git-tracked artifact of the project'), opening)
  assert.ok(opening.includes('The frontmatter alone answers the ordinary questions about a TRDD'), opening)
  const headings = [...reference.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1])
  const named = [...opening.matchAll(/see "([^"]+)"/g)].map((m) => m[1])
  assert.equal(named.length, 2, opening)
  for (const name of named) assert.ok(headings.includes(name), `no section "${name}"`)
})

// TRDD-4LVR2DP8: the installed kanban rule is read in projects that have none of this repository's source files, so it owns the
// column vocabulary itself. WHY the source is read here: the rule's lists must stay equal to what the tools accept.
// TRDD-FIHV2N9L: a rule teaches when, the skill which tool; without the pointer a reader of the rule alone guesses a verb.
test('each of the three rules names the skill that says which tool answers a question, and the skill exists', () => {
  const skill = 'trdd-prrd-spec-commands'
  assert.match(fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8'), new RegExp(`^name: ${skill}$`, 'm'))
  for (const rel of ['prrd-design-rules.md', 'trdd-design-tasks.md', 'universal-kanban.md']) assert.ok(read(rel).includes(`3-pillars-tasks-management:${skill}`), rel)
})
// TRDD-43QGMRS0: the rules are installed into the rules folder of the user, where a path under src/ of this repository opens nothing.
test('no file under rules/ cites a path under src/ of this repository', () => {
  const files = fs.readdirSync(RULES, { recursive: true }).filter((name) => fs.statSync(path.join(RULES, name)).isFile())
  assert.ok(files.length >= FILES.length)
  assert.deepEqual(files.filter((name) => /(?<![\w./-])src\//.test(read(name))), [])
})
test('the kanban rule owns the column vocabulary: it lists every column the tools accept and cites no source path', () => {
  const kanban = read('universal-kanban.md')
  for (const rel of ['universal-kanban.md', 'references/universal-kanban-3p300-columns.md']) assert.doesNotMatch(read(rel), /\bsrc\//, `rules/${rel}`)
  const section = kanban.slice(kanban.indexOf('## The ratified 22-column vocabulary'), kanban.indexOf('## Mono-agent operation'))
  // Only the fenced list and the backticked values count: a column named in a sentence of prose ("live in") is not listed.
  const fenced = section.match(/```\n([^]*?)```/)[1].match(/[a-z_]+/g)
  const backticked = [...section.replace(/```[^]*?```/g, '').matchAll(/`([a-z_]+)`/g)].map((m) => m[1])
  const listed = new Set([...fenced, ...backticked])
  const types = fs.readFileSync(path.join(ROOT, 'src', 'types', 'task.ts'), 'utf8')
  const vocabulary = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'trdd-vocabulary.ts'), 'utf8')
  const quoted = (text) => [...text.matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
  const lifecycle = quoted(types.match(/DEFAULT_STATUSES: string\[\] = \[([^\]]*)\]/)[1])
  const bracket = quoted(vocabulary.match(/BRACKET_COLUMNS = \[([^\]]*)\]/)[1])
  assert.deepEqual([lifecycle.length, bracket.length], [22, 5])
  for (const column of [...lifecycle, ...bracket]) assert.ok(listed.has(column), `rules/universal-kanban.md does not list "${column}"`)
})

// TRDD-2VWB5W24: the golden rules of 2026-12-07 on who writes and who reviews the design and the plan. WHY each half is checked:
// a text that names the expert and drops the fallback would leave a project without expert agents unable to move a TRDD on.
test('the design and plan columns go to an expert and a second expert reviews, with the main agent as the fallback', () => {
  const step = read('trdd-design-tasks.md').match(/^20\. [\s\S]*?(?=^## )/m)
  assert.ok(step, 'rules/trdd-design-tasks.md: step 20 is missing')
  const text = step[0].replace(/\s+/g, ' ')
  for (const s of [
    'the main agent spawns an expert subagent of the TRDD\'s domain',
    'A generic worker is never trusted with them.',
    'Another expert agent, never the author, reviews the design (column `design_ai_review`) and the plan',
    'does not leave `plan`',
    'writes its design, plan or review in `design_dev/` and reports the path',
    'copies the accepted text into the TRDD body',
    'If no expert agent specialized in the task is available, the main agent writes the design and the implementation plan itself.',
    'it also does the review itself',
    'the main agent spawns Haiku subagents to investigate, measure and research',
  ]) assert.ok(text.includes(s), `rules/trdd-design-tasks.md: step 20 lacks "${s}"`)
  const columns = read('references/universal-kanban-3p300-columns.md').split(/^(?=- )/m)
  for (const [column, words] of [['design', ['expert', 'Haiku', 'step 20']], ['design_ai_review', ['another expert agent', 'never the author', 'main agent', 'step 20']], ['plan', ['expert', 'Haiku', 'another expert agent', 'main agent', 'step 20']]]) {
    const bullet = columns.find((part) => part.startsWith(`- \`${column}\` —`)).replace(/\s+/g, ' ')
    for (const s of words) assert.ok(bullet.includes(s), `the column ${column} lacks "${s}": ${bullet}`)
  }
  const reference = read('references/trdd-design-tasks-full.md')
  assert.ok(reference.split('\n').includes('| | `design_ai_review` | an expert agent that did not write the design reviews it (the main agent where the project has none) |'), 'the column table does not say who reviews the design')
})

// TRDD-BL10B7PS: USER, 2026-09-24, an archived TRDD never changes (issue 63). WHY: step 12 called the Approval log exempt with no
// bound, so a reader expected an append to an archived TRDD to pass, and every write verb refuses it.
test('the TRDD rule keeps the Approval log exemption to a finished TRDD that is not archived yet', () => {
  const step = read('trdd-design-tasks.md').match(/^12\. [\s\S]*?(?=^13\. )/m)[0].replace(/\s+/g, ' ')
  assert.ok(step.includes('**An archived TRDD is never changed**'), step)
  assert.ok(step.includes('`## Approval log` (append-only, EXEMPT until the TRDD is archived)'), step)
  assert.ok(step.includes('On a finished TRDD that is not archived yet, only `updated:`'), step)
})

// TRDD-WG26MB3Y: the rules that every worker brief names lived in a gitignored folder, so git could neither show a change of
// them nor restore them. WHY the machine paths are checked: a tracked file is read on other machines and published.
test('the common rules for workers are tracked in docs/ without a path of a machine and hold what their TRDDs ask for', () => {
  const text = fs.readFileSync(path.join(ROOT, 'docs', 'worker-common-rules.md'), 'utf8')
  assert.doesNotMatch(text, /\/Volumes\/|\/Users\/|\/home\/[a-z]/)
  const flat = text.replace(/\s+/g, ' ')
  for (const s of [
    'The main session mints a TRDD, before the commit,', // TRDD-A3IHZ66X
    "`fastedit create <file> <<'EOF'`", '`--content-file <path>`', '`--content-is-literal`', // TRDD-P9GXNDD6
    `P='<phrase>' awk '(i = index($0, p = ENVIRON["P"]))`, // TRDD-XRUHNU23
  ]) assert.ok(flat.includes(s), `docs/worker-common-rules.md lacks "${s}"`)
})
