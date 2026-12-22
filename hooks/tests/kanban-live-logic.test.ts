// Unit tests of the kanban-live rules (hooks/kanban-live/logic.ts, TRDD-RT5X9GDC, Wire contract revision 2), no kit
// stubs: every input is a real value of the kind the wiring passes. Expected texts, paths and limits are written out,
// never built from a constant of the module, so a changed rule or limit turns these red.
import { describe, expect, test } from 'claude-code/testing'

import { byeLimit, parseRunFile, reportBody, runFilePath } from '../kanban-live/logic'

describe('the run file', () => {
  test('lives in the configuration folder', () => {
    expect(runFilePath('/home/tester/.claude')).toBe('/home/tester/.claude/3-pillars/kanban-live/run.json')
    expect(runFilePath('/cfg/')).toBe('/cfg/3-pillars/kanban-live/run.json')
  })

  test('is read only as version 1 with an integer port and a printable token', () => { // ubs:ignore -- a test name, not a value
    const run = (value: unknown) => parseRunFile(JSON.stringify(value))
    expect(run({ v: 1, port: 4100, token: 'abc123', pid: 7, started: 1 })).toEqual({ port: 4100, token: 'abc123' })
    expect(run({ v: 2, port: 4100, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 41.5, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: '4100', token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 0, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 65536, token: 'abc' })).toBe(undefined)
    expect(run({ v: 1, port: 4100, token: '' })).toBe(undefined) // ubs:ignore -- an empty token, the input that must be refused
    expect(run({ v: 1, port: 4100, token: 'a\r\nx-other: 1' })).toBe(undefined) // ubs:ignore -- a made-up token with a line break, the input that must be refused
    expect(run({ v: 1, port: 4100 })).toBe(undefined)
    expect(run([1, 4100, 'abc'])).toBe(undefined)
    expect(parseRunFile('{"v":1,"port":41')).toBe(undefined)
    expect(parseRunFile(undefined)).toBe(undefined)
  })
})

describe('the report body', () => {
  test('carries the instance, the three paths and bye', () => {
    expect(reportBody('sess-1', '/work', '/work-typed', '/home/tester/.claude', false)).toEqual({ v: 1, instance: 'sess-1', root: '/work', projectDir: '/work-typed', configDir: '/home/tester/.claude', bye: false })
    expect(reportBody('sess-1', '/work', '', '/cfg', true)).toEqual({ v: 1, instance: 'sess-1', root: '/work', projectDir: '', configDir: '/cfg', bye: true })
  })

  test('is not made when a path passes 4096 characters or the instance 200: a cut path would name another folder', () => {
    const long = `/${'p'.repeat(4095)}`
    expect(reportBody('s', long, long, long, false)?.root).toBe(long)
    expect(reportBody('s', `${long}x`, '', '/cfg', false)).toBe(undefined)
    expect(reportBody('s', '/work', `${long}x`, '/cfg', false)).toBe(undefined)
    expect(reportBody('s', '/work', '', `${long}x`, false)).toBe(undefined)
    expect(reportBody('i'.repeat(200), '/work', '', '/cfg', false)?.instance).toBe('i'.repeat(200))
    expect(reportBody('i'.repeat(201), '/work', '', '/cfg', false)).toBe(undefined)
    expect(reportBody('', '/work', '', '/cfg', false)).toBe(undefined)
  })
})

describe('the bye at the session end', () => {
  test('waits at most 1000 ms and at most half of what is left of the end bound', () => {
    expect(byeLimit(Infinity)).toBe(1000)
    expect(byeLimit(5000)).toBe(1000)
    expect(byeLimit(1500)).toBe(750)
    expect(byeLimit(1)).toBe(0)
    expect(byeLimit(0)).toBe(0)
  })
})
