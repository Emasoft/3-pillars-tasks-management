// Unit tests of the handoffs rules (hooks/handoffs/logic.ts, TRDD-0AL0B4Z0), no kit stubs and no mocks: every input
// is a real value of the kind the wiring will pass. Every expected folder, name and text is written out, never built
// from a constant of the module, so a changed default turns these red. The secrets are fake but have the real shapes;
// each is joined at run time so no scanner of this repository reads a whole one in the source.
import { describe, expect, test } from 'claude-code/testing'

import {
  END_LINE,
  GIT_TIMEOUT_MS,
  MAX_COMMITS,
  SKIP_REASON_MAX,
  TASKS_HEAD_BYTES,
  TASKS_MAX_FILES,
  TASKS_MAX_MS,
  afterCaughtDispatch,
  afterUnsavedDispatch,
  alreadySaved,
  branchIsUnborn,
  compactionIdentity,
  compactionRefused,
  createdOf,
  frontmatterIsOpen,
  gitBranchArgs,
  gitGrepArgs,
  gitHeadArgs,
  gitLogArgs,
  grepHits,
  handoffIsComplete,
  handoffLogLine,
  handoffName,
  handoffTarget,
  handoffsFolder,
  handoffsWithKey,
  headSaysNoCommit,
  inWorkPointer,
  parseCommits,
  relativeHandoffFile,
  renderHandoff,
  tasksToRead,
  unsavedAnswer,
  wantsHandoff,
} from '../handoffs/logic'
import { redact } from '../requirements-drafts/logic'

const GITHUB = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')
const EMAIL = ['alice.smith+ci', '@', 'example.co.uk'].join('')
const HOME = '/Users/alice'
const KEY = 'abcdef0123456789'.padEnd(64, '0')
// 2026-11-18T10:40:38Z, written at +01:00.
const AT = Date.UTC(2026, 10, 18, 10, 40, 38)

const realHome = '/home/me'
const noRepo = { repoRoot: null, realRepoRoot: null }

describe('handoffs folder', () => {
  test('in a repository the folder is under the repository root, also for a session started in a subfolder', () => {
    const top = { base: '/work/proj', realBase: '/work/proj', dir: '/work/proj/design/handoffs' }
    const repo = { repoRoot: '/work/proj', realRepoRoot: '/work/proj', realHome }
    expect(handoffsFolder({ root: '/work/proj', realRoot: '/work/proj', ...repo })).toEqual(top)
    expect(handoffsFolder({ root: '/work/proj/sub/deep', realRoot: '/work/proj/sub/deep', ...repo })).toEqual(top)
  })
  test('outside a repository the folder is under the session root', () => {
    expect(handoffsFolder({ root: '/work/loose', realRoot: '/work/loose', realHome, ...noRepo }))
      .toEqual({ base: '/work/loose', realBase: '/work/loose', dir: '/work/loose/design/handoffs' })
  })
  test('the home folder is no project, by real path, and says so', () => {
    const atHome = { none: 'this session runs in the home folder, which is no project' }
    expect(handoffsFolder({ root: '/home/me', realRoot: '/home/me', realHome, ...noRepo })).toEqual(atHome)
    // The spellings differ and the real paths are equal: a session started in a link to the home folder.
    expect(handoffsFolder({ root: '/links/home', realRoot: '/home/me', realHome, ...noRepo })).toEqual(atHome)
  })
  test('a filesystem root is no project, and says so', () => {
    const atTop = { none: 'this session runs at the top of the filesystem, which is no project' }
    expect(handoffsFolder({ root: '/', realRoot: '/', realHome, ...noRepo })).toEqual(atTop)
    expect(handoffsFolder({ root: 'C:\\', realRoot: 'C:\\', realHome: 'C:\\Users\\username', ...noRepo })).toEqual(atTop)
    // A link that leads to the root: the spelling has a parent, the real path has none.
    expect(handoffsFolder({ root: '/mnt/all', realRoot: '/', realHome, ...noRepo })).toEqual(atTop)
  })
  test('an empty session root is no project, with its own reason', () => {
    expect(handoffsFolder({ root: '', realRoot: '', realHome, ...noRepo })).toEqual({ none: 'this session has no project folder' })
  })
  test('a base that ends with a separator gets no second one', () => {
    expect(handoffsFolder({ root: '/work/proj/', realRoot: '/work/proj', realHome, ...noRepo }))
      .toEqual({ base: '/work/proj/', realBase: '/work/proj', dir: '/work/proj/design/handoffs' })
  })
})

describe('which compaction gets a handoff', () => {
  test('the person\'s, the automatic and a plugin\'s compaction of the conversation get one', () => {
    for (const trigger of ['manual', 'auto', 'plugin']) expect(wantsHandoff({ trigger, agentId: undefined })).toEqual({ wanted: true })
  })
  test('a trigger this mod does not know gets one too', () => {
    expect(wantsHandoff({ trigger: 'something-new', agentId: undefined })).toEqual({ wanted: true })
  })
  test('a precompute gets one too: nothing says the compaction that follows it fires the event again', () => {
    expect(wantsHandoff({ trigger: 'precompute', agentId: undefined })).toEqual({ wanted: true })
  })
  test('a subagent that compacts its own transcript gets none, and says why', () => {
    expect(wantsHandoff({ trigger: 'auto', agentId: 'agent-7' }))
      .toEqual({ wanted: false, why: 'a subagent compacts its own transcript, not the conversation of the session' })
  })
})

