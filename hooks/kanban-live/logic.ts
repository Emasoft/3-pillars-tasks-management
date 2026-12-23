// kanban-live (TRDD-RT5X9GDC): the pure rules of the reporter mod of the realtime kanban page. ./register.ts does the
// I/O: on a timer it tells the helper the /show-realtime-kanban skill starts that this session runs, and where. The
// helper reads and watches the card folders itself (Wire contract, revision 2): a live check at host load 185 to 261
// showed nothing after 9 minutes with every card read going through the plugin worker, while plain Node read the same
// 719 headers in 0.6 s. So the mod sends no card. A change of a shape here is a change of that contract first.
// The helper also finds the running sessions itself in <config dir>/sessions/*.json, so the report is its second
// source; it stays because it carries the off switch (a bye keeps a listed session off the page) and it still works
// should that undocumented list change.
import type { SwitchDef } from '../switches/logic'

export const MOD = 'kanban-live'
export const REPORT_SWITCH = 'kanban-live.report'
export const SWITCH_DEF: SwitchDef = { id: REPORT_SWITCH, mod: MOD, label: 'Tell the realtime kanban page that this session runs', defaultOn: true }

/** How often a session reports; the report is the heartbeat, and after 300 s of silence the helper drops an instance it does not find in Claude Code's list. */
export const TICK_MS = 3_000
/** A tick running longer no longer holds the next ones back: probe e2 measured one tick at 18.6 s, cause unknown. */
export const STUCK_MS = 60_000
/** Each report is given up after this (owner decision after probe e2). */
export const FETCH_LIMIT_MS = 3_000
/** The most a bye waits at the session end: live posts took 61 to 701 ms at load 230, so 150 ms lost most of them. */
export const BYE_LIMIT_MS = 1_000
/** The longest path and instance id the helper takes (Wire contract, revision 2). */
export const PATH_MAX = 4_096
export const INSTANCE_MAX = 200
/** The literal address everyone uses (Wire contract; probe g: localhost may resolve to ::1 first). */
export const HELPER_HOST = '127.0.0.1'

export type RunFile = { port: number; token: string }
export type ReportBody = { v: 1; instance: string; root: string; projectDir: string; configDir: string; bye: boolean }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export function runFilePath(configDir: string): string {
  return configDir.endsWith('/') ? `${configDir}3-pillars/kanban-live/run.json` : `${configDir}/3-pillars/kanban-live/run.json`
}

/** The helper's port and token, or undefined for anything else: the token goes into a header, so it must be printable. */
export function parseRunFile(text: unknown): RunFile | undefined {
  const value = typeof text === 'string' ? parseJson(text) : undefined
  if (!isRecord(value) || value.v !== 1) return undefined
  const { port, token } = value
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65_535) return undefined
  if (typeof token !== 'string' || !/^[\x21-\x7e]+$/.test(token)) return undefined
  return { port, token }
}

/**
 * The report of one session, or undefined when a field passes its limit: a path is never cut, since a cut path names
 * another folder, and the helper refuses a longer one anyway.
 */
export function reportBody(instance: string, root: string, projectDir: string, configDir: string, bye: boolean): ReportBody | undefined {
  if (instance === '' || instance.length > INSTANCE_MAX) return undefined
  if ([root, projectDir, configDir].some((path) => path.length > PATH_MAX)) return undefined
  return { v: 1, instance, root, projectDir, configDir, bye }
}

/** How long the bye may wait: the whole end chain shares one short bound (SessionEndInput), so at most half of it. */
export function byeLimit(remainingMs: number): number {
  return Math.min(BYE_LIMIT_MS, Math.floor(remainingMs / 2))
}
