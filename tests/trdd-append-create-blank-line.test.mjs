// DFRD0KKH (issue 54): appendToSection must keep one blank line between the new log entry and a trailing
// `## Approval log` heading. src/lib/trdd-store.ts used to glue the entry directly onto that heading.
// The module has extensionless imports that Node cannot load from source, so it is bundled with esbuild
// in-process, the same way tests/trdd-validation-routing.test.mjs does it.
import assert from "node:assert/strict"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const source = fileURLToPath(new URL("../src/lib/trdd-store.ts", import.meta.url))
// gray-matter, a CJS dependency of trdd-store, calls require("fs"); an ESM bundle has no require, so the banner defines one.
const requireBase = fileURLToPath(new URL("../package.json", import.meta.url))
const { outputFiles } = await build({
  entryPoints: [source],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  write: false,
  banner: { js: `import { createRequire } from "node:module"; const require = createRequire(${JSON.stringify(requireBase)});` },
})
assert.equal(outputFiles.length, 1)
const bundled = Buffer.from(outputFiles[0].contents).toString("base64")
const { appendToSection } = await import(`data:text/javascript;base64,${bundled}`)

test("appendToSection: new section before a trailing Approval log leaves one blank line above the log heading", () => {
  const out = appendToSection("# T\n\n## Acceptance\n\n- [ ] x\n\n## Approval log\n\n- entry\n", "Notes", "- line", { create: true })
  assert.ok(out.includes("- line\n\n## Approval log"), out)
  assert.ok(out.includes("- [ ] x\n\n## Notes\n"), out)
  assert.ok(!out.includes("\n\n\n## Notes"), out)
})

test("appendToSection: with no Approval log the new section ends with the log line", () => {
  const out = appendToSection("# T\n\n## Acceptance\n\n- [ ] x\n", "Notes", "- line", { create: true })
  assert.ok(out.endsWith("- line\n"), out)
})

test("appendToSection: a log heading with no blank line above it gets one, in an existing section", () => {
  const out = appendToSection("# T\n\n## Notes\n\n- old\n## Approval log\n\n- entry\n", "Notes", "- line")
  assert.ok(out.includes("- old\n- line\n\n## Approval log"), out)
})

test("appendToSection: a new section keeps blank lines when there was none above the log heading", () => {
  const out = appendToSection("# T\n\n## Acceptance\n\n- [ ] x\n## Approval log\n\n- entry\n", "Notes", "- line", { create: true })
  assert.ok(out.includes("- [ ] x\n\n## Notes\n\n- line\n\n## Approval log"), out)
})

test("appendToSection: a new STATE block keeps a blank line above a heading that had none", () => {
  const out = appendToSection("# T\n\nlead\n## Approval log\n\n- entry\n", "STATE", "- line", { create: true })
  assert.ok(out.includes("- line\n\n## Approval log"), out)
})