describe('the name of a handoff and the key of a compaction', () => {
  test('the name is local time, offset, the first 12 characters of the key, and .md', () => {
    expect(handoffName(AT, 60, KEY)).toBe('20261118_114038+0100-abcdef012345.md')
    expect(handoffName(AT, -330, KEY)).toBe('20261118_051038-0530-abcdef012345.md')
  })
  test('a key that is no hex digest is refused, not named', () => {
    expect(() => handoffName(AT, 60, '')).toThrow()
    expect(() => handoffName(AT, 60, 'abc')).toThrow()
    expect(() => handoffName(AT, 60, 'ABCDEF012345')).toThrow()
    expect(() => handoffName(AT, 60, '../../etc/x')).toThrow()
  })
  test('the path a handoff or a log line holds is under design/handoffs, never absolute', () => {
    expect(relativeHandoffFile('20261118_114038+0100-abcdef012345.md')).toBe('design/handoffs/20261118_114038+0100-abcdef012345.md')
  })
  test('one compaction has one identity, and facts that only read alike have two', () => {
    const same = { sessionId: 's1', messageCount: 12, lastHandle: 'h9' }
    expect(compactionIdentity(same)).toBe(compactionIdentity({ ...same }))
    // Joined without marks, these two would both read "s1123": a session id that ends where a count begins.
    expect(compactionIdentity({ sessionId: 's1', messageCount: 12, lastHandle: '3' }))
      .not.toBe(compactionIdentity({ sessionId: 's11', messageCount: 2, lastHandle: '3' }))
    // The same count reached again after a compaction, with another last message: another compaction.
    expect(compactionIdentity({ ...same, lastHandle: 'h40' })).not.toBe(compactionIdentity(same))
    expect(compactionIdentity({ ...same, sessionId: 's2' })).not.toBe(compactionIdentity(same))
  })
  test('the files of one compaction are found by its key in a whole handoff name, oldest first', () => {
    const names = [
      '20261118_120000+0100-abcdef012345.md',
      'other.md',
      '20261118_114038+0100-abcdef012345.md',
      '20261118_114039+0100-ffffffffffff.md',
      // The key at the end of a name of another kind, and a handoff name with more after or before it: none is a handoff.
      'notes-abcdef012345.md',
      '20261118_114038+0100-abcdef012345.md.bak',
      'x20261118_114038+0100-abcdef012345.md',
    ]
    expect(handoffsWithKey(names, KEY)).toEqual(['20261118_114038+0100-abcdef012345.md', '20261118_120000+0100-abcdef012345.md'])
    expect(handoffsWithKey(['other.md'], KEY)).toEqual([])
  })
  test('a handoff is complete only when its last non-blank line is the end line', () => {
    expect(handoffIsComplete('---\nid: "X"\n---\n\nbody\n\n<!-- handoff:end -->\n')).toBe(true)
    expect(handoffIsComplete('---\n---\nbody\n<!-- handoff:end -->\n \n\t\n')).toBe(true)
    expect(handoffIsComplete('---\nid: "X"\n---\n\nbody\n')).toBe(false)
    expect(handoffIsComplete('---\n---\n<!-- handoff:end -->\nmore text\n')).toBe(false)
    expect(handoffIsComplete('')).toBe(false)
    expect(END_LINE).toBe('<!-- handoff:end -->')
  })
  test('a handoff of this compaction exists only when one of its files is complete', () => {
    const whole = '---\n---\nbody\n<!-- handoff:end -->\n'
    const cut = '---\nid: "X"\n---\n\n# Handoff before a comp'
    expect(alreadySaved([])).toBe(false)
    expect(alreadySaved([cut])).toBe(false)
    expect(alreadySaved([cut, whole])).toBe(true)
  })
})

