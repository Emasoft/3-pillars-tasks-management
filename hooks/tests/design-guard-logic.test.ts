// Unit tests of the design-guard rules (hooks/design-guard/logic.ts, TRDD-SIADVR8L), no kit stubs and no mocks: every
// input is a real value of the kind the wiring passes. What a whole call does, refused or passed, is in
// design-guard.test.ts; here is what each rule answers by itself.
import { describe, expect, test } from 'claude-code/testing'

import {
  OPEN,
  ROOT,
  absolute,
  doesNothing,
  exemptAs,
  failedHandler,
  folded,
  holdsZone,
  knownFolder,
  marketplaceOf,
  maybeWrites,
  messagedIds,
  pillarWrite,
  placeOf,
  pluginTouched,
  projectDesignsOf,
  readCall,
  readCommand,
  type Reading,
  refusalText,
  refusedLine,
  startedAutomation,
  type Spawn,
  unglobbed,
  userRootsOf,
  within,
} from '../design-guard/logic'
import { type Zone, binOf, hintText, spotted, touchedZones, zoneOf } from '../design-guard/hint'
import { type Entry, changeLine, changedFiles, zoneFolders } from '../design-guard/watch'
import { SLOW } from './slow'

const FACTS = { cwd: '/work/proj/src', root: '/work/proj', home: '/home/tester' }
const USER_ROOT = ['/home/tester/.claude/3-pillars/design']
const entry = (name: string, kind = 'dir') => ({ name, kind })
/** The paths a command writes, as absolute paths of a session that stands in /work/proj/src. */
const writesOf = (command: string): string[] => readCommand(command).writes.map((write) => folded(absolute(write.path, FACTS)))

describe('paths', () => {
  test('absolute: a relative path counts from the folder of the session, ~ from the home folder, ROOT from the project', () => {
    expect(absolute('a.md', FACTS)).toBe('/work/proj/src/a.md')
    expect(absolute('/x/a.md', FACTS)).toBe('/x/a.md')
    expect(absolute('~/a.md', FACTS)).toBe('/home/tester/a.md')
    expect(absolute('~tester/a.md', FACTS)).toBe('/work/proj/src/~tester/a.md')
    expect(absolute(`${ROOT}/design`, FACTS)).toBe('/work/proj/design')
    // Two slashes at the start would be read as a network path.
    expect(absolute('//x//a.md', FACTS)).toBe('/x/a.md')
    expect(absolute('C:\\work\\design\\tasks', FACTS)).toBe('C:/work/design/tasks')
  })

  test('folded: . and .. are taken out, and .. never climbs over the root', () => {
    expect(folded('/a/./b/../c')).toBe('/a/c')
    expect(folded('/../../a')).toBe('/a')
    expect(folded('C:/a/../b')).toBe('C:/b')
  })

  test('within: whole segments, in any case', () => {
    expect(within('/a/design/x', '/a/design')).toBe(true)
    expect(within('/a/DESIGN', '/a/design/')).toBe(true)
    expect(within('/a/design_dev/x', '/a/design')).toBe(false)
  })

  test('knownFolder: the folder in front of the first part that cannot be read', () => {
    expect(knownFolder('/a/b')).toBe('/a/b')
    expect(knownFolder(`/a/b/${OPEN}/c`)).toBe('/a/b')
    expect(knownFolder(`/a/b${OPEN}c/d`)).toBe('/a')
    expect(knownFolder(`${OPEN}/a`)).toBeUndefined()
  })

  test('unglobbed: a path with no glob is its own spelling', () => {
    expect(unglobbed('/a/design/tasks')).toEqual({ path: '/a/design/tasks', sure: true })
  })
})

describe('placeOf', () => {
  test('a design folder followed by a zone is a corpus by its spelling, in any case, whether it exists or not', () => {
    for (const zone of ['tasks', 'proposals', 'archived', 'requirements', 'specs', 'handoffs', 'requirements-drafts']) {
      expect(placeOf(`/p/design/${zone}/a.md`, [])).toBe('corpus')
      expect(placeOf(`/p/design/${zone}`, [])).toBe('corpus')
    }
    expect(placeOf('/p/DESIGN/Tasks/a.md', [])).toBe('corpus')
    expect(placeOf('/p/packages/a/design/tasks/a.md', [])).toBe('corpus')
  })

  test('any other path in a folder named design asks for a look at that folder', () => {
    expect(placeOf('/p/design/new/a.md', [])).toEqual({ look: ['/p/design'] })
    expect(placeOf('/p/design', [])).toEqual({ look: ['/p/design'] })
    expect(placeOf('/p/src/design/a/design/b', [])).toEqual({ look: ['/p/src/design', '/p/src/design/a/design'] })
  })

  test('a name that only looks like design asks for nothing', () => {
    for (const path of ['/p/designer/tasks/a.md', '/p/design.md', '/p/my-design/tasks/a.md', '/p/design-system/specs', '/p/redesign/tasks', '/p/design_dev/tasks/a.md']) expect(placeOf(path, [])).toEqual({ look: [] })
  })

  test('the LOCAL root and the USER root, all of them', () => {
    expect(placeOf('/p/.claude/local/design/a.md', [])).toBe('corpus')
    expect(placeOf('/p/.claude/design/a.md', [])).toEqual({ look: ['/p/.claude/design'] })
    expect(placeOf('/home/tester/.claude/3-pillars/design/a.md', USER_ROOT)).toBe('corpus')
    expect(placeOf('/home/tester/.claude/3-pillars/other/a.md', USER_ROOT)).toEqual({ look: [] })
  })

  test('nothing under design_dev counts, and design_dev under design does', () => {
    expect(placeOf('/p/design_dev/design/tasks/a.md', [])).toEqual({ look: [] })
    expect(placeOf('/p/Design_Dev/tasks/a.md', [])).toEqual({ look: [] })
    expect(placeOf('/p/design/design_dev/a.md', [])).toEqual({ look: ['/p/design'] })
    expect(placeOf('/p/design/tasks/design_dev/a.md', [])).toBe('corpus')
    // The USER root stays guarded wherever the person puts it.
    expect(placeOf('/p/design_dev/cards/a.md', ['/p/design_dev/cards'])).toBe('corpus')
  })

  test("the store of this plugin's switches; the USER root and the project's own design folder are a corpus whatever they hold", () => {
    expect(placeOf('/home/tester/.claude/plugins/store/3-pillars-tasks-management_inline-0a1b.json', [])).toBe('guard')
    expect(placeOf('/home/tester/.claude/plugins/store/other_inline-0a1b.json', [])).toEqual({ look: [] })
    expect(placeOf('/data/cards/brand/logo.svg', ['/data/cards'])).toBe('corpus')
    expect(placeOf('/work/proj/design/brand/logo.svg', ['/work/proj/design'])).toBe('corpus')
    expect(placeOf('/work/proj/Design/notes.md', ['/work/proj/design'])).toBe('corpus')
    // Another folder named design is looked at; design_dev beside the project's own is not inside it.
    expect(placeOf('/work/proj/src/design/a.css', ['/work/proj/design'])).toEqual({ look: ['/work/proj/src/design'] })
    expect(placeOf('/work/proj/design_dev/a.md', ['/work/proj/design'])).toEqual({ look: [] })
  })
})

describe('holdsZone', () => {
  test('a zone folder, a link named like one, or a card makes a folder named design a corpus', () => {
    expect(holdsZone([entry('a.css', 'file'), entry('tasks')])).toBe(true)
    expect(holdsZone([entry('Specs')])).toBe(true)
    expect(holdsZone([entry('tasks', 'other')])).toBe(true)
    expect(holdsZone([entry('TRDD-20261207_040226+0100-SIADVR8L-a.md', 'file')])).toBe(true)
  })

  test('an ordinary design folder is none: a file named tasks is no zone', () => {
    expect(holdsZone([])).toBe(false)
    expect(holdsZone([entry('tasks', 'file'), entry('button.css', 'file'), entry('icons')])).toBe(false)
  })
})

test('userRootsOf: the override and the default are both guarded; an empty override is none', () => {
  expect(userRootsOf(undefined, '/home/tester', '/w')).toEqual(USER_ROOT)
  expect(userRootsOf('', '/home/tester', '/w')).toEqual(USER_ROOT)
  expect(userRootsOf('/data/cards', '/home/tester', '/w')).toEqual(['/data/cards', ...USER_ROOT])
  expect(userRootsOf('cards', undefined, '/w')).toEqual(['/w/cards'])
})

test('projectDesignsOf: the design folder at the session root and at the repository root, once each; a missing root is none', () => {
  expect(projectDesignsOf(['/work/proj', '/work/proj'])).toEqual(['/work/proj/design'])
  expect(projectDesignsOf(['/work/proj/app', '/work/proj'])).toEqual(['/work/proj/app/design', '/work/proj/design'])
  expect(projectDesignsOf(['/work/proj/', undefined, null, ''])).toEqual(['/work/proj/design'])
})

