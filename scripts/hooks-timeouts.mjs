// Reads the report of `claude plugin test` for scripts/test-hooks.mjs (TRDD-IEYM490T).
//
// WHY: on a host at a load average of 200 the kit's fixed limits (5 s a test) stop tests that normally take 0.1 s, a
// different one in each run, so no full run was ever green although no assertion had failed.

/**
 * The test files to run once more, or null when the failures must stand: only a report whose every failure is a timeout
 * gets a second run. A failed assertion, a file that did not load, or a failure this cannot place is final.
 */
export function filesToRepeat(report) {
  const files = new Set();
  let file = null;
  let open = false; // a "(fail)" line whose reason is still to come
  for (const line of report.split("\n")) {
    const heading = /^(hooks\/tests\/\S+\.test\.tsx?):$/.exec(line);
    if (heading) file = heading[1];
    if (open) {
      if (!/^\s+Error: timed out after \d+ ms$/.test(line) || file === null) return null;
      files.add(file);
      open = false;
    } else if (line.startsWith("(fail)")) open = true;
  }
  return open || files.size === 0 ? null : [...files];
}