describe('what a handoff points to', () => {
  const card = (id: string, column: string) =>
    `---\ntrdd-id: ${id}\ntitle: A mod that saves a handoff\ncolumn: ${column}\nstatus: tasked\n---\n\n# A mod that saves a handoff\n\n## STATE\n\nNEXT ACTION wire the hook\n`
  test('a TRDD in a work column gives its id and its file under the base, and nothing else', () => {
    expect(inWorkPointer('TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md', card('0AL0B4Z0', 'dev')))
      .toEqual({ id: '0AL0B4Z0', file: 'design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md' })
    for (const column of ['verify_assumptions', 'plan', 'dispatch', 'testing', 'ai_review', 'human_review']) {
      expect(inWorkPointer('TRDD-x.md', card('0AL0B4Z0', column))).toEqual({ id: '0AL0B4Z0', file: 'design/tasks/TRDD-x.md' })
    }
  })
  test('an id written in lower case is pointed to in upper case', () => {
    expect(inWorkPointer('TRDD-x.md', card('0al0b4z0', 'dev'))?.id).toBe('0AL0B4Z0')
  })
  test('a TRDD that is not taken up, done or not worked on gives no pointer', () => {
    for (const column of ['backburner', 'approval', 'design', 'todo', 'complete', 'published', 'live', 'blocked', 'failed', 'superseded', 'proposal']) {
      expect(inWorkPointer('TRDD-x.md', card('0AL0B4Z0', column))).toBeUndefined()
    }
  })
  test('a file that is no whole TRDD gives no pointer', () => {
    // No frontmatter, a frontmatter with no closing line, no id, an id of the wrong length, and a column line that
    // stands in the body and not in the frontmatter.
    expect(inWorkPointer('notes.md', '# notes\n\ncolumn: dev\ntrdd-id: 0AL0B4Z0\n')).toBeUndefined()
    expect(inWorkPointer('TRDD-x.md', '---\ntrdd-id: 0AL0B4Z0\ncolumn: dev\n')).toBeUndefined()
    expect(inWorkPointer('TRDD-x.md', '---\ncolumn: dev\n---\n')).toBeUndefined()
    expect(inWorkPointer('TRDD-x.md', '---\ntrdd-id: 0AL0B4Z\ncolumn: dev\n---\n')).toBeUndefined()
    expect(inWorkPointer('TRDD-x.md', '---\ntrdd-id: 0AL0B4Z0\ncolumn: todo\n---\n\ncolumn: dev\n')).toBeUndefined()
    expect(inWorkPointer('TRDD-x.md', '')).toBeUndefined()
  })
  test('a TRDD with Windows line ends is read like any other', () => {
    expect(inWorkPointer('TRDD-x.md', '---\r\ntrdd-id: 0AL0B4Z0\r\ncolumn: dev\r\n---\r\n\r\nbody\r\n')).toEqual({ id: '0AL0B4Z0', file: 'design/tasks/TRDD-x.md' })
  })
  test('the git call asks for the last ten commits, hash and subject only', () => {
    expect(gitLogArgs()).toEqual(['log', '-n', '10', '--format=%h%x09%s'])
    expect(MAX_COMMITS).toBe(10)
  })
  test('after a log that failed one more call asks whether HEAD names a commit, and writes nothing when it names none', () => {
    expect(gitHeadArgs()).toEqual(['rev-parse', '--verify', '-q', 'HEAD'])
  })
  test('HEAD names no commit only when that call exits 1 with no output', () => {
    expect(headSaysNoCommit(1, '')).toBe(true)
    expect(headSaysNoCommit(1, '\n')).toBe(true)
    // HEAD names a commit; a git call that failed; exit 1 with an output.
    expect(headSaysNoCommit(0, 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678\n')).toBe(false)
    expect(headSaysNoCommit(0, '')).toBe(false)
    expect(headSaysNoCommit(128, '')).toBe(false)
    expect(headSaysNoCommit(2, '')).toBe(false)
    expect(headSaysNoCommit(1, 'a1b2c3d\n')).toBe(false)
  })
  test('after HEAD names no commit a third call asks whether HEAD names a branch (TRDD-RQBX73CD)', () => {
    expect(gitBranchArgs()).toEqual(['symbolic-ref', '-q', 'HEAD'])
  })
  test('the current branch has no commit only when that third call exits 0; a broken ref exits 128, and any other code is no proof', () => {
    expect(branchIsUnborn(0)).toBe(true)
    for (const code of [128, 1, 2, -1]) expect(branchIsUnborn(code)).toBe(false)
  })
  test('the commits are read from the output of that call, a tab inside a subject kept', () => {
    const out = '54244b8\trefactor: remove dead code (TRDD-4CMN5E0B)\nb21381e\tfix: a\ttab\ne623d97\t\n'
    expect(parseCommits(out)).toEqual([
      { sha: '54244b8', subject: 'refactor: remove dead code (TRDD-4CMN5E0B)' },
      { sha: 'b21381e', subject: 'fix: a\ttab' },
      { sha: 'e623d97', subject: '' },
    ])
    expect(parseCommits('')).toEqual([])
  })
  test('a line that is no commit of that format is not listed as one', () => {
    expect(parseCommits('warning: something\tfrom git\n54244b8\tone\n\nfatal\n')).toEqual([{ sha: '54244b8', subject: 'one' }])
  })
})

describe('the text of a handoff', () => {
  const facts = {
    id: '20261118_114038+0100-abcdef012345',
    created: '2026-11-18T11:40:38+0100',
    session: '413657db-7d1d-477f-af9b-2cefe3b30cd3',
    trigger: 'auto',
    inWork: [
      { id: '0AL0B4Z0', file: 'design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md' },
      { id: 'X07RDUFF', file: 'design/tasks/TRDD-20261118_104037+0100-X07RDUFF-a-folder.md' },
    ],
    commits: [
      { sha: '54244b8', subject: 'refactor(requirements-drafts): remove dead code (TRDD-4CMN5E0B)' },
      { sha: 'b21381e', subject: 'fix: the mover refuses a relative root' },
    ],
  }
  test('the whole text: a header, the TRDDs in work by id and file in file order, the last commits, the end line', () => {
    expect(renderHandoff(facts)).toEqual({
      redacted: 0,
      text: [
        '---',
        'id: "20261118_114038+0100-abcdef012345"',
        'created: "2026-11-18T11:40:38+0100"',
        'session: "413657db-7d1d-477f-af9b-2cefe3b30cd3"',
        'trigger: "auto"',
        '---',
        '',
        '# Handoff before a compaction',
        '',
        'Written by the handoffs mod before the conversation of this session was compacted. It points to the records and',
        'copies no state out of them: the STATE block of each TRDD below is the record, so read that first.',
        '',
        '## TRDDs in work (2)',
        '',
        '- TRDD-X07RDUFF: design/tasks/TRDD-20261118_104037+0100-X07RDUFF-a-folder.md',
        '- TRDD-0AL0B4Z0: design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md',
        '',
        '## Last commits (2)',
        '',
        '- 54244b8 refactor(requirements-drafts): remove dead code (TRDD-4CMN5E0B)',
        '- b21381e fix: the mover refuses a relative root',
        '',
        '<!-- handoff:end -->',
        '',
      ].join('\n'),
    })
  })
  test('a handoff as rendered is complete', () => {
    expect(handoffIsComplete(renderHandoff(facts).text)).toBe(true)
  })
  test('a secret in a commit subject is masked before it is written, and counted', () => {
    const dirty = { ...facts, commits: [{ sha: '54244b8', subject: `ci: use token ${GITHUB} for the upload` }, { sha: 'b21381e', subject: 'fix: a root' }] }
    const handoff = renderHandoff(dirty)
    expect(handoff.text).not.toContain(GITHUB)
    expect(handoff.text).toContain('- 54244b8 ci: use token [REDACTED:')
    expect(handoff.redacted).toBe(1)
  })
  test('masking takes no pointer: the ids, the files, the hashes and the session stay as written', () => {
    const dirty = { ...facts, commits: [{ sha: '54244b8', subject: `ci: use token ${GITHUB}` }, facts.commits[1]!] }
    const text = renderHandoff(dirty).text
    for (const kept of ['TRDD-0AL0B4Z0', 'TRDD-X07RDUFF', facts.inWork[0]!.file, facts.inWork[1]!.file, '54244b8', 'b21381e', facts.session, facts.id]) {
      expect(text).toContain(kept)
    }
    // And a handoff with no secret in it holds nothing the shared redactor takes for one, so a later pass over the
    // whole file would cut no pointer either.
    expect(redact(renderHandoff(facts).text).count).toBe(0)
  })
  test('a handoff copies no state out of a TRDD: no title, no column, no STATE text', () => {
    const card = '---\ntrdd-id: 0AL0B4Z0\ntitle: Zebra crossing rework\ncolumn: testing\n---\n\n# Zebra crossing rework\n\n## STATE\n\nNEXT ACTION repaint the stripes\n'
    const pointer = inWorkPointer('TRDD-20261118_104038+0100-0AL0B4Z0-z.md', card)!
    const text = renderHandoff({ ...facts, inWork: [pointer] }).text
    expect(text).toContain('- TRDD-0AL0B4Z0: design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-z.md')
    for (const state of ['Zebra', 'testing', 'NEXT ACTION', 'repaint']) expect(text).not.toContain(state)
  })
  test('with no TRDD in work the handoff says so and names the work columns', () => {
    const text = renderHandoff({ ...facts, inWork: [] }).text
    expect(text).toContain('## TRDDs in work (0)\n\nNo TRDD in design/tasks is in a work column (verify_assumptions, plan, dispatch, dev, testing, ai_review, human_review).\n')
  })
  test('outside a git repository the handoff says the commits were not read', () => {
    const text = renderHandoff({ ...facts, commits: undefined }).text
    expect(text).toContain('## Last commits (0)\n\nNot read: this project is no git repository.\n')
  })
  test('when the current branch has no commit the handoff says so, in words that hold beside branches that have commits', () => {
    const text = renderHandoff({ ...facts, commits: [] }).text
    expect(text).toContain('## Last commits (0)\n\nThe current branch has no commit yet.\n')
    expect(text).not.toContain('The repository has no commit')
  })
})

describe('when the handoff could not be saved', () => {
  test('the person\'s own compaction is skipped, with the reason in the line the person reads', () => {
    expect(unsavedAnswer('manual', 'the disk is full', HOME))
      .toEqual({ skip: 'Not compacted: the handoff of this compaction could not be saved (the disk is full).' })
  })
  test('an automatic, a plugin\'s and an unknown compaction go on', () => {
    for (const trigger of ['auto', 'plugin', 'something-new']) expect(unsavedAnswer(trigger, 'the disk is full', HOME)).toEqual({ proceed: true })
  })
  test('the reason is masked and on one line before the person reads it', () => {
    const answer = unsavedAnswer('manual', `EACCES ${HOME}/proj/design/handoffs\nfor ${EMAIL} with ${GITHUB}`, HOME)
    const skip = 'skip' in answer ? answer.skip : ''
    for (const secret of [GITHUB, EMAIL, HOME, 'alice']) expect(skip).not.toContain(secret)
    expect(skip).toContain('EACCES ~/proj/design/handoffs for [REDACTED:email] with [REDACTED:')
    expect(skip).not.toContain('\n')
  })
  test('a long reason is cut to its cap', () => {
    const answer = unsavedAnswer('manual', 'x'.repeat(5000), HOME)
    const skip = 'skip' in answer ? answer.skip : ''
    const lead = 'Not compacted: the handoff of this compaction could not be saved ('
    expect(SKIP_REASON_MAX).toBe(300)
    expect(Array.from(skip).length).toBe(lead.length + 300 + ').'.length)
    expect(skip.endsWith('…).')).toBe(true)
  })
})

describe('the debug-log line', () => {
  const file = 'design/handoffs/20261118_114038+0100-abcdef012345.md'
  test('a saved handoff: the file, the trigger and the counts', () => {
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 10, redacted: 1 }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 10; secret values masked: 1)`)
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'manual', inWork: 0, commits: undefined, redacted: 0 }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger manual; TRDDs in work: 0; no git repository; secret values masked: 0)`)
  })
  test('a handoff that already exists: nothing written', () => {
    expect(handoffLogLine({ kind: 'already-saved', file, trigger: 'auto' }, HOME))
      .toBe(`handoffs: ${file} already holds the handoff of this compaction (trigger auto); nothing written`)
  })
  test('a compaction that gets no handoff, and a session with no project: each with its reason', () => {
    expect(handoffLogLine({ kind: 'not-wanted', why: 'a subagent compacts its own transcript, not the conversation of the session' }, HOME))
      .toBe('handoffs: no handoff for this compaction: a subagent compacts its own transcript, not the conversation of the session')
    expect(handoffLogLine({ kind: 'no-project', why: 'this session runs in the home folder, which is no project' }, HOME))
      .toBe('handoffs: no handoff, the compaction goes on: this session runs in the home folder, which is no project')
  })
  test('a handoff that could not be saved: whether the compaction was skipped or goes on', () => {
    expect(handoffLogLine({ kind: 'unsaved', trigger: 'manual', reason: 'the disk is full', skipped: true }, HOME))
      .toBe('handoffs: the handoff could not be saved, the compaction was skipped (trigger manual): the disk is full')
    expect(handoffLogLine({ kind: 'unsaved', trigger: 'auto', reason: 'the disk is full', skipped: false }, HOME))
      .toBe('handoffs: the handoff could not be saved, the compaction goes on (trigger auto): the disk is full')
  })
  test('the line is masked from secrets, e-mail addresses and the home folder, and is one line', () => {
    const reason = `EACCES ${HOME}/proj/design/handoffs\nfor ${EMAIL} with ${GITHUB} and /Users/carol/x`
    const line = handoffLogLine({ kind: 'unsaved', trigger: 'auto', reason, skipped: false }, HOME)
    for (const secret of [GITHUB, EMAIL, HOME, 'alice', 'carol']) expect(line).not.toContain(secret)
    expect(line).toContain('EACCES ~/proj/design/handoffs for [REDACTED:email] with [REDACTED:')
    expect(line).not.toContain('\n')
  })
})