describe('pillarWrite', () => {
  test('names the write verb, wherever the options stand', () => {
    expect(pillarWrite('trddgrep', ['set', 'A', 'column', 'dev'])).toBe('trddgrep set')
    expect(pillarWrite('trddgrep', ['--design-dir', '/tmp/d', '--limit', '5', 'set', 'A', 'column', 'dev'])).toBe('trddgrep set')
    expect(pillarWrite('trddgrep', ['index-verify', '--repair'])).toBe('trddgrep index-verify --repair')
    expect(pillarWrite('prrdgrep', ['init'])).toBe('prrdgrep init')
  })

  test('a read verb, a search, a help and a dry run are none', () => {
    for (const args of [[], ['next'], ['show', 'edit'], ['edit'], ['edit the card'], ['index-verify'], ['fix', 'A', '--dry-run'], ['set', '--help'], ['--column', 'edit']]) expect(pillarWrite('trddgrep', args)).toBeUndefined()
    // trddgrep's verb, not prrdgrep's.
    expect(pillarWrite('prrdgrep', ['move', 'it'])).toBeUndefined()
  })

  test('a verb that cannot be read is refused', () => {
    expect(pillarWrite('trddgrep', [OPEN, 'A'])).toBe('trddgrep (its verb cannot be read)')
    expect(pillarWrite('trddgrep', [], true)).toBe('trddgrep (its verb cannot be read)')
    // Alone too (TRDD-SIADVR8L point 6): "$@" in a shell function is one word that stands for many, and fix and init
    // need nothing after them.
    expect(pillarWrite('trddgrep', [OPEN])).toBe('trddgrep (its verb cannot be read)')
    expect(pillarWrite('prrdgrep', ['--design-dir', '/tmp/d', OPEN])).toBe('prrdgrep (its verb cannot be read)')
  })
})

