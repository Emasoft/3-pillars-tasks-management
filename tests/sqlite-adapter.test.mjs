// TRDD-XIVKGKWM: the node:sqlite adapter of src/lib/pillar/sqlite-loader.ts. The adapter maps node:sqlite's uniform
// ERR_SQLITE_ERROR to the SQLITE_* codes the index code reads (isBusyError), so a busy index is never read as damage.
// The module is bundled with esbuild into a temp folder (the source is TypeScript) and imported from there.
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"
import { loadEsbuild } from "../scripts/build-options.mjs"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
let T
let BUNDLE
let Sqlite
let loader

before(async () => {
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "3p-sqlite-adapter-")))
  const out = loadEsbuild().buildSync({
    entryPoints: [path.join(REPO, "src", "lib", "pillar", "sqlite-loader.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
    logLevel: "silent",
  })
  BUNDLE = path.join(T, "sqlite-loader.mjs")
  fs.writeFileSync(BUNDLE, out.outputFiles[0].text)
  loader = await import(pathToFileURL(BUNDLE).href)
  Sqlite = loader.loadSqlite()
})
after(() => {
  fs.rmSync(T, { recursive: true, force: true })
})

const file = (name) => path.join(T, name)

test("a second connection that cannot get the write lock throws code SQLITE_BUSY (not ERR_SQLITE_ERROR)", () => {
  const f = file("busy.db")
  const a = new Sqlite(f)
  const b = new Sqlite(f)
  try {
    a.pragma("journal_mode = WAL")
    a.exec("CREATE TABLE t (x INTEGER)")
    a.exec("BEGIN IMMEDIATE")
    b.pragma("busy_timeout = 0")
    assert.throws(() => b.exec("BEGIN IMMEDIATE"), (e) => e.code === "SQLITE_BUSY" && e.errcode === 5 && /locked/.test(e.message))
    // a statement call maps the same way
    assert.throws(() => b.prepare("INSERT INTO t VALUES (1)").run(), (e) => e.code === "SQLITE_BUSY")
  } finally {
    a.exec("ROLLBACK")
    a.close()
    b.close()
  }
})

test("a file of 8192 'A' bytes is not a database: code SQLITE_NOTADB", () => {
  const f = file("notadb.db")
  fs.writeFileSync(f, "A".repeat(8192))
  const db = new Sqlite(f)
  try {
    assert.throws(() => db.pragma("user_version"), (e) => e.code === "SQLITE_NOTADB" && e.errcode === 26)
    assert.throws(() => db.exec("SELECT 1 FROM sqlite_master"), (e) => e.code === "SQLITE_NOTADB")
  } finally {
    db.close()
  }
})

test("an error that is not a SQLite result keeps its own code (an extra named parameter is a programming error)", () => {
  const db = new Sqlite(":memory:")
  try {
    assert.throws(() => db.prepare("SELECT :a AS a").get({ a: 1, extra: 2 }), (e) => e.code === "ERR_INVALID_STATE")
    // a SQL error that is none of the named primaries maps to SQLITE_ERROR
    assert.throws(() => db.exec("SELECT * FROM no_such_table"), (e) => e.code === "SQLITE_ERROR" && typeof e.errcode === "number")
  } finally {
    db.close()
  }
})

test("transaction().immediate() commits on success and rolls back and rethrows on a throw", () => {
  const db = new Sqlite(file("tx.db"))
  try {
    db.exec("CREATE TABLE t (x INTEGER)")
    const ok = db.transaction((n) => {
      db.prepare("INSERT INTO t VALUES (?)").run(n)
      return n * 2
    })
    assert.equal(ok.immediate(21), 42)
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM t").get().n, 1)
    const boom = new Error("boom")
    const bad = db.transaction(() => {
      db.prepare("INSERT INTO t VALUES (2)").run()
      throw boom
    })
    assert.throws(() => bad.immediate(), (e) => e === boom)
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM t").get().n, 1, "the insert of the failed transaction must be rolled back")
    assert.throws(() => bad(), (e) => e === boom)
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM t").get().n, 1)
    db.exec("BEGIN IMMEDIATE") // no transaction left open by the failed ones
    db.exec("ROLLBACK")
  } finally {
    db.close()
  }
})