// Increment 2 (the wiring, ../handoffs/register.ts): the bounds of the step that reads the tasks folder, commits that
// could not be read, and the lines both add. Each one is a rule the wiring needed and increment 1 did not hold.
describe('the bounds of reading the tasks folder', () => {
  test('the caps are these: 500 files, 2 seconds, the first 4096 bytes of each file; git gets 5 seconds', () => {
    expect(TASKS_MAX_FILES).toBe(500)
    expect(TASKS_MAX_MS).toBe(2000)
    expect(TASKS_HEAD_BYTES).toBe(4096)
    expect(GIT_TIMEOUT_MS).toBe(5000)
  })
  test('only TRDD files are read, the newest name first', () => {
    const names = ['README.md', 'TRDD-20261116_090000+0100-AAAA1111-a.md', 'notes.txt', 'TRDD-20261118_104038+0100-0AL0B4Z0-b.md', 'TRDD-20261117_090000+0100-BBBB2222-c.md.bak', 'trdd-lower.md']
    expect(tasksToRead(names)).toEqual({ names: ['TRDD-20261118_104038+0100-0AL0B4Z0-b.md', 'TRDD-20261116_090000+0100-AAAA1111-a.md'], left: 0 })
    expect(tasksToRead([])).toEqual({ names: [], left: 0 })
  })
  test('past the cap of files the oldest are left out, and counted', () => {
    const names = Array.from({ length: 503 }, (_, i) => `TRDD-2026${String(1000 + i)}_000000+0100-${String(i).padStart(8, '0')}-x.md`)
    const plan = tasksToRead(names)
    expect(plan.names.length).toBe(500)
    expect(plan.left).toBe(3)
    expect(plan.names[0]).toBe(names[502])
    expect(plan.names[499]).toBe(names[3])
    expect(tasksToRead(names.slice(0, 500))).toEqual({ names: [...names.slice(0, 500)].reverse(), left: 0 })
  })
  test('a head whose frontmatter does not close was cut before its column: it is open', () => {
    expect(frontmatterIsOpen('---\ntrdd-id: 0AL0B4Z0\ntitle: a very long ti')).toBe(true)
    expect(frontmatterIsOpen('---\r\ntrdd-id: 0AL0B4Z0\r\ncolumn: de')).toBe(true)
    expect(frontmatterIsOpen('---\ntrdd-id: 0AL0B4Z0\ncolumn: dev\n---\n\nbody cut he')).toBe(false)
    // A file that opens no frontmatter is no TRDD, cut or not.
    expect(frontmatterIsOpen('# A note\n\ntext')).toBe(false)
    expect(frontmatterIsOpen('')).toBe(false)
  })
})

