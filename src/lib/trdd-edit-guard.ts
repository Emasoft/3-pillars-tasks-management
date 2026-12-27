/**
 * The rule for an `updated:` value, in a module of its own so that the store and the pillar edit guard share it.
 */
function isIsoDate(raw: string): boolean {
  if (!raw.trim()) return false
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return false
  // WHY (TRDD-YTMZIMXM): JS Date rolls an impossible day forward (2026-02-30 becomes 2026-03-02) instead of rejecting it,
  // so a leading Y-M-D must round-trip through the calendar. Checked on the calendar parts, not the instant, so an early
  // +0200 stamp whose UTC day differs stays valid. A value with no leading Y-M-D keeps the Date parse alone.
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim())
  if (!ymd) return true
  const year = Number(ymd[1])
  const month = Number(ymd[2])
  const day = Number(ymd[3])
  const cal = new Date(0)
  cal.setUTCFullYear(year, month - 1, day)
  return cal.getUTCFullYear() === year && cal.getUTCMonth() === month - 1 && cal.getUTCDate() === day
}

/** The rule for an `updated:` value, null when legal: an ISO-8601 date, not in the future. Shared by `set` and `edit` on a finished card; the CLI verbs also require the local-offset form. */
export function updatedValueRefusal(raw: string): string | null {
  if (!isIsoDate(raw)) return `"updated" value "${raw}" does not parse as an ISO-8601 date`
  return new Date(raw).getTime() > Date.now() ? `"updated" value "${raw}" is in the future — never type a timestamp, read the clock` : null
}