test("a failing BEGIN IMMEDIATE (busy) propagates as SQLITE_BUSY and leaves the other connection's lock alone", () => {
  const f = file("txbusy.db")
  const a = new Sqlite(f)
  const b = new Sqlite(f)
  try {
    a.pragma("journal_mode = WAL")
    a.exec("CREATE TABLE t (x INTEGER)")
    a.exec("BEGIN IMMEDIATE")
    b.pragma("busy_timeout = 0")
    const tx = b.transaction(() => assert.fail("must not run"))
    assert.throws(() => tx.immediate(), (e) => e.code === "SQLITE_BUSY")
  } finally {
    a.exec("ROLLBACK")
    a.close()
    b.close()
  }
})

test("fileMustExist on a missing file throws SQLITE_CANTOPEN and creates nothing; on an existing file it opens read-write", () => {
  const f = file("missing.db")
  assert.throws(() => new Sqlite(f, { fileMustExist: true }), (e) => e.code === "SQLITE_CANTOPEN" && e.errcode === 14)
  assert.equal(fs.existsSync(f), false, "an observer open must not create the file")
  assert.deepEqual(fs.readdirSync(T).filter((n) => n.startsWith("missing.db")), [])
  const w = new Sqlite(f) // a plain open creates it
  w.exec("CREATE TABLE t (x INTEGER)")
  w.close()
  const r = new Sqlite(f, { fileMustExist: true })
  try {
    r.prepare("INSERT INTO t VALUES (1)").run() // read-write, not read-only
    assert.equal(r.prepare("SELECT COUNT(*) AS n FROM t").get().n, 1)
  } finally {
    r.close()
  }
})

test("a path with URL-special characters still opens under fileMustExist", () => {
  const f = file("sp ace#q?x%.db")
  new Sqlite(f).close()
  const db = new Sqlite(f, { fileMustExist: true })
  db.close()
})

test("readonly opens read-only: reads work, writes throw", () => {
  const f = file("ro.db")
  const w = new Sqlite(f)
  w.exec("CREATE TABLE t (x INTEGER)")
  w.close()
  const r = new Sqlite(f, { readonly: true })
  try {
    assert.equal(r.prepare("SELECT COUNT(*) AS n FROM t").get().n, 0)
    assert.throws(() => r.exec("INSERT INTO t VALUES (1)"), (e) => typeof e.code === "string" && e.code.startsWith("SQLITE_"))
  } finally {
    r.close()
  }
})

test("pragma returns the rows, and with simple the first column of the first row", () => {
  const db = new Sqlite(":memory:")
  try {
    assert.equal(db.pragma("user_version", { simple: true }), 0)
    assert.deepEqual(db.pragma("user_version = 7"), [])
    assert.equal(db.pragma("user_version", { simple: true }), 7)
    const rows = db.pragma("user_version")
    assert.equal(rows.length, 1)
    assert.equal(rows[0].user_version, 7)
    db.exec("CREATE TABLE t (a INTEGER, b TEXT)")
    assert.deepEqual(db.pragma("table_info(t)").map((r) => r.name), ["a", "b"])
    assert.equal(db.pragma("table_info(nope)").length, 0)
    assert.equal(db.pragma("table_info(nope)", { simple: true }), undefined)
  } finally {
    db.close()
  }
})

