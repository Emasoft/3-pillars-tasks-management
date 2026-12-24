// The scans of redact take linear time (3 of 4; redact-linear-a.test.ts says how it is measured).
import { describe, expect, test } from 'claude-code/testing'

import { redact } from '../requirements-drafts/logic'
import { LINEAR_TEST, repeated, staysLinear } from './linear-time'

// Fixtures are split so the secret scanner does not read them as live credentials; nothing is suppressed.
const shape = (...parts: string[]) => parts.join('')

describe('redact, linear time', () => {
  // The growth check comes first, as redact-linear-a.test.ts says.
  staysLinear({
    'quoted keys': repeated('"token":"a",'),
    'Go assignments': repeated('secret := '),
    'curl flags': repeated('curl -u a:b --password -x -p '),
    'authorization: token': repeated('authorization: token '),
    'open auth quotes': repeated('"auth": "'),
    'key block headers with no END': repeated('-----BEGIN PRIVATE KEY BLOCK '),
  })
  test('the scans added on 2026-10-24 stay linear on long repeated input', LINEAR_TEST, () => {
    // Quoted keys, command-line flags and the Authorization and Docker auth regexes, added on 2026-10-24
    // after a code review, each run on every save.
    // Every value after a credential name is redacted (a rule added on 2026-10-31), the one-letter ones
    // and curl's b included.
    expect(redact('"token":"a",'.repeat(20_000)).count).toBe(20_000)
    expect(redact('secret := '.repeat(20_000)).count).toBe(0)
    expect(redact('curl -u a:b --password -x -p '.repeat(10_000)).count).toBe(10_000)
    // authorization is a credential name (added on 2026-10-31): token is its scheme and the next
    // authorization: is the value, so every other pair holds one.
    expect(redact('authorization: token '.repeat(10_000)).count).toBe(5_000)
    expect(redact('"auth": "'.repeat(10_000)).count).toBe(0)
    expect(redact('-----BEGIN PRIVATE KEY BLOCK '.repeat(10_000)).count).toBe(0)
  })
  const begin = shape('-----BEGIN ', 'PRIVATE KEY-----')
  const block = `${begin}x${shape('-----END ', 'PRIVATE KEY-----')}`
  staysLinear({
    'key headers with no END': repeated(`${begin}\n`),
    'key blocks': repeated(block),
    'PuTTY private lines': repeated('Private-Lines: 99999999\n', 'PuTTY-User-Key-File-3: x\n'),
    'one long query value': repeated('?key='),
    'many short query values': repeated('&sig=a'),
    'many spans to merge': repeated('token=Xk29fjs82kdQ '),
  })
  test('the scans added on 2026-10-31 stay linear on long repeated input', LINEAR_TEST, () => {
    // Key blocks, PuTTY lines and query values read as spans to redact, and the merge of many spans, added
    // on 2026-10-31 when redaction replaced refusal, run on every save too.
    // Headers with no END line: the first body runs to the end of the text, and the scan ends there.
    expect(redact(`${begin}\n`.repeat(10_000)).count).toBe(1)
    // Blocks with an END line each: every END search starts after the last block.
    expect(redact(block.repeat(10_000)).count).toBe(10_000)
    // A huge Private-Lines count takes the rest of the text once.
    expect(redact('PuTTY-User-Key-File-3: x\n' + 'Private-Lines: 99999999\n'.repeat(10_000)).count).toBe(1)
    // One query value that runs on, and many short ones.
    expect(redact('?key='.repeat(20_000)).count).toBe(1)
    expect(redact('&sig=a'.repeat(20_000)).count).toBe(0)
    // Many separate secrets: 20,000 spans sorted and merged.
    expect(redact('token=Xk29fjs82kdQ '.repeat(20_000)).count).toBe(20_000)
  })
})