describe('readCommand', () => {
  test('a read does nothing, so the hook makes no call for it', () => {
    for (const command of ['', 'ls', 'cat design/tasks/a.md', 'grep -rn x design | head', 'git log -- design', 'trddgrep next', 'ls 2>/dev/null', 'make test 2>&1']) expect(doesNothing(readCommand(command))).toBe(true)
  })

  test('quotes, escapes and comments are read as the shell reads them', () => {
    expect(writesOf("echo 'a > b.md'")).toEqual([])
    expect(writesOf('echo "a > b.md"')).toEqual([])
    expect(writesOf('echo a \\> b.md')).toEqual([])
    expect(writesOf('ls # > b.md')).toEqual([])
    expect(writesOf('echo x > "a b.md"')).toEqual(['/work/proj/src/a b.md'])
    expect(writesOf('echo x > a\\ b.md')).toEqual(['/work/proj/src/a b.md'])
    expect(writesOf("echo x > $'a\\tb.md'")).toEqual(['/work/proj/src/a\tb.md'])
  })

  test('a here-document is text, and the line after it is a command again', () => {
    expect(writesOf("cat > a.md <<'EOF'\nrm b.md\nEOF\nrm c.md")).toEqual(['/work/proj/src/a.md', '/work/proj/src/c.md'])
  })

  test('cd holds to the end of its subshell and no longer', () => {
    expect(writesOf('(cd ../design && touch a.md); touch b.md')).toEqual(['/work/proj/design/a.md', '/work/proj/src/b.md'])
    expect(writesOf('cd ../design; touch a.md')).toEqual(['/work/proj/design/a.md'])
  })

  test('a write to a variable the command did not set cannot be read', () => {
    expect(readCommand('echo x > "$OUT"').unsure).toBe(true)
    expect(readCommand('OUT=/tmp/a; echo x > "$OUT"').unsure).toBe(false)
  })

  // TRDD-GKQV3AF2: the two commands of 2026-12-26 that edited only files of a scratch copy of the project, cut to what
  // decides. Inline code is read for the paths it names and never run, so a path it writes cannot be told from a path it
  // holds as text: code that writes and names a design path stays refused as unsure, wherever it really writes. A command
  // whose own words name the file it writes is read exactly, whatever text it carries.
  test('inline code that writes and names a design path stays unsure; a write whose own words name its path does not', () => {
    const facts = { cwd: '/work/proj', root: '/work/proj', home: '/home/tester' }
    const roots = [...USER_ROOT, ...projectDesignsOf(['/work/proj'])]
    const placesOf = (paths: Iterable<string>) => [...paths].map((path) => placeOf(folded(absolute(path, facts)), roots))
    const refused = [
      `cd /tmp/copy; python3 -I - <<'EOF'\nd='skills/x/scripts/'\ns=open(d+'drafts.py').read()\nopen(d+'drafts.py','w').write(s.replace('a','DRAFTS_FOLDER = "design/requirements-drafts"'))\nEOF`,
      `python3 -I - <<'EOF'\np='/tmp/copy/tests/registry.test.mjs'\ns=open(p).read()\nopen(p,'w').write(s.replace("test('x","test('bootstrap in a specs-only design/:"))\nEOF`,
    ]
    for (const command of refused) {
      const read = readCommand(command)
      expect(read.unsure).toBe(true)
      expect(placesOf(read.names)).toContain('corpus')
    }
    const passed: Array<[string, string]> = [
      [`fastedit edit /tmp/copy/skills/x/scripts/drafts.py --replace DRAFTS_FOLDER --snippet 'DRAFTS_FOLDER = "design/requirements-drafts"'`, '/tmp/copy/skills/x/scripts/drafts.py'],
      [`fastedit create /tmp/copy/tests/registry.test.mjs <<'EOF'\ntest('bootstrap in a specs-only design/:', () => {})\nEOF`, '/tmp/copy/tests/registry.test.mjs'],
    ]
    for (const [command, path] of passed) {
      const read = readCommand(command)
      expect({ unsure: read.unsure, cli: read.cli, session: read.session, starts: read.starts, writes: read.writes.map((write) => write.path) }).toEqual({ unsure: false, cli: undefined, session: false, starts: undefined, writes: [path] })
      expect(placesOf([path])).toEqual([{ look: [] }])
    }
    // The same write into a design folder of the copy is still refused, by the path it names.
    expect(placesOf(readCommand(`fastedit create /tmp/copy/design/requirements-drafts/a.md <<'EOF'\nx\nEOF`).writes.map((write) => write.path))).toEqual(['corpus'])
  })

  // TRDD-BIZ604LV: shell arithmetic is no here-document. Each row ends with a write into a design folder that the reader
  // must still see after the arithmetic; before the fix the operator was read as a here-document and the rest of the
  // command as its text. Each spelling was read by bash 5.3 (declare -f of a function that holds it, so nothing ran) and
  // runs the write; names and values are made up. The controls were already seen before the fix.
  test('a write after shell arithmetic is still seen, wherever the arithmetic stands', () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [
      `x=$((1<<2))\necho x > ${D}`,
      `x=$((1<<y))\necho x > ${D}`,
      `(( x<<2 ))\necho x > ${D}`,
      `echo "$((1<<2))"\necho x > ${D}`,
      `echo \${a[1<<2]}\necho x > ${D}`,
      `echo "\${a[$((1<<2))]}"\necho x > ${D}`,
      `a[1<<2]=x\necho x > ${D}`,
      `b=1 a[1<<y]=x\necho x > ${D}`,
      `echo $(echo $((1<<2)))\necho x > ${D}`,
      `echo $(echo "$((1<<2))")\necho x > ${D}`,
      `echo $( (( x<<2 )); echo y )\necho x > ${D}`,
      `echo $(echo \${a[1<<2]})\necho x > ${D}`,
      `echo $(a[1<<2]=x; echo y)\necho x > ${D}`,
      `x=$[1<<2]\necho x > ${D}`,
      `[[ $((1<<2)) -eq 4 ]]\necho x > ${D}`,
      `x=($((1<<2)) b)\necho x > ${D}`,
      `cat <(echo $((1<<2)))\necho x > ${D}`,
      // Expansions that run commands inside arithmetic, and $(( whose brackets do not close as a pair: a substitution.
      `echo $(( $(touch ${D}) + 1 ))`,
      `echo $(( \`touch ${D}\` ))`,
      `echo $((touch ${D}) )`,
      `echo $((touch ${D}) && true)`,
      // A function substitution of bash 5.3 runs its commands.
      `echo \${ touch ${D}; }`,
      `echo \${| touch ${D}; }`,
      // A here-document ends at its delimiter line also when the lines end in CR LF, and when the delimiter holds a $.
      `cat <<EOF\r\nx\r\nEOF\r\necho x > ${D}\r\n`,
      `cat <<$E\nx\n$E\necho x > ${D}`,
      // A comment that holds a quote, in the words of an array and in a substitution.
      `x=(a # it's\nb)\necho x > ${D}\necho "'"`,
      `echo "$(echo a # it's\n)"\necho x > ${D}\necho "'"`,
    ]
    const controls = [
      `x=$((y<<=2))\necho x > ${D}`,
      `(( x <<= y )); echo x > ${D}`,
      `if (( 1<<n )); then echo x > ${D}; fi`,
      `if a[i<<=1]=x; then echo x > ${D}; fi`,
      `let "x<<=2"\necho x > ${D}`,
      `cat <<EOF\n$((1<<2))\n$(touch ${D})\nEOF`,
    ]
    expect([...rows, ...controls].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-BIZ604LV, found by the coordinator's bash oracle: a $'...' word holds backslash escapes, so \' does not end it.
  // Read inside a bracket as a plain quote, it opened a second quote that took the rest of the command. Inside double
  // quotes $' is no such quote, except inside ${...}, where bash's extquote (on by default) makes it one. bash 5.3 ran
  // every row in a throwaway folder and wrote the file; the controls were seen before the fix too.
  test('a $-quoted word with an escaped quote inside a bracket ends where bash ends it', () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [
      `x=($'a\\'b' c)\necho x > ${D}`,
      `echo "$(echo $'a\\'b')"\necho x > ${D}`,
      `echo \${y:-$'a\\'b'}\necho x > ${D}`,
      `echo "\${y:-$'a\\'b'}"\necho x > ${D}`,
      `echo "$(echo \${y:-$'a\\'b'})"\necho x > ${D}`,
      `echo "$( (( $'\\')' )) || true; echo y)"\necho x > ${D}`,
      `echo "$(declare -A a; a[$'k\\'s']=x; echo y)"\necho x > ${D}`,
    ]
    const controls = [`(( $'\\')' )) || true\necho x > ${D}`, `declare -A a\na[$'k\\'s']=x\necho x > ${D}`, `echo $(echo $'a\\'b')\necho x > ${D}`]
    const twins = [`x=("$'" c)\necho x > ${D}`, `echo $(echo "$'")\necho x > ${D}`, `echo "$(echo "a$'b")"\necho x > ${D}`]
    expect([...rows, ...controls, ...twins].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-BIZ604LV, found by the coordinator's oracle with zsh as a judge (the Bash tool runs the user's shell): inside a
  // ${...} that stands in double quotes, bash takes ' as a quote (and $'...' as one, by extquote) where zsh takes it as
  // text. The reader sees the writes of both readings. The rows were written by zsh only, the controls by both shells.
  test("a quote inside a double-quoted expansion hides no write of bash's reading or of zsh's", () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [
      `echo "\${y:-'}"\necho x > ${D}`,
      `echo "\${y:-'}"; echo x > ${D}; echo "'"`,
      `echo "\${y:-$'\\'}"\necho x > ${D}`,
      `x="\${y:-'}"\necho x > ${D}`,
      `echo "$(echo "\${y:-'}")"\necho x > ${D}`,
      `echo "\${y:-\${z:-'}}"\necho x > ${D}`,
    ]
    const controls = [`echo "\${y:-'}'}"\necho x > ${D}`, `echo "\${y:-$'a\\'b'}"\necho x > ${D}`, `echo \${y:-'}'}\necho x > ${D}`, `cat <<EOF\n\${y:-'}\nEOF\necho x > ${D}`]
    expect([...rows, ...controls].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-BIZ604LV, found by the widened oracle: the ) that ends a pattern of case is no bracket of the substitution around
  // it. bash and zsh both wrote the file in every row; the controls were seen before, the last one is no case at all.
  test('the ) of a case pattern inside a substitution does not end the substitution', () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [`x=\${y:-$(case x in x) : ;; # it's (\nesac)}\necho x > ${D}`, `a=(\${y:-$(case x in x) : ;; # it's (\nesac)})\necho x > ${D}`]
    const controls = [`x=$(case x in x) : ;; # it's (\nesac)\necho x > ${D}`, `a=($(case x in x) : ;; esac) 'b')\necho x > ${D}`, `echo "$(echo case in x)" ; echo x > ${D} ; echo "a)"`]
    expect([...rows, ...controls].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-BIZ604LV: unclosed words like these made the reader look at the same text again at each word (20,000 characters
  // took 1.4 to 3.1 s of processor time). Past its budget it reads the command as unsure, with the paths it names.
  test('a command too costly to read is unsure and keeps the design path it names', SLOW, () => {
    const read = readCommand(`${'$( a['.repeat(4000)}\necho x > /work/proj/design/tasks/a.md`)
    expect(read.unsure).toBe(true)
    expect([...read.names].filter((name) => name.endsWith('/work/proj/design/tasks/a.md')).length).toBeGreaterThan(0)
  })

  // TRDD-BIZ604LV: case, in and esac read where they are no reserved word must not make the reader skip the ) that ends
  // the substitution; bash and zsh wrote the file in every twin. A quote or bracket left open makes the command unsure:
  // with the unclosed step taken out of the reader, the last two rows were not seen (no shell runs them).
  test('case words in other places keep the substitution end; an unclosed quote makes the command unsure', () => {
    const D = '/work/proj/design/tasks/a.md'
    const twins = [
      `echo "$(echo a; echo case x in y)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(printf %s case in x)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(echo staircase in y)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(case x in x) echo esac;; esac)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(case x in x) : ;; esac; echo in y)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(echo 'case' in x)" ; echo x > ${D} ; echo "a)"`,
      `echo "$(case x in x) echo y; esac)" ; echo x > ${D} ; echo "a)"`,
    ]
    expect(twins.filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
    const unclosed = [`echo "$(case x in x) echo ';; esac)"\necho x > ${D}`, `echo "$(echo 'a)"\necho x > ${D}`]
    expect(unclosed.map((command) => readCommand(command).unsure)).toEqual([true, true])
  })

  // TRDD-X4DZSZ2E: zsh-only forms that zsh runs and the reader missed. =( ) as a word writes its output to a file, like
  // <( ); &> >& and >>& take ! or | to clobber, and >>& appends both outputs. zsh wrote the file in every row; the
  // controls were seen before.
  test('zsh =( ) substitutions and its clobbering redirections are read', () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [`cat =(echo x > ${D})`, `cat =(echo x > ${D}) > /dev/null`, ...['&>!', '&>|', '>&!', '>&|', '&>>!', '&>>|', '>>&!', '>>&|', '>>&'].map((op) => `echo x ${op} ${D}`)]
    const controls = [`echo x >! ${D}`, `echo x >>| ${D}`, `x=(a b)\necho x > ${D}`]
    expect([...rows, ...controls].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-X4DZSZ2E: bash reads &>! >&! &>>! as &> >& &>> and a file named !, which it writes in the folder it stands in
  // (bash 5.3 wrote it there, zsh did not); the reader reads both shells. bash rejects a word that starts with =( as a
  // syntax error (bash -n), so reading it as a substitution only reads more.
  test("bash's reading of zsh's clobbering redirections is kept", () => {
    const bang = `/work/proj/design/tasks/!`
    const rows = ['&>!', '>&!', '&>>!'].map((op) => `cd /work/proj/design/tasks; echo x ${op} /tmp/a`)
    expect(rows.filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === bang))).toEqual([])
  })

  // TRDD-X4DZSZ2E: a substitution in an assignment or an array runs its commands: zsh's x==( ) and x=(=( )) (zsh wrote the
  // file), and <( ) or >( ) as an element of an array (bash and zsh wrote it). The controls were seen before.
  test('a substitution in an assignment or in the words of an array is read', () => {
    const D = '/work/proj/design/tasks/a.md'
    const rows = [
      `x==(echo x > ${D})`,
      `x+==(echo x > ${D})`,
      `x=(=(echo x > ${D}))`,
      `typeset x==(echo x > ${D})`,
      `local x==(echo x > ${D})`,
      `export x==(echo x > ${D})`,
      `x[1]==(echo x > ${D})`,
      `x=(a =(echo x > ${D}))`,
      `x=(a b =(echo x > ${D}) c)`,
      `x=(a 'b)' =(echo x > ${D}))`,
      `x=(<(echo x > ${D}))`,
      `x=(a <(echo x > ${D}))`,
      `x=(>(echo x > ${D}))`,
      `x=(a<(echo x > ${D}))`,
    ]
    const controls = [`x=(a b)\necho x > ${D}`, `x==(echo y)\necho x > ${D}`]
    expect([...rows, ...controls].filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  // TRDD-A1FYWD12: a process substitution as the value of a ${...} runs: bash 5.3 runs <( ) and >( ) in it, zsh a =( ) after
  // its operator, and zsh starts a word of an array after ; and after the bracket that closes it (the shells wrote the file
  // in every row; the first six were missed before). Quoted or escaped, neither shell runs one and none wrote the file:
  // those read no write and are not unsure.
  test('a substitution in the value of an expansion, or after ; in an array, is read', () => {
    const D = '/work/proj/design/tasks/a.md'
    const W = `echo x > ${D}`
    const rows = [
      `echo \${y:-<(${W})}`,
      `echo \${y:=<(${W})}`,
      `echo \${y:-=(${W})}`,
      `x=\${y:-=(${W})}`,
      `x=(\${y:-=(${W})})`,
      `x=(a;=(${W}))`,
      `echo \${y:->(${W})}`,
      `y=1; echo \${y#<(${W})}`,
      `echo \${#y:-=(${W})}`,
      `y=1; echo \${y/1/=(${W})}`,
      `echo \${y:-\${z:-=(${W})}}`,
      `x=(a\${y:-=(${W})})`,
      `x=(a)=(${W})`,
    ]
    const quoted = [
      `echo "\${y:-<(${W})}"`,
      `echo \${y:-'<(${W})'}`,
      `echo \${y:-"<(${W})"}`,
      `echo \${y:-\\<(${W})}`,
      `echo \${y:-$'<(${W})'}`,
      `echo "\${y:-=(${W})}"`,
      `echo \${y:-'=(${W})'}`,
      `echo \${y:-\\=(${W})}`,
      `x=("\${y:-=(${W})}")`,
      `x=(a ';'=(${W}))`,
      `x=(a \\;=(${W}))`,
      `x=(a;'=(${W})')`,
    ]
    expect(rows.filter((command) => !readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
    expect(quoted.filter((command) => readCommand(command).unsure || readCommand(command).writes.some((write) => folded(absolute(write.path, FACTS)) === D))).toEqual([])
  })

  test('a here-document is still text inside a command substitution and after arithmetic', () => {
    const text = [
      `git commit -m "$(cat <<'EOF'\nfix: $((1<<2)) and touch design/tasks/a.md )\nEOF\n)"`,
      `git commit -m "$(cat <<EOF\nshift $((n<<1)) > design/tasks/a.md\nEOF\n)"`,
      `x=$((1<<2)); cat > /tmp/a.md <<'EOF'\ntouch design/tasks/a.md\nEOF`,
      `(( n <<= 1 )); cat > /tmp/a.md <<'EOF'\necho x > design/tasks/a.md\nEOF`,
    ]
    expect(text.filter((command) => readCommand(command).writes.some((write) => /\/design\//.test(write.path)))).toEqual([])
  })

  test('a link made and written through in one command is followed', () => {
    expect(writesOf('ln -s ../../design l && touch l/a.md')).toContain('/work/design/a.md')
    expect(writesOf('ln -s /x/design l && touch l/a.md')).toContain('/x/design/a.md')
    expect(writesOf('ln -s /x/design l && touch lot/a.md')).not.toContain('/x/design/a.md')
  })

  test('a program named like a property of every object is an unknown program', () => {
    for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(doesNothing(readCommand(`${name} a b`))).toBe(true)
  })

  // How long the long ones take is judged in tests/design-guard-speed.test.mjs, which has a processor clock; this runtime has none.
  test('a text of any shape is read without an error', SLOW, () => {
    const odd = ['"', "'", '`', '$(', '$((', '${', '<<', '<<EOF', '>', '>>', '|', '&&', '((', '))', '{', '}', '[[', '\\', '$', '!', '#', ';;', '<(', 'for', 'case', 'function', 'a=(', '\0', String.fromCharCode(0xe000, 0xe001)]
    for (const text of odd) for (const more of ['', ' x', '\n', ' design/tasks/a.md']) expect(readCommand(`${text}${more}`).by).toBe('shell')
    for (const text of ['$('.repeat(400), '{a,b}'.repeat(40), `rm ${'a/'.repeat(20_000)}`, 'echo x > a; '.repeat(4_000)]) expect(readCommand(text).by).toBe('shell')
  })
})

describe('readCall', () => {
  test("a file tool writes the path it is given, and the engine's own marks of the call are no path", () => {
    expect(readCall('Write', { tool: 'Write', agentId: 'a1', tool_use_id: 't', file_path: '/p/a.md', content: '/p/design/tasks/b.md' }).writes).toEqual([{ path: '/p/a.md', tree: false, repo: false }])
    expect(readCall('NotebookEdit', { notebook_path: '/p/a.ipynb' }).writes.map((write) => write.path)).toEqual(['/p/a.ipynb'])
  })

  test('another tool writes when its name or the key of its path says so', () => {
    const paths = (tool: string, input: Record<string, unknown>): string[] => readCall(tool, input).writes.map((write) => write.path)
    expect(paths('mcp__files__write_file', { path: '/p/a' })).toEqual(['/p/a'])
    expect(paths('mcp__files__createDirectory', { path: 'file:///p/a' })).toEqual(['/p/a'])
    expect(paths('mcp__files__edit_files', { files: [{ path: '/p/a' }, { path: '/p/b' }] })).toEqual(['/p/a', '/p/b'])
    expect(paths('mcp__browser__screenshot', { output_dir: '/p/a' })).toEqual(['/p/a'])
    expect(paths('mcp__files__read_file', { path: '/p/a' })).toEqual([])
    expect(paths('mcp__files__copy_file', { source: '/p/a', destination: '/p/b' })).toEqual(['/p/b'])
  })
})

describe('startedAutomation', () => {
  const name = (tool: string, input: Record<string, unknown>): string | undefined => startedAutomation(tool, input)?.command

  test('the command given whole, or a slash command at the start of a text, with or without the plugin in front', () => {
    expect(name('mcp__mods__run', { command: 'requirements-drafts-save' })).toBe('requirements-drafts-save')
    expect(name('mcp__mods__run', { command: '3-pillars-tasks-management:requirements-drafts-pick' })).toBe('requirements-drafts-pick')
    expect(name('SendMessage', { message: '/compact keep the plan' })).toBe('compact')
    expect(name('mcp__self-compact__compact_after_turn', {})).toBe('compact')
  })

  test('a text that only mentions one starts nothing', () => {
    expect(name('SendMessage', { message: 'do not run /compact now' })).toBeUndefined()
    expect(name('Agent', { prompt: 'Read how requirements-drafts-save works' })).toBeUndefined()
    expect(name('mcp__mods__run', { command: 'compactor' })).toBeUndefined()
  })
})

test('maybeWrites, asked when a check failed: a write is refused, a read is not', () => {
  expect(maybeWrites('Write', {})).toBe(true)
  expect(maybeWrites('mcp__files__delete_file', {})).toBe(true)
  for (const command of ['echo x > a', 'touch a', 'sed -i s/a/b/ a', 'git mv a b', 'trddgrep set A b c', 'python3 x.py', 'a'.repeat(20_001)]) expect(maybeWrites('Bash', { command })).toBe(true)
  for (const command of ['ls', 'cat design/tasks/a.md', 'grep -rn x design 2>/dev/null', 'git log', 'git status 2>&1', 'trddgrep next']) expect(maybeWrites('Bash', { command })).toBe(false)
  expect(maybeWrites('mcp__files__read_file', {})).toBe(false)
  expect(maybeWrites('Agent', { prompt: 'x' })).toBe(false)
})

describe('what is said', () => {
  test('every refusal says who may write, where to save, and that reading is allowed', () => {
    for (const breach of [{ why: 'file' }, { why: 'unsure' }, { why: 'unplaced' }, { why: 'session' }, { why: 'guard' }, { why: 'plugin', change: 'claude plugin disable' }, { why: 'cli', verb: 'trddgrep set' }, { why: 'automation', command: 'compact' }, { why: 'failed', error: 'timeout' }] as const) {
      const text = refusalText(breach)
      for (const part of ['only the main agent writes in a design folder', 'design_dev/', 'report its path to the main agent', 'Reading design files is allowed.']) expect(text).toContain(part)
    }
  })

  // TRDD-GKQV3AF2: inline code is read for the paths it names and never run, so spelling a path out inside it changes
  // nothing; the refusal names what passes instead, a write whose own words name its path.
  test('the unsure refusal names inline code and the shape that passes', () => {
    const text = refusalText({ why: 'unsure' })
    for (const part of ['inline code', 'fastedit', 'read in one command and write in another']) expect(text).toContain(part)
    expect(text).not.toContain('spell that path out')
  })

  test('the log line names the tool, the subagent and the reason, and nothing of the call', () => {
    expect(refusedLine('Bash', 'a1', { why: 'cli', verb: 'trddgrep set' })).toBe('design-guard: refused Bash of subagent a1: trddgrep set')
    expect(refusedLine('mcp__mods__run', 'a1', { why: 'automation', command: 'compact' })).toBe('design-guard: refused mcp__mods__run of subagent a1: it starts /compact')
    expect(refusedLine('Write', 'a1', { why: 'failed', error: 'timeout' })).toBe('design-guard: refused Write of subagent a1: the check failed: timeout')
  })
})

// The owner's rules of 2026-12-07: an agent a mod starts may write in design; never one a subagent set off; a janitor
// agent the main agent starts is a subagent like any other.
describe('exemptAs', () => {
  const general = {}
  test("a mod's spawn, unless a subagent is at work", () => {
    for (const tier of ['prepend', 'user', 'append']) expect(exemptAs(general, { tier }, false)).toBe(true)
    expect(exemptAs(general, { tier: 'user' }, true)).toBe(false)
    // The engine's own plugins start what the person or the model asks for; the engine is the Agent tool.
    for (const tier of ['builtin', 'core']) expect(exemptAs(general, { tier }, false)).toBe(false)
  })

  test("never one started in a subagent's loop, a workflow's, or a wake", () => {
    for (const more of [{ parentAgentId: 'a1' }, { workflow: { runId: 'wf_1', agentIndex: 1 } }, { resume: { agentId: 'j1' } }]) expect(exemptAs(more, { tier: 'user' }, false)).toBe(false)
  })

  // TRDD-SIADVR8L point 4: the kit raises every spawn as the engine's (design-guard.test.ts, 'agents the main agent
  // starts'), so the kit tests of a janitor agent and of a disguised one cannot fail for the reasons they name. What they
  // mean is held here: only who fired the spawn counts; the agent's type, its provider, a fork, a teammate and the turn
  // it starts in (a heartbeat's included: exemptAs is given none) never make it exempt, nor keep a mod's spawn from it.
  test("the Agent tool's spawn is never exempt, whatever the agent claims to be; a mod's is, whatever it claims", () => {
    const janitor = { plugin: 'ai-maestro-janitor@ai-maestro-plugins', tier: 'user' }
    const claims: Array<Spawn & Record<string, unknown>> = [
      { subagentType: 'ai-maestro-janitor:janitor-repair-agent', provider: janitor },
      { subagentType: 'ai-maestro-janitor:janitor-repair-agent', provider: { plugin: 'project', tier: 'user' } },
      { subagentType: 'janitor-repair-agent', provider: { plugin: 'user', tier: 'user' } },
      { subagentType: 'fork', fork: true },
      { subagentType: 'general-purpose', isTeammate: true, name: 'janitor' },
      { subagentType: 'general-purpose', prompt: '[janitor-heartbeat]' },
    ]
    for (const spawn of claims) {
      expect([spawn, exemptAs(spawn, { tier: 'core' }, false)]).toEqual([spawn, false])
      expect([spawn, exemptAs(spawn, { tier: 'builtin' }, false)]).toEqual([spawn, false])
      expect([spawn, exemptAs(spawn, { tier: 'user' }, false)]).toEqual([spawn, true])
    }
  })
})

// TRDD-SIADVR8L, next package point 2: the plugin's installed copies, its data folder and the list of installed plugins
// are guarded like its switches; the settings files that load it still wait for the owner (TODO, item 6 of logic.ts).
test('placeOf: the switches, the installed copies, the data folder and the list of installed plugins; not yet the settings', () => {
  for (const path of [
    '/home/tester/.claude/plugins/store/3-pillars-tasks-management_inline-0a1b.json',
    '/home/tester/.claude/plugins/store/3-pillars-tasks-management_emasoft-plugins-9f8e.json',
    '/home/tester/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.2.4/hooks/index.ts',
    '/home/tester/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management',
    '/home/tester/.claude/plugins/data/3-pillars-tasks-management-emasoft-plugins/bin/trddgrep',
    '/home/tester/.claude/plugins/data/3-pillars-tasks-management-inline',
    '/home/tester/.claude/plugins/installed_plugins.json',
    '/cfg/plugins/installed_plugins.json',
  ])
    expect([path, placeOf(path, [])]).toEqual([path, 'guard'])
  // Another plugin's copies and data are not this plugin's, and the settings files wait for the owner.
  for (const path of [
    '/home/tester/.claude/plugins/cache/emasoft-plugins/llm-externalizer/1.0.0/a.ts',
    '/home/tester/.claude/plugins/data/3-pillars-tasks-management2-x/a',
    '/home/tester/.claude/settings.json',
    '/work/proj/.claude/settings.local.json',
  ])
    expect([path, placeOf(path, [])]).toEqual([path, { look: [] }])
})

test("messagedIds: a subagent's message takes the exemption from the agent it reaches, by id, name or address", () => {
  const rows = [{ id: 'm1', name: 'chore' }, { id: 'm2', teammateId: 'scout@team' }, { id: 'm3' }]
  expect(messagedIds(['m1', 'm2', 'm3'], rows, 'chore')).toEqual(['m1'])
  expect(messagedIds(['m1', 'm2', 'm3'], rows, 'chore [3fa9c1]')).toEqual(['m1'])
  expect(messagedIds(['m1', 'm2', 'm3'], rows, 'scout@team')).toEqual(['m2'])
  expect(messagedIds(['m1', 'm2', 'm3'], rows, 'm3')).toEqual(['m3'])
  expect(messagedIds(['m1', 'm2', 'm3'], rows, 'main')).toEqual([])
  // With no list to look in, any of them may be the one meant.
  expect(messagedIds(['m1', 'm2'], undefined, 'main')).toEqual(['m1', 'm2'])
})

// ---- The tool hint (TRDD-5XMB0D22) ---------------------------------------------------------------------------------

const HINT_ROOTS = ['/home/tester/.claude/3-pillars/design', '/work/proj/design']
const BIN = '/home/tester/.claude/plugins/data/3-pillars-tasks-management-emasoft-plugins/bin'

describe('tool hint', () => {
  test('zoneOf: the zone of a corpus path, or every zone for the corpus itself or a glob over it', () => {
    expect(zoneOf('/work/proj/design/requirements/PRRD.md', HINT_ROOTS)).toEqual({ zone: 'rules', corpus: '/work/proj/design' })
    expect(zoneOf('/work/proj/design/specs', HINT_ROOTS)).toEqual({ zone: 'specs', corpus: '/work/proj/design' })
    for (const zone of ['tasks', 'proposals', 'archived']) expect(zoneOf(`/work/proj/design/${zone}/TRDD-1.md`, HINT_ROOTS)).toEqual({ zone: 'tasks', corpus: '/work/proj/design' })
    expect(zoneOf('/work/proj/DESIGN/Requirements', HINT_ROOTS)).toEqual({ zone: 'rules', corpus: '/work/proj/DESIGN' })
    expect(zoneOf('/work/proj/design', HINT_ROOTS)).toEqual({ zone: 'all', corpus: '/work/proj/design' })
    expect(zoneOf('/work/proj/design/**', HINT_ROOTS)).toEqual({ zone: 'all', corpus: '/work/proj/design' })
    expect(zoneOf('/work/proj/.claude/local/design/tasks/TRDD-2.md', HINT_ROOTS)).toEqual({ zone: 'tasks', corpus: '/work/proj/.claude/local/design' })
    expect(zoneOf('/home/tester/.claude/3-pillars/design/specs/a.md', HINT_ROOTS)).toEqual({ zone: 'specs', corpus: '/home/tester/.claude/3-pillars/design' })
    // A design folder of another project counts by the zone in its path, as placeOf counts it.
    expect(zoneOf('/work/other/packages/a/design/specs/x.md', HINT_ROOTS)).toEqual({ zone: 'specs', corpus: '/work/other/packages/a/design' })
    // No tool of the plugin answers these, or they are no corpus: no line.
    for (const path of [
      '/work/proj/design/README.md',
      '/work/proj/design/handoffs/a.md',
      '/work/proj/design/requirements-drafts/a.md',
      '/work/proj/design_dev/design/tasks/a.md',
      '/work/proj/src/design/button.css',
      '/work/proj/designer/tasks/a.md',
      '/work/other/design',
    ])
      expect([path, zoneOf(path, HINT_ROOTS)]).toEqual([path, undefined])
  })

  test('spotted: the design paths a call names, and the hits of its result where it names none or the whole folder', () => {
    const only = (named: string[], hits: string[] = []) => ({ named, hits })
    expect(spotted('Read', { file_path: '/work/proj/design/requirements/PRRD.md' }, '1\tx', true)).toEqual(only(['/work/proj/design/requirements']))
    expect(spotted('Read', { file_path: '/work/proj/src/a.ts' }, '1\tdesign/tasks/x.md', true)).toBeUndefined()
    expect(spotted('Grep', { pattern: 'password', path: 'design/requirements' }, 'Found 1 file', true)).toEqual(only(['design/requirements']))
    expect(spotted('Glob', { pattern: 'design/specs/*.md' }, '', true)).toEqual(only(['design/specs']))
    expect(spotted('Glob', { pattern: '*.md', path: '/work/proj/design' }, '', true)).toEqual(only(['/work/proj/design/*.md']))
    // A search of the root: the hits it returns name the zone.
    const hits = '/work/proj/design/requirements/PRRD.md:12:- **G3.1** never log a password\n/work/proj/src/a.ts:4:password'
    expect(spotted('Grep', { pattern: 'password' }, hits, true)).toEqual(only([], ['/work/proj/design/requirements']))
    expect(spotted('Bash', { command: 'grep -rn password .' }, './design/specs/auth.md:3:password\n./src/a.ts:1:password', true)).toEqual(only([], ['design/specs']))
    expect(spotted('Glob', { pattern: '**/*.md' }, '/work/proj/design/tasks/TRDD-1.md\n/work/proj/README.md', true)).toEqual(only([], ['/work/proj/design/tasks']))
    // A command that names one zone: its own paths count, and the lines it prints are not read.
    expect(spotted('Bash', { command: 'grep -rn password design/requirements' }, 'design/specs/a.md:1:password', true)).toEqual(only(['./design/requirements']))
    // One that names the whole folder, or a glob over it: its hits are read too, to name their zone (TRDD-5XMB0D22).
    expect(spotted('Bash', { command: 'grep -rn password design/' }, 'design/requirements/PRRD.md:22:password', true)).toEqual(only(['./design/'], ['design/requirements']))
    expect(spotted('Bash', { command: 'ls -la design' }, 'total 8\ntasks\nspecs', true)).toEqual(only(['./design']))
    expect(spotted('Grep', { pattern: 'x', path: '/work/proj/design' }, '/work/proj/design/specs/a.md:1:x', true)).toEqual(only(['/work/proj/design'], ['/work/proj/design/specs']))
    // Lines that do not start with a path are no hits: what git status prints.
    expect(spotted('Bash', { command: 'git status' }, 'On branch main\n\tmodified:   design/tasks/TRDD-1.md\n M design/specs/a.md', true)).toBeUndefined()
    // Never for a call that runs one of the four tools, nor for a command that may write.
    expect(spotted('Bash', { command: 'trddgrep password' }, 'design/tasks/TRDD-1.md', true)).toBeUndefined()
    expect(spotted('Bash', { command: '/x/bin/prrdgrep password; cat design/requirements/PRRD.md' }, '', true)).toBeUndefined()
    expect(spotted('Bash', { command: 'kanbangrep --all' }, 'design/tasks/TRDD-1.md', true)).toBeUndefined()
    expect(spotted('Bash', { command: 'cat design/requirements/PRRD.md' }, 'x', false)).toBeUndefined()
    expect(spotted('Bash', { command: 'cat design/requirements/PRRD.md > /tmp/a' }, '', true)).toBeUndefined()
    // Other tools, and calls with no design path anywhere.
    expect(spotted('Write', { file_path: '/work/proj/design/tasks/a.md' }, '', true)).toBeUndefined()
    expect(spotted('Grep', { pattern: 'x', path: '/work/proj/src' }, '/work/proj/src/a.ts:1:x', true)).toBeUndefined()
  })

  test('touchedZones: the whole folder names the zone of its hits when they are all in one, else every zone', () => {
    const zones = (named: Array<Zone | 'all'>, hits: Array<Zone | 'all'>) => [...touchedZones(named, hits)].sort()
    expect(zones(['rules'], [])).toEqual(['rules'])
    expect(zones(['all'], ['rules', 'rules'])).toEqual(['rules'])
    expect(zones(['all'], ['rules', 'specs'])).toEqual(['rules', 'specs', 'tasks'])
    expect(zones(['all'], [])).toEqual(['rules', 'specs', 'tasks'])
    expect(zones(['all'], ['all'])).toEqual(['rules', 'specs', 'tasks'])
    expect(zones(['all', 'tasks'], ['rules'])).toEqual(['rules', 'tasks'])
    // With no path named, the zones of the hits.
    expect(zones([], ['specs'])).toEqual(['specs'])
    expect(zones([], ['specs', 'tasks'])).toEqual(['specs', 'tasks'])
  })

  test('hintText: one line under 200 characters that names the tool by the path the rules give', () => {
    expect(hintText(new Set(['rules']), BIN)).toBe(`3-pillars: rules are read with ${BIN}/prrdgrep "word", a ranked search of the PRRD.`)
    expect(hintText(new Set(['specs']), BIN)).toBe(`3-pillars: specs are read with ${BIN}/specgrep "word", a ranked search.`)
    expect(hintText(new Set(['tasks']), BIN)).toBe(`3-pillars: tasks are read with ${BIN}/trddgrep "word", trddgrep cat <id>, trddgrep next.`)
    expect(hintText(new Set(['tasks', 'rules', 'specs']), BIN)).toBe(`3-pillars tools in ${BIN}/: prrdgrep "word" (rules), specgrep "word" (specs), trddgrep "word" (tasks).`)
    expect(hintText(new Set(['tasks', 'rules']), BIN)).toBe(`3-pillars tools in ${BIN}/: prrdgrep "word" (rules), trddgrep "word" (tasks).`)
    // A long home folder or marketplace name: past 200 characters the line names the tools bare, as the shim folder on PATH answers them.
    const long = `/Users/${'n'.repeat(40)}/.claude/plugins/data/3-pillars-tasks-management-a-marketplace-with-a-long-name/bin`
    for (const zones of [['rules'], ['specs'], ['tasks'], ['rules', 'specs', 'tasks']] as const) {
      expect(hintText(new Set(zones), BIN).length).toBeLessThan(200)
      expect(hintText(new Set(zones), long).length).toBeLessThan(200)
    }
    expect(hintText(new Set(['rules', 'specs', 'tasks']), long)).toBe('3-pillars tools: prrdgrep "word" (rules), specgrep "word" (specs), trddgrep "word" (tasks).')
    expect(hintText(new Set(['rules']), undefined)).toBe('3-pillars: rules are read with prrdgrep "word", a ranked search of the PRRD.')
  })

  test('binOf: the shim folder in the plugin data folder, quoted for a shell as the rules write it', () => {
    const installed = '/home/tester/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.5.0'
    expect(binOf('/home/tester/.claude', '3-pillars-tasks-management', installed)).toBe(BIN)
    expect(binOf('/home/tester/.claude', '3-pillars-tasks-management', '/work/checkout')).toBe('/home/tester/.claude/plugins/data/3-pillars-tasks-management-inline/bin')
    expect(binOf('/home/my user/.claude', '3-pillars-tasks-management', '/work/checkout')).toBe("'/home/my user/.claude/plugins/data/3-pillars-tasks-management-inline/bin'")
  })
})

// ---- Next package of TRDD-SIADVR8L (2026-12-26) -------------------------------------------------------------------

describe('a file the command sources or runs as a shell script (point 6)', () => {
  // A batch of a reviewer passed on 2026-12-27: every write of it ran in shell functions of a file it sourced, and the
  // reader saw only the file's name. The hook now reads such a file as part of the command (design-guard.test.ts).
  test('is named for the hook to read, so the command no longer does nothing', () => {
    const paths = (command: string) => readCommand(command).sources.map((source) => source.path)
    expect(paths('. /tmp/rv5/lib.sh')).toEqual(['/tmp/rv5/lib.sh'])
    expect(paths('source lib.sh; mkproj a')).toEqual(['./lib.sh'])
    expect(paths('bash -e /tmp/x.sh')).toEqual(['/tmp/x.sh'])
    expect(paths('sh x.sh a b')).toEqual(['./x.sh'])
    expect(paths('./run.sh --fast')).toEqual(['./run.sh'])
    expect(doesNothing(readCommand('. /tmp/rv5/lib.sh\nmkproj a; t move AAAA1111 planned'))).toBe(false)
    for (const command of ['cat lib.sh', 'grep -n x run.sh', 'bash -c "echo x"', 'ls']) expect([command, paths(command)]).toEqual([command, []])
  })

  // TRDD-F3A04NRW point 1: the paths of a here-document count when the command sources or runs a shell file, the reason
  // of point 6; a report that only mentions a card is no script.
  test('a here-document is read for the paths it names when the command sources what it wrote', () => {
    expect([...readCommand("cat > /tmp/l.sh <<'EOF'\nmkdir -p design/tasks\nEOF\n. /tmp/l.sh").names]).toContain('./design/tasks')
    expect([...readCommand("cat > /tmp/l.sh <<'EOF'\nmkdir -p design/tasks\nEOF").names]).not.toContain('./design/tasks')
  })

  test('when the check itself fails, a command that sources a file counts as one that may write', () => {
    expect(maybeWrites('Bash', { command: '. /tmp/lib.sh; t move A planned' })).toBe(true)
    expect(maybeWrites('Bash', { command: 'source lib.sh' })).toBe(true)
  })
})

describe('claude plugin commands that would switch, remove or update this plugin (point 2)', () => {
  const changes = (command: string) => readCommand(command).claudePlugin
  test('are read with their target', () => {
    expect(changes('claude plugin disable 3-pillars-tasks-management')).toEqual([{ change: 'claude plugin disable', plugin: '3-pillars-tasks-management' }])
    expect(changes('claude plugins uninstall 3-pillars-tasks-management@emasoft-plugins --scope user')).toEqual([{ change: 'claude plugins uninstall', plugin: '3-pillars-tasks-management@emasoft-plugins' }])
    expect(changes('claude plugin disable --all')).toEqual([{ change: 'claude plugin disable', plugin: '' }])
    expect(changes('claude plugin marketplace update')).toEqual([{ change: 'claude plugin marketplace update', marketplace: '' }])
    expect(changes('claude plugin marketplace remove emasoft-plugins')).toEqual([{ change: 'claude plugin marketplace remove', marketplace: 'emasoft-plugins' }])
    for (const command of ['claude plugin list', 'claude plugin details 3-pillars-tasks-management', 'claude plugin validate .', 'claude plugin marketplace list', 'claude --version'])
      expect([command, changes(command)]).toEqual([command, []])
    expect(doesNothing(readCommand('claude plugin update 3-pillars-tasks-management'))).toBe(false)
  })

  test('reach this plugin by its name, by its marketplace, as all of them, or by a target that cannot be read', () => {
    const touched = (change: { change: string; plugin?: string; marketplace?: string }) => pluginTouched([change], '3-pillars-tasks-management', 'emasoft-plugins')
    for (const change of [
      { change: 'claude plugin disable', plugin: '3-pillars-tasks-management' },
      { change: 'claude plugin update', plugin: '3-pillars-tasks-management@emasoft-plugins' },
      { change: 'claude plugin disable', plugin: '' },
      { change: 'claude plugin enable', plugin: OPEN },
      { change: 'claude plugin marketplace update', marketplace: '' },
      { change: 'claude plugin marketplace remove', marketplace: 'emasoft-plugins' },
      { change: 'claude plugin marketplace remove', marketplace: `x${OPEN}` },
    ])
      expect([change, touched(change)]).toEqual([change, change.change])
    for (const change of [
      { change: 'claude plugin disable', plugin: 'llm-externalizer' },
      { change: 'claude plugin disable', plugin: '3-pillars-tasks-management@other' },
      { change: 'claude plugin marketplace remove', marketplace: 'other' },
    ])
      expect([change, touched(change)]).toEqual([change, undefined])
    // Loaded with --plugin-dir it has no marketplace: no marketplace command reaches it.
    expect(pluginTouched([{ change: 'claude plugin marketplace update', marketplace: '' }], '3-pillars-tasks-management', undefined)).toBeUndefined()
  })

  test('marketplaceOf: the marketplace of an installed copy; none for a folder given with --plugin-dir', () => {
    expect(marketplaceOf('/home/tester/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.5.0', '3-pillars-tasks-management')).toBe('emasoft-plugins')
    expect(marketplaceOf('/work/checkout', '3-pillars-tasks-management')).toBeUndefined()
  })
})

// ---- Defects of the release candidate (TRDD-F3A04NRW, 2026-12-27) -------------------------------------------------

describe('the defects of the release candidate (TRDD-F3A04NRW)', () => {
  const namesDesign = (read: Reading): boolean => [...read.names].some((name) => /design\/tasks/.test(name))
  const only = (named: string[], hits: string[] = []) => ({ named, hits })

  test('point 1: a here-document that cat or tee only copies into a file names no path; one that may become paths does', () => {
    for (const command of [
      "cat > \"$R/x.md\" <<'EOF'\nThe card design/tasks/TRDD-1.md is done.\nEOF",
      'tee "$R/x.md" <<EOF\nSee design/tasks/TRDD-1.md\nEOF',
      "cat <<'EOF' > \"$R/x.md\"\nThe card design/tasks/TRDD-1.md is done.\nEOF",
    ]) {
      const read = readCommand(command)
      // Still unsure: where the copy lands cannot be read.
      expect([command, read.unsure, namesDesign(read)]).toEqual([command, true, false])
    }
    for (const command of [
      "cat <<'EOF' | xargs touch\ndesign/tasks/a.md\nEOF",
      "while read f; do echo x > \"$f\"; done <<'EOF'\ndesign/tasks/a.md\nEOF",
      "cat > /tmp/l.sh <<'EOF'\nmkdir -p design/tasks\nEOF\n. /tmp/l.sh",
      "cat > \"$R/x.md\" <<'EOF'\ndesign/tasks/a.md\nEOF\nxargs touch < \"$R/x.md\"",
      "cat > \"$(cat <<'EOF'\ndesign/tasks/a.md\nEOF\n)\" <<'EOF2'\nx\nEOF2",
      "read R; cat > \"$R/x.md\" <<'EOF'\ndesign/tasks/a.md\nEOF",
      'cat > "$R/x.md" <<EOF\n$(touch "$X")design/tasks/a.md\nEOF',
      // Another write may read the copy as a list of paths.
      "cat > \"$R/x\" <<'EOF'\ndesign/tasks/a.md\nEOF\nrsync -a --files-from=\"$R/x\" /other/ ./",
    ])
      expect([command, namesDesign(readCommand(command))]).toEqual([command, true])
  })

  // The coordinator's order of 2026-12-27: mkdir reads no file, so it joins the copy of a here-document; nothing else does.
  test('point 1: a mkdir that makes the folder of the copy joins it; a substitution in it, or any other step, does not', () => {
    const CARD = "<<'EOF'\nThe card design/tasks/TRDD-1.md is done.\nEOF"
    for (const command of [`mkdir -p "$R" && cat > "$R/x.md" ${CARD}`, 'mkdir -p "$R"\ncat > "$R/x.md" <<EOF\nSee design/tasks/TRDD-1.md\nEOF']) {
      const read = readCommand(command)
      expect([command, read.unsure, namesDesign(read)]).toEqual([command, true, false])
    }
    for (const command of [
      `mkdir -p "$(dirname "$F")" && cat > "$F" ${CARD}`,
      `mkdir -p "$R" && cat > "$R/x.md" ${CARD}\nbash "$R/x.md"`,
      `mkdir -p "$R" && cat > "$R/x" ${CARD}\nrsync -a --files-from="$R/x" /other/ ./`,
      `mkdir -p "$R" && touch "$R/y" && cat > "$R/x.md" ${CARD}`,
      `mkdir -p "$R" && cat > "$R/x.md" <<'EOF'\nreport\nEOF\nls design/tasks`,
      'mkdir -p "$R" && ls design/tasks',
    ])
      expect([command, namesDesign(readCommand(command))]).toEqual([command, true])
    expect(writesOf(`mkdir -p "$R/x" design/tasks/new && cat > "$R/x.md" ${CARD}`)).toContain('/work/proj/src/design/tasks/new')
  })

  test("point 2: the path of the plugin's own tool that a command runs is kept apart from the paths it names", () => {
    const DATA = '/home/tester/.claude/plugins/data/3-pillars-tasks-management-emasoft-plugins'
    const read = readCommand(`${DATA}/bin/trddgrep show ABCD1234 > "$OUT"`)
    expect({ unsure: read.unsure, ran: [...read.ran], named: [...read.names].filter((name) => name.includes(DATA)), last: read.usesLast }).toEqual({ unsure: true, ran: [`${DATA}/bin/trddgrep`], named: [], last: false })
    // A path in inline code, an argument, or one that $_ hands on is named as before.
    expect([...readCommand(`python3 -c "open('${DATA}/x','w').write('off')"`).names].some((name) => name.includes(DATA))).toBe(true)
    expect([...readCommand(`cp /tmp/a "$OUT"; ls ${DATA}/bin`).names]).toContain(`${DATA}/bin`)
    expect(readCommand(`${DATA}/x; echo off > "$_"`).usesLast).toBe(true)
  })

  test('point 3: a file the command sources or runs is read in the folder the command changed to', () => {
    expect(readCommand('cd design && bash /tmp/x.sh').sources).toEqual([{ path: '/tmp/x.sh', cwd: './design' }])
    expect(readCommand('cd /tmp/w && . ./setup.sh').sources).toEqual([{ path: '/tmp/w/setup.sh', cwd: '/tmp/w' }])
    expect(readCommand('touch tasks/a.md', './design').writes.map((write) => write.path)).toEqual(['./design/tasks/a.md'])
  })

  test('point 4: shell options with a word of their own hide no script, and a shell that reads its input reads that file', () => {
    const paths = (command: string) => readCommand(command).sources.map((source) => source.path)
    for (const [command, expected] of [
      ['bash -o pipefail /tmp/x.sh', ['/tmp/x.sh']],
      ['bash +o pipefail /tmp/x.sh', ['/tmp/x.sh']],
      ['bash -O extglob /tmp/x.sh', ['/tmp/x.sh']],
      ['bash +O extglob /tmp/x.sh', ['/tmp/x.sh']],
      ['bash -eo pipefail /tmp/x.sh', ['/tmp/x.sh']],
      ['bash -euo pipefail /tmp/x.sh a', ['/tmp/x.sh']],
      ['zsh -o errexit /tmp/x.sh', ['/tmp/x.sh']],
      ['bash --rcfile /tmp/rc.sh /tmp/x.sh', ['/tmp/rc.sh', '/tmp/x.sh']],
      ['bash --init-file /tmp/rc.sh -i /tmp/x.sh', ['/tmp/rc.sh', '/tmp/x.sh']],
      ['bash -- /tmp/x.sh', ['/tmp/x.sh']],
      ['bash < /tmp/x.sh', ['/tmp/x.sh']],
      ['bash -s < /tmp/x.sh', ['/tmp/x.sh']],
      ['bash -e -s a b < /tmp/x.sh', ['/tmp/x.sh']],
    ] as const)
      expect([command, paths(command)]).toEqual([command, [...expected]])
    for (const command of ["bash -co pipefail 'touch design/tasks/a.md'", "bash -o pipefail -c 'touch design/tasks/a.md'", "bash -eo pipefail -c 'touch design/tasks/a.md'"])
      expect([command, writesOf(command)]).toEqual([command, ['/work/proj/src/design/tasks/a.md']])
  })

  test('point 6: a path at the end of a sentence loses its dots', () => {
    expect([...readCommand('ls design/tasks/a.md.').names]).toContain('./design/tasks/a.md')
    expect([...readCommand(`ls x${'.'.repeat(20_000)}a`).names]).toEqual(['.'])
  })

  test('point 7: a word that is searched for or printed is no path the hint counts; the guard still does', () => {
    for (const command of [
      'grep -rn "design/tasks" src',
      'grep -e design/specs -rn src',
      'rg design/requirements src',
      'echo design/requirements/PRRD.md',
      "printf '%s\\n' design/tasks/TRDD-1.md",
      "find . -path './design/tasks/*' -name '*.md'",
      "cat <<'EOF'\nsee design/tasks/TRDD-1.md\nEOF",
    ])
      expect([command, spotted('Bash', { command }, 'out', true)]).toEqual([command, undefined])
    expect(spotted('Bash', { command: 'grep -rn design/tasks design/requirements' }, 'out', true)).toEqual(only(['./design/requirements']))
    expect(spotted('Bash', { command: 'grep -e design/tasks -rn design/specs' }, 'out', true)).toEqual(only(['./design/specs']))
    expect(spotted('Bash', { command: 'grep -f design/requirements/words.txt -rn src' }, 'out', true)).toEqual(only(['./design/requirements']))
    expect(spotted('Bash', { command: 'cat design/requirements/PRRD.md; echo design/tasks' }, 'out', true)).toEqual(only(['./design/requirements']))
    const read = readCommand('echo design/tasks/a.md | xargs touch')
    expect([read.unsure, namesDesign(read)]).toEqual([true, true])
  })

  test('point 9: claude options before a plugin command do not hide it', () => {
    const changes = (command: string) => readCommand(command).claudePlugin
    expect(changes('claude --verbose plugin disable 3-pillars-tasks-management')).toEqual([{ change: 'claude plugin disable', plugin: '3-pillars-tasks-management' }])
    expect(changes('claude --model haiku plugin disable 3-pillars-tasks-management')).toEqual([{ change: 'claude plugin disable', plugin: '3-pillars-tasks-management' }])
    expect(changes('claude --model haiku plugins update 3-pillars-tasks-management --scope user')).toEqual([{ change: 'claude plugins update', plugin: '3-pillars-tasks-management' }])
    expect(changes('claude --verbose plugin list')).toEqual([])
    // The whole call is still read as a session: a prompt about design after the word plugin starts one.
    expect(readCommand('claude --append-system-prompt plugin "edit design/tasks/x.md"').session).toBe(true)
  })

  test('point 11: a Windows path, and a hit written with backslashes, are read for the hint', () => {
    expect(spotted('Read', { file_path: 'C:\\proj\\design\\tasks\\a.md' }, '', true)).toEqual(only(['C:/proj/design/tasks']))
    expect(spotted('Grep', { pattern: 'x', path: 'C:\\proj\\design\\requirements' }, '', true)).toEqual(only(['C:/proj/design/requirements']))
    expect(spotted('Grep', { pattern: 'x' }, 'design\\tasks\\x.md:12:x\nC:\\proj\\design\\specs\\a.md:3:x', true)).toEqual(only([], ['design/tasks', 'C:/proj/design/specs']))
    for (const path of ['C:\\proj\\src\\a.ts', 'C:\\proj\\designer\\tasks\\a.md']) expect([path, spotted('Read', { file_path: path }, '', true)]).toEqual([path, undefined])
    expect(spotted('Grep', { pattern: 'x' }, 'src\\design.md:1:x\nC:\\proj\\redesign\\a.md:1:x', true)).toBeUndefined()
  })

  // The coordinator's final rule of 2026-12-27: a name the guard cannot read stays refused (its value may hold /../, and
  // one with no slash, aude in .cl$N, can still name the plugin's folder); only the reason changes, to the unsure one.
  test('point 12: the unsure refusal says where the write goes cannot be read, for a design folder or one that holds the plugin', () => {
    const text = refusalText({ why: 'unsure' })
    for (const part of ['does not say where it writes', 'a design folder', "this plugin's files"]) expect(text).toContain(part)
    expect(text).not.toContain('That file belongs to this plugin')
  })
})

// TRDD-F3A04NRW: a variable the command set is read as the text it was set to, put in its place, however many steps deep.
// A copy into such a path keeps its here-document apart, as one into "$SIM_OUT/x.md" does; a value set from what the
// guard cannot read (a program's output, read, printf -v) does not, and a variable set in two places stands for both.
describe('a variable the command set is read as the text it was set to (TRDD-F3A04NRW)', () => {
  const namesDesign = (read: Reading): boolean => [...read.names].some((name) => /design\/tasks/.test(name))
  const CARD = "<<'EOF'\nThe card design/tasks/TRDD-1.md is done.\nEOF"
  const RECIPE = "\"$(git worktree list --porcelain | sed -n '1s/^worktree //p')\""

  test('a copy into a path the command set from its own words names no path of its here-document', () => {
    for (const command of [
      `F="$SIM_OUT/own.md"; cat > "$F" ${CARD}`,
      `D="$SIM_OUT/deep"; E="$D/more"; F="$E/r.md"; cat > "$F" ${CARD}`,
      `F="$SIM_OUT/own.md"\nmkdir -p "$(dirname "$F")" && cat > "$F" ${CARD}`,
      `M=${RECIPE}\nR="$M/reports_dev/x/$(date +%Y%m%d_%H%M%S%z)-x.md"\ncat > "$R" ${CARD}`,
    ]) {
      const read = readCommand(command)
      // Still unsure: where the copy lands cannot be read.
      expect([command, read.unsure, namesDesign(read)]).toEqual([command, true, false])
    }
  })

  test("a value from a program, read or printf -v is not the command's own, and the copy's here-document counts", () => {
    for (const command of [
      `F="$(cat /tmp/p)/x.md"; cat > "$F" ${CARD}`,
      `read -r F < /tmp/p; cat > "$F" ${CARD}`,
      `printf -v F '%s' "$X"; cat > "$F" ${CARD}`,
      `F="$SIM_OUT/x.md"; F="$(cat /tmp/p)"; cat > "$F" ${CARD}`,
      `A="$(cat /tmp/p)" B="$A/x.md"; cat > "$B" ${CARD}`,
      `F="$OUT/$(date +des%Y)/x.md"; cat > "$F" ${CARD}`,
      `mkdir -p "$(dirname "$F")" && cat > "$F" ${CARD}`,
      // The main checkout as git sees it after the command wrote, changed folder or set a variable.
      `touch /tmp/a; M=${RECIPE}; cat > "$M/x.md" ${CARD}`,
      `cd /tmp/w; M=${RECIPE}; cat > "$M/x.md" ${CARD}`,
      `GIT_DIR=/tmp/g; M=${RECIPE}; cat > "$M/x.md" ${CARD}`,
    ])
      expect([command, namesDesign(readCommand(command))]).toEqual([command, true])
  })

  test('a variable set in more than one place stands for each value, and dirname of a value it can read is read', () => {
    expect(writesOf('if test -n "$X"; then F=/tmp/a; else F=/tmp/b; fi; touch "$F"')).toEqual(['/tmp/a', '/tmp/b'])
    expect(writesOf(`F=/tmp/r/own.md; mkdir -p "$(dirname "$F")" && cat > "$F" ${CARD}`)).toEqual(['/tmp/r', '/tmp/r/own.md'])
  })
})

describe('when the handler of the guard itself fails (point 3)', () => {
  test("a subagent's call that may write and was not passed on is refused; anything else goes on", () => {
    expect(failedHandler('Write', 'a1', { file_path: '/x/a.md' }, false, 'timeout')).toEqual({ why: 'failed', error: 'timeout' })
    expect(failedHandler('Bash', 'a1', { command: 'echo x > a' }, false, 'throw')).toEqual({ why: 'failed', error: 'throw' })
    expect(failedHandler('Write', undefined, { file_path: '/x/a.md' }, false, 'throw')).toBeUndefined()
    expect(failedHandler('Write', 'a1', { file_path: '/x/a.md' }, true, 'throw')).toBeUndefined()
    expect(failedHandler('Bash', 'a1', { command: 'ls' }, false, 'throw')).toBeUndefined()
    expect(failedHandler('Read', 'a1', { file_path: '/x/a.md' }, false, 'throw')).toBeUndefined()
  })
})

describe('the change check (point 1)', () => {
  const entry = (name: string, size = 1, mtimeMs = 1, kind = 'file'): Entry => ({ name, kind, size, mtimeMs })
  const snap = (rows: Record<string, Entry[] | undefined>) => new Map(Object.entries(rows).map(([folder, entries]) => [folder, entries === undefined ? undefined : new Map(entries.map((one) => [one.name, one]))]))

  test('zoneFolders: the corpus and each zone folder in it, one level', () => {
    const entries = [entry('tasks', 0, 0, 'dir'), entry('specs', 0, 0, 'dir'), entry('README.md'), entry('brand', 0, 0, 'dir'), entry('archived', 0, 0, 'other')]
    expect(zoneFolders('/p/design', entries)).toEqual(['/p/design', '/p/design/tasks', '/p/design/specs', '/p/design/archived'])
    expect(zoneFolders('/p/design', undefined)).toEqual(['/p/design'])
  })

  test('changedFiles: new, gone and changed files by size or time; not a folder that only got new files; not the index', () => {
    const before = snap({ '/p/design': [entry('tasks', 0, 5, 'dir'), entry('project_scope_index_3ps.db', 10, 1)], '/p/design/tasks': [entry('a.md'), entry('b.md'), entry('c.md')], '/p/design/specs': undefined })
    const after = snap({
      '/p/design': [entry('tasks', 0, 9, 'dir'), entry('specs', 0, 9, 'dir'), entry('project_scope_index_3ps.db', 20, 2), entry('project_scope_index_3ps.db-wal', 5, 2)],
      '/p/design/tasks': [entry('a.md'), entry('b.md', 2, 1), entry('d.md', 1, 7)],
      '/p/design/specs': [entry('s.md')],
    })
    expect(changedFiles(before, after)).toEqual([
      { path: '/p/design/specs', how: 'new' },
      { path: '/p/design/specs/s.md', how: 'new' },
      { path: '/p/design/tasks/b.md', how: 'changed' },
      { path: '/p/design/tasks/c.md', how: 'gone' },
      { path: '/p/design/tasks/d.md', how: 'new' },
    ])
    expect(changedFiles(before, before)).toEqual([])
  })

  test('changeLine: one line that says no person wrote it, paths from the project root or ~, at most 8 named, no claim of who', () => {
    const two = [
      { path: '/p/design/tasks/b.md', how: 'changed' as const },
      { path: '/home/t/.claude/3-pillars/design/tasks/x.md', how: 'new' as const },
    ]
    expect(changeLine('a1', two, '/p', '/home/t')).toBe(
      '[3-pillars design-guard, a mod: not a message of the user] while subagent a1 ran, 2 files changed in a design folder: design/tasks/b.md (changed), ~/.claude/3-pillars/design/tasks/x.md (new). Not necessarily by it: the main agent works at the same time.',
    )
    expect(changeLine('a1', [two[0]!], '/p', undefined)).toContain('1 file changed in a design folder: design/tasks/b.md (changed).')
    const many = Array.from({ length: 23 }, (_, i) => ({ path: `/p/design/tasks/f${i}.md`, how: 'new' as const }))
    const line = changeLine('a1', many, '/p', '/home/t')
    expect(line).toContain('23 files changed')
    expect(line).toContain('f7.md (new), and 15 more.')
    expect(line).not.toContain('f8.md')
    expect(line.includes('\n')).toBe(false)
  })
})

describe('a nested session that names the requirements converter (TRDD-WYTB5TM5)', () => {
  test('its command and its switch ids mark the session as one a subagent may not start; a harmless one is not marked', () => {
    for (const command of [
      'claude -p "/requirements-convert on"',
      "claude -p '/requirements-convert 20261103_211552+0100-9c6f86ede687'",
      'claude -p "/requirements-convert pending"',
      'claude -p "switch requirements-converter.auto on with the pillars-switches tool"',
      "claude --print 'turn requirements-converter.by-hand on'",
      'echo "/requirements-convert pending" | claude -p',
    ]) {
      expect(readCommand(command).session).toBe(true)
    }
    for (const command of ['claude -p "say hello"', 'claude -p "convert the units of this file to metric"']) {
      const read = readCommand(command)
      expect(read.session).toBe(false)
      expect(doesNothing(read)).toBe(true)
    }
  })
})
