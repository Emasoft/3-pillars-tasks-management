// Unit tests of the handoffs rules (hooks/handoffs/logic.ts, TRDD-0AL0B4Z0), no kit stubs and no mocks: every input
// is a real value of the kind the wiring will pass. Every expected folder, name and text is written out, never built
// from a constant of the module, so a changed default turns these red. The secrets are fake but have the real shapes;
// each is joined at run time so no scanner of this repository reads a whole one in the source.
import { describe, expect, test } from 'claude-code/testing'

import {
  END_LINE,
  MAX_COMMITS,
  SKIP_REASON_MAX,
  alreadySaved,
  compactionIdentity,
  gitLogArgs,
  handoffIsComplete,
  handoffLogLine,
  handoffName,
  handoffsFolder,
  handoffsWithKey,
  inWorkPointer,
  parseCommits,
  relativeHandoffFile,
  renderHandoff,
  unsavedAnswer,
  wantsHandoff,
} from '../handoffs/logic'
import { draftsFolder, redact, type DraftsFolderFacts } from '../requirements-drafts/logic'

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
    expect(handoffsFolder({ root: 'C:\\', realRoot: 'C:\\', realHome: 'C:\\Users\\me', ...noRepo })).toEqual(atTop)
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
  test('the project rule is the one of the drafts folder: same base, and no project in the same cases', () => {
    const cases: DraftsFolderFacts[] = [
      { root: '/work/proj/sub', realRoot: '/work/proj/sub', repoRoot: '/work/proj', realRepoRoot: '/work/proj', realHome },
      { root: '/work/proj-wt', realRoot: '/work/proj-wt', repoRoot: '/work/proj', realRepoRoot: '/work/proj', realHome },
      { root: '/home/me/notes', realRoot: '/home/me/notes', repoRoot: '/home/me', realRepoRoot: '/home/me', realHome },
      { root: '/home/me/notes', realRoot: '/home/me/notes', repoRoot: '/links/home', realRepoRoot: '/home/me', realHome },
      { root: '/work/loose', realRoot: '/work/loose', realHome, ...noRepo },
      { root: '/home/me', realRoot: '/home/me', realHome, ...noRepo },
      { root: '/links/home', realRoot: '/home/me', realHome, ...noRepo },
      { root: '/home/me', realRoot: '/home/me', repoRoot: '/home/me', realRepoRoot: '/home/me', realHome },
      { root: '/home/me', realRoot: '/vol/projects/me', realHome: '/vol/users/me', ...noRepo },
      { root: '/', realRoot: '/', realHome, ...noRepo },
      { root: '/srv/app', realRoot: '/srv/app', repoRoot: '/', realRepoRoot: '/', realHome },
      { root: '/mnt/all', realRoot: '/', realHome, ...noRepo },
      { root: 'proj', realRoot: '/work/proj', realHome, ...noRepo },
      { root: '', realRoot: '', realHome, ...noRepo },
      { root: 'C:\\', realRoot: 'C:\\', realHome: 'C:\\Users\\me', ...noRepo },
      { root: 'C:', realRoot: 'C:\\work', realHome: 'C:\\Users\\me', ...noRepo },
      { root: 'C:\\work\\proj', realRoot: 'C:\\work\\proj', realHome: 'C:\\Users\\me', ...noRepo },
      { root: '/work/proj/', realRoot: '/work/proj', realHome, ...noRepo },
    ]
    let projects = 0
    for (const facts of cases) {
      const handoffs = handoffsFolder(facts)
      const drafts = draftsFolder(facts)
      expect('none' in handoffs).toBe('refuse' in drafts)
      if ('none' in handoffs || 'refuse' in drafts) continue
      projects += 1
      expect({ base: handoffs.base, realBase: handoffs.realBase }).toEqual({ base: drafts.base, realBase: drafts.realBase })
    }
    // The table holds both kinds, so neither half of the comparison is empty.
    expect(projects).toBe(8)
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
  test('in a repository with no commit the handoff says so', () => {
    const text = renderHandoff({ ...facts, commits: [] }).text
    expect(text).toContain('## Last commits (0)\n\nThe repository has no commit.\n')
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
