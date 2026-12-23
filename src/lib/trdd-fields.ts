/**
 * Every field that the header of a TRDD may hold (spec design/specs/3p-trdd-fields-v1.md, 3P-FLD-100).
 *
 * The schema is closed: only the USER adds, changes or removes a field, and does it in the spec. tests/header-fields.test.mjs holds
 * this list against the clauses of the spec, so neither can change without the other.
 */
export const TRDD_FIELDS: ReadonlySet<string> = new Set([
  // 2. Dependencies
  'depends-on', 'blocked-by', 'pre-block-column', 'npt', 'eht',
  // 3. Search
  'key-phrases', 'labels',
  // 4. Identity
  'trdd-id', 'title', 'column', 'status', 'task-type', 'artifact-kinds', 'created', 'updated', 'review-after',
  'scope', 'project-id', 'host-id', 'repo',
  // 5. People and approval
  'created-by', 'current-owner', 'assignee', 'min-approval-requirement', 'approved', 'approval-judge',
  'approval-datetime', 'mandate', 'mandated-by',
  // 6. Lineage and rules
  'parent-trdd', 'derived', 'derived-kind', 'supersedes', 'superseded-by', 'pre-fail-column', 'relevant-rules',
  'derived-trdds',
  // 7. Design
  'design-included', 'design-approved', 'first-design-draft', 'last-design-revision',
  // 8. Planning and requirements
  'priority', 'severity', 'effort', 'test-requirements', 'audit-requirements', 'review-requirements', 'fixtures',
  'required-credentials', 'runtime-targets', 'docker-image', 'impacts', 'migration-direction',
  // 9. Delivery and evidence
  'release-via', 'delivery', 'target-branch', 'feature-branch', 'merge-strategy', 'must-pass-tests-before-merge',
  'publish-target', 'publish-channel', 'deploy-target', 'soak-duration', 'attempts', 'test-failures',
  'last-test-result', 'last-test-at', 'implementation-commits', 'pr-url', 'ci-runs', 'published-version',
  'published-at', 'live-since', 'external-refs', 'audit-trigger', 'audit-target', 'audit-evidence',
  'audit-conclusion',
])

/** Fields the USER has not decided on (section 11 of the spec). No verb adds one, and none is reported or removed. */
export const UNDECIDED_FIELDS: ReadonlySet<string> = new Set([
  'unblock-when', 'verdict-token', 'approval-token', 'mandate-token', 'ticket-severity', 'ticket-kind',
  'ticket-origin', 'ticket-dedupe-key', 'ticket-evidence',
])

/** The names in a header that are no field of a TRDD. */
export function unknownFields(names: Iterable<string>): string[] {
  return [...names].filter((n) => !TRDD_FIELDS.has(n) && !UNDECIDED_FIELDS.has(n))
}

const UNKNOWN = 'is no field of a TRDD'

/** The one refusal of a name outside the schema, for every write path. */
export function unknownFieldRefusal(name: string): string {
  return `${name} ${UNKNOWN}: the schema is closed and only the USER changes it (spec 3p-trdd-fields-v1). Write it in the text of the TRDD instead`
}
export const isUnknownFieldRefusal = (message: string): boolean => message.includes(UNKNOWN)