test("statements: run/get/all with positional parameters, get on no row is undefined", () => {
  const db = new Sqlite(":memory:")
  try {
    db.exec("CREATE TABLE t (a INTEGER, b TEXT)")
    const ins = db.prepare("INSERT INTO t VALUES (?, ?)")
    assert.equal(ins.run(1, "x").changes, 1)
    ins.run(2, null)
    assert.equal(db.prepare("SELECT b FROM t WHERE a = ?").get(99), undefined)
    assert.equal(db.prepare("SELECT b FROM t WHERE a = ?").get(1).b, "x")
    assert.equal(db.prepare("SELECT a FROM t ORDER BY a").all().length, 2)
  } finally {
    db.close()
  }
})

test("the default lock wait is kept (better-sqlite3 waits 5000 ms before it gives up)", () => {
  const db = new Sqlite(":memory:")
  try {
    assert.equal(db.pragma("busy_timeout", { simple: true }), 5000)
  } finally {
    db.close()
  }
})

test("loading the engine prints no ExperimentalWarning and leaves process.emitWarning as it was", () => {
  const script = `
    const before = process.emitWarning
    const m = await import(${JSON.stringify(pathToFileURL(BUNDLE).href)})
    m.loadSqlite()
    console.log(process.emitWarning === before)
  `
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8", timeout: 60000 })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout.trim(), "true")
  assert.doesNotMatch(r.stderr, /ExperimentalWarning|SQLite is an experimental/, r.stderr)
})

test("with node:sqlite missing, loadSqlite throws SqliteUnavailableError naming node:sqlite and FTS5, and does not cache the failure", () => {
  const script = `
    const m = await import(${JSON.stringify(pathToFileURL(BUNDLE).href)})
    for (let i = 0; i < 2; i += 1) {
      try { m.loadSqlite(); console.log("loaded") } catch (e) {
        console.log(JSON.stringify({ ctor: e instanceof m.SqliteUnavailableError, code: e.code, msg: e.message }))
      }
    }
  `
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    encoding: "utf8",
    timeout: 60000,
    env: { ...process.env, NODE_OPTIONS: "--no-experimental-sqlite" },
  })
  assert.equal(r.status, 0, r.stderr)
  const lines = r.stdout.trim().split("\n").map((l) => JSON.parse(l))
  assert.equal(lines.length, 2)
  for (const l of lines) {
    assert.equal(l.ctor, true)
    assert.equal(l.code, "sqlite-unavailable")
    assert.match(l.msg, /node:sqlite with FTS5 is unavailable/)
    assert.match(l.msg, /corpus is unaffected/)
  }
})

test("the engine has FTS5 (the loader probe creates an fts5 table)", () => {
  const db = new Sqlite(":memory:")
  try {
    db.exec("CREATE VIRTUAL TABLE f USING fts5(a)")
    db.prepare("INSERT INTO f VALUES (?)").run("hello world")
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM f WHERE f MATCH ?").get("hello").n, 1)
  } finally {
    db.close()
  }
})

// A fake DatabaseSync: records its constructor arguments and fails or succeeds as told.
const fakeRaw = (behaviour) => {
  const calls = { args: [], closed: 0 }
  class Fake {
    constructor(...args) {
      calls.args.push(args)
      if (behaviour.throws) throw behaviour.throws
    }
    exec() {}
    prepare() {
      return {}
    }
    close() {
      calls.closed += 1
    }
  }
  return { Fake, calls }
}
const sqliteError = (errcode) => Object.assign(new Error("unable to open database file"), { code: "ERR_SQLITE_ERROR", errcode })

test("the load probe and the constructor build the mode=rw URL with the same builder", () => {
  const probe = fakeRaw({ throws: sqliteError(14) })
  loader.probeModeRwUrlOpen(probe.Fake)
  assert.equal(probe.calls.args.length, 1)
  const [target, ...rest] = probe.calls.args[0]
  assert.equal(rest.length, 0)
  assert.ok(target instanceof URL)
  assert.equal(target.searchParams.get("mode"), "rw")
  assert.equal(target.href.startsWith(pathToFileURL(os.tmpdir()).href.replace(/\/$/, "")), true)
  assert.match(decodeURIComponent(target.pathname), /3p-sqlite-probe-\d+-\d+-nonexistent\.db$/)
  assert.equal(fs.existsSync(decodeURIComponent(target.pathname)), false, "the probe must not create its path")
  // the constructor goes through the same builder: same shape, same URL for the same path
  const ctorSide = fakeRaw({})
  const Db = loader.makeAdapter(ctorSide.Fake)
  const p = path.join(T, "same-builder.db")
  new Db(p, { fileMustExist: true }).close()
  assert.equal(ctorSide.calls.args[0][0].href, loader.modeRwTarget(p).href)
  assert.equal(ctorSide.calls.args[0][0].searchParams.get("mode"), "rw")
})

