// TRDD-IEYM490T: which failed runs of the hooks kit get a second run: those with timeouts and nothing else.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filesToRepeat } from '../scripts/hooks-timeouts.mjs'

// Lines as `claude plugin test` 2.1.354 prints them.
const report = (...lines) => ['Testing the mod in /tmp/x', '', ...lines, '', ' 9 pass', ' 1 fail'].join('\n')
const A = 'hooks/tests/a.test.ts:'
const B = 'hooks/tests/b.test.ts:'
const TIMEOUT = ['(fail) group > slow one [5156.54ms]', '  Error: timed out after 5000 ms']
const ASSERTION = ['(fail) group > wrong one [3.10ms]', '  AssertionError: expect(received).toEqual()', '  Expected: 1']

test('timeouts alone: the files that hold them, each once', () => {
  assert.deepEqual(filesToRepeat(report(A, '(pass) x [1ms]', ...TIMEOUT, ...TIMEOUT, B, '(pass) y [1ms]')), ['hooks/tests/a.test.ts'])
  assert.deepEqual(filesToRepeat(report(A, ...TIMEOUT, B, ...TIMEOUT)), ['hooks/tests/a.test.ts', 'hooks/tests/b.test.ts'])
})

test('one failed assertion anywhere makes the run final', () => {
  assert.equal(filesToRepeat(report(A, ...ASSERTION)), null)
  assert.equal(filesToRepeat(report(A, ...TIMEOUT, B, ...ASSERTION)), null)
  assert.equal(filesToRepeat(report(A, ...ASSERTION, B, ...TIMEOUT)), null)
})

test('a file that did not load, a failure with no reason or no file, and no failure at all are final', () => {
  assert.equal(filesToRepeat(report(A, '(fail) the file did not load', '  it did not finish: its run passed 600000 ms and was killed')), null)
  assert.equal(filesToRepeat([A, '(fail) cut off'].join('\n')), null)
  assert.equal(filesToRepeat(report(...TIMEOUT)), null)
  assert.equal(filesToRepeat(report(A, '(pass) x [1ms]')), null)
  assert.equal(filesToRepeat(''), null)
  // A message that only mentions a timeout is an assertion like any other.
  assert.equal(filesToRepeat(report(A, '(fail) t [1ms]', '  AssertionError: Error: timed out after 5000 ms')), null)
})