// TRDD-E5UTGA3X, decided 2026-12-26: one git grep finds the files with a line that puts them in a work column, and only
// those heads are read; with no answer it can take, the bounded reading of every head runs as before.
describe('the git grep filter of the tasks folder', () => {
  const run = (exitCode: number, stdout: string, isStdoutTruncated = false) => ({ exitCode, stdout, isStdoutTruncated })
  const A = 'TRDD-20261116_090000+0100-AAAA1111-a.md'
  const B = 'TRDD-20261118_104038+0100-0AL0B4Z0-b.md'

  // TRDD-F3A04NRW point 10: run in the tasks folder itself with the pathspec '.', one level deep. With design/ a link,
  // `git grep --no-index ... -- design/tasks` from the project printed nothing and exited 1: git does not follow a link
  // in a pathspec, and the process starts in the folder the link leads to (tests/handoffs-git-grep.test.mjs, real git).
  test('the call: no index, one level, names only, the work columns of a column line, in the tasks folder itself', () => {
    expect(gitGrepArgs()).toEqual([
      'grep',
      '--no-index',
      '--max-depth',
      '0',
      '-l',
      '-E',
      '^column:[[:space:]]*(verify_assumptions|plan|dispatch|dev|testing|ai_review|human_review)[[:space:]]*$',
      '--',
      '.',
    ])
  })

  test('its hits that are TRDD files of the listing are read, the newest name first; exit 1 is no hit', () => {
    expect(grepHits(run(0, `${A}\n${B}\nREADME.md\n`), [A, B, 'README.md'])).toEqual([B, A])
    // A hit that is no regular file of the listing (a link is listed as other) is not read.
    expect(grepHits(run(0, `${A}\n${B}\n`), [A])).toEqual([A])
    expect(grepHits(run(1, ''), [A, B])).toEqual([])
  })

  test('an answer it cannot take is none: another exit, a cut answer, or a line it does not know', () => {
    expect(grepHits(run(128, ''), [A])).toBeUndefined()
    expect(grepHits(run(2, `${A}\n`), [A])).toBeUndefined()
    expect(grepHits(run(0, `${A}\n`, true), [A])).toBeUndefined()
    // A name with a folder in it: the call names the tasks folder itself, one level deep, so this answer is not its own.
    expect(grepHits(run(0, `design/tasks/${A}\n`), [A])).toBeUndefined()
    expect(grepHits(run(0, `/work/proj/design/tasks/${A}\n`), [A])).toBeUndefined()
  })
})