test("the load probe treats errcode 14 as success, any other outcome as SqliteUnavailableError", () => {
  assert.doesNotThrow(() => loader.probeModeRwUrlOpen(fakeRaw({ throws: sqliteError(14) }).Fake))
  // extended result codes of CANTOPEN (14 | n << 8) are the same primary code
  assert.doesNotThrow(() => loader.probeModeRwUrlOpen(fakeRaw({ throws: sqliteError(14 | (1 << 8)) }).Fake))
  // a Node that rejects a URL argument throws with no errcode
  const rejects = Object.assign(new TypeError('The "path" argument must be a string'), { code: "ERR_INVALID_ARG_TYPE" })
  assert.throws(() => loader.probeModeRwUrlOpen(fakeRaw({ throws: rejects }).Fake), (e) => e instanceof loader.SqliteUnavailableError)
  // another SQLite error is not the expected outcome either
  assert.throws(() => loader.probeModeRwUrlOpen(fakeRaw({ throws: sqliteError(5) }).Fake), (e) => e instanceof loader.SqliteUnavailableError)
  // an open that succeeds is a failure, and the handle is closed first
  const ok = fakeRaw({})
  assert.throws(() => loader.probeModeRwUrlOpen(ok.Fake), (e) => e instanceof loader.SqliteUnavailableError)
  assert.equal(ok.calls.closed, 1)
})

test("the constructor closes the raw handle when the setup after the open throws", () => {
  const calls = { closed: 0 }
  class Broken {
    exec() {
      throw sqliteError(5)
    }
    close() {
      calls.closed += 1
    }
  }
  const Db = loader.makeAdapter(Broken)
  assert.throws(() => new Db(":memory:"), (e) => e.code === "SQLITE_BUSY")
  assert.equal(calls.closed, 1)
})

test("the loader exports the default busy timeout (index-db re-exports it, it defines none)", () => {
  assert.equal(loader.DEFAULT_BUSY_TIMEOUT_MS, 5000)
})

// TRDD-8M9SFWTQ: a lost race for the lock of a WAL index (15) read as SQLITE_ERROR, which openIndex takes for a damaged file and removes.
test("a code that says nothing about the file never reads as SQLITE_ERROR", async () => {
  const out = loadEsbuild().buildSync({
    stdin: { contents: "export { makeAdapter } from './src/lib/pillar/sqlite-loader'\nexport { meansDamage, isBusyError } from './src/lib/pillar/index-db'\n", resolveDir: REPO, loader: "ts" },
    tsconfig: path.join(REPO, "tsconfig.json"), bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent",
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const at = path.join(T, "damage.mjs")
  fs.writeFileSync(at, out.outputFiles[0].text)
  const { makeAdapter, meansDamage } = await import(pathToFileURL(at).href)
  const thrown = (errcode) => {
    const Raw = class { exec() { throw Object.assign(new Error("probe"), { code: "ERR_SQLITE_ERROR", errcode }) } prepare() { return this } close() {} }
    try { new (makeAdapter(Raw))("x").exec("x") } catch (e) { return e }
  }
  for (const code of [3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 17, 21, 22, 23]) assert.equal(meansDamage(thrown(code)), false, String(code))
  for (const code of [1, 11, 26]) assert.equal(meansDamage(thrown(code)), true, String(code))
})