describe('a handoff whose list is partial or whose commits were not read', () => {
  const facts = {
    id: '20261118_114038+0100-abcdef012345',
    created: '2026-11-18T11:40:38+0100',
    session: 'sess-1',
    trigger: 'auto',
    inWork: [{ id: '0AL0B4Z0', file: 'design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md' }],
    commits: [{ sha: '54244b8', subject: 'fix: a root' }],
  }
  const PARTIAL_7 = 'This list is partial: 7 TRDD files of design/tasks were not read (at most 500 files, 2000 ms and the first 4096 bytes of each are read), so a TRDD in work can be missing from it.'
  test('with TRDD files not read the list says it is partial, after the TRDDs that were found', () => {
    const text = renderHandoff({ ...facts, tasksUnread: 7 }).text
    expect(text).toContain(`## TRDDs in work (1)\n\n- TRDD-0AL0B4Z0: design/tasks/TRDD-20261118_104038+0100-0AL0B4Z0-a-mod.md\n\n${PARTIAL_7}\n\n## Last commits (1)\n`)
    expect(handoffIsComplete(text)).toBe(true)
  })
  // TRDD-VLYRJJ78: when the reading stopped short of the oldest TRDD file, the handoff names the oldest file read.
  test('a list cut by a cap names the oldest file read, after the partial line', () => {
    const text = renderHandoff({ ...facts, tasksUnread: 7, oldestRead: 'TRDD-20261103_090000+0100-49Y8BPHD-old.md' }).text
    expect(text).toContain(`\n${PARTIAL_7}\n\nThe files are read newest first, and the oldest one read is design/tasks/TRDD-20261103_090000+0100-49Y8BPHD-old.md: a TRDD in work in an older file is not listed.\n\n## Last commits (1)\n`)
    expect(handoffIsComplete(text)).toBe(true)
  })
  test('one file not read is said in the singular', () => {
    expect(renderHandoff({ ...facts, tasksUnread: 1 }).text)
      .toContain('\nThis list is partial: 1 TRDD file of design/tasks was not read (at most 500 files, 2000 ms and the first 4096 bytes of each are read), so a TRDD in work can be missing from it.\n')
  })
  test('with files not read and no TRDD found, the handoff does not say that none is in work', () => {
    const text = renderHandoff({ ...facts, inWork: [], tasksUnread: 7 }).text
    expect(text).toContain(`## TRDDs in work (0)\n\nNo TRDD in a work column (verify_assumptions, plan, dispatch, dev, testing, ai_review, human_review) is among the files of design/tasks that were read.\n\n${PARTIAL_7}\n`)
    expect(text).not.toContain('No TRDD in design/tasks is in a work column')
  })
  test('with every file read, 0 or absent, the text is the one of increment 1', () => {
    expect(renderHandoff({ ...facts, tasksUnread: 0 })).toEqual(renderHandoff(facts))
    expect(renderHandoff(facts).text).not.toContain('partial')
  })
  test('commits that could not be read: the handoff says so, counts none, and holds no reason', () => {
    const handoff = renderHandoff({ ...facts, commits: 'unread' })
    expect(handoff.text).toContain('## Last commits (0)\n\nNot read: the git call failed or ran out of time, so the last commits are not listed here.\n')
    expect(handoff.text).not.toContain('no git repository')
    expect(handoff.redacted).toBe(0)
    expect(handoffIsComplete(handoff.text)).toBe(true)
  })
})

describe('the debug-log lines of increment 2', () => {
  const file = 'design/handoffs/20261118_114038+0100-abcdef012345.md'
  test('a saved handoff says when the commits were not read and how many TRDD files were not read', () => {
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 'unread', redacted: 0 }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger auto; TRDDs in work: 3; commits not read; secret values masked: 0)`)
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 10, redacted: 0, tasksUnread: 7 }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger auto; TRDDs in work: 3; TRDD files not read: 7; commits listed: 10; secret values masked: 0)`)
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 10, redacted: 0, tasksUnread: 0 }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 10; secret values masked: 0)`)
  })
  test('commits that could not be read, and a hook that failed: each with its reason, masked and on one line', () => {
    expect(handoffLogLine({ kind: 'commits-unread', reason: 'git exited with 128: fatal: not a git repository' }, HOME))
      .toBe('handoffs: the last commits could not be read, so the handoff is written without them: git exited with 128: fatal: not a git repository')
    expect(handoffLogLine({ kind: 'hook-failed', reason: 'the store is locked' }, HOME))
      .toBe('handoffs: the hook failed before it passed the compaction on, and the compaction goes on: the store is locked')
    // TRDD-EQ4X0XL3: when no handoff of the compaction is known to be saved, the line the person gets says so.
    expect(handoffLogLine({ kind: 'hook-failed', reason: 'the store is locked', unsaved: true }, HOME))
      .toBe('handoffs: the hook failed before it passed the compaction on, so the handoff of this compaction may be missing, and the compaction goes on: the store is locked')
    for (const kind of ['commits-unread', 'hook-failed'] as const) {
      const line = handoffLogLine({ kind, reason: `fatal: ${HOME}/proj/.git\nfor ${EMAIL} with ${GITHUB}` }, HOME)
      for (const secret of [GITHUB, EMAIL, HOME, 'alice']) expect(line).not.toContain(secret)
      expect(line).toContain('fatal: ~/proj/.git for [REDACTED:email] with [REDACTED:')
      expect(line).not.toContain('\n')
    }
  })
})

// One handoff file per compaction that is still pending (a default of the main session, 2026-11-18, not ruled on by
// the USER): the rule, how a refused compaction is told, and the file written again.
describe('a compaction that was refused and comes back', () => {
  const name = '20261118_114038+0100-abcdef012345.md'
  test('with nothing saved by this session yet, the handoff gets a file of its own', () => {
    expect(handoffTarget(undefined, 'k2')).toEqual({ kind: 'new' })
  })
  test('the compaction of the last save was refused: its file is written again', () => {
    expect(handoffTarget({ name, key: 'k1', refused: true }, 'k2')).toEqual({ kind: 'update', name })
  })
  test('the compaction of the last save went through: this one gets a file of its own', () => {
    expect(handoffTarget({ name, key: 'k1', refused: false }, 'k2')).toEqual({ kind: 'new' })
  })
  test('the last save was for this very compaction: its file is the one to look at, refused or not', () => {
    expect(handoffTarget({ name, key: 'k1', refused: false }, 'k1')).toEqual({ kind: 'same', name })
    expect(handoffTarget({ name, key: 'k1', refused: true }, 'k1')).toEqual({ kind: 'same', name })
  })
  test('a dispatch passed on with no save ends a pending compaction when it went through, and not when it was refused further down', () => {
    const pending = { name, key: 'k1', refused: true }
    expect(afterUnsavedDispatch(pending, false)).toEqual({ name, key: 'k1', refused: false })
    expect(afterUnsavedDispatch(pending, true)).toEqual({ name, key: 'k1', refused: true })
    // The mark is cleared in a copy: the entry passed in is not changed.
    expect(pending.refused).toBe(true)
    // Nothing pending, or nothing saved yet: nothing changes.
    const done = { name, key: 'k1', refused: false }
    expect(afterUnsavedDispatch(done, false)).toEqual({ name, key: 'k1', refused: false })
    expect(afterUnsavedDispatch(done, true)).toEqual({ name, key: 'k1', refused: false })
    expect(afterUnsavedDispatch(undefined, false)).toBe(undefined)
    expect(afterUnsavedDispatch(undefined, true)).toBe(undefined)
    // Once the mark is cleared the next compaction gets a file of its own; with the mark it would get that file.
    expect(handoffTarget(afterUnsavedDispatch(pending, false), 'k2')).toEqual({ kind: 'new' })
    expect(handoffTarget(afterUnsavedDispatch(pending, true), 'k2')).toEqual({ kind: 'update', name })
  })
  // TRDD-SY0JLBZ3: the catch handler knows the key of its own compaction, so a save of it written before the hook threw
  // is marked pending when the compaction is refused further down, and it comes back as one file.
  test('a dispatch passed on by the catch handler marks the save of its own compaction pending when it was refused, and clears it when it went through', () => {
    const saved = { name, key: 'k1', refused: false }
    expect(afterCaughtDispatch(saved, 'k1', true)).toEqual({ name, key: 'k1', refused: true })
    expect(afterCaughtDispatch({ name, key: 'k1', refused: true }, 'k1', false)).toEqual({ name, key: 'k1', refused: false })
    // The save of another compaction follows the rule of every dispatch with no save.
    expect(afterCaughtDispatch(saved, 'k2', true)).toEqual({ name, key: 'k1', refused: false })
    expect(afterCaughtDispatch({ name, key: 'k1', refused: true }, 'k2', false)).toEqual({ name, key: 'k1', refused: false })
    expect(afterCaughtDispatch(undefined, 'k1', true)).toBe(undefined)
    // Marked pending, the same compaction coming back with more messages is written into that file.
    expect(handoffTarget(afterCaughtDispatch(saved, 'k1', true), 'k3')).toEqual({ kind: 'update', name })
  })
  test('a result is a refusal only when its skip is a string', () => {
    expect(compactionRefused({ skip: 'refused by a mod' })).toBe(true)
    expect(compactionRefused({ skip: '' })).toBe(true)
    expect(compactionRefused({ messages: [{ role: 'user', text: 'the summary' }], tokensBefore: 100, tokensAfter: 10 })).toBe(false)
    expect(compactionRefused({ messages: [], skip: undefined })).toBe(false)
    for (const none of [undefined, null, 'skip', 0, { skip: true }]) expect(compactionRefused(none)).toBe(false)
  })
  test('created is read back from the header of a handoff, and from nothing else', () => {
    const text = renderHandoff({ id: name.slice(0, -3), created: '2026-11-18T11:40:38+0100', session: 's', trigger: 'auto', inWork: [], commits: [] }).text
    expect(createdOf(text)).toBe('2026-11-18T11:40:38+0100')
    expect(createdOf(text.replace(/\n/g, '\r\n'))).toBe('2026-11-18T11:40:38+0100')
    // No header, a header that does not close, no such line, a value that is no stamp, a line in the body.
    expect(createdOf('')).toBe(undefined)
    expect(createdOf('# A note\ncreated: "2026-11-18T11:40:38+0100"\n')).toBe(undefined)
    expect(createdOf('---\ncreated: "2026-11-18T11:40:38+0100"\n')).toBe(undefined)
    expect(createdOf('---\nid: "x"\n---\n')).toBe(undefined)
    expect(createdOf(`---\ncreated: "yesterday with ${GITHUB}"\n---\n`)).toBe(undefined)
    expect(createdOf('---\ncreated: 2026-11-18T11:40:38+0100\n---\n')).toBe(undefined)
    expect(createdOf('---\nid: "x"\n---\n\ncreated: "2026-11-18T11:40:38+0100"\n')).toBe(undefined)
  })
  test('a handoff written again says when, after created; one written once has no such line', () => {
    const facts = { id: name.slice(0, -3), created: '2026-11-18T11:40:38+0100', session: 's', trigger: 'auto', inWork: [], commits: [] }
    const again = renderHandoff({ ...facts, updated: '2026-11-18T11:45:02+0100' }).text
    expect(again.startsWith('---\nid: "20261118_114038+0100-abcdef012345"\ncreated: "2026-11-18T11:40:38+0100"\nupdated: "2026-11-18T11:45:02+0100"\nsession: "s"\ntrigger: "auto"\n---\n')).toBe(true)
    expect(handoffIsComplete(again)).toBe(true)
    expect(createdOf(again)).toBe('2026-11-18T11:40:38+0100')
    expect(renderHandoff(facts).text).not.toContain('updated')
    expect(renderHandoff({ ...facts, updated: undefined })).toEqual(renderHandoff(facts))
  })
  test('the debug-log line of a handoff written again says updated, not saved', () => {
    const file = `design/handoffs/${name}`
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 10, redacted: 0, updated: true }, HOME))
      .toBe(`handoffs: updated ${file} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 10; secret values masked: 0)`)
    expect(handoffLogLine({ kind: 'saved', file, trigger: 'auto', inWork: 3, commits: 10, redacted: 0, updated: false }, HOME))
      .toBe(`handoffs: saved ${file} before the compaction (trigger auto; TRDDs in work: 3; commits listed: 10; secret values masked: 0)`)
  })
})
