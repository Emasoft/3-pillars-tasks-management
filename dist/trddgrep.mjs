#!/usr/bin/env node
import{createRequire as __cr}from'module';const require=__cr(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/lib/pillar/stdio.ts
var stdio_exports = {};
__export(stdio_exports, {
  makeStdioPipeSafe: () => makeStdioPipeSafe
});
function makeStdioPipeSafe(tool) {
  if (armed) return;
  armed = true;
  const streams = [process.stdout, process.stderr];
  const seen = [void 0, void 0];
  streams.forEach((stream, i) => {
    ;
    stream._handle?.setBlocking?.(true);
    stream.on("error", (err) => {
      seen[i] = err;
      process.exit();
    });
  });
  process.on("exit", () => {
    const [outErr, errErr] = streams.map((s, i) => seen[i] ?? s.errored ?? void 0);
    if (outErr?.code === "EPIPE" || errErr?.code === "EPIPE") {
      process.exitCode = 141;
      return;
    }
    if (!outErr && !errErr) return;
    process.exitCode = 2;
    if (outErr && !errErr) process.stderr.write(`${tool}: could not run \u2014 stdout: ${outErr.message}
`);
  });
}
var armed;
var init_stdio = __esm({
  "src/lib/pillar/stdio.ts"() {
    armed = false;
  }
});

// src/lib/corpus-identity.ts
import fs from "fs";
import path from "path";
function corpusIdentity(corpusRoot) {
  const abs = path.resolve(corpusRoot);
  try {
    return fs.realpathSync(abs);
  } catch {
    return abs;
  }
}
var init_corpus_identity = __esm({
  "src/lib/corpus-identity.ts"() {
  }
});

// src/lib/pillar/user-design-root.ts
var user_design_root_exports = {};
__export(user_design_root_exports, {
  defaultUserDesignRoot: () => defaultUserDesignRoot,
  userDesignRoot: () => userDesignRoot
});
import fs2 from "fs";
import os from "os";
import path2 from "path";
function defaultUserDesignRoot(home = os.homedir()) {
  return path2.join(home, ".claude", "3-pillars", "design");
}
function userDesignRoot(env = process.env, home = os.homedir()) {
  const override2 = env.PILLARS_USER_DESIGN_DIR;
  if (override2) return path2.resolve(override2);
  const janitorDesign = path2.join(home, ".claude", "plugins", "data", "ai-maestro-janitor-ai-maestro-plugins", "design");
  if (fs2.existsSync(janitorDesign) && fs2.statSync(janitorDesign).isDirectory()) return janitorDesign;
  return defaultUserDesignRoot(home);
}
var init_user_design_root = __esm({
  "src/lib/pillar/user-design-root.ts"() {
  }
});

// src/lib/pillar/kinds.ts
var kinds_exports = {};
__export(kinds_exports, {
  DESIGN_DIRNAME: () => DESIGN_DIRNAME,
  PILLAR_KINDS: () => PILLAR_KINDS,
  PRRD_DOCUMENT_NAME: () => PRRD_DOCUMENT_NAME,
  PRRD_KIND: () => PRRD_KIND,
  PRRD_TIER_HEADING: () => PRRD_TIER_HEADING,
  SPEC_KIND: () => SPEC_KIND,
  TRDD_KIND: () => TRDD_KIND,
  TRDD_ZONES: () => TRDD_ZONES,
  corpusRootFor: () => corpusRootFor,
  defaultDesignDirFor: () => defaultDesignDirFor,
  projectDesignDirForLocal: () => projectDesignDirForLocal,
  scopeOfDesignDir: () => scopeOfDesignDir,
  splitTrddFilename: () => splitTrddFilename,
  trddIdFromFilename: () => trddIdFromFilename,
  trddSlugFromTitle: () => trddSlugFromTitle
});
import os2 from "os";
import path3 from "path";
function trddIdFromFilename(name) {
  const v2 = name.match(TRDD_V2_FILENAME_RE);
  if (v2) return v2[2].toUpperCase();
  const v1 = name.match(TRDD_V1_FILENAME_RE);
  return v1 ? v1[2].toUpperCase() : null;
}
function trddSlugFromTitle(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "untitled";
}
function splitTrddFilename(name) {
  const v2 = name.match(TRDD_V2_FILENAME_RE);
  if (v2) return { prefix: v2[1] + v2[2] + "-", slug: v2[3] };
  if (TRDD_V2_SHAPE_RE.test(name)) return null;
  const v1 = name.match(TRDD_V1_FILENAME_RE);
  if (v1) return { prefix: v1[1], slug: v1[3] };
  return null;
}
function defaultDesignDirFor(cwd = process.cwd()) {
  return path3.join(cwd, DESIGN_DIRNAME);
}
function corpusRootFor(designDir2, kind, scope = "project") {
  const base = scope === "local" ? path3.join(path3.dirname(designDir2), ".claude", "local", "design") : designDir2;
  return path3.join(base, kind.corpusSubdir);
}
function projectDesignDirForLocal(designDir2, env = process.env, home) {
  if (scopeOfDesignDir(designDir2, env, home) !== "local") return null;
  const local = path3.resolve(designDir2);
  const candidate = defaultDesignDirFor(path3.dirname(path3.dirname(path3.dirname(local))));
  return path3.resolve(corpusRootFor(candidate, TRDD_KIND, "local")) === local ? candidate : null;
}
function scopeOfDesignDir(designDir2, env = process.env, home) {
  const real = corpusIdentity(designDir2);
  const userRoots = [userDesignRoot(env, home), path3.join(home ?? os2.homedir(), ".claude", "3-pillars", "design")];
  const isUser = userRoots.some((root) => {
    const rel = path3.relative(corpusIdentity(root), real);
    return rel === "" || rel !== ".." && !rel.startsWith(".." + path3.sep) && !path3.isAbsolute(rel) && !rel.split(path3.sep).includes("design");
  });
  if (isUser) return "user";
  const segs = real.split(path3.sep);
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === ".claude" && segs[i + 1] === "local" && segs[i + 2] === "design") return "local";
    if (segs[i] === ".claude" && segs[i + 1] === "projects" && segs[i + 3] === "design") return "local";
  }
  return "project";
}
var TRDD_V2_STAMP, TRDD_V2_FILENAME_RE, TRDD_V2_SHAPE_RE, TRDD_V1_FILENAME_RE, TRDD_ZONES, TRDD_KIND, SPEC_DECLARATION_RE, SPEC_KIND, PRRD_DECLARATION_RE, PRRD_DOCUMENT_NAME, PRRD_TIER_HEADING, PRRD_KIND, PILLAR_KINDS, DESIGN_DIRNAME;
var init_kinds = __esm({
  "src/lib/pillar/kinds.ts"() {
    init_corpus_identity();
    init_user_design_root();
    TRDD_V2_STAMP = "TRDD-\\d{8}_\\d{6}[+-]\\d{4}-";
    TRDD_V2_FILENAME_RE = new RegExp(`^(${TRDD_V2_STAMP})([A-Za-z0-9]{8})-(.+)\\.md$`);
    TRDD_V2_SHAPE_RE = new RegExp(`^${TRDD_V2_STAMP}`);
    TRDD_V1_FILENAME_RE = /^(TRDD-([0-9a-f]{8})(?:-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?-)(.+)\.md$/i;
    TRDD_ZONES = ["proposals", "tasks", "archived"];
    TRDD_KIND = {
      name: "trdd",
      label: "TRDD",
      // The zone dirs sit directly under `design/`, so the corpus root IS the design dir.
      corpusSubdir: "",
      zones: TRDD_ZONES,
      isDocument: (n) => n.endsWith(".md") && trddIdFromFilename(n) !== null,
      source: { mode: "per-document", idFromFilename: trddIdFromFilename },
      normalizeId: (raw) => raw.trim().replace(/^TRDD-/i, "").toUpperCase(),
      citationRe: /\bTRDD-([A-Z0-9]{8})\b/g
    };
    SPEC_DECLARATION_RE = /^`([A-Z0-9]{2,}(?:-[A-Z0-9.]{1,10})+)`/;
    SPEC_KIND = {
      name: "spec",
      label: "spec",
      corpusSubdir: "specs",
      // Flat today. `proposals/` and `archived/` exist but are EMPTY (verified with
      // find(1) — an earlier glob-based count of mine said 65 and was meaningless).
      // They are listed so a spec that lands there is not silently invisible.
      zones: ["", "proposals", "archived"],
      isDocument: (n) => n.endsWith(".md") && n !== "README.md",
      source: {
        mode: "per-line",
        declarationRe: SPEC_DECLARATION_RE,
        idFromMatch: (m) => m[1].toUpperCase(),
        // The bold-named form `` `ID` **name** `` wins over a line-leading citation of the
        // same id; else first occurrence. See the RecordSource field's doc for the measured
        // cases that force exactly this rule.
        preferDeclaration: /^`[^`]+` \*\*/
      },
      normalizeId: (raw) => raw.trim().toUpperCase(),
      // NOT widened alongside the declaration grammar, deliberately: the generic all-caps
      // dashed shape as a PROSE-WIDE citation matcher would claim `UTF-8`-class tokens and
      // flood the DAG lint with unresolvable "citations". Widening this is TRDD-IG1MMYFA's
      // open tail — it needs its own before/after `yarn pillars:lint` diff, not a ride-along.
      citationRe: /\b([A-Z0-9]{2,4}-[A-Z]{2,8}-\d{2})\b/g
    };
    PRRD_DECLARATION_RE = /^\s*-\s+\*\*([GS])(\d+\.\d+)\*\*/;
    PRRD_DOCUMENT_NAME = "PRRD.md";
    PRRD_TIER_HEADING = {
      golden: "## \u{1F947} GOLDEN \u2014 set by the USER (immutable to any agent)",
      silver: "## \u{1F948} SILVER \u2014 revisable without USER approval"
    };
    PRRD_KIND = {
      name: "prrd",
      label: "PRRD",
      corpusSubdir: "requirements",
      zones: [""],
      isDocument: (n) => n === PRRD_DOCUMENT_NAME,
      source: {
        mode: "per-line",
        declarationRe: PRRD_DECLARATION_RE,
        // Keep the letter in the record id so a reader can see the tier; comparison
        // goes through normalizeId, which drops it.
        idFromMatch: (m) => `${m[1]}${m[2]}`
      },
      normalizeId: (raw) => raw.trim().replace(/^PRRD\s+/i, "").replace(/^[GS]/i, ""),
      citationRe: /\bPRRD\s+([GS]\d+(?:\.\d+)?)\b/g
    };
    PILLAR_KINDS = {
      trdd: TRDD_KIND,
      prrd: PRRD_KIND,
      spec: SPEC_KIND
    };
    DESIGN_DIRNAME = "design";
  }
});

// node_modules/kind-of/index.js
var require_kind_of = __commonJS({
  "node_modules/kind-of/index.js"(exports2, module2) {
    var toString = Object.prototype.toString;
    module2.exports = function kindOf(val) {
      if (val === void 0) return "undefined";
      if (val === null) return "null";
      var type = typeof val;
      if (type === "boolean") return "boolean";
      if (type === "string") return "string";
      if (type === "number") return "number";
      if (type === "symbol") return "symbol";
      if (type === "function") {
        return isGeneratorFn(val) ? "generatorfunction" : "function";
      }
      if (isArray(val)) return "array";
      if (isBuffer(val)) return "buffer";
      if (isArguments(val)) return "arguments";
      if (isDate(val)) return "date";
      if (isError(val)) return "error";
      if (isRegexp(val)) return "regexp";
      switch (ctorName(val)) {
        case "Symbol":
          return "symbol";
        case "Promise":
          return "promise";
        // Set, Map, WeakSet, WeakMap
        case "WeakMap":
          return "weakmap";
        case "WeakSet":
          return "weakset";
        case "Map":
          return "map";
        case "Set":
          return "set";
        // 8-bit typed arrays
        case "Int8Array":
          return "int8array";
        case "Uint8Array":
          return "uint8array";
        case "Uint8ClampedArray":
          return "uint8clampedarray";
        // 16-bit typed arrays
        case "Int16Array":
          return "int16array";
        case "Uint16Array":
          return "uint16array";
        // 32-bit typed arrays
        case "Int32Array":
          return "int32array";
        case "Uint32Array":
          return "uint32array";
        case "Float32Array":
          return "float32array";
        case "Float64Array":
          return "float64array";
      }
      if (isGeneratorObj(val)) {
        return "generator";
      }
      type = toString.call(val);
      switch (type) {
        case "[object Object]":
          return "object";
        // iterators
        case "[object Map Iterator]":
          return "mapiterator";
        case "[object Set Iterator]":
          return "setiterator";
        case "[object String Iterator]":
          return "stringiterator";
        case "[object Array Iterator]":
          return "arrayiterator";
      }
      return type.slice(8, -1).toLowerCase().replace(/\s/g, "");
    };
    function ctorName(val) {
      return typeof val.constructor === "function" ? val.constructor.name : null;
    }
    function isArray(val) {
      if (Array.isArray) return Array.isArray(val);
      return val instanceof Array;
    }
    function isError(val) {
      return val instanceof Error || typeof val.message === "string" && val.constructor && typeof val.constructor.stackTraceLimit === "number";
    }
    function isDate(val) {
      if (val instanceof Date) return true;
      return typeof val.toDateString === "function" && typeof val.getDate === "function" && typeof val.setDate === "function";
    }
    function isRegexp(val) {
      if (val instanceof RegExp) return true;
      return typeof val.flags === "string" && typeof val.ignoreCase === "boolean" && typeof val.multiline === "boolean" && typeof val.global === "boolean";
    }
    function isGeneratorFn(name, val) {
      return ctorName(name) === "GeneratorFunction";
    }
    function isGeneratorObj(val) {
      return typeof val.throw === "function" && typeof val.return === "function" && typeof val.next === "function";
    }
    function isArguments(val) {
      try {
        if (typeof val.length === "number" && typeof val.callee === "function") {
          return true;
        }
      } catch (err) {
        if (err.message.indexOf("callee") !== -1) {
          return true;
        }
      }
      return false;
    }
    function isBuffer(val) {
      if (val.constructor && typeof val.constructor.isBuffer === "function") {
        return val.constructor.isBuffer(val);
      }
      return false;
    }
  }
});

// node_modules/is-extendable/index.js
var require_is_extendable = __commonJS({
  "node_modules/is-extendable/index.js"(exports2, module2) {
    "use strict";
    module2.exports = function isExtendable(val) {
      return typeof val !== "undefined" && val !== null && (typeof val === "object" || typeof val === "function");
    };
  }
});

// node_modules/extend-shallow/index.js
var require_extend_shallow = __commonJS({
  "node_modules/extend-shallow/index.js"(exports2, module2) {
    "use strict";
    var isObject = require_is_extendable();
    module2.exports = function extend(o) {
      if (!isObject(o)) {
        o = {};
      }
      var len = arguments.length;
      for (var i = 1; i < len; i++) {
        var obj = arguments[i];
        if (isObject(obj)) {
          assign(o, obj);
        }
      }
      return o;
    };
    function assign(a, b) {
      for (var key in b) {
        if (hasOwn(b, key)) {
          a[key] = b[key];
        }
      }
    }
    function hasOwn(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key);
    }
  }
});

// node_modules/section-matter/index.js
var require_section_matter = __commonJS({
  "node_modules/section-matter/index.js"(exports2, module2) {
    "use strict";
    var typeOf = require_kind_of();
    var extend = require_extend_shallow();
    module2.exports = function(input, options2) {
      if (typeof options2 === "function") {
        options2 = { parse: options2 };
      }
      var file = toObject(input);
      var defaults = { section_delimiter: "---", parse: identity };
      var opts = extend({}, defaults, options2);
      var delim = opts.section_delimiter;
      var lines = file.content.split(/\r?\n/);
      var sections = null;
      var section = createSection();
      var content = [];
      var stack = [];
      function initSections(val) {
        file.content = val;
        sections = [];
        content = [];
      }
      function closeSection(val) {
        if (stack.length) {
          section.key = getKey(stack[0], delim);
          section.content = val;
          opts.parse(section, sections);
          sections.push(section);
          section = createSection();
          content = [];
          stack = [];
        }
      }
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        var len = stack.length;
        var ln = line.trim();
        if (isDelimiter(ln, delim)) {
          if (ln.length === 3 && i !== 0) {
            if (len === 0 || len === 2) {
              content.push(line);
              continue;
            }
            stack.push(ln);
            section.data = content.join("\n");
            content = [];
            continue;
          }
          if (sections === null) {
            initSections(content.join("\n"));
          }
          if (len === 2) {
            closeSection(content.join("\n"));
          }
          stack.push(ln);
          continue;
        }
        content.push(line);
      }
      if (sections === null) {
        initSections(content.join("\n"));
      } else {
        closeSection(content.join("\n"));
      }
      file.sections = sections;
      return file;
    };
    function isDelimiter(line, delim) {
      if (line.slice(0, delim.length) !== delim) {
        return false;
      }
      if (line.charAt(delim.length + 1) === delim.slice(-1)) {
        return false;
      }
      return true;
    }
    function toObject(input) {
      if (typeOf(input) !== "object") {
        input = { content: input };
      }
      if (typeof input.content !== "string" && !isBuffer(input.content)) {
        throw new TypeError("expected a buffer or string");
      }
      input.content = input.content.toString();
      input.sections = [];
      return input;
    }
    function getKey(val, delim) {
      return val ? val.slice(delim.length).trim() : "";
    }
    function createSection() {
      return { key: "", data: "", content: "" };
    }
    function identity(val) {
      return val;
    }
    function isBuffer(val) {
      if (val && val.constructor && typeof val.constructor.isBuffer === "function") {
        return val.constructor.isBuffer(val);
      }
      return false;
    }
  }
});

// node_modules/js-yaml/lib/js-yaml/common.js
var require_common = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/common.js"(exports2, module2) {
    "use strict";
    function isNothing(subject) {
      return typeof subject === "undefined" || subject === null;
    }
    function isObject(subject) {
      return typeof subject === "object" && subject !== null;
    }
    function toArray(sequence) {
      if (Array.isArray(sequence)) return sequence;
      else if (isNothing(sequence)) return [];
      return [sequence];
    }
    function extend(target, source) {
      var index, length, key, sourceKeys;
      if (source) {
        sourceKeys = Object.keys(source);
        for (index = 0, length = sourceKeys.length; index < length; index += 1) {
          key = sourceKeys[index];
          target[key] = source[key];
        }
      }
      return target;
    }
    function repeat(string, count) {
      var result = "", cycle;
      for (cycle = 0; cycle < count; cycle += 1) {
        result += string;
      }
      return result;
    }
    function isNegativeZero(number) {
      return number === 0 && Number.NEGATIVE_INFINITY === 1 / number;
    }
    module2.exports.isNothing = isNothing;
    module2.exports.isObject = isObject;
    module2.exports.toArray = toArray;
    module2.exports.repeat = repeat;
    module2.exports.isNegativeZero = isNegativeZero;
    module2.exports.extend = extend;
  }
});

// node_modules/js-yaml/lib/js-yaml/exception.js
var require_exception = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/exception.js"(exports2, module2) {
    "use strict";
    function YAMLException(reason, mark) {
      Error.call(this);
      this.name = "YAMLException";
      this.reason = reason;
      this.mark = mark;
      this.message = (this.reason || "(unknown reason)") + (this.mark ? " " + this.mark.toString() : "");
      if (Error.captureStackTrace) {
        Error.captureStackTrace(this, this.constructor);
      } else {
        this.stack = new Error().stack || "";
      }
    }
    YAMLException.prototype = Object.create(Error.prototype);
    YAMLException.prototype.constructor = YAMLException;
    YAMLException.prototype.toString = function toString(compact) {
      var result = this.name + ": ";
      result += this.reason || "(unknown reason)";
      if (!compact && this.mark) {
        result += " " + this.mark.toString();
      }
      return result;
    };
    module2.exports = YAMLException;
  }
});

// node_modules/js-yaml/lib/js-yaml/mark.js
var require_mark = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/mark.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    function Mark(name, buffer, position, line, column) {
      this.name = name;
      this.buffer = buffer;
      this.position = position;
      this.line = line;
      this.column = column;
    }
    Mark.prototype.getSnippet = function getSnippet(indent, maxLength) {
      var head, start, tail, end, snippet;
      if (!this.buffer) return null;
      indent = indent || 4;
      maxLength = maxLength || 75;
      head = "";
      start = this.position;
      while (start > 0 && "\0\r\n\x85\u2028\u2029".indexOf(this.buffer.charAt(start - 1)) === -1) {
        start -= 1;
        if (this.position - start > maxLength / 2 - 1) {
          head = " ... ";
          start += 5;
          break;
        }
      }
      tail = "";
      end = this.position;
      while (end < this.buffer.length && "\0\r\n\x85\u2028\u2029".indexOf(this.buffer.charAt(end)) === -1) {
        end += 1;
        if (end - this.position > maxLength / 2 - 1) {
          tail = " ... ";
          end -= 5;
          break;
        }
      }
      snippet = this.buffer.slice(start, end);
      return common.repeat(" ", indent) + head + snippet + tail + "\n" + common.repeat(" ", indent + this.position - start + head.length) + "^";
    };
    Mark.prototype.toString = function toString(compact) {
      var snippet, where = "";
      if (this.name) {
        where += 'in "' + this.name + '" ';
      }
      where += "at line " + (this.line + 1) + ", column " + (this.column + 1);
      if (!compact) {
        snippet = this.getSnippet();
        if (snippet) {
          where += ":\n" + snippet;
        }
      }
      return where;
    };
    module2.exports = Mark;
  }
});

// node_modules/js-yaml/lib/js-yaml/type.js
var require_type = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type.js"(exports2, module2) {
    "use strict";
    var YAMLException = require_exception();
    var TYPE_CONSTRUCTOR_OPTIONS = [
      "kind",
      "resolve",
      "construct",
      "instanceOf",
      "predicate",
      "represent",
      "defaultStyle",
      "styleAliases"
    ];
    var YAML_NODE_KINDS = [
      "scalar",
      "sequence",
      "mapping"
    ];
    function compileStyleAliases(map) {
      var result = {};
      if (map !== null) {
        Object.keys(map).forEach(function(style) {
          map[style].forEach(function(alias) {
            result[String(alias)] = style;
          });
        });
      }
      return result;
    }
    function Type(tag, options2) {
      options2 = options2 || {};
      Object.keys(options2).forEach(function(name) {
        if (TYPE_CONSTRUCTOR_OPTIONS.indexOf(name) === -1) {
          throw new YAMLException('Unknown option "' + name + '" is met in definition of "' + tag + '" YAML type.');
        }
      });
      this.tag = tag;
      this.kind = options2["kind"] || null;
      this.resolve = options2["resolve"] || function() {
        return true;
      };
      this.construct = options2["construct"] || function(data) {
        return data;
      };
      this.instanceOf = options2["instanceOf"] || null;
      this.predicate = options2["predicate"] || null;
      this.represent = options2["represent"] || null;
      this.defaultStyle = options2["defaultStyle"] || null;
      this.styleAliases = compileStyleAliases(options2["styleAliases"] || null);
      if (YAML_NODE_KINDS.indexOf(this.kind) === -1) {
        throw new YAMLException('Unknown kind "' + this.kind + '" is specified for "' + tag + '" YAML type.');
      }
    }
    module2.exports = Type;
  }
});

// node_modules/js-yaml/lib/js-yaml/schema.js
var require_schema = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    var YAMLException = require_exception();
    var Type = require_type();
    function compileList(schema, name, result) {
      var exclude = [];
      schema.include.forEach(function(includedSchema) {
        result = compileList(includedSchema, name, result);
      });
      schema[name].forEach(function(currentType) {
        result.forEach(function(previousType, previousIndex) {
          if (previousType.tag === currentType.tag && previousType.kind === currentType.kind) {
            exclude.push(previousIndex);
          }
        });
        result.push(currentType);
      });
      return result.filter(function(type, index) {
        return exclude.indexOf(index) === -1;
      });
    }
    function compileMap() {
      var result = {
        scalar: {},
        sequence: {},
        mapping: {},
        fallback: {}
      }, index, length;
      function collectType(type) {
        result[type.kind][type.tag] = result["fallback"][type.tag] = type;
      }
      for (index = 0, length = arguments.length; index < length; index += 1) {
        arguments[index].forEach(collectType);
      }
      return result;
    }
    function Schema(definition) {
      this.include = definition.include || [];
      this.implicit = definition.implicit || [];
      this.explicit = definition.explicit || [];
      this.implicit.forEach(function(type) {
        if (type.loadKind && type.loadKind !== "scalar") {
          throw new YAMLException("There is a non-scalar type in the implicit list of a schema. Implicit resolving of such types is not supported.");
        }
      });
      this.compiledImplicit = compileList(this, "implicit", []);
      this.compiledExplicit = compileList(this, "explicit", []);
      this.compiledTypeMap = compileMap(this.compiledImplicit, this.compiledExplicit);
    }
    Schema.DEFAULT = null;
    Schema.create = function createSchema() {
      var schemas, types;
      switch (arguments.length) {
        case 1:
          schemas = Schema.DEFAULT;
          types = arguments[0];
          break;
        case 2:
          schemas = arguments[0];
          types = arguments[1];
          break;
        default:
          throw new YAMLException("Wrong number of arguments for Schema.create function");
      }
      schemas = common.toArray(schemas);
      types = common.toArray(types);
      if (!schemas.every(function(schema) {
        return schema instanceof Schema;
      })) {
        throw new YAMLException("Specified list of super schemas (or a single Schema object) contains a non-Schema object.");
      }
      if (!types.every(function(type) {
        return type instanceof Type;
      })) {
        throw new YAMLException("Specified list of YAML types (or a single Type object) contains a non-Type object.");
      }
      return new Schema({
        include: schemas,
        explicit: types
      });
    };
    module2.exports = Schema;
  }
});

// node_modules/js-yaml/lib/js-yaml/type/str.js
var require_str = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/str.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    module2.exports = new Type("tag:yaml.org,2002:str", {
      kind: "scalar",
      construct: function(data) {
        return data !== null ? data : "";
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/seq.js
var require_seq = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/seq.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    module2.exports = new Type("tag:yaml.org,2002:seq", {
      kind: "sequence",
      construct: function(data) {
        return data !== null ? data : [];
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/map.js
var require_map = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/map.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    module2.exports = new Type("tag:yaml.org,2002:map", {
      kind: "mapping",
      construct: function(data) {
        return data !== null ? data : {};
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/failsafe.js
var require_failsafe = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/failsafe.js"(exports2, module2) {
    "use strict";
    var Schema = require_schema();
    module2.exports = new Schema({
      explicit: [
        require_str(),
        require_seq(),
        require_map()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/null.js
var require_null = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/null.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    function resolveYamlNull(data) {
      if (data === null) return true;
      var max = data.length;
      return max === 1 && data === "~" || max === 4 && (data === "null" || data === "Null" || data === "NULL");
    }
    function constructYamlNull() {
      return null;
    }
    function isNull(object) {
      return object === null;
    }
    module2.exports = new Type("tag:yaml.org,2002:null", {
      kind: "scalar",
      resolve: resolveYamlNull,
      construct: constructYamlNull,
      predicate: isNull,
      represent: {
        canonical: function() {
          return "~";
        },
        lowercase: function() {
          return "null";
        },
        uppercase: function() {
          return "NULL";
        },
        camelcase: function() {
          return "Null";
        }
      },
      defaultStyle: "lowercase"
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/bool.js
var require_bool = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/bool.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    function resolveYamlBoolean(data) {
      if (data === null) return false;
      var max = data.length;
      return max === 4 && (data === "true" || data === "True" || data === "TRUE") || max === 5 && (data === "false" || data === "False" || data === "FALSE");
    }
    function constructYamlBoolean(data) {
      return data === "true" || data === "True" || data === "TRUE";
    }
    function isBoolean(object) {
      return Object.prototype.toString.call(object) === "[object Boolean]";
    }
    module2.exports = new Type("tag:yaml.org,2002:bool", {
      kind: "scalar",
      resolve: resolveYamlBoolean,
      construct: constructYamlBoolean,
      predicate: isBoolean,
      represent: {
        lowercase: function(object) {
          return object ? "true" : "false";
        },
        uppercase: function(object) {
          return object ? "TRUE" : "FALSE";
        },
        camelcase: function(object) {
          return object ? "True" : "False";
        }
      },
      defaultStyle: "lowercase"
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/int.js
var require_int = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/int.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    var Type = require_type();
    function isHexCode(c) {
      return 48 <= c && c <= 57 || 65 <= c && c <= 70 || 97 <= c && c <= 102;
    }
    function isOctCode(c) {
      return 48 <= c && c <= 55;
    }
    function isDecCode(c) {
      return 48 <= c && c <= 57;
    }
    function resolveYamlInteger(data) {
      if (data === null) return false;
      var max = data.length, index = 0, hasDigits = false, ch;
      if (!max) return false;
      ch = data[index];
      if (ch === "-" || ch === "+") {
        ch = data[++index];
      }
      if (ch === "0") {
        if (index + 1 === max) return true;
        ch = data[++index];
        if (ch === "b") {
          index++;
          for (; index < max; index++) {
            ch = data[index];
            if (ch === "_") continue;
            if (ch !== "0" && ch !== "1") return false;
            hasDigits = true;
          }
          return hasDigits && ch !== "_";
        }
        if (ch === "x") {
          index++;
          for (; index < max; index++) {
            ch = data[index];
            if (ch === "_") continue;
            if (!isHexCode(data.charCodeAt(index))) return false;
            hasDigits = true;
          }
          return hasDigits && ch !== "_";
        }
        for (; index < max; index++) {
          ch = data[index];
          if (ch === "_") continue;
          if (!isOctCode(data.charCodeAt(index))) return false;
          hasDigits = true;
        }
        return hasDigits && ch !== "_";
      }
      if (ch === "_") return false;
      for (; index < max; index++) {
        ch = data[index];
        if (ch === "_") continue;
        if (ch === ":") break;
        if (!isDecCode(data.charCodeAt(index))) {
          return false;
        }
        hasDigits = true;
      }
      if (!hasDigits || ch === "_") return false;
      if (ch !== ":") return true;
      return /^(:[0-5]?[0-9])+$/.test(data.slice(index));
    }
    function constructYamlInteger(data) {
      var value = data, sign = 1, ch, base, digits = [];
      if (value.indexOf("_") !== -1) {
        value = value.replace(/_/g, "");
      }
      ch = value[0];
      if (ch === "-" || ch === "+") {
        if (ch === "-") sign = -1;
        value = value.slice(1);
        ch = value[0];
      }
      if (value === "0") return 0;
      if (ch === "0") {
        if (value[1] === "b") return sign * parseInt(value.slice(2), 2);
        if (value[1] === "x") return sign * parseInt(value, 16);
        return sign * parseInt(value, 8);
      }
      if (value.indexOf(":") !== -1) {
        value.split(":").forEach(function(v) {
          digits.unshift(parseInt(v, 10));
        });
        value = 0;
        base = 1;
        digits.forEach(function(d) {
          value += d * base;
          base *= 60;
        });
        return sign * value;
      }
      return sign * parseInt(value, 10);
    }
    function isInteger(object) {
      return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 === 0 && !common.isNegativeZero(object));
    }
    module2.exports = new Type("tag:yaml.org,2002:int", {
      kind: "scalar",
      resolve: resolveYamlInteger,
      construct: constructYamlInteger,
      predicate: isInteger,
      represent: {
        binary: function(obj) {
          return obj >= 0 ? "0b" + obj.toString(2) : "-0b" + obj.toString(2).slice(1);
        },
        octal: function(obj) {
          return obj >= 0 ? "0" + obj.toString(8) : "-0" + obj.toString(8).slice(1);
        },
        decimal: function(obj) {
          return obj.toString(10);
        },
        /* eslint-disable max-len */
        hexadecimal: function(obj) {
          return obj >= 0 ? "0x" + obj.toString(16).toUpperCase() : "-0x" + obj.toString(16).toUpperCase().slice(1);
        }
      },
      defaultStyle: "decimal",
      styleAliases: {
        binary: [2, "bin"],
        octal: [8, "oct"],
        decimal: [10, "dec"],
        hexadecimal: [16, "hex"]
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/float.js
var require_float = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/float.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    var Type = require_type();
    var YAML_FLOAT_PATTERN = new RegExp(
      // 2.5e4, 2.5 and integers
      "^(?:[-+]?(?:0|[1-9][0-9_]*)(?:\\.[0-9_]*)?(?:[eE][-+]?[0-9]+)?|\\.[0-9_]+(?:[eE][-+]?[0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$"
    );
    function resolveYamlFloat(data) {
      if (data === null) return false;
      if (!YAML_FLOAT_PATTERN.test(data) || // Quick hack to not allow integers end with `_`
      // Probably should update regexp & check speed
      data[data.length - 1] === "_") {
        return false;
      }
      return true;
    }
    function constructYamlFloat(data) {
      var value, sign, base, digits;
      value = data.replace(/_/g, "").toLowerCase();
      sign = value[0] === "-" ? -1 : 1;
      digits = [];
      if ("+-".indexOf(value[0]) >= 0) {
        value = value.slice(1);
      }
      if (value === ".inf") {
        return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
      } else if (value === ".nan") {
        return NaN;
      } else if (value.indexOf(":") >= 0) {
        value.split(":").forEach(function(v) {
          digits.unshift(parseFloat(v, 10));
        });
        value = 0;
        base = 1;
        digits.forEach(function(d) {
          value += d * base;
          base *= 60;
        });
        return sign * value;
      }
      return sign * parseFloat(value, 10);
    }
    var SCIENTIFIC_WITHOUT_DOT = /^[-+]?[0-9]+e/;
    function representYamlFloat(object, style) {
      var res;
      if (isNaN(object)) {
        switch (style) {
          case "lowercase":
            return ".nan";
          case "uppercase":
            return ".NAN";
          case "camelcase":
            return ".NaN";
        }
      } else if (Number.POSITIVE_INFINITY === object) {
        switch (style) {
          case "lowercase":
            return ".inf";
          case "uppercase":
            return ".INF";
          case "camelcase":
            return ".Inf";
        }
      } else if (Number.NEGATIVE_INFINITY === object) {
        switch (style) {
          case "lowercase":
            return "-.inf";
          case "uppercase":
            return "-.INF";
          case "camelcase":
            return "-.Inf";
        }
      } else if (common.isNegativeZero(object)) {
        return "-0.0";
      }
      res = object.toString(10);
      return SCIENTIFIC_WITHOUT_DOT.test(res) ? res.replace("e", ".e") : res;
    }
    function isFloat(object) {
      return Object.prototype.toString.call(object) === "[object Number]" && (object % 1 !== 0 || common.isNegativeZero(object));
    }
    module2.exports = new Type("tag:yaml.org,2002:float", {
      kind: "scalar",
      resolve: resolveYamlFloat,
      construct: constructYamlFloat,
      predicate: isFloat,
      represent: representYamlFloat,
      defaultStyle: "lowercase"
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/json.js
var require_json = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/json.js"(exports2, module2) {
    "use strict";
    var Schema = require_schema();
    module2.exports = new Schema({
      include: [
        require_failsafe()
      ],
      implicit: [
        require_null(),
        require_bool(),
        require_int(),
        require_float()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/core.js
var require_core = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/core.js"(exports2, module2) {
    "use strict";
    var Schema = require_schema();
    module2.exports = new Schema({
      include: [
        require_json()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/timestamp.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    var YAML_DATE_REGEXP = new RegExp(
      "^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$"
    );
    var YAML_TIMESTAMP_REGEXP = new RegExp(
      "^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$"
    );
    function resolveYamlTimestamp(data) {
      if (data === null) return false;
      if (YAML_DATE_REGEXP.exec(data) !== null) return true;
      if (YAML_TIMESTAMP_REGEXP.exec(data) !== null) return true;
      return false;
    }
    function constructYamlTimestamp(data) {
      var match, year, month, day, hour, minute, second, fraction = 0, delta = null, tz_hour, tz_minute, date;
      match = YAML_DATE_REGEXP.exec(data);
      if (match === null) match = YAML_TIMESTAMP_REGEXP.exec(data);
      if (match === null) throw new Error("Date resolve error");
      year = +match[1];
      month = +match[2] - 1;
      day = +match[3];
      if (!match[4]) {
        return new Date(Date.UTC(year, month, day));
      }
      hour = +match[4];
      minute = +match[5];
      second = +match[6];
      if (match[7]) {
        fraction = match[7].slice(0, 3);
        while (fraction.length < 3) {
          fraction += "0";
        }
        fraction = +fraction;
      }
      if (match[9]) {
        tz_hour = +match[10];
        tz_minute = +(match[11] || 0);
        delta = (tz_hour * 60 + tz_minute) * 6e4;
        if (match[9] === "-") delta = -delta;
      }
      date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
      if (delta) date.setTime(date.getTime() - delta);
      return date;
    }
    function representYamlTimestamp(object) {
      return object.toISOString();
    }
    module2.exports = new Type("tag:yaml.org,2002:timestamp", {
      kind: "scalar",
      resolve: resolveYamlTimestamp,
      construct: constructYamlTimestamp,
      instanceOf: Date,
      represent: representYamlTimestamp
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/merge.js
var require_merge = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/merge.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    function resolveYamlMerge(data) {
      return data === "<<" || data === null;
    }
    module2.exports = new Type("tag:yaml.org,2002:merge", {
      kind: "scalar",
      resolve: resolveYamlMerge
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/binary.js
var require_binary = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/binary.js"(exports2, module2) {
    "use strict";
    var NodeBuffer;
    try {
      _require = __require;
      NodeBuffer = _require("buffer").Buffer;
    } catch (__) {
    }
    var _require;
    var Type = require_type();
    var BASE64_MAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\n\r";
    function resolveYamlBinary(data) {
      if (data === null) return false;
      var code, idx, bitlen = 0, max = data.length, map = BASE64_MAP;
      for (idx = 0; idx < max; idx++) {
        code = map.indexOf(data.charAt(idx));
        if (code > 64) continue;
        if (code < 0) return false;
        bitlen += 6;
      }
      return bitlen % 8 === 0;
    }
    function constructYamlBinary(data) {
      var idx, tailbits, input = data.replace(/[\r\n=]/g, ""), max = input.length, map = BASE64_MAP, bits = 0, result = [];
      for (idx = 0; idx < max; idx++) {
        if (idx % 4 === 0 && idx) {
          result.push(bits >> 16 & 255);
          result.push(bits >> 8 & 255);
          result.push(bits & 255);
        }
        bits = bits << 6 | map.indexOf(input.charAt(idx));
      }
      tailbits = max % 4 * 6;
      if (tailbits === 0) {
        result.push(bits >> 16 & 255);
        result.push(bits >> 8 & 255);
        result.push(bits & 255);
      } else if (tailbits === 18) {
        result.push(bits >> 10 & 255);
        result.push(bits >> 2 & 255);
      } else if (tailbits === 12) {
        result.push(bits >> 4 & 255);
      }
      if (NodeBuffer) {
        return NodeBuffer.from ? NodeBuffer.from(result) : new NodeBuffer(result);
      }
      return result;
    }
    function representYamlBinary(object) {
      var result = "", bits = 0, idx, tail, max = object.length, map = BASE64_MAP;
      for (idx = 0; idx < max; idx++) {
        if (idx % 3 === 0 && idx) {
          result += map[bits >> 18 & 63];
          result += map[bits >> 12 & 63];
          result += map[bits >> 6 & 63];
          result += map[bits & 63];
        }
        bits = (bits << 8) + object[idx];
      }
      tail = max % 3;
      if (tail === 0) {
        result += map[bits >> 18 & 63];
        result += map[bits >> 12 & 63];
        result += map[bits >> 6 & 63];
        result += map[bits & 63];
      } else if (tail === 2) {
        result += map[bits >> 10 & 63];
        result += map[bits >> 4 & 63];
        result += map[bits << 2 & 63];
        result += map[64];
      } else if (tail === 1) {
        result += map[bits >> 2 & 63];
        result += map[bits << 4 & 63];
        result += map[64];
        result += map[64];
      }
      return result;
    }
    function isBinary(object) {
      return NodeBuffer && NodeBuffer.isBuffer(object);
    }
    module2.exports = new Type("tag:yaml.org,2002:binary", {
      kind: "scalar",
      resolve: resolveYamlBinary,
      construct: constructYamlBinary,
      predicate: isBinary,
      represent: representYamlBinary
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/omap.js
var require_omap = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/omap.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    var _hasOwnProperty = Object.prototype.hasOwnProperty;
    var _toString = Object.prototype.toString;
    function resolveYamlOmap(data) {
      if (data === null) return true;
      var objectKeys = {}, index, length, pair, pairKey, pairHasKey, object = data;
      for (index = 0, length = object.length; index < length; index += 1) {
        pair = object[index];
        pairHasKey = false;
        if (_toString.call(pair) !== "[object Object]") return false;
        for (pairKey in pair) {
          if (_hasOwnProperty.call(pair, pairKey)) {
            if (!pairHasKey) pairHasKey = true;
            else return false;
          }
        }
        if (!pairHasKey) return false;
        if (_hasOwnProperty.call(objectKeys, pairKey)) return false;
        Object.defineProperty(objectKeys, pairKey, { value: true });
      }
      return true;
    }
    function constructYamlOmap(data) {
      return data !== null ? data : [];
    }
    module2.exports = new Type("tag:yaml.org,2002:omap", {
      kind: "sequence",
      resolve: resolveYamlOmap,
      construct: constructYamlOmap
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/pairs.js
var require_pairs = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/pairs.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    var _toString = Object.prototype.toString;
    function resolveYamlPairs(data) {
      if (data === null) return true;
      var index, length, pair, keys, result, object = data;
      result = new Array(object.length);
      for (index = 0, length = object.length; index < length; index += 1) {
        pair = object[index];
        if (_toString.call(pair) !== "[object Object]") return false;
        keys = Object.keys(pair);
        if (keys.length !== 1) return false;
        result[index] = [keys[0], pair[keys[0]]];
      }
      return true;
    }
    function constructYamlPairs(data) {
      if (data === null) return [];
      var index, length, pair, keys, result, object = data;
      result = new Array(object.length);
      for (index = 0, length = object.length; index < length; index += 1) {
        pair = object[index];
        keys = Object.keys(pair);
        result[index] = [keys[0], pair[keys[0]]];
      }
      return result;
    }
    module2.exports = new Type("tag:yaml.org,2002:pairs", {
      kind: "sequence",
      resolve: resolveYamlPairs,
      construct: constructYamlPairs
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/set.js
var require_set = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/set.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    var _hasOwnProperty = Object.prototype.hasOwnProperty;
    function resolveYamlSet(data) {
      if (data === null) return true;
      var key, object = data;
      for (key in object) {
        if (_hasOwnProperty.call(object, key)) {
          if (object[key] !== null) return false;
        }
      }
      return true;
    }
    function constructYamlSet(data) {
      return data !== null ? data : {};
    }
    module2.exports = new Type("tag:yaml.org,2002:set", {
      kind: "mapping",
      resolve: resolveYamlSet,
      construct: constructYamlSet
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/default_safe.js
var require_default_safe = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/default_safe.js"(exports2, module2) {
    "use strict";
    var Schema = require_schema();
    module2.exports = new Schema({
      include: [
        require_core()
      ],
      implicit: [
        require_timestamp(),
        require_merge()
      ],
      explicit: [
        require_binary(),
        require_omap(),
        require_pairs(),
        require_set()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/js/undefined.js
var require_undefined = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/js/undefined.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    function resolveJavascriptUndefined() {
      return true;
    }
    function constructJavascriptUndefined() {
      return void 0;
    }
    function representJavascriptUndefined() {
      return "";
    }
    function isUndefined(object) {
      return typeof object === "undefined";
    }
    module2.exports = new Type("tag:yaml.org,2002:js/undefined", {
      kind: "scalar",
      resolve: resolveJavascriptUndefined,
      construct: constructJavascriptUndefined,
      predicate: isUndefined,
      represent: representJavascriptUndefined
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/js/regexp.js
var require_regexp = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/js/regexp.js"(exports2, module2) {
    "use strict";
    var Type = require_type();
    function resolveJavascriptRegExp(data) {
      if (data === null) return false;
      if (data.length === 0) return false;
      var regexp = data, tail = /\/([gim]*)$/.exec(data), modifiers = "";
      if (regexp[0] === "/") {
        if (tail) modifiers = tail[1];
        if (modifiers.length > 3) return false;
        if (regexp[regexp.length - modifiers.length - 1] !== "/") return false;
      }
      return true;
    }
    function constructJavascriptRegExp(data) {
      var regexp = data, tail = /\/([gim]*)$/.exec(data), modifiers = "";
      if (regexp[0] === "/") {
        if (tail) modifiers = tail[1];
        regexp = regexp.slice(1, regexp.length - modifiers.length - 1);
      }
      return new RegExp(regexp, modifiers);
    }
    function representJavascriptRegExp(object) {
      var result = "/" + object.source + "/";
      if (object.global) result += "g";
      if (object.multiline) result += "m";
      if (object.ignoreCase) result += "i";
      return result;
    }
    function isRegExp(object) {
      return Object.prototype.toString.call(object) === "[object RegExp]";
    }
    module2.exports = new Type("tag:yaml.org,2002:js/regexp", {
      kind: "scalar",
      resolve: resolveJavascriptRegExp,
      construct: constructJavascriptRegExp,
      predicate: isRegExp,
      represent: representJavascriptRegExp
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/js/function.js
var require_function = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/js/function.js"(exports2, module2) {
    "use strict";
    var esprima;
    try {
      _require = __require;
      esprima = _require("esprima");
    } catch (_) {
      if (typeof window !== "undefined") esprima = window.esprima;
    }
    var _require;
    var Type = require_type();
    function resolveJavascriptFunction(data) {
      if (data === null) return false;
      try {
        var source = "(" + data + ")", ast = esprima.parse(source, { range: true });
        if (ast.type !== "Program" || ast.body.length !== 1 || ast.body[0].type !== "ExpressionStatement" || ast.body[0].expression.type !== "ArrowFunctionExpression" && ast.body[0].expression.type !== "FunctionExpression") {
          return false;
        }
        return true;
      } catch (err) {
        return false;
      }
    }
    function constructJavascriptFunction(data) {
      var source = "(" + data + ")", ast = esprima.parse(source, { range: true }), params = [], body;
      if (ast.type !== "Program" || ast.body.length !== 1 || ast.body[0].type !== "ExpressionStatement" || ast.body[0].expression.type !== "ArrowFunctionExpression" && ast.body[0].expression.type !== "FunctionExpression") {
        throw new Error("Failed to resolve function");
      }
      ast.body[0].expression.params.forEach(function(param) {
        params.push(param.name);
      });
      body = ast.body[0].expression.body.range;
      if (ast.body[0].expression.body.type === "BlockStatement") {
        return new Function(params, source.slice(body[0] + 1, body[1] - 1));
      }
      return new Function(params, "return " + source.slice(body[0], body[1]));
    }
    function representJavascriptFunction(object) {
      return object.toString();
    }
    function isFunction(object) {
      return Object.prototype.toString.call(object) === "[object Function]";
    }
    module2.exports = new Type("tag:yaml.org,2002:js/function", {
      kind: "scalar",
      resolve: resolveJavascriptFunction,
      construct: constructJavascriptFunction,
      predicate: isFunction,
      represent: representJavascriptFunction
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/default_full.js
var require_default_full = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/default_full.js"(exports2, module2) {
    "use strict";
    var Schema = require_schema();
    module2.exports = Schema.DEFAULT = new Schema({
      include: [
        require_default_safe()
      ],
      explicit: [
        require_undefined(),
        require_regexp(),
        require_function()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/loader.js
var require_loader = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/loader.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    var YAMLException = require_exception();
    var Mark = require_mark();
    var DEFAULT_SAFE_SCHEMA = require_default_safe();
    var DEFAULT_FULL_SCHEMA = require_default_full();
    var _hasOwnProperty = Object.prototype.hasOwnProperty;
    var CONTEXT_FLOW_IN = 1;
    var CONTEXT_FLOW_OUT = 2;
    var CONTEXT_BLOCK_IN = 3;
    var CONTEXT_BLOCK_OUT = 4;
    var CHOMPING_CLIP = 1;
    var CHOMPING_STRIP = 2;
    var CHOMPING_KEEP = 3;
    var PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
    var PATTERN_NON_ASCII_LINE_BREAKS = /[\x85\u2028\u2029]/;
    var PATTERN_FLOW_INDICATORS = /[,\[\]\{\}]/;
    var PATTERN_TAG_HANDLE = /^(?:!|!!|![a-z\-]+!)$/i;
    var PATTERN_TAG_URI = /^(?:!|[^,\[\]\{\}])(?:%[0-9a-f]{2}|[0-9a-z\-#;\/\?:@&=\+\$,_\.!~\*'\(\)\[\]])*$/i;
    function _class(obj) {
      return Object.prototype.toString.call(obj);
    }
    function is_EOL(c) {
      return c === 10 || c === 13;
    }
    function is_WHITE_SPACE(c) {
      return c === 9 || c === 32;
    }
    function is_WS_OR_EOL(c) {
      return c === 9 || c === 32 || c === 10 || c === 13;
    }
    function is_FLOW_INDICATOR(c) {
      return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
    }
    function fromHexCode(c) {
      var lc;
      if (48 <= c && c <= 57) {
        return c - 48;
      }
      lc = c | 32;
      if (97 <= lc && lc <= 102) {
        return lc - 97 + 10;
      }
      return -1;
    }
    function escapedHexLen(c) {
      if (c === 120) {
        return 2;
      }
      if (c === 117) {
        return 4;
      }
      if (c === 85) {
        return 8;
      }
      return 0;
    }
    function fromDecimalCode(c) {
      if (48 <= c && c <= 57) {
        return c - 48;
      }
      return -1;
    }
    function simpleEscapeSequence(c) {
      return c === 48 ? "\0" : c === 97 ? "\x07" : c === 98 ? "\b" : c === 116 ? "	" : c === 9 ? "	" : c === 110 ? "\n" : c === 118 ? "\v" : c === 102 ? "\f" : c === 114 ? "\r" : c === 101 ? "\x1B" : c === 32 ? " " : c === 34 ? '"' : c === 47 ? "/" : c === 92 ? "\\" : c === 78 ? "\x85" : c === 95 ? "\xA0" : c === 76 ? "\u2028" : c === 80 ? "\u2029" : "";
    }
    function charFromCodepoint(c) {
      if (c <= 65535) {
        return String.fromCharCode(c);
      }
      return String.fromCharCode(
        (c - 65536 >> 10) + 55296,
        (c - 65536 & 1023) + 56320
      );
    }
    function setProperty(object, key, value) {
      if (key === "__proto__") {
        Object.defineProperty(object, key, {
          configurable: true,
          enumerable: true,
          writable: true,
          value
        });
      } else {
        object[key] = value;
      }
    }
    var simpleEscapeCheck = new Array(256);
    var simpleEscapeMap = new Array(256);
    for (i = 0; i < 256; i++) {
      simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
      simpleEscapeMap[i] = simpleEscapeSequence(i);
    }
    var i;
    function State(input, options2) {
      this.input = input;
      this.filename = options2["filename"] || null;
      this.schema = options2["schema"] || DEFAULT_FULL_SCHEMA;
      this.onWarning = options2["onWarning"] || null;
      this.legacy = options2["legacy"] || false;
      this.json = options2["json"] || false;
      this.listener = options2["listener"] || null;
      this.maxTotalMergeKeys = typeof options2["maxTotalMergeKeys"] === "number" ? options2["maxTotalMergeKeys"] : 1e4;
      this.implicitTypes = this.schema.compiledImplicit;
      this.typeMap = this.schema.compiledTypeMap;
      this.length = input.length;
      this.position = 0;
      this.line = 0;
      this.lineStart = 0;
      this.lineIndent = 0;
      this.totalMergeKeys = 0;
      this.documents = [];
    }
    function generateError(state, message) {
      return new YAMLException(
        message,
        new Mark(state.filename, state.input, state.position, state.line, state.position - state.lineStart)
      );
    }
    function throwError(state, message) {
      throw generateError(state, message);
    }
    function throwWarning(state, message) {
      if (state.onWarning) {
        state.onWarning.call(null, generateError(state, message));
      }
    }
    var directiveHandlers = {
      YAML: function handleYamlDirective(state, name, args) {
        var match, major, minor;
        if (state.version !== null) {
          throwError(state, "duplication of %YAML directive");
        }
        if (args.length !== 1) {
          throwError(state, "YAML directive accepts exactly one argument");
        }
        match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
        if (match === null) {
          throwError(state, "ill-formed argument of the YAML directive");
        }
        major = parseInt(match[1], 10);
        minor = parseInt(match[2], 10);
        if (major !== 1) {
          throwError(state, "unacceptable YAML version of the document");
        }
        state.version = args[0];
        state.checkLineBreaks = minor < 2;
        if (minor !== 1 && minor !== 2) {
          throwWarning(state, "unsupported YAML version of the document");
        }
      },
      TAG: function handleTagDirective(state, name, args) {
        var handle, prefix;
        if (args.length !== 2) {
          throwError(state, "TAG directive accepts exactly two arguments");
        }
        handle = args[0];
        prefix = args[1];
        if (!PATTERN_TAG_HANDLE.test(handle)) {
          throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
        }
        if (_hasOwnProperty.call(state.tagMap, handle)) {
          throwError(state, 'there is a previously declared suffix for "' + handle + '" tag handle');
        }
        if (!PATTERN_TAG_URI.test(prefix)) {
          throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
        }
        state.tagMap[handle] = prefix;
      }
    };
    function captureSegment(state, start, end, checkJson) {
      var _position, _length, _character, _result;
      if (start < end) {
        _result = state.input.slice(start, end);
        if (checkJson) {
          for (_position = 0, _length = _result.length; _position < _length; _position += 1) {
            _character = _result.charCodeAt(_position);
            if (!(_character === 9 || 32 <= _character && _character <= 1114111)) {
              throwError(state, "expected valid JSON character");
            }
          }
        } else if (PATTERN_NON_PRINTABLE.test(_result)) {
          throwError(state, "the stream contains non-printable characters");
        }
        state.result += _result;
      }
    }
    function chargeMergeWork(state) {
      state.totalMergeKeys += 1;
      if (state.maxTotalMergeKeys !== -1 && state.totalMergeKeys > state.maxTotalMergeKeys) {
        throwError(state, "merge keys exceeded maxTotalMergeKeys (" + state.maxTotalMergeKeys + ")");
      }
    }
    function mergeMappings(state, destination, source, overridableKeys) {
      var sourceKeys, key, index, quantity;
      if (!common.isObject(source)) {
        throwError(state, "cannot merge mappings; the provided source object is unacceptable");
      }
      chargeMergeWork(state);
      sourceKeys = Object.keys(source);
      for (index = 0, quantity = sourceKeys.length; index < quantity; index += 1) {
        key = sourceKeys[index];
        chargeMergeWork(state);
        if (!_hasOwnProperty.call(destination, key)) {
          setProperty(destination, key, source[key]);
          overridableKeys[key] = true;
        }
      }
    }
    function storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, startLine, startPos) {
      var index, quantity;
      if (Array.isArray(keyNode)) {
        keyNode = Array.prototype.slice.call(keyNode);
        for (index = 0, quantity = keyNode.length; index < quantity; index += 1) {
          if (Array.isArray(keyNode[index])) {
            throwError(state, "nested arrays are not supported inside keys");
          }
          if (typeof keyNode === "object" && _class(keyNode[index]) === "[object Object]") {
            keyNode[index] = "[object Object]";
          }
        }
      }
      if (typeof keyNode === "object" && _class(keyNode) === "[object Object]") {
        keyNode = "[object Object]";
      }
      keyNode = String(keyNode);
      if (_result === null) {
        _result = {};
      }
      if (keyTag === "tag:yaml.org,2002:merge") {
        if (Array.isArray(valueNode)) {
          if (valueNode.length > 100) {
            throwError(state, "abnormal merge sequence size");
          }
          for (index = 0, quantity = valueNode.length; index < quantity; index += 1) {
            mergeMappings(state, _result, valueNode[index], overridableKeys);
          }
        } else {
          mergeMappings(state, _result, valueNode, overridableKeys);
        }
      } else {
        if (!state.json && !_hasOwnProperty.call(overridableKeys, keyNode) && _hasOwnProperty.call(_result, keyNode)) {
          state.line = startLine || state.line;
          state.position = startPos || state.position;
          throwError(state, "duplicated mapping key");
        }
        setProperty(_result, keyNode, valueNode);
        delete overridableKeys[keyNode];
      }
      return _result;
    }
    function readLineBreak(state) {
      var ch;
      ch = state.input.charCodeAt(state.position);
      if (ch === 10) {
        state.position++;
      } else if (ch === 13) {
        state.position++;
        if (state.input.charCodeAt(state.position) === 10) {
          state.position++;
        }
      } else {
        throwError(state, "a line break is expected");
      }
      state.line += 1;
      state.lineStart = state.position;
    }
    function skipSeparationSpace(state, allowComments, checkIndent) {
      var lineBreaks = 0, ch = state.input.charCodeAt(state.position);
      while (ch !== 0) {
        while (is_WHITE_SPACE(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        if (allowComments && ch === 35) {
          do {
            ch = state.input.charCodeAt(++state.position);
          } while (ch !== 10 && ch !== 13 && ch !== 0);
        }
        if (is_EOL(ch)) {
          readLineBreak(state);
          ch = state.input.charCodeAt(state.position);
          lineBreaks++;
          state.lineIndent = 0;
          while (ch === 32) {
            state.lineIndent++;
            ch = state.input.charCodeAt(++state.position);
          }
        } else {
          break;
        }
      }
      if (checkIndent !== -1 && lineBreaks !== 0 && state.lineIndent < checkIndent) {
        throwWarning(state, "deficient indentation");
      }
      return lineBreaks;
    }
    function testDocumentSeparator(state) {
      var _position = state.position, ch;
      ch = state.input.charCodeAt(_position);
      if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(_position + 1) && ch === state.input.charCodeAt(_position + 2)) {
        _position += 3;
        ch = state.input.charCodeAt(_position);
        if (ch === 0 || is_WS_OR_EOL(ch)) {
          return true;
        }
      }
      return false;
    }
    function writeFoldedLines(state, count) {
      if (count === 1) {
        state.result += " ";
      } else if (count > 1) {
        state.result += common.repeat("\n", count - 1);
      }
    }
    function readPlainScalar(state, nodeIndent, withinFlowCollection) {
      var preceding, following, captureStart, captureEnd, hasPendingContent, _line, _lineStart, _lineIndent, _kind = state.kind, _result = state.result, ch;
      ch = state.input.charCodeAt(state.position);
      if (is_WS_OR_EOL(ch) || is_FLOW_INDICATOR(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96) {
        return false;
      }
      if (ch === 63 || ch === 45) {
        following = state.input.charCodeAt(state.position + 1);
        if (is_WS_OR_EOL(following) || withinFlowCollection && is_FLOW_INDICATOR(following)) {
          return false;
        }
      }
      state.kind = "scalar";
      state.result = "";
      captureStart = captureEnd = state.position;
      hasPendingContent = false;
      while (ch !== 0) {
        if (ch === 58) {
          following = state.input.charCodeAt(state.position + 1);
          if (is_WS_OR_EOL(following) || withinFlowCollection && is_FLOW_INDICATOR(following)) {
            break;
          }
        } else if (ch === 35) {
          preceding = state.input.charCodeAt(state.position - 1);
          if (is_WS_OR_EOL(preceding)) {
            break;
          }
        } else if (state.position === state.lineStart && testDocumentSeparator(state) || withinFlowCollection && is_FLOW_INDICATOR(ch)) {
          break;
        } else if (is_EOL(ch)) {
          _line = state.line;
          _lineStart = state.lineStart;
          _lineIndent = state.lineIndent;
          skipSeparationSpace(state, false, -1);
          if (state.lineIndent >= nodeIndent) {
            hasPendingContent = true;
            ch = state.input.charCodeAt(state.position);
            continue;
          } else {
            state.position = captureEnd;
            state.line = _line;
            state.lineStart = _lineStart;
            state.lineIndent = _lineIndent;
            break;
          }
        }
        if (hasPendingContent) {
          captureSegment(state, captureStart, captureEnd, false);
          writeFoldedLines(state, state.line - _line);
          captureStart = captureEnd = state.position;
          hasPendingContent = false;
        }
        if (!is_WHITE_SPACE(ch)) {
          captureEnd = state.position + 1;
        }
        ch = state.input.charCodeAt(++state.position);
      }
      captureSegment(state, captureStart, captureEnd, false);
      if (state.result) {
        return true;
      }
      state.kind = _kind;
      state.result = _result;
      return false;
    }
    function readSingleQuotedScalar(state, nodeIndent) {
      var ch, captureStart, captureEnd;
      ch = state.input.charCodeAt(state.position);
      if (ch !== 39) {
        return false;
      }
      state.kind = "scalar";
      state.result = "";
      state.position++;
      captureStart = captureEnd = state.position;
      while ((ch = state.input.charCodeAt(state.position)) !== 0) {
        if (ch === 39) {
          captureSegment(state, captureStart, state.position, true);
          ch = state.input.charCodeAt(++state.position);
          if (ch === 39) {
            captureStart = state.position;
            state.position++;
            captureEnd = state.position;
          } else {
            return true;
          }
        } else if (is_EOL(ch)) {
          captureSegment(state, captureStart, captureEnd, true);
          writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
          captureStart = captureEnd = state.position;
        } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
          throwError(state, "unexpected end of the document within a single quoted scalar");
        } else {
          state.position++;
          captureEnd = state.position;
        }
      }
      throwError(state, "unexpected end of the stream within a single quoted scalar");
    }
    function readDoubleQuotedScalar(state, nodeIndent) {
      var captureStart, captureEnd, hexLength, hexResult, tmp, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch !== 34) {
        return false;
      }
      state.kind = "scalar";
      state.result = "";
      state.position++;
      captureStart = captureEnd = state.position;
      while ((ch = state.input.charCodeAt(state.position)) !== 0) {
        if (ch === 34) {
          captureSegment(state, captureStart, state.position, true);
          state.position++;
          return true;
        } else if (ch === 92) {
          captureSegment(state, captureStart, state.position, true);
          ch = state.input.charCodeAt(++state.position);
          if (is_EOL(ch)) {
            skipSeparationSpace(state, false, nodeIndent);
          } else if (ch < 256 && simpleEscapeCheck[ch]) {
            state.result += simpleEscapeMap[ch];
            state.position++;
          } else if ((tmp = escapedHexLen(ch)) > 0) {
            hexLength = tmp;
            hexResult = 0;
            for (; hexLength > 0; hexLength--) {
              ch = state.input.charCodeAt(++state.position);
              if ((tmp = fromHexCode(ch)) >= 0) {
                hexResult = (hexResult << 4) + tmp;
              } else {
                throwError(state, "expected hexadecimal character");
              }
            }
            state.result += charFromCodepoint(hexResult);
            state.position++;
          } else {
            throwError(state, "unknown escape sequence");
          }
          captureStart = captureEnd = state.position;
        } else if (is_EOL(ch)) {
          captureSegment(state, captureStart, captureEnd, true);
          writeFoldedLines(state, skipSeparationSpace(state, false, nodeIndent));
          captureStart = captureEnd = state.position;
        } else if (state.position === state.lineStart && testDocumentSeparator(state)) {
          throwError(state, "unexpected end of the document within a double quoted scalar");
        } else {
          state.position++;
          captureEnd = state.position;
        }
      }
      throwError(state, "unexpected end of the stream within a double quoted scalar");
    }
    function readFlowCollection(state, nodeIndent) {
      var readNext = true, _line, _tag = state.tag, _result, _anchor = state.anchor, following, terminator, isPair, isExplicitPair, isMapping, overridableKeys = {}, keyNode, keyTag, valueNode, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch === 91) {
        terminator = 93;
        isMapping = false;
        _result = [];
      } else if (ch === 123) {
        terminator = 125;
        isMapping = true;
        _result = {};
      } else {
        return false;
      }
      if (state.anchor !== null) {
        state.anchorMap[state.anchor] = _result;
      }
      ch = state.input.charCodeAt(++state.position);
      while (ch !== 0) {
        skipSeparationSpace(state, true, nodeIndent);
        ch = state.input.charCodeAt(state.position);
        if (ch === terminator) {
          state.position++;
          state.tag = _tag;
          state.anchor = _anchor;
          state.kind = isMapping ? "mapping" : "sequence";
          state.result = _result;
          return true;
        } else if (!readNext) {
          throwError(state, "missed comma between flow collection entries");
        }
        keyTag = keyNode = valueNode = null;
        isPair = isExplicitPair = false;
        if (ch === 63) {
          following = state.input.charCodeAt(state.position + 1);
          if (is_WS_OR_EOL(following)) {
            isPair = isExplicitPair = true;
            state.position++;
            skipSeparationSpace(state, true, nodeIndent);
          }
        }
        _line = state.line;
        composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
        keyTag = state.tag;
        keyNode = state.result;
        skipSeparationSpace(state, true, nodeIndent);
        ch = state.input.charCodeAt(state.position);
        if ((isExplicitPair || state.line === _line) && ch === 58) {
          isPair = true;
          ch = state.input.charCodeAt(++state.position);
          skipSeparationSpace(state, true, nodeIndent);
          composeNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
          valueNode = state.result;
        }
        if (isMapping) {
          storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode);
        } else if (isPair) {
          _result.push(storeMappingPair(state, null, overridableKeys, keyTag, keyNode, valueNode));
        } else {
          _result.push(keyNode);
        }
        skipSeparationSpace(state, true, nodeIndent);
        ch = state.input.charCodeAt(state.position);
        if (ch === 44) {
          readNext = true;
          ch = state.input.charCodeAt(++state.position);
        } else {
          readNext = false;
        }
      }
      throwError(state, "unexpected end of the stream within a flow collection");
    }
    function readBlockScalar(state, nodeIndent) {
      var captureStart, folding, chomping = CHOMPING_CLIP, didReadContent = false, detectedIndent = false, textIndent = nodeIndent, emptyLines = 0, atMoreIndented = false, tmp, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch === 124) {
        folding = false;
      } else if (ch === 62) {
        folding = true;
      } else {
        return false;
      }
      state.kind = "scalar";
      state.result = "";
      while (ch !== 0) {
        ch = state.input.charCodeAt(++state.position);
        if (ch === 43 || ch === 45) {
          if (CHOMPING_CLIP === chomping) {
            chomping = ch === 43 ? CHOMPING_KEEP : CHOMPING_STRIP;
          } else {
            throwError(state, "repeat of a chomping mode identifier");
          }
        } else if ((tmp = fromDecimalCode(ch)) >= 0) {
          if (tmp === 0) {
            throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
          } else if (!detectedIndent) {
            textIndent = nodeIndent + tmp - 1;
            detectedIndent = true;
          } else {
            throwError(state, "repeat of an indentation width identifier");
          }
        } else {
          break;
        }
      }
      if (is_WHITE_SPACE(ch)) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (is_WHITE_SPACE(ch));
        if (ch === 35) {
          do {
            ch = state.input.charCodeAt(++state.position);
          } while (!is_EOL(ch) && ch !== 0);
        }
      }
      while (ch !== 0) {
        readLineBreak(state);
        state.lineIndent = 0;
        ch = state.input.charCodeAt(state.position);
        while ((!detectedIndent || state.lineIndent < textIndent) && ch === 32) {
          state.lineIndent++;
          ch = state.input.charCodeAt(++state.position);
        }
        if (!detectedIndent && state.lineIndent > textIndent) {
          textIndent = state.lineIndent;
        }
        if (is_EOL(ch)) {
          emptyLines++;
          continue;
        }
        if (state.lineIndent < textIndent) {
          if (chomping === CHOMPING_KEEP) {
            state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
          } else if (chomping === CHOMPING_CLIP) {
            if (didReadContent) {
              state.result += "\n";
            }
          }
          break;
        }
        if (folding) {
          if (is_WHITE_SPACE(ch)) {
            atMoreIndented = true;
            state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
          } else if (atMoreIndented) {
            atMoreIndented = false;
            state.result += common.repeat("\n", emptyLines + 1);
          } else if (emptyLines === 0) {
            if (didReadContent) {
              state.result += " ";
            }
          } else {
            state.result += common.repeat("\n", emptyLines);
          }
        } else {
          state.result += common.repeat("\n", didReadContent ? 1 + emptyLines : emptyLines);
        }
        didReadContent = true;
        detectedIndent = true;
        emptyLines = 0;
        captureStart = state.position;
        while (!is_EOL(ch) && ch !== 0) {
          ch = state.input.charCodeAt(++state.position);
        }
        captureSegment(state, captureStart, state.position, false);
      }
      return true;
    }
    function readBlockSequence(state, nodeIndent) {
      var _line, _tag = state.tag, _anchor = state.anchor, _result = [], following, detected = false, ch;
      if (state.anchor !== null) {
        state.anchorMap[state.anchor] = _result;
      }
      ch = state.input.charCodeAt(state.position);
      while (ch !== 0) {
        if (ch !== 45) {
          break;
        }
        following = state.input.charCodeAt(state.position + 1);
        if (!is_WS_OR_EOL(following)) {
          break;
        }
        detected = true;
        state.position++;
        if (skipSeparationSpace(state, true, -1)) {
          if (state.lineIndent <= nodeIndent) {
            _result.push(null);
            ch = state.input.charCodeAt(state.position);
            continue;
          }
        }
        _line = state.line;
        composeNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
        _result.push(state.result);
        skipSeparationSpace(state, true, -1);
        ch = state.input.charCodeAt(state.position);
        if ((state.line === _line || state.lineIndent > nodeIndent) && ch !== 0) {
          throwError(state, "bad indentation of a sequence entry");
        } else if (state.lineIndent < nodeIndent) {
          break;
        }
      }
      if (detected) {
        state.tag = _tag;
        state.anchor = _anchor;
        state.kind = "sequence";
        state.result = _result;
        return true;
      }
      return false;
    }
    function readBlockMapping(state, nodeIndent, flowIndent) {
      var following, allowCompact, _line, _pos, _tag = state.tag, _anchor = state.anchor, _result = {}, overridableKeys = {}, keyTag = null, keyNode = null, valueNode = null, atExplicitKey = false, detected = false, ch;
      if (state.anchor !== null) {
        state.anchorMap[state.anchor] = _result;
      }
      ch = state.input.charCodeAt(state.position);
      while (ch !== 0) {
        following = state.input.charCodeAt(state.position + 1);
        _line = state.line;
        _pos = state.position;
        if ((ch === 63 || ch === 58) && is_WS_OR_EOL(following)) {
          if (ch === 63) {
            if (atExplicitKey) {
              storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null);
              keyTag = keyNode = valueNode = null;
            }
            detected = true;
            atExplicitKey = true;
            allowCompact = true;
          } else if (atExplicitKey) {
            atExplicitKey = false;
            allowCompact = true;
          } else {
            throwError(state, "incomplete explicit mapping pair; a key node is missed; or followed by a non-tabulated empty line");
          }
          state.position += 1;
          ch = following;
        } else if (composeNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true)) {
          if (state.line === _line) {
            ch = state.input.charCodeAt(state.position);
            while (is_WHITE_SPACE(ch)) {
              ch = state.input.charCodeAt(++state.position);
            }
            if (ch === 58) {
              ch = state.input.charCodeAt(++state.position);
              if (!is_WS_OR_EOL(ch)) {
                throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
              }
              if (atExplicitKey) {
                storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null);
                keyTag = keyNode = valueNode = null;
              }
              detected = true;
              atExplicitKey = false;
              allowCompact = false;
              keyTag = state.tag;
              keyNode = state.result;
            } else if (detected) {
              throwError(state, "can not read an implicit mapping pair; a colon is missed");
            } else {
              state.tag = _tag;
              state.anchor = _anchor;
              return true;
            }
          } else if (detected) {
            throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
          } else {
            state.tag = _tag;
            state.anchor = _anchor;
            return true;
          }
        } else {
          break;
        }
        if (state.line === _line || state.lineIndent > nodeIndent) {
          if (composeNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, allowCompact)) {
            if (atExplicitKey) {
              keyNode = state.result;
            } else {
              valueNode = state.result;
            }
          }
          if (!atExplicitKey) {
            storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, _line, _pos);
            keyTag = keyNode = valueNode = null;
          }
          skipSeparationSpace(state, true, -1);
          ch = state.input.charCodeAt(state.position);
        }
        if (state.lineIndent > nodeIndent && ch !== 0) {
          throwError(state, "bad indentation of a mapping entry");
        } else if (state.lineIndent < nodeIndent) {
          break;
        }
      }
      if (atExplicitKey) {
        storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, null);
      }
      if (detected) {
        state.tag = _tag;
        state.anchor = _anchor;
        state.kind = "mapping";
        state.result = _result;
      }
      return detected;
    }
    function readTagProperty(state) {
      var _position, isVerbatim = false, isNamed = false, tagHandle, tagName, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch !== 33) return false;
      if (state.tag !== null) {
        throwError(state, "duplication of a tag property");
      }
      ch = state.input.charCodeAt(++state.position);
      if (ch === 60) {
        isVerbatim = true;
        ch = state.input.charCodeAt(++state.position);
      } else if (ch === 33) {
        isNamed = true;
        tagHandle = "!!";
        ch = state.input.charCodeAt(++state.position);
      } else {
        tagHandle = "!";
      }
      _position = state.position;
      if (isVerbatim) {
        do {
          ch = state.input.charCodeAt(++state.position);
        } while (ch !== 0 && ch !== 62);
        if (state.position < state.length) {
          tagName = state.input.slice(_position, state.position);
          ch = state.input.charCodeAt(++state.position);
        } else {
          throwError(state, "unexpected end of the stream within a verbatim tag");
        }
      } else {
        while (ch !== 0 && !is_WS_OR_EOL(ch)) {
          if (ch === 33) {
            if (!isNamed) {
              tagHandle = state.input.slice(_position - 1, state.position + 1);
              if (!PATTERN_TAG_HANDLE.test(tagHandle)) {
                throwError(state, "named tag handle cannot contain such characters");
              }
              isNamed = true;
              _position = state.position + 1;
            } else {
              throwError(state, "tag suffix cannot contain exclamation marks");
            }
          }
          ch = state.input.charCodeAt(++state.position);
        }
        tagName = state.input.slice(_position, state.position);
        if (PATTERN_FLOW_INDICATORS.test(tagName)) {
          throwError(state, "tag suffix cannot contain flow indicator characters");
        }
      }
      if (tagName && !PATTERN_TAG_URI.test(tagName)) {
        throwError(state, "tag name cannot contain such characters: " + tagName);
      }
      if (isVerbatim) {
        state.tag = tagName;
      } else if (_hasOwnProperty.call(state.tagMap, tagHandle)) {
        state.tag = state.tagMap[tagHandle] + tagName;
      } else if (tagHandle === "!") {
        state.tag = "!" + tagName;
      } else if (tagHandle === "!!") {
        state.tag = "tag:yaml.org,2002:" + tagName;
      } else {
        throwError(state, 'undeclared tag handle "' + tagHandle + '"');
      }
      return true;
    }
    function readAnchorProperty(state) {
      var _position, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch !== 38) return false;
      if (state.anchor !== null) {
        throwError(state, "duplication of an anchor property");
      }
      ch = state.input.charCodeAt(++state.position);
      _position = state.position;
      while (ch !== 0 && !is_WS_OR_EOL(ch) && !is_FLOW_INDICATOR(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      if (state.position === _position) {
        throwError(state, "name of an anchor node must contain at least one character");
      }
      state.anchor = state.input.slice(_position, state.position);
      return true;
    }
    function readAlias(state) {
      var _position, alias, ch;
      ch = state.input.charCodeAt(state.position);
      if (ch !== 42) return false;
      ch = state.input.charCodeAt(++state.position);
      _position = state.position;
      while (ch !== 0 && !is_WS_OR_EOL(ch) && !is_FLOW_INDICATOR(ch)) {
        ch = state.input.charCodeAt(++state.position);
      }
      if (state.position === _position) {
        throwError(state, "name of an alias node must contain at least one character");
      }
      alias = state.input.slice(_position, state.position);
      if (!_hasOwnProperty.call(state.anchorMap, alias)) {
        throwError(state, 'unidentified alias "' + alias + '"');
      }
      state.result = state.anchorMap[alias];
      skipSeparationSpace(state, true, -1);
      return true;
    }
    function composeNode(state, parentIndent, nodeContext, allowToSeek, allowCompact) {
      var allowBlockStyles, allowBlockScalars, allowBlockCollections, indentStatus = 1, atNewLine = false, hasContent = false, typeIndex, typeQuantity, type, flowIndent, blockIndent;
      if (state.listener !== null) {
        state.listener("open", state);
      }
      state.tag = null;
      state.anchor = null;
      state.kind = null;
      state.result = null;
      allowBlockStyles = allowBlockScalars = allowBlockCollections = CONTEXT_BLOCK_OUT === nodeContext || CONTEXT_BLOCK_IN === nodeContext;
      if (allowToSeek) {
        if (skipSeparationSpace(state, true, -1)) {
          atNewLine = true;
          if (state.lineIndent > parentIndent) {
            indentStatus = 1;
          } else if (state.lineIndent === parentIndent) {
            indentStatus = 0;
          } else if (state.lineIndent < parentIndent) {
            indentStatus = -1;
          }
        }
      }
      if (indentStatus === 1) {
        while (readTagProperty(state) || readAnchorProperty(state)) {
          if (skipSeparationSpace(state, true, -1)) {
            atNewLine = true;
            allowBlockCollections = allowBlockStyles;
            if (state.lineIndent > parentIndent) {
              indentStatus = 1;
            } else if (state.lineIndent === parentIndent) {
              indentStatus = 0;
            } else if (state.lineIndent < parentIndent) {
              indentStatus = -1;
            }
          } else {
            allowBlockCollections = false;
          }
        }
      }
      if (allowBlockCollections) {
        allowBlockCollections = atNewLine || allowCompact;
      }
      if (indentStatus === 1 || CONTEXT_BLOCK_OUT === nodeContext) {
        if (CONTEXT_FLOW_IN === nodeContext || CONTEXT_FLOW_OUT === nodeContext) {
          flowIndent = parentIndent;
        } else {
          flowIndent = parentIndent + 1;
        }
        blockIndent = state.position - state.lineStart;
        if (indentStatus === 1) {
          if (allowBlockCollections && (readBlockSequence(state, blockIndent) || readBlockMapping(state, blockIndent, flowIndent)) || readFlowCollection(state, flowIndent)) {
            hasContent = true;
          } else {
            if (allowBlockScalars && readBlockScalar(state, flowIndent) || readSingleQuotedScalar(state, flowIndent) || readDoubleQuotedScalar(state, flowIndent)) {
              hasContent = true;
            } else if (readAlias(state)) {
              hasContent = true;
              if (state.tag !== null || state.anchor !== null) {
                throwError(state, "alias node should not have any properties");
              }
            } else if (readPlainScalar(state, flowIndent, CONTEXT_FLOW_IN === nodeContext)) {
              hasContent = true;
              if (state.tag === null) {
                state.tag = "?";
              }
            }
            if (state.anchor !== null) {
              state.anchorMap[state.anchor] = state.result;
            }
          }
        } else if (indentStatus === 0) {
          hasContent = allowBlockCollections && readBlockSequence(state, blockIndent);
        }
      }
      if (state.tag !== null && state.tag !== "!") {
        if (state.tag === "?") {
          if (state.result !== null && state.kind !== "scalar") {
            throwError(state, 'unacceptable node kind for !<?> tag; it should be "scalar", not "' + state.kind + '"');
          }
          for (typeIndex = 0, typeQuantity = state.implicitTypes.length; typeIndex < typeQuantity; typeIndex += 1) {
            type = state.implicitTypes[typeIndex];
            if (type.resolve(state.result)) {
              state.result = type.construct(state.result);
              state.tag = type.tag;
              if (state.anchor !== null) {
                state.anchorMap[state.anchor] = state.result;
              }
              break;
            }
          }
        } else if (_hasOwnProperty.call(state.typeMap[state.kind || "fallback"], state.tag)) {
          type = state.typeMap[state.kind || "fallback"][state.tag];
          if (state.result !== null && type.kind !== state.kind) {
            throwError(state, "unacceptable node kind for !<" + state.tag + '> tag; it should be "' + type.kind + '", not "' + state.kind + '"');
          }
          if (!type.resolve(state.result)) {
            throwError(state, "cannot resolve a node with !<" + state.tag + "> explicit tag");
          } else {
            state.result = type.construct(state.result);
            if (state.anchor !== null) {
              state.anchorMap[state.anchor] = state.result;
            }
          }
        } else {
          throwError(state, "unknown tag !<" + state.tag + ">");
        }
      }
      if (state.listener !== null) {
        state.listener("close", state);
      }
      return state.tag !== null || state.anchor !== null || hasContent;
    }
    function readDocument2(state) {
      var documentStart = state.position, _position, directiveName, directiveArgs, hasDirectives = false, ch;
      state.version = null;
      state.checkLineBreaks = state.legacy;
      state.tagMap = {};
      state.anchorMap = {};
      while ((ch = state.input.charCodeAt(state.position)) !== 0) {
        skipSeparationSpace(state, true, -1);
        ch = state.input.charCodeAt(state.position);
        if (state.lineIndent > 0 || ch !== 37) {
          break;
        }
        hasDirectives = true;
        ch = state.input.charCodeAt(++state.position);
        _position = state.position;
        while (ch !== 0 && !is_WS_OR_EOL(ch)) {
          ch = state.input.charCodeAt(++state.position);
        }
        directiveName = state.input.slice(_position, state.position);
        directiveArgs = [];
        if (directiveName.length < 1) {
          throwError(state, "directive name must not be less than one character in length");
        }
        while (ch !== 0) {
          while (is_WHITE_SPACE(ch)) {
            ch = state.input.charCodeAt(++state.position);
          }
          if (ch === 35) {
            do {
              ch = state.input.charCodeAt(++state.position);
            } while (ch !== 0 && !is_EOL(ch));
            break;
          }
          if (is_EOL(ch)) break;
          _position = state.position;
          while (ch !== 0 && !is_WS_OR_EOL(ch)) {
            ch = state.input.charCodeAt(++state.position);
          }
          directiveArgs.push(state.input.slice(_position, state.position));
        }
        if (ch !== 0) readLineBreak(state);
        if (_hasOwnProperty.call(directiveHandlers, directiveName)) {
          directiveHandlers[directiveName](state, directiveName, directiveArgs);
        } else {
          throwWarning(state, 'unknown document directive "' + directiveName + '"');
        }
      }
      skipSeparationSpace(state, true, -1);
      if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45) {
        state.position += 3;
        skipSeparationSpace(state, true, -1);
      } else if (hasDirectives) {
        throwError(state, "directives end mark is expected");
      }
      composeNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, true);
      skipSeparationSpace(state, true, -1);
      if (state.checkLineBreaks && PATTERN_NON_ASCII_LINE_BREAKS.test(state.input.slice(documentStart, state.position))) {
        throwWarning(state, "non-ASCII line breaks are interpreted as content");
      }
      state.documents.push(state.result);
      if (state.position === state.lineStart && testDocumentSeparator(state)) {
        if (state.input.charCodeAt(state.position) === 46) {
          state.position += 3;
          skipSeparationSpace(state, true, -1);
        }
        return;
      }
      if (state.position < state.length - 1) {
        throwError(state, "end of the stream or a document separator is expected");
      } else {
        return;
      }
    }
    function loadDocuments(input, options2) {
      input = String(input);
      options2 = options2 || {};
      if (input.length !== 0) {
        if (input.charCodeAt(input.length - 1) !== 10 && input.charCodeAt(input.length - 1) !== 13) {
          input += "\n";
        }
        if (input.charCodeAt(0) === 65279) {
          input = input.slice(1);
        }
      }
      var state = new State(input, options2);
      var nullpos = input.indexOf("\0");
      if (nullpos !== -1) {
        state.position = nullpos;
        throwError(state, "null byte is not allowed in input");
      }
      state.input += "\0";
      while (state.input.charCodeAt(state.position) === 32) {
        state.lineIndent += 1;
        state.position += 1;
      }
      while (state.position < state.length - 1) {
        readDocument2(state);
      }
      return state.documents;
    }
    function loadAll(input, iterator, options2) {
      if (iterator !== null && typeof iterator === "object" && typeof options2 === "undefined") {
        options2 = iterator;
        iterator = null;
      }
      var documents = loadDocuments(input, options2);
      if (typeof iterator !== "function") {
        return documents;
      }
      for (var index = 0, length = documents.length; index < length; index += 1) {
        iterator(documents[index]);
      }
    }
    function load(input, options2) {
      var documents = loadDocuments(input, options2);
      if (documents.length === 0) {
        return void 0;
      } else if (documents.length === 1) {
        return documents[0];
      }
      throw new YAMLException("expected a single document in the stream, but found more");
    }
    function safeLoadAll(input, iterator, options2) {
      if (typeof iterator === "object" && iterator !== null && typeof options2 === "undefined") {
        options2 = iterator;
        iterator = null;
      }
      return loadAll(input, iterator, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options2));
    }
    function safeLoad(input, options2) {
      return load(input, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options2));
    }
    module2.exports.loadAll = loadAll;
    module2.exports.load = load;
    module2.exports.safeLoadAll = safeLoadAll;
    module2.exports.safeLoad = safeLoad;
  }
});

// node_modules/js-yaml/lib/js-yaml/dumper.js
var require_dumper = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/dumper.js"(exports2, module2) {
    "use strict";
    var common = require_common();
    var YAMLException = require_exception();
    var DEFAULT_FULL_SCHEMA = require_default_full();
    var DEFAULT_SAFE_SCHEMA = require_default_safe();
    var _toString = Object.prototype.toString;
    var _hasOwnProperty = Object.prototype.hasOwnProperty;
    var CHAR_TAB = 9;
    var CHAR_LINE_FEED = 10;
    var CHAR_CARRIAGE_RETURN = 13;
    var CHAR_SPACE = 32;
    var CHAR_EXCLAMATION = 33;
    var CHAR_DOUBLE_QUOTE = 34;
    var CHAR_SHARP = 35;
    var CHAR_PERCENT = 37;
    var CHAR_AMPERSAND = 38;
    var CHAR_SINGLE_QUOTE = 39;
    var CHAR_ASTERISK = 42;
    var CHAR_COMMA = 44;
    var CHAR_MINUS = 45;
    var CHAR_COLON = 58;
    var CHAR_EQUALS = 61;
    var CHAR_GREATER_THAN = 62;
    var CHAR_QUESTION = 63;
    var CHAR_COMMERCIAL_AT = 64;
    var CHAR_LEFT_SQUARE_BRACKET = 91;
    var CHAR_RIGHT_SQUARE_BRACKET = 93;
    var CHAR_GRAVE_ACCENT = 96;
    var CHAR_LEFT_CURLY_BRACKET = 123;
    var CHAR_VERTICAL_LINE = 124;
    var CHAR_RIGHT_CURLY_BRACKET = 125;
    var ESCAPE_SEQUENCES = {};
    ESCAPE_SEQUENCES[0] = "\\0";
    ESCAPE_SEQUENCES[7] = "\\a";
    ESCAPE_SEQUENCES[8] = "\\b";
    ESCAPE_SEQUENCES[9] = "\\t";
    ESCAPE_SEQUENCES[10] = "\\n";
    ESCAPE_SEQUENCES[11] = "\\v";
    ESCAPE_SEQUENCES[12] = "\\f";
    ESCAPE_SEQUENCES[13] = "\\r";
    ESCAPE_SEQUENCES[27] = "\\e";
    ESCAPE_SEQUENCES[34] = '\\"';
    ESCAPE_SEQUENCES[92] = "\\\\";
    ESCAPE_SEQUENCES[133] = "\\N";
    ESCAPE_SEQUENCES[160] = "\\_";
    ESCAPE_SEQUENCES[8232] = "\\L";
    ESCAPE_SEQUENCES[8233] = "\\P";
    var DEPRECATED_BOOLEANS_SYNTAX = [
      "y",
      "Y",
      "yes",
      "Yes",
      "YES",
      "on",
      "On",
      "ON",
      "n",
      "N",
      "no",
      "No",
      "NO",
      "off",
      "Off",
      "OFF"
    ];
    function compileStyleMap(schema, map) {
      var result, keys, index, length, tag, style, type;
      if (map === null) return {};
      result = {};
      keys = Object.keys(map);
      for (index = 0, length = keys.length; index < length; index += 1) {
        tag = keys[index];
        style = String(map[tag]);
        if (tag.slice(0, 2) === "!!") {
          tag = "tag:yaml.org,2002:" + tag.slice(2);
        }
        type = schema.compiledTypeMap["fallback"][tag];
        if (type && _hasOwnProperty.call(type.styleAliases, style)) {
          style = type.styleAliases[style];
        }
        result[tag] = style;
      }
      return result;
    }
    function encodeHex(character) {
      var string, handle, length;
      string = character.toString(16).toUpperCase();
      if (character <= 255) {
        handle = "x";
        length = 2;
      } else if (character <= 65535) {
        handle = "u";
        length = 4;
      } else if (character <= 4294967295) {
        handle = "U";
        length = 8;
      } else {
        throw new YAMLException("code point within a string may not be greater than 0xFFFFFFFF");
      }
      return "\\" + handle + common.repeat("0", length - string.length) + string;
    }
    function State(options2) {
      this.schema = options2["schema"] || DEFAULT_FULL_SCHEMA;
      this.indent = Math.max(1, options2["indent"] || 2);
      this.noArrayIndent = options2["noArrayIndent"] || false;
      this.skipInvalid = options2["skipInvalid"] || false;
      this.flowLevel = common.isNothing(options2["flowLevel"]) ? -1 : options2["flowLevel"];
      this.styleMap = compileStyleMap(this.schema, options2["styles"] || null);
      this.sortKeys = options2["sortKeys"] || false;
      this.lineWidth = options2["lineWidth"] || 80;
      this.noRefs = options2["noRefs"] || false;
      this.noCompatMode = options2["noCompatMode"] || false;
      this.condenseFlow = options2["condenseFlow"] || false;
      this.implicitTypes = this.schema.compiledImplicit;
      this.explicitTypes = this.schema.compiledExplicit;
      this.tag = null;
      this.result = "";
      this.duplicates = [];
      this.usedDuplicates = null;
    }
    function indentString(string, spaces) {
      var ind = common.repeat(" ", spaces), position = 0, next = -1, result = "", line, length = string.length;
      while (position < length) {
        next = string.indexOf("\n", position);
        if (next === -1) {
          line = string.slice(position);
          position = length;
        } else {
          line = string.slice(position, next + 1);
          position = next + 1;
        }
        if (line.length && line !== "\n") result += ind;
        result += line;
      }
      return result;
    }
    function generateNextLine(state, level) {
      return "\n" + common.repeat(" ", state.indent * level);
    }
    function testImplicitResolving(state, str3) {
      var index, length, type;
      for (index = 0, length = state.implicitTypes.length; index < length; index += 1) {
        type = state.implicitTypes[index];
        if (type.resolve(str3)) {
          return true;
        }
      }
      return false;
    }
    function isWhitespace(c) {
      return c === CHAR_SPACE || c === CHAR_TAB;
    }
    function isPrintable(c) {
      return 32 <= c && c <= 126 || 161 <= c && c <= 55295 && c !== 8232 && c !== 8233 || 57344 <= c && c <= 65533 && c !== 65279 || 65536 <= c && c <= 1114111;
    }
    function isNsChar(c) {
      return isPrintable(c) && !isWhitespace(c) && c !== 65279 && c !== CHAR_CARRIAGE_RETURN && c !== CHAR_LINE_FEED;
    }
    function isPlainSafe(c, prev) {
      return isPrintable(c) && c !== 65279 && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && c !== CHAR_COLON && (c !== CHAR_SHARP || prev && isNsChar(prev));
    }
    function isPlainSafeFirst(c) {
      return isPrintable(c) && c !== 65279 && !isWhitespace(c) && c !== CHAR_MINUS && c !== CHAR_QUESTION && c !== CHAR_COLON && c !== CHAR_COMMA && c !== CHAR_LEFT_SQUARE_BRACKET && c !== CHAR_RIGHT_SQUARE_BRACKET && c !== CHAR_LEFT_CURLY_BRACKET && c !== CHAR_RIGHT_CURLY_BRACKET && c !== CHAR_SHARP && c !== CHAR_AMPERSAND && c !== CHAR_ASTERISK && c !== CHAR_EXCLAMATION && c !== CHAR_VERTICAL_LINE && c !== CHAR_EQUALS && c !== CHAR_GREATER_THAN && c !== CHAR_SINGLE_QUOTE && c !== CHAR_DOUBLE_QUOTE && c !== CHAR_PERCENT && c !== CHAR_COMMERCIAL_AT && c !== CHAR_GRAVE_ACCENT;
    }
    function needIndentIndicator(string) {
      var leadingSpaceRe = /^\n* /;
      return leadingSpaceRe.test(string);
    }
    var STYLE_PLAIN = 1;
    var STYLE_SINGLE = 2;
    var STYLE_LITERAL = 3;
    var STYLE_FOLDED = 4;
    var STYLE_DOUBLE = 5;
    function chooseScalarStyle(string, singleLineOnly, indentPerLevel, lineWidth, testAmbiguousType) {
      var i;
      var char, prev_char;
      var hasLineBreak = false;
      var hasFoldableLine = false;
      var shouldTrackWidth = lineWidth !== -1;
      var previousLineBreak = -1;
      var plain = isPlainSafeFirst(string.charCodeAt(0)) && !isWhitespace(string.charCodeAt(string.length - 1));
      if (singleLineOnly) {
        for (i = 0; i < string.length; i++) {
          char = string.charCodeAt(i);
          if (!isPrintable(char)) {
            return STYLE_DOUBLE;
          }
          prev_char = i > 0 ? string.charCodeAt(i - 1) : null;
          plain = plain && isPlainSafe(char, prev_char);
        }
      } else {
        for (i = 0; i < string.length; i++) {
          char = string.charCodeAt(i);
          if (char === CHAR_LINE_FEED) {
            hasLineBreak = true;
            if (shouldTrackWidth) {
              hasFoldableLine = hasFoldableLine || // Foldable line = too long, and not more-indented.
              i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ";
              previousLineBreak = i;
            }
          } else if (!isPrintable(char)) {
            return STYLE_DOUBLE;
          }
          prev_char = i > 0 ? string.charCodeAt(i - 1) : null;
          plain = plain && isPlainSafe(char, prev_char);
        }
        hasFoldableLine = hasFoldableLine || shouldTrackWidth && (i - previousLineBreak - 1 > lineWidth && string[previousLineBreak + 1] !== " ");
      }
      if (!hasLineBreak && !hasFoldableLine) {
        return plain && !testAmbiguousType(string) ? STYLE_PLAIN : STYLE_SINGLE;
      }
      if (indentPerLevel > 9 && needIndentIndicator(string)) {
        return STYLE_DOUBLE;
      }
      return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
    }
    function writeScalar(state, string, level, iskey) {
      state.dump = (function() {
        if (string.length === 0) {
          return "''";
        }
        if (!state.noCompatMode && DEPRECATED_BOOLEANS_SYNTAX.indexOf(string) !== -1) {
          return "'" + string + "'";
        }
        var indent = state.indent * Math.max(1, level);
        var lineWidth = state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent);
        var singleLineOnly = iskey || state.flowLevel > -1 && level >= state.flowLevel;
        function testAmbiguity(string2) {
          return testImplicitResolving(state, string2);
        }
        switch (chooseScalarStyle(string, singleLineOnly, state.indent, lineWidth, testAmbiguity)) {
          case STYLE_PLAIN:
            return string;
          case STYLE_SINGLE:
            return "'" + string.replace(/'/g, "''") + "'";
          case STYLE_LITERAL:
            return "|" + blockHeader(string, state.indent) + dropEndingNewline(indentString(string, indent));
          case STYLE_FOLDED:
            return ">" + blockHeader(string, state.indent) + dropEndingNewline(indentString(foldString(string, lineWidth), indent));
          case STYLE_DOUBLE:
            return '"' + escapeString(string, lineWidth) + '"';
          default:
            throw new YAMLException("impossible error: invalid scalar style");
        }
      })();
    }
    function blockHeader(string, indentPerLevel) {
      var indentIndicator = needIndentIndicator(string) ? String(indentPerLevel) : "";
      var clip = string[string.length - 1] === "\n";
      var keep2 = clip && (string[string.length - 2] === "\n" || string === "\n");
      var chomp = keep2 ? "+" : clip ? "" : "-";
      return indentIndicator + chomp + "\n";
    }
    function dropEndingNewline(string) {
      return string[string.length - 1] === "\n" ? string.slice(0, -1) : string;
    }
    function foldString(string, width) {
      var lineRe = /(\n+)([^\n]*)/g;
      var result = (function() {
        var nextLF = string.indexOf("\n");
        nextLF = nextLF !== -1 ? nextLF : string.length;
        lineRe.lastIndex = nextLF;
        return foldLine(string.slice(0, nextLF), width);
      })();
      var prevMoreIndented = string[0] === "\n" || string[0] === " ";
      var moreIndented;
      var match;
      while (match = lineRe.exec(string)) {
        var prefix = match[1], line = match[2];
        moreIndented = line[0] === " ";
        result += prefix + (!prevMoreIndented && !moreIndented && line !== "" ? "\n" : "") + foldLine(line, width);
        prevMoreIndented = moreIndented;
      }
      return result;
    }
    function foldLine(line, width) {
      if (line === "" || line[0] === " ") return line;
      var breakRe = / [^ ]/g;
      var match;
      var start = 0, end, curr = 0, next = 0;
      var result = "";
      while (match = breakRe.exec(line)) {
        next = match.index;
        if (next - start > width) {
          end = curr > start ? curr : next;
          result += "\n" + line.slice(start, end);
          start = end + 1;
        }
        curr = next;
      }
      result += "\n";
      if (line.length - start > width && curr > start) {
        result += line.slice(start, curr) + "\n" + line.slice(curr + 1);
      } else {
        result += line.slice(start);
      }
      return result.slice(1);
    }
    function escapeString(string) {
      var result = "";
      var char, nextChar;
      var escapeSeq;
      for (var i = 0; i < string.length; i++) {
        char = string.charCodeAt(i);
        if (char >= 55296 && char <= 56319) {
          nextChar = string.charCodeAt(i + 1);
          if (nextChar >= 56320 && nextChar <= 57343) {
            result += encodeHex((char - 55296) * 1024 + nextChar - 56320 + 65536);
            i++;
            continue;
          }
        }
        escapeSeq = ESCAPE_SEQUENCES[char];
        result += !escapeSeq && isPrintable(char) ? string[i] : escapeSeq || encodeHex(char);
      }
      return result;
    }
    function writeFlowSequence(state, level, object) {
      var _result = "", _tag = state.tag, index, length;
      for (index = 0, length = object.length; index < length; index += 1) {
        if (writeNode(state, level, object[index], false, false)) {
          if (index !== 0) _result += "," + (!state.condenseFlow ? " " : "");
          _result += state.dump;
        }
      }
      state.tag = _tag;
      state.dump = "[" + _result + "]";
    }
    function writeBlockSequence(state, level, object, compact) {
      var _result = "", _tag = state.tag, index, length;
      for (index = 0, length = object.length; index < length; index += 1) {
        if (writeNode(state, level + 1, object[index], true, true)) {
          if (!compact || index !== 0) {
            _result += generateNextLine(state, level);
          }
          if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
            _result += "-";
          } else {
            _result += "- ";
          }
          _result += state.dump;
        }
      }
      state.tag = _tag;
      state.dump = _result || "[]";
    }
    function writeFlowMapping(state, level, object) {
      var _result = "", _tag = state.tag, objectKeyList = Object.keys(object), index, length, objectKey, objectValue, pairBuffer;
      for (index = 0, length = objectKeyList.length; index < length; index += 1) {
        pairBuffer = "";
        if (index !== 0) pairBuffer += ", ";
        if (state.condenseFlow) pairBuffer += '"';
        objectKey = objectKeyList[index];
        objectValue = object[objectKey];
        if (!writeNode(state, level, objectKey, false, false)) {
          continue;
        }
        if (state.dump.length > 1024) pairBuffer += "? ";
        pairBuffer += state.dump + (state.condenseFlow ? '"' : "") + ":" + (state.condenseFlow ? "" : " ");
        if (!writeNode(state, level, objectValue, false, false)) {
          continue;
        }
        pairBuffer += state.dump;
        _result += pairBuffer;
      }
      state.tag = _tag;
      state.dump = "{" + _result + "}";
    }
    function writeBlockMapping(state, level, object, compact) {
      var _result = "", _tag = state.tag, objectKeyList = Object.keys(object), index, length, objectKey, objectValue, explicitPair, pairBuffer;
      if (state.sortKeys === true) {
        objectKeyList.sort();
      } else if (typeof state.sortKeys === "function") {
        objectKeyList.sort(state.sortKeys);
      } else if (state.sortKeys) {
        throw new YAMLException("sortKeys must be a boolean or a function");
      }
      for (index = 0, length = objectKeyList.length; index < length; index += 1) {
        pairBuffer = "";
        if (!compact || index !== 0) {
          pairBuffer += generateNextLine(state, level);
        }
        objectKey = objectKeyList[index];
        objectValue = object[objectKey];
        if (!writeNode(state, level + 1, objectKey, true, true, true)) {
          continue;
        }
        explicitPair = state.tag !== null && state.tag !== "?" || state.dump && state.dump.length > 1024;
        if (explicitPair) {
          if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
            pairBuffer += "?";
          } else {
            pairBuffer += "? ";
          }
        }
        pairBuffer += state.dump;
        if (explicitPair) {
          pairBuffer += generateNextLine(state, level);
        }
        if (!writeNode(state, level + 1, objectValue, true, explicitPair)) {
          continue;
        }
        if (state.dump && CHAR_LINE_FEED === state.dump.charCodeAt(0)) {
          pairBuffer += ":";
        } else {
          pairBuffer += ": ";
        }
        pairBuffer += state.dump;
        _result += pairBuffer;
      }
      state.tag = _tag;
      state.dump = _result || "{}";
    }
    function detectType(state, object, explicit) {
      var _result, typeList, index, length, type, style;
      typeList = explicit ? state.explicitTypes : state.implicitTypes;
      for (index = 0, length = typeList.length; index < length; index += 1) {
        type = typeList[index];
        if ((type.instanceOf || type.predicate) && (!type.instanceOf || typeof object === "object" && object instanceof type.instanceOf) && (!type.predicate || type.predicate(object))) {
          state.tag = explicit ? type.tag : "?";
          if (type.represent) {
            style = state.styleMap[type.tag] || type.defaultStyle;
            if (_toString.call(type.represent) === "[object Function]") {
              _result = type.represent(object, style);
            } else if (_hasOwnProperty.call(type.represent, style)) {
              _result = type.represent[style](object, style);
            } else {
              throw new YAMLException("!<" + type.tag + '> tag resolver accepts not "' + style + '" style');
            }
            state.dump = _result;
          }
          return true;
        }
      }
      return false;
    }
    function writeNode(state, level, object, block, compact, iskey) {
      state.tag = null;
      state.dump = object;
      if (!detectType(state, object, false)) {
        detectType(state, object, true);
      }
      var type = _toString.call(state.dump);
      if (block) {
        block = state.flowLevel < 0 || state.flowLevel > level;
      }
      var objectOrArray = type === "[object Object]" || type === "[object Array]", duplicateIndex, duplicate;
      if (objectOrArray) {
        duplicateIndex = state.duplicates.indexOf(object);
        duplicate = duplicateIndex !== -1;
      }
      if (state.tag !== null && state.tag !== "?" || duplicate || state.indent !== 2 && level > 0) {
        compact = false;
      }
      if (duplicate && state.usedDuplicates[duplicateIndex]) {
        state.dump = "*ref_" + duplicateIndex;
      } else {
        if (objectOrArray && duplicate && !state.usedDuplicates[duplicateIndex]) {
          state.usedDuplicates[duplicateIndex] = true;
        }
        if (type === "[object Object]") {
          if (block && Object.keys(state.dump).length !== 0) {
            writeBlockMapping(state, level, state.dump, compact);
            if (duplicate) {
              state.dump = "&ref_" + duplicateIndex + state.dump;
            }
          } else {
            writeFlowMapping(state, level, state.dump);
            if (duplicate) {
              state.dump = "&ref_" + duplicateIndex + " " + state.dump;
            }
          }
        } else if (type === "[object Array]") {
          var arrayLevel = state.noArrayIndent && level > 0 ? level - 1 : level;
          if (block && state.dump.length !== 0) {
            writeBlockSequence(state, arrayLevel, state.dump, compact);
            if (duplicate) {
              state.dump = "&ref_" + duplicateIndex + state.dump;
            }
          } else {
            writeFlowSequence(state, arrayLevel, state.dump);
            if (duplicate) {
              state.dump = "&ref_" + duplicateIndex + " " + state.dump;
            }
          }
        } else if (type === "[object String]") {
          if (state.tag !== "?") {
            writeScalar(state, state.dump, level, iskey);
          }
        } else {
          if (state.skipInvalid) return false;
          throw new YAMLException("unacceptable kind of an object to dump " + type);
        }
        if (state.tag !== null && state.tag !== "?") {
          state.dump = "!<" + state.tag + "> " + state.dump;
        }
      }
      return true;
    }
    function getDuplicateReferences(object, state) {
      var objects = [], duplicatesIndexes = [], index, length;
      inspectNode(object, objects, duplicatesIndexes);
      for (index = 0, length = duplicatesIndexes.length; index < length; index += 1) {
        state.duplicates.push(objects[duplicatesIndexes[index]]);
      }
      state.usedDuplicates = new Array(length);
    }
    function inspectNode(object, objects, duplicatesIndexes) {
      var objectKeyList, index, length;
      if (object !== null && typeof object === "object") {
        index = objects.indexOf(object);
        if (index !== -1) {
          if (duplicatesIndexes.indexOf(index) === -1) {
            duplicatesIndexes.push(index);
          }
        } else {
          objects.push(object);
          if (Array.isArray(object)) {
            for (index = 0, length = object.length; index < length; index += 1) {
              inspectNode(object[index], objects, duplicatesIndexes);
            }
          } else {
            objectKeyList = Object.keys(object);
            for (index = 0, length = objectKeyList.length; index < length; index += 1) {
              inspectNode(object[objectKeyList[index]], objects, duplicatesIndexes);
            }
          }
        }
      }
    }
    function dump(input, options2) {
      options2 = options2 || {};
      var state = new State(options2);
      if (!state.noRefs) getDuplicateReferences(input, state);
      if (writeNode(state, 0, input, true, true)) return state.dump + "\n";
      return "";
    }
    function safeDump(input, options2) {
      return dump(input, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options2));
    }
    module2.exports.dump = dump;
    module2.exports.safeDump = safeDump;
  }
});

// node_modules/js-yaml/lib/js-yaml.js
var require_js_yaml = __commonJS({
  "node_modules/js-yaml/lib/js-yaml.js"(exports2, module2) {
    "use strict";
    var loader = require_loader();
    var dumper = require_dumper();
    function deprecated(name) {
      return function() {
        throw new Error("Function " + name + " is deprecated and cannot be used.");
      };
    }
    module2.exports.Type = require_type();
    module2.exports.Schema = require_schema();
    module2.exports.FAILSAFE_SCHEMA = require_failsafe();
    module2.exports.JSON_SCHEMA = require_json();
    module2.exports.CORE_SCHEMA = require_core();
    module2.exports.DEFAULT_SAFE_SCHEMA = require_default_safe();
    module2.exports.DEFAULT_FULL_SCHEMA = require_default_full();
    module2.exports.load = loader.load;
    module2.exports.loadAll = loader.loadAll;
    module2.exports.safeLoad = loader.safeLoad;
    module2.exports.safeLoadAll = loader.safeLoadAll;
    module2.exports.dump = dumper.dump;
    module2.exports.safeDump = dumper.safeDump;
    module2.exports.YAMLException = require_exception();
    module2.exports.MINIMAL_SCHEMA = require_failsafe();
    module2.exports.SAFE_SCHEMA = require_default_safe();
    module2.exports.DEFAULT_SCHEMA = require_default_full();
    module2.exports.scan = deprecated("scan");
    module2.exports.parse = deprecated("parse");
    module2.exports.compose = deprecated("compose");
    module2.exports.addConstructor = deprecated("addConstructor");
  }
});

// node_modules/js-yaml/index.js
var require_js_yaml2 = __commonJS({
  "node_modules/js-yaml/index.js"(exports2, module2) {
    "use strict";
    var yaml3 = require_js_yaml();
    module2.exports = yaml3;
  }
});

// node_modules/gray-matter/lib/engines.js
var require_engines = __commonJS({
  "node_modules/gray-matter/lib/engines.js"(exports, module) {
    "use strict";
    var yaml = require_js_yaml2();
    var engines = exports = module.exports;
    engines.yaml = {
      parse: yaml.safeLoad.bind(yaml),
      stringify: yaml.safeDump.bind(yaml)
    };
    engines.json = {
      parse: JSON.parse.bind(JSON),
      stringify: function(obj, options2) {
        const opts = Object.assign({ replacer: null, space: 2 }, options2);
        return JSON.stringify(obj, opts.replacer, opts.space);
      }
    };
    engines.javascript = {
      parse: function parse(str, options, wrap) {
        try {
          if (wrap !== false) {
            str = "(function() {\nreturn " + str.trim() + ";\n}());";
          }
          return eval(str) || {};
        } catch (err) {
          if (wrap !== false && /(unexpected|identifier)/i.test(err.message)) {
            return parse(str, options, false);
          }
          throw new SyntaxError(err);
        }
      },
      stringify: function() {
        throw new Error("stringifying JavaScript is not supported");
      }
    };
  }
});

// node_modules/strip-bom-string/index.js
var require_strip_bom_string = __commonJS({
  "node_modules/strip-bom-string/index.js"(exports2, module2) {
    "use strict";
    module2.exports = function(str3) {
      if (typeof str3 === "string" && str3.charAt(0) === "\uFEFF") {
        return str3.slice(1);
      }
      return str3;
    };
  }
});

// node_modules/gray-matter/lib/utils.js
var require_utils = __commonJS({
  "node_modules/gray-matter/lib/utils.js"(exports2) {
    "use strict";
    var stripBom = require_strip_bom_string();
    var typeOf = require_kind_of();
    exports2.define = function(obj, key, val) {
      Reflect.defineProperty(obj, key, {
        enumerable: false,
        configurable: true,
        writable: true,
        value: val
      });
    };
    exports2.isBuffer = function(val) {
      return typeOf(val) === "buffer";
    };
    exports2.isObject = function(val) {
      return typeOf(val) === "object";
    };
    exports2.toBuffer = function(input) {
      return typeof input === "string" ? Buffer.from(input) : input;
    };
    exports2.toString = function(input) {
      if (exports2.isBuffer(input)) return stripBom(String(input));
      if (typeof input !== "string") {
        throw new TypeError("expected input to be a string or buffer");
      }
      return stripBom(input);
    };
    exports2.arrayify = function(val) {
      return val ? Array.isArray(val) ? val : [val] : [];
    };
    exports2.startsWith = function(str3, substr, len) {
      if (typeof len !== "number") len = substr.length;
      return str3.slice(0, len) === substr;
    };
  }
});

// node_modules/gray-matter/lib/defaults.js
var require_defaults = __commonJS({
  "node_modules/gray-matter/lib/defaults.js"(exports2, module2) {
    "use strict";
    var engines2 = require_engines();
    var utils = require_utils();
    module2.exports = function(options2) {
      const opts = Object.assign({}, options2);
      opts.delimiters = utils.arrayify(opts.delims || opts.delimiters || "---");
      if (opts.delimiters.length === 1) {
        opts.delimiters.push(opts.delimiters[0]);
      }
      opts.language = (opts.language || opts.lang || "yaml").toLowerCase();
      opts.engines = Object.assign({}, engines2, opts.parsers, opts.engines);
      return opts;
    };
  }
});

// node_modules/gray-matter/lib/engine.js
var require_engine = __commonJS({
  "node_modules/gray-matter/lib/engine.js"(exports2, module2) {
    "use strict";
    module2.exports = function(name, options2) {
      let engine = options2.engines[name] || options2.engines[aliase(name)];
      if (typeof engine === "undefined") {
        throw new Error('gray-matter engine "' + name + '" is not registered');
      }
      if (typeof engine === "function") {
        engine = { parse: engine };
      }
      return engine;
    };
    function aliase(name) {
      switch (name.toLowerCase()) {
        case "js":
        case "javascript":
          return "javascript";
        case "coffee":
        case "coffeescript":
        case "cson":
          return "coffee";
        case "yaml":
        case "yml":
          return "yaml";
        default: {
          return name;
        }
      }
    }
  }
});

// node_modules/gray-matter/lib/stringify.js
var require_stringify = __commonJS({
  "node_modules/gray-matter/lib/stringify.js"(exports2, module2) {
    "use strict";
    var typeOf = require_kind_of();
    var getEngine = require_engine();
    var defaults = require_defaults();
    module2.exports = function(file, data, options2) {
      if (data == null && options2 == null) {
        switch (typeOf(file)) {
          case "object":
            data = file.data;
            options2 = {};
            break;
          case "string":
            return file;
          default: {
            throw new TypeError("expected file to be a string or object");
          }
        }
      }
      const str3 = file.content;
      const opts = defaults(options2);
      if (data == null) {
        if (!opts.data) return file;
        data = opts.data;
      }
      const language = file.language || opts.language;
      const engine = getEngine(language, opts);
      if (typeof engine.stringify !== "function") {
        throw new TypeError('expected "' + language + '.stringify" to be a function');
      }
      data = Object.assign({}, file.data, data);
      const open2 = opts.delimiters[0];
      const close = opts.delimiters[1];
      const matter2 = engine.stringify(data, options2).trim();
      let buf = "";
      if (matter2 !== "{}") {
        buf = newline(open2) + newline(matter2) + newline(close);
      }
      if (typeof file.excerpt === "string" && file.excerpt !== "") {
        if (str3.indexOf(file.excerpt.trim()) === -1) {
          buf += newline(file.excerpt) + newline(close);
        }
      }
      return buf + newline(str3);
    };
    function newline(str3) {
      return str3.slice(-1) !== "\n" ? str3 + "\n" : str3;
    }
  }
});

// node_modules/gray-matter/lib/excerpt.js
var require_excerpt = __commonJS({
  "node_modules/gray-matter/lib/excerpt.js"(exports2, module2) {
    "use strict";
    var defaults = require_defaults();
    module2.exports = function(file, options2) {
      const opts = defaults(options2);
      if (file.data == null) {
        file.data = {};
      }
      if (typeof opts.excerpt === "function") {
        return opts.excerpt(file, opts);
      }
      const sep2 = file.data.excerpt_separator || opts.excerpt_separator;
      if (sep2 == null && (opts.excerpt === false || opts.excerpt == null)) {
        return file;
      }
      const delimiter = typeof opts.excerpt === "string" ? opts.excerpt : sep2 || opts.delimiters[0];
      const idx = file.content.indexOf(delimiter);
      if (idx !== -1) {
        file.excerpt = file.content.slice(0, idx);
      }
      return file;
    };
  }
});

// node_modules/gray-matter/lib/to-file.js
var require_to_file = __commonJS({
  "node_modules/gray-matter/lib/to-file.js"(exports2, module2) {
    "use strict";
    var typeOf = require_kind_of();
    var stringify = require_stringify();
    var utils = require_utils();
    module2.exports = function(file) {
      if (typeOf(file) !== "object") {
        file = { content: file };
      }
      if (typeOf(file.data) !== "object") {
        file.data = {};
      }
      if (file.contents && file.content == null) {
        file.content = file.contents;
      }
      utils.define(file, "orig", utils.toBuffer(file.content));
      utils.define(file, "language", file.language || "");
      utils.define(file, "matter", file.matter || "");
      utils.define(file, "stringify", function(data, options2) {
        if (options2 && options2.language) {
          file.language = options2.language;
        }
        return stringify(file, data, options2);
      });
      file.content = utils.toString(file.content);
      file.isEmpty = false;
      file.excerpt = "";
      return file;
    };
  }
});

// node_modules/gray-matter/lib/parse.js
var require_parse = __commonJS({
  "node_modules/gray-matter/lib/parse.js"(exports2, module2) {
    "use strict";
    var getEngine = require_engine();
    var defaults = require_defaults();
    module2.exports = function(language, str3, options2) {
      const opts = defaults(options2);
      const engine = getEngine(language, opts);
      if (typeof engine.parse !== "function") {
        throw new TypeError('expected "' + language + '.parse" to be a function');
      }
      return engine.parse(str3, opts);
    };
  }
});

// node_modules/gray-matter/index.js
var require_gray_matter = __commonJS({
  "node_modules/gray-matter/index.js"(exports2, module2) {
    "use strict";
    var fs29 = __require("fs");
    var sections = require_section_matter();
    var defaults = require_defaults();
    var stringify = require_stringify();
    var excerpt = require_excerpt();
    var engines2 = require_engines();
    var toFile = require_to_file();
    var parse2 = require_parse();
    var utils = require_utils();
    function matter2(input, options2) {
      if (input === "") {
        return { data: {}, content: input, excerpt: "", orig: input };
      }
      let file = toFile(input);
      const cached = matter2.cache[file.content];
      if (!options2) {
        if (cached) {
          file = Object.assign({}, cached);
          file.orig = cached.orig;
          return file;
        }
        matter2.cache[file.content] = file;
      }
      return parseMatter(file, options2);
    }
    function parseMatter(file, options2) {
      const opts = defaults(options2);
      const open2 = opts.delimiters[0];
      const close = "\n" + opts.delimiters[1];
      let str3 = file.content;
      if (opts.language) {
        file.language = opts.language;
      }
      const openLen = open2.length;
      if (!utils.startsWith(str3, open2, openLen)) {
        excerpt(file, opts);
        return file;
      }
      if (str3.charAt(openLen) === open2.slice(-1)) {
        return file;
      }
      str3 = str3.slice(openLen);
      const len = str3.length;
      const language = matter2.language(str3, opts);
      if (language.name) {
        file.language = language.name;
        str3 = str3.slice(language.raw.length);
      }
      let closeIndex = str3.indexOf(close);
      if (closeIndex === -1) {
        closeIndex = len;
      }
      file.matter = str3.slice(0, closeIndex);
      const block = file.matter.replace(/^\s*#[^\n]+/gm, "").trim();
      if (block === "") {
        file.isEmpty = true;
        file.empty = file.content;
        file.data = {};
      } else {
        file.data = parse2(file.language, file.matter, opts);
      }
      if (closeIndex === len) {
        file.content = "";
      } else {
        file.content = str3.slice(closeIndex + close.length);
        if (file.content[0] === "\r") {
          file.content = file.content.slice(1);
        }
        if (file.content[0] === "\n") {
          file.content = file.content.slice(1);
        }
      }
      excerpt(file, opts);
      if (opts.sections === true || typeof opts.section === "function") {
        sections(file, opts.section);
      }
      return file;
    }
    matter2.engines = engines2;
    matter2.stringify = function(file, data, options2) {
      if (typeof file === "string") file = matter2(file, options2);
      return stringify(file, data, options2);
    };
    matter2.read = function(filepath, options2) {
      const str3 = fs29.readFileSync(filepath, "utf8");
      const file = matter2(str3, options2);
      file.path = filepath;
      return file;
    };
    matter2.test = function(str3, options2) {
      return utils.startsWith(str3, defaults(options2).delimiters[0]);
    };
    matter2.language = function(str3, options2) {
      const opts = defaults(options2);
      const open2 = opts.delimiters[0];
      if (matter2.test(str3)) {
        str3 = str3.slice(open2.length);
      }
      const language = str3.slice(0, str3.search(/\r?\n/));
      return {
        raw: language,
        name: language ? language.trim() : ""
      };
    };
    matter2.cache = {};
    matter2.clearCache = function() {
      matter2.cache = {};
    };
    module2.exports = matter2;
  }
});

// src/lib/gray-matter-nocache.ts
var gray_matter_nocache_exports = {};
__export(gray_matter_nocache_exports, {
  FENCE_REFUSAL: () => FENCE_REFUSAL,
  isFenceRefusal: () => isFenceRefusal,
  parseFrontmatter: () => parseFrontmatter,
  parseFrontmatterUntyped: () => parseFrontmatterUntyped,
  refuseLanguageFence: () => refuseLanguageFence
});
function isFenceRefusal(message) {
  return typeof message === "string" && message.startsWith(FENCE_REFUSAL);
}
function refuseLanguageFence(raw, filePath) {
  const text = raw.charCodeAt(0) === 65279 ? raw.slice(1) : raw;
  if (!text.startsWith("---") || text.charAt(3) === "-") return;
  const eol = text.search(/\r?\n/);
  const rest2 = text.slice(3, eol < 0 ? void 0 : eol).replace(/[ \t\r]+$/, "");
  if (rest2 === "") return;
  const language = rest2.replace(UNPRINTABLE, "").trim();
  throw new Error(`${FENCE_REFUSAL} (${language}); only a bare --- is allowed \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
}
function parseFrontmatter(raw, filePath) {
  refuseLanguageFence(raw, filePath);
  const parsed = (0, import_gray_matter.default)(raw, MATTER_OPTIONS);
  const data = parsed.data;
  if (data !== void 0 && data !== null && (typeof data !== "object" || Array.isArray(data))) {
    throw new Error(`frontmatter is not a mapping \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
  }
  return { data: data ?? {}, content: parsed.content ?? "" };
}
function parseFrontmatterUntyped(raw, filePath) {
  refuseLanguageFence(raw, filePath);
  const data = (0, import_gray_matter.default)(raw, UNTYPED_OPTIONS).data;
  if (data === void 0 || data === null) return {};
  if (typeof data !== "object" || Array.isArray(data)) throw new Error(`frontmatter is not a mapping \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
  return data;
}
var import_gray_matter, import_js_yaml, yaml2, refuseEngine, MATTER_OPTIONS, FENCE_REFUSAL, UNPRINTABLE, UNTYPED_OPTIONS;
var init_gray_matter_nocache = __esm({
  "src/lib/gray-matter-nocache.ts"() {
    import_gray_matter = __toESM(require_gray_matter(), 1);
    import_js_yaml = __toESM(require_js_yaml2(), 1);
    yaml2 = import_js_yaml.default;
    refuseEngine = (language) => () => {
      throw new Error(`frontmatter engine "${language}" is disabled: frontmatter must never execute code (TRDD-COME41V8)`);
    };
    MATTER_OPTIONS = {
      engines: {
        javascript: refuseEngine("javascript"),
        js: refuseEngine("js"),
        coffee: refuseEngine("coffee"),
        coffeescript: refuseEngine("coffeescript"),
        cson: refuseEngine("cson")
      }
    };
    FENCE_REFUSAL = "frontmatter fence names a language";
    UNPRINTABLE = /[\p{Cc}\p{Cf}]/gu;
    UNTYPED_OPTIONS = {
      // `as object`: gray-matter's types want an object back; a non-mapping result is caught by the caller above.
      engines: { ...MATTER_OPTIONS.engines, yaml: (block) => yaml2.safeLoad(block, { schema: yaml2.FAILSAFE_SCHEMA }) }
    };
  }
});

// src/lib/pillar/store.ts
import fs3 from "fs";
import path4 from "path";
function assertCorpusRoot(root, kind) {
  let st;
  try {
    st = fs3.statSync(root);
  } catch (err) {
    const code = err?.code;
    throw new Error(
      code === "ENOENT" ? `no ${kind.label} corpus at ${root} \u2014 wrong working directory, or pass --design-dir` : `cannot stat ${kind.label} corpus ${root}: ${err.message}`
    );
  }
  if (!st.isDirectory()) throw new Error(`${kind.label} corpus path is not a directory: ${root}`);
}
function listDocuments(root, kind, zone) {
  const dir = zone ? path4.join(root, zone) : root;
  let names;
  try {
    names = fs3.readdirSync(dir);
  } catch (err) {
    if (err?.code === "ENOENT") return [];
    throw new Error(`cannot read ${kind.label} zone ${dir}: ${err.message}`);
  }
  return names.filter((n) => kind.isDocument(n)).sort().map((n) => path4.join(dir, n));
}
function readDocument(filePath, kind, zone) {
  let raw;
  try {
    raw = fs3.readFileSync(filePath, "utf-8");
  } catch (err) {
    if (err?.code === "ENOENT") return null;
    throw new Error(`cannot read ${kind.label} ${filePath}: ${err.message}`);
  }
  let data = {};
  let content = "";
  let parseError;
  try {
    const parsed = parseFrontmatter(raw, filePath);
    data = parsed.data;
    content = parsed.content;
  } catch (err) {
    data = {};
    content = raw;
    parseError = err?.message || String(err);
  }
  return {
    kind: kind.name,
    zone,
    filePath,
    frontmatter: data,
    body: content,
    bodyLineOffset: bodyLineOffset(raw, content),
    ...parseError ? { parseError } : {}
  };
}
function bodyLineOffset(raw, content) {
  if (!raw.endsWith(content)) return 0;
  const prefix = raw.slice(0, raw.length - content.length);
  return prefix.split("\n").length - 1;
}
function* walkDocuments(root, kind, zones) {
  for (const zone of zones ?? kind.zones) {
    for (const file of listDocuments(root, kind, zone)) {
      const doc = readDocument(file, kind, zone);
      if (doc) yield doc;
    }
  }
}
function* recordsOf(doc, kind) {
  const base = {
    kind: kind.name,
    zone: doc.zone,
    filePath: doc.filePath,
    frontmatter: doc.frontmatter,
    ...doc.parseError ? { parseError: doc.parseError } : {}
  };
  if (kind.source.mode === "per-document") {
    const id = kind.source.idFromFilename(path4.basename(doc.filePath));
    if (id) yield { ...base, id, line: null, text: doc.body };
    return;
  }
  const { declarationRe, idFromMatch, preferDeclaration } = kind.source;
  const lines = doc.body.split("\n");
  if (!preferDeclaration) {
    for (let i = 0; i < lines.length; i++) {
      const m = declarationRe.exec(lines[i]);
      if (m) yield { ...base, id: idFromMatch(m), line: i + 1 + doc.bodyLineOffset, text: lines[i] };
    }
    return;
  }
  const winners = /* @__PURE__ */ new Map();
  for (let i = 0; i < lines.length; i++) {
    const m = declarationRe.exec(lines[i]);
    if (!m) continue;
    const id = idFromMatch(m);
    const key = kind.normalizeId(id);
    const preferred = preferDeclaration.test(lines[i]);
    const prev = winners.get(key);
    if (!prev || !prev.preferred && preferred) winners.set(key, { i, id, preferred });
  }
  for (const w of [...winners.values()].sort((a, b) => a.i - b.i)) {
    yield { ...base, id: w.id, line: w.i + 1 + doc.bodyLineOffset, text: lines[w.i] };
  }
}
function* walkRecords(root, kind, zones) {
  for (const doc of walkDocuments(root, kind, zones)) {
    yield* recordsOf(doc, kind);
  }
}
function findRecord(root, kind, id) {
  const want = kind.normalizeId(id);
  if (kind.source.mode === "per-document") {
    const { idFromFilename: idFromFilename2 } = kind.source;
    for (const zone of kind.zones) {
      for (const file of listDocuments(root, kind, zone)) {
        const found2 = idFromFilename2(path4.basename(file));
        if (found2 && kind.normalizeId(found2) === want) {
          const doc = readDocument(file, kind, zone);
          if (!doc) return null;
          for (const rec of recordsOf(doc, kind)) return rec;
        }
      }
    }
    return null;
  }
  for (const rec of walkRecords(root, kind)) {
    if (kind.normalizeId(rec.id) === want) return rec;
  }
  return null;
}
var init_store = __esm({
  "src/lib/pillar/store.ts"() {
    init_gray_matter_nocache();
  }
});

// src/types/task.ts
var DEFAULT_STATUSES;
var init_task = __esm({
  "src/types/task.ts"() {
    DEFAULT_STATUSES = [
      "backburner",
      "approval",
      "design",
      "design_ai_review",
      "design_human_review",
      "todo",
      "verify_assumptions",
      "plan",
      "dispatch",
      "dev",
      "testing",
      "ai_review",
      "human_review",
      "complete",
      "publish",
      "published",
      "deploy",
      "live",
      "live_auditing",
      "blocked",
      "failed",
      "superseded"
    ];
  }
});

// src/lib/trdd-vocabulary.ts
var trdd_vocabulary_exports = {};
__export(trdd_vocabulary_exports, {
  AUTHORITY_RANK: () => AUTHORITY_RANK,
  BRACKET_COLUMNS: () => BRACKET_COLUMNS,
  COMPLETION_CLAIMING_COLUMNS: () => COMPLETION_CLAIMING_COLUMNS,
  DECISION_BLOCKER_PREFIX: () => DECISION_BLOCKER_PREFIX,
  DEFINITIVE_COLUMNS: () => DEFINITIVE_COLUMNS,
  SHIPPED: () => SHIPPED,
  TERMINAL_DONE: () => TERMINAL_DONE,
  TIER_TO_REQUIREMENT: () => TIER_TO_REQUIREMENT,
  TRDD_IDENTITY_FORMS: () => TRDD_IDENTITY_FORMS,
  TRDD_STATUSES: () => TRDD_STATUSES,
  V1_STATUS_TO_COLUMN: () => V1_STATUS_TO_COLUMN,
  VALID_COLUMNS: () => VALID_COLUMNS,
  WORKING_COLUMNS: () => WORKING_COLUMNS,
  blockedWithoutBlockerViolation: () => blockedWithoutBlockerViolation,
  bodyClaimVerdict: () => bodyClaimVerdict,
  decisionBlockerViolation: () => decisionBlockerViolation,
  defaultColumnForMissing: () => defaultColumnForMissing,
  expectedZone: () => expectedZone,
  formatTrddIdentity: () => formatTrddIdentity,
  frontmatterDay: () => frontmatterDay,
  isDecisionBlocker: () => isDecisionBlocker,
  isDefinitiveCard: () => isDefinitiveCard,
  isFlockChildOpen: () => isFlockChildOpen,
  isParkedByOtherForm: () => isParkedByOtherForm,
  isPipelineStateValue: () => isPipelineStateValue,
  isRecordedSuccessor: () => isRecordedSuccessor,
  parkReason: () => parkReason,
  parseDecisionBlocker: () => parseDecisionBlocker,
  parseTrddIdentity: () => parseTrddIdentity,
  refValues: () => refValues,
  splitFlowList: () => splitFlowList,
  statusForZone: () => statusForZone,
  unquoteRef: () => unquoteRef
});
function isFlockChildOpen(column, zone) {
  return zone !== "archived" && !TERMINAL_DONE.has(column);
}
function isRecordedSuccessor(parentId, childId, parentSupersededBy, childSupersedes) {
  return parentSupersededBy.includes(childId) || childSupersedes.includes(parentId);
}
function isDefinitiveCard(column, zone) {
  return DEFINITIVE_COLUMNS.has(column) || zone === "archived";
}
function defaultColumnForMissing(fm) {
  const truthy = (v) => v === true || String(v ?? "").trim().toLowerCase() === "true";
  if (!truthy(fm["approved"])) return "backburner";
  return truthy(fm["design-included"]) ? "design_ai_review" : "design";
}
function isPipelineStateValue(raw) {
  const key = raw.trim().toLowerCase();
  if (!key) return false;
  return Boolean(V1_STATUS_TO_COLUMN[key]) || VALID_COLUMNS.includes(key);
}
function bodyClaimKey(claim) {
  return claim.split(/\s+[—–]\s+|\s+-\s+|[.(]/)[0].trim().toLowerCase().replace(/\s+/g, "-");
}
function bodyClaimVerdict(claim, column) {
  if (!claim || !column) return "unprovable";
  const key = bodyClaimKey(claim);
  if (key === "done") {
    return TERMINAL_DONE.has(column) ? "agrees" : "unprovable";
  }
  const inV1 = V1_STATUS_TO_COLUMN[key] !== void 0;
  const inVocab = VALID_COLUMNS.includes(key);
  if (!inV1 && !inVocab) return "unprovable";
  if (key === column || V1_STATUS_TO_COLUMN[key] === column) return "agrees";
  return "contradicts";
}
function expectedZone(column, fm) {
  if (column === "proposal") return "proposals";
  if (column === "refused") return "proposals";
  if (["completed", "cancelled", "superseded", "published", "live"].includes(column)) return "archived";
  if (column === "complete") {
    const via = String(fm["release-via"] ?? "none").trim();
    return via === "none" || via === "" ? "archived" : null;
  }
  if (WORKING_COLUMNS.includes(column)) return "tasks";
  return null;
}
function frontmatterDay(v) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? "" : v.toISOString().slice(0, 10);
  return String(v ?? "").trim().match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? "";
}
function parkReason(fm, todayDay) {
  const rawLabels = fm["labels"];
  const labels = (Array.isArray(rawLabels) ? rawLabels.map(String) : String(rawLabels ?? "").replace(/^\s*\[|\]\s*$/g, "").split(",")).map((l) => l.trim().toLowerCase()).filter(Boolean);
  const reviewAfter = frontmatterDay(fm["review-after"]);
  if (reviewAfter !== "" && reviewAfter > todayDay) return "review-after";
  if (labels.includes("hub-blocked")) return "hub-blocked";
  if (labels.includes("fleet-ask")) return "fleet-ask";
  return null;
}
function isParkedByOtherForm(fm, todayDay) {
  return parkReason(fm, todayDay) !== null;
}
function statusForZone(zone) {
  return ZONE_TO_STATUS[zone];
}
function parseTrddIdentity(raw) {
  const v = raw.trim();
  if (v === "user") return { kind: "user" };
  const m = MAIN_AGENT_IDENTITY.exec(v);
  if (m) return { kind: "main-agent", projectId: m[1] };
  const a = AGENT_IDENTITY.exec(v);
  if (a) return { kind: "agent", name: a[1], uuid: a[2].toLowerCase() };
  return null;
}
function formatTrddIdentity(id) {
  if (id.kind === "user") return "user";
  if (id.kind === "main-agent") return `main-agent@${id.projectId}`;
  return `${id.name}#${id.uuid}`;
}
function unquoteRef(raw) {
  const s = raw.trim();
  if (s.length >= 2) {
    const first = s[0];
    if ((first === '"' || first === "'") && s[s.length - 1] === first) return s.slice(1, -1).trim();
  }
  return s;
}
function parseDecisionBlocker(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw;
    const keys = Object.keys(obj);
    if (keys.length !== 1) return null;
    const key = keys[0];
    if (key.toLowerCase() !== DECISION_BLOCKER_PREFIX.slice(0, -1)) return null;
    const who2 = obj[key] === null || obj[key] === void 0 ? "" : String(obj[key]).trim();
    return { who: who2 };
  }
  if (typeof raw !== "string") return null;
  const s = unquoteRef(raw);
  if (!s.toLowerCase().startsWith(DECISION_BLOCKER_PREFIX)) return null;
  const who = s.slice(DECISION_BLOCKER_PREFIX.length).trim();
  return { who };
}
function isDecisionBlocker(raw) {
  return parseDecisionBlocker(raw) !== null;
}
function refValues(v) {
  const one = (x) => {
    if (x === null || x === void 0) return null;
    if (typeof x === "string") {
      const s = x.trim();
      return s && s.toLowerCase() !== "null" ? s : null;
    }
    if (typeof x === "object" && !Array.isArray(x)) {
      const obj = x;
      const keys = Object.keys(obj);
      if (keys.length === 1 && keys[0].toLowerCase() === DECISION_BLOCKER_PREFIX.slice(0, -1)) {
        const who = obj[keys[0]] === null || obj[keys[0]] === void 0 ? "" : String(obj[keys[0]]).trim();
        return `${DECISION_BLOCKER_PREFIX}${who}`;
      }
      return null;
    }
    return String(x).trim() || null;
  };
  if (Array.isArray(v)) return v.map(one).filter((x) => x !== null);
  const single = one(v);
  return single === null ? [] : [single];
}
function splitFlowList(raw) {
  if (raw !== null && typeof raw === "object") return refValues(raw);
  const trimmed = (raw === null || raw === void 0 ? "" : String(raw)).trim();
  if (!trimmed || trimmed === "[]" || trimmed.toLowerCase() === "null") return [];
  const inner = trimmed.startsWith("[") && trimmed.endsWith("]") ? trimmed.slice(1, -1) : trimmed;
  return inner.split(",").map((s) => unquoteRef(s)).filter(Boolean);
}
function decisionBlockerViolation(field, raw) {
  if (field !== "blocked-by") return null;
  for (const entry of splitFlowList(raw)) {
    if (!isDecisionBlocker(entry)) continue;
    const who = parseDecisionBlocker(entry)?.who ?? "";
    if (who === "") {
      return `"${field}" carries a MALFORMED decision ref (${JSON.stringify(entry)}) \u2014 no text after the colon, so it names nobody. Write \`decision:<who>\` (who owes the decision). A decision never auto-clears, so a malformed one leaves the card blocked forever`;
    }
  }
  return null;
}
function blockedWithoutBlockerViolation(column, blockedByRaw) {
  if (column !== "blocked" || splitFlowList(blockedByRaw).length > 0) return null;
  return '"blocked-by" would be empty while column is "blocked" \u2014 a blocked card must name its blocker. To unblock it, use `trddgrep move <id> <col> --clear-blocker`, which clears blocked-by and moves the card out of blocked in one transition';
}
var V1_STATUS_TO_COLUMN, TERMINAL_DONE, COMPLETION_CLAIMING_COLUMNS, DEFINITIVE_COLUMNS, SHIPPED, BRACKET_COLUMNS, VALID_COLUMNS, WORKING_COLUMNS, AUTHORITY_RANK, TIER_TO_REQUIREMENT, TRDD_STATUSES, ZONE_TO_STATUS, MAIN_AGENT_IDENTITY, AGENT_IDENTITY, TRDD_IDENTITY_FORMS, DECISION_BLOCKER_PREFIX;
var init_trdd_vocabulary = __esm({
  "src/lib/trdd-vocabulary.ts"() {
    init_task();
    V1_STATUS_TO_COLUMN = {
      "not-started": "backburner",
      "in-progress": "dev",
      completed: "complete",
      failed: "failed",
      blocked: "blocked",
      superseded: "superseded",
      // Not one of the six documented v1 values — a hand-written v2 folder-lifecycle
      // state in a v1 `status:` field. It is in the corpus (TRDD-1d4ea74e, the
      // package-manager migration the USER declined), and an unmapped status reads as
      // column '', which puts the card on no board at all. Map what exists, not what
      // the enum says should exist.
      cancelled: "cancelled"
    };
    TERMINAL_DONE = /* @__PURE__ */ new Set([
      "complete",
      "completed",
      "published",
      "live",
      "superseded"
    ]);
    COMPLETION_CLAIMING_COLUMNS = /* @__PURE__ */ new Set([
      "complete",
      "completed",
      "published",
      "live"
    ]);
    DEFINITIVE_COLUMNS = /* @__PURE__ */ new Set([
      "complete",
      "completed",
      "superseded",
      "published",
      "live",
      "cancelled"
    ]);
    SHIPPED = /* @__PURE__ */ new Set([
      "complete",
      "completed",
      "published",
      "live"
    ]);
    BRACKET_COLUMNS = ["proposal", "planned", "refused", "completed", "cancelled"];
    VALID_COLUMNS = [...DEFAULT_STATUSES, ...BRACKET_COLUMNS];
    WORKING_COLUMNS = DEFAULT_STATUSES.filter(
      (c) => !["complete", "published", "live", "superseded"].includes(c)
    ).concat("planned");
    AUTHORITY_RANK = {
      none: 0,
      orchestrator: 1,
      "chief-of-staff": 2,
      manager: 3,
      user: 4,
      maestro: 4
      // the human owner, as this project names them
    };
    TIER_TO_REQUIREMENT = {
      "0": "none",
      "1": "chief-of-staff",
      "2": "manager",
      "3": "user"
    };
    TRDD_STATUSES = ["proposed", "tasked", "archived"];
    ZONE_TO_STATUS = {
      proposals: "proposed",
      tasks: "tasked",
      archived: "archived"
    };
    MAIN_AGENT_IDENTITY = /^main-agent@([A-Za-z0-9][A-Za-z0-9._-]*)$/;
    AGENT_IDENTITY = /^([A-Za-z0-9_][A-Za-z0-9._-]*)#([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
    TRDD_IDENTITY_FORMS = "`user` | `main-agent@<project-id>` | `<agent-name>#<agent-uuid>`";
    DECISION_BLOCKER_PREFIX = "decision:";
  }
});

// src/lib/trdd-body.ts
function bodyStartIndex(lines) {
  if (lines[0]?.trimEnd() !== "---") return 0;
  const close = lines.findIndex((l, i) => i > 0 && l.trimEnd() === "---");
  return close === -1 ? null : close + 1;
}
function bodyStateClaimLines(lines) {
  const start = bodyStartIndex(lines);
  if (start === null) return [];
  const claims = [];
  let inFence = false;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || /^\s*>/.test(line)) continue;
    const claim = parseBodyStateClaimLine(line);
    if (claim !== null) claims.push({ index: i, claim });
  }
  return claims;
}
function parseBodyStateClaimLine(line) {
  if (line === void 0) return null;
  const m = line.match(/^\s*(?:\*\*(?:Status|Column):\*\*|(?:Status|Column):)\s*(\S.*)$/i);
  return m ? (m[1] ?? "").trim() : null;
}
function acceptanceBoxes(lines) {
  const start = bodyStartIndex(lines);
  if (start === null) return [];
  const boxes = [];
  let inFence = false;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(\s*[-*]\s\[)([ xX~])(\].*)$/);
    if (!m) continue;
    boxes.push({ index: i, mark: m[2], prefix: m[1], suffix: m[3] });
  }
  return boxes;
}
function countAcceptanceBoxes(body) {
  const boxes = acceptanceBoxes(body.split("\n"));
  return { total: boxes.length, open: boxes.filter((b) => b.mark === " ").length };
}
var init_trdd_body = __esm({
  "src/lib/trdd-body.ts"() {
  }
});

// src/lib/pillar/trdd-candidate.ts
var trdd_candidate_exports = {};
__export(trdd_candidate_exports, {
  RECORD_ONLY_FIELDS: () => RECORD_ONLY_FIELDS,
  WRITE_ONCE_FIELDS: () => WRITE_ONCE_FIELDS,
  archivedCorrectionVerdict: () => archivedCorrectionVerdict,
  archivedEditRefusal: () => archivedEditRefusal,
  archivedWriteRefusal: () => archivedWriteRefusal,
  candidateFrontmatter: () => candidateFrontmatter,
  introducedViolations: () => introducedViolations,
  protectedFieldViolations: () => protectedFieldViolations,
  recordOnlyRefusal: () => recordOnlyRefusal,
  validateTrddCandidate: () => validateTrddCandidate
});
function archivedWriteRefusal(zone, what) {
  return zone === "archived" ? `refusing ${what}: the card is in design/archived/ \u2014 archived cards are immutable, definitive history (TRDD-MQE5D28T D8); nothing may change one, not even \`updated:\` or the Approval log` : null;
}
function archivedCorrectionVerdict(prevLines, nextLines, changedLines, column) {
  if (changedLines.length !== 1) {
    return {
      ok: false,
      reason: "not-a-claim",
      detail: `the exception covers exactly ONE body line, and this edit touches ${changedLines.length} (${changedLines.join(", ")})`
    };
  }
  const lineNo = changedLines[0];
  if (lineNo === void 0) {
    return { ok: false, reason: "not-a-claim", detail: "the edit names no line" };
  }
  const idx = lineNo - 1;
  const prevLine = prevLines[idx];
  const nextLine = nextLines[idx];
  if (prevLine === void 0 || nextLine === void 0) {
    return { ok: false, reason: "not-a-claim", detail: `line ${lineNo} is not in the document` };
  }
  if (prevLine === nextLine) {
    return { ok: false, reason: "not-a-claim", detail: `line ${lineNo} is unchanged \u2014 this is a no-op, not a correction` };
  }
  const claim = parseBodyStateClaimLine(prevLine);
  if (claim === null) {
    return {
      ok: false,
      reason: "not-a-claim",
      detail: `line ${lineNo} carries no pipeline-state claim (${JSON.stringify(prevLine.slice(0, 80))}) \u2014 the exception covers a body line that falsely states the card's own state, and this line states none`
    };
  }
  const verdict = bodyClaimVerdict(claim, column);
  if (verdict === "agrees") {
    return {
      ok: false,
      reason: "agrees",
      detail: `the claim "${claim}" AGREES with \`column: ${column}\` \u2014 it is a redundant second copy, not a false one, and rule 12's exception is for a contradiction`
    };
  }
  if (verdict === "unprovable") {
    return {
      ok: false,
      reason: "unprovable",
      detail: `the claim "${claim}" cannot be MACHINE-VERIFIABLY proven false against \`column: ${column}\` \u2014 it names no pipeline position the vocabulary knows, so a tool cannot prove the contradiction (a human's word is not a proof)`
    };
  }
  if (nextLine.trim() !== "") {
    const nextClaim = parseBodyStateClaimLine(nextLine);
    if (nextClaim === null) {
      return {
        ok: false,
        reason: "not-a-claim",
        detail: `the replacement is arbitrary prose (${JSON.stringify(nextLine.slice(0, 80))}) \u2014 the exception permits REMOVING the false line or CORRECTING it to a claim that agrees with \`column: ${column}\`, and nothing else`
      };
    }
    if (bodyClaimVerdict(nextClaim, column) !== "agrees") {
      return {
        ok: false,
        reason: "not-a-claim",
        detail: `the replacement claims "${nextClaim}", which does not AGREE with \`column: ${column}\` \u2014 the exception permits removing the false line or correcting it to the true position, and nothing else`
      };
    }
  }
  return { ok: true, claim, lineIndex: idx };
}
function archivedEditRefusal(verdict, column) {
  const frozen = "the card is in design/archived/ \u2014 archived cards are immutable, definitive history (TRDD-MQE5D28T D8)";
  if (verdict.reason === "not-a-claim") {
    return `refusing the edit: ${frozen}. The ONE exception IND rule 12 allows is removing (or correcting) a body line that FALSELY and MACHINE-VERIFIABLY contradicts the card's \`column:\` \u2014 and this edit does not qualify: ${verdict.detail}. To be permitted it would have to touch exactly ONE body line carrying a pipeline-state claim whose leading clause names a pipeline position that DIFFERS from \`column: ${column}\`, and replace it either with nothing (a removal) or with a claim that AGREES with that column.`;
  }
  return `refusing the edit: ${frozen}, with ONE exception: a body line that FALSELY and MACHINE-VERIFIABLY contradicts \`column: ${column}\` may be removed or corrected. This edit targets a pipeline-state claim, but it does not qualify: ${verdict.detail}. The check the tool performs is mechanical: the claim's leading clause must name a pipeline position the TRDD vocabulary KNOWS (the ratified column set, or the v1 \`status:\` map), and that position must DIFFER from the card's \`column:\`. A claim that merely disagrees in wording, adds context, or names an action rather than a pipeline position cannot be proven false by a machine, so it is not removable.`;
}
function recordOnlyRefusal(field) {
  return `${field}: is written only by the create/approve code paths, never by a generic field write`;
}
function protectedFieldViolations(prev, next, opts = {}) {
  const before = prev ?? {};
  const after = next ?? {};
  const bad = [];
  for (const field of WRITE_ONCE_FIELDS) {
    const was = before[field] ?? "";
    if (!was || (after[field] ?? "") === was) continue;
    if (field === "created-by" && opts.identityMigration) continue;
    bad.push(`${field}: is write-once \u2014 it was ${JSON.stringify(was)} and may not be changed or removed`);
  }
  for (const field of RECORD_ONLY_FIELDS) {
    if ((after[field] ?? "") !== (before[field] ?? "")) {
      bad.push(recordOnlyRefusal(field));
    }
  }
  return bad;
}
function candidateFrontmatter(lines) {
  if ((lines[0] ?? "").trim() !== "---") return null;
  const fm = {};
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.trim() === "---") return fm;
    const m = line.match(/^([A-Za-z][A-Za-z0-9_-]*):\s?(.*)$/);
    if (m) fm[m[1]] = m[2].trim();
  }
  return null;
}
function validateTrddCandidate(fm, zone) {
  if (fm === null) return ["no frontmatter block \u2014 a TRDD without frontmatter is invisible to every board query"];
  const bad = [];
  const has = (k) => typeof fm[k] === "string" && fm[k] !== "";
  const column = fm["column"] ?? "";
  if (!column) {
    bad.push("no `column:` \u2014 the board has no state to place this card in");
  } else if (!VALID_COLUMNS.includes(column)) {
    bad.push(
      `column ${JSON.stringify(column)} is not one of the ratified values (${VALID_COLUMNS.join(" ")})`
    );
  } else {
    const want = expectedZone(column, fm);
    if (want && want !== zone) {
      bad.push(
        `column '${column}' belongs in design/${want}/ but this file is in design/${zone}/ \u2014 move it with \`trddgrep move\`, which does the column edit and the \`git mv\` as one operation`
      );
    }
  }
  if (has("status") && isPipelineStateValue(fm["status"])) {
    bad.push(
      `status: may not hold the pipeline value ${JSON.stringify(fm["status"])} \u2014 pipeline state lives in a TRDD's column:, never in status:`
    );
  } else if (has("status")) {
    const status = fm["status"];
    if (!TRDD_STATUSES.includes(status)) {
      bad.push(`status ${JSON.stringify(status)} is not a life stage (${TRDD_STATUSES.join(" ")})`);
    } else if (status !== statusForZone(zone)) {
      const home = TRDD_ZONES.find((z) => statusForZone(z) === status);
      bad.push(`status '${status}' belongs in design/${home}/ but this file is in design/${zone}/`);
    }
  }
  if (has("trdd-id") && !ID_RE.test(fm["trdd-id"])) {
    bad.push(
      `trdd-id ${JSON.stringify(fm["trdd-id"])} is not 8-char UPPERCASE base36 \u2014 uppercase is load-bearing: macOS and Windows filenames are case-insensitive, so a lowercase id can fold onto an existing one`
    );
  }
  if (has("title") && fm["title"].includes(":")) {
    bad.push("title contains a colon \u2014 it breaks grep-first flow-style frontmatter parsing");
  }
  for (const field of ["created", "updated", "approval-datetime"]) {
    if (has(field) && !ISO_OFFSET_RE.test(fm[field])) {
      bad.push(
        `${field}: ${JSON.stringify(fm[field])} is not ISO 8601 with a local offset (YYYY-MM-DDTHH:MM:SS\xB1HHMM) \u2014 a bare or \`Z\` stamp sorts the board wrong`
      );
    }
  }
  if (has("blocked-by")) {
    const decisionViolation = decisionBlockerViolation("blocked-by", fm["blocked-by"]);
    if (decisionViolation) bad.push(decisionViolation);
  }
  {
    const blockedViolation = blockedWithoutBlockerViolation(column, fm["blocked-by"] ?? "");
    if (blockedViolation) bad.push(blockedViolation);
  }
  if (has("min-approval-requirement") && !Object.hasOwn(AUTHORITY_RANK, fm["min-approval-requirement"])) {
    bad.push(
      `min-approval-requirement ${JSON.stringify(fm["min-approval-requirement"])} is not a governance title (${Object.keys(AUTHORITY_RANK).join(" ")})`
    );
  }
  return bad;
}
function introducedViolations(prev, next, zone, opts = {}) {
  const before = new Set(validateTrddCandidate(prev, zone));
  return [
    ...validateTrddCandidate(next, zone).filter((v) => !before.has(v)),
    ...protectedFieldViolations(prev, next, opts)
  ];
}
var WRITE_ONCE_FIELDS, RECORD_ONLY_FIELDS, ISO_OFFSET_RE, ID_RE;
var init_trdd_candidate = __esm({
  "src/lib/pillar/trdd-candidate.ts"() {
    init_trdd_vocabulary();
    init_trdd_body();
    init_kinds();
    WRITE_ONCE_FIELDS = ["created-by", "created"];
    RECORD_ONLY_FIELDS = ["approval-judge", "approval-datetime", "mandate", "mandated-by", "verdict-token", "approval-token", "mandate-token"];
    ISO_OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/;
    ID_RE = /^[A-Z0-9]{8}$/;
  }
});

// src/lib/trdd-edit-guard.ts
function normalizeRef(ref) {
  return ref.trim().replace(/^TRDD-/i, "").toUpperCase().slice(0, 8);
}
function parseRefList(raw) {
  return splitFlowList(raw).filter((s) => !isDecisionBlocker(s)).map(normalizeRef).filter(Boolean);
}
function decisionRefsFrom(raw) {
  return splitFlowList(raw).filter((s) => isDecisionBlocker(s));
}
function refsFromCurrentValue(v) {
  if (Array.isArray(v)) {
    return v.filter((x) => !isDecisionBlocker(x)).map((x) => normalizeRef(String(x))).filter(Boolean);
  }
  if (typeof v === "string") return parseRefList(v);
  return [];
}
function decisionRefsFromCurrentValue(v) {
  if (Array.isArray(v)) return v.filter((x) => isDecisionBlocker(x)).map((x) => String(x).trim());
  if (typeof v === "string") return decisionRefsFrom(v);
  return [];
}
function effectiveColumn(fm) {
  const col = fm["column"];
  if (typeof col === "string" && col.trim()) return col.trim();
  const status = fm["status"];
  if (typeof status === "string") {
    const mapped = V1_STATUS_TO_COLUMN[status.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  return "";
}
function isIsoDate(raw) {
  if (!raw.trim()) return false;
  const d = new Date(raw);
  return !Number.isNaN(d.getTime());
}
function validateTrddFieldEdits(fields, current, resolveId, zone) {
  const archived = archivedWriteRefusal(zone, "the field edit");
  if (archived) return { ok: false, error: archived };
  for (const field of WRITE_ONCE_FIELDS) {
    const was = current[field];
    if (field in fields && was !== void 0 && was !== null && String(was).trim() !== "") {
      return { ok: false, error: `"${field}" is write-once \u2014 the card already carries it, and it may not be changed` };
    }
  }
  for (const field of RECORD_ONLY_FIELDS) {
    if (field in fields) {
      return { ok: false, error: recordOnlyRefusal(field) };
    }
  }
  if ("status" in fields) {
    const s = fields["status"].trim();
    if (!TRDD_STATUSES.includes(s) || s !== statusForZone(zone)) {
      return {
        ok: false,
        error: `"status" value "${fields["status"]}" is not this card's life stage \u2014 a card in design/${zone}/ carries status: ${statusForZone(zone)}`
      };
    }
  }
  const currentColumn = effectiveColumn(current);
  if (isDefinitiveCard(currentColumn, zone)) {
    for (const field of Object.keys(fields)) {
      if (!FROZEN_ALLOWED_FIELDS.has(field)) {
        return {
          ok: false,
          error: `TRDD is definitive (column "${currentColumn}" in design/${zone}/) \u2014 never reopened or retried; only "updated" and "superseded-by" may be edited, not "${field}"`
        };
      }
    }
  }
  const merged = { ...current, ...fields };
  const resultColumn = effectiveColumn(merged);
  if (!resultColumn) {
    return {
      ok: false,
      error: `this write would leave "column" ABSENT \u2014 every TRDD must carry a column from the ratified set [${VALID_COLUMNS.join(", ")}]`
    };
  }
  if ("column" in fields && !VALID_COLUMNS.includes(resultColumn)) {
    return {
      ok: false,
      error: `"column" value "${fields["column"]}" is not in the ratified vocabulary [${VALID_COLUMNS.join(", ")}]`
    };
  }
  const columnChanged = resultColumn !== currentColumn;
  if (columnChanged) {
    const wantZone = expectedZone(resultColumn, merged);
    if (wantZone && wantZone !== zone) {
      return {
        ok: false,
        error: `"column" value "${resultColumn}" belongs in design/${wantZone}/, but this TRDD is in design/${zone}/ \u2014 edit does not move folders; use the promote/refuse/archive verb for that transition`
      };
    }
  }
  const resultBlockedBy = "blocked-by" in fields ? parseRefList(fields["blocked-by"]) : refsFromCurrentValue(current["blocked-by"]);
  const resultDecisions = "blocked-by" in fields ? decisionRefsFrom(fields["blocked-by"]) : decisionRefsFromCurrentValue(current["blocked-by"]);
  const resultAllBlockers = [...resultBlockedBy, ...resultDecisions];
  if (resultAllBlockers.length > 0 && resultColumn !== "blocked") {
    return {
      ok: false,
      error: `"blocked-by" is non-empty ([${resultAllBlockers.join(", ")}]) but the resulting column is "${resultColumn}" \u2014 blocked-by non-empty requires column: blocked`
    };
  }
  if (resultAllBlockers.length === 0 && resultColumn === "blocked" && "column" in fields) {
    return {
      ok: false,
      error: `column is being set to "blocked" but "blocked-by" would be empty \u2014 column: blocked requires a non-empty blocked-by`
    };
  }
  if ("blocked-by" in fields && blockedWithoutBlockerViolation(currentColumn, current["blocked-by"]) === null) {
    const blockedViolation = blockedWithoutBlockerViolation(resultColumn, fields["blocked-by"]);
    if (blockedViolation) return { ok: false, error: blockedViolation };
  }
  {
    const raw = "blocked-by" in fields ? fields["blocked-by"] : typeof current["blocked-by"] === "string" ? current["blocked-by"] : "";
    const violation = decisionBlockerViolation("blocked-by", raw);
    if (violation) return { ok: false, error: violation };
  }
  for (const field of REF_FIELDS) {
    if (!(field in fields)) continue;
    for (const ref of parseRefList(fields[field])) {
      if (!resolveId(ref)) {
        return {
          ok: false,
          error: `"${field}" references TRDD-${ref}, which does not resolve to any TRDD in the corpus`
        };
      }
    }
  }
  const mandateRaw = merged["mandate"];
  const mandateIsTrue = mandateRaw === true || mandateRaw === "true";
  if (mandateIsTrue) {
    const byRaw = String(merged["mandated-by"] ?? "").trim().toLowerCase();
    const floorRaw = String(merged["min-approval-requirement"] ?? "none").trim().toLowerCase();
    const rankBy = AUTHORITY_RANK[byRaw === "self" ? "none" : byRaw];
    const rankFloor = AUTHORITY_RANK[floorRaw];
    if (rankBy === void 0 || rankFloor === void 0) {
      return {
        ok: false,
        error: `mandate names an authority the ladder does not know (mandated-by="${byRaw}", min-approval-requirement="${floorRaw}") \u2014 the legal ladder is [${Object.keys(AUTHORITY_RANK).join(", ")}]`
      };
    }
    if (rankBy < rankFloor) {
      return {
        ok: false,
        error: `mandate: true issued by "${byRaw}" (rank ${rankBy}) on a TRDD whose floor is "${floorRaw}" (rank ${rankFloor}) \u2014 that is not an approval, it is a forged one`
      };
    }
  }
  for (const field of DATE_FIELDS) {
    if (!(field in fields)) continue;
    const raw = fields[field];
    if (!isIsoDate(raw)) {
      return { ok: false, error: `"${field}" value "${raw}" does not parse as an ISO-8601 date` };
    }
    if (field === "updated" && new Date(raw).getTime() > Date.now()) {
      return { ok: false, error: `"updated" value "${raw}" is in the future \u2014 never type a timestamp, read the clock` };
    }
  }
  return { ok: true };
}
var REF_FIELDS, DATE_FIELDS, FROZEN_ALLOWED_FIELDS;
var init_trdd_edit_guard = __esm({
  "src/lib/trdd-edit-guard.ts"() {
    init_trdd_vocabulary();
    init_trdd_candidate();
    REF_FIELDS = ["blocked-by", "npt", "eht", "parent-trdd", "supersedes", "superseded-by"];
    DATE_FIELDS = ["created", "updated", "approval-datetime"];
    FROZEN_ALLOWED_FIELDS = /* @__PURE__ */ new Set(["updated", "superseded-by"]);
  }
});

// src/lib/json-io.ts
import { existsSync } from "fs";
import { readFile, writeFile, rename, mkdir, rm, open, readdir, unlink, stat } from "fs/promises";
import { AsyncLocalStorage } from "async_hooks";
import { join, basename, dirname } from "path";
async function readJson(path33) {
  if (!existsSync(path33)) return { ok: false, reason: "missing" };
  let parsed;
  try {
    parsed = JSON.parse(await readFile(path33, "utf-8"));
  } catch (err) {
    return { ok: false, reason: "unreadable", error: err instanceof Error ? err.message : String(err) };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      reason: "unreadable",
      error: `parses as ${Array.isArray(parsed) ? "an array" : parsed === null ? "null" : typeof parsed}, not a JSON object`
    };
  }
  return { ok: true, data: parsed };
}
async function readJsonArray(path33) {
  if (!existsSync(path33)) return { ok: false, reason: "missing" };
  let parsed;
  try {
    parsed = JSON.parse(await readFile(path33, "utf-8"));
  } catch (err) {
    return { ok: false, reason: "unreadable", error: err instanceof Error ? err.message : String(err) };
  }
  if (!Array.isArray(parsed)) {
    return {
      ok: false,
      reason: "unreadable",
      error: `parses as ${parsed === null ? "null" : typeof parsed}, not a JSON array`
    };
  }
  return { ok: true, data: parsed };
}
async function acquireLock(filePath, opts = {}) {
  const staleMs = opts.staleMs ?? STALE_LOCK_MS;
  const maxWaitMs = opts.maxWaitMs ?? LOCK_MAX_WAIT_MS;
  const lockDir = `${filePath}.lock`;
  await mkdir(dirname(filePath), { recursive: true });
  const start = Date.now();
  for (; ; ) {
    try {
      await mkdir(lockDir, { recursive: false });
      return async () => {
        try {
          await rm(lockDir, { recursive: true, force: true });
        } catch {
        }
      };
    } catch (err) {
      if (err?.code !== "EEXIST") throw err;
      try {
        const st = await stat(lockDir);
        if (Date.now() - st.mtimeMs > staleMs) {
          try {
            await rm(lockDir, { recursive: true, force: true });
          } catch {
          }
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() - start > maxWaitMs) {
        throw new Error(`settings gate: timed out after ${maxWaitMs}ms waiting for ${lockDir}`);
      }
      await new Promise((r) => setTimeout(r, LOCK_POLL_MS));
    }
  }
}
async function withJsonLock(filePath, fn, opts = {}) {
  const held2 = heldLocks.getStore();
  if (held2?.has(filePath)) return fn();
  const prev = inProcessQueue.get(filePath) ?? Promise.resolve();
  let release;
  const mine = new Promise((r) => {
    release = r;
  });
  inProcessQueue.set(filePath, mine);
  try {
    await prev.catch(() => {
    });
    const unlock = await acquireLock(filePath, opts);
    try {
      const nextHeld = new Set(held2 ?? []);
      nextHeld.add(filePath);
      return await heldLocks.run(nextHeld, fn);
    } finally {
      await unlock();
    }
  } finally {
    release();
    if (inProcessQueue.get(filePath) === mine) inProcessQueue.delete(filePath);
  }
}
async function fsyncWrite(path33, raw) {
  const fh = await open(path33, "w", 384);
  try {
    await fh.writeFile(raw, "utf-8");
    await fh.sync();
  } finally {
    await fh.close();
  }
}
function parseOrRefuse(path33, raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new UnreadableTargetError(path33, err instanceof Error ? err.message : String(err));
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new UnreadableTargetError(
      path33,
      `parses as ${Array.isArray(parsed) ? "an array" : parsed === null ? "null" : typeof parsed}, not a JSON object`
    );
  }
  return parsed;
}
async function keepBackup(path33, raw) {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "").replace("T", "_").slice(0, 15);
  const backup = `${path33}.aim-bak-${stamp}-${process.pid}-${String(++_atomicWriteCounter).padStart(6, "0")}`;
  try {
    const tmp = `${backup}.tmp`;
    await fsyncWrite(tmp, raw);
    await rename(tmp, backup);
    const dir = dirname(path33), prefix = `${basename(path33)}.aim-bak-`;
    const mine = (await readdir(dir)).filter((f) => f.startsWith(prefix)).sort();
    for (const old of mine.slice(0, Math.max(0, mine.length - BACKUP_KEEP))) {
      try {
        await unlink(join(dir, old));
      } catch {
      }
    }
    return backup;
  } catch {
    return null;
  }
}
async function updateJson(path33, mutator, opts = {}) {
  const maxRetries = Math.max(0, opts.retries ?? 3);
  let readFailures = 0;
  let staleFailures = 0;
  let attempt = 0;
  return withJsonLock(path33, async () => {
    for (; ; ) {
      attempt++;
      let rawBefore = null;
      try {
        rawBefore = await readFile(path33, "utf-8");
      } catch (err) {
        if (err?.code !== "ENOENT") throw err;
        if (!opts.createIfMissing) {
          throw new Error(`${path33} does not exist (pass { createIfMissing: true } to allow creation)`);
        }
      }
      let baseData;
      try {
        baseData = rawBefore === null ? {} : parseOrRefuse(path33, rawBefore);
      } catch (err) {
        if (!(err instanceof UnreadableTargetError)) throw err;
        readFailures++;
        if (readFailures > maxRetries) throw err;
        await new Promise((r) => setTimeout(r, 200 * readFailures));
        continue;
      }
      const data = structuredClone(baseData);
      const ret = await mutator(data);
      if (ret !== void 0) {
        throw new TypeError(
          `updateJson(${path33}): the mutator RETURNED a value. It must MUTATE the object it is given and return nothing \u2014 a returned object is silently discarded, and rebuilding one is the minimal-object shape that wipes configs.`
        );
      }
      const serialized = JSON.stringify(data, null, 2) + "\n";
      if (rawBefore !== null && serialized === rawBefore) {
        return { changed: false, backupPath: null, attempts: attempt, auditOk: true };
      }
      if (!opts.allowKeyLoss && rawBefore !== null) {
        const lost = Object.keys(baseData).filter((k) => !(k in data));
        if (lost.length > 0) throw new KeyLossRefused(path33, lost);
      }
      const backupPath = rawBefore !== null ? await keepBackup(path33, rawBefore) : null;
      const tmp = `${path33}.tmp.${process.pid}.${++_atomicWriteCounter}`;
      try {
        await fsyncWrite(tmp, serialized);
        const rawNow = await readFile(path33, "utf-8").catch(() => null);
        if (rawNow !== rawBefore) {
          await rm(tmp, { force: true });
          staleFailures++;
          if (staleFailures > maxRetries) throw new ConcurrentModificationError(path33, staleFailures);
          await new Promise((r) => setTimeout(r, 200 * staleFailures));
          continue;
        }
        await rename(tmp, path33);
      } catch (err) {
        await rm(tmp, { force: true }).catch(() => {
        });
        throw err;
      }
      const after = await readJson(path33);
      const auditOk = after.ok && JSON.stringify(after.data) === JSON.stringify(data);
      if (!auditOk) {
        console.warn(
          `[json-io] POST-COMMIT AUDIT MISMATCH on ${path33} \u2014 the file does not match what we just wrote. NOT rolling back: the most likely cause is a non-participating writer (the claude CLI takes no lock of ours) whose change would be destroyed by a restore. Backup: ${backupPath ?? "(none)"}`
        );
      }
      return { changed: true, backupPath, attempts: attempt, auditOk };
    }
  }, opts);
}
var UnreadableTargetError, _atomicWriteCounter, STALE_LOCK_MS, LOCK_MAX_WAIT_MS, LOCK_POLL_MS, BACKUP_KEEP, inProcessQueue, heldLocks, ConcurrentModificationError, KeyLossRefused;
var init_json_io = __esm({
  "src/lib/json-io.ts"() {
    UnreadableTargetError = class extends Error {
      constructor(path33, cause) {
        super(`${path33} exists but does not parse (${cause}); refusing to overwrite it \u2014 the state is UNKNOWN, not absent`);
        this.path = path33;
        this.cause = cause;
        this.name = "UnreadableTargetError";
      }
    };
    _atomicWriteCounter = 0;
    STALE_LOCK_MS = 3e4;
    LOCK_MAX_WAIT_MS = 2e4;
    LOCK_POLL_MS = 50;
    BACKUP_KEEP = 10;
    inProcessQueue = /* @__PURE__ */ new Map();
    heldLocks = new AsyncLocalStorage();
    ConcurrentModificationError = class extends Error {
      constructor(path33, attempts) {
        super(`${path33} kept changing underneath us across ${attempts} attempts \u2014 giving up rather than clobbering a writer we do not control`);
        this.path = path33;
        this.attempts = attempts;
        this.name = "ConcurrentModificationError";
      }
    };
    KeyLossRefused = class extends Error {
      constructor(path33, lost) {
        super(`refusing to write ${path33}: the mutation drops top-level keys ${JSON.stringify(lost)} \u2014 pass { allowKeyLoss: true } if that is genuinely intended`);
        this.path = path33;
        this.lost = lost;
        this.name = "KeyLossRefused";
      }
    };
  }
});

// src/lib/pillar/edit.ts
import fsSync from "fs";
import { readFile as readFile2, writeFile as writeFile2, rename as rename2, unlink as unlink2, stat as stat2, chmod } from "fs/promises";
import { basename as basename2, join as join2 } from "path";
function documentLockKey(corpusRoot, kind, id) {
  return join2(corpusRoot, `.${kind}-lock-${id}`);
}
function documentLockKeyFor(corpusRoot, kind, rec) {
  const documentId = kind.source.mode === "per-document" ? kind.normalizeId(rec.id) : basename2(rec.filePath);
  return documentLockKey(corpusRoot, kind.name, documentId);
}
function splitLines(text) {
  const trailingNewline = text.endsWith("\n");
  const body = trailingNewline ? text.slice(0, -1) : text;
  return { lines: body.split("\n"), trailingNewline };
}
async function replaceAtLines(filePath, edits, opts = {}) {
  const lockKey = opts.lockKey ?? filePath;
  if (edits.length === 0) {
    throw new Error("replaceAtLines: refusing an empty edit batch \u2014 a no-op write is a caller bug");
  }
  const seen = /* @__PURE__ */ new Set();
  for (const e of edits) {
    if (!Number.isInteger(e.line) || e.line < 1) {
      throw new Error(`replaceAtLines: line must be a positive integer, got ${e.line}`);
    }
    if (e.expectBlank) {
      if (e.expect !== "") {
        throw new Error(
          `replaceAtLines: edit at line ${e.line} carries BOTH an expected text and the blank comparand. A blank line has no content to match, so the two are mutually exclusive \u2014 name one, not both.`
        );
      }
      if (e.replace !== "") {
        throw new Error(
          `replaceAtLines: the blank comparand at line ${e.line} only DELETES a line; it cannot replace it. A blank comparand with a replacement would write a line the caller never read. To REPLACE a line, read it and pass its text as --expect.`
        );
      }
    } else if (e.expect === "") {
      throw new Error(
        `replaceAtLines: the expected text at line ${e.line} is empty. An empty X matches every line, so the staleness check could never block and the replacement would be blindly prepended to whatever that line now holds. Pass the text you actually read.`
      );
    }
    if (seen.has(e.line)) {
      throw new Error(
        `replaceAtLines: two edits target line ${e.line}. Their combined result would depend on application order, which breaks determinism \u2014 issue them as separate, re-read batches.`
      );
    }
    seen.add(e.line);
  }
  return withJsonLock(
    lockKey,
    async () => {
      const original = await readFile2(filePath, "utf-8");
      const { lines, trailingNewline } = splitLines(original);
      const derived = opts.deriveEdits ? opts.deriveEdits({ lines, edits }) : [];
      for (const d of derived) {
        if (seen.has(d.line)) {
          throw new Error(`replaceAtLines: a derived edit targets line ${d.line}, which the caller's batch already targets`);
        }
      }
      const batch = derived.length === 0 ? edits : [...edits, ...derived];
      for (const e of batch) {
        const actual = lines[e.line - 1];
        if (actual === void 0) {
          throw new StaleDocumentError(filePath, e.line, e.expect, actual, e.expectBlank ? "blank" : "text");
        }
        if (e.expectBlank) {
          if (actual.trim() !== "") {
            throw new StaleDocumentError(filePath, e.line, e.expect, actual, "blank");
          }
          continue;
        }
        if (!actual.includes(e.expect)) {
          throw new StaleDocumentError(filePath, e.line, e.expect, actual, "text");
        }
      }
      const prevLines = [...lines];
      const ordered = [...batch].sort((a, b) => a.line - b.line);
      const byLine = /* @__PURE__ */ new Map();
      for (const e of ordered) byLine.set(e.line, e);
      const nextLines = [];
      const alignedNext = [];
      const diffParts = [];
      for (let i = 0; i < prevLines.length; i++) {
        const e = byLine.get(i + 1);
        const before = prevLines[i];
        if (!e) {
          nextLines.push(before);
          alignedNext.push(before);
          continue;
        }
        if (e.expectBlank) {
          diffParts.push(`@@ line ${e.line} @@
-${before}
`);
          alignedNext.push("");
          continue;
        }
        const after = before.replace(e.expect, () => e.replace);
        nextLines.push(after);
        alignedNext.push(after);
        diffParts.push(`@@ line ${e.line} @@
-${before}
+${after}`);
      }
      if (opts.preWriteCheck) {
        opts.preWriteCheck({
          prevLines,
          nextLines: alignedNext,
          changedLines: ordered.map((e) => e.line)
        });
      }
      const next = nextLines.length === 0 ? "" : nextLines.join("\n") + (trailingNewline ? "\n" : "");
      if (next !== original) {
        await atomicWrite(filePath, next);
      }
      return {
        path: filePath,
        linesChanged: ordered.map((e) => e.line),
        diff: diffParts.join("\n")
      };
    },
    opts
  );
}
async function insertLines(filePath, plan, opts = {}) {
  return withJsonLock(
    opts.lockKey ?? filePath,
    async () => {
      const original = await readFile2(filePath, "utf-8");
      const { lines, trailingNewline } = original === "" ? { lines: [], trailingNewline: true } : splitLines(original);
      const { index, lines: inserted } = plan(lines);
      if (!Number.isInteger(index) || index < 0 || index > lines.length || inserted.length === 0) {
        throw new Error(`insertLines: invalid plan (index ${index}, ${inserted.length} line(s)) for ${filePath}`);
      }
      if (inserted.some((l) => /[\r\n]/.test(l))) throw new Error("insertLines: an inserted line may not contain a line break");
      const nextLines = [...lines.slice(0, index), ...inserted, ...lines.slice(index)];
      const prevAligned = [...lines.slice(0, index), ...inserted.map(() => ""), ...lines.slice(index)];
      const changedLines = inserted.map((_, k) => index + k + 1);
      if (opts.preWriteCheck) opts.preWriteCheck({ prevLines: prevAligned, nextLines, changedLines });
      await atomicWrite(filePath, nextLines.join("\n") + (trailingNewline ? "\n" : ""));
      return {
        path: filePath,
        linesChanged: changedLines,
        diff: `@@ line ${index + 1} @@
` + inserted.map((l) => `+${l}`).join("\n")
      };
    },
    opts
  );
}
async function atomicWrite(filePath, content) {
  const tmp = `${filePath}.tmp.${process.pid}`;
  let mode;
  try {
    mode = (await stat2(filePath)).mode & 4095;
  } catch {
    mode = void 0;
  }
  try {
    await writeFile2(tmp, content, "utf-8");
    if (mode !== void 0) await chmod(tmp, mode);
    await rename2(tmp, filePath);
  } catch (err) {
    await unlink2(tmp).catch(() => {
    });
    throw err;
  }
}
function atomicWriteSync(filePath, content) {
  const tmp = `${filePath}.tmp.${process.pid}`;
  let mode;
  try {
    mode = fsSync.statSync(filePath).mode & 4095;
  } catch {
    mode = void 0;
  }
  try {
    fsSync.writeFileSync(tmp, content, "utf-8");
    if (mode !== void 0) fsSync.chmodSync(tmp, mode);
    fsSync.renameSync(tmp, filePath);
  } catch (err) {
    try {
      fsSync.unlinkSync(tmp);
    } catch {
    }
    throw err;
  }
}
var StaleDocumentError;
var init_edit = __esm({
  "src/lib/pillar/edit.ts"() {
    init_json_io();
    StaleDocumentError = class extends Error {
      constructor(path33, line, expected, actual, comparand = "text") {
        super(
          `The content of the TRDD/PRRD/SPEC file changed since your command was enqueued. Please reread the file first.
  file: ${path33}` + (comparand === "blank" ? `
  line ${line} expected to be BLANK` : `
  line ${line} expected to contain: ${JSON.stringify(expected)}`) + `
  line ${line} actually reads:      ${actual === void 0 ? "<past end of file>" : JSON.stringify(actual)}`
        );
        this.path = path33;
        this.line = line;
        this.expected = expected;
        this.actual = actual;
        this.comparand = comparand;
        this.name = "StaleDocumentError";
      }
    };
  }
});

// src/lib/trdd-graph.ts
var trdd_graph_exports = {};
__export(trdd_graph_exports, {
  BLOCKER_FIELDS: () => BLOCKER_FIELDS,
  SHIPPED: () => SHIPPED,
  TERMINAL_DONE: () => TERMINAL_DONE,
  V1_STATUS_TO_COLUMN: () => V1_STATUS_TO_COLUMN,
  VIOLATION_KINDS: () => VIOLATION_KINDS,
  checkTrddInvariants: () => checkTrddInvariants,
  classifyBlockerRef: () => classifyBlockerRef,
  comparePriority: () => comparePriority,
  decisionRefList: () => decisionRefList,
  externalRefList: () => externalRefList,
  flockChildLookup: () => flockChildLookup,
  loadTrddGraph: () => loadTrddGraph,
  localRefList: () => localRefList,
  migrationBacklog: () => migrationBacklog,
  missingFlockChildren: () => missingFlockChildren,
  normalizePriority: () => normalizePriority,
  normalizeTrddRef: () => normalizeTrddRef,
  openFlockChildren: () => openFlockChildren,
  optionalRef: () => optionalRef,
  refList: () => refList,
  resolveTrddColumn: () => resolveTrddColumn,
  toGraphNode: () => toGraphNode
});
function normalizeTrddRef(ref) {
  const stripped = String(ref).trim().replace(/^TRDD-/i, "");
  const tail = stripped.slice(8);
  const upper = stripped.toUpperCase();
  if (tail && !UUID_REMAINDER_RE.test(tail) && V1_DERIVED_SLUG_RE.test(upper)) return upper;
  return stripped.slice(0, 8).toUpperCase();
}
function classifyBlockerRef(raw) {
  const s = refValues(raw)[0] ?? String(raw ?? "").trim();
  if (isDecisionBlocker(s)) return "decision";
  if (EXTERNAL_ISSUE_RE.test(s)) return "external-issue";
  if (CROSS_PROJECT_RE.test(s)) return "cross-project";
  return "local";
}
function rawRefValues(v) {
  return refValues(v);
}
function localRefList(field, v) {
  if (field !== "blocked-by") return refList(v);
  return rawRefValues(v).filter((s) => classifyBlockerRef(s) === "local").map(normalizeTrddRef).filter(Boolean);
}
function externalRefList(v) {
  return rawRefValues(v).filter((s) => {
    const k = classifyBlockerRef(s);
    return k === "external-issue" || k === "cross-project";
  });
}
function decisionRefList(v) {
  return rawRefValues(v).filter((s) => classifyBlockerRef(s) === "decision");
}
function refList(v) {
  if (Array.isArray(v)) return v.map(normalizeTrddRef).filter(Boolean);
  if (typeof v === "string" && v.trim() && v.trim() !== "null") return [normalizeTrddRef(v)];
  return [];
}
function normalizePriority(v) {
  return v === void 0 || v === null ? null : String(v);
}
function comparePriority(a, b) {
  return priorityRank(a) - priorityRank(b);
}
function priorityRank(v) {
  const s = v === void 0 || v === null ? "" : String(v).trim();
  return /^\d+$/.test(s) ? Number(s) : Number.MAX_SAFE_INTEGER;
}
function optionalRef(v) {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s || s === "null") return null;
  return normalizeTrddRef(s);
}
function resolveTrddColumn(t) {
  if (t.column) return t.column;
  const status = typeof t.frontmatter.status === "string" ? t.frontmatter.status : "";
  return V1_STATUS_TO_COLUMN[status] ?? "";
}
function toGraphNode(t) {
  const fm = t.frontmatter;
  if (!("trdd-id" in fm)) return null;
  return {
    id: t.id,
    zone: t.zone,
    filePath: t.filePath,
    column: resolveTrddColumn(t),
    derived: fm.derived === true,
    hasDerivedField: "derived" in fm,
    derivedKind: typeof fm["derived-kind"] === "string" ? fm["derived-kind"] : null,
    parent: optionalRef(fm["parent-trdd"]),
    npt: refList(fm.npt),
    eht: refList(fm.eht),
    blockedBy: localRefList("blocked-by", fm["blocked-by"]),
    externalBlockers: externalRefList(fm["blocked-by"]),
    decisionBlockers: decisionRefList(fm["blocked-by"]),
    supersedes: refList(fm["supersedes"]),
    supersededBy: refList(fm["superseded-by"])
  };
}
function openFlockChildren(parent, lookup) {
  return [...parent.npt, ...parent.eht].filter((c) => {
    const k = lookup(c);
    if (!k) return false;
    if (!isFlockChildOpen(k.column, k.zone)) return false;
    if (isRecordedSuccessor(parent.id, k.id, parent.supersededBy, k.supersedes)) return false;
    return true;
  });
}
function missingFlockChildren(parent, lookup) {
  return [...parent.npt, ...parent.eht].filter((c) => !lookup(c) && !V1_DERIVED_SLUG_RE.test(c));
}
function flockChildLookup(designDir2, own) {
  const missNodes = /* @__PURE__ */ new Map();
  return (id) => {
    const mine = own(id);
    if (mine) return mine;
    if (!designDir2) return null;
    if (!missNodes.has(id)) {
      const t = findTrddInSibling(designDir2, id);
      missNodes.set(id, t ? toGraphNode(t) : null);
    }
    return missNodes.get(id) ?? null;
  };
}
function loadTrddGraph(designDir2) {
  const nodes = [];
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir2, zone)) {
      const parsed = parseTrddFile(file, zone);
      if (!parsed) continue;
      const node = toGraphNode(parsed);
      if (node) nodes.push(node);
    }
  }
  return nodes;
}
function checkTrddInvariants(nodes, designDir2) {
  const byId2 = new Map(nodes.map((n) => [n.id, n]));
  const refOf = flockChildLookup(designDir2, (c) => byId2.get(c));
  const v = [];
  const claims = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    for (const c of n.npt) claims.set(c, [...claims.get(c) ?? [], { parent: n.id, kind: "npt" }]);
    for (const c of n.eht) claims.set(c, [...claims.get(c) ?? [], { parent: n.id, kind: "eht" }]);
  }
  for (const n of nodes) {
    if (n.derived && (n.npt.length || n.eht.length)) {
      v.push({ kind: "depth1", id: n.id, detail: `derived, yet npt=[${n.npt}] eht=[${n.eht}]` });
    }
    if (n.parent) {
      const p = refOf(n.parent);
      if (!p) v.push({ kind: "childMissing", id: n.id, detail: `parent-trdd ${n.parent} not found` });
      else if (p.derived) v.push({ kind: "parentIsDerived", id: n.id, detail: `parent ${n.parent} is itself derived` });
    }
    const cs = claims.get(n.id) ?? [];
    if (cs.length > 1) {
      v.push({ kind: "twoParents", id: n.id, detail: `claimed by ${cs.map((c) => `${c.parent}:${c.kind}`).join(", ")}` });
    }
    for (const c of cs) {
      if (n.npt.includes(c.parent) || n.eht.includes(c.parent)) {
        v.push({ kind: "cycle", id: n.id, detail: `${n.id} and ${c.parent} each claim the other as a child` });
      }
    }
    if (n.derived) {
      if (cs.length === 0) {
        v.push({ kind: "unclaimed", id: n.id, detail: "declares derived, but no parent lists it" });
      } else if (cs.length === 1) {
        const [c] = cs;
        if (n.derivedKind && n.derivedKind !== c.kind) {
          v.push({ kind: "kindMismatch", id: n.id, detail: `says ${n.derivedKind}, ${c.parent} lists it under ${c.kind}` });
        }
        if (n.parent !== c.parent) {
          v.push({ kind: "parentMismatch", id: n.id, detail: `parent-trdd=${n.parent}, but claimed by ${c.parent}` });
        }
      }
    }
    const missing = new Set(missingFlockChildren(n, refOf));
    for (const kind of ["npt", "eht"]) {
      for (const c of n[kind]) {
        const child = refOf(c);
        if (!child) {
          v.push(
            !missing.has(c) ? { kind: "danglingV1Slug", id: n.id, detail: `${kind} names ${c} \u2014 a v1-era derived-task slug never minted as its own card` } : { kind: "childMissing", id: n.id, detail: `${kind} names ${c}, which does not exist` }
          );
        } else if (child.hasDerivedField && !child.derived) {
          v.push({ kind: "childDerivedFalse", id: n.id, detail: `${kind} names ${c}, which says derived: false` });
        }
      }
    }
    const archived = n.zone === "archived";
    if (COMPLETION_CLAIMING_COLUMNS.has(n.column)) {
      const open2 = openFlockChildren(n, refOf);
      if (open2.length) v.push({ kind: "falseComplete", id: n.id, detail: `column=${n.column} with open children: ${open2}` });
    }
    if (n.blockedBy.length || n.externalBlockers.length || n.decisionBlockers.length) {
      const allBlockers = [...n.blockedBy, ...n.externalBlockers, ...n.decisionBlockers];
      if (!archived && !TERMINAL_DONE.has(n.column) && n.column !== "blocked") {
        v.push({ kind: "blockedNotBlocked", id: n.id, detail: `column=${n.column} with blocked-by=[${allBlockers}]` });
      }
      for (const b of n.blockedBy) {
        const bd = refOf(b);
        if (!bd) v.push({ kind: "unknownBlocker", id: n.id, detail: `blocked-by ${b}, which does not exist` });
        else if (!archived && TERMINAL_DONE.has(bd.column)) {
          v.push({ kind: "danglingBlocker", id: n.id, detail: `blocked-by ${b}, which is ${bd.column} \u2014 stale` });
        }
      }
      for (const e of n.externalBlockers) {
        v.push(
          classifyBlockerRef(e) === "external-issue" ? { kind: "externalBlocker", id: n.id, detail: `blocked-by ${e} \u2014 an external issue; the graph carries no edge for it` } : { kind: "crossProjectBlocker", id: n.id, detail: `blocked-by ${e} \u2014 a cross-project TRDD, not locally resolvable; track it in the owning corpus` }
        );
      }
      for (const d of n.decisionBlockers) {
        const who = parseDecisionBlocker(d)?.who ?? "";
        v.push(
          who === "" ? {
            kind: "malformedDecisionBlocker",
            id: n.id,
            detail: `blocked-by ${d} \u2014 a MALFORMED decision ref (no text after the colon). Name who owes the decision (\`decision:<who>\`); the card stays blocked until it is fixed, because a decision never auto-clears`
          } : {
            kind: "decisionBlocker",
            id: n.id,
            detail: `blocked-by ${d} \u2014 a pending HUMAN decision (${who}); the graph carries no edge for it and it never auto-clears`
          }
        );
      }
    }
  }
  v.push(...findOrderCycles(nodes));
  return v;
}
function findOrderCycles(nodes) {
  const byId2 = new Map(nodes.map((n) => [n.id, n]));
  const waitsOn = (id) => {
    const n = byId2.get(id);
    if (!n) return [];
    return [.../* @__PURE__ */ new Set([...n.blockedBy, ...n.npt])].filter((x) => byId2.has(x));
  };
  const state = /* @__PURE__ */ new Map();
  const reported = /* @__PURE__ */ new Set();
  const out = [];
  for (const start of nodes) {
    if (state.get(start.id)) continue;
    const path33 = [];
    const stack = [{ id: start.id, next: 0 }];
    state.set(start.id, "open");
    path33.push(start.id);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const edges = waitsOn(top.id);
      if (top.next >= edges.length) {
        state.set(top.id, "done");
        stack.pop();
        path33.pop();
        continue;
      }
      const nxt = edges[top.next++];
      const s = state.get(nxt);
      if (s === "done") continue;
      if (s === "open") {
        const ring = path33.slice(path33.indexOf(nxt));
        const min = ring.indexOf([...ring].sort()[0]);
        const rot = [...ring.slice(min), ...ring.slice(0, min)];
        const key = rot.join(">");
        if (!reported.has(key)) {
          reported.add(key);
          out.push({
            kind: "orderCycle",
            id: rot[0],
            detail: `wait-for ring (nothing in it can ever start): ${[...rot, rot[0]].join(" \u2192 ")}`
          });
        }
        continue;
      }
      state.set(nxt, "open");
      path33.push(nxt);
      stack.push({ id: nxt, next: 0 });
    }
  }
  return out;
}
function migrationBacklog(nodes) {
  const byId2 = new Map(nodes.map((n) => [n.id, n]));
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const n of nodes) {
    for (const kind of ["npt", "eht"]) {
      for (const c of n[kind]) {
        const child = byId2.get(c);
        if (!child || child.hasDerivedField || seen.has(c)) continue;
        seen.add(c);
        out.push({ id: c, claimedBy: `${n.id}.${kind}` });
      }
    }
  }
  return out;
}
var VIOLATION_KINDS, UUID_REMAINDER_RE, V1_DERIVED_SLUG_RE, EXTERNAL_ISSUE_RE, CROSS_PROJECT_RE, BLOCKER_FIELDS;
var init_trdd_graph = __esm({
  "src/lib/trdd-graph.ts"() {
    init_trdd_store();
    init_trdd_vocabulary();
    init_trdd_vocabulary();
    VIOLATION_KINDS = [
      "depth1",
      "parentIsDerived",
      "unclaimed",
      "twoParents",
      "cycle",
      "kindMismatch",
      "parentMismatch",
      "childMissing",
      "danglingV1Slug",
      "childDerivedFalse",
      "falseComplete",
      "orderCycle",
      "blockedNotBlocked",
      "danglingBlocker",
      "unknownBlocker",
      "externalBlocker",
      "crossProjectBlocker",
      "decisionBlocker",
      "malformedDecisionBlocker"
    ];
    UUID_REMAINDER_RE = /^-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    V1_DERIVED_SLUG_RE = /^[0-9A-F]{8}-(?:NPT|EHT)-/;
    EXTERNAL_ISSUE_RE = /^gh:[^\s#]+#\d+$/i;
    CROSS_PROJECT_RE = /^[a-z0-9][a-z0-9-]*:TRDD-[A-Z0-9]{8}$/i;
    BLOCKER_FIELDS = ["blocked-by", "npt"];
  }
});

// src/lib/trdd-store.ts
var trdd_store_exports = {};
__export(trdd_store_exports, {
  NoFrontmatterError: () => NoFrontmatterError,
  SHIPPED: () => SHIPPED,
  STATE_HEADING_SOURCE: () => STATE_HEADING_SOURCE,
  SectionNotFoundError: () => SectionNotFoundError,
  TRDD_ZONES: () => TRDD_ZONES,
  advanceColumn: () => advanceColumn,
  appendApprovalLog: () => appendApprovalLog,
  appendToSection: () => appendToSection,
  appendTrddSection: () => appendTrddSection,
  archiveTrdd: () => archiveTrdd,
  assertDesignDir: () => assertDesignDir,
  checkTrddBox: () => checkTrddBox,
  defaultDesignDir: () => defaultDesignDir,
  editTrdd: () => editTrdd,
  existingSectionHeadings: () => existingSectionHeadings,
  findTrdd: () => findTrdd,
  findTrddAcrossRoots: () => findTrddAcrossRoots,
  findTrddInSibling: () => findTrddInSibling,
  isoLocal: () => isoLocal,
  listTrddFiles: () => listTrddFiles,
  migrateLegacyApprovalTier: () => migrateLegacyApprovalTier,
  parseTrddFile: () => parseTrddFile,
  promoteTrdd: () => promoteTrdd,
  readTrdd: () => readTrdd,
  refuseTrdd: () => refuseTrdd,
  removeFrontmatterField: () => removeFrontmatterField,
  searchTrdds: () => searchTrdds,
  setFrontmatterField: () => setFrontmatterField,
  setTrddField: () => setTrddField,
  trddLockKey: () => trddLockKey,
  unparsedCardRefusal: () => unparsedCardRefusal,
  updatedBumpEdits: () => updatedBumpEdits,
  withTrddLock: () => withTrddLock
});
import fs4 from "fs";
import path5 from "path";
import { execFileSync } from "child_process";
function isoLocal(d = /* @__PURE__ */ new Date()) {
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const offMin = -d.getTimezoneOffset();
  const sign = offMin >= 0 ? "+" : "-";
  const abs = Math.abs(offMin);
  const off = `${sign}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`;
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return {
    iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${off}`,
    stamp: `${date}_${time}${off}`
  };
}
function defaultDesignDir() {
  return corpusRootFor(defaultDesignDirFor(), TRDD_KIND);
}
function assertDesignDir(designDir2) {
  assertCorpusRoot(designDir2, TRDD_KIND);
}
function toIsoOrNull(v) {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string") return v;
  return null;
}
function listTrddFiles(designDir2, zone) {
  return listDocuments(designDir2, TRDD_KIND, zone);
}
function parseTrddFile(filePath, zone) {
  const id = idFromFilename(path5.basename(filePath));
  if (!id) return null;
  const doc = readDocument(filePath, TRDD_KIND, zone);
  if (!doc) return null;
  const data = doc.frontmatter;
  return {
    id,
    zone,
    filePath,
    column: typeof data.column === "string" ? data.column : "",
    title: typeof data.title === "string" ? data.title : "",
    frontmatter: data,
    body: doc.body,
    // Propagated, not swallowed: a card whose YAML does not parse reaches every caller
    // looking exactly like one that merely lacks fields, and the auto-fixer used to
    // "repair" it by inserting duplicates of the fields sitting unparsed below.
    ...doc.parseError ? { parseError: doc.parseError } : {}
  };
}
function findTrdd(designDir2, id) {
  const want = TRDD_KIND.normalizeId(id);
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir2, zone)) {
      if (idFromFilename(path5.basename(file)) === want) {
        return parseTrddFile(file, zone);
      }
    }
  }
  return null;
}
function unparsedCardRefusal(trdd, verb) {
  if (!trdd?.parseError) return null;
  const head = `could not run \u2014 ${verb} refused, nothing written: ${trdd.id} frontmatter does not parse (${oneLine(trdd.parseError)})`;
  if (isFenceRefusal(trdd.parseError)) return `${head} \u2014 ${unparsedRepairHint(trdd)}`;
  const tail = corpusRootOf(trdd.filePath) === null ? "repair it by hand (see below)" : "only `trddgrep edit` (guarded line replace) can repair it";
  return `${head} \u2014 ${tail}
${unparsedRepairHint(trdd)}`;
}
function oneLine(s) {
  return s.replace(/\s*\n\s*/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
}
function shellQuote(s) {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}
function corpusRootOf(filePath) {
  const zoneDir = path5.dirname(path5.resolve(filePath));
  const zones = TRDD_ZONES;
  return zones.includes(path5.basename(zoneDir)) ? path5.dirname(zoneDir) : null;
}
function unparsedRepairHint(trdd) {
  const parseError = trdd.parseError ?? "";
  if (isFenceRefusal(parseError)) {
    return `\`trddgrep edit\` refuses a language fence as well; replace the first line of ${path5.basename(trdd.filePath)} with a bare \`---\` by hand`;
  }
  const root = corpusRootOf(trdd.filePath);
  const at2 = Number(/ at line (\d+)/.exec(parseError)?.[1]);
  const stopped = Number.isInteger(at2) && at2 >= 1 ? `the parser stopped at line ${at2}; the broken line is at or before it; ` : "";
  if (root === null) {
    const what = stopped ? "the broken line" : "the frontmatter";
    return `${stopped}to repair it by hand: ${path5.basename(trdd.filePath)} is not directly in a proposals/, tasks/ or archived/ folder of a design corpus, so \`trddgrep edit\` cannot reach it; correct ${what} in that file`;
  }
  const edit = `trddgrep --design-dir ${shellQuote(root)} edit ${trdd.id}`;
  const placeholders = `${edit} --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'`;
  return `${stopped}to repair it: ${placeholders}`;
}
function findTrddAcrossRoots(designDir2, id) {
  return findTrdd(designDir2, id) ?? findTrddInSibling(designDir2, id);
}
function findTrddInSibling(designDir2, id) {
  const sibling = projectDesignDirForLocal(designDir2);
  return sibling ? findTrdd(sibling, id) : null;
}
function readTrdd(designDir2, id) {
  return findTrdd(designDir2, id);
}
function searchTrdds(designDir2, opts = {}) {
  const zones = opts.zone ? [opts.zone] : TRDD_ZONES;
  const wantId = opts.id ? opts.id.toUpperCase() : null;
  const kw = opts.keyword ? opts.keyword.toLowerCase() : null;
  const out = [];
  for (const zone of zones) {
    for (const doc of walkDocuments(designDir2, TRDD_KIND, [zone])) {
      const id = idFromFilename(path5.basename(doc.filePath));
      if (!id) continue;
      if (wantId && id !== wantId) continue;
      const fm = doc.frontmatter;
      const column = typeof fm.column === "string" ? fm.column : "";
      if (opts.column && column !== opts.column) continue;
      const title = typeof fm.title === "string" ? fm.title : "";
      if (kw) {
        const hay = `${title}
${doc.body}`.toLowerCase();
        if (!hay.includes(kw)) continue;
      }
      out.push({
        id,
        zone,
        column,
        title,
        filePath: doc.filePath,
        updated: toIsoOrNull(fm.updated),
        priority: fm.priority
      });
    }
  }
  return out;
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function setFrontmatterField(content, field, value) {
  const lines = content.split("\n");
  const isFence = (line) => line !== void 0 && line.trimEnd() === "---";
  if (!isFence(lines[0])) {
    throw new NoFrontmatterError("the document does not open with a `---` fence");
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (isFence(lines[i])) {
      end = i;
      break;
    }
  }
  if (end === -1) {
    throw new NoFrontmatterError("the opening `---` fence is never closed");
  }
  const eol = lines[0].endsWith("\r") ? "\r" : "";
  const re = new RegExp(`^${escapeRe(field)}:`);
  for (let i = 1; i < end; i++) {
    if (re.test(lines[i])) {
      lines[i] = `${field}: ${value}${eol}`;
      return lines.join("\n");
    }
  }
  lines.splice(end, 0, `${field}: ${value}${eol}`);
  return lines.join("\n");
}
function updatedBumpEdits(iso) {
  return ({ lines, edits }) => {
    const after = (e) => {
      const before = lines[e.line - 1];
      return before === void 0 || e.expectBlank ? void 0 : before.replace(e.expect, () => e.replace);
    };
    const changes = edits.some((e) => e.expectBlank ? lines[e.line - 1] !== void 0 : after(e) !== lines[e.line - 1]);
    if (!changes) return [];
    let bumped;
    try {
      bumped = setFrontmatterField(lines.join("\n"), "updated", iso).split("\n");
    } catch (err) {
      if (err instanceof NoFrontmatterError) {
        throw new Error(`cannot bump \`updated:\`: ${err.message}. Pass --no-bump for a raw edit.`);
      }
      throw err;
    }
    if (bumped.length !== lines.length) {
      throw new Error(
        "cannot bump `updated:`: the card has no `updated:` field, and inserting one would shift the lines you read. Pass --no-bump, or run `trddgrep set <id> updated <iso>` first."
      );
    }
    const at2 = bumped.findIndex((l, k) => l !== lines[k]);
    if (at2 === -1) return [];
    const fenceEnd = lines.findIndex((l, k) => k > 0 && l.trimEnd() === "---");
    const callerOwnsUpdated = edits.some(
      (e) => e.line === at2 + 1 || e.line - 1 < fenceEnd && /^updated:/.test(after(e) ?? "")
    );
    if (callerOwnsUpdated) return [];
    return [{ line: at2 + 1, expect: lines[at2], replace: bumped[at2] }];
  };
}
function removeFrontmatterField(content, field) {
  const lines = content.split("\n");
  const isFence = (l) => l !== void 0 && l.trimEnd() === "---";
  if (!isFence(lines[0])) return content;
  const re = new RegExp(`^${escapeRe(field)}:`);
  for (let i = 1; i < lines.length && !isFence(lines[i]); i++) {
    if (re.test(lines[i])) {
      lines.splice(i, 1);
      break;
    }
  }
  return lines.join("\n");
}
function appendApprovalLog(content, logLine) {
  return appendToSection(content, "## Approval log", logLine);
}
function isStateAlias(heading) {
  return heading.replace(/^##\s*/, "").trim().toLowerCase() === "state";
}
function existingSectionHeadings(content) {
  return content.split("\n").filter((l) => /^##\s+\S/.test(l.trimEnd())).map((l) => l.trim());
}
function findHeadingLine(lines, heading) {
  if (isStateAlias(heading)) {
    const re = new RegExp(STATE_HEADING_SOURCE, "i");
    return lines.findIndex((l) => re.test(l.trimEnd()));
  }
  const wanted = (heading.startsWith("## ") ? heading : `## ${heading}`).trim().toLowerCase();
  return lines.findIndex((l) => l.trim().toLowerCase() === wanted);
}
function appendToSection(content, marker, logLine, opts) {
  const create = opts?.create ?? true;
  const lines = content.split("\n");
  const start = findHeadingLine(lines, marker);
  if (start === -1) {
    if (!create) {
      throw new SectionNotFoundError(marker, existingSectionHeadings(content));
    }
    const sep2 = content.endsWith("\n") ? "" : "\n";
    const canonicalMarker = marker.startsWith("## ") ? marker : `## ${marker}`;
    return `${content}${sep2}
${canonicalMarker}

${logLine}
`;
  }
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  let insertAt = end;
  while (insertAt > start + 1 && lines[insertAt - 1].trim() === "") insertAt--;
  lines.splice(insertAt, 0, logLine);
  return lines.join("\n");
}
function editTrdd(designDir2, id, fields, iso) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "field edit");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const guard = validateTrddFieldEdits(
      { ...fields, updated: iso },
      trdd.frontmatter,
      // Cross-root (TRDD-SEDTR2J8): a LOCAL card may cite a PROJECT card, so the guard must not refuse that ref.
      (refId) => Boolean(findTrddAcrossRoots(designDir2, refId)),
      trdd.zone
    );
    if (!guard.ok) return { ok: false, error: guard.error, status: 400 };
    let content = fs4.readFileSync(trdd.filePath, "utf-8");
    for (const [k, v] of Object.entries(fields)) {
      content = setFrontmatterField(content, k, v);
    }
    content = setFrontmatterField(content, "updated", iso);
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column: trdd.column, filePath: trdd.filePath };
  });
}
function moveZone(designDir2, from, toZone) {
  const toDir = path5.join(designDir2, toZone);
  fs4.mkdirSync(toDir, { recursive: true });
  const toPath = path5.join(toDir, path5.basename(from.filePath));
  const projectRoot = path5.dirname(designDir2);
  try {
    execFileSync("git", ["mv", from.filePath, toPath], { cwd: projectRoot, stdio: "pipe" });
    return { toPath, tracked: true };
  } catch {
    fs4.renameSync(from.filePath, toPath);
    return { toPath, tracked: false };
  }
}
function stageMovedFile(designDir2, filePath) {
  try {
    execFileSync("git", ["add", "-u", "--", filePath], {
      cwd: path5.dirname(designDir2),
      stdio: "pipe"
    });
    return true;
  } catch {
    return false;
  }
}
function renamedTrddPath(trdd, newTitle) {
  const base = path5.basename(trdd.filePath);
  const parts = splitTrddFilename(base);
  if (!parts) return null;
  const slug = trddSlugFromTitle(newTitle);
  const nextName = `${parts.prefix}${slug}.md`;
  return path5.join(path5.dirname(trdd.filePath), nextName);
}
function syncBodyH1(content, oldTitle, newTitle) {
  if (!oldTitle || oldTitle === newTitle) return content;
  const end = content.indexOf("\n---", 4);
  if (!content.startsWith("---") || end < 0) return content;
  const body = content.slice(end + 4);
  const lines = body.split("\n");
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === "") continue;
    idx = i;
    break;
  }
  if (idx < 0) return content;
  if (lines[idx] !== `# ${oldTitle}`) return content;
  lines[idx] = `# ${newTitle}`;
  return content.slice(0, end + 4) + lines.join("\n");
}
function renameTrddFile(designDir2, fromPath, toPath) {
  const projectRoot = path5.dirname(designDir2);
  try {
    execFileSync("git", ["mv", fromPath, toPath], { cwd: projectRoot, stdio: "pipe" });
    return { tracked: true };
  } catch (err) {
    const stderr = String(err?.stderr ?? "");
    if (/destination exists/i.test(stderr)) {
      throw new Error(`the destination ${path5.basename(toPath)} already exists \u2014 refusing to overwrite it`);
    }
    if (fs4.existsSync(toPath)) {
      throw new Error(`the destination ${path5.basename(toPath)} already exists \u2014 refusing to overwrite it`);
    }
    fs4.renameSync(fromPath, toPath);
    return { tracked: false };
  }
}
function undoRenameTrddFile(designDir2, fromPath, toPath, tracked, originalContent) {
  const projectRoot = path5.dirname(designDir2);
  try {
    if (tracked) execFileSync("git", ["mv", toPath, fromPath], { cwd: projectRoot, stdio: "pipe" });
    else fs4.renameSync(toPath, fromPath);
  } catch {
    try {
      fs4.renameSync(toPath, fromPath);
    } catch {
    }
  }
  if (originalContent !== void 0 && fs4.existsSync(fromPath)) {
    try {
      atomicWriteSync(fromPath, originalContent);
    } catch {
    }
  }
}
function trddLockKey(designDir2, id) {
  return documentLockKey(designDir2, "trdd", TRDD_KIND.normalizeId(id));
}
function withTrddLock(designDir2, id, fn) {
  return withJsonLock(trddLockKey(designDir2, id), async () => fn());
}
function migrateLegacyApprovalTier(content) {
  const end = content.indexOf("\n---", 4);
  if (!content.startsWith("---") || end < 0) return { content, migrated: null };
  const head = content.slice(0, end);
  const tierLine = head.match(/^approval-tier:[ \t]*(.*)$/m);
  if (!tierLine) return { content, migrated: null };
  const decoded = TIER_TO_REQUIREMENT[tierLine[1].trim()];
  if (!decoded) return { content, migrated: null };
  const declared = (head.match(/^min-approval-requirement:[ \t]*(.*)$/m)?.[1] ?? "").trim();
  if (declared && declared !== decoded) return { content, migrated: null };
  let next = content.replace(/^approval-tier:[ \t]*.*\n/m, "");
  if (!declared) next = setFrontmatterField(next, "min-approval-requirement", decoded);
  return { content: next, migrated: decoded };
}
function editAt(filePath, edits, logLine) {
  let content = fs4.readFileSync(filePath, "utf-8");
  content = migrateLegacyApprovalTier(content).content;
  for (const [k, v] of edits) content = setFrontmatterField(content, k, v);
  content = appendApprovalLog(content, logLine);
  atomicWriteSync(filePath, content);
}
function undoMoveZone(designDir2, fromPath, toPath, tracked) {
  const projectRoot = path5.dirname(designDir2);
  try {
    if (tracked) execFileSync("git", ["mv", toPath, fromPath], { cwd: projectRoot, stdio: "pipe" });
    else fs4.renameSync(toPath, fromPath);
  } catch {
    try {
      fs4.renameSync(toPath, fromPath);
    } catch {
    }
  }
}
function editAfterMove(designDir2, originalPath, newPath, tracked, edits, logLine) {
  try {
    editAt(newPath, edits, logLine);
  } catch (err) {
    undoMoveZone(designDir2, originalPath, newPath, tracked);
    throw err;
  }
}
function minApprovalSuffix(fm) {
  const raw = fm["min-approval-requirement"];
  let label = typeof raw === "string" ? raw.trim() : "";
  if (!label) {
    const legacy = fm["approval-tier"];
    const key = typeof legacy === "number" ? String(legacy) : typeof legacy === "string" ? legacy.trim() : "";
    label = LEGACY_TIER_LABEL[key] ?? "";
  }
  return label ? ` (min-approval-requirement: ${label})` : "";
}
function approvalRecordEdits(approval, fm, column) {
  if (!approval) return [];
  if (PENDING_COLUMNS.has(column)) return [];
  const current = fm?.["approved"];
  if (current === true || current === "true") return [];
  return [
    ["approved", "true"],
    ["approval-judge", approval.judge],
    ["approval-datetime", approval.datetime]
  ];
}
function promoteTrdd(designDir2, id, opts) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    if (trdd.zone !== "proposals") {
      return { ok: false, error: `Only a proposal can be approved; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    const { toPath: newPath, tracked } = moveZone(designDir2, trdd, "tasks");
    const reqStr = minApprovalSuffix(trdd.frontmatter);
    const fields = [
      ["column", "planned"],
      ["updated", opts.iso],
      ["approved", "true"],
      ["approval-judge", opts.approver],
      ["approval-datetime", opts.iso],
      // status: tasked — the card now lives in design/tasks/ (owner ruling, TRDD-MQE5D28T);
      // always overwritten here, unlike refuseTrdd/advanceColumn's "only if missing", because
      // a promote is the one transition that actually CHANGES which zone-status applies.
      ["status", statusForZone("tasks")]
    ];
    if (opts.approvalToken) fields.push(["approval-token", opts.approvalToken]);
    editAfterMove(
      designDir2,
      trdd.filePath,
      newPath,
      tracked,
      fields,
      `- ${opts.iso} \u2014 APPROVED by ${opts.approver}${reqStr}. ${opts.rationale ?? "promoted proposal \u2192 planned"}.` + (opts.approvalToken ? ` Verifiable: approval-token ${opts.approvalToken} (aimaestro-trdd.sh verify ${trdd.id}).` : "")
    );
    if (tracked) stageMovedFile(designDir2, newPath);
    return { ok: true, id: trdd.id, from: "proposals", to: "tasks", column: "planned", filePath: newPath };
  });
}
function refuseTrdd(designDir2, id, opts) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    if (trdd.zone !== "proposals") {
      return { ok: false, error: `Only a proposal can be refused; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    const reqStr = minApprovalSuffix(trdd.frontmatter);
    const fields = [["column", "refused"], ["updated", opts.iso]];
    if (!trdd.frontmatter?.status) fields.push(["status", statusForZone("proposals")]);
    editAt(
      trdd.filePath,
      fields,
      `- ${opts.iso} \u2014 REFUSED by ${opts.approver}${reqStr}. ${opts.reason ?? "refused at proposal gate"}.`
    );
    return { ok: true, id: trdd.id, from: "proposals", to: "proposals", column: "refused", filePath: trdd.filePath };
  });
}
function normalizeBlockerRef(ref) {
  return ref.trim().replace(/^TRDD-/i, "").toUpperCase().slice(0, 8);
}
function blockedByRefs(v) {
  if (Array.isArray(v)) return v.map((x) => normalizeBlockerRef(String(x))).filter(Boolean);
  if (typeof v === "string" && v.trim() && v.trim().toLowerCase() !== "null") return [normalizeBlockerRef(v)];
  return [];
}
function advanceColumn(designDir2, id, column, opts) {
  return withTrddLock(designDir2, id, async () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const proposalsReproposeOnly = trdd.zone === "proposals" && column === "proposal";
    if (trdd.zone !== "tasks" && !proposalsReproposeOnly) {
      return { ok: false, error: `Only an open (tasks/) TRDD can be advanced, or a proposals/ card re-proposed to column 'proposal'; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    let clearBlockedBy = false;
    if (trdd.column === "blocked" && column !== "blocked") {
      const refs = blockedByRefs(trdd.frontmatter?.["blocked-by"]);
      if (refs.length > 0) {
        if (opts.clearBlocker) {
          clearBlockedBy = true;
        } else {
          const stillOpen = refs.filter((ref) => {
            const blocker = findTrddAcrossRoots(designDir2, ref);
            return !blocker || !SHIPPED.has(blocker.column);
          });
          if (stillOpen.length > 0) {
            return {
              ok: false,
              error: `Cannot leave blocked \u2014 still open or unresolvable: ${stillOpen.join(", ")} (use --clear-blocker to override)`,
              status: 409
            };
          }
          clearBlockedBy = true;
        }
      }
    }
    if (!VALID_COLUMNS.includes(column)) {
      return { ok: false, error: `Invalid column "${column}" \u2014 not one of the ratified values`, status: 400 };
    }
    const wantZone = expectedZone(column, trdd.frontmatter ?? {});
    if (wantZone && wantZone !== trdd.zone) {
      return {
        ok: false,
        error: `Column "${column}" belongs in design/${wantZone}/, not ${trdd.zone}/ \u2014 advance does not move folders; use the promote/refuse/archive verb for that transition`,
        status: 409
      };
    }
    const completionRefusal = await completionGateRefusal(designDir2, trdd, column);
    if (completionRefusal) return { ok: false, status: 409, error: completionRefusal };
    let setPreBlockColumn = "";
    if (column === "blocked") {
      const enteringRefs = blockedByRefs(trdd.frontmatter?.["blocked-by"]);
      const now = /* @__PURE__ */ new Date();
      const todayDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      if (enteringRefs.length === 0 && !isParkedByOtherForm(trdd.frontmatter ?? {}, todayDay)) {
        return {
          ok: false,
          error: "3P-KAN-06: cannot move into blocked \u2014 `blocked-by` is empty and no other park form (a future `review-after:`, or a `hub-blocked`/`fleet-ask` label) is present. Set `blocked-by` (or one of those) first, then move.",
          status: 409
        };
      }
      if (trdd.column !== "blocked") {
        const existing = String(trdd.frontmatter?.["pre-block-column"] ?? "").trim();
        if (existing === "") {
          setPreBlockColumn = trdd.column;
        }
      }
    }
    let content = fs4.readFileSync(trdd.filePath, "utf-8");
    content = migrateLegacyApprovalTier(content).content;
    content = setFrontmatterField(content, "column", column);
    content = setFrontmatterField(content, "updated", opts.iso);
    for (const [k, v] of approvalRecordEdits(
      opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : void 0,
      trdd.frontmatter,
      column
    )) {
      content = setFrontmatterField(content, k, v);
    }
    if (!trdd.frontmatter?.status) {
      content = setFrontmatterField(content, "status", statusForZone(trdd.zone));
    }
    if (setPreBlockColumn) {
      content = setFrontmatterField(content, "pre-block-column", setPreBlockColumn);
    }
    let clearNote = "";
    if (clearBlockedBy) {
      content = setFrontmatterField(content, "blocked-by", "[]");
      if (trdd.frontmatter?.["pre-block-column"] !== void 0) {
        content = setFrontmatterField(content, "pre-block-column", "");
      }
      clearNote = opts.clearBlocker ? " Cleared blocked-by (--clear-blocker override)." : " Cleared blocked-by (all blockers terminal).";
    }
    content = opts.verdictToken ? setFrontmatterField(content, "verdict-token", opts.verdictToken) : removeFrontmatterField(content, "verdict-token");
    if (opts.note || opts.approver) {
      const who = opts.approver ? ` by ${opts.approver}` : "";
      content = appendApprovalLog(
        content,
        `- ${opts.iso} \u2014 column \u2192 ${column}${who}. ${opts.note ?? ""}${clearNote}`.trimEnd() + (opts.verdictToken ? ` Verifiable: verdict-token ${opts.verdictToken} (aimaestro-trdd.sh verify ${trdd.id}).` : "")
      );
    }
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column, filePath: trdd.filePath };
  });
}
async function completionGateRefusal(designDir2, trdd, column) {
  if (!COMPLETION_CLAIMING_COLUMNS.has(column)) return null;
  const { toGraphNode: toGraphNode2, openFlockChildren: openFlockChildren2, missingFlockChildren: missingFlockChildren2, flockChildLookup: flockChildLookup2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
  const parent = toGraphNode2(trdd);
  if (parent) {
    const childOf = flockChildLookup2(designDir2, (c) => {
      const child = findTrdd(designDir2, c);
      return child ? toGraphNode2(child) : null;
    });
    const open2 = openFlockChildren2(parent, childOf);
    if (open2.length > 0) {
      return `${trdd.id} has open npt/eht children: ${open2.join(", ")} \u2014 moving it to '${column}' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes`;
    }
    const missing = missingFlockChildren2(parent, childOf);
    const resolved = missing.map((ref) => ({ ref, card: findTrddAcrossRoots(designDir2, ref) }));
    const unparsed = resolved.flatMap((r) => r.card?.parseError ? [r.card] : []);
    const absent = resolved.filter((r) => !r.card?.parseError).map((r) => r.ref);
    if (unparsed.length > 0) {
      const ids = unparsed.map((k) => k.id).join(", ");
      const head = `${trdd.id} names npt/eht ${unparsed.length === 1 ? "child" : "children"} ${ids} whose frontmatter does not parse${absent.length > 0 ? `, and children that resolve to no card: ${absent.join(", ")}` : ""} \u2014 moving it to '${column}' would claim a completion over work that cannot be read. Repair each unparsed child${absent.length > 0 ? " and fix each ref to a missing card" : ""} first, then move it`;
      const perChild = unparsed.map((k) => `${k.id} (${oneLine(k.parseError ?? "")}): ${unparsedRepairHint(k)}`);
      return [head, ...perChild].join("\n");
    }
    if (missing.length > 0) {
      return `${trdd.id} names npt/eht children that resolve to no card: ${missing.join(", ")} \u2014 moving it to '${column}' would claim a completion over work that cannot be checked. Fix each ref to the card it means, or remove it with its reason recorded on the card, then move it`;
    }
  }
  const boxes = countAcceptanceBoxes(trdd.body ?? "");
  if (boxes.total === 0) {
    return `${trdd.id} has NO acceptance checklist, so moving it to '${column}' would record a completion that proves nothing: nothing states what the card promised or whether it delivered. Write the checklist first, then move it`;
  }
  if (boxes.open > 0) {
    return `${trdd.id} has ${boxes.open} of ${boxes.total} acceptance box(es) still unchecked \u2014 moving it to '${column}' would be a false completion. Either the work is not done, or an obsolete box must be struck through with its reason (never silently ticked)`;
  }
  return null;
}
function setTrddField(designDir2, id, field, value, opts = { iso: isoLocal().iso }) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "set");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, `to set \`${field}:\``);
    if (archived) return { ok: false, status: 409, error: archived };
    if (field === "column") {
      return {
        ok: false,
        status: 409,
        error: "refusing to set `column:` directly \u2014 a column change is half of a transition, and writing it without the zone `git mv` is how a card ends terminal in the OPEN zone. Use `trddgrep move <id> <column>`"
      };
    }
    if (/[\r\n\u0000-\u001f]/.test(value) || /[\r\n\u0000-\u001f:\s]/.test(field)) {
      return { ok: false, status: 400, error: "field and value must be one line, and a field name carries no colon or whitespace" };
    }
    const before = fs4.readFileSync(trdd.filePath, "utf-8");
    let content = migrateLegacyApprovalTier(before).content;
    content = setFrontmatterField(content, field, value);
    if (opts.bump !== false) content = setFrontmatterField(content, "updated", opts.iso);
    const violations = introducedViolations(
      candidateFrontmatter(before.split("\n")),
      candidateFrontmatter(content.split("\n")),
      trdd.zone
    );
    if (violations.length) {
      return { ok: false, status: 409, error: `refusing the set \u2014 it would introduce: ${violations.join("; ")}` };
    }
    let renamedTo = null;
    let renameTracked = false;
    let stagedRename;
    if (field === "title") {
      const target = renamedTrddPath(trdd, value);
      if (!target) {
        return {
          ok: false,
          status: 409,
          error: `refusing to rename ${trdd.id} \u2014 its filename is not a TRDD filename the slug grammar recognises, so the identifying part cannot be preserved`
        };
      }
      if (target !== trdd.filePath) {
        if (fs4.existsSync(target)) {
          return {
            ok: false,
            status: 409,
            error: `refusing to rename ${trdd.id} \u2014 ${path5.basename(target)} already exists in design/${trdd.zone}/; nothing was changed`
          };
        }
        try {
          renameTracked = renameTrddFile(designDir2, trdd.filePath, target).tracked;
        } catch (err) {
          return {
            ok: false,
            status: 409,
            error: `refusing to rename ${trdd.id} \u2014 ${err.message}`
          };
        }
        renamedTo = target;
        content = syncBodyH1(content, trdd.title ?? "", value);
      }
    }
    try {
      atomicWriteSync(renamedTo ?? trdd.filePath, content);
      if (renamedTo && renameTracked) {
        const top = fs4.realpathSync(
          execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: path5.dirname(designDir2), encoding: "utf-8", stdio: "pipe" }).trim()
        );
        const dir = fs4.realpathSync(path5.dirname(renamedTo));
        const announced = {
          from: path5.relative(top, path5.join(dir, path5.basename(trdd.filePath))),
          to: path5.relative(top, path5.join(dir, path5.basename(renamedTo)))
        };
        if (!stageMovedFile(designDir2, renamedTo)) {
          throw new Error(
            `could not stage the renamed card ${path5.basename(renamedTo)} \u2014 the index would otherwise hold the OLD blob at the NEW path`
          );
        }
        stagedRename = announced;
      }
    } catch (err) {
      if (renamedTo) undoRenameTrddFile(designDir2, trdd.filePath, renamedTo, renameTracked, before);
      throw err;
    }
    return {
      ok: true,
      id: trdd.id,
      column: trdd.column ?? "",
      filePath: renamedTo ?? trdd.filePath,
      ...stagedRename ? { stagedRename } : {}
    };
  });
}
function appendTrddSection(designDir2, id, heading, text, opts) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "append");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, "the append");
    if (archived) return { ok: false, status: 409, error: archived };
    const marker = heading.startsWith("## ") ? heading : `## ${heading}`;
    if (/[\r\n\u0000-\u001f]/.test(text) || /[\r\n\u0000-\u001f]/.test(heading)) {
      return { ok: false, status: 400, error: "the heading and the text must each be one line \u2014 a newline here could open a second `---` fence and everything after it would read as frontmatter" };
    }
    let content = fs4.readFileSync(trdd.filePath, "utf-8");
    const willCreate = findHeadingLine(content.split("\n"), heading) === -1;
    if (willCreate && !opts.create) {
      return {
        ok: false,
        status: 400,
        error: `no section named "${heading}"; existing sections: ${existingSectionHeadings(content).join(", ") || "(none)"} \u2014 pass --create to add it`
      };
    }
    const isApprovalLog = heading.replace(/^##\s*/, "").trim().toLowerCase() === "approval log";
    if (willCreate && !isApprovalLog && isDefinitiveCard(trdd.column, trdd.zone)) {
      return {
        ok: false,
        status: 409,
        error: `refusing to create "## ${heading.replace(/^##\s*/, "")}" on a definitive card (column: ${trdd.column} in design/${trdd.zone}/) \u2014 only "## Approval log" may be created here`
      };
    }
    content = appendToSection(content, marker, text, { create: true });
    if (opts.bump !== false) content = setFrontmatterField(content, "updated", opts.iso);
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column: trdd.column ?? "", filePath: trdd.filePath, created: willCreate };
  });
}
function checkTrddBox(designDir2, id, ordinal, opts) {
  return withTrddLock(designDir2, id, () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "check-box");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, "to change a checkbox");
    if (archived) return { ok: false, status: 409, error: archived };
    const content = fs4.readFileSync(trdd.filePath, "utf-8");
    const lines = content.split("\n");
    const mark = opts.check === false ? " " : "x";
    const boxes = acceptanceBoxes(lines);
    const box = boxes[ordinal - 1];
    if (!box) {
      return { ok: false, status: 404, error: `no acceptance box ${ordinal} \u2014 the card has ${boxes.length} (fenced code is not counted, matching the terminal gate)` };
    }
    if (box.mark === mark) {
      return { ok: false, status: 409, error: `box ${ordinal} is already \`[${mark}]\` \u2014 refusing a write that changes nothing, because a no-op that reports success is how a card comes to claim a state it does not carry` };
    }
    lines[box.index] = `${box.prefix}${mark}${box.suffix}`;
    let next = lines.join("\n");
    if (opts.bump !== false) next = setFrontmatterField(next, "updated", opts.iso);
    atomicWriteSync(trdd.filePath, next);
    return { ok: true, id: trdd.id, column: trdd.column ?? "", filePath: trdd.filePath };
  });
}
function archiveTrdd(designDir2, id, opts) {
  return withTrddLock(designDir2, id, async () => {
    const trdd = findTrdd(designDir2, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = unparsedCardRefusal(trdd, "archive");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    if (trdd.zone === "archived") {
      return {
        ok: false,
        status: 409,
        error: `${trdd.id} is already archived \u2014 ${archivedWriteRefusal("archived", "a second archive")}. To record that a newer card replaces it, set \`supersedes: [${trdd.id}]\` on the replacement`
      };
    }
    const finalColumn = opts.state ?? trdd.column ?? "";
    let clearBlockedBy = false;
    if (opts.state && trdd.column === "blocked") {
      const refs = blockedByRefs(trdd.frontmatter?.["blocked-by"]);
      if (refs.length > 0) {
        if (opts.clearBlocker) {
          clearBlockedBy = true;
        } else {
          const stillOpen = refs.filter((ref) => {
            const blocker = findTrddAcrossRoots(designDir2, ref);
            return !blocker || !SHIPPED.has(blocker.column);
          });
          if (stillOpen.length > 0) {
            return {
              ok: false,
              error: `Cannot leave blocked \u2014 still open or unresolvable: ${stillOpen.join(", ")} (use --clear-blocker to override)`,
              status: 409
            };
          }
          clearBlockedBy = true;
        }
      }
    }
    const completionRefusal = await completionGateRefusal(designDir2, trdd, finalColumn);
    if (completionRefusal) return { ok: false, status: 409, error: completionRefusal };
    const { toPath: newPath, tracked } = moveZone(designDir2, trdd, "archived");
    const edits = [["updated", opts.iso], ["status", statusForZone("archived")]];
    if (opts.state) edits.unshift(["column", opts.state]);
    for (const [k, v] of approvalRecordEdits(
      opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : void 0,
      trdd.frontmatter,
      finalColumn
    )) {
      edits.push([k, v]);
    }
    if (opts.state === "superseded" && opts.supersededBy) {
      edits.push(["superseded-by", `[${opts.supersededBy}]`]);
    }
    let clearNote = "";
    if (clearBlockedBy) {
      edits.push(["blocked-by", "[]"]);
      if (trdd.frontmatter?.["pre-block-column"] !== void 0) {
        edits.push(["pre-block-column", ""]);
      }
      clearNote = opts.clearBlocker ? " Cleared blocked-by (--clear-blocker override)." : " Cleared blocked-by (all blockers terminal).";
    }
    editAfterMove(
      designDir2,
      trdd.filePath,
      newPath,
      tracked,
      edits,
      opts.state ? `- ${opts.iso} \u2014 ${opts.state.toUpperCase()} by ${opts.approver}. ${opts.reason ?? `archived as ${opts.state} (from column ${trdd.column || "none"})`}.${clearNote}` : `- ${opts.iso} \u2014 ARCHIVED (column kept: ${finalColumn}) by ${opts.approver}. ${opts.reason ?? "archived as-is \u2014 definitive"}.`
    );
    if (tracked) stageMovedFile(designDir2, newPath);
    return { ok: true, id: trdd.id, from: trdd.zone, to: "archived", column: finalColumn, filePath: newPath };
  });
}
var idFromFilename, NoFrontmatterError, STATE_HEADING_SOURCE, SectionNotFoundError, LEGACY_TIER_LABEL, PENDING_COLUMNS;
var init_trdd_store = __esm({
  "src/lib/trdd-store.ts"() {
    init_kinds();
    init_store();
    init_gray_matter_nocache();
    init_trdd_edit_guard();
    init_trdd_vocabulary();
    init_trdd_candidate();
    init_trdd_body();
    init_json_io();
    init_edit();
    init_trdd_vocabulary();
    init_kinds();
    init_kinds();
    idFromFilename = trddIdFromFilename;
    NoFrontmatterError = class extends Error {
      constructor(reason) {
        super(`cannot set a frontmatter field: ${reason}`);
        this.name = "NoFrontmatterError";
      }
    };
    STATE_HEADING_SOURCE = String.raw`^##[ \t]*⏵?[ \t]*STATE(?![\w-])(?![ \t]+\w)`;
    SectionNotFoundError = class extends Error {
      constructor(heading, existing) {
        super(`no section named "${heading}"; existing sections: ${existing.length ? existing.join(", ") : "(none)"}`);
        this.name = "SectionNotFoundError";
      }
    };
    LEGACY_TIER_LABEL = { "0": "none", "1": "chief-of-staff", "2": "manager", "3": "user" };
    PENDING_COLUMNS = /* @__PURE__ */ new Set(["proposal", "superseded"]);
  }
});

// src/lib/trdd-doctor.ts
var trdd_doctor_exports = {};
__export(trdd_doctor_exports, {
  AUTHORITY_RANK: () => AUTHORITY_RANK,
  BLOCKER_HOLDS_IF_RE: () => BLOCKER_HOLDS_IF_RE,
  BRACKET_COLUMNS: () => BRACKET_COLUMNS,
  CHECKLIST_GATE_SINCE: () => CHECKLIST_GATE_SINCE,
  LINT_RULE_CODES: () => LINT_RULE_CODES,
  PROBE_GATE_SINCE: () => PROBE_GATE_SINCE,
  REFERENCE_CONSISTENCY_RULES: () => REFERENCE_CONSISTENCY_RULES,
  SEVERITIES: () => SEVERITIES,
  TERMINAL_DONE: () => TERMINAL_DONE3,
  TIER_TO_REQUIREMENT: () => TIER_TO_REQUIREMENT,
  VALID_COLUMNS: () => VALID_COLUMNS,
  WORKING_COLUMNS: () => WORKING_COLUMNS,
  bodyClaimAgreesWithColumn: () => bodyClaimAgreesWithColumn,
  boolFieldValue: () => boolFieldValue,
  countAcceptanceBoxes: () => countAcceptanceBoxes,
  countDesignDividers: () => countDesignDividers,
  defaultColumnForMissing: () => defaultColumnForMissing,
  expectedZone: () => expectedZone,
  findBodyStateClaim: () => findBodyStateClaim,
  fixCorpus: () => fixCorpus,
  isPipelineStateValue: () => isPipelineStateValue,
  lintCorpus: () => lintCorpus,
  loadCorpus: () => loadCorpus,
  parseIsoMs: () => parseIsoMs,
  readyQueue: () => readyQueue,
  readyQueueFrom: () => readyQueueFrom,
  referenceNeighbourhood: () => referenceNeighbourhood,
  removeBodyStateClaimLine: () => removeBodyStateClaimLine
});
import fs5 from "fs";
import path6 from "path";
import { execFileSync as execFileSync2 } from "child_process";
function countDesignDividers(body) {
  return body.split("\n").filter((l) => l.trim() === "<!-- @trdd:design-body -->").length;
}
function boolFieldValue(v) {
  if (v === true || v === "true") return true;
  if (v === false || v === "false") return false;
  return void 0;
}
function parseIsoMs(v) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const ms = Date.parse(s);
  return Number.isNaN(ms) ? null : ms;
}
function findBodyStateClaim(body) {
  return bodyStateClaimLines(body.split("\n"))[0]?.claim ?? "";
}
function bodyClaimAgreesWithColumn(claim, column) {
  return bodyClaimVerdict(claim, column) === "agrees";
}
function removeBodyStateClaimLine(text) {
  const lines = text.split("\n");
  const bodyStart = bodyStartIndex(lines);
  if (bodyStart === null) return null;
  const hit = bodyStateClaimLines(lines)[0];
  if (!hit) return null;
  lines.splice(hit.index, 1);
  return lines.join("\n");
}
function dateFieldRepairable(field, column) {
  return field === "updated" || !TERMINAL_DONE3.includes(column);
}
function frontmatterEnd(text) {
  return text.indexOf("\n---", 3);
}
function offFormatDatetime(v) {
  if (!(v instanceof Date) || Number.isNaN(v.getTime())) return null;
  const noTimeOfDay = v.getUTCHours() === 0 && v.getUTCMinutes() === 0 && v.getUTCSeconds() === 0 && v.getUTCMilliseconds() === 0;
  return noTimeOfDay ? null : v;
}
function loadCorpus(designDir2) {
  const cards2 = [];
  const unparsed = [];
  const nodes = [];
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir2, zone)) {
      const parsed = parseTrddFile(file, zone);
      if (!parsed) {
        unparsed.push(file);
        continue;
      }
      const body = parsed.body ?? "";
      cards2.push({
        id: normalizeTrddRef(parsed.id),
        zone,
        filePath: file,
        column: String(parsed.column ?? "").trim(),
        title: String(parsed.title ?? "").trim(),
        fm: parsed.frontmatter ?? {},
        ...parsed.parseError ? { parseError: parsed.parseError } : {},
        stateReadsDone: STATE_READS_DONE.test(
          body.match(/##\s*⏵?\s*STATE[\s\S]{0,1200}/i)?.[0] ?? ""
        ),
        h1: body.match(/^#\s+(.+)$/m)?.[1] ?? "",
        bodyStateClaim: findBodyStateClaim(body),
        boxes: countAcceptanceBoxes(body),
        designDividers: countDesignDividers(body)
      });
      const node = toGraphNode(parsed);
      if (node) nodes.push(node);
    }
  }
  return { cards: cards2, unparsed, nodes };
}
function lintCorpus(designDir2) {
  const { cards: cards2, unparsed, nodes } = loadCorpus(designDir2);
  const findings = [];
  const archivedPaths = new Set(cards2.filter((c) => c.zone === "archived").map((c) => c.filePath));
  const add = (f) => {
    if (!LINT_RULE_CODES.has(f.rule)) throw new Error(`lint emitted rule ${f.rule}, which is not in LINT_RULE_CODES \u2014 register it`);
    findings.push(archivedPaths.has(f.filePath) ? { ...f, autofixable: false } : f);
  };
  const corpusScope = scopeOfDesignDir(designDir2);
  const corpusRealRoot = corpusIdentity(designDir2);
  for (const file of unparsed) {
    add({
      rule: "UNPARSEABLE",
      severity: "error",
      id: "?",
      filePath: file,
      message: "file matches a TRDD filename but the store cannot parse it \u2014 it is invisible to every board query",
      autofixable: false
    });
  }
  for (const c of cards2) {
    if (!c.parseError) continue;
    add({
      rule: "UNPARSEABLE",
      severity: "error",
      id: c.id,
      filePath: c.filePath,
      message: `frontmatter does not parse (${c.parseError}) \u2014 every field reads as ABSENT, so the board sees a card with no column and no title while the real ones sit in the file. Repair the YAML by hand: an autofix here would insert a SECOND copy of each missing field and do it again on every run`,
      autofixable: false
    });
  }
  const byId2 = /* @__PURE__ */ new Map();
  for (const c of cards2) {
    if (!byId2.has(c.id)) byId2.set(c.id, []);
    byId2.get(c.id).push(c);
  }
  const crossRoot = /* @__PURE__ */ new Map();
  const refCard = (k) => {
    const mine = byId2.get(k)?.[0];
    if (mine) return mine;
    if (!crossRoot.has(k)) crossRoot.set(k, findTrddInSibling(designDir2, k));
    return crossRoot.get(k) ?? null;
  };
  const claimedBy = /* @__PURE__ */ new Map();
  for (const c of cards2) {
    for (const kind of ["npt", "eht"]) {
      for (const child of asList(c.fm[kind])) {
        const k = normalizeTrddRef(child.replace(/^TRDD-/i, ""));
        if (!claimedBy.has(k)) claimedBy.set(k, []);
        claimedBy.get(k).push({ parent: c.id, kind });
      }
    }
  }
  for (const [id, dupes] of byId2) {
    if (dupes.length > 1) {
      add({
        rule: "ID-DUPLICATE",
        severity: "error",
        id,
        filePath: dupes.map((d) => d.filePath).join(" | "),
        message: `id ${id} is used by ${dupes.length} files \u2014 a citation by id no longer identifies one TRDD, which is the single property the whole citation grammar rests on`,
        autofixable: false
      });
    }
  }
  try {
    const refusedDir = path6.join(designDir2, "refused");
    const leftover = fs5.readdirSync(refusedDir).filter((f) => /^TRDD-.*\.md$/i.test(f));
    if (leftover.length > 0) {
      add({
        rule: "LEGACY-REFUSED-FOLDER",
        severity: "warn",
        id: "(corpus)",
        filePath: refusedDir,
        message: `${leftover.length} card(s) still sit in the legacy design/refused/ folder \u2014 the owner ruled there is no refused folder; refused is a column in proposals/ (Emasoft/ai-maestro-janitor#309). Move them.`,
        autofixable: false
      });
    }
  } catch (err) {
    if (err?.code !== "ENOENT") throw err;
  }
  for (const c of cards2) {
    if (c.parseError) continue;
    const fmHas = (k) => c.fm[k] !== void 0 && c.fm[k] !== null && String(c.fm[k]) !== "";
    if (!c.column) {
      add({
        rule: "COLUMN-MISSING",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `no \`column:\` \u2014 the card cannot be placed on the board, so it appears in NO count and NO column (it is invisible, not broken). Auto-fix sets \`${defaultColumnForMissing(c.fm)}\` per the uncertainty law (3P-TRDD-11: backburner unless approved; design, or design_ai_review when a design body is already present)`,
        autofixable: true
      });
    } else if (!VALID_COLUMNS.includes(c.column)) {
      add({
        rule: "COLUMN-UNKNOWN",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `column '${c.column}' is not one of the ratified 22 (+ bracket) values \u2014 every consumer aligns TO this vocabulary, never the reverse`,
        autofixable: false
      });
    }
    const statusVal = fmHas("status") ? String(c.fm["status"]).trim() : "";
    if (statusVal && isPipelineStateValue(statusVal)) {
      add({
        rule: "STATUS-HOLDS-COLUMN-VALUE",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `\`status: ${statusVal}\` holds a COLUMN value \u2014 the v1 field spelled the pipeline state, and v2 moved that to \`column:\`. Two state fields = two truths. (\`status:\` itself is legitimate for a different aspect; only a column value in it is wrong.)`,
        autofixable: true
      });
    }
    if (statusVal && !isPipelineStateValue(statusVal)) {
      if (!TRDD_STATUSES.includes(statusVal)) {
        add({
          rule: "STATUS-INVALID",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `\`status: ${statusVal}\` is not one of the three life-stage values (${TRDD_STATUSES.join(", ")}) \u2014 the owner ruling enforces exactly these three`,
          autofixable: false
        });
      } else {
        const wantStatus = statusForZone(c.zone);
        if (statusVal !== wantStatus) {
          const archived2 = c.zone === "archived";
          add({
            rule: "STATUS-ZONE-MISMATCH",
            severity: archived2 ? "warn" : "error",
            id: c.id,
            filePath: c.filePath,
            message: `\`status: ${statusVal}\` disagrees with the card's own folder, design/${c.zone}/ \u2014 which implies \`status: ${wantStatus}\`` + (archived2 ? " (history \u2014 archived cards are immutable, D8; recorded, not repairable)" : ""),
            autofixable: false
          });
        }
      }
    } else if (!statusVal && !isDefinitiveCard(c.column, c.zone)) {
      let fixable;
      try {
        fixable = frontmatterEnd(fs5.readFileSync(c.filePath, "utf8")) !== -1;
      } catch (e) {
        if (e?.code !== "ENOENT") throw e;
        fixable = false;
      }
      add({
        rule: "STATUS-MISSING",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: fixable ? `no \`status:\` \u2014 design/${c.zone}/ implies \`status: ${statusForZone(c.zone)}\`. Auto-fix adds it (mechanical \u2014 no \`updated:\` bump)` : `no \`status:\` \u2014 design/${c.zone}/ implies \`status: ${statusForZone(c.zone)}\`. Not auto-fixable: the frontmatter has no closing \`---\`, so add both by hand`,
        autofixable: fixable
      });
    }
    const declaredScope = fmHas("scope") ? String(c.fm["scope"]).trim() : "";
    if (declaredScope) {
      const actualScope = corpusScope;
      if (declaredScope !== actualScope) {
        add({
          rule: "SCOPE-CONTRADICTS-PATH",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `\`scope: ${declaredScope}\` contradicts the card's own location, which is a ${actualScope} corpus. The PATH is authoritative (ai-maestro#163), so either the card moved and the field went stale, or the field was hand-written wrong. Not auto-repaired: rewriting the field and moving the file are both plausible fixes and only a human knows which move was intended.`,
          autofixable: false
        });
      }
    }
    const realCard = corpusIdentity(c.filePath);
    if (realCard !== corpusRealRoot && !realCard.startsWith(corpusRealRoot + path6.sep)) {
      add({
        rule: "CARD-STORED-OUTSIDE-CORPUS",
        // `error`, and a WARN here was measured to be deletion. I demoted this to `warn`
        // one commit ago reasoning that it still carried the signal — then checked, and
        // `trddgrep validate` exits 0 with this finding present. It PRINTS it and gates on
        // nothing. Only `--strict` counts warnings, and nothing invokes --strict by
        // default, so a warn on a privacy boundary is a finding nobody's automation reads.
        //
        // The DATETIME rule beside this one IS correctly a warn, and citing it was the
        // mistake: its own comment justifies the severity because both datetime dialects
        // parse to a valid instant — no correctness consequence. Here the consequence is a
        // privacy boundary, so the precedent's verdict does not transfer with its reasoning.
        //
        // The benign population this was demoted to protect is HYPOTHETICAL — a corpus
        // symlinked into a synced volume. The measured one is zero: 0 symlinks across all
        // 9 local corpora on this host. Blocking a real laundering path outranks sparing a
        // user nobody has observed, and that user gets a loud, fixable error rather than a
        // silent pass.
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `this card is reachable from the corpus but its bytes live at ${realCard}, outside it. A scope is a privacy boundary and privacy follows the storage, so a card symlinked in from another scope can declare the reached corpus's scope and be certified by SCOPE-CONTRADICTS-PATH. Move the file or remove the link; not auto-repaired, because which of those is right depends on where the card was meant to live.`,
        autofixable: false
      });
    }
    for (const [field, value] of Object.entries(c.fm)) {
      if (!offFormatDatetime(value) || !dateFieldRepairable(field, c.column)) continue;
      add({
        rule: "DATE-NOT-LOCAL-OFFSET",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `\`${field}:\` carries a UTC-\`Z\` instant instead of the mandated \`%Y-%m-%dT%H:%M:%S%z\` local offset \u2014 two date dialects in one grep-first corpus. Auto-fix CONVERTS the instant it already holds; it never stamps \`now\``,
        autofixable: true
      });
    }
    if (c.bodyStateClaim) {
      const agrees = bodyClaimAgreesWithColumn(c.bodyStateClaim, c.column);
      const v1Filename = /TRDD-[0-9a-f]{8}-[0-9a-f]{4}-/i.test(path6.basename(c.filePath));
      add({
        rule: "BODY-STATE-CLAIM",
        severity: agrees || v1Filename ? "warn" : "error",
        id: c.id,
        filePath: c.filePath,
        message: agrees ? `the body restates the pipeline position ("${c.bodyStateClaim}") that \`column: ${c.column}\` already owns \u2014 a second copy, free to go stale (3P-TRDD-10)` : `the body claims "${c.bodyStateClaim}" while \`column: ${c.column}\` \u2014 the card asserts TWO states at once, and a reader nineteen lines in believes the body (3P-TRDD-10). Which is true is a judgement, so this is never auto-repaired`,
        // Only the AGREEING case is derivable: drop the redundant line. A disagreement must
        // never be auto-resolved — picking one silently is how a tool loses work.
        //
        // AND ONLY ON A CARD THAT IS NOT FROZEN (TRDD-I8UC56GZ). The fixer's own branch
        // carries `!frozen` — deliberately, because IND step 12 freezes a terminal card's
        // body and permits removing a body line only when it FALSELY contradicts the
        // column, which is the disagreeing case, not this one. This flag did not carry
        // that condition, so for a terminal card whose body claim AGREES the linter
        // promised a repair the fixer correctly declines. Measured on this corpus: 3
        // findings (70A521D9, EAC02238, EF0C6C0A — all terminal) declared autofixable
        // that `trddgrep fix` has never touched and must never touch. Same defect class
        // as APPROVAL-TIER-DEPRECATED earlier on this card, and subtler: that flag was
        // unconditionally wrong, this one is wrong only on the frozen subset, so the
        // corpus-wide `fix` run looked clean while the promise was live.
        autofixable: agrees && !TERMINAL_DONE3.includes(c.column)
      });
    }
    if (c.designDividers > 1) {
      add({
        rule: "DESIGN-BODY-DIVIDER-DUPLICATE",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `body contains ${c.designDividers} \`<!-- @trdd:design-body -->\` dividers \u2014 at most ONE is allowed, else "the design half" is ambiguous (3P-TRDD-13)`,
        autofixable: false
      });
    }
    const hasDivider = c.designDividers > 0;
    const designIncluded = boolFieldValue(c.fm["design-included"]);
    if (hasDivider !== (designIncluded === true)) {
      add({
        rule: "DESIGN-INCLUDED-MISMATCH",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: hasDivider ? "`<!-- @trdd:design-body -->` divider is present but `design-included:` is not `true` \u2014 the fields exist so a board query never has to open the body (3P-TRDD-13)" : `\`design-included: ${c.fm["design-included"]}\` but the body carries no \`<!-- @trdd:design-body -->\` divider \u2014 nothing to include`,
        autofixable: false
      });
    }
    if (boolFieldValue(c.fm["design-approved"]) === true && designIncluded !== true) {
      add({
        rule: "DESIGN-APPROVED-WITHOUT-INCLUDED",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: "`design-approved: true` but `design-included:` is not `true` \u2014 a design cannot be approved before it exists (3P-TRDD-13)",
        autofixable: false
      });
    }
    if (fmHas("first-design-draft") && designIncluded !== true) {
      add({
        rule: "DESIGN-DRAFT-WITHOUT-INCLUDED",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: "`first-design-draft:` is set but `design-included:` is not `true` \u2014 the draft timestamp names a design body that the card does not declare (3P-TRDD-13)",
        autofixable: false
      });
    }
    if (fmHas("first-design-draft") && fmHas("last-design-revision")) {
      const first = parseIsoMs(c.fm["first-design-draft"]);
      const last = parseIsoMs(c.fm["last-design-revision"]);
      if (first !== null && last !== null && last < first) {
        add({
          rule: "DESIGN-REVISION-BEFORE-DRAFT",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `\`last-design-revision: ${c.fm["last-design-revision"]}\` precedes \`first-design-draft: ${c.fm["first-design-draft"]}\` \u2014 a revision cannot happen before the design existed (3P-TRDD-13)`,
          autofixable: false
        });
      }
    }
    if (fmHas("approval-tier")) {
      const decoded = TIER_TO_REQUIREMENT[String(c.fm["approval-tier"]).trim()];
      const declared = String(c.fm["min-approval-requirement"] ?? "").trim();
      if (declared && decoded && declared !== decoded) {
        add({
          rule: "APPROVAL-FIELD-CONFLICT",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `\`approval-tier: ${c.fm["approval-tier"]}\` decodes to '${decoded}' but \`min-approval-requirement: ${declared}\` \u2014 the card names TWO different required approvers, and which one binds depends on which field the reader happens to prefer. Resolve by hand: deleting the wrong one is a governance decision, not a mechanical fix`,
          autofixable: false
        });
      } else {
        add({
          rule: "APPROVAL-TIER-DEPRECATED",
          severity: "warn",
          id: c.id,
          filePath: c.filePath,
          message: `carries the deprecated \`approval-tier: ${c.fm["approval-tier"]}\`${decoded ? ` (= '${decoded}')` : ""} \u2014 the overlay retired the number for a named rung. Decode-only on legacy cards; never written on a new one`,
          // NOT autofixable BY THIS TOOL, and the distinction is the whole point (TRDD-I8UC56GZ).
          // It IS mechanically derivable — but the approval rules say migrate "on next touch,
          // never in a mass rewrite", and `fix` is exactly a mass rewrite. So the repair lives on
          // the WRITE paths (`migrateLegacyApprovalTier`, run by every transition verb) and a card
          // migrates as work reaches it. This flag used to read `Boolean(decoded)` — true for 82
          // cards `fix` has never touched, which is a linter promising a repair its own fixer does
          // not make: the exact lint-vs-fix predicate drift this repo has been bitten by before,
          // pointed the other way round.
          autofixable: false
        });
      }
    }
    const watchdogScans = c.zone === "tasks" || c.zone === "proposals" && c.column !== "refused";
    const missingMeta = [];
    if (watchdogScans && c.zone === "tasks" && !fmHas("assignee")) {
      missingMeta.push(["assignee", "this card is OPEN work with no owner \u2014 the D4 watchdog asserts `assignee` is set, and the board renders no one"]);
    }
    if (watchdogScans && !fmHas("min-approval-requirement") && !fmHas("approval-tier")) {
      missingMeta.push(["min-approval-requirement", "the D4 floor comparison has nothing to compare the objective floor AGAINST, so the watchdog silently cannot evaluate this card at all"]);
    }
    if (watchdogScans && !fmHas("created-by")) {
      missingMeta.push(["created-by", "mandate provenance and the derived-TRDD invariant both read authorship, and neither can resolve it from any other field"]);
    }
    for (const [field, why] of missingMeta) {
      add({
        rule: "META-MISSING",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `no \`${field}:\` \u2014 ${why}`,
        autofixable: false
      });
    }
    if (!c.title) {
      add({
        rule: "TITLE-MISSING",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: "no `title:` \u2014 auto-fix lifts it from the H1",
        autofixable: true
      });
    } else if (c.title.includes(":")) {
      add({
        rule: "TITLE-COLON",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: "title contains a colon \u2014 breaks grep-first flow-style frontmatter parsing",
        autofixable: false
      });
    }
    if (!/^[A-Z0-9]{8}$/.test(c.id)) {
      add({
        rule: "ID-SHAPE",
        severity: c.id ? "warn" : "error",
        id: c.id || "?",
        filePath: c.filePath,
        message: `id '${c.id}' is not 8-char UPPERCASE base36. Uppercase is load-bearing: macOS/Windows filenames are case-insensitive, so a lowercase id can fold onto an existing one`,
        autofixable: true
      });
    }
    for (const req of REQUIRED_DATE_FIELDS) {
      if (!fmHas(req)) {
        add({
          rule: dateMissingRule(req),
          severity: "warn",
          id: c.id,
          filePath: c.filePath,
          message: `no \`${req}:\` \u2014 the board sorts on \`updated\``,
          autofixable: true
        });
      }
    }
    const want = expectedZone(c.column, c.fm);
    if (want && want !== c.zone && c.zone !== "archived") {
      add({
        rule: "ZONE-MISMATCH",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `column '${c.column}' belongs in design/${want}/ but the file is in design/${c.zone}/ \u2014 design/tasks/ IS the definition of OPEN work, so a terminal card left there makes the open count a lie. Fix with \`git mv\` (commit the content FIRST: git mv stages the bytes on disk, so an edit made after the move is left unstaged)`,
        autofixable: false
      });
    }
    const CHECKLIST_GATED = ["complete", "completed", "published", "live"];
    if (CHECKLIST_GATED.includes(c.column)) {
      const day = frontmatterDay(c.fm["updated"]);
      const boundaryNote = day ? "" : " (the 2026-07-31 grandfather boundary could not be evaluated: `updated:` is unparseable \u2014 failing open; the boundary reads `updated:` as a proxy for the terminal transition)";
      if (!day || day >= CHECKLIST_GATE_SINCE) {
        const back = String(c.fm["pre-block-column"] ?? "").trim() || "dev";
        const archived2 = c.zone === "archived";
        const history = " \u2014 history: archived cards are immutable (D8); the archive transition gate should have refused this";
        if (c.boxes.total === 0) {
          add({
            rule: "TERMINAL-WITHOUT-CHECKLIST",
            severity: archived2 ? "warn" : "error",
            id: c.id,
            filePath: c.filePath,
            message: archived2 ? `is '${c.column}' with NO acceptance checklist${history}${boundaryNote}` : `is '${c.column}' with NO acceptance checklist \u2014 the completion gate is written over boxes that are unchecked, so a card with no boxes passes it having PROVEN NOTHING. Nothing records what this card promised or whether it delivered. Move it back to '${back}', write the checklist, then close it${boundaryNote}`,
            autofixable: false
          });
        } else if (c.boxes.open > 0) {
          add({
            rule: "TERMINAL-WITH-OPEN-BOX",
            severity: archived2 ? "warn" : "error",
            id: c.id,
            filePath: c.filePath,
            message: archived2 ? `is '${c.column}' with ${c.boxes.open} of ${c.boxes.total} acceptance box(es) still unchecked${history}${boundaryNote}` : `is '${c.column}' with ${c.boxes.open} of ${c.boxes.total} acceptance box(es) still unchecked \u2014 a false completion. Either the work is not done (move it back to '${back}') or the box is obsolete and must be struck through with its reason, never silently ticked${boundaryNote}`,
            autofixable: false
          });
        }
      }
    }
    const FUTURE_SKEW_MS = 10 * 60 * 1e3;
    const updatedRaw = String(c.fm["updated"] ?? "").trim();
    if (updatedRaw) {
      const t = Date.parse(updatedRaw);
      if (Number.isFinite(t) && t > Date.now() + FUTURE_SKEW_MS) {
        add({
          rule: "UPDATED-IN-THE-FUTURE",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `has \`updated: ${updatedRaw}\`, which is in the FUTURE \u2014 the board sorts on this field, so the card parks at the top until real time catches up. The cause is almost always a timestamp TYPED from memory rather than read: use \`date +%Y-%m-%dT%H:%M:%S%z\` and paste what it prints`,
          autofixable: false
        });
      }
    }
    const blockedBy = localRefList("blocked-by", c.fm["blocked-by"]);
    const decisionBlockers = decisionRefList(c.fm["blocked-by"]);
    const nonLocalBlockers = externalRefList(c.fm["blocked-by"]);
    const allBlockers = [...blockedBy, ...nonLocalBlockers, ...decisionBlockers];
    const archived = c.zone === "archived";
    if (!archived && c.column === "blocked" && allBlockers.length === 0) {
      add({
        rule: "BLOCKED-WITHOUT-BLOCKER",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: "column is `blocked` but `blocked-by:` is empty \u2014 nothing records what would unblock it, so it can NEVER be noticed as unblocked. A card that cannot be unblocked is a card that is silently abandoned",
        autofixable: false
      });
    }
    if (!archived && c.column === "blocked" && !fmHas("pre-block-column")) {
      add({
        rule: "BLOCKED-NO-RESTORE-POINT",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: "blocked without `pre-block-column:` \u2014 when the blocker clears there is no record of where to put it back, so it will land in the wrong column or be forgotten",
        autofixable: false
      });
    }
    {
      const now = /* @__PURE__ */ new Date();
      const todayDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const otherReason = parkReason(c.fm, todayDay);
      const parked = !archived && (c.column === "blocked" || allBlockers.length > 0 || otherReason !== null);
      if (parked) {
        const probe = String(c.fm["blocker-probe"] ?? "").trim();
        const holds = String(c.fm["blocker-holds-if"] ?? "").trim();
        const canary = String(c.fm["blocker-probe-canary"] ?? "").trim();
        const day = frontmatterDay(c.fm["updated"]);
        const sev = !day || day >= PROBE_GATE_SINCE ? "error" : "warn";
        if (probe === "" || holds === "") {
          add({
            rule: "BLOCKED-WITHOUT-PROBE",
            severity: sev,
            id: c.id,
            filePath: c.filePath,
            message: `is parked (${c.column === "blocked" ? "column blocked" : allBlockers.length ? "blocked-by non-empty" : otherReason === "review-after" ? `review-after ${frontmatterDay(c.fm["review-after"])}` : `${otherReason} label`}) with no runnable blocker probe \u2014 its blocker is a VALUE with a silent timestamp and will rot while reading as current. Add \`blocker-probe: <argv>\` + \`blocker-holds-if: exit-0|exit-nonzero|match:<re>|not-match:<re>\` (take the needle from the EMITTER's source, never from vocabulary seen elsewhere). NOTE: a probe is an AGENT-RUNNABLE RECIPE, never self-firing \u2014 this doctor deliberately never executes it (frontmatter is git-tracked + agent-writable; validate spawning sh -c would be RCE for every linter caller) \u2014 so an agent or human must RUN it to reassess the block. Design the recipe so BOTH stdout and exit code fail closed: an echo-tailed recipe exits 0 in every arm, so key the verdict on the STDOUT string only`,
            autofixable: false
          });
        } else if (!BLOCKER_HOLDS_IF_RE.test(holds)) {
          add({
            rule: "BLOCKER-PROBE-BAD-PREDICATE",
            severity: "error",
            id: c.id,
            filePath: c.filePath,
            message: `\`blocker-holds-if: ${holds}\` is not one of exit-0 | exit-nonzero | match:<re> | not-match:<re> \u2014 a predicate nothing can evaluate is a value wearing a predicate's field`,
            autofixable: false
          });
        } else if (holds.startsWith("match:") && canary === "") {
          add({
            rule: "BLOCKER-PROBE-NO-CANARY",
            severity: sev,
            id: c.id,
            filePath: c.filePath,
            message: `\`blocker-holds-if: match:\` without \`blocker-probe-canary:\` \u2014 a timeout, a missing script or a drifted emitter all read as "cleared" (fail-open). Declare \`blocker-probe-canary: match:<a string HEALTHY output always contains>\`, or assert the success sentinel with \`not-match:\``,
            autofixable: false
          });
        }
      }
    }
    if (c.column === "blocked" && allBlockers.length > 0) {
      const unresolved = blockedBy.filter((b) => !refCard(b));
      if (unresolved.length > 0) {
        add({
          rule: "BLOCKER-UNRESOLVED",
          severity: "warn",
          id: c.id,
          filePath: c.filePath,
          message: `\`blocked-by:\` names ${unresolved.join(", ")} which resolve(s) to no card in any zone \u2014 cannot judge whether the block still holds, so it stays blocked (fail-open)`,
          autofixable: false
        });
      } else {
        const resolved = blockedBy.map((b) => ({ id: b, card: refCard(b) }));
        if (decisionBlockers.length > 0) {
          const malformed = decisionBlockers.filter((d) => (parseDecisionBlocker(d)?.who ?? "") === "");
          const wellFormed = decisionBlockers.filter((d) => (parseDecisionBlocker(d)?.who ?? "") !== "");
          const parts = [];
          if (wellFormed.length) {
            parts.push(`names ${wellFormed.join(", ")} \u2014 a pending HUMAN decision`);
          }
          if (malformed.length) {
            parts.push(`names ${malformed.join(", ")} \u2014 a MALFORMED decision ref (no text after the colon)`);
          }
          add({
            rule: "BLOCKER-DECISION-PENDING",
            severity: "warn",
            id: c.id,
            filePath: c.filePath,
            message: `\`blocked-by:\` ${parts.join("; and ")}. A decision never auto-clears: the block holds until that decision is made and recorded, whatever the other blockers say`,
            autofixable: false
          });
        } else if (resolved.every((r) => SHIPPED.has(r.card.column))) {
          const restore = String(c.fm["pre-block-column"] ?? "").trim();
          add({
            rule: "BLOCKER-RELEASED",
            severity: "error",
            id: c.id,
            filePath: c.filePath,
            message: `\`blocked-by:\` [${resolved.map((r) => `${r.id}:${r.card.column}`).join(", ")}] are ALL terminal-done \u2014 nothing is left holding this block. Restore to \`${restore || "no restore point recorded \u2014 pre-block-column: is empty"}\` (this doctor never auto-moves a card; the release is a decision the owner records)`,
            autofixable: false
          });
        }
      }
    }
    const PAST_DEV = ["testing", "ai_review", "human_review", "complete", "publish", "published", "deploy", "live", "live_auditing"];
    if (PAST_DEV.includes(c.column)) {
      const openNpt = asList(c.fm["npt"]).map((x) => normalizeTrddRef(x.replace(/^TRDD-/i, ""))).filter((k) => {
        const n = refCard(k);
        return n && !TERMINAL_DONE3.includes(n.column);
      });
      if (openNpt.length > 0) {
        add({
          rule: "ORDER-NPT-VIOLATED",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `is '${c.column}' (past dev) while its NPT(s) ${openNpt.join(", ")} are unfinished \u2014 an NPT must complete BEFORE the parent proceeds past \`dev\`. This card is being tested/reviewed against a prerequisite that does not exist yet`,
          autofixable: false
        });
      }
    }
    const claims = claimedBy.get(c.id) ?? [];
    if (c.fm["derived"] !== true && claims.length > 0) {
      const parentField = normalizeTrddRef(String(c.fm["parent-trdd"] ?? ""));
      const unambiguous = claims.length === 1 && parentField === claims[0].parent;
      if (unambiguous) {
        add({
          rule: "DERIVED-FLAG-MISSING",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `is claimed as an ${claims[0].kind.toUpperCase()} by TRDD-${claims[0].parent} but does not declare \`derived: true\` \u2014 repair the missing half, never delete the half that is there`,
          autofixable: true
        });
      }
    }
    if (c.fm["mandate"] === true) {
      const by = String(c.fm["mandated-by"] ?? "").trim().toLowerCase();
      const floor2 = String(c.fm["min-approval-requirement"] ?? "none").trim().toLowerCase();
      const rankBy = AUTHORITY_RANK[by === "self" ? "none" : by];
      const rankFloor2 = AUTHORITY_RANK[floor2];
      if (rankBy === void 0 || rankFloor2 === void 0) {
        add({
          rule: "MANDATE-UNKNOWN-AUTHORITY",
          severity: "warn",
          id: c.id,
          filePath: c.filePath,
          message: `mandate names an authority the ladder does not know (mandated-by='${by}', min-approval-requirement='${floor2}')`,
          autofixable: false
        });
      } else if (rankBy < rankFloor2) {
        add({
          rule: "MANDATE-FORGED",
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `\`mandate: true\` issued by '${by}' (rank ${rankBy}) on a TRDD whose floor is '${floor2}' (rank ${rankFloor2}) \u2014 that is not an approval, it is a FORGED one. Without this check, mandate:true is self-certified and an under-classified floor plus a self-issued mandate bypasses the approval system entirely`,
          autofixable: false
        });
      }
    }
    const approved = c.fm["approved"];
    if (approved === "rejected" && c.column !== "refused") {
      add({
        rule: "APPROVAL-INCONSISTENT",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `approved: rejected but column is '${c.column}' \u2014 a declined proposal belongs in \`refused\``,
        autofixable: false
      });
    }
    if ((approved === true || approved === "rejected") && !fmHas("approval-judge")) {
      add({
        rule: "APPROVAL-NO-JUDGE",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: "records an approval decision but no `approval-judge:` \u2014 without it the only evidence of who signed off is prose, which is not greppable",
        autofixable: false
      });
    }
    const floor = String(c.fm["min-approval-requirement"] ?? "none").trim().toLowerCase();
    const rankFloor = AUTHORITY_RANK[floor];
    const inProposals = c.zone === "proposals" || c.column === "proposal" || c.column === "refused";
    if ((approved === true || approved === "rejected") && !fmHas("approval-token") && !fmHas("mandate-token") && rankFloor !== void 0 && rankFloor > AUTHORITY_RANK["none"] && !TERMINAL_DONE3.includes(c.column) && c.zone !== "archived") {
      add({
        rule: "APPROVAL-NO-TOKEN",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: inProposals ? "records an approval decision but no `approval-token:`/`mandate-token:` \u2014 a typed approval is prose anyone with repo write can forge (this lint catches the honest-but-wrong shape, not a fabricated token; verify() is the only authenticator); in this zone the repair is the approval round-trip itself (approve or refuse the proposal), not minting a token on a pending card" : "records an approval decision but no `approval-token:`/`mandate-token:` \u2014 a typed approval is prose anyone with repo write can forge (this lint catches the honest-but-wrong shape, not a fabricated token; verify() is the only authenticator); mint the token at the server (GFX57106 round-trip on the live MANAGER), or with `aimaestro-trdd.sh approve <id>` if your installed script layer carries the verb",
        autofixable: false
      });
    }
    const PENDING_COLUMNS2 = /* @__PURE__ */ new Set(["proposal", "superseded"]);
    if (approved === false && c.column && !PENDING_COLUMNS2.has(c.column)) {
      const floor2 = String(c.fm["min-approval-requirement"] ?? "none");
      add({
        rule: "APPROVAL-UNAPPROVED-IN-WORK-ZONE",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `approved: false but column is '${c.column}' \u2014 the card sits in the authorized-work set while asserting nobody approved it` + (floor2 === "none" ? ". Its floor is `none`, so it is a self-mandate and `approved: true` is almost certainly the missing edit" : `. Its floor is '${floor2}', so it is genuinely awaiting that approver and belongs in \`design/proposals/\` (column: proposal) until they rule`),
        autofixable: false
      });
    }
    for (const field of ["superseded-by", "supersedes"]) {
      for (const ref of asList(c.fm[field])) {
        const k = normalizeTrddRef(ref);
        if (!refCard(k)) {
          add({
            rule: "DANGLING-REF",
            severity: "error",
            id: c.id,
            filePath: c.filePath,
            message: field === "superseded-by" ? `\`superseded-by:\` cites TRDD-${k}, which does not exist in either root \u2014 a card superseded by nothing is a card silently removed from the board` : `\`supersedes:\` cites TRDD-${k}, which does not exist in either root \u2014 the replacement names a card nobody can find`,
            autofixable: false
          });
        }
      }
    }
    if (c.zone !== "archived") {
      for (const ref of orderEdges(c)) {
        const dep = refCard(ref);
        if (dep && dep.zone === "archived" && !SHIPPED.has(dep.column)) {
          add({
            rule: "GRAPH-BLOCKED-BY-DEFINITIVE",
            severity: "warn",
            id: c.id,
            filePath: c.filePath,
            message: `waits on TRDD-${dep.id}, which was archived as '${dep.column}' \u2014 definitive and never delivered, so it will never unblock this card. Re-plan: drop the dependency or point it at the work that replaces it`,
            autofixable: false
          });
        }
      }
    }
    if (WORKING_COLUMNS.includes(c.column)) {
      if (c.stateReadsDone) {
        add({
          rule: "STALE-COLUMN",
          severity: "warn",
          id: c.id,
          filePath: c.filePath,
          message: `STATE block reads as finished but column is '${c.column}' \u2014 either the card never got moved or the STATE is optimistic. Verify against git before moving it: a STATE block's word is not evidence. (WARN by design: this is bookkeeping lag, not an ordering violation)`,
          autofixable: false
        });
      }
    }
  }
  const GRAPH_WARN_KINDS = /* @__PURE__ */ new Set([
    "externalBlocker",
    "crossProjectBlocker",
    "danglingV1Slug",
    "decisionBlocker",
    "malformedDecisionBlocker"
  ]);
  for (const v of checkTrddInvariants(nodes, designDir2)) {
    const id = normalizeTrddRef(v.id);
    const onArchived = byId2.get(id)?.[0]?.zone === "archived";
    add({
      rule: graphRuleCode(v.kind),
      severity: GRAPH_WARN_KINDS.has(v.kind) || onArchived ? "warn" : "error",
      id,
      filePath: byId2.get(id)?.[0]?.filePath ?? "?",
      message: v.detail,
      autofixable: false
    });
  }
  const errors = findings.filter((f) => f.severity === "error").length;
  return { findings, scanned: cards2.length, errors, warnings: findings.length - errors };
}
function orderEdges(c) {
  return BLOCKER_FIELDS.flatMap((f) => localRefList(f, c.fm[f]));
}
function readyQueueFrom(inputs, outside2) {
  const byId2 = new Map(inputs.map((c) => [c.id, c]));
  const isDone = (id) => {
    const c = byId2.get(id) ?? outside2(id);
    return !c || SHIPPED.has(c.column);
  };
  const unblocks = /* @__PURE__ */ new Map();
  for (const c of inputs) {
    if (TERMINAL_DONE3.includes(c.column) || c.zone === "archived") continue;
    for (const dep of c.orderEdges) unblocks.set(dep, (unblocks.get(dep) ?? 0) + 1);
  }
  return inputs.filter((c) => c.zone !== "archived" && WORKING_COLUMNS.includes(c.column) && c.column !== "blocked").filter((c) => c.orderEdges.every(isDone)).map((c) => ({
    id: c.id,
    column: c.column,
    title: c.title,
    priority: c.priority,
    unblocks: unblocks.get(c.id) ?? 0
  })).sort(
    (a, b) => b.unblocks - a.unblocks || // Numeric, unprioritised last — the ONE comparator `board` uses too (TRDD-60F1KFYY);
    // a text compare ranked P10 before P2.
    comparePriority(a.priority, b.priority)
  );
}
function readyQueue(designDir2) {
  const { cards: cards2 } = loadCorpus(designDir2);
  const sibling = /* @__PURE__ */ new Map();
  const outside2 = (id) => {
    if (!sibling.has(id)) sibling.set(id, findTrddInSibling(designDir2, id));
    return sibling.get(id) ?? null;
  };
  return readyQueueFrom(
    cards2.map((c) => ({
      id: c.id,
      column: c.column,
      title: c.title,
      priority: c.fm["priority"],
      orderEdges: orderEdges(c),
      zone: c.zone
    })),
    outside2
  );
}
function gitFirstCommitDate(filePath) {
  try {
    const out = execFileSync2("git", ["log", "--reverse", "--format=%aI", "--", filePath], {
      cwd: path6.dirname(filePath),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    const first = out.split("\n").find(Boolean);
    return first ? first.replace(/([+-]\d{2}):(\d{2})$/, "$1$2") : null;
  } catch {
    return null;
  }
}
function unblockWhenTrddRefs(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const pred of v) {
    if (typeof pred === "string") {
      const m = pred.match(/^\s*trdd\s*:\s*(.+?)\s*$/i);
      if (m) out.push(normalizeTrddRef(m[1]));
    } else if (pred && typeof pred === "object" && typeof pred.trdd === "string") {
      out.push(normalizeTrddRef(pred.trdd));
    }
  }
  return out.filter(Boolean);
}
function cardReferences(c) {
  const out = [];
  for (const field of CARD_REFERENCE_FIELDS) out.push(...refList(c.fm[field]));
  out.push(...unblockWhenTrddRefs(c.fm["unblock-when"]));
  return out;
}
function referenceNeighbourhood(cards2, targetId) {
  const target = normalizeTrddRef(targetId);
  const neighbours = /* @__PURE__ */ new Set([target]);
  const byId2 = /* @__PURE__ */ new Map();
  for (const c of cards2) byId2.set(c.id, c);
  const targetCard = byId2.get(target);
  if (targetCard) for (const ref of cardReferences(targetCard)) neighbours.add(ref);
  for (const c of cards2) if (cardReferences(c).includes(target)) neighbours.add(c.id);
  return neighbours;
}
function fixCorpus(designDir2, opts = {}) {
  const { cards: cards2 } = loadCorpus(designDir2);
  const stamp = opts.now ?? isoLocal().iso;
  const results = [];
  const claimedBy = /* @__PURE__ */ new Map();
  for (const c of cards2) {
    for (const kind of ["npt", "eht"]) {
      for (const child of asList(c.fm[kind])) {
        const k = normalizeTrddRef(child.replace(/^TRDD-/i, ""));
        if (!claimedBy.has(k)) claimedBy.set(k, []);
        claimedBy.get(k).push({ parent: c.id, kind });
      }
    }
  }
  const neighbourhoodTarget = opts.neighbourhoodOf ? normalizeTrddRef(opts.neighbourhoodOf) : null;
  const neighbourhood = neighbourhoodTarget ? referenceNeighbourhood(cards2, neighbourhoodTarget) : null;
  for (const c of cards2) {
    if (c.parseError) continue;
    if (c.zone === "archived") continue;
    if (opts.selector && !opts.selector(c)) continue;
    if (neighbourhood && !neighbourhood.has(c.id)) continue;
    const isTarget = !neighbourhoodTarget || c.id === neighbourhoodTarget;
    const changes = [];
    let semantic = false;
    const record = (kind, msg) => {
      changes.push(msg);
      if (kind === "semantic") semantic = true;
    };
    let text;
    try {
      text = fs5.readFileSync(c.filePath, "utf8");
    } catch (err) {
      if (err?.code === "ENOENT") continue;
      throw err;
    }
    const hasFm = /^---\r?\n/.test(text);
    if (!hasFm) {
      if (isTarget) {
        const title = c.h1.replace(/^TRDD-[0-9a-fA-F-]+\s+—\s+/, "").trim();
        const created = gitFirstCommitDate(c.filePath) ?? stamp;
        const id = normalizeTrddRef(path6.basename(c.filePath).replace(/^TRDD-(?:\d{8}_\d{6}[+-]\d{4}-)?/, "").slice(0, 8));
        const fm = [
          "---",
          `trdd-id: ${id}`,
          `title: ${title.replace(/:/g, " \u2014")}`,
          // A card with NO frontmatter can prove nothing about its own approval, so the
          // helper lands it at `backburner` (3P-TRDD-11). It used to be hard-coded `todo`,
          // which since 3.0.0 would assert both "approved" and "designed" about a file whose
          // fields we are inventing in this very block.
          `column: ${defaultColumnForMissing(c.fm)}`,
          `created: ${created}`,
          `updated: ${stamp}`,
          "current-owner: main",
          "assignee: main",
          "priority: 3",
          "task-type: feature",
          // DERIVED, not hardcoded. This block synthesizes frontmatter for a card that
          // has none, so a literal `project` here stamps that claim onto a card sitting
          // in a local or user corpus — the same defect the mint path carried until the
          // previous commit, and the one place a repair could reintroduce it.
          //
          // Classifying from the card's own FILE path is deliberate and safe: the
          // classifier scans path SEGMENTS, so a card at <corpus>/<zone>/<file> yields
          // the same verdict as its corpus root would. That also means this is really a
          // scope-of-any-path test; the name says designDir because that is its main
          // caller, not because it requires one.
          `scope: ${scopeOfDesignDir(c.filePath)}`,
          "min-approval-requirement: none",
          "parent-trdd: null",
          "npt: []",
          "eht: []",
          "blocked-by: []",
          "implementation-commits: []",
          "---",
          ""
        ].join("\n");
        text = fm + text;
        record("semantic", `added a full frontmatter (was: none) \u2014 column=${defaultColumnForMissing(c.fm)} per the uncertainty law`);
      }
    } else {
      if (isTarget) {
        let col = c.column;
        const status = c.fm["status"];
        const statusRaw = status === void 0 ? "" : String(status).trim();
        const statusKey = statusRaw.toLowerCase();
        const mappedFromV1 = V1_STATUS_TO_COLUMN[statusKey];
        const statusIsPipelineState = isPipelineStateValue(statusRaw);
        if (statusIsPipelineState && c.column) {
          const agrees = mappedFromV1 === c.column || statusKey === c.column;
          text = text.replace(/^status:.*\n/m, "");
          record(
            // The two sub-cases are NOT the same kind of repair, which is why the verdict is
            // computed rather than fixed. AGREES: the card said one state twice and now says it
            // once — the assertion set is unchanged. DISAGREES: the card was making TWO competing
            // pipeline claims and one is now gone; `column:` was always the authoritative one, but
            // deleting a claim is still a change to what the card says, and a reader should see
            // the card as recently touched.
            agrees ? "mechanical" : "semantic",
            agrees ? `dropped \`status: ${statusRaw}\` (a column value, redundant \u2014 \`column: ${c.column}\` already says it)` : `dropped \`status: ${statusRaw}\`; KEPT \`column: ${c.column}\` (both held a pipeline state and disagreed \u2014 the v2 state machine wins)`
          );
        } else if (statusIsPipelineState) {
          const mapped = mappedFromV1 ?? statusKey;
          text = text.replace(/^status:.*$/m, `column: ${mapped}`);
          col = mapped;
          record("semantic", `status: ${statusRaw} \u2192 column: ${mapped} (a column value in the wrong field)`);
        }
        if (!c.column && !statusIsPipelineState) {
          const hasColumnKey = /^column:/m.test(text);
          const fallbackColumn = defaultColumnForMissing(c.fm);
          const next = hasColumnKey ? text.replace(/^column:.*$/m, `column: ${fallbackColumn}`) : text.replace(/^(trdd-id:.*)$/m, `$1
column: ${fallbackColumn}`);
          if (next !== text) {
            text = next;
            col = fallbackColumn;
            record("semantic", `column: ${fallbackColumn} (was missing \u2014 the uncertainty law)`);
          }
        }
        for (const [field, value] of Object.entries(c.fm)) {
          const dt = offFormatDatetime(value);
          if (!dt || !dateFieldRepairable(field, col)) continue;
          const line = new RegExp(`^${field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:.*$`, "m");
          if (!line.test(text)) continue;
          const converted = isoLocal(dt).iso;
          text = text.replace(line, `${field}: ${converted}`);
          record("mechanical", `${field}: re-spelled from a UTC-\`Z\` instant to the mandated local offset (${converted}) \u2014 same instant`);
        }
        const fmEnd = frontmatterEnd(text);
        if (fmEnd !== -1 && !isDefinitiveCard(col, c.zone)) {
          const fmText = text.slice(0, fmEnd);
          if (!/^status:/m.test(fmText)) {
            const line = `status: ${statusForZone(c.zone)}`;
            const fmNext = /^trdd-id:/m.test(fmText) ? fmText.replace(/^(trdd-id:.*)$/m, `$1
${line}`) : fmText.replace(/^---\r?\n/, (open2) => `${open2}${line}
`);
            if (fmNext !== fmText) {
              text = fmNext + text.slice(fmEnd);
              record("mechanical", `${line} (was missing \u2014 design/${c.zone}/ already implies it)`);
            }
          }
        }
        if (c.fm["trdd-id"] && !/^[A-Z0-9]{8}$/.test(String(c.fm["trdd-id"]))) {
          const short = normalizeTrddRef(String(c.fm["trdd-id"]).slice(0, 8));
          text = text.replace(/^trdd-id:.*$/m, `trdd-id: ${short}`);
          record("mechanical", `trdd-id \u2192 ${short} (8-char UPPERCASE base36)`);
        }
        if (!c.title) {
          const title = c.h1.replace(/^TRDD-[0-9a-fA-F-]+\s+—\s+/, "").trim();
          if (title) {
            const hasTitleKey = /^title:/m.test(text);
            const line = `title: ${title.replace(/:/g, " \u2014")}`;
            const next = hasTitleKey ? text.replace(/^title:.*$/m, line) : text.replace(/^(trdd-id:.*)$/m, `$1
${line}`);
            if (next !== text) {
              text = next;
              record("mechanical", "title lifted from the H1");
            }
          }
        }
        const frozen = TERMINAL_DONE3.includes(c.column);
        if (!frozen && c.bodyStateClaim && bodyClaimAgreesWithColumn(c.bodyStateClaim, c.column)) {
          const stripped = removeBodyStateClaimLine(text);
          if (stripped !== null) {
            text = stripped;
            record(
              "mechanical",
              `dropped the body's \`Status: ${c.bodyStateClaim.slice(0, 40)}\` line (a second copy of \`column: ${c.column}\`, free to go stale)`
            );
          }
        }
      }
      const claims = claimedBy.get(c.id) ?? [];
      const parentField = normalizeTrddRef(String(c.fm["parent-trdd"] ?? "").replace(/^TRDD-/i, ""));
      if ((isTarget || REFERENCE_CONSISTENCY_RULES.has("DERIVED-FLAG-MISSING")) && c.fm["derived"] !== true && claims.length === 1 && parentField === claims[0].parent) {
        const kind = claims[0].kind;
        text = /^derived:/m.test(text) ? text.replace(/^derived:.*$/m, "derived: true") : text.replace(/^(parent-trdd:.*)$/m, `$1
derived: true
derived-kind: ${kind}`);
        if (!/^derived-kind:/m.test(text)) {
          text = text.replace(/^(derived: true)$/m, `$1
derived-kind: ${kind}`);
        }
        record("mechanical", `derived: true + derived-kind: ${kind} (TRDD-${claims[0].parent} lists it in its \`${kind}:\` \u2014 the back-link was missing)`);
      }
    }
    if (changes.length > 0) {
      if (semantic) {
        text = /^updated:/m.test(text) ? text.replace(/^updated:.*$/m, `updated: ${stamp}`) : text.replace(/^(created:.*)$/m, `$1
updated: ${stamp}`);
      }
      if (!opts.dryRun) fs5.writeFileSync(c.filePath, text, "utf8");
      results.push({ filePath: c.filePath, id: c.id, changes, bumped: semantic });
    }
  }
  return results;
}
var TERMINAL_DONE3, SEVERITIES, REQUIRED_DATE_FIELDS, dateMissingRule, graphRuleCode, LINT_RULE_CODES, CHECKLIST_GATE_SINCE, PROBE_GATE_SINCE, BLOCKER_HOLDS_IF_RE, asList, STATE_DONE_UPPER, STATE_DONE_ANYCASE, STATE_READS_DONE, CARD_REFERENCE_FIELDS, REFERENCE_CONSISTENCY_RULES;
var init_trdd_doctor = __esm({
  "src/lib/trdd-doctor.ts"() {
    init_trdd_body();
    init_trdd_store();
    init_trdd_graph();
    init_trdd_vocabulary();
    init_trdd_vocabulary();
    init_kinds();
    init_corpus_identity();
    TERMINAL_DONE3 = [...TERMINAL_DONE];
    SEVERITIES = ["warn", "error"];
    REQUIRED_DATE_FIELDS = ["created", "updated"];
    dateMissingRule = (req) => `${req.toUpperCase()}-MISSING`;
    graphRuleCode = (kind) => `GRAPH-${kind.replace(/([A-Z])/g, "-$1").toUpperCase()}`;
    LINT_RULE_CODES = /* @__PURE__ */ new Set([
      "UNPARSEABLE",
      "ID-DUPLICATE",
      "LEGACY-REFUSED-FOLDER",
      "COLUMN-MISSING",
      "COLUMN-UNKNOWN",
      "STATUS-HOLDS-COLUMN-VALUE",
      "STATUS-INVALID",
      "STATUS-ZONE-MISMATCH",
      "STATUS-MISSING",
      "SCOPE-CONTRADICTS-PATH",
      "CARD-STORED-OUTSIDE-CORPUS",
      "DATE-NOT-LOCAL-OFFSET",
      "BODY-STATE-CLAIM",
      "DESIGN-BODY-DIVIDER-DUPLICATE",
      "DESIGN-INCLUDED-MISMATCH",
      "DESIGN-APPROVED-WITHOUT-INCLUDED",
      "DESIGN-DRAFT-WITHOUT-INCLUDED",
      "DESIGN-REVISION-BEFORE-DRAFT",
      "APPROVAL-FIELD-CONFLICT",
      "APPROVAL-TIER-DEPRECATED",
      "META-MISSING",
      "TITLE-MISSING",
      "TITLE-COLON",
      "ID-SHAPE",
      "ZONE-MISMATCH",
      "TERMINAL-WITHOUT-CHECKLIST",
      "TERMINAL-WITH-OPEN-BOX",
      "UPDATED-IN-THE-FUTURE",
      "BLOCKED-WITHOUT-BLOCKER",
      "BLOCKED-NO-RESTORE-POINT",
      "BLOCKED-WITHOUT-PROBE",
      "BLOCKER-PROBE-BAD-PREDICATE",
      "BLOCKER-PROBE-NO-CANARY",
      "BLOCKER-UNRESOLVED",
      "BLOCKER-DECISION-PENDING",
      "BLOCKER-RELEASED",
      "ORDER-NPT-VIOLATED",
      "DERIVED-FLAG-MISSING",
      "MANDATE-UNKNOWN-AUTHORITY",
      "MANDATE-FORGED",
      "APPROVAL-INCONSISTENT",
      "APPROVAL-NO-JUDGE",
      "APPROVAL-NO-TOKEN",
      "APPROVAL-UNAPPROVED-IN-WORK-ZONE",
      "DANGLING-REF",
      "GRAPH-BLOCKED-BY-DEFINITIVE",
      "STALE-COLUMN",
      ...REQUIRED_DATE_FIELDS.map(dateMissingRule),
      ...VIOLATION_KINDS.map(graphRuleCode)
    ]);
    CHECKLIST_GATE_SINCE = "2026-07-31";
    PROBE_GATE_SINCE = "2026-08-27";
    BLOCKER_HOLDS_IF_RE = /^(exit-0|exit-nonzero|match:\S.*|not-match:\S.*)$/;
    asList = (v) => refList(v);
    STATE_DONE_UPPER = /\bRESOLVED\b/;
    STATE_DONE_ANYCASE = /\b(EXECUTION COMPLETE|DEPLOYED \+ LIVE-VERIFIED)\b/i;
    STATE_READS_DONE = {
      test: (text) => STATE_DONE_UPPER.test(text) || STATE_DONE_ANYCASE.test(text)
    };
    CARD_REFERENCE_FIELDS = ["blocked-by", "npt", "eht", "parent-trdd", "supersedes", "superseded-by"];
    REFERENCE_CONSISTENCY_RULES = /* @__PURE__ */ new Set([
      // derived/parent back-link (npt:/eht: <-> derived:/derived-kind:/parent-trdd:)
      "DERIVED-FLAG-MISSING",
      "GRAPH-TWO-PARENTS",
      "GRAPH-KIND-MISMATCH",
      "GRAPH-PARENT-MISMATCH",
      "GRAPH-CHILD-DERIVED-FALSE",
      "GRAPH-PARENT-IS-DERIVED",
      "GRAPH-UNCLAIMED",
      "GRAPH-DEPTH1",
      // dangling reference (npt:/eht:/parent-trdd:/blocked-by: naming a card that does not exist)
      "GRAPH-CHILD-MISSING",
      "GRAPH-UNKNOWN-BLOCKER",
      // blocker resolution (blocked-by: vs. the blocker's own column)
      "BLOCKER-UNRESOLVED",
      "BLOCKER-RELEASED",
      // supersede attribution (superseded-by: naming a card that does not exist)
      "DANGLING-REF"
    ]);
  }
});

// src/lib/pillar/freshness.ts
import fs6 from "fs";
import path7 from "path";
import { execFileSync as execFileSync3 } from "child_process";
function realpathOrSelf(p) {
  try {
    return fs6.realpathSync(p);
  } catch {
    return p;
  }
}
function gitRoot(dir) {
  try {
    return execFileSync3("git", ["rev-parse", "--show-toplevel"], {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return null;
  }
}
function gitBlobShas(repoRoot) {
  const out = /* @__PURE__ */ new Map();
  let raw;
  try {
    raw = execFileSync3("git", ["ls-files", "-s", "-z", "--full-name"], {
      cwd: repoRoot,
      encoding: "utf-8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"]
    });
  } catch {
    return out;
  }
  for (const entry of raw.split("\0")) {
    if (!entry) continue;
    const tab = entry.indexOf("	");
    if (tab === -1) continue;
    const meta = entry.slice(0, tab).split(" ");
    if (meta.length < 2) continue;
    out.set(path7.join(repoRoot, entry.slice(tab + 1)), meta[1]);
  }
  return out;
}
function gitDirtyPaths(repoRoot) {
  const out = /* @__PURE__ */ new Set();
  let raw;
  try {
    raw = execFileSync3("git", ["--no-optional-locks", "status", "--porcelain", "-z", "--untracked-files=all"], {
      cwd: repoRoot,
      encoding: "utf-8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"]
    });
  } catch (err) {
    const e = err;
    const reason = typeof e?.status === "number" ? `exit ${e.status}` : e?.code ?? e?.message ?? String(err);
    console.warn(`[PillarFreshness] git status failed (${reason}); identifying files by stat`);
    return null;
  }
  for (const entry of raw.split("\0")) {
    if (entry.length < 4) continue;
    out.add(path7.join(repoRoot, entry.slice(3)));
  }
  return out;
}
function statIdentity(file) {
  try {
    const st = fs6.statSync(file, { bigint: true });
    return { id: `stat:${st.size}:${st.mtimeNs}`, source: "stat" };
  } catch (err) {
    if (err?.code === "ENOENT") return null;
    throw new Error(`cannot stat ${file}: ${err.message}`);
  }
}
function identifyFiles(files, corpusRoot) {
  const out = /* @__PURE__ */ new Map();
  const absRoot = path7.resolve(corpusRoot);
  const realRoot = realpathOrSelf(absRoot);
  const needsRemap = absRoot !== realRoot;
  const root = gitRoot(realRoot);
  const shas = root ? gitBlobShas(root) : /* @__PURE__ */ new Map();
  const dirty = root && shas.size > 0 ? gitDirtyPaths(root) : /* @__PURE__ */ new Set();
  const canBeGit = shas.size > 0 && dirty !== null;
  for (const file of files) {
    if (canBeGit) {
      const abs = path7.resolve(file);
      const key = needsRemap && abs.startsWith(absRoot) ? realRoot + abs.slice(absRoot.length) : abs;
      const sha = shas.get(key);
      if (sha && !dirty.has(key)) {
        out.set(file, { id: `git:${sha}`, source: "git" });
        continue;
      }
    }
    const st = statIdentity(file);
    if (st) out.set(file, st);
  }
  return out;
}
function diffIdentities(indexed, live) {
  const added = [];
  const changed = [];
  for (const [file, ident] of live) {
    const was = indexed.get(file);
    if (was === void 0) added.push(file);
    else if (was !== ident.id) changed.push(file);
  }
  const removed = [];
  for (const file of indexed.keys()) if (!live.has(file)) removed.push(file);
  return { added, changed, removed };
}
var init_freshness = __esm({
  "src/lib/pillar/freshness.ts"() {
  }
});

// src/lib/pillar/design-root.ts
var design_root_exports = {};
__export(design_root_exports, {
  findDesignRoot: () => findDesignRoot
});
import fs7 from "fs";
import path8 from "path";
function findDesignRoot(start = process.cwd()) {
  const lexStart = path8.resolve(start);
  const top = gitRoot(lexStart);
  if (top === null) {
    return { designDir: path8.join(lexStart, DESIGN_DIRNAME), rule: "no-git", boundary: null };
  }
  const notFound = {
    designDir: path8.join(lexStart, DESIGN_DIRNAME),
    rule: "not-found",
    boundary: top
  };
  let realTop;
  try {
    realTop = fs7.realpathSync(top);
  } catch {
    return notFound;
  }
  const localSuffix = path8.sep + path8.join(".claude", "local");
  let localDir = null;
  for (let a = lexStart; ; a = path8.dirname(a)) {
    if (a.endsWith(localSuffix)) {
      localDir = a;
      break;
    }
    let realA;
    try {
      realA = fs7.realpathSync(a);
    } catch {
      break;
    }
    if (realA === realTop || path8.dirname(a) === a) break;
  }
  if (localDir === null) {
    try {
      const segs = path8.relative(realTop, fs7.realpathSync(lexStart)).split(path8.sep);
      for (let i = 0; i + 1 < segs.length; i++) {
        if (segs[i] === ".claude" && segs[i + 1] === "local") {
          return { designDir: path8.join(lexStart, DESIGN_DIRNAME), rule: "local-scope", boundary: null };
        }
      }
    } catch {
    }
  }
  let d = lexStart;
  for (; ; ) {
    let realD;
    try {
      realD = fs7.realpathSync(d);
    } catch {
      return notFound;
    }
    const rel = path8.relative(realTop, realD);
    if (rel === ".." || rel.startsWith(".." + path8.sep) || path8.isAbsolute(rel)) return notFound;
    const cand = path8.join(d, DESIGN_DIRNAME);
    if (fs7.existsSync(cand) && fs7.statSync(cand).isDirectory()) {
      if (d === lexStart) return { designDir: cand, rule: "cwd", boundary: localDir ?? top };
      return { designDir: cand, rule: localDir === null ? "walk-up" : "local-walk-up", boundary: localDir ?? top };
    }
    if (localDir !== null && d === localDir) {
      return { designDir: path8.join(localDir, DESIGN_DIRNAME), rule: "local-scope", boundary: localDir };
    }
    if (realD === realTop) return notFound;
    const parent = path8.dirname(d);
    if (parent === d) return notFound;
    d = parent;
  }
}
var init_design_root = __esm({
  "src/lib/pillar/design-root.ts"() {
    init_kinds();
    init_freshness();
  }
});

// src/lib/pillar/plugin-version.ts
var plugin_version_exports = {};
__export(plugin_version_exports, {
  PLUGIN_NAME: () => PLUGIN_NAME,
  versionLine: () => versionLine
});
function versionLine() {
  return `${PLUGIN_NAME} ${"0.1.0"}`;
}
var PLUGIN_NAME;
var init_plugin_version = __esm({
  "src/lib/pillar/plugin-version.ts"() {
    PLUGIN_NAME = "3-pillars-tasks-management";
  }
});

// src/lib/pillar/state-dir.ts
var state_dir_exports = {};
__export(state_dir_exports, {
  INDEX_FILE_SUFFIX: () => INDEX_FILE_SUFFIX,
  LOCAL_INDEX_FILE: () => LOCAL_INDEX_FILE,
  PROJECT_INDEX_FILE: () => PROJECT_INDEX_FILE,
  USER_INDEX_FILE: () => USER_INDEX_FILE,
  indexFileFor: () => indexFileFor,
  localLayout: () => localLayout,
  localSlugDir: () => localSlugDir,
  slugOf: () => slugOf,
  typedProjectDir: () => typedProjectDir
});
import fs8 from "fs";
import os3 from "os";
import path9 from "path";
function indexFileFor(designDir2, env = process.env, home = os3.homedir()) {
  const scope = scopeOfDesignDir(designDir2, env, home);
  if (scope === "user") return path9.join(home, ".claude", "3-pillars", "design", USER_INDEX_FILE);
  if (scope === "project") return path9.join(corpusIdentity(designDir2), PROJECT_INDEX_FILE);
  const found2 = localLayout(path9.resolve(designDir2)) ?? localLayout(corpusIdentity(designDir2));
  if (!found2) throw new Error(`not a LOCAL corpus layout: ${designDir2}`);
  const slugDir = found2.slugDir ?? localSlugDir(found2.projectDir, env, home);
  return path9.join(slugDir, "design", LOCAL_INDEX_FILE);
}
function slugOf(p) {
  return p.replace(/[^A-Za-z0-9]/g, "-");
}
function localSlugDir(projectDir, env = process.env, home = env.HOME ?? os3.homedir()) {
  return path9.join(home, ".claude", "projects", slugOf(typedProjectDir(projectDir, env)));
}
function typedProjectDir(found2, env) {
  const typed = env.CLAUDE_PROJECT_DIR;
  if (!typed) return found2;
  const t = path9.resolve(typed);
  try {
    return fs8.realpathSync(t) === fs8.realpathSync(found2) ? t : found2;
  } catch (err) {
    const code = err.code;
    if (code === "ENOENT" || code === "ENOTDIR") return found2;
    throw err;
  }
}
function localLayout(p) {
  const segs = p.split(path9.sep);
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === ".claude" && segs[i + 1] === "local" && segs[i + 2] === "design") return { projectDir: segs.slice(0, i).join(path9.sep) || path9.sep };
    if (segs[i] === ".claude" && segs[i + 1] === "projects" && segs[i + 3] === "design") return { slugDir: segs.slice(0, i + 3).join(path9.sep), projectDir: "" };
  }
  return null;
}
var PROJECT_INDEX_FILE, LOCAL_INDEX_FILE, USER_INDEX_FILE, INDEX_FILE_SUFFIX;
var init_state_dir = __esm({
  "src/lib/pillar/state-dir.ts"() {
    init_corpus_identity();
    init_kinds();
    PROJECT_INDEX_FILE = "project_scope_index_3ps.db";
    LOCAL_INDEX_FILE = "local_scope_index_3ps.db";
    USER_INDEX_FILE = "user_scope_index_3ps.db";
    INDEX_FILE_SUFFIX = "_index_3ps.db";
  }
});

// src/lib/pillar/index-decision.ts
var index_decision_exports = {};
__export(index_decision_exports, {
  PROJECT_IGNORE_LINE: () => PROJECT_IGNORE_LINE,
  ensureProjectIndexIgnore: () => ensureProjectIndexIgnore,
  isCorpusRoot: () => isCorpusRoot,
  isInTreeLocal: () => isInTreeLocal,
  resolveIndex: () => resolveIndex
});
import fs9 from "fs";
import os4 from "os";
import path10 from "path";
import { spawnSync } from "child_process";
function isCorpusRoot(designDir2) {
  let names;
  try {
    names = fs9.readdirSync(designDir2, { withFileTypes: true });
  } catch {
    return false;
  }
  return names.some((e) => e.isDirectory() && CORPUS_ZONES.includes(e.name) || e.isFile() && /^TRDD-.*\.md$/.test(e.name));
}
function isInTreeLocal(designDir2, env = process.env, home = env.HOME ?? os4.homedir()) {
  if (scopeOfDesignDir(designDir2, env, home) !== "local") return false;
  return (localLayout(path10.resolve(designDir2)) ?? localLayout(corpusIdentity(designDir2)))?.slugDir === void 0;
}
function ensureProjectIndexIgnore(designDir2) {
  const ignoreFile = path10.join(designDir2, ".gitignore");
  let existing = "";
  try {
    existing = fs9.readFileSync(ignoreFile, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
  if (existing.split(/\r?\n/).some((l) => l.trim() === PROJECT_IGNORE_LINE)) return;
  const lead = existing === "" || existing.endsWith("\n") ? "" : "\n";
  fs9.appendFileSync(ignoreFile, `${lead}${PROJECT_IGNORE_LINE}
`);
}
function hasIgnoreLine(designDir2) {
  try {
    return fs9.readFileSync(path10.join(designDir2, ".gitignore"), "utf8").split(/\r?\n/).some((l) => l.trim() === PROJECT_IGNORE_LINE);
  } catch {
    return false;
  }
}
function nearestExisting(dir) {
  let d = dir;
  while (!fs9.existsSync(d)) d = path10.dirname(d);
  return d;
}
function hasGitEntry(dir) {
  for (let d = nearestExisting(dir); ; d = path10.dirname(d)) {
    if (fs9.existsSync(path10.join(d, ".git"))) return true;
    if (path10.dirname(d) === d) return false;
  }
}
function checkIgnore(indexFile) {
  const base = nearestExisting(path10.dirname(indexFile));
  const rel = path10.relative(base, indexFile);
  const r = spawnSync("git", ["-C", base, "check-ignore", "-q", rel], { encoding: "utf8" });
  if (r.error || r.status === null || r.status === 127) return 128;
  return r.status === 0 ? 0 : r.status === 1 ? 1 : 128;
}
function resolveIndex(designDir2, mode, env = process.env, home = os4.homedir()) {
  if (isInTreeLocal(designDir2, env, home) || !isCorpusRoot(designDir2)) return { kind: "none", reason: "not-a-corpus" };
  const file = indexFileFor(designDir2, env, home);
  const folder = path10.dirname(file);
  const project = path10.basename(file) === PROJECT_INDEX_FILE;
  if (project) {
    if (mode === "predict") {
      if (!hasIgnoreLine(folder)) return { kind: "index", file, note: "(ignore line not yet present)" };
    } else {
      try {
        ensureProjectIndexIgnore(folder);
      } catch (err) {
        return { kind: "none", reason: "ignore-unwritable", warning: `cannot write ${path10.join(folder, ".gitignore")} (${err.message}); the index is NOT built and this answer comes from the full card walk` };
      }
      if (!hasIgnoreLine(folder)) {
        return { kind: "none", reason: "ignore-unwritable", warning: `${path10.join(folder, ".gitignore")} does not hold the line ${PROJECT_IGNORE_LINE} after writing it; the index is NOT built and this answer comes from the full card walk` };
      }
    }
  }
  const code = checkIgnore(file);
  if (code === 0) return { kind: "index", file };
  const addLine = project ? "" : `; add the line ${PROJECT_IGNORE_LINE} to a .gitignore that covers ${folder}`;
  if (code === 1) {
    return { kind: "none", reason: "not-ignored", warning: `git does not ignore ${file} (it is tracked or un-ignored)${addLine}; the index is NOT built and this answer comes from the full card walk` };
  }
  const repo = hasGitEntry(folder);
  const warning = repo ? `git could not answer \`check-ignore\` for ${file} although a .git entry exists${addLine}` : void 0;
  if (project) return { kind: "index", file, ...repo ? { note: "git-unavailable", warning } : {} };
  return repo ? { kind: "none", reason: "git-unavailable", warning: `${warning}; the index is NOT built and this answer comes from the full card walk` } : { kind: "index", file };
}
var PROJECT_IGNORE_LINE, CORPUS_ZONES;
var init_index_decision = __esm({
  "src/lib/pillar/index-decision.ts"() {
    init_corpus_identity();
    init_state_dir();
    init_kinds();
    PROJECT_IGNORE_LINE = `*${INDEX_FILE_SUFFIX}*`;
    CORPUS_ZONES = ["proposals", "tasks", "archived"];
  }
});

// src/lib/pillar/registry.ts
var registry_exports = {};
__export(registry_exports, {
  observeCorpus: () => observeCorpus,
  readRegistry: () => readRegistry,
  registryPath: () => registryPath,
  registrySummary: () => registrySummary
});
import fs10 from "fs";
import os5 from "os";
import path11 from "path";
function registryPath(home = os5.homedir()) {
  return path11.join(home, ".claude", "3-pillars", "corpora.json");
}
async function readRegistry(home = os5.homedir()) {
  const r = await readJson(registryPath(home));
  if (r.ok) return { ok: true, corpora: r.data.corpora ?? {} };
  if (r.reason === "missing") return { ok: true, corpora: {} };
  return { ok: false, error: r.error ?? "unreadable" };
}
function underTempRoot(key) {
  return [os5.tmpdir(), "/tmp"].some((t) => {
    let root = path11.resolve(t);
    try {
      root = fs10.realpathSync(root);
    } catch {
    }
    return key === root || key.startsWith(root.endsWith(path11.sep) ? root : root + path11.sep);
  });
}
async function observeCorpus(designDir2, mode, env = process.env, home = os5.homedir()) {
  const key = corpusIdentity(designDir2);
  const cur = await readRegistry(home);
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`);
  const append = !(key in cur.corpora) && isCorpusRoot(designDir2) && !underTempRoot(key);
  const flips = (corpora) => mode === "verify" ? Object.entries(corpora).filter(([k, e]) => fs10.existsSync(k) === Boolean(e.missing)) : [];
  if (!append && flips(cur.corpora).length === 0) return [];
  const scope = scopeOfDesignDir(designDir2, env, home);
  const warnings = [];
  await updateJson(registryPath(home), (data) => {
    warnings.length = 0;
    const corpora = data.corpora ??= {};
    data.version = 1;
    if (append) corpora[key] ??= { path: path11.resolve(designDir2), scope, firstSeen: (/* @__PURE__ */ new Date()).toISOString() };
    for (const [k, e] of flips(corpora)) {
      if (e.missing) delete e.missing;
      else {
        e.missing = (/* @__PURE__ */ new Date()).toISOString();
        warnings.push(`registry corpus ${k} no longer exists; marked missing (it stays listed)`);
      }
    }
  }, { createIfMissing: true });
  return warnings;
}
function registrySummary(corpora) {
  const all = Object.values(corpora);
  return { total: all.length, missing: all.filter((e) => e.missing).length };
}
var init_registry = __esm({
  "src/lib/pillar/registry.ts"() {
    init_corpus_identity();
    init_json_io();
    init_index_decision();
    init_kinds();
  }
});

// src/lib/pillar/sqlite-loader.ts
var sqlite_loader_exports = {};
__export(sqlite_loader_exports, {
  SqliteUnavailableError: () => SqliteUnavailableError,
  _setSqliteLoaderForTesting: () => _setSqliteLoaderForTesting,
  loadSqlite: () => loadSqlite,
  summarizeLoadFailure: () => summarizeLoadFailure
});
import nodeModule from "node:module";
function summarizeLoadFailure(raw) {
  const lines = raw.split("\n").map((l) => l.trim());
  const isItem = (l) => l.startsWith("- ") || l.startsWith("\u2192");
  const kept = [];
  lines.forEach((l, i) => {
    if (l === "" || isItem(l)) return;
    if (/^[A-Za-z][\w ]*:$/.test(l) && i + 1 < lines.length && isItem(lines[i + 1])) return;
    kept.push(l);
  });
  const redacted = kept.join(" ").replace(/(^|[\s'"(=:])(\/[^\s'"]+)/g, (_m, pre, p) => `${pre}\u2026/${p.slice(p.lastIndexOf("/") + 1)}`).replace(/[A-Za-z]:\\[^\s'"]+/g, (p) => `\u2026\\${p.slice(p.lastIndexOf("\\") + 1)}`);
  return redacted.length > MAX_REASON ? `${redacted.slice(0, MAX_REASON)}\u2026` : redacted;
}
function _setSqliteLoaderForTesting(fn) {
  override = fn;
}
function loadSqlite() {
  if (override) {
    try {
      return override();
    } catch (err) {
      throw err instanceof SqliteUnavailableError ? err : new SqliteUnavailableError(err);
    }
  }
  if (cachedModule) return cachedModule;
  try {
    const ctor = nodeModule.createRequire(import.meta.url)("better-sqlite3");
    new ctor(":memory:").close();
    cachedModule = ctor;
    return ctor;
  } catch (err) {
    throw new SqliteUnavailableError(err);
  }
}
var MAX_REASON, SqliteUnavailableError, cachedModule, override;
var init_sqlite_loader = __esm({
  "src/lib/pillar/sqlite-loader.ts"() {
    MAX_REASON = 300;
    SqliteUnavailableError = class extends Error {
      code = "sqlite-unavailable";
      constructor(cause) {
        const why = summarizeLoadFailure(cause instanceof Error ? cause.message : String(cause));
        super(
          `better-sqlite3 is unavailable (${why}) \u2014 the index needs it: native build, Node 22-26; the corpus is unaffected`,
          { cause }
        );
        this.name = "SqliteUnavailableError";
      }
    };
    cachedModule = null;
  }
});

// src/lib/pillar/index-db.ts
var index_db_exports = {};
__export(index_db_exports, {
  DEFAULT_BUSY_TIMEOUT_MS: () => DEFAULT_BUSY_TIMEOUT_MS,
  IndexFaultError: () => IndexFaultError,
  REQUIRED_TABLES: () => REQUIRED_TABLES,
  SCHEMA_DIGEST: () => SCHEMA_DIGEST,
  SCHEMA_VERSION: () => SCHEMA_VERSION,
  checkShape: () => checkShape,
  foreignBuilderStamp: () => foreignBuilderStamp,
  isBusyError: () => isBusyError,
  migrate: () => migrate,
  openIndex: () => openIndex,
  readHealLedger: () => readHealLedger,
  recordHeal: () => recordHeal,
  validate: () => validate,
  validateAt: () => validateAt,
  validateStructural: () => validateStructural
});
import fs11 from "fs";
import path12 from "path";
function checkShape(db, ver, tables = REQUIRED_TABLES) {
  const faults = [];
  for (const t of tables) {
    if (t.since > ver) continue;
    const cols = tableColumns(db, t.name);
    if (!cols) {
      faults.push({
        code: "shape",
        detail: `table ${t.name} (introduced at v${t.since}) is missing from a v${ver} index`
      });
      continue;
    }
    const missing = t.cols.filter((c) => c.since <= ver && !cols.includes(c.name));
    if (missing.length) {
      faults.push({
        code: "shape",
        detail: `table ${t.name} is missing column(s) ${missing.map((c) => c.name).join(", ")} introduced at or before v${ver}`
      });
    }
  }
  return faults;
}
function isBusyError(err) {
  const code = err?.code;
  return typeof code === "string" && (code.startsWith("SQLITE_BUSY") || code.startsWith("SQLITE_LOCKED"));
}
function applyPragmas(db, busyTimeoutMs) {
  db.pragma(`busy_timeout = ${Math.max(0, Math.floor(busyTimeoutMs))}`);
  db.pragma("journal_mode = WAL");
  db.pragma("synchronous = NORMAL");
  db.pragma("foreign_keys = ON");
}
function foreignBuilderStamp(db) {
  const stamp = db.pragma("application_id", { simple: true });
  return stamp !== 0 && stamp !== SCHEMA_DIGEST && currentVersion(db) === SCHEMA_VERSION ? stamp : null;
}
function currentVersion(db) {
  const rows = db.pragma("user_version");
  return rows[0]?.user_version ?? 0;
}
function migrate(db) {
  const from = currentVersion(db);
  if (from > SCHEMA_VERSION) {
    throw new IndexFaultError({
      code: "downgrade",
      detail: `index is at user_version ${from} but this binary knows ${SCHEMA_VERSION} \u2014 upgrade the code; do NOT rebuild, a newer index is not a broken one`
    });
  }
  for (const m of MIGRATIONS.filter((x) => x.to > from)) {
    const tx = db.transaction(() => {
      m.run(db);
      db.pragma(`user_version = ${m.to}`);
      const v = validateAt(db, m.to);
      if (!v.ok) {
        throw new Error(
          `migration ${m.to} (${m.name}) left the index invalid: ${v.faults.map((f) => `${f.code}: ${f.detail}`).join("; ")}`
        );
      }
    });
    try {
      tx.immediate();
    } catch (err) {
      if (isBusyError(err)) {
        throw new IndexFaultError({
          code: "busy",
          detail: `another process holds the write lock while migrating this index to v${m.to} and it did not free within busy_timeout \u2014 retry; this is contention, NOT damage`
        });
      }
      throw new Error(`pillar index migration to v${m.to} failed: ${err.message}`);
    }
  }
}
function tableColumns(db, table) {
  const rows = db.pragma(`table_info(${table})`);
  return rows.length ? rows.map((r) => r.name) : null;
}
function validateAt(db, expectVersion, depth = "full") {
  const faults = [];
  const ver = currentVersion(db);
  if (ver > expectVersion) {
    return {
      ok: false,
      faults: [{ code: "downgrade", detail: `user_version ${ver} > expected ${expectVersion}` }]
    };
  }
  if (depth === "full") {
    try {
      const integrity = db.pragma("integrity_check");
      if (integrity[0]?.integrity_check !== "ok") {
        return {
          ok: false,
          faults: [{ code: "corrupt", detail: integrity.map((r) => r.integrity_check).join("; ") }]
        };
      }
    } catch (err) {
      return { ok: false, faults: [{ code: "corrupt", detail: err.message }] };
    }
  }
  const shape = checkShape(db, ver);
  if (shape.length) return { ok: false, faults: shape };
  if (ver < expectVersion) {
    return {
      ok: false,
      faults: [
        {
          code: "behind",
          detail: `user_version ${ver} < ${expectVersion} \u2014 migrate; this is NOT damage`
        }
      ]
    };
  }
  const ftsCols = tableColumns(db, "records_fts");
  if (!ftsCols) {
    return { ok: false, faults: [{ code: "shape", detail: "records_fts is missing" }] };
  }
  const ftsMissing = FTS_COLUMNS.filter((c) => c.since <= ver && !ftsCols.includes(c.name));
  if (ftsMissing.length) {
    return {
      ok: false,
      faults: [
        {
          code: "shape",
          detail: `records_fts missing column(s) ${ftsMissing.map((c) => c.name).join(", ")}`
        }
      ]
    };
  }
  for (const t of ["records", "edges"]) {
    const row = db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE path NOT IN (SELECT path FROM files)`).get();
    if (row.n > 0) {
      faults.push({ code: "orphan", detail: `${row.n} row(s) in ${t} reference an unindexed file` });
    }
  }
  return faults.length ? { ok: false, faults } : { ok: true };
}
function validate(db) {
  return validateAt(db, SCHEMA_VERSION, "full");
}
function validateStructural(db) {
  return validateAt(db, SCHEMA_VERSION, "structural");
}
function recordHeal(ledgerFile, ev, max = HEAL_LEDGER_MAX) {
  let events = [];
  try {
    const parsed = JSON.parse(fs11.readFileSync(ledgerFile, "utf-8"));
    if (Array.isArray(parsed)) events = parsed;
  } catch {
  }
  events.push(ev);
  if (events.length > max) events = events.slice(events.length - max);
  const tmp = `${ledgerFile}.tmp`;
  fs11.mkdirSync(path12.dirname(ledgerFile), { recursive: true });
  fs11.writeFileSync(tmp, JSON.stringify(events, null, 2));
  fs11.renameSync(tmp, ledgerFile);
}
function readHealLedger(ledgerFile) {
  try {
    const parsed = JSON.parse(fs11.readFileSync(ledgerFile, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function takeOverForeign(file, ledger, now, busyMs, seams = {}) {
  const before = statOrNull(file);
  if (before === null) return;
  const probe = new (loadSqlite())(file, { fileMustExist: true });
  try {
    probe.pragma(`busy_timeout = ${Math.max(0, Math.floor(busyMs))}`);
    seams.beforeLock?.();
    try {
      probe.exec("BEGIN IMMEDIATE");
    } catch (err) {
      if (isBusyError(err)) throw busyFault(busyMs);
      return;
    }
    let stamp;
    try {
      stamp = foreignBuilderStamp(probe);
    } catch (err) {
      if (isBusyError(err)) throw busyFault(busyMs);
      probe.exec("ROLLBACK");
      return;
    }
    const after = statOrNull(file);
    if (stamp === null || after === null || after.ino !== before.ino || after.dev !== before.dev) {
      probe.exec("ROLLBACK");
      return;
    }
    const remove = seams.remove ?? ((p) => fs11.rmSync(p, { force: true }));
    remove(file);
    if (fs11.existsSync(file)) {
      probe.exec("ROLLBACK");
      throw new Error(`${file}: could not delete the foreign-builder index; the index is untouched and nothing was recorded`);
    }
    const sidecars = [`${file}-wal`, `${file}-shm`, `${file}-journal`];
    for (const s of sidecars) remove(s);
    const survivors = sidecars.filter((s) => fs11.existsSync(s));
    if (survivors.length > 0) {
      probe.exec("ROLLBACK");
      const left = survivors.join(", ");
      throw new Error(
        `${file}: deleted the index but could not delete ${left}; remove them by hand before using this index again \u2014 a leftover -wal or -journal may be applied to the rebuilt database; nothing was recorded`
      );
    }
    recordHeal(ledger, {
      at: now(),
      reason: `takeover of a foreign-builder index requested by --repair --take-over-foreign: stamp ${stamp}, this binary ${SCHEMA_DIGEST}`,
      faults: [`foreign-builder: stamp ${stamp}, ours ${SCHEMA_DIGEST}`]
    });
    probe.exec("ROLLBACK");
  } finally {
    try {
      probe.close();
    } catch {
    }
  }
}
function statOrNull(file) {
  try {
    return fs11.statSync(file);
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}
function busyFault(busyMs) {
  return new IndexFaultError({
    code: "busy",
    detail: `another process holds the write lock on this index and it did not free within busy_timeout (${busyMs}ms) \u2014 retry or answer from the walk; this is contention, NOT damage`
  });
}
function nuke(file) {
  for (const f of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) {
    try {
      fs11.rmSync(f, { force: true });
    } catch {
    }
  }
}
function openIndex(file, opts = {}) {
  loadSqlite();
  const ledger = opts.ledgerFile ?? `${file}.heal.json`;
  const now = opts.now ?? (() => (/* @__PURE__ */ new Date()).toISOString());
  if (opts.takeoverForeign) {
    takeOverForeign(file, ledger, now, opts.busyTimeoutMs ?? TAKEOVER_BUSY_TIMEOUT_MS, {
      beforeLock: opts._takeoverBeforeLock,
      remove: opts._takeoverNuke
    });
    opts._takeoverAfterDelete?.();
  }
  const indexDir = path12.dirname(file);
  fs11.mkdirSync(indexDir, { recursive: true });
  const depth = opts.verify ?? "structural";
  const busyMs = opts.busyTimeoutMs ?? DEFAULT_BUSY_TIMEOUT_MS;
  const attempt = () => {
    const db2 = new (loadSqlite())(file);
    try {
      const stamp = db2.pragma("application_id", { simple: true });
      const foreign = foreignBuilderStamp(db2);
      if (foreign !== null) {
        throw new IndexFaultError({
          code: "foreign-builder",
          detail: `index built by a binary with schema digest ${foreign}, this binary is ${SCHEMA_DIGEST} \u2014 answering from the walk; NOT damage; to replace it, run \`trddgrep index-verify --repair --take-over-foreign\` in that corpus (destructive: stop any other process using it first)`
        });
      }
      applyPragmas(db2, busyMs);
      migrate(db2);
      if (stamp !== SCHEMA_DIGEST) db2.pragma(`application_id = ${SCHEMA_DIGEST}`);
      return { db: db2, result: validateAt(db2, SCHEMA_VERSION, depth) };
    } catch (err) {
      try {
        db2.close();
      } catch {
      }
      throw err;
    }
  };
  let db;
  let result;
  try {
    ;
    ({ db, result } = attempt());
  } catch (err) {
    if (err instanceof IndexFaultError && NEVER_HEALED.has(err.fault.code)) throw err;
    if (err instanceof SqliteUnavailableError) throw err;
    if (isBusyError(err)) {
      throw new IndexFaultError({
        code: "busy",
        detail: `another process holds the write lock on this index and it did not free within busy_timeout (${busyMs}ms) \u2014 retry or answer from the walk; this is contention, NOT damage`
      });
    }
    if (opts.noHeal) throw err;
    recordHeal(ledger, { at: now(), reason: "open failed", faults: [err.message] });
    nuke(file);
    ({ db, result } = attempt());
    return db;
  }
  if (result.ok) return db;
  const unhealable = result.faults.find((f) => NEVER_HEALED.has(f.code));
  if (unhealable) {
    db.close();
    throw new IndexFaultError(unhealable);
  }
  if (opts.noHeal) {
    db.close();
    throw new IndexFaultError(result.faults[0]);
  }
  db.close();
  recordHeal(ledger, {
    at: now(),
    reason: "validate failed on open",
    faults: result.faults.map((f) => `${f.code}: ${f.detail}`)
  });
  nuke(file);
  const fresh = attempt();
  if (!fresh.result.ok) {
    fresh.db.close();
    throw new IndexFaultError(fresh.result.faults[0]);
  }
  return fresh.db;
}
var SCHEMA_VERSION, SCHEMA_DIGEST, MIGRATIONS, at, REQUIRED_TABLES, FTS_COLUMNS, DEFAULT_BUSY_TIMEOUT_MS, IndexFaultError, HEAL_LEDGER_MAX, NEVER_HEALED, TAKEOVER_BUSY_TIMEOUT_MS;
var init_index_db = __esm({
  "src/lib/pillar/index-db.ts"() {
    init_sqlite_loader();
    SCHEMA_VERSION = 5;
    SCHEMA_DIGEST = 1281849066;
    MIGRATIONS = [
      {
        to: 1,
        name: "initial: files, records, edges, fts",
        run: (db) => {
          db.exec(`
        CREATE TABLE files (
          path       TEXT PRIMARY KEY,
          kind       TEXT NOT NULL,
          zone       TEXT NOT NULL,
          identity   TEXT NOT NULL,
          indexed_at INTEGER NOT NULL
        );

        -- A record is what a document YIELDS: one for a TRDD, N for a PRRD/SPEC.
        -- The primary key includes path on purpose. A duplicate id across two files
        -- is a LINT FINDING the corpus must be able to report, so the schema must
        -- store it rather than reject it \u2014 a constraint violation here would make
        -- the index refuse to describe a corpus the linter exists to describe.
        CREATE TABLE records (
          kind  TEXT NOT NULL,
          id    TEXT NOT NULL,
          path  TEXT NOT NULL,
          line  INTEGER,
          col   TEXT,
          title TEXT,
          PRIMARY KEY (kind, id, path)
        );
        CREATE INDEX records_by_id ON records(kind, id);
        CREATE INDEX records_by_path ON records(path);

        -- THE REASON THIS INDEX EXISTS AT ALL (TRDD-CTEQX0ZA F1). Validating a
        -- corpus is a JOIN, not a scan: every blocked-by / npt / eht / parent-trdd /
        -- superseded-by must resolve. Storing documents alone would leave that cost
        -- untouched \u2014 O(N x refs x lookup), and with an uncached lookup, quadratic.
        -- Pre-resolved edges turn it into one indexed join.
        CREATE TABLE edges (
          src_kind TEXT NOT NULL,
          src_id   TEXT NOT NULL,
          field    TEXT NOT NULL,
          dst_kind TEXT NOT NULL,
          dst_id   TEXT NOT NULL,
          path     TEXT NOT NULL
        );
        CREATE INDEX edges_by_src ON edges(src_kind, src_id);
        CREATE INDEX edges_by_dst ON edges(dst_kind, dst_id);
        CREATE INDEX edges_by_path ON edges(path);

        CREATE VIRTUAL TABLE records_fts USING fts5(id, title, body);
      `);
        }
      },
      {
        to: 2,
        name: "records_fts carries path UNINDEXED so a changed file can be evicted",
        run: (db) => {
          db.exec(`
        DROP TABLE IF EXISTS records_fts;
        CREATE VIRTUAL TABLE records_fts USING fts5(id, title, body, path UNINDEXED);
        DELETE FROM files;
      `);
        }
      },
      {
        to: 3,
        name: "records carries priority, so the board can sort without reading the corpus",
        run: (db) => {
          db.exec(`
        ALTER TABLE records ADD COLUMN priority TEXT;
        DELETE FROM records;
        DELETE FROM edges;
        DELETE FROM records_fts;
        DELETE FROM files;
      `);
        }
      },
      {
        to: 4,
        name: "normalizeTrddRef no longer folds a v1 derived-task slug into its parent id (#166)",
        run: (db) => {
          db.exec(`
        DELETE FROM records;
        DELETE FROM edges;
        DELETE FROM records_fts;
        DELETE FROM files;
      `);
        }
      },
      {
        to: 5,
        name: "normalizeTrddRef v1-slug regex narrowed to hex, closing the v2-base36 misclassification the v4 migration missed (#166 follow-up)",
        run: (db) => {
          db.exec(`
        DELETE FROM records;
        DELETE FROM edges;
        DELETE FROM records_fts;
        DELETE FROM files;
      `);
        }
      }
    ];
    at = (since, ...names) => names.map((name) => ({ name, since }));
    REQUIRED_TABLES = [
      { name: "files", since: 1, cols: at(1, "path", "kind", "zone", "identity", "indexed_at") },
      {
        name: "records",
        since: 1,
        cols: [...at(1, "kind", "id", "path", "line", "col", "title"), { name: "priority", since: 3 }]
      },
      { name: "edges", since: 1, cols: at(1, "src_kind", "src_id", "field", "dst_kind", "dst_id", "path") }
    ];
    FTS_COLUMNS = [
      { name: "id", since: 1 },
      { name: "title", since: 1 },
      { name: "body", since: 1 },
      { name: "path", since: 2 }
    ];
    DEFAULT_BUSY_TIMEOUT_MS = 5e3;
    IndexFaultError = class extends Error {
      fault;
      constructor(fault) {
        super(`${fault.code}: ${fault.detail}`);
        this.name = "IndexFaultError";
        this.fault = fault;
      }
    };
    HEAL_LEDGER_MAX = 50;
    NEVER_HEALED = /* @__PURE__ */ new Set(["downgrade", "busy", "foreign-builder"]);
    TAKEOVER_BUSY_TIMEOUT_MS = 250;
  }
});

// src/lib/pillar/index-build.ts
var index_build_exports = {};
__export(index_build_exports, {
  danglingRefs: () => danglingRefs,
  syncIndex: () => syncIndex
});
function edgesFor(recordId, fm) {
  const out = [];
  for (const field of LIST_EDGE_FIELDS) {
    for (const dst of localRefList(field, fm[field])) out.push({ srcId: recordId, field, dstId: dst });
  }
  for (const field of SCALAR_EDGE_FIELDS) {
    const dst = optionalRef(fm[field]);
    if (dst) out.push({ srcId: recordId, field, dstId: dst });
  }
  return out;
}
function syncIndex(db, root, kind) {
  const run = db.transaction(() => syncWithin(db, root, kind));
  try {
    return run.immediate();
  } catch (err) {
    if (isBusyError(err)) {
      throw new IndexFaultError({
        code: "busy",
        detail: "another process is indexing this corpus and its write lock did not free within busy_timeout \u2014 answer from the corpus walk; this is contention, NOT damage"
      });
    }
    throw err;
  }
}
function syncWithin(db, root, kind) {
  const files = kind.zones.flatMap(
    (zone) => listDocuments(root, kind, zone).map((path33) => ({ path: path33, zone }))
  );
  const zoneOf = new Map(files.map((f) => [f.path, f.zone]));
  const live = identifyFiles(
    files.map((f) => f.path),
    root
  );
  const indexed = /* @__PURE__ */ new Map();
  for (const row of db.prepare(`SELECT path, identity FROM files WHERE kind = ?`).all(kind.name)) {
    indexed.set(row.path, row.identity);
  }
  const delta = diffIdentities(indexed, live);
  const toRead = [...delta.added, ...delta.changed];
  const pending = [];
  for (const path33 of toRead) {
    const zone = zoneOf.get(path33) ?? "";
    const doc = readDocument(path33, kind, zone);
    if (!doc) continue;
    const row = {
      path: path33,
      zone,
      identity: live.get(path33).id,
      records: [],
      edges: []
    };
    for (const rec of recordsOf(doc, kind)) {
      const id = kind.name === "trdd" ? normalizeTrddRef(rec.id) : kind.normalizeId(rec.id);
      row.records.push({
        id,
        line: rec.line,
        col: typeof doc.frontmatter.column === "string" ? doc.frontmatter.column : "",
        title: typeof doc.frontmatter.title === "string" ? doc.frontmatter.title : "",
        // Through the graph's own normalizer, for the same reason the edges are:
        // the board reads this back out and compares it to what the WALK produced,
        // so a second stringification rule here would be a silent disagreement.
        priority: normalizePriority(doc.frontmatter.priority)
      });
      if (kind.name === "trdd") row.edges.push(...edgesFor(id, doc.frontmatter));
    }
    pending.push(row);
  }
  const stats = {
    scanned: files.length,
    added: delta.added.length,
    changed: delta.changed.length,
    removed: delta.removed.length,
    records: 0,
    edges: 0
  };
  const delFiles = db.prepare(`DELETE FROM files WHERE path = ?`);
  const delRecords = db.prepare(`DELETE FROM records WHERE path = ?`);
  const delEdges = db.prepare(`DELETE FROM edges WHERE path = ?`);
  const delFts = db.prepare(`DELETE FROM records_fts WHERE path = ?`);
  const insFile = db.prepare(`INSERT INTO files VALUES (?, ?, ?, ?, ?)`);
  const insRecord = db.prepare(`INSERT INTO records VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const insEdge = db.prepare(`INSERT INTO edges VALUES (?, ?, ?, ?, ?, ?)`);
  const evict = (path33) => {
    delRecords.run(path33);
    delEdges.run(path33);
    delFts.run(path33);
    delFiles.run(path33);
  };
  const now = Date.now();
  for (const path33 of delta.removed) evict(path33);
  for (const row of pending) {
    evict(row.path);
    insFile.run(row.path, kind.name, row.zone, row.identity, now);
    for (const r of row.records) {
      insRecord.run(kind.name, r.id, row.path, r.line, r.col, r.title, r.priority);
      stats.records++;
    }
    for (const e of row.edges) {
      insEdge.run(kind.name, e.srcId, e.field, kind.name, e.dstId, row.path);
      stats.edges++;
    }
  }
  return stats;
}
function danglingRefs(db, kindName) {
  return db.prepare(
    `SELECT e.src_id AS srcId, e.field AS field, e.dst_id AS dstId, e.path AS path
         FROM edges e
         LEFT JOIN records r ON r.kind = e.dst_kind AND r.id = e.dst_id
        WHERE e.src_kind = ? AND r.id IS NULL
        ORDER BY e.src_id, e.field, e.dst_id`
  ).all(kindName);
}
var LIST_EDGE_FIELDS, SCALAR_EDGE_FIELDS;
var init_index_build = __esm({
  "src/lib/pillar/index-build.ts"() {
    init_trdd_graph();
    init_store();
    init_index_db();
    init_freshness();
    LIST_EDGE_FIELDS = ["blocked-by", "npt", "eht", "superseded-by"];
    SCALAR_EDGE_FIELDS = ["parent-trdd"];
  }
});

// src/lib/pillar/index-open.ts
var index_open_exports = {};
__export(index_open_exports, {
  cardsFromIndex: () => cardsFromIndex,
  danglingTrddRefs: () => danglingTrddRefs,
  loadTrddGraphViaIndex: () => loadTrddGraphViaIndex
});
function cardsFromIndex(db, kindName = TRDD_KIND.name) {
  const rows = db.prepare(
    `SELECT r.id AS id, f.zone AS zone, r.path AS path, r.col AS col,
              r.title AS title, r.priority AS priority
         FROM records r
         JOIN files f ON f.path = r.path
        WHERE r.kind = ?
        ORDER BY ${ZONE_RANK_SQL}, r.path`
  ).all(kindName, ...TRDD_ZONES);
  const edgeRows = db.prepare(
    `SELECT src_id AS src, dst_id AS dst
         FROM edges
        WHERE src_kind = ? AND field IN (${BLOCKER_FIELDS.map(() => "?").join(", ")})
        ORDER BY rowid`
  ).all(kindName, ...BLOCKER_FIELDS);
  const refsBySrc = /* @__PURE__ */ new Map();
  for (const e of edgeRows) {
    const list = refsBySrc.get(e.src);
    if (list) list.push(e.dst);
    else refsBySrc.set(e.src, [e.dst]);
  }
  return rows.map((r) => ({
    id: r.id,
    zone: r.zone,
    filePath: r.path,
    // The SAME reductions the walk applies, over the SAME source value: the store
    // already collapsed a non-string `column`/`title` to '', so trimming here and
    // trimming there cannot disagree.
    column: String(r.col ?? "").trim() || "(none)",
    title: String(r.title ?? "").trim(),
    priority: r.priority,
    // UNFILTERED, exactly like the walk's. A ref to a card that does not exist is
    // dropped later, by the caller's `byId` membership test — dropping it here
    // instead would be a second place where "is this a real blocker?" is decided.
    blockerRefs: refsBySrc.get(r.id) ?? []
  }));
}
function loadTrddGraphViaIndex(file, designDir2) {
  const db = openIndex(file);
  try {
    syncIndex(db, designDir2, TRDD_KIND);
    return cardsFromIndex(db, TRDD_KIND.name);
  } finally {
    db.close();
  }
}
function danglingTrddRefs(file, designDir2) {
  const db = openIndex(file);
  try {
    syncIndex(db, designDir2, TRDD_KIND);
    return danglingRefs(db, TRDD_KIND.name);
  } finally {
    db.close();
  }
}
var ZONE_RANK_SQL;
var init_index_open = __esm({
  "src/lib/pillar/index-open.ts"() {
    init_trdd_graph();
    init_kinds();
    init_index_db();
    init_index_build();
    ZONE_RANK_SQL = `CASE f.zone ${TRDD_ZONES.map((_, i) => `WHEN ? THEN ${i}`).join(" ")} ELSE ${TRDD_ZONES.length} END`;
  }
});

// src/lib/pillar/index-verify.ts
var index_verify_exports = {};
__export(index_verify_exports, {
  SWEEP_LEDGER_REASON: () => SWEEP_LEDGER_REASON,
  VERIFY_BUSY_TIMEOUT_MS: () => VERIFY_BUSY_TIMEOUT_MS,
  ledgerFileFor: () => ledgerFileFor,
  listIndexFiles: () => listIndexFiles,
  runIndexVerifySweep: () => runIndexVerifySweep,
  runIndexVerifyTick: () => runIndexVerifyTick,
  startPillarIndexVerifyWatchdog: () => startPillarIndexVerifyWatchdog,
  verifyIndexFile: () => verifyIndexFile
});
import fs12 from "fs";
import path13 from "path";
function ledgerFileFor(indexFile) {
  return `${indexFile}.heal.json`;
}
function verifyIndexFile(file, opts = {}) {
  const busyMs = opts.busyTimeoutMs ?? VERIFY_BUSY_TIMEOUT_MS;
  const Sqlite = loadSqlite();
  let db = null;
  try {
    db = new Sqlite(file, { fileMustExist: true });
    db.pragma(`busy_timeout = ${Math.max(0, Math.floor(busyMs))}`);
    db.exec("BEGIN IMMEDIATE");
  } catch (err) {
    try {
      db?.close();
    } catch {
    }
    if (isBusyError(err)) {
      return {
        file,
        state: "busy",
        faults: [],
        detail: `another process holds the write lock (waited ${busyMs}ms) \u2014 skipped; this is contention, NOT damage`
      };
    }
    return { file, state: "unreadable", faults: [], detail: err.message };
  }
  try {
    const foreign = foreignBuilderStamp(db);
    if (foreign !== null) {
      return { file, state: "foreign-builder", faults: [], detail: `stamp ${foreign}, ours ${SCHEMA_DIGEST}` };
    }
    const result = validateAt(db, SCHEMA_VERSION, "full");
    if (result.ok) return { file, state: "ok", faults: [] };
    const codes = new Set(result.faults.map((f) => f.code));
    const state = codes.has("downgrade") ? "downgrade" : codes.has("behind") ? "behind" : "damaged";
    return { file, state, faults: result.faults };
  } catch (err) {
    return { file, state: "unreadable", faults: [], detail: err.message };
  } finally {
    try {
      db.exec("ROLLBACK");
    } catch {
    }
    try {
      db.close();
    } catch {
    }
  }
}
function listIndexFiles(dir) {
  let entries;
  try {
    entries = fs12.readdirSync(dir);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  return entries.filter((e) => e.endsWith(INDEX_FILE_SUFFIX)).sort().map((e) => path13.join(dir, e));
}
function recordDamageIfNew(v, now) {
  const ledger = ledgerFileFor(v.file);
  const faults = v.faults.map((f) => `${f.code}: ${f.detail}`);
  const prior = readHealLedger(ledger);
  const last = prior[prior.length - 1];
  if (last && last.reason === SWEEP_LEDGER_REASON && last.faults.length === faults.length && last.faults.every((f, i) => f === faults[i])) {
    return false;
  }
  recordHeal(ledger, { at: now(), reason: SWEEP_LEDGER_REASON, faults });
  return true;
}
function runIndexVerifySweep(opts) {
  const dir = opts.dir;
  const now = opts.now ?? (() => (/* @__PURE__ */ new Date()).toISOString());
  const verify = opts.verify ?? verifyIndexFile;
  const verdicts = [];
  const recorded = [];
  for (const file of listIndexFiles(dir)) {
    let v;
    try {
      v = verify(file, { busyTimeoutMs: opts.busyTimeoutMs });
    } catch (err) {
      if (!(err instanceof SqliteUnavailableError)) throw err;
      return { dir, verdicts: [{ file: dir, state: "unavailable", faults: [], detail: err.message }], recorded: [] };
    }
    verdicts.push(v);
    if (v.state === "damaged" && recordDamageIfNew(v, now)) recorded.push(file);
  }
  return { dir, verdicts, recorded };
}
function runIndexVerifyTick(opts) {
  const log = opts.log ?? ((m) => console.warn(m));
  try {
    const r = runIndexVerifySweep(opts);
    const by = (s) => r.verdicts.filter((v) => v.state === s);
    const unavailable = by("unavailable");
    if (unavailable.length) {
      log(`[PillarIndexVerify] sweep skipped: ${unavailable[0].detail} (non-fatal)`);
      return r;
    }
    const damaged = by("damaged");
    const behind = by("behind");
    const downgrade = by("downgrade");
    const foreign = by("foreign-builder");
    const unreadable = by("unreadable");
    const busy = by("busy");
    if (damaged.length || behind.length || downgrade.length || foreign.length || unreadable.length) {
      const parts = [];
      for (const v of damaged) {
        parts.push(
          `DAMAGED ${path13.basename(v.file)} (${v.faults.map((f) => f.code).join(", ")}) \u2014 rebuild with: trddgrep index-verify --repair --design-dir <that corpus>/design`
        );
      }
      if (behind.length) parts.push(`${behind.length} behind the ladder (migrate on next open \u2014 NOT damage)`);
      if (downgrade.length)
        parts.push(`${downgrade.length} written by a NEWER binary (upgrade the code; do NOT rebuild)`);
      if (foreign.length)
        parts.push(
          `${foreign.length} built by another binary \u2014 take over with trddgrep index-verify --repair --take-over-foreign in that corpus (destructive: stop any other process using each index first): ${foreign.slice(0, 5).map((v) => path13.basename(v.file)).join(", ")}${foreign.length > 5 ? `, +${foreign.length - 5} more` : ""}`
        );
      if (unreadable.length)
        parts.push(`${unreadable.length} unreadable (not judged as damage): ${unreadable.map((v) => path13.basename(v.file)).join(", ")}`);
      const skipped = busy.length ? `; ${busy.length} skipped (in use)` : "";
      const newly = r.recorded.length ? `; ${r.recorded.length} newly recorded in the heal ledger` : "";
      log(`[PillarIndexVerify] ${r.verdicts.length} index(es) in ${r.dir}: ${parts.join("; ")}${skipped}${newly}`);
    }
    return r;
  } catch (err) {
    log(`[PillarIndexVerify] sweep failed (non-fatal): ${err?.message || err}`);
    return null;
  }
}
function startPillarIndexVerifyWatchdog(opts) {
  const intervalMs = opts.intervalMs ?? DEFAULT_INTERVAL_MS;
  if (!intervalMs || intervalMs <= 0) return null;
  const delayMs = opts.initialDelayMs ?? DEFAULT_INITIAL_DELAY_MS;
  let interval = null;
  const first = setTimeout(() => {
    runIndexVerifyTick(opts);
    interval = setInterval(() => {
      runIndexVerifyTick(opts);
    }, intervalMs);
    interval.unref?.();
  }, delayMs);
  first.unref?.();
  return () => {
    clearTimeout(first);
    if (interval) clearInterval(interval);
  };
}
var VERIFY_BUSY_TIMEOUT_MS, SWEEP_LEDGER_REASON, DEFAULT_INTERVAL_MS, DEFAULT_INITIAL_DELAY_MS;
var init_index_verify = __esm({
  "src/lib/pillar/index-verify.ts"() {
    init_sqlite_loader();
    init_state_dir();
    init_index_db();
    VERIFY_BUSY_TIMEOUT_MS = 250;
    SWEEP_LEDGER_REASON = "scheduled full verify found damage (NOT repaired \u2014 the sweep cannot rebuild)";
    DEFAULT_INTERVAL_MS = (() => {
      const raw = process.env.AIM_PILLAR_INDEX_VERIFY_INTERVAL_MS;
      if (raw === void 0 || raw.trim() === "") return 6 * 60 * 60 * 1e3;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return 6 * 60 * 60 * 1e3;
      return parsed;
    })();
    DEFAULT_INITIAL_DELAY_MS = (() => {
      const raw = process.env.AIM_PILLAR_INDEX_VERIFY_DELAY_MS;
      if (raw === void 0 || raw.trim() === "") return 6e4;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return 6e4;
      return parsed;
    })();
  }
});

// src/lib/pillar/prrd-init.ts
import fs13 from "fs";
import path14 from "path";
import { spawnSync as spawnSync2 } from "child_process";
function normalizeProjectId(name) {
  const id = name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[^A-Za-z0-9]+/, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) return null;
  if (YAML_NON_STRING_SCALAR.some((re) => re.test(id))) return null;
  return parseTrddIdentity(`main-agent@${id}`)?.kind === "main-agent" ? id : null;
}
function isoLocalNow(d = /* @__PURE__ */ new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const offMin = -d.getTimezoneOffset();
  const abs = Math.abs(offMin);
  const off = `${offMin >= 0 ? "+" : "-"}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${off}`;
}
function prrdSkeleton(project, canonicalSource, projectId, now = /* @__PURE__ */ new Date()) {
  return [
    "---",
    "prrd-version: 0.1",
    `updated: ${isoLocalNow(now)}`,
    // JSON-quoted: a directory name can hold `: ` or `#`, which would break the YAML.
    `project: ${JSON.stringify(project)}`,
    // Unquoted on purpose: readProjectId accepts only the bare `[A-Za-z0-9][A-Za-z0-9._-]*` shape; normalizeProjectId
    // refuses the forms in that shape a YAML parser would read as a number, date, boolean or null.
    // Omitted (never empty) when the folder name normalizes to nothing — an empty value is unparseable there.
    ...projectId === null ? [] : [`project-id: ${projectId}`],
    `canonical-source: ${JSON.stringify(canonicalSource)}`,
    "mirrors: []",
    "---",
    "",
    "# Project Requirements & Rules",
    "",
    "This PRRD holds no rules yet, so until a rule is added there are no project rules here. Create a rule",
    'with `prrdgrep add silver "<text>"`; golden rules are the USER\'s (`prrdgrep add golden "<text>" --user`).',
    "",
    PRRD_TIER_HEADING.golden,
    "",
    "---",
    "",
    PRRD_TIER_HEADING.silver,
    "",
    "---",
    ""
  ].join("\n");
}
function ensureDir(dir, recursive, steps) {
  try {
    fs13.mkdirSync(dir, { recursive: false });
    steps.push({ action: "created", path: dir });
    return;
  } catch (err) {
    const code = err.code;
    if (code === "ENOENT" && recursive) {
      fs13.mkdirSync(path14.dirname(dir), { recursive: true });
      return ensureDir(dir, false, steps);
    }
    if (code !== "EEXIST") throw err;
  }
  if (!fs13.statSync(dir).isDirectory()) {
    throw new Error(`init refused: ${dir} exists and is not a directory \u2014 nothing there was changed`);
  }
  steps.push({ action: "kept", path: dir });
}
function isIgnored(projectRoot, relPath) {
  const r = spawnSync2("git", ["-C", projectRoot, "check-ignore", "-q", "--", relPath], { encoding: "utf8" });
  if (r.status === 0) return true;
  if (r.status === 1) return false;
  throw new Error(`init refused: git check-ignore failed in ${projectRoot}: ${(r.stderr || r.error?.message || "").trim()}`);
}
function ensureLocalIgnored(projectRoot, prrdPath, steps, warnings) {
  const gitignore = path14.join(projectRoot, ".gitignore");
  if (gitRoot(projectRoot) === null) {
    steps.push({ action: "gitignore-no-git", path: projectRoot });
    warnings.push(
      `${projectRoot} is not a git repository, so ${LOCAL_SCOPE_IGNORE_PATTERN} was NOT added to a .gitignore \u2014 if you run git init here later, add ${LOCAL_SCOPE_IGNORE_PATTERN} to .gitignore before the first commit`
    );
    return;
  }
  const rel = path14.relative(projectRoot, prrdPath);
  if (isIgnored(projectRoot, rel)) {
    steps.push({ action: "gitignore-already-ignored", path: gitignore });
    return;
  }
  const before = fs13.existsSync(gitignore) ? fs13.readFileSync(gitignore, "utf8") : "";
  const sep2 = before === "" || before.endsWith("\n") ? "" : "\n";
  fs13.appendFileSync(gitignore, `${sep2}${LOCAL_SCOPE_IGNORE_PATTERN}
`);
  if (!isIgnored(projectRoot, rel)) {
    throw new Error(`init refused: appended ${LOCAL_SCOPE_IGNORE_PATTERN} to ${gitignore} but git still does not ignore ${rel}`);
  }
  steps.push({ action: "gitignore-appended", path: gitignore });
}
function mainCheckoutRoot(dir) {
  const top = gitRoot(dir);
  if (top === null) return null;
  const r = spawnSync2("git", ["-C", dir, "rev-parse", "--git-common-dir"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`init refused: git rev-parse --git-common-dir failed in ${dir}: ${(r.stderr || r.error?.message || "").trim()}`);
  const commonDir = path14.resolve(dir, r.stdout.replace(/\r?\n$/, ""));
  return path14.basename(commonDir) === ".git" ? path14.dirname(commonDir) : top;
}
function initPrrdScope(scope, designDir2, home, now = /* @__PURE__ */ new Date()) {
  const requirementsDir = corpusRootFor(designDir2, PRRD_KIND, scope);
  const scopeDesignDir = path14.dirname(requirementsDir);
  const prrdPath = path14.join(requirementsDir, PRRD_DOCUMENT_NAME);
  const steps = [];
  const warnings = [];
  const ownerRoot = scope === "local" ? path14.dirname(designDir2) : path14.dirname(scopeDesignDir);
  if (scope === "user") {
    const isDir = (p) => {
      try {
        return fs13.statSync(p).isDirectory();
      } catch {
        return false;
      }
    };
    if (path14.resolve(scopeDesignDir) === defaultUserDesignRoot(home)) {
      const claudeHome = path14.dirname(ownerRoot);
      if (!isDir(claudeHome)) {
        throw new Error(
          `init refused: ${claudeHome} does not exist \u2014 init creates ${path14.basename(ownerRoot)}/design under the Claude home, never the Claude home itself (or set PILLARS_USER_DESIGN_DIR to place the USER root elsewhere)`
        );
      }
      ensureDir(ownerRoot, false, steps);
    } else if (!isDir(ownerRoot)) {
      throw new Error(
        `init refused: ${ownerRoot}, the parent of the USER design root ${scopeDesignDir} (PILLARS_USER_DESIGN_DIR), does not exist \u2014 init creates only design/ under it, so point PILLARS_USER_DESIGN_DIR at a folder whose parent exists`
      );
    }
  }
  if (scope === "local") ensureLocalIgnored(ownerRoot, prrdPath, steps, warnings);
  ensureDir(scopeDesignDir, scope !== "user", steps);
  const subdirs = [
    requirementsDir,
    corpusRootFor(designDir2, SPEC_KIND, scope),
    ...TRDD_ZONES.map((z) => path14.join(corpusRootFor(designDir2, TRDD_KIND, scope), z))
  ];
  for (const d of subdirs) ensureDir(d, false, steps);
  const canonicalSource = path14.relative(ownerRoot, prrdPath).split(path14.sep).join("/");
  const project = scope === "user" ? "user" : path14.basename(path14.resolve(ownerRoot));
  const projectId = scope === "user" ? null : normalizeProjectId(path14.basename(mainCheckoutRoot(ownerRoot) ?? path14.resolve(ownerRoot)));
  try {
    fs13.writeFileSync(prrdPath, prrdSkeleton(project, canonicalSource, projectId, now), { flag: "wx" });
    steps.push({ action: "created", path: prrdPath });
    if (projectId !== null) steps.push({ action: "project-id", path: projectId });
    if (scope !== "user" && projectId === null) {
      warnings.push(
        "no project-id written: the project folder name normalizes to nothing in the accepted shape ([A-Za-z0-9][A-Za-z0-9._-]*), or to a form YAML reads as a number, date, boolean or null, so trddgrep new needs an explicit --author in this corpus"
      );
    }
  } catch (err) {
    if (err.code !== "EEXIST") throw err;
    steps.push({ action: "kept", path: prrdPath });
  }
  return { scopeDesignDir, prrdPath, steps, warnings };
}
var LOCAL_SCOPE_IGNORE_PATTERN, YAML_NON_STRING_SCALAR;
var init_prrd_init = __esm({
  "src/lib/pillar/prrd-init.ts"() {
    init_kinds();
    init_freshness();
    init_user_design_root();
    init_trdd_vocabulary();
    LOCAL_SCOPE_IGNORE_PATTERN = ".claude/local/";
    YAML_NON_STRING_SCALAR = [
      /^(true|false|yes|no|on|off|y|n|null)$/i,
      // booleans (1.1 and 1.2) and null
      /^0x[0-9a-f_]+$/i,
      // hex int
      /^0o[0-7_]+$/i,
      // octal int (1.2); a leading-0 octal (1.1) is caught by the decimal form below
      /^0b[01_]+$/i,
      // binary int (1.1)
      /^[0-9][0-9_]*(\.[0-9_]*)?(e[-+]?[0-9]+)?$/i,
      // decimal int and float, exponent optional
      /^[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}$/
      // date (1.1 timestamp, js-yaml default schema)
    ];
  }
});

// src/lib/pillar/edit-guard.ts
import fs14 from "fs";
import path15 from "path";
function prrdParts(id) {
  const m = /^([GS])(\d+)\.(\d+)$/.exec(id);
  if (!m) return null;
  return { letter: m[1], number: Number(m[2]), version: Number(m[3]) };
}
function frontmatterEnd2(lines) {
  if (lines[0] !== "---") return null;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === "---") return i + 1;
  }
  return null;
}
function declIdReader(kind) {
  if (kind.source.mode !== "per-line") return () => null;
  const { declarationRe, idFromMatch } = kind.source;
  return (line) => {
    if (line === void 0) return null;
    const m = declarationRe.exec(line);
    return m ? idFromMatch(m) : null;
  };
}
function prrdNumberLines(kind, lines) {
  const declIdAt = declIdReader(kind);
  const byNumber = /* @__PURE__ */ new Map();
  for (let i = 0; i < lines.length; i++) {
    const id = declIdAt(lines[i]);
    const p = id ? prrdParts(id) : null;
    if (!p) continue;
    const list = byNumber.get(p.number) ?? [];
    list.push(i + 1);
    byNumber.set(p.number, list);
  }
  return byNumber;
}
function specIdLines(kind, lines) {
  const declIdAt = declIdReader(kind);
  const prefer = kind.source.mode === "per-line" ? kind.source.preferDeclaration : void 0;
  const byId2 = /* @__PURE__ */ new Map();
  for (let i = 0; i < lines.length; i++) {
    const id = declIdAt(lines[i]);
    if (!id) continue;
    const key = kind.normalizeId(id);
    const list = byId2.get(key) ?? [];
    list.push({ line: i + 1, preferred: prefer ? prefer.test(lines[i]) : false });
    byId2.set(key, list);
  }
  return byId2;
}
function pickedLine(matches) {
  if (!matches.length) return null;
  return (matches.find((m) => m.preferred) ?? matches[0]).line;
}
function specDupOffenders(matches) {
  const preferred = matches.filter((m) => m.preferred);
  if (preferred.length > 1) {
    return { offenders: preferred.slice(1).map((m) => m.line), reason: "duplicate" };
  }
  if (preferred.length === 0 && matches.length > 1) {
    return { offenders: matches.slice(1).map((m) => m.line), reason: "ambiguous" };
  }
  return null;
}
function statusTokenViolation(value) {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return `status: must be a bare kebab-case token, got ${JSON.stringify(value)}`;
  }
  if (isPipelineStateValue(value)) {
    return `status: may not hold the pipeline value ${JSON.stringify(value)} \u2014 pipeline state lives in a TRDD's column:, never in a spec's status:`;
  }
  return null;
}
function pillarPreWriteCheck(kind, opts) {
  if (kind.source.mode === "per-document") return perDocumentCheck(kind, opts);
  if (kind.source.mode !== "per-line") return () => {
  };
  const declIdAt = declIdReader(kind);
  const declRe = kind.source.declarationRe;
  const ruleTextOf = (line) => (line ?? "").replace(declRe, "");
  return ({ prevLines, nextLines, changedLines }) => {
    const violations = [];
    for (const lineNo of changedLines) {
      const prev = prevLines[lineNo - 1];
      const next = nextLines[lineNo - 1];
      const prevId = declIdAt(prev);
      const nextId = declIdAt(next);
      if (kind.name === "prrd") {
        const goldenId = [prevId, nextId].find((id) => id !== null && /^G/.test(id));
        if (goldenId && !opts.userAuthority) {
          violations.push(
            `line ${lineNo}: rule ${goldenId} is GOLDEN \u2014 golden rules are USER-only (edit, promote, demote). Re-run with --user if you ARE the user at the keyboard; an agent files a proposal instead.`
          );
        }
        if (nextId) {
          const parts = prrdParts(nextId);
          if (!parts) {
            violations.push(`line ${lineNo}: rule id ${JSON.stringify(nextId)} does not parse as [GS]<n>.<v>`);
            continue;
          }
          const declLines = prrdNumberLines(kind, nextLines).get(parts.number) ?? [];
          if (declLines.length > 1) {
            violations.push(
              `line ${lineNo}: rule number ${parts.number} would be declared ${declLines.length} times (lines ${declLines.join(", ")}) \u2014 numbers are globally unique across G and S`
            );
          }
          if (prevId) {
            const prevParts = prrdParts(prevId);
            if (prevParts) {
              if (prevParts.number !== parts.number) {
                violations.push(
                  `line ${lineNo}: the rule NUMBER is immutable (${prevId} -> ${nextId}) \u2014 numbers are never rewritten or reused; add a new rule and retire the old one instead`
                );
              } else if (parts.version < prevParts.version) {
                violations.push(
                  `line ${lineNo}: the version moves forward only (${prevId} -> ${nextId})`
                );
              } else if (parts.version === prevParts.version && ruleTextOf(prev) !== ruleTextOf(next)) {
                violations.push(
                  `line ${lineNo}: rule ${nextId}'s TEXT changed but its version did not \u2014 bump it to ${parts.letter}${parts.number}.${parts.version + 1}. A citation pinned as \`PRRD ${nextId}\` must never resolve to different text than it did when it was pinned. If you meant to ADD a new rule, do not edit this one \u2014 create it with \`prrdgrep add ${parts.letter === "G" ? "golden" : "silver"} "<text>"\`.`
                );
              }
            }
          }
        } else if (prevId && PRRD_LOOSE_RE.test(next)) {
          violations.push(
            `line ${lineNo}: this line declared rule ${prevId}, and its replacement still looks like a rule bullet but no longer parses as \`- **[GS]<n>.<v>** \u2014 \u2026\` \u2014 a malformed id would make the rule silently vanish from the corpus. Fix the id, or rewrite the line to plain prose if the removal is deliberate.`
          );
        }
      }
      if (kind.name === "spec") {
        const nextById = specIdLines(kind, nextLines);
        const prevById = specIdLines(kind, prevLines);
        if (nextId) {
          const key = kind.normalizeId(nextId);
          const isDeclNext = pickedLine(nextById.get(key) ?? []) === lineNo;
          if (prevId && kind.normalizeId(prevId) !== key) {
            const wasDecl = pickedLine(prevById.get(kind.normalizeId(prevId)) ?? []) === lineNo;
            if (wasDecl) {
              violations.push(
                `line ${lineNo}: clause ids are stable (${prevId} -> ${nextId}) \u2014 a rename dangles every citation of ${prevId}. Do renames as a deliberate corpus-wide change verified by \`yarn pillars:lint\`, not a line edit.`
              );
            }
          }
          const dup = specDupOffenders(nextById.get(key) ?? []);
          if (dup && (isDeclNext || dup.offenders.includes(lineNo))) {
            violations.push(
              dup.reason === "duplicate" ? `line ${lineNo}: clause ${nextId} would carry TWO bold-named declarations in this document (offending line(s): ${dup.offenders.join(", ")}) \u2014 already declared at line ${pickedLine(nextById.get(key) ?? [])}` : `line ${lineNo}: clause ${nextId} would match the declaration grammar on multiple lines with NONE carrying the bold-named form \u2014 ambiguous which is the declaration (lines ${(nextById.get(key) ?? []).map((m) => m.line).join(", ")})`
            );
          }
          if (isDeclNext && (!prevId || kind.normalizeId(prevId) !== key)) {
            const clash = opts.corpusRecords.find(
              (r) => path15.resolve(r.filePath) !== path15.resolve(opts.filePath) && kind.normalizeId(r.id) === key
            );
            if (clash) {
              violations.push(
                `line ${lineNo}: clause ${nextId} is already declared in ${path15.basename(clash.filePath)}:${clash.line ?? "-"}`
              );
            }
          }
        } else if (prevId && SPEC_LOOSE_RE.test(next)) {
          const wasDecl = pickedLine(prevById.get(kind.normalizeId(prevId)) ?? []) === lineNo;
          if (wasDecl) {
            violations.push(
              `line ${lineNo}: this line declared clause ${prevId}, and its replacement still opens with a backtick token but no longer parses as a clause declaration \u2014 a malformed id would make the clause silently vanish from the corpus.`
            );
          }
        }
        const fmEnd = frontmatterEnd2(nextLines);
        if (fmEnd !== null && lineNo > 1 && lineNo < fmEnd) {
          const m = /^status:\s*(.*)$/.exec(next);
          if (m) {
            const bad = statusTokenViolation(m[1].trim());
            if (bad) violations.push(`line ${lineNo}: ${bad}`);
          }
        }
      }
    }
    if (violations.length) {
      throw new GuardedEditError(
        `illegal ${kind.label} edit \u2014 refused before writing:
  ` + violations.join("\n  ")
      );
    }
  };
}
function perDocumentCheck(kind, opts) {
  if (kind.name !== "trdd") return () => {
  };
  const parent = path15.basename(path15.dirname(opts.filePath));
  const zone = TRDD_ZONES.includes(parent) ? parent : null;
  if (zone === "archived") {
    return ({ prevLines, nextLines, changedLines }) => {
      const column = candidateFrontmatter(prevLines)?.["column"] ?? "";
      const verdict = archivedCorrectionVerdict(prevLines, nextLines, changedLines, column);
      if (verdict.ok) return;
      throw new GuardedEditError(archivedEditRefusal(verdict, column));
    };
  }
  return ({ prevLines, nextLines }) => {
    const violations = zone ? introducedViolations(
      candidateFrontmatter(prevLines),
      candidateFrontmatter(nextLines),
      zone
    ) : validateTrddCandidate(candidateFrontmatter(nextLines), "tasks").filter(
      (v) => !v.includes("belongs in design/")
    );
    if (violations.length) {
      throw new GuardedEditError(
        `refusing the edit \u2014 it would introduce ${violations.length} frontmatter violation(s):
` + violations.map((v) => `  \u2022 ${v}`).join("\n")
      );
    }
  };
}
function lintPillarLines(kind, lines, opts) {
  if (kind.source.mode !== "per-line") return [];
  const declIdAt = declIdReader(kind);
  const findings = [];
  const at2 = (line, message) => findings.push({ filePath: opts.filePath, line, message });
  if (kind.name === "prrd") {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!declIdAt(line) && PRRD_NEAR_MISS_STATIC_RE.test(line)) {
        at2(i + 1, `malformed rule declaration \u2014 a digit-bearing bold bullet that does not parse as \`- **[GS]<n>.<v>** \u2014 \u2026\``);
      }
    }
    for (const [number, declLines] of prrdNumberLines(kind, lines)) {
      for (const dup of declLines.slice(1)) {
        at2(dup, `rule number ${number} already declared at line ${declLines[0]} \u2014 numbers are globally unique across G and S`);
      }
    }
  }
  if (kind.name === "spec") {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!declIdAt(line) && SPEC_NEAR_MISS_STATIC_RE.test(line)) {
        at2(i + 1, `malformed clause declaration \u2014 a backtick token shaped like a clause id that does not parse as one`);
      }
    }
    const byId2 = specIdLines(kind, lines);
    for (const [id, matches] of byId2) {
      const dup = specDupOffenders(matches);
      if (dup) {
        for (const offender of dup.offenders) {
          at2(
            offender,
            dup.reason === "duplicate" ? `clause ${id} already declared at line ${pickedLine(matches)}` : `clause ${id} matches the declaration grammar on multiple lines with none carrying the bold-named form \u2014 ambiguous which is the declaration (first at line ${matches[0].line})`
          );
        }
      }
      const clash = opts.corpusRecords.find(
        (r) => path15.resolve(r.filePath) !== path15.resolve(opts.filePath) && kind.normalizeId(r.id) === id
      );
      if (clash) {
        at2(pickedLine(matches), `clause ${id} is also declared in ${path15.basename(clash.filePath)}:${clash.line ?? "-"}`);
      }
    }
    const fmEnd = frontmatterEnd2(lines);
    if (fmEnd !== null) {
      for (let i = 1; i < fmEnd - 1; i++) {
        const m = /^status:\s*(.*)$/.exec(lines[i]);
        if (!m) continue;
        const bad = statusTokenViolation(m[1].trim());
        if (bad) at2(i + 1, bad);
      }
    }
  }
  return findings;
}
function lintPillarCorpus(root, kind) {
  const corpusRecords = [...walkRecords(root, kind)];
  const findings = [];
  let documents = 0;
  for (const doc of walkDocuments(root, kind)) {
    documents++;
    if (doc.parseError) {
      findings.push({ filePath: doc.filePath, line: 1, message: `frontmatter does not parse: ${doc.parseError}` });
    }
    const raw = fs14.readFileSync(doc.filePath, "utf-8");
    findings.push(...lintPillarLines(kind, raw.split("\n"), { filePath: doc.filePath, corpusRecords }));
  }
  return { documents, records: corpusRecords.length, findings };
}
var GuardedEditError, PRRD_LOOSE_RE, SPEC_LOOSE_RE, PRRD_NEAR_MISS_STATIC_RE, SPEC_NEAR_MISS_STATIC_RE;
var init_edit_guard = __esm({
  "src/lib/pillar/edit-guard.ts"() {
    init_store();
    init_trdd_vocabulary();
    init_kinds();
    init_trdd_candidate();
    GuardedEditError = class extends Error {
      constructor(message) {
        super(message);
        this.name = "GuardedEditError";
      }
    };
    PRRD_LOOSE_RE = /^\s*-\s+\*\*\S/;
    SPEC_LOOSE_RE = /^`[^`]{1,32}`/;
    PRRD_NEAR_MISS_STATIC_RE = /^\s*-\s+\*\*[^*\n]*\d[^*\n]*\*\*/;
    SPEC_NEAR_MISS_STATIC_RE = /^`[A-Za-z0-9]{1,6}-[^`\n]*\d[^`\n]*`/;
  }
});

// src/lib/ecosystem-constants.ts
import { homedir } from "os";
import { join as join3 } from "path";
function getStateDir() {
  return join3(homedir(), STATE_DIR_NAME);
}
function statePath(...segments) {
  return join3(getStateDir(), ...segments);
}
var STATE_DIR_NAME, MARKETPLACE_REPO, ROLE_PLUGIN_MANAGER, ROLE_PLUGIN_COS, ROLE_PLUGIN_ARCHITECT, ROLE_PLUGIN_INTEGRATOR, ROLE_PLUGIN_ORCHESTRATOR, ROLE_PLUGIN_PROGRAMMER, ROLE_PLUGIN_MAINTAINER, ROLE_PLUGIN_AUTONOMOUS, ROLE_PLUGIN_ASSISTANT, ROLE_PLUGIN_MAIN_AGENTS, PLUGIN_COMPATIBLE_TITLES, MARKETPLACE_REPO_URL;
var init_ecosystem_constants = __esm({
  "src/lib/ecosystem-constants.ts"() {
    STATE_DIR_NAME = ".aimaestro";
    MARKETPLACE_REPO = "Emasoft/ai-maestro-plugins";
    ROLE_PLUGIN_MANAGER = "ai-maestro-assistant-manager-agent";
    ROLE_PLUGIN_COS = "ai-maestro-chief-of-staff";
    ROLE_PLUGIN_ARCHITECT = "ai-maestro-architect-agent";
    ROLE_PLUGIN_INTEGRATOR = "ai-maestro-integrator-agent";
    ROLE_PLUGIN_ORCHESTRATOR = "ai-maestro-orchestrator-agent";
    ROLE_PLUGIN_PROGRAMMER = "ai-maestro-programmer-agent";
    ROLE_PLUGIN_MAINTAINER = "ai-maestro-maintainer-agent";
    ROLE_PLUGIN_AUTONOMOUS = "ai-maestro-autonomous-agent";
    ROLE_PLUGIN_ASSISTANT = "ai-maestro-assistant-role-agent";
    ROLE_PLUGIN_MAIN_AGENTS = {
      [ROLE_PLUGIN_MANAGER]: "amama-assistant-manager-main-agent",
      [ROLE_PLUGIN_COS]: "ai-maestro-chief-of-staff-main-agent",
      [ROLE_PLUGIN_ARCHITECT]: "ai-maestro-architect-agent-main-agent",
      [ROLE_PLUGIN_INTEGRATOR]: "ai-maestro-integrator-agent-main-agent",
      [ROLE_PLUGIN_ORCHESTRATOR]: "ai-maestro-orchestrator-agent-main-agent",
      [ROLE_PLUGIN_PROGRAMMER]: "ai-maestro-programmer-agent-main-agent",
      [ROLE_PLUGIN_MAINTAINER]: "ai-maestro-maintainer-agent-main-agent",
      [ROLE_PLUGIN_AUTONOMOUS]: "ai-maestro-autonomous-agent-main-agent",
      [ROLE_PLUGIN_ASSISTANT]: "ai-maestro-assistant-role-agent-main-agent"
    };
    PLUGIN_COMPATIBLE_TITLES = {
      [ROLE_PLUGIN_MANAGER]: ["MANAGER"],
      [ROLE_PLUGIN_COS]: ["CHIEF-OF-STAFF"],
      [ROLE_PLUGIN_ARCHITECT]: ["ARCHITECT"],
      [ROLE_PLUGIN_ORCHESTRATOR]: ["ORCHESTRATOR"],
      [ROLE_PLUGIN_INTEGRATOR]: ["INTEGRATOR"],
      [ROLE_PLUGIN_PROGRAMMER]: ["MEMBER"],
      [ROLE_PLUGIN_MAINTAINER]: ["MAINTAINER"],
      [ROLE_PLUGIN_AUTONOMOUS]: ["AUTONOMOUS"],
      [ROLE_PLUGIN_ASSISTANT]: ["ASSISTANT"]
    };
    MARKETPLACE_REPO_URL = `https://github.com/${MARKETPLACE_REPO}`;
  }
});

// src/lib/pillar/environment.ts
var environment_exports = {};
__export(environment_exports, {
  resolvePillarEnvironment: () => resolvePillarEnvironment
});
import fs15 from "fs";
import path16 from "path";
function canonical(p) {
  try {
    return fs15.realpathSync.native(p);
  } catch {
    return path16.resolve(p);
  }
}
function isUnder(child, parent) {
  const c = canonical(child);
  const p = canonical(parent);
  return c === p || c.startsWith(p.endsWith(path16.sep) ? p : p + path16.sep);
}
function isPathologicalWorkdir(resolved) {
  return resolved === path16.parse(resolved).root || resolved === canonical(process.env.HOME ?? "~");
}
function resolvePillarEnvironment(cwd = process.cwd()) {
  const registryFile = statePath("agents", "registry.json");
  if (!fs15.existsSync(registryFile)) {
    return {
      mode: "standalone",
      reason: `no ai-maestro agent registry on this host (${registryFile})`
    };
  }
  let rows;
  try {
    const parsed = JSON.parse(fs15.readFileSync(registryFile, "utf-8"));
    if (!Array.isArray(parsed)) {
      return { mode: "standalone", reason: `agent registry is not an array (${registryFile})` };
    }
    rows = parsed;
  } catch (err) {
    return {
      mode: "standalone",
      reason: `agent registry unreadable, treating as a plain project (${err.message})`
    };
  }
  const resolvedCwd = canonical(cwd);
  const candidates = rows.filter((r) => !r.deletedAt && typeof r.workingDirectory === "string" && r.workingDirectory).map((r) => ({ name: String(r.name ?? "(unnamed)"), workdir: canonical(r.workingDirectory) })).filter((r) => !isPathologicalWorkdir(r.workdir)).filter((r) => isUnder(resolvedCwd, r.workdir)).sort((a, b) => b.workdir.length - a.workdir.length);
  const match = candidates[0];
  if (!match) {
    return {
      mode: "standalone",
      reason: `${resolvedCwd} is not the registered working directory of any live agent`
    };
  }
  return {
    mode: "agent",
    agentName: match.name,
    workdir: match.workdir,
    reason: `registered working directory of agent "${match.name}" (${match.workdir})`
  };
}
var init_environment = __esm({
  "src/lib/pillar/environment.ts"() {
    init_ecosystem_constants();
  }
});

// src/lib/pillar/cli.ts
var cli_exports = {};
__export(cli_exports, {
  UsageError: () => UsageError,
  fenceGated: () => fenceGated,
  fencedLineMask: () => fencedLineMask,
  noPrrdHint: () => noPrrdHint,
  palette: () => palette,
  parseEditFlags: () => parseEditFlags,
  runPillarCli: () => runPillarCli,
  runPillarEdit: () => runPillarEdit
});
import fs16 from "fs";
import os6 from "os";
import path17 from "path";
function palette(useColour) {
  const w = (code) => (s) => useColour ? `\x1B[${code}m${s}\x1B[0m` : s;
  return { b: w("1"), d: w("2"), r: w("31"), g: w("32"), y: w("33"), c: w("36") };
}
function parseEditFlags(argv2) {
  const edits = [];
  const rest2 = [];
  let current = null;
  const field = (flag) => flag === "--at-line" ? "line" : flag === "--expect" ? "expect" : flag === "--replace" ? "replace" : null;
  for (let i = 0; i < argv2.length; i++) {
    if (argv2[i] === "--allow-empty-replace") {
      if (!current || current.replace === void 0) {
        const where = current ? ` \u2014 edit #${edits.length} has no --replace yet` : " \u2014 no edit has started yet (it must follow an edit's --replace)";
        throw new UsageError(
          `--allow-empty-replace must follow the --replace of the edit it applies to (it opts in only that edit)${where}`
        );
      }
      if (current.allowEmptyReplace) {
        throw new UsageError(`--allow-empty-replace given twice for edit #${edits.length}`);
      }
      current.allowEmptyReplace = true;
      continue;
    }
    if (argv2[i] === "--expect-blank") {
      if (!current || current.line === void 0) {
        const where = current ? ` \u2014 edit #${edits.length} has no --at-line yet` : " \u2014 no edit has started yet (it must follow an edit's --at-line)";
        throw new UsageError(
          `--expect-blank must follow the --at-line of the edit it applies to (it names THAT edit's comparand)${where}`
        );
      }
      if (current.expectBlank) {
        throw new UsageError(`--expect-blank given twice for edit #${edits.length}`);
      }
      if (current.expect !== void 0) {
        throw new UsageError(expectBothMessage(edits.length));
      }
      current.expectBlank = true;
      continue;
    }
    const key = field(argv2[i]);
    if (!key) {
      rest2.push(argv2[i]);
      continue;
    }
    if (!current || key === "line" || current[key] !== void 0) {
      current = {};
      edits.push(current);
    }
    if (key === "expect" && current.expectBlank) {
      throw new UsageError(expectBothMessage(edits.length));
    }
    const value = argv2[++i];
    if (value === void 0) throw new UsageError(`${argv2[i - 1]} needs a value`);
    if (key === "line") {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 1) {
        throw new UsageError(`--at-line takes a positive integer, not ${JSON.stringify(value)}`);
      }
      current.line = n;
    } else {
      current[key] = value;
    }
  }
  return { edits, rest: rest2 };
}
function takeFlag(list, name) {
  const i = list.indexOf(name);
  if (i < 0) return [void 0, list];
  const value = list[i + 1];
  if (value === void 0) throw new UsageError(`${name} needs a value`);
  return [value, [...list.slice(0, i), ...list.slice(i + 2)]];
}
function noPrrdHint(missing, rule) {
  const scope = rule === "local-scope" || rule === "local-walk-up" ? "local" : "project";
  return `no PRRD yet (${missing} does not exist) \u2014 \`prrdgrep init --scope ${scope}\` creates an empty one (the design/ tree and a PRRD.md with no rules; scopes: project, local, user). Until then the project has no project rules.`;
}
function fencedLineMask(lines) {
  const mask = [];
  let open2 = null;
  for (const l of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l);
    if (open2 === null) {
      if (m && !(m[1][0] === "`" && m[2].includes("`"))) open2 = { ch: m[1][0], len: m[1].length };
      mask.push(open2 !== null);
      continue;
    }
    mask.push(true);
    if (m && m[1][0] === open2.ch && m[1].length >= open2.len && m[2].trim() === "") open2 = null;
  }
  return mask;
}
async function runPillarCli(kind, argv2) {
  makeStdioPipeSafe(`${kind.name}grep`);
  const C2 = palette(Boolean(process.stdout.isTTY) && !process.env.NO_COLOR);
  const tool = `${kind.name}grep`;
  if (argv2.length === 1 && argv2[0] === "--version") {
    console.log(versionLine());
    process.exit(0);
  }
  const die = (msg, code) => {
    console.error(`${tool}: ${msg}`);
    process.exit(code);
  };
  const dieRefused = (refused) => {
    for (const r of refused) console.error(`${tool}: ${r}`);
    process.exit(3);
  };
  try {
    let rest2 = argv2;
    let designDirVal2;
    let limitVal2;
    [designDirVal2, rest2] = takeFlag(rest2, "--design-dir");
    [limitVal2, rest2] = takeFlag(rest2, "--limit");
    let scopeVal;
    [scopeVal, rest2] = takeFlag(rest2, "--scope");
    const porcelainIdx2 = rest2.indexOf("--porcelain");
    const porcelain2 = porcelainIdx2 !== -1;
    if (porcelain2) rest2 = [...rest2.slice(0, porcelainIdx2), ...rest2.slice(porcelainIdx2 + 1)];
    const found2 = designDirVal2 ? { rule: "flag", designDir: "", boundary: null } : findDesignRoot();
    const designDir2 = path17.resolve(designDirVal2 ?? found2.designDir);
    if (found2.rule === "walk-up") {
      console.error(`${tool}: corpus ${designDir2} (found by walk-up from ${process.cwd()})`);
    }
    if (found2.rule === "local-walk-up") {
      console.error(`${tool}: corpus ${designDir2} (found by walk-up from ${process.cwd()}, bounded at ${found2.boundary})`);
    }
    const root = corpusRootFor(designDir2, kind);
    const limit2 = limitVal2 === void 0 ? 50 : Number(limitVal2);
    if (!Number.isInteger(limit2) || limit2 < 0) {
      throw new UsageError(`--limit takes a non-negative integer (0 = no limit), not ${JSON.stringify(limitVal2)}`);
    }
    const { edits: rawEdits, rest: withUser } = parseEditFlags(rest2);
    const userAuthority = withUser.includes("--user");
    const positional = withUser.filter((t) => t !== "--user");
    const cmd2 = positional[0] ?? "list";
    if (cmd2 !== "edit" && rawEdits.length > 0) {
      const present = [
        rawEdits.some((e) => e.line !== void 0) ? "--at-line" : null,
        rawEdits.some((e) => e.expect !== void 0) ? "--expect" : null,
        rawEdits.some((e) => e.replace !== void 0) ? "--replace" : null,
        rawEdits.some((e) => e.expectBlank) ? "--expect-blank" : null
      ].filter((f) => f !== null);
      throw new UsageError(`${present.join("/")} apply only to \`edit\` (got them on \`${cmd2}\`)`);
    }
    const arg = positional[1];
    const FIXED_ARITY = /* @__PURE__ */ new Map([["show", 1], ["edit", 1], ["list", 0], ["lint", 0], ["validate", 0], ["env", 0], ["init", 0]]);
    const arity = FIXED_ARITY.get(cmd2);
    if (arity !== void 0) {
      const extra = positional.slice(1).filter((t) => !t.startsWith("--")).slice(arity);
      if (extra.length > 0) throw new UsageError(`unrecognised argument(s) on \`${cmd2}\`: ${extra.join(" ")} \u2014 see \`${tool} help\``);
    }
    if (scopeVal !== void 0 && cmd2 !== "init") throw new UsageError(`--scope applies only to \`init\` (got it on \`${cmd2}\`)`);
    if (scopeVal !== void 0 && scopeVal !== "project" && scopeVal !== "local" && scopeVal !== "user") {
      throw new UsageError(`--scope takes project, local or user, not ${JSON.stringify(scopeVal)}`);
    }
    const scope = scopeVal ?? "project";
    if (cmd2 === "help" || cmd2 === "--help" || cmd2 === "-h") {
      printHelp(kind, C2);
      return process.exit(0);
    }
    if (cmd2 === "init") {
      if (kind.name !== "prrd") {
        return die(
          `${tool} has no \`init\`: a ${kind.label} corpus has no fixed document to create. \`prrdgrep init\` creates the whole design/ tree, this corpus folder included.`,
          2
        );
      }
      const unknownInit = positional.find((t) => t.startsWith("--"));
      if (unknownInit) throw new UsageError(`unknown option ${unknownInit} \u2014 see \`${tool} help\``);
      const home = os6.homedir();
      let initDesignDir;
      if (scope === "user") {
        if (designDirVal2) {
          throw new UsageError("--design-dir does not apply to --scope user (set PILLARS_USER_DESIGN_DIR to move the USER root)");
        }
        initDesignDir = userDesignRoot(process.env, home);
      } else if (designDirVal2) {
        initDesignDir = designDir2;
      } else if (found2.rule === "local-scope" || found2.rule === "local-walk-up") {
        return die(`init: ${process.cwd()} is inside .claude/local \u2014 run init from the project (or pass --design-dir <project>/design)`, 2);
      } else if (found2.rule === "not-found" && found2.boundary !== null) {
        initDesignDir = path17.join(found2.boundary, DESIGN_DIRNAME);
      } else {
        initDesignDir = designDir2;
      }
      const res = initPrrdScope(scope, initDesignDir, home);
      for (const s of res.steps) console.log(`${s.action.padEnd(26)} ${s.path}`);
      for (const w of res.warnings) console.error(C2.y(`${tool}: warning: ${w}`));
      console.log(
        C2.g(`${tool}: ${scope} PRRD ready at ${res.prrdPath}`) + C2.d(` \u2014 add a rule with \`${tool} add silver "<text>"${scope === "project" ? "" : ` --design-dir ${res.scopeDesignDir}`}\``)
      );
      return process.exit(0);
    }
    if (cmd2 === "env") {
      const { resolvePillarEnvironment: resolvePillarEnvironment2 } = await Promise.resolve().then(() => (init_environment(), environment_exports));
      const env = resolvePillarEnvironment2();
      console.log(`mode=${env.mode}`);
      if (env.mode === "agent") {
        console.log(`agent=${env.agentName}`);
        console.log(`workdir=${env.workdir}`);
      }
      console.log(`reason=${env.reason}`);
      console.log(`corpus=${root}`);
      console.log(`corpus_rule=${found2.rule}`);
      return process.exit(0);
    }
    const unknown = positional.find((t) => t.startsWith("--"));
    if (unknown) throw new UsageError(`unknown option ${unknown} \u2014 see \`${tool} help\``);
    if (found2.rule === "not-found" && !fs16.existsSync(root)) {
      console.error(`${tool}: no design/ found from ${process.cwd()} up to git toplevel ${found2.boundary}`);
    }
    if (found2.rule === "local-scope") {
      console.error(`${tool}: start ${process.cwd()} is under .claude/local (LOCAL scope); no walk-up to the project design/`);
    }
    if (found2.rule === "local-scope" && found2.boundary === null && (cmd2 === "edit" || cmd2 === "add")) {
      process.exit(2);
    }
    if (kind.name === "prrd" && !fs16.existsSync(root)) return die(noPrrdHint(root, found2.rule), 2);
    assertCorpusRoot(root, kind);
    switch (cmd2) {
      case "edit":
        return await runPillarEdit(kind, root, arg, rawEdits, C2, tool, { userAuthority });
      // TRDD-BL0W6LGY — the post-write half of the guard: the same predicate set
      // (lib/pillar/edit-guard), run over the corpus at rest. `validate` is an
      // alias so the three pillar tools share a verb name with trddgrep.
      case "lint":
      case "validate": {
        const { documents, records, findings } = lintPillarCorpus(root, kind);
        if (documents === 0) {
          if (kind.name === "prrd") return die(noPrrdHint(path17.join(root, PRRD_DOCUMENT_NAME), found2.rule), 2);
          return die(`no ${kind.label} documents under ${root} \u2014 nothing was linted`, 2);
        }
        for (const f of findings) {
          const where = `${path17.relative(root, f.filePath) || path17.basename(f.filePath)}:${f.line}`;
          console.log(`${C2.r("ERROR")} ${C2.d(where.padEnd(28))} ${f.message}`);
        }
        if (findings.length) {
          console.error(`${tool}: ${findings.length} finding(s) across ${documents} document(s)`);
          return process.exit(1);
        }
        console.log(C2.g(`${tool}: ${documents} document(s), ${records} record(s) \u2014 clean`));
        return process.exit(0);
      }
      // ---- ADD a rule. The verb the measured workaround makes necessary (TRDD-I8UC56GZ).
      //
      // (Since TRDD-QC1CPVQ5 `edit` refuses any line break, so `add` is the ONLY create path.)
      // A PRRD rule CAN be appended with `edit` today, but only by anchoring on a NON-RULE
      // line: anchoring on the last rule — the obvious choice — is REFUSED, because
      // replacing a rule line with itself-plus-a-new-rule reads to the gate as that rule's
      // TEXT changing without a version bump. Measured. So the workaround exists, is
      // proxy-shaped, and its most natural form is a trap.
      //
      // PRRD ONLY, and specgrep is not missing anything: a SPEC clause id encodes a FAMILY
      // the author chooses (`3P-KAN-06`), so there is no next id to mint — and appending a
      // clause off a CLAUSE anchor was measured to SUCCEED there, because SPEC's guard is
      // clause-id stability and it has no version-bump clause. The trap is PRRD's alone.
      case "add": {
        if (kind.name !== "prrd") {
          return die(
            `${tool} has no \`add\`: a ${kind.label} id encodes a family the author chooses, so there is no next id to mint. Append with \`${tool} edit <id> --at-line N --expect <line> --replace <line + the new one>\``,
            2
          );
        }
        const tier = positional[1];
        const text = positional.slice(2).join(" ").trim();
        if (tier !== "golden" && tier !== "silver") {
          throw new UsageError(`add needs a tier \u2014 \`${tool} add golden|silver "<rule text>"\``);
        }
        if (!text) throw new UsageError(`add needs the rule text \u2014 \`${tool} add ${tier} "<rule text>"\``);
        if (/[\r\n\u0000-\u001f]/.test(text)) {
          return die("the rule text must be ONE line \u2014 the PRRD is a flat bullet list and a newline would split the rule in two", 2);
        }
        if (tier === "golden" && !userAuthority) {
          return die(
            "golden rules are USER-only \u2014 not even the MANAGER may add one. Re-run with `--user` if you ARE the user at the keyboard; an agent files a proposal instead.",
            2
          );
        }
        const docPath = path17.join(root, PRRD_DOCUMENT_NAME);
        if (!fs16.existsSync(docPath)) return die(noPrrdHint(docPath, found2.rule), 2);
        if (kind.source.mode !== "per-line") return die(`${kind.label} is not a per-line pillar`, 2);
        const { declarationRe, idFromMatch } = kind.source;
        const isTierHeading = (lines, fenced, i, re) => !fenced[i] && /^##\s/.test(lines[i]) && re.test(lines[i]);
        const wanted = tier === "golden" ? /GOLDEN/i : /SILVER/i;
        let newId = "";
        let newLine = "";
        let newLineNo = 0;
        const result = await insertLines(
          docPath,
          // Planned on the bytes read INSIDE the lock, so the number and the place cannot go stale.
          (lines) => {
            let maxNumber = 0;
            for (const l of lines) {
              const m = declarationRe.exec(l);
              if (m) maxNumber = Math.max(maxNumber, Number(idFromMatch(m).slice(1).split(".")[0]));
            }
            newId = `${tier === "golden" ? "G" : "S"}${maxNumber + 1}.1`;
            newLine = `- **${newId}** \u2014 ${text}`;
            const fenced = fencedLineMask(lines);
            const blankBefore = (at2) => at2 > 0 && lines[at2 - 1].trim() !== "" ? [""] : [];
            const place = (index, block) => {
              newLineNo = index + block.indexOf(newLine) + 1;
              return { index, lines: block };
            };
            const findHeading = (re) => lines.findIndex((_, i) => isTierHeading(lines, fenced, i, re));
            const headingIdx = findHeading(wanted);
            if (headingIdx < 0) {
              const silverIdx = tier === "golden" ? findHeading(/SILVER/i) : -1;
              if (silverIdx >= 0) return place(silverIdx, [...blankBefore(silverIdx), PRRD_TIER_HEADING.golden, "", newLine, ""]);
              return place(lines.length, [...blankBefore(lines.length), PRRD_TIER_HEADING[tier], "", newLine]);
            }
            let sectionEnd = lines.length;
            for (let i = headingIdx + 1; i < lines.length; i++) {
              if (fenced[i]) continue;
              if (/^---\s*$/.test(lines[i]) || /^##\s/.test(lines[i])) {
                sectionEnd = i;
                break;
              }
            }
            let end = sectionEnd;
            while (end > headingIdx + 1 && lines[end - 1].trim() === "") end--;
            const lead = /^\s*-\s|^\s+\S/.test(lines[end - 1]) ? [] : blankBefore(end);
            const trail = end < lines.length && lines[end].trim() !== "" ? [""] : [];
            return place(end, [...lead, newLine, ...trail]);
          },
          {
            lockKey: documentLockKeyFor(root, kind, { id: "", filePath: docPath }),
            // TRDD-7UVVT1Q8 S2: add had NO fence check — it wrote a rule into a ---js PRRD and exited 0. Judged on
            // the lines read inside the lock, like the grammar gate it wraps.
            preWriteCheck: fenceGated(docPath, pillarPreWriteCheck(kind, {
              filePath: docPath,
              corpusRecords: [...walkRecords(root, kind)],
              userAuthority
            }))
          }
        );
        console.log(C2.g(`added ${C2.b(newId)} to the ${tier.toUpperCase()} section of ${path17.relative(root, result.path) || path17.basename(result.path)} (line ${newLineNo})`));
        console.log(C2.d(`  ${newLine}`));
        return process.exit(0);
      }
      case "show": {
        if (!arg) throw new UsageError(`show needs an id \u2014 try \`${tool} list\``);
        const rec = findRecord(root, kind, arg);
        if (!rec) return die(`no ${kind.label} record ${JSON.stringify(arg)} under ${root}`, 1);
        if (isFenceRefusal(rec.parseError)) return die(rec.parseError, 2);
        if (porcelain2) {
          console.log(porcelainLine(rec));
        } else {
          printRecord(rec, root, C2);
        }
        return process.exit(0);
      }
      // TRDD-7UVVT1Q8 S1, S14 — list and search serve EVERY readable record, then name each refused (language-fenced)
      // file on stderr and exit 3 (partial answer) if there was ANY: a partial answer never exits 0. The refusal outranks
      // the exit-1 "nothing here": a corpus whose only document was refused did not answer, so that is 3 with empty stdout.
      case "list": {
        const { records: all, refused } = readableRecords(root, kind);
        if (all.length) printRecords(all, limit2, root, C2, tool, porcelain2);
        if (refused.length) return dieRefused(refused);
        if (all.length === 0) return die(`no ${kind.label} records under ${root}`, 1);
        return process.exit(0);
      }
      default: {
        const pattern = positional.join(" ");
        const { records, refused } = readableRecords(root, kind);
        const hits = search(records, pattern, kind);
        if (hits.length) printRecords(hits, limit2, root, C2, tool, porcelain2);
        if (refused.length) return dieRefused(refused);
        if (hits.length === 0) {
          return die(`no ${kind.label} record matches ${JSON.stringify(pattern)}`, 1);
        }
        return process.exit(0);
      }
    }
  } catch (err) {
    if (err instanceof StaleDocumentError) {
      console.error(`STALE ${tool}: ${err.message}`);
      process.exit(2);
    }
    if (err instanceof GuardedEditError) {
      console.error(`BLOCKED ${tool}: ${err.message}`);
      process.exit(2);
    }
    console.error(`${tool}: could not run \u2014 ${err?.message ?? err}`);
    if (process.env.TRDD_DEBUG) console.error(err?.stack ?? "");
    process.exit(2);
  }
}
async function runPillarEdit(kind, root, id, rawEdits, C2, tool, opts = {}) {
  if (!id) throw new UsageError(`edit needs an id \u2014 \`${tool} edit <id> --expect X --replace Y\``);
  if (rawEdits.length === 0) {
    throw new UsageError(`edit needs at least one --expect/--replace pair (see \`${tool} help\`)`);
  }
  rawEdits.forEach((e, i) => {
    if (e.expect !== void 0 && e.expectBlank) throw new UsageError(expectBothMessage(i + 1));
  });
  if (kind.name === "prrd") {
    rawEdits.forEach((e, i) => {
      for (const [flag, value] of [["--expect", e.expect], ["--replace", e.replace]]) {
        if (value !== void 0 && /[\r\n]/.test(value)) {
          throw new GuardedEditError(
            `edit #${i + 1}: ${flag} contains a line break \u2014 \`edit\` changes ONE line and never creates one. To create a rule use \`${tool} add golden|silver "<text>"\`.`
          );
        }
      }
    });
  }
  const rec = findRecord(root, kind, id);
  if (!rec) {
    console.error(`${tool}: no ${kind.label} record ${JSON.stringify(id)} under ${root}`);
    return process.exit(1);
  }
  if (isFenceRefusal(rec.parseError)) {
    console.error(`${tool}: ${rec.parseError}`);
    return process.exit(2);
  }
  const edits = rawEdits.map((e, i) => {
    const line = e.line ?? rec.line ?? void 0;
    if (line === void 0) {
      throw new UsageError(`edit #${i + 1} needs --at-line (a ${kind.label} record spans the whole document)`);
    }
    if (e.expect === void 0 && !e.expectBlank) {
      throw new UsageError(
        `edit #${i + 1} is missing --expect (or --expect-blank, for a line that carries no content)`
      );
    }
    if (e.replace === void 0) throw new UsageError(`edit #${i + 1} is missing --replace`);
    if (e.expectBlank) {
      if (e.replace !== "") {
        throw new UsageError(
          `edit #${i + 1} uses --expect-blank, which only DELETES a line; it cannot replace it. To REPLACE a line, read it and pass its text as --expect.`
        );
      }
      if (!e.allowEmptyReplace) {
        throw new UsageError(
          `edit #${i + 1} uses --expect-blank with an empty --replace, which DELETES the line. An empty value is what a failed command substitution produces, so it is refused unless you pass --allow-empty-replace on that edit`
        );
      }
      return { line, expect: "", replace: "", expectBlank: true };
    }
    if (e.replace.length === 0 && !e.allowEmptyReplace) {
      throw new UsageError(
        `edit #${i + 1} has an empty --replace, which deletes the matched text. An empty value is what a failed command substitution produces, so it is refused unless you pass --allow-empty-replace on that edit`
      );
    }
    return { line, expect: e.expect, replace: e.replace };
  });
  const result = await replaceAtLines(rec.filePath, edits, {
    lockKey: documentLockKeyFor(root, kind, rec),
    deriveEdits: opts.deriveEdits,
    // TRDD-2R34M8FA — the grammar gate, judged inside the lock on the exact bytes
    // that would land (rule-id grammar, tier-wide number uniqueness, forward-only
    // versions, stable clause ids, status: legality). A refusal exits 2 as
    // `BLOCKED`, which — unlike `STALE` — does NOT mean re-read and retry: the
    // edit itself is illegal and will refuse identically on every retry.
    // TRDD-7UVVT1Q8 S2: the fence gate runs inside the lock too, so a file swapped to ---js after the check above, or
    // an edit that would itself turn line 1 into a language fence, is BLOCKED with the bytes unchanged.
    preWriteCheck: fenceGated(rec.filePath, pillarPreWriteCheck(kind, {
      filePath: rec.filePath,
      corpusRecords: [...walkRecords(root, kind)],
      // --user reaches the golden check (TRDD-QC1CPVQ5): edit used to modify a GOLDEN rule unasked.
      userAuthority: opts.userAuthority === true
    }))
  });
  console.log(C2.g(`edited ${path17.relative(root, result.path) || path17.basename(result.path)}`));
  console.log(result.diff);
  return process.exit(0);
}
function fenceGated(filePath, check) {
  return (ctx) => {
    let onDisk = "";
    try {
      onDisk = fs16.readFileSync(filePath, "utf8");
    } catch (err) {
      if (err?.code !== "ENOENT") throw err;
    }
    for (const first of [onDisk, ctx.prevLines[0], ctx.nextLines[0]]) {
      try {
        refuseLanguageFence(first ?? "", filePath);
      } catch (err) {
        throw new GuardedEditError(err.message);
      }
    }
    check(ctx);
  };
}
function readableRecords(root, kind) {
  const records = [];
  const refused = [];
  for (const doc of walkDocuments(root, kind)) {
    if (isFenceRefusal(doc.parseError)) refused.push(doc.parseError);
    else records.push(...recordsOf(doc, kind));
  }
  return { records, refused };
}
function search(all, pattern, kind) {
  if (!pattern) return all;
  const needle = pattern.toLowerCase();
  const wantId = kind.normalizeId(pattern);
  const scored = [];
  for (const rec of all) {
    const id = kind.normalizeId(rec.id);
    let score = 0;
    if (id === wantId) score = 3;
    else if (id.includes(wantId) && wantId) score = 2;
    else if (rec.text.toLowerCase().includes(needle)) score = 1;
    if (score) scored.push({ rec, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.rec);
}
function porcelainLine(rec) {
  return [rec.filePath, rec.id, rec.line ?? "", rec.zone].join("	");
}
function printRecords(recs, limit2, root, C2, tool, porcelain2 = false) {
  const shown = limit2 === 0 ? recs : recs.slice(0, limit2);
  for (const rec of shown) {
    if (porcelain2) {
      console.log(porcelainLine(rec));
      continue;
    }
    const where = `${path17.relative(root, rec.filePath) || path17.basename(rec.filePath)}:${rec.line ?? "-"}`;
    console.log(`${C2.c(rec.id.padEnd(10))} ${C2.d(where.padEnd(28))} ${rec.text.trim()}`);
  }
  if (limit2 > 0 && recs.length > limit2) {
    const note = `  \u2026 +${recs.length - limit2} more not shown (${tool} --limit 0)`;
    if (porcelain2) console.error(note);
    else console.log(C2.y(`  \u2026 +${recs.length - limit2} more not shown`) + C2.d(` (${tool} --limit 0)`));
  }
}
function printRecord(rec, root, C2) {
  console.log(C2.b(rec.id));
  console.log(C2.d(`${path17.relative(root, rec.filePath) || path17.basename(rec.filePath)}:${rec.line ?? "-"}`));
  console.log("");
  console.log(rec.text);
}
function printHelp(kind, C2) {
  const t = `${kind.name}grep`;
  console.log(`
${C2.b(t)} \u2014 query and EDIT the ${kind.label} corpus (offline; no server)

  ${C2.y("MANDATORY \u2014 ai-maestro PRRD G12.1 (GOLDEN; the ai-maestro rule, not a rule of this project).")}
  Every write to a ${kind.label} goes through this
  tool. Hand edits (an editor, sed, a heredoc, a redirection) are forbidden \u2014 they
  bypass the document lock, the staleness guard and the pre-write field gate. If a
  verb you need is MISSING, FILE that as a TRDD; do not work around it. The sibling
  tools are trddgrep, prrdgrep and specgrep.

  ${C2.c(`${t}`)}                      every ${kind.label} record
  ${C2.c(`${t} show <id>`)}            one record, with where it lives
  ${C2.c(`${t} <pattern>`)}            ranked search over id and text

  ${C2.c("--porcelain")}           machine-readable: one record per line, TAB-separated
      fields, in this order (additive-only contract): path (absolute) \xB7 id \xB7
      line (empty when per-document) \xB7 zone. No prose on stdout; a capped
      listing says so on stderr. Exit codes: 0 match \xB7 1 none \xB7 2 could-not-run \xB7
      3 partial answer.
      A document whose frontmatter fence names a language (---js and kin) is never
      served: list and search print every OTHER record, name each refused file on
      stderr, and exit 3 \u2014 a partial answer never exits 0 (every document refused:
      empty stdout, exit 3). show and edit refuse such a file outright (exit 2). The
      tools never edit a language-fenced file, so it can only be fixed BY HAND: turn
      its opening fence into a bare --- holding YAML.

  ${C2.c(`${t} edit <id> --expect X --replace Y`)}
  ${C2.c(`${t} edit <id> --at-line N --expect X --replace Y`)}
      AT LINE N, REPLACE X WITH Y \u2014 under the document's lock. If X is not at
      line N the document changed since you read it and the edit is BLOCKED.
      Omit --at-line to target the record's own declaration line.
      Repeat the triple for a batch; a batch is ALL-OR-NOTHING.
      An empty --replace is refused (a failed $(...) yields one); to delete the matched text
      on purpose, put --allow-empty-replace after THAT edit's --replace (before the next edit
      opens). It takes no value.
      A BLANK line has no text to match, so --expect cannot name it; --expect-blank
      names that comparand instead (the line must carry NO CONTENT) and DELETES the
      line, leaving the document shorter rather than leaving an empty line behind.
      It takes no value, follows THAT edit's --at-line, and needs --allow-empty-replace
      on the same edit.
${kind.name === "prrd" ? `
  ${C2.c(`${t} init [--scope project|local|user]`)}
      CREATE an empty PRRD where none exists \u2014 run it FIRST in a project with no
      PRRD.md or no design/ folder at all. Creates the scope's design/ tree
      (requirements, specs, proposals, tasks, archived) and requirements/PRRD.md with
      NO rules, only the GOLDEN and SILVER headings add writes under. Until a rule
      is added the project has no project rules; init needs no --user (it adds none).
      project (default): <git toplevel>/design \xB7 local: <project>/.claude/local/design
      (also makes sure .claude/local/ is gitignored) \xB7 user: ~/.claude/3-pillars/design
      (both levels created as needed), or design/ under PILLARS_USER_DESIGN_DIR's parent
      (refused when that parent is absent). Prints the project-id it derived from the
      folder name. Never overwrites: what exists is kept
      byte-identical and reported; a re-run exits 0.
  ${C2.c(`${t} add golden|silver "<text>" [--user]`)}
      CREATE a new rule \u2014 the only way to add one (edit changes ONE existing line and
      refuses a --expect/--replace carrying a line break). Number = max+1 over BOTH
      tiers (numbers are never reused), version .1, placed at the end of the tier's
      section (before its --- or next ## heading, or at end of file); a missing tier
      heading is created. GOLDEN is USER-only: add golden needs --user, and so does
      every edit, promote (S->G) or demote (G->S) that touches a golden rule. To CHANGE
      a rule, edit it and bump its version (S9.1 -> S9.2); never fold a new rule into it.
` : ""}

  ${C2.c(`${t} lint`)}                 grammar + uniqueness over the whole corpus
      (alias: validate) \u2014 the same predicates the edit gate enforces pre-write.
      0 clean \xB7 1 findings \xB7 2 could not run (an EMPTY corpus is a 2, not a clean).

  ${C2.c(`${t} env`)}                  which corpus this is, and why
  ${C2.d("  --design-dir <p>       point at another project")}
  ${C2.d("  --limit N              cap list/search output (0 = no limit)")}
  ${C2.c(`${t} --version`)}            prints 3-pillars-tasks-management <version>; it must be the only
  ${C2.d("  argument: next to any other it is an unknown option (exit 2)")}

${C2.d("exit: 0 answered \xB7 1 nothing matched \xB7 2 could not run (a stale edit prints STALE \u2014")}
${C2.d("      re-read and retry; an illegal edit prints BLOCKED \u2014 retrying refuses identically) \xB7")}
${C2.d("      3 partial answer: list/search printed every readable record and named each refused file")}
${C2.d("      on stderr (all of them refused: empty stdout, still 3)")}
`);
}
var expectBothMessage, UsageError;
var init_cli = __esm({
  "src/lib/pillar/cli.ts"() {
    init_kinds();
    init_design_root();
    init_user_design_root();
    init_prrd_init();
    init_store();
    init_gray_matter_nocache();
    init_edit();
    init_edit_guard();
    init_plugin_version();
    init_stdio();
    expectBothMessage = (n) => `edit #${n} has both --expect and --expect-blank \u2014 they are rival comparands for one line (--expect-blank would win and skip the --expect compare-and-swap); pass exactly one`;
    UsageError = class extends Error {
    };
  }
});

// src/lib/session-secret.ts
import { createHash, randomBytes, timingSafeEqual } from "crypto";
function validateSessionSecret(secret, storedHash) {
  if (!secret || !storedHash) return false;
  if (!secret.startsWith(TOKEN_PREFIX)) return false;
  const computedHash = hashSecret(secret);
  const a = Buffer.from(computedHash);
  const b = Buffer.from(storedHash);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
function hashSecret(secret) {
  return "sha256:" + createHash("sha256").update(secret).digest("hex");
}
var TOKEN_PREFIX;
var init_session_secret = __esm({
  "src/lib/session-secret.ts"() {
    TOKEN_PREFIX = "mst_";
  }
});

// src/lib/trdd-identity.ts
var trdd_identity_exports = {};
__export(trdd_identity_exports, {
  mainAgentProjectMismatch: () => mainAgentProjectMismatch,
  resolveCliIdentity: () => resolveCliIdentity
});
import fs17 from "fs";
function readRegistry2(file) {
  if (!fs17.existsSync(file)) return { state: "absent" };
  try {
    const parsed = JSON.parse(fs17.readFileSync(file, "utf-8"));
    return Array.isArray(parsed) ? { state: "rows", rows: parsed } : { state: "unreadable" };
  } catch {
    return { state: "unreadable" };
  }
}
function mainAgentProjectMismatch(value, projectId) {
  const id = parseTrddIdentity(value);
  if (!id || id.kind !== "main-agent" || !projectId || id.projectId === projectId) return null;
  return `\`${value}\` names project "${id.projectId}", but this corpus's PRRD project-id is "${projectId}" \u2014 use \`main-agent@${projectId}\``;
}
function resolveAidAgent(secret, rows) {
  for (const row of rows) {
    if (row.deletedAt) continue;
    const hash = row.metadata?.sessionSecretHash;
    if (typeof hash !== "string" || !validateSessionSecret(secret, hash)) continue;
    const parsed = typeof row.id === "string" && typeof row.name === "string" ? parseTrddIdentity(`${row.name}#${row.id}`) : null;
    if (parsed) return formatTrddIdentity(parsed);
  }
  return null;
}
function aidUnresolvedReason(registry) {
  const harnessHere = registry.state === "unreadable" || registry.state === "rows" && registry.rows.length > 0;
  if (!harnessHere) return "there is no agent registry on this machine (absent or empty) to resolve it";
  return registry.state === "unreadable" ? "the agent registry could not be read to resolve it" : "it does not resolve to a registered agent (stale or invalid token)";
}
function aidUnresolvedError(registry, flag) {
  const harnessHere = registry.state === "unreadable" || registry.state === "rows" && registry.rows.length > 0;
  if (!harnessHere) {
    return `AID_AUTH is set, but there is no agent registry on this machine (absent or empty) to resolve it \u2014 refusing to guess who is writing (a default here could record a harness agent under someone else's name). Pass ${flag} (${TRDD_IDENTITY_FORMS}); a project's main session passes \`${flag} main-agent@<project-id>\`.`;
  }
  const why = registry.state === "unreadable" ? "AID_AUTH is set, but the agent registry could not be read to resolve it" : "AID_AUTH is set but does not resolve to a registered agent (stale or invalid token)";
  return `${why}, on a machine that hosts the ai-maestro harness \u2014 refusing to guess who is writing (a default here could record a harness agent under someone else's name). Pass ${flag} (${TRDD_IDENTITY_FORMS}); a project's main session passes \`${flag} main-agent@<project-id>\`.`;
}
function resolveCliIdentity(opts) {
  const env = opts.env ?? process.env;
  const registry = readRegistry2(opts.registryFile ?? statePath("agents", "registry.json"));
  const secret = env.AID_AUTH;
  const resolvedAid = secret && registry.state === "rows" ? resolveAidAgent(secret, registry.rows) : null;
  if (opts.explicit !== void 0) {
    if (secret && !resolvedAid) {
      return {
        ok: false,
        error: `${opts.flag} was given, but AID_AUTH is set and ${aidUnresolvedReason(registry)} \u2014 unset AID_AUTH, or omit ${opts.flag}, to proceed (ai-maestro#168)`
      };
    }
    const parsed = parseTrddIdentity(opts.explicit);
    if (!parsed) {
      return {
        ok: false,
        error: `${opts.flag} ${JSON.stringify(opts.explicit)} is not an identity \u2014 use ${TRDD_IDENTITY_FORMS} (ai-maestro#168)`
      };
    }
    const mismatch = mainAgentProjectMismatch(opts.explicit, opts.projectId);
    if (mismatch) return { ok: false, error: `${opts.flag} ${mismatch}` };
    const identity = formatTrddIdentity(parsed);
    if (resolvedAid && resolvedAid !== identity) {
      return {
        ok: false,
        error: `${opts.flag} ${JSON.stringify(opts.explicit)} does not match the agent AID_AUTH verifies as \`${resolvedAid}\` \u2014 an authenticated agent may not claim a different identity via ${opts.flag}; omit ${opts.flag} \u2014 AID_AUTH already identifies you as \`${resolvedAid}\` (ai-maestro#168)`
      };
    }
    return { ok: true, identity, source: resolvedAid ? "aid" : "flag" };
  }
  if (resolvedAid) return { ok: true, identity: resolvedAid, source: "aid" };
  const harnessHere = registry.state === "unreadable" || registry.state === "rows" && registry.rows.length > 0;
  if (!harnessHere && !secret) {
    if (!opts.projectId) {
      return {
        ok: false,
        error: `no ${opts.flag} given and this corpus has no project-id in its PRRD to derive \`main-agent@<project-id>\` from \u2014 pass ${opts.flag} (${TRDD_IDENTITY_FORMS})`
      };
    }
    return { ok: true, identity: `main-agent@${opts.projectId}`, source: "default" };
  }
  if (!harnessHere) {
    return { ok: false, error: aidUnresolvedError(registry, opts.flag) };
  }
  if (secret) return { ok: false, error: aidUnresolvedError(registry, opts.flag) };
  return {
    ok: false,
    error: `no ${opts.flag} given and no AID_AUTH set, on a machine that hosts the ai-maestro harness \u2014 refusing to guess who is writing (a default here could record a harness agent under someone else's name). Pass ${opts.flag} (${TRDD_IDENTITY_FORMS}); a project's main session passes \`${opts.flag} main-agent@<project-id>\`.`
  };
}
var init_trdd_identity = __esm({
  "src/lib/trdd-identity.ts"() {
    init_ecosystem_constants();
    init_session_secret();
    init_trdd_vocabulary();
  }
});

// src/lib/trdd-create.ts
var trdd_create_exports = {};
__export(trdd_create_exports, {
  collisionRoots: () => collisionRoots,
  createTrdd: () => createTrdd,
  idTaken: () => idTaken,
  mintTrddId: () => mintTrddId,
  readProjectId: () => readProjectId
});
import { randomBytes as randomBytes2 } from "crypto";
import fs18 from "fs";
import path18 from "path";
import os7 from "os";
function mintTrddId() {
  const bytes = randomBytes2(8);
  let id = "";
  for (let i = 0; i < 8; i++) id += ID_ALPHABET[bytes[i] % 36];
  return id;
}
function collisionRoots(projectDesignDir) {
  const home = os7.homedir();
  const slug = path18.resolve(projectDesignDir, "..").replace(/[^a-zA-Z0-9]/g, "-");
  const roots = [
    projectDesignDir,
    path18.join(home, ".claude", "projects", slug, "design"),
    userDesignRoot()
  ];
  return roots.filter((r) => fs18.existsSync(r));
}
function idTaken(id, roots) {
  const needle = id.toUpperCase();
  for (const root of roots) {
    for (const zone of TRDD_ZONES) {
      const dir = path18.join(root, zone);
      let entries;
      try {
        entries = fs18.readdirSync(dir);
      } catch (err) {
        if (err.code === "ENOENT") continue;
        throw err;
      }
      if (entries.some((f) => f.toUpperCase().includes(needle))) return true;
    }
  }
  return false;
}
function readProjectId(designDir2) {
  const prrd = path18.join(designDir2, "requirements", "PRRD.md");
  let text;
  try {
    text = fs18.readFileSync(prrd, "utf8");
  } catch {
    return { why: `no project-id: ${prrd} is unreadable or absent` };
  }
  const bom = String.fromCharCode(65279);
  while (text.startsWith(bom)) text = text.slice(bom.length);
  const open2 = /^---[ \t]*\r?\n/.exec(text);
  if (!open2) return { why: `no project-id: ${prrd} has no frontmatter` };
  const body = text.slice(open2[0].length);
  const close = /^---[ \t]*$/m.exec(body);
  if (!close) return { why: `no project-id: ${prrd} frontmatter is unterminated` };
  const fm = body.slice(0, close.index);
  const all = [...fm.matchAll(/^project-id:[ \t]*(.*)$/gm)];
  if (all.length === 0) return { why: `no project-id: ${prrd} carries no project-id field` };
  if (all.length > 1) {
    return { why: `no project-id: ${prrd} carries ${all.length} project-id lines \u2014 ambiguous, so none is used` };
  }
  const raw = all[0][1].replace(/[ \t]+#.*$/, "").trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(raw)) {
    return { why: `no project-id: ${prrd} has project-id but its value is unparseable (${JSON.stringify(raw.slice(0, 40))})` };
  }
  return { id: raw };
}
function createTrdd(designDir2, opts) {
  const title = (opts.title ?? "").trim();
  if (!title) throw new Error("title required");
  if (title.includes(":")) throw new Error("title must not contain a colon (grep-first frontmatter rule)");
  if (/[\r\n\u0000-\u001f]/.test(title)) throw new Error("title must be one line");
  const author = (opts.author ?? "").trim();
  if (!parseTrddIdentity(author)) throw new Error(`author must be an identity \u2014 ${TRDD_IDENTITY_FORMS} (got "${author.slice(0, 40)}")`);
  const idShape = /^[A-Za-z0-9]{8}$/;
  for (const [field, val] of [["parent", opts.parent ? [opts.parent] : []], ["npt", opts.npt ?? []], ["eht", opts.eht ?? []]]) {
    for (const v of val) {
      if (!idShape.test(v)) throw new Error(`${field} entries must be 8-char base36 TRDD ids (got "${String(v).slice(0, 40)}")`);
    }
  }
  if (!TASK_TYPES.has(opts.taskType)) throw new Error(`task-type must be one of: ${[...TASK_TYPES].join(", ")}`);
  if (opts.derivedKind !== void 0) {
    if (!opts.parent) throw new Error("derivedKind requires parent to be set");
    if (opts.derivedKind !== "npt" && opts.derivedKind !== "eht") {
      throw new Error(`derivedKind must be "npt" or "eht" (got "${String(opts.derivedKind).slice(0, 40)}")`);
    }
  }
  const minApproval = opts.minApproval ?? "none";
  if (!Object.hasOwn(AUTHORITY_RANK, minApproval)) throw new Error(`min-approval-requirement must be one of: ${Object.keys(AUTHORITY_RANK).join(", ")}`);
  if (!Object.hasOwn(AUTHORITY_RANK, opts.authorAuthority)) throw new Error(`unknown author authority "${opts.authorAuthority}"`);
  const authorRank = AUTHORITY_RANK[opts.authorAuthority];
  const isMandate = authorRank >= AUTHORITY_RANK[minApproval];
  const zone = isMandate ? "tasks" : "proposals";
  const column = isMandate ? opts.column ?? "backburner" : "proposal";
  if (isMandate && !VALID_COLUMNS.includes(column)) {
    throw new Error(`invalid starting column "${column}"`);
  }
  if (isMandate) {
    const wantZone = expectedZone(column, {});
    if (wantZone !== null && wantZone !== zone) {
      throw new Error(`column "${column}" belongs in zone "${wantZone}", not "${zone}"`);
    }
  }
  const roots = collisionRoots(designDir2);
  const mint = opts.mint ?? mintTrddId;
  let id = "";
  for (let i = 0; i < 10; i++) {
    const candidate = mint();
    if (!idTaken(candidate, roots)) {
      id = candidate;
      break;
    }
  }
  if (!id) throw new Error("could not mint a collision-free id in 10 tries \u2014 check the RNG");
  const { iso, stamp } = isoNow();
  const slugPart = trddSlugFromTitle(title);
  const dir = path18.join(designDir2, zone);
  fs18.mkdirSync(dir, { recursive: true });
  const file = path18.join(dir, `TRDD-${stamp}-${id}-${slugPart}.md`);
  const lines = [
    "---",
    `trdd-id: ${id}`,
    `title: ${title}`,
    `column: ${column}`,
    // status: proposed|tasked — the 3-stage life-stage field (owner ruling, TRDD-MQE5D28T).
    // `createTrdd` only ever mints into 'proposals' or 'tasks' (never 'archived'), so
    // `statusForZone(zone)` is always one of those two values here.
    `status: ${statusForZone(zone)}`,
    `created: ${iso}`,
    `updated: ${iso}`,
    `current-owner: ${author}`,
    `created-by: ${author}`,
    `task-type: ${opts.taskType}`,
    `min-approval-requirement: ${minApproval}`
  ];
  const scope = scopeOfDesignDir(designDir2);
  const projectId = scope === "project" ? readProjectId(designDir2) : null;
  const projectIdForCheck = projectId && "id" in projectId ? projectId.id : null;
  const authorMismatch = mainAgentProjectMismatch(author, projectIdForCheck);
  if (authorMismatch) throw new Error(`author ${authorMismatch}`);
  if (scope !== "project") {
    lines.push(`scope: ${scope}`);
  } else if (projectId && "id" in projectId) {
    lines.push("scope: project", `project-id: ${projectId.id}`);
  }
  const assignee = (opts.assignee ?? (isMandate ? author : "")).trim();
  if (assignee && !parseTrddIdentity(assignee)) {
    throw new Error(`assignee must be an identity \u2014 ${TRDD_IDENTITY_FORMS} (got "${assignee.slice(0, 40)}")`);
  }
  if (assignee) {
    const assigneeMismatch = mainAgentProjectMismatch(assignee, projectIdForCheck);
    if (assigneeMismatch) throw new Error(`assignee ${assigneeMismatch}`);
  }
  if (assignee) lines.push(`assignee: ${assignee}`);
  if (isMandate) {
    lines.push(
      "mandate: true",
      `mandated-by: ${opts.authorAuthority}`,
      "approved: true",
      `approval-judge: ${author}`,
      `approval-datetime: ${iso}`
    );
  } else {
    lines.push("approved: false");
  }
  if (opts.parent) lines.push(`parent-trdd: ${opts.parent}`);
  if (opts.derivedKind) lines.push("derived: true", `derived-kind: ${opts.derivedKind}`);
  if (opts.npt?.length) lines.push(`npt: [${opts.npt.join(", ")}]`);
  if (opts.eht?.length) lines.push(`eht: [${opts.eht.join(", ")}]`);
  lines.push("---", "", `# ${title}`, "");
  const mandateLine = isMandate ? `- ${iso} \u2014 MANDATE issued by ${author} (min-approval-requirement: ${minApproval}). Pre-approved: issuer authority >= required approver. No approval request was sent.` : null;
  const logHeading = /^## Approval log[ \t]*$/m;
  const body = opts.body?.trim();
  if (body && logHeading.test(body)) {
    lines.push(body.replace(logHeading, (h) => mandateLine ? `${h}

${mandateLine}` : h), "");
  } else {
    if (body) lines.push(body, "");
    lines.push("## Approval log", "");
    if (mandateLine) lines.push(mandateLine, "");
  }
  const tmp = `${file}.tmp`;
  fs18.writeFileSync(tmp, lines.join("\n"), "utf8");
  fs18.renameSync(tmp, file);
  return { id, file, zone, column, minApproval, mandate: isMandate, ...projectId && "why" in projectId ? { warning: projectId.why } : {} };
}
var ID_ALPHABET, isoNow, TASK_TYPES;
var init_trdd_create = __esm({
  "src/lib/trdd-create.ts"() {
    init_trdd_store();
    init_trdd_vocabulary();
    init_kinds();
    init_trdd_identity();
    init_user_design_root();
    ID_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    isoNow = () => isoLocal();
    TASK_TYPES = /* @__PURE__ */ new Set(["feature", "bugfix", "refactor", "docs", "infra", "security", "artifact", "spike", "audit"]);
  }
});

// src/lib/trdd-archivable-states.ts
var trdd_archivable_states_exports = {};
__export(trdd_archivable_states_exports, {
  ARCHIVABLE_STATES: () => ARCHIVABLE_STATES
});
var ARCHIVABLE_STATES;
var init_trdd_archivable_states = __esm({
  "src/lib/trdd-archivable-states.ts"() {
    ARCHIVABLE_STATES = /* @__PURE__ */ new Set(["completed", "cancelled", "superseded"]);
  }
});

// node_modules/fast-json-patch/commonjs/helpers.js
var require_helpers = __commonJS({
  "node_modules/fast-json-patch/commonjs/helpers.js"(exports2) {
    var __extends = exports2 && exports2.__extends || /* @__PURE__ */ (function() {
      var extendStatics = function(d, b) {
        extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
          d2.__proto__ = b2;
        } || function(d2, b2) {
          for (var p in b2) if (b2.hasOwnProperty(p)) d2[p] = b2[p];
        };
        return extendStatics(d, b);
      };
      return function(d, b) {
        extendStatics(d, b);
        function __() {
          this.constructor = d;
        }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
      };
    })();
    Object.defineProperty(exports2, "__esModule", { value: true });
    var _hasOwnProperty = Object.prototype.hasOwnProperty;
    function hasOwnProperty(obj, key) {
      return _hasOwnProperty.call(obj, key);
    }
    exports2.hasOwnProperty = hasOwnProperty;
    function _objectKeys(obj) {
      if (Array.isArray(obj)) {
        var keys_1 = new Array(obj.length);
        for (var k = 0; k < keys_1.length; k++) {
          keys_1[k] = "" + k;
        }
        return keys_1;
      }
      if (Object.keys) {
        return Object.keys(obj);
      }
      var keys = [];
      for (var i in obj) {
        if (hasOwnProperty(obj, i)) {
          keys.push(i);
        }
      }
      return keys;
    }
    exports2._objectKeys = _objectKeys;
    function _deepClone(obj) {
      switch (typeof obj) {
        case "object":
          return JSON.parse(JSON.stringify(obj));
        //Faster than ES5 clone - http://jsperf.com/deep-cloning-of-objects/5
        case "undefined":
          return null;
        //this is how JSON.stringify behaves for array items
        default:
          return obj;
      }
    }
    exports2._deepClone = _deepClone;
    function isInteger(str3) {
      var i = 0;
      var len = str3.length;
      var charCode;
      while (i < len) {
        charCode = str3.charCodeAt(i);
        if (charCode >= 48 && charCode <= 57) {
          i++;
          continue;
        }
        return false;
      }
      return true;
    }
    exports2.isInteger = isInteger;
    function escapePathComponent(path33) {
      if (path33.indexOf("/") === -1 && path33.indexOf("~") === -1)
        return path33;
      return path33.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports2.escapePathComponent = escapePathComponent;
    function unescapePathComponent(path33) {
      return path33.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports2.unescapePathComponent = unescapePathComponent;
    function _getPathRecursive(root, obj) {
      var found2;
      for (var key in root) {
        if (hasOwnProperty(root, key)) {
          if (root[key] === obj) {
            return escapePathComponent(key) + "/";
          } else if (typeof root[key] === "object") {
            found2 = _getPathRecursive(root[key], obj);
            if (found2 != "") {
              return escapePathComponent(key) + "/" + found2;
            }
          }
        }
      }
      return "";
    }
    exports2._getPathRecursive = _getPathRecursive;
    function getPath(root, obj) {
      if (root === obj) {
        return "/";
      }
      var path33 = _getPathRecursive(root, obj);
      if (path33 === "") {
        throw new Error("Object not found in root");
      }
      return "/" + path33;
    }
    exports2.getPath = getPath;
    function hasUndefined(obj) {
      if (obj === void 0) {
        return true;
      }
      if (obj) {
        if (Array.isArray(obj)) {
          for (var i_1 = 0, len = obj.length; i_1 < len; i_1++) {
            if (hasUndefined(obj[i_1])) {
              return true;
            }
          }
        } else if (typeof obj === "object") {
          var objKeys = _objectKeys(obj);
          var objKeysLength = objKeys.length;
          for (var i = 0; i < objKeysLength; i++) {
            if (hasUndefined(obj[objKeys[i]])) {
              return true;
            }
          }
        }
      }
      return false;
    }
    exports2.hasUndefined = hasUndefined;
    function patchErrorMessageFormatter(message, args) {
      var messageParts = [message];
      for (var key in args) {
        var value = typeof args[key] === "object" ? JSON.stringify(args[key], null, 2) : args[key];
        if (typeof value !== "undefined") {
          messageParts.push(key + ": " + value);
        }
      }
      return messageParts.join("\n");
    }
    var PatchError = (
      /** @class */
      (function(_super) {
        __extends(PatchError2, _super);
        function PatchError2(message, name, index, operation, tree) {
          var _newTarget = this.constructor;
          var _this = _super.call(this, patchErrorMessageFormatter(message, { name, index, operation, tree })) || this;
          _this.name = name;
          _this.index = index;
          _this.operation = operation;
          _this.tree = tree;
          Object.setPrototypeOf(_this, _newTarget.prototype);
          _this.message = patchErrorMessageFormatter(message, { name, index, operation, tree });
          return _this;
        }
        return PatchError2;
      })(Error)
    );
    exports2.PatchError = PatchError;
  }
});

// node_modules/fast-json-patch/commonjs/core.js
var require_core2 = __commonJS({
  "node_modules/fast-json-patch/commonjs/core.js"(exports2) {
    Object.defineProperty(exports2, "__esModule", { value: true });
    var helpers_js_1 = require_helpers();
    exports2.JsonPatchError = helpers_js_1.PatchError;
    exports2.deepClone = helpers_js_1._deepClone;
    var objOps = {
      add: function(obj, key, document) {
        obj[key] = this.value;
        return { newDocument: document };
      },
      remove: function(obj, key, document) {
        var removed = obj[key];
        delete obj[key];
        return { newDocument: document, removed };
      },
      replace: function(obj, key, document) {
        var removed = obj[key];
        obj[key] = this.value;
        return { newDocument: document, removed };
      },
      move: function(obj, key, document) {
        var removed = getValueByPointer(document, this.path);
        if (removed) {
          removed = helpers_js_1._deepClone(removed);
        }
        var originalValue = applyOperation(document, { op: "remove", path: this.from }).removed;
        applyOperation(document, { op: "add", path: this.path, value: originalValue });
        return { newDocument: document, removed };
      },
      copy: function(obj, key, document) {
        var valueToCopy = getValueByPointer(document, this.from);
        applyOperation(document, { op: "add", path: this.path, value: helpers_js_1._deepClone(valueToCopy) });
        return { newDocument: document };
      },
      test: function(obj, key, document) {
        return { newDocument: document, test: _areEquals(obj[key], this.value) };
      },
      _get: function(obj, key, document) {
        this.value = obj[key];
        return { newDocument: document };
      }
    };
    var arrOps = {
      add: function(arr, i, document) {
        if (helpers_js_1.isInteger(i)) {
          arr.splice(i, 0, this.value);
        } else {
          arr[i] = this.value;
        }
        return { newDocument: document, index: i };
      },
      remove: function(arr, i, document) {
        var removedList = arr.splice(i, 1);
        return { newDocument: document, removed: removedList[0] };
      },
      replace: function(arr, i, document) {
        var removed = arr[i];
        arr[i] = this.value;
        return { newDocument: document, removed };
      },
      move: objOps.move,
      copy: objOps.copy,
      test: objOps.test,
      _get: objOps._get
    };
    function getValueByPointer(document, pointer) {
      if (pointer == "") {
        return document;
      }
      var getOriginalDestination = { op: "_get", path: pointer };
      applyOperation(document, getOriginalDestination);
      return getOriginalDestination.value;
    }
    exports2.getValueByPointer = getValueByPointer;
    function applyOperation(document, operation, validateOperation, mutateDocument, banPrototypeModifications, index) {
      if (validateOperation === void 0) {
        validateOperation = false;
      }
      if (mutateDocument === void 0) {
        mutateDocument = true;
      }
      if (banPrototypeModifications === void 0) {
        banPrototypeModifications = true;
      }
      if (index === void 0) {
        index = 0;
      }
      if (validateOperation) {
        if (typeof validateOperation == "function") {
          validateOperation(operation, 0, document, operation.path);
        } else {
          validator(operation, 0);
        }
      }
      if (operation.path === "") {
        var returnValue = { newDocument: document };
        if (operation.op === "add") {
          returnValue.newDocument = operation.value;
          return returnValue;
        } else if (operation.op === "replace") {
          returnValue.newDocument = operation.value;
          returnValue.removed = document;
          return returnValue;
        } else if (operation.op === "move" || operation.op === "copy") {
          returnValue.newDocument = getValueByPointer(document, operation.from);
          if (operation.op === "move") {
            returnValue.removed = document;
          }
          return returnValue;
        } else if (operation.op === "test") {
          returnValue.test = _areEquals(document, operation.value);
          if (returnValue.test === false) {
            throw new exports2.JsonPatchError("Test operation failed", "TEST_OPERATION_FAILED", index, operation, document);
          }
          returnValue.newDocument = document;
          return returnValue;
        } else if (operation.op === "remove") {
          returnValue.removed = document;
          returnValue.newDocument = null;
          return returnValue;
        } else if (operation.op === "_get") {
          operation.value = document;
          return returnValue;
        } else {
          if (validateOperation) {
            throw new exports2.JsonPatchError("Operation `op` property is not one of operations defined in RFC-6902", "OPERATION_OP_INVALID", index, operation, document);
          } else {
            return returnValue;
          }
        }
      } else {
        if (!mutateDocument) {
          document = helpers_js_1._deepClone(document);
        }
        var path33 = operation.path || "";
        var keys = path33.split("/");
        var obj = document;
        var t = 1;
        var len = keys.length;
        var existingPathFragment = void 0;
        var key = void 0;
        var validateFunction = void 0;
        if (typeof validateOperation == "function") {
          validateFunction = validateOperation;
        } else {
          validateFunction = validator;
        }
        while (true) {
          key = keys[t];
          if (key && key.indexOf("~") != -1) {
            key = helpers_js_1.unescapePathComponent(key);
          }
          if (banPrototypeModifications && (key == "__proto__" || key == "prototype" && t > 0 && keys[t - 1] == "constructor")) {
            throw new TypeError("JSON-Patch: modifying `__proto__` or `constructor/prototype` prop is banned for security reasons, if this was on purpose, please set `banPrototypeModifications` flag false and pass it to this function. More info in fast-json-patch README");
          }
          if (validateOperation) {
            if (existingPathFragment === void 0) {
              if (obj[key] === void 0) {
                existingPathFragment = keys.slice(0, t).join("/");
              } else if (t == len - 1) {
                existingPathFragment = operation.path;
              }
              if (existingPathFragment !== void 0) {
                validateFunction(operation, 0, document, existingPathFragment);
              }
            }
          }
          t++;
          if (Array.isArray(obj)) {
            if (key === "-") {
              key = obj.length;
            } else {
              if (validateOperation && !helpers_js_1.isInteger(key)) {
                throw new exports2.JsonPatchError("Expected an unsigned base-10 integer value, making the new referenced value the array element with the zero-based index", "OPERATION_PATH_ILLEGAL_ARRAY_INDEX", index, operation, document);
              } else if (helpers_js_1.isInteger(key)) {
                key = ~~key;
              }
            }
            if (t >= len) {
              if (validateOperation && operation.op === "add" && key > obj.length) {
                throw new exports2.JsonPatchError("The specified index MUST NOT be greater than the number of elements in the array", "OPERATION_VALUE_OUT_OF_BOUNDS", index, operation, document);
              }
              var returnValue = arrOps[operation.op].call(operation, obj, key, document);
              if (returnValue.test === false) {
                throw new exports2.JsonPatchError("Test operation failed", "TEST_OPERATION_FAILED", index, operation, document);
              }
              return returnValue;
            }
          } else {
            if (t >= len) {
              var returnValue = objOps[operation.op].call(operation, obj, key, document);
              if (returnValue.test === false) {
                throw new exports2.JsonPatchError("Test operation failed", "TEST_OPERATION_FAILED", index, operation, document);
              }
              return returnValue;
            }
          }
          obj = obj[key];
          if (validateOperation && t < len && (!obj || typeof obj !== "object")) {
            throw new exports2.JsonPatchError("Cannot perform operation at the desired path", "OPERATION_PATH_UNRESOLVABLE", index, operation, document);
          }
        }
      }
    }
    exports2.applyOperation = applyOperation;
    function applyPatch(document, patch, validateOperation, mutateDocument, banPrototypeModifications) {
      if (mutateDocument === void 0) {
        mutateDocument = true;
      }
      if (banPrototypeModifications === void 0) {
        banPrototypeModifications = true;
      }
      if (validateOperation) {
        if (!Array.isArray(patch)) {
          throw new exports2.JsonPatchError("Patch sequence must be an array", "SEQUENCE_NOT_AN_ARRAY");
        }
      }
      if (!mutateDocument) {
        document = helpers_js_1._deepClone(document);
      }
      var results = new Array(patch.length);
      for (var i = 0, length_1 = patch.length; i < length_1; i++) {
        results[i] = applyOperation(document, patch[i], validateOperation, true, banPrototypeModifications, i);
        document = results[i].newDocument;
      }
      results.newDocument = document;
      return results;
    }
    exports2.applyPatch = applyPatch;
    function applyReducer(document, operation, index) {
      var operationResult = applyOperation(document, operation);
      if (operationResult.test === false) {
        throw new exports2.JsonPatchError("Test operation failed", "TEST_OPERATION_FAILED", index, operation, document);
      }
      return operationResult.newDocument;
    }
    exports2.applyReducer = applyReducer;
    function validator(operation, index, document, existingPathFragment) {
      if (typeof operation !== "object" || operation === null || Array.isArray(operation)) {
        throw new exports2.JsonPatchError("Operation is not an object", "OPERATION_NOT_AN_OBJECT", index, operation, document);
      } else if (!objOps[operation.op]) {
        throw new exports2.JsonPatchError("Operation `op` property is not one of operations defined in RFC-6902", "OPERATION_OP_INVALID", index, operation, document);
      } else if (typeof operation.path !== "string") {
        throw new exports2.JsonPatchError("Operation `path` property is not a string", "OPERATION_PATH_INVALID", index, operation, document);
      } else if (operation.path.indexOf("/") !== 0 && operation.path.length > 0) {
        throw new exports2.JsonPatchError('Operation `path` property must start with "/"', "OPERATION_PATH_INVALID", index, operation, document);
      } else if ((operation.op === "move" || operation.op === "copy") && typeof operation.from !== "string") {
        throw new exports2.JsonPatchError("Operation `from` property is not present (applicable in `move` and `copy` operations)", "OPERATION_FROM_REQUIRED", index, operation, document);
      } else if ((operation.op === "add" || operation.op === "replace" || operation.op === "test") && operation.value === void 0) {
        throw new exports2.JsonPatchError("Operation `value` property is not present (applicable in `add`, `replace` and `test` operations)", "OPERATION_VALUE_REQUIRED", index, operation, document);
      } else if ((operation.op === "add" || operation.op === "replace" || operation.op === "test") && helpers_js_1.hasUndefined(operation.value)) {
        throw new exports2.JsonPatchError("Operation `value` property is not present (applicable in `add`, `replace` and `test` operations)", "OPERATION_VALUE_CANNOT_CONTAIN_UNDEFINED", index, operation, document);
      } else if (document) {
        if (operation.op == "add") {
          var pathLen = operation.path.split("/").length;
          var existingPathLen = existingPathFragment.split("/").length;
          if (pathLen !== existingPathLen + 1 && pathLen !== existingPathLen) {
            throw new exports2.JsonPatchError("Cannot perform an `add` operation at the desired path", "OPERATION_PATH_CANNOT_ADD", index, operation, document);
          }
        } else if (operation.op === "replace" || operation.op === "remove" || operation.op === "_get") {
          if (operation.path !== existingPathFragment) {
            throw new exports2.JsonPatchError("Cannot perform the operation at a path that does not exist", "OPERATION_PATH_UNRESOLVABLE", index, operation, document);
          }
        } else if (operation.op === "move" || operation.op === "copy") {
          var existingValue = { op: "_get", path: operation.from, value: void 0 };
          var error = validate2([existingValue], document);
          if (error && error.name === "OPERATION_PATH_UNRESOLVABLE") {
            throw new exports2.JsonPatchError("Cannot perform the operation from a path that does not exist", "OPERATION_FROM_UNRESOLVABLE", index, operation, document);
          }
        }
      }
    }
    exports2.validator = validator;
    function validate2(sequence, document, externalValidator) {
      try {
        if (!Array.isArray(sequence)) {
          throw new exports2.JsonPatchError("Patch sequence must be an array", "SEQUENCE_NOT_AN_ARRAY");
        }
        if (document) {
          applyPatch(helpers_js_1._deepClone(document), helpers_js_1._deepClone(sequence), externalValidator || true);
        } else {
          externalValidator = externalValidator || validator;
          for (var i = 0; i < sequence.length; i++) {
            externalValidator(sequence[i], i, document, void 0);
          }
        }
      } catch (e) {
        if (e instanceof exports2.JsonPatchError) {
          return e;
        } else {
          throw e;
        }
      }
    }
    exports2.validate = validate2;
    function _areEquals(a, b) {
      if (a === b)
        return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        var arrA = Array.isArray(a), arrB = Array.isArray(b), i, length, key;
        if (arrA && arrB) {
          length = a.length;
          if (length != b.length)
            return false;
          for (i = length; i-- !== 0; )
            if (!_areEquals(a[i], b[i]))
              return false;
          return true;
        }
        if (arrA != arrB)
          return false;
        var keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length)
          return false;
        for (i = length; i-- !== 0; )
          if (!b.hasOwnProperty(keys[i]))
            return false;
        for (i = length; i-- !== 0; ) {
          key = keys[i];
          if (!_areEquals(a[key], b[key]))
            return false;
        }
        return true;
      }
      return a !== a && b !== b;
    }
    exports2._areEquals = _areEquals;
  }
});

// node_modules/fast-json-patch/commonjs/duplex.js
var require_duplex = __commonJS({
  "node_modules/fast-json-patch/commonjs/duplex.js"(exports2) {
    Object.defineProperty(exports2, "__esModule", { value: true });
    var helpers_js_1 = require_helpers();
    var core_js_1 = require_core2();
    var beforeDict = /* @__PURE__ */ new WeakMap();
    var Mirror = (
      /** @class */
      /* @__PURE__ */ (function() {
        function Mirror2(obj) {
          this.observers = /* @__PURE__ */ new Map();
          this.obj = obj;
        }
        return Mirror2;
      })()
    );
    var ObserverInfo = (
      /** @class */
      /* @__PURE__ */ (function() {
        function ObserverInfo2(callback, observer) {
          this.callback = callback;
          this.observer = observer;
        }
        return ObserverInfo2;
      })()
    );
    function getMirror(obj) {
      return beforeDict.get(obj);
    }
    function getObserverFromMirror(mirror, callback) {
      return mirror.observers.get(callback);
    }
    function removeObserverFromMirror(mirror, observer) {
      mirror.observers.delete(observer.callback);
    }
    function unobserve(root, observer) {
      observer.unobserve();
    }
    exports2.unobserve = unobserve;
    function observe(obj, callback) {
      var patches = [];
      var observer;
      var mirror = getMirror(obj);
      if (!mirror) {
        mirror = new Mirror(obj);
        beforeDict.set(obj, mirror);
      } else {
        var observerInfo = getObserverFromMirror(mirror, callback);
        observer = observerInfo && observerInfo.observer;
      }
      if (observer) {
        return observer;
      }
      observer = {};
      mirror.value = helpers_js_1._deepClone(obj);
      if (callback) {
        observer.callback = callback;
        observer.next = null;
        var dirtyCheck = function() {
          generate(observer);
        };
        var fastCheck = function() {
          clearTimeout(observer.next);
          observer.next = setTimeout(dirtyCheck);
        };
        if (typeof window !== "undefined") {
          window.addEventListener("mouseup", fastCheck);
          window.addEventListener("keyup", fastCheck);
          window.addEventListener("mousedown", fastCheck);
          window.addEventListener("keydown", fastCheck);
          window.addEventListener("change", fastCheck);
        }
      }
      observer.patches = patches;
      observer.object = obj;
      observer.unobserve = function() {
        generate(observer);
        clearTimeout(observer.next);
        removeObserverFromMirror(mirror, observer);
        if (typeof window !== "undefined") {
          window.removeEventListener("mouseup", fastCheck);
          window.removeEventListener("keyup", fastCheck);
          window.removeEventListener("mousedown", fastCheck);
          window.removeEventListener("keydown", fastCheck);
          window.removeEventListener("change", fastCheck);
        }
      };
      mirror.observers.set(callback, new ObserverInfo(callback, observer));
      return observer;
    }
    exports2.observe = observe;
    function generate(observer, invertible) {
      if (invertible === void 0) {
        invertible = false;
      }
      var mirror = beforeDict.get(observer.object);
      _generate(mirror.value, observer.object, observer.patches, "", invertible);
      if (observer.patches.length) {
        core_js_1.applyPatch(mirror.value, observer.patches);
      }
      var temp = observer.patches;
      if (temp.length > 0) {
        observer.patches = [];
        if (observer.callback) {
          observer.callback(temp);
        }
      }
      return temp;
    }
    exports2.generate = generate;
    function _generate(mirror, obj, patches, path33, invertible) {
      if (obj === mirror) {
        return;
      }
      if (typeof obj.toJSON === "function") {
        obj = obj.toJSON();
      }
      var newKeys = helpers_js_1._objectKeys(obj);
      var oldKeys = helpers_js_1._objectKeys(mirror);
      var changed = false;
      var deleted = false;
      for (var t = oldKeys.length - 1; t >= 0; t--) {
        var key = oldKeys[t];
        var oldVal = mirror[key];
        if (helpers_js_1.hasOwnProperty(obj, key) && !(obj[key] === void 0 && oldVal !== void 0 && Array.isArray(obj) === false)) {
          var newVal = obj[key];
          if (typeof oldVal == "object" && oldVal != null && typeof newVal == "object" && newVal != null && Array.isArray(oldVal) === Array.isArray(newVal)) {
            _generate(oldVal, newVal, patches, path33 + "/" + helpers_js_1.escapePathComponent(key), invertible);
          } else {
            if (oldVal !== newVal) {
              changed = true;
              if (invertible) {
                patches.push({ op: "test", path: path33 + "/" + helpers_js_1.escapePathComponent(key), value: helpers_js_1._deepClone(oldVal) });
              }
              patches.push({ op: "replace", path: path33 + "/" + helpers_js_1.escapePathComponent(key), value: helpers_js_1._deepClone(newVal) });
            }
          }
        } else if (Array.isArray(mirror) === Array.isArray(obj)) {
          if (invertible) {
            patches.push({ op: "test", path: path33 + "/" + helpers_js_1.escapePathComponent(key), value: helpers_js_1._deepClone(oldVal) });
          }
          patches.push({ op: "remove", path: path33 + "/" + helpers_js_1.escapePathComponent(key) });
          deleted = true;
        } else {
          if (invertible) {
            patches.push({ op: "test", path: path33, value: mirror });
          }
          patches.push({ op: "replace", path: path33, value: obj });
          changed = true;
        }
      }
      if (!deleted && newKeys.length == oldKeys.length) {
        return;
      }
      for (var t = 0; t < newKeys.length; t++) {
        var key = newKeys[t];
        if (!helpers_js_1.hasOwnProperty(mirror, key) && obj[key] !== void 0) {
          patches.push({ op: "add", path: path33 + "/" + helpers_js_1.escapePathComponent(key), value: helpers_js_1._deepClone(obj[key]) });
        }
      }
    }
    function compare(tree1, tree2, invertible) {
      if (invertible === void 0) {
        invertible = false;
      }
      var patches = [];
      _generate(tree1, tree2, patches, "", invertible);
      return patches;
    }
    exports2.compare = compare;
  }
});

// node_modules/fast-json-patch/index.js
var require_fast_json_patch = __commonJS({
  "node_modules/fast-json-patch/index.js"(exports2) {
    var core = require_core2();
    Object.assign(exports2, core);
    var duplex = require_duplex();
    Object.assign(exports2, duplex);
    var helpers = require_helpers();
    exports2.JsonPatchError = helpers.PatchError;
    exports2.deepClone = helpers._deepClone;
    exports2.escapePathComponent = helpers.escapePathComponent;
    exports2.unescapePathComponent = helpers.unescapePathComponent;
  }
});

// node_modules/uuid/dist-node/stringify.js
function unsafeStringify(arr, offset = 0) {
  return (byteToHex[arr[offset + 0]] + byteToHex[arr[offset + 1]] + byteToHex[arr[offset + 2]] + byteToHex[arr[offset + 3]] + "-" + byteToHex[arr[offset + 4]] + byteToHex[arr[offset + 5]] + "-" + byteToHex[arr[offset + 6]] + byteToHex[arr[offset + 7]] + "-" + byteToHex[arr[offset + 8]] + byteToHex[arr[offset + 9]] + "-" + byteToHex[arr[offset + 10]] + byteToHex[arr[offset + 11]] + byteToHex[arr[offset + 12]] + byteToHex[arr[offset + 13]] + byteToHex[arr[offset + 14]] + byteToHex[arr[offset + 15]]).toLowerCase();
}
var byteToHex;
var init_stringify = __esm({
  "node_modules/uuid/dist-node/stringify.js"() {
    byteToHex = [];
    for (let i = 0; i < 256; ++i) {
      byteToHex.push((i + 256).toString(16).slice(1));
    }
  }
});

// node_modules/uuid/dist-node/rng.js
import { randomFillSync } from "node:crypto";
function rng() {
  if (poolPtr > rnds8Pool.length - 16) {
    randomFillSync(rnds8Pool);
    poolPtr = 0;
  }
  return rnds8Pool.slice(poolPtr, poolPtr += 16);
}
var rnds8Pool, poolPtr;
var init_rng = __esm({
  "node_modules/uuid/dist-node/rng.js"() {
    rnds8Pool = new Uint8Array(256);
    poolPtr = rnds8Pool.length;
  }
});

// node_modules/uuid/dist-node/native.js
import { randomUUID } from "node:crypto";
var native_default;
var init_native = __esm({
  "node_modules/uuid/dist-node/native.js"() {
    native_default = { randomUUID };
  }
});

// node_modules/uuid/dist-node/v4.js
function _v4(options2, buf, offset) {
  options2 = options2 || {};
  const rnds = options2.random ?? options2.rng?.() ?? rng();
  if (rnds.length < 16) {
    throw new Error("Random bytes length must be >= 16");
  }
  rnds[6] = rnds[6] & 15 | 64;
  rnds[8] = rnds[8] & 63 | 128;
  if (buf) {
    offset = offset || 0;
    if (offset < 0 || offset + 16 > buf.length) {
      throw new RangeError(`UUID byte range ${offset}:${offset + 15} is out of buffer bounds`);
    }
    for (let i = 0; i < 16; ++i) {
      buf[offset + i] = rnds[i];
    }
    return buf;
  }
  return unsafeStringify(rnds);
}
function v4(options2, buf, offset) {
  if (native_default.randomUUID && !buf && !options2) {
    return native_default.randomUUID();
  }
  return _v4(options2, buf, offset);
}
var v4_default;
var init_v4 = __esm({
  "node_modules/uuid/dist-node/v4.js"() {
    init_native();
    init_rng();
    init_stringify();
    v4_default = v4;
  }
});

// node_modules/uuid/dist-node/index.js
var init_dist_node = __esm({
  "node_modules/uuid/dist-node/index.js"() {
    init_v4();
  }
});

// src/lib/file-lock.ts
function acquireLock2(name, timeoutMs = DEFAULT_LOCK_TIMEOUT_MS) {
  if (!held.has(name)) {
    held.add(name);
    return Promise.resolve(() => releaseLock(name));
  }
  return new Promise((resolve3, reject) => {
    if (!locks.has(name)) {
      locks.set(name, []);
    }
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      const queue = locks.get(name);
      if (queue) {
        const idx = queue.indexOf(waiter);
        if (idx !== -1) queue.splice(idx, 1);
        if (queue.length === 0) locks.delete(name);
      }
      reject(new Error(`Lock '${name}' acquisition timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    const waiter = () => {
      if (timedOut) {
        releaseLock(name);
        return;
      }
      clearTimeout(timer);
      resolve3(() => releaseLock(name));
    };
    locks.get(name).push(waiter);
  });
}
function releaseLock(name) {
  const queue = locks.get(name);
  if (queue && queue.length > 0) {
    const next = queue.shift();
    if (queue.length === 0) {
      locks.delete(name);
    }
    next();
  } else {
    held.delete(name);
    locks.delete(name);
  }
}
async function withLock(name, fn) {
  const release = await acquireLock2(name);
  try {
    return await fn();
  } finally {
    release();
  }
}
var locks, held, DEFAULT_LOCK_TIMEOUT_MS;
var init_file_lock = __esm({
  "src/lib/file-lock.ts"() {
    locks = /* @__PURE__ */ new Map();
    held = /* @__PURE__ */ new Set();
    DEFAULT_LOCK_TIMEOUT_MS = 3e4;
  }
});

// src/lib/hosts-config.ts
var hosts_config_exports = {};
__export(hosts_config_exports, {
  addHost: () => addHost,
  addHostAsync: () => addHostAsync,
  adoptOrganization: () => adoptOrganization,
  adoptOrganizationAsync: () => adoptOrganizationAsync,
  clearHostsCache: () => clearHostsCache,
  createExampleConfig: () => createExampleConfig,
  deleteHost: () => deleteHost,
  findExistingHostByIdentifiers: () => findExistingHostByIdentifiers,
  findHostByAnyIdentifier: () => findHostByAnyIdentifier,
  getHostById: () => getHostById,
  getHosts: () => getHosts,
  getLocalHost: () => getLocalHost,
  getLocalIPs: () => getLocalIPs,
  getOrganization: () => getOrganization,
  getOrganizationInfo: () => getOrganizationInfo,
  getPeerHosts: () => getPeerHosts,
  getPreferredIP: () => getPreferredIP,
  getRemoteHosts: () => getRemoteHosts,
  getSelfAliases: () => getSelfAliases,
  getSelfHost: () => getSelfHost,
  getSelfHostId: () => getSelfHostId,
  hasOrganization: () => hasOrganization,
  isSelf: () => isSelf,
  isValidOrganizationName: () => isValidOrganizationName,
  loadHostsConfig: () => loadHostsConfig,
  saveHosts: () => saveHosts,
  saveHostsAsync: () => saveHostsAsync,
  setOrganization: () => setOrganization,
  setOrganizationAsync: () => setOrganizationAsync,
  updateHost: () => updateHost
});
import fs19 from "fs";
import path19 from "path";
import os8 from "os";
async function withLock2(fn) {
  return withLock("hosts", fn);
}
function getSelfHostId() {
  return os8.hostname().toLowerCase().replace(/\.local$/, "");
}
function getLocalIPs() {
  const interfaces = os8.networkInterfaces();
  const ips = [];
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.internal) continue;
      if (addr.family === "IPv4") {
        ips.push({
          ip: addr.address,
          family: addr.family,
          internal: addr.internal,
          interface: name
        });
      }
    }
  }
  return ips;
}
function getPreferredIP() {
  const ips = getLocalIPs();
  const tailscaleIP = ips.find((i) => i.ip.startsWith("100."));
  if (tailscaleIP) return tailscaleIP.ip;
  const lanIP = ips.find(
    (i) => i.ip.startsWith("10.") || i.ip.startsWith("192.168.") || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(i.ip)
  );
  if (lanIP) return lanIP.ip;
  if (ips.length > 0) return ips[0].ip;
  return null;
}
function getSelfAliases() {
  const hostname = getSelfHostId();
  const ips = getLocalIPs().map((i) => i.ip);
  const aliases = /* @__PURE__ */ new Set([
    hostname,
    ...ips,
    // Also include URL forms for matching
    ...ips.map((ip) => `http://${ip}:23000`)
  ]);
  return Array.from(aliases);
}
function isSelf(hostId) {
  if (!hostId) return false;
  const selfId = getSelfHostId();
  const hostIdLower = hostId.toLowerCase();
  if (hostIdLower === selfId) return true;
  if (hostId === "local") return true;
  const selfIPs = getLocalIPs().map((i) => i.ip.toLowerCase());
  if (selfIPs.includes(hostIdLower)) return true;
  try {
    const url = new URL(hostId);
    const urlHost = url.hostname.toLowerCase();
    if (urlHost === selfId || selfIPs.includes(urlHost)) return true;
  } catch {
  }
  return false;
}
function getDefaultSelfHost() {
  const hostname = getSelfHostId();
  const preferredIP = getPreferredIP();
  const aliases = getSelfAliases();
  const url = preferredIP ? `http://${preferredIP}:23000` : `http://${hostname}:23000`;
  return {
    id: hostname,
    name: hostname,
    url,
    aliases,
    enabled: true,
    description: "This machine"
  };
}
function migrateHost(host) {
  const selfId = getSelfHostId();
  const { type: _deprecatedType, ...hostWithoutType } = host;
  if (hostWithoutType.id === "local") {
    return {
      ...hostWithoutType,
      id: selfId,
      name: hostWithoutType.name || selfId
    };
  }
  return {
    ...hostWithoutType,
    id: hostWithoutType.id.toLowerCase()
  };
}
function loadHostsConfig() {
  if (cachedHosts !== null) {
    try {
      if (fs19.existsSync(HOSTS_CONFIG_PATH)) {
        const currentMtime = fs19.statSync(HOSTS_CONFIG_PATH).mtimeMs;
        if (currentMtime !== cachedHostsMtimeMs) {
          cachedHosts = null;
        }
      }
    } catch {
      cachedHosts = null;
    }
  }
  if (cachedHosts !== null) {
    return cachedHosts;
  }
  let hosts = [];
  const envHosts = process.env[HOSTS_ENV_VAR];
  if (envHosts) {
    try {
      const parsed = JSON.parse(envHosts);
      hosts = validateHosts(parsed);
      console.log(`[Hosts] Loaded ${hosts.length} host(s) from ${HOSTS_ENV_VAR}`);
    } catch (error) {
      console.error(`[Hosts] Failed to parse ${HOSTS_ENV_VAR}:`, error);
    }
  }
  if (hosts.length === 0) {
    try {
      const fileContent = fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8");
      const config = JSON.parse(fileContent);
      hosts = validateHosts(config.hosts);
      console.log(`[Hosts] Loaded ${hosts.length} host(s) from ${HOSTS_CONFIG_PATH}`);
    } catch (error) {
      const code = error instanceof Error && "code" in error ? error.code : void 0;
      if (code === "ENOENT") {
      } else {
        throw new Error(
          `[Hosts] Failed to load hosts config from ${HOSTS_CONFIG_PATH}: ${error instanceof Error ? error.message : error}`
        );
      }
    }
  }
  if (hosts.length === 0) {
    hosts = [getDefaultSelfHost()];
    console.log("[Hosts] No configuration found, using self host only");
  }
  cachedHosts = hosts;
  try {
    if (fs19.existsSync(HOSTS_CONFIG_PATH)) {
      cachedHostsMtimeMs = fs19.statSync(HOSTS_CONFIG_PATH).mtimeMs;
    }
  } catch {
  }
  return hosts;
}
function validateHosts(hosts) {
  const migratedHosts = hosts.map(migrateHost);
  const enabledHosts = migratedHosts.filter((host) => host.enabled !== false);
  const validHosts = enabledHosts.filter((host) => {
    if (!host.id || !host.name || !host.url) {
      console.warn(`[Hosts] Skipping invalid host config:`, host);
      return false;
    }
    return true;
  });
  const hasSelfHost = validHosts.some((host) => isSelf(host.id));
  if (!hasSelfHost) {
    validHosts.unshift(getDefaultSelfHost());
    console.log("[Hosts] Added default self host");
  }
  return validHosts;
}
function getHosts() {
  return loadHostsConfig();
}
function getHostById(hostId) {
  const hosts = getHosts();
  if (hostId === "local") {
    return hosts.find((host) => isSelf(host.id));
  }
  return hosts.find((host) => host.id.toLowerCase() === hostId.toLowerCase());
}
function findHostByAnyIdentifier(identifier) {
  if (!identifier) return void 0;
  const hosts = getHosts();
  const identifierLower = identifier.toLowerCase();
  let identifierHost = identifierLower;
  try {
    const url = new URL(identifier);
    identifierHost = url.hostname.toLowerCase();
  } catch {
  }
  for (const host of hosts) {
    if (host.id.toLowerCase() === identifierLower) return host;
    if (host.id.toLowerCase() === identifierHost) return host;
    if (host.url) {
      try {
        const hostUrl = new URL(host.url);
        if (hostUrl.hostname.toLowerCase() === identifierHost) return host;
      } catch {
      }
    }
    if (host.aliases) {
      for (const alias of host.aliases) {
        const aliasLower = alias.toLowerCase();
        if (aliasLower === identifierLower) return host;
        if (aliasLower === identifierHost) return host;
        try {
          const aliasUrl = new URL(alias);
          if (aliasUrl.hostname.toLowerCase() === identifierHost) return host;
        } catch {
        }
      }
    }
  }
  return void 0;
}
function findExistingHostByIdentifiers(identifiers) {
  for (const identifier of identifiers) {
    const existing = findHostByAnyIdentifier(identifier);
    if (existing) return existing;
  }
  return void 0;
}
function getSelfHost() {
  const hosts = getHosts();
  const selfHost = hosts.find((host) => isSelf(host.id));
  return selfHost || getDefaultSelfHost();
}
function getPeerHosts() {
  const hosts = getHosts();
  return hosts.filter((host) => !isSelf(host.id));
}
function getLocalHost() {
  return getSelfHost();
}
function getRemoteHosts() {
  return getPeerHosts();
}
function clearHostsCache() {
  cachedHosts = null;
}
function createExampleConfig() {
  const selfId = getSelfHostId();
  const selfHost = getSelfHost();
  return {
    hosts: [
      {
        id: selfId,
        name: selfId,
        url: selfHost.url,
        // NT-020: Removed deprecated 'type: local' field -- use isSelf(host.id) instead
        enabled: true,
        description: "This machine"
      },
      {
        id: "mac-mini",
        name: "Mac Mini",
        url: "http://100.80.12.6:23000",
        enabled: true,
        tailscale: true,
        tags: ["homelab", "development"],
        description: "Mac Mini via Tailscale VPN"
      },
      {
        id: "cloud-server-1",
        name: "Cloud Server 1",
        url: "http://100.123.45.67:23000",
        enabled: false,
        tailscale: true,
        tags: ["cloud", "production"],
        description: "Cloud server for production workloads"
      }
    ]
  };
}
function saveHosts(hosts) {
  try {
    const configDir = path19.dirname(HOSTS_CONFIG_PATH);
    if (!fs19.existsSync(configDir)) {
      fs19.mkdirSync(configDir, { recursive: true });
    }
    let existing = { hosts: [] };
    if (fs19.existsSync(HOSTS_CONFIG_PATH)) {
      try {
        existing = JSON.parse(fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8"));
      } catch {
        console.warn("[Hosts] Could not parse existing hosts.json, preserving only hosts array");
      }
    }
    const config = { ...existing, hosts };
    const tmpFile = `${HOSTS_CONFIG_PATH}.tmp.${process.pid}`;
    fs19.writeFileSync(tmpFile, JSON.stringify(config, null, 2), "utf-8");
    fs19.renameSync(tmpFile, HOSTS_CONFIG_PATH);
    clearHostsCache();
    return { success: true };
  } catch (error) {
    console.error("[Hosts] Failed to save hosts configuration:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to save configuration"
    };
  }
}
async function saveHostsAsync(hosts) {
  return withLock2(() => saveHosts(hosts));
}
function extractHostFromUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
}
function isSameHost(host1, host2) {
  if (host1.id.toLowerCase() === host2.id.toLowerCase()) return true;
  if (host1.url && host2.url) {
    const url1 = host1.url.toLowerCase();
    const url2 = host2.url.toLowerCase();
    if (url1 === url2) return true;
    const ip1 = extractHostFromUrl(host1.url);
    const ip2 = extractHostFromUrl(host2.url);
    if (ip1 && ip2 && ip1 === ip2) return true;
  }
  const aliases1 = new Set((host1.aliases || []).map((a) => a.toLowerCase()));
  const aliases2 = host2.aliases || [];
  for (const alias of aliases2) {
    if (aliases1.has(alias.toLowerCase())) return true;
  }
  return false;
}
function addHost(host) {
  try {
    const currentHosts = getHosts();
    const existingById = currentHosts.find((h) => h.id.toLowerCase() === host.id.toLowerCase());
    if (existingById) {
      return {
        success: false,
        error: `Host with ID '${host.id}' already exists`,
        existingHost: existingById
      };
    }
    const existingByUrl = currentHosts.find((h) => isSameHost(h, host));
    if (existingByUrl) {
      console.warn(`[Hosts] Duplicate detected: '${host.id}' has same URL/IP as '${existingByUrl.id}'`);
      return {
        success: false,
        error: `Host '${host.id}' appears to be the same machine as '${existingByUrl.id}' (same URL: ${host.url}). Use the existing host or remove it first.`,
        existingHost: existingByUrl
      };
    }
    const updatedHosts = [...currentHosts, host];
    const result = saveHosts(updatedHosts);
    if (!result.success) {
      return result;
    }
    return { success: true, host };
  } catch (error) {
    console.error("[Hosts] Failed to add host:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to add host"
    };
  }
}
async function addHostAsync(host) {
  return withLock2(() => addHost(host));
}
function updateHost(hostId, updates) {
  try {
    const currentHosts = getHosts();
    const hostIndex = currentHosts.findIndex((h) => h.id.toLowerCase() === hostId.toLowerCase());
    if (hostIndex === -1) {
      return {
        success: false,
        error: `Host with ID '${hostId}' not found`
      };
    }
    if (updates.id && updates.id.toLowerCase() !== hostId.toLowerCase()) {
      return {
        success: false,
        error: "Cannot change host ID"
      };
    }
    const existingHost = currentHosts[hostIndex];
    if (isSelf(existingHost.id) && updates.enabled === false) {
      return {
        success: false,
        error: "Cannot disable self host"
      };
    }
    const updatedHost = { ...existingHost, ...updates, id: hostId };
    const updatedHosts = [...currentHosts];
    updatedHosts[hostIndex] = updatedHost;
    const result = saveHosts(updatedHosts);
    if (!result.success) {
      return result;
    }
    return { success: true, host: updatedHost };
  } catch (error) {
    console.error("[Hosts] Failed to update host:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update host"
    };
  }
}
function deleteHost(hostId) {
  try {
    const currentHosts = getHosts();
    const host = currentHosts.find((h) => h.id.toLowerCase() === hostId.toLowerCase());
    if (!host) {
      return {
        success: false,
        error: `Host with ID '${hostId}' not found`
      };
    }
    if (isSelf(host.id)) {
      return {
        success: false,
        error: "Cannot delete self host"
      };
    }
    const updatedHosts = currentHosts.filter((h) => h.id.toLowerCase() !== hostId.toLowerCase());
    const result = saveHosts(updatedHosts);
    if (!result.success) {
      return result;
    }
    return { success: true };
  } catch (error) {
    console.error("[Hosts] Failed to delete host:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete host"
    };
  }
}
function isValidOrganizationName(name) {
  return ORGANIZATION_REGEX.test(name);
}
function getOrganization() {
  try {
    if (!fs19.existsSync(HOSTS_CONFIG_PATH)) {
      return null;
    }
    const fileContent = fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8");
    const config = JSON.parse(fileContent);
    return config.organization || null;
  } catch (error) {
    console.error("[Hosts] Failed to read organization:", error);
    return null;
  }
}
function getOrganizationInfo() {
  try {
    if (!fs19.existsSync(HOSTS_CONFIG_PATH)) {
      return { organization: null, setAt: null, setBy: null };
    }
    const fileContent = fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8");
    const config = JSON.parse(fileContent);
    return {
      organization: config.organization || null,
      setAt: config.organizationSetAt || null,
      setBy: config.organizationSetBy || null
    };
  } catch (error) {
    console.error("[Hosts] Failed to read organization info:", error);
    return { organization: null, setAt: null, setBy: null };
  }
}
function hasOrganization() {
  return getOrganization() !== null;
}
function setOrganization(name, setBy) {
  try {
    if (!isValidOrganizationName(name)) {
      return {
        success: false,
        error: "Invalid organization name. Must be 1-63 lowercase characters (letters, numbers, hyphens). Must start with a letter and cannot start/end with a hyphen."
      };
    }
    let config = { hosts: [] };
    if (fs19.existsSync(HOSTS_CONFIG_PATH)) {
      const fileContent = fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8");
      config = JSON.parse(fileContent);
    }
    if (config.organization) {
      return {
        success: false,
        error: `Organization already set to "${config.organization}". Cannot change organization name.`
      };
    }
    config.organization = name.toLowerCase();
    config.organizationSetAt = (/* @__PURE__ */ new Date()).toISOString();
    config.organizationSetBy = setBy || getSelfHostId();
    const configDir = path19.dirname(HOSTS_CONFIG_PATH);
    if (!fs19.existsSync(configDir)) {
      fs19.mkdirSync(configDir, { recursive: true });
    }
    const tmpFile = `${HOSTS_CONFIG_PATH}.tmp.${process.pid}`;
    fs19.writeFileSync(tmpFile, JSON.stringify(config, null, 2), "utf-8");
    fs19.renameSync(tmpFile, HOSTS_CONFIG_PATH);
    clearHostsCache();
    console.log(`[Hosts] Organization set to "${name}" by ${config.organizationSetBy}`);
    return { success: true };
  } catch (error) {
    console.error("[Hosts] Failed to set organization:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to set organization"
    };
  }
}
async function setOrganizationAsync(name, setBy) {
  return withLock2(() => setOrganization(name, setBy));
}
function adoptOrganization(organization, setAt, setBy) {
  try {
    let config = { hosts: [] };
    if (fs19.existsSync(HOSTS_CONFIG_PATH)) {
      const fileContent = fs19.readFileSync(HOSTS_CONFIG_PATH, "utf-8");
      config = JSON.parse(fileContent);
    }
    if (config.organization) {
      if (config.organization === organization) {
        return { success: true, adopted: false };
      }
      return {
        success: false,
        adopted: false,
        error: `Organization mismatch: local is "${config.organization}", peer is "${organization}". Cannot join incompatible networks.`
      };
    }
    config.organization = organization.toLowerCase();
    config.organizationSetAt = setAt;
    config.organizationSetBy = setBy;
    const configDir = path19.dirname(HOSTS_CONFIG_PATH);
    if (!fs19.existsSync(configDir)) {
      fs19.mkdirSync(configDir, { recursive: true });
    }
    const tmpFile = `${HOSTS_CONFIG_PATH}.tmp.${process.pid}`;
    fs19.writeFileSync(tmpFile, JSON.stringify(config, null, 2), "utf-8");
    fs19.renameSync(tmpFile, HOSTS_CONFIG_PATH);
    clearHostsCache();
    console.log(`[Hosts] Adopted organization "${organization}" from ${setBy}`);
    return { success: true, adopted: true };
  } catch (error) {
    console.error("[Hosts] Failed to adopt organization:", error);
    return {
      success: false,
      adopted: false,
      error: error instanceof Error ? error.message : "Failed to adopt organization"
    };
  }
}
async function adoptOrganizationAsync(organization, setAt, setBy) {
  return withLock2(() => adoptOrganization(organization, setAt, setBy));
}
var HOSTS_ENV_VAR, HOSTS_CONFIG_PATH, cachedHosts, cachedHostsMtimeMs, ORGANIZATION_REGEX;
var init_hosts_config = __esm({
  "src/lib/hosts-config.ts"() {
    init_file_lock();
    init_ecosystem_constants();
    HOSTS_ENV_VAR = "AIMAESTRO_HOSTS";
    HOSTS_CONFIG_PATH = statePath("hosts.json");
    cachedHosts = null;
    cachedHostsMtimeMs = null;
    ORGANIZATION_REGEX = /^[a-z][a-z0-9-]{0,61}[a-z0-9]$|^[a-z]$/;
  }
});

// src/lib/host-keys.ts
import crypto from "crypto";
import fs20 from "fs";
import path20 from "path";
function ensureHostKeysDir() {
  if (!fs20.existsSync(HOST_KEYS_DIR)) {
    fs20.mkdirSync(HOST_KEYS_DIR, { recursive: true, mode: 448 });
  }
}
function generateAndStoreKeyPair() {
  ensureHostKeysDir();
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519", {
    publicKeyEncoding: { type: "spki", format: "der" },
    privateKeyEncoding: { type: "pkcs8", format: "der" }
  });
  const privateKeyHex = privateKey.toString("hex");
  const publicKeyHex = publicKey.toString("hex");
  const privateTmp = `${PRIVATE_KEY_PATH}.tmp.${process.pid}`;
  const publicTmp = `${PUBLIC_KEY_PATH}.tmp.${process.pid}`;
  try {
    fs20.writeFileSync(privateTmp, privateKeyHex, { mode: 384 });
    fs20.renameSync(privateTmp, PRIVATE_KEY_PATH);
    fs20.writeFileSync(publicTmp, publicKeyHex, { mode: 384 });
    fs20.renameSync(publicTmp, PUBLIC_KEY_PATH);
  } catch (error) {
    try {
      fs20.unlinkSync(privateTmp);
    } catch {
    }
    try {
      fs20.unlinkSync(publicTmp);
    } catch {
    }
    const errMsg = error instanceof Error ? error.message : String(error);
    throw new Error(`[host-keys] Failed to write keypair to disk: ${errMsg}`);
  }
  console.log("[host-keys] Generated new Ed25519 host keypair");
  return { publicKeyHex, privateKeyHex };
}
function loadKeyPairFromDisk() {
  let privateKeyHex;
  let publicKeyHex;
  try {
    privateKeyHex = fs20.readFileSync(PRIVATE_KEY_PATH, "utf-8").trim();
    publicKeyHex = fs20.readFileSync(PUBLIC_KEY_PATH, "utf-8").trim();
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code !== "ENOENT") {
      console.error(`[host-keys] Failed to read key files: ${err.code}`);
    }
    return null;
  }
  if (privateKeyHex.length !== 96 || publicKeyHex.length !== 88) {
    console.error("[SECURITY] Host key files exist but appear corrupt (unexpected length), regenerating \u2014 this changes the host cryptographic identity and invalidates existing trust relationships");
    return null;
  }
  return { publicKeyHex, privateKeyHex };
}
function getOrCreateHostKeyPair() {
  if (cachedKeyPair) {
    return cachedKeyPair;
  }
  const loaded = loadKeyPairFromDisk();
  if (loaded) {
    cachedKeyPair = loaded;
    return cachedKeyPair;
  }
  cachedKeyPair = generateAndStoreKeyPair();
  return cachedKeyPair;
}
function getHostPublicKeyHex() {
  return getOrCreateHostKeyPair().publicKeyHex;
}
function signHostAttestation(data) {
  const { privateKeyHex } = getOrCreateHostKeyPair();
  try {
    const privateKeyDer = Buffer.from(privateKeyHex, "hex");
    const privateKey = crypto.createPrivateKey({
      key: privateKeyDer,
      format: "der",
      type: "pkcs8"
    });
    const signature = crypto.sign(null, Buffer.from(data), privateKey);
    return signature.toString("base64");
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    throw new Error(`[host-keys] Failed to sign attestation: ${errMsg}`);
  }
}
var HOST_KEYS_DIR, PRIVATE_KEY_PATH, PUBLIC_KEY_PATH, cachedKeyPair;
var init_host_keys = __esm({
  "src/lib/host-keys.ts"() {
    init_ecosystem_constants();
    HOST_KEYS_DIR = statePath("host-keys");
    PRIVATE_KEY_PATH = path20.join(HOST_KEYS_DIR, "private.hex");
    PUBLIC_KEY_PATH = path20.join(HOST_KEYS_DIR, "public.hex");
    cachedKeyPair = null;
  }
});

// src/types/agent.ts
function parseSessionName(tmuxName) {
  if (!tmuxName) {
    return { agentName: "", index: 0 };
  }
  const match = tmuxName.match(/^(.+)_(\d+)$/);
  if (match) {
    return { agentName: match[1], index: parseInt(match[2], 10) };
  }
  return { agentName: tmuxName, index: 0 };
}
function computeSessionName(agentName, index) {
  return index === 0 ? agentName : `${agentName}_${index}`;
}
var init_agent = __esm({
  "src/types/agent.ts"() {
  }
});

// src/lib/workdir-path-policy.ts
import { homedir as homedir2 } from "os";
import { join as join4, resolve, sep } from "path";
function isUnder2(child, parent) {
  return child === parent || child.startsWith(parent + sep);
}
function checkWorkdirPathPolicy(dir) {
  if (typeof dir !== "string" || dir.trim().length === 0) {
    return { ok: false, reason: "working directory is required (an empty one would inherit the server's own directory)" };
  }
  const resolved = resolve(dir.startsWith("~") ? dir.replace(/^~/, HOME) : dir);
  if (isUnder2(resolved, AGENTS_ROOT)) return { ok: true };
  if (BLOCKED_EXACT.has(resolved)) {
    return {
      ok: false,
      reason: resolved === resolve("/") ? "the filesystem root (/) \u2014 an agent may never own the whole filesystem" : resolved === resolve(HOME) ? `$HOME (${resolved}) \u2014 an agent may never own the user's entire home directory` : `a protected user-data root, not a project (${resolved})`
    };
  }
  if (isUnder2(resolved, INSTALL_ROOT)) {
    return {
      ok: false,
      reason: `inside the ai-maestro installation (${INSTALL_ROOT}). An agent cannot adopt the source tree of the server that manages it \u2014 that is a recursion, not a project. Use an isolated container to develop ai-maestro itself.`
    };
  }
  if (!isUnder2(resolved, HOME)) {
    return { ok: false, reason: `outside $HOME (${resolved})` };
  }
  return { ok: true };
}
var HOME, AGENTS_ROOT, INSTALL_ROOT, BLOCKED_EXACT;
var init_workdir_path_policy = __esm({
  "src/lib/workdir-path-policy.ts"() {
    HOME = homedir2();
    AGENTS_ROOT = join4(HOME, "agents");
    INSTALL_ROOT = resolve(process.cwd());
    BLOCKED_EXACT = /* @__PURE__ */ new Set([
      resolve("/"),
      resolve(HOME),
      resolve(join4(HOME, "Desktop")),
      resolve(join4(HOME, "Documents")),
      resolve(join4(HOME, "Downloads")),
      resolve(join4(HOME, "Library"))
    ]);
  }
});

// src/lib/amp-inbox-writer.ts
import * as fsSync2 from "fs";
import path21 from "path";
import os9 from "os";
function readIndex() {
  try {
    return JSON.parse(fsSync2.readFileSync(AMP_INDEX_FILE, "utf-8"));
  } catch {
    return {};
  }
}
function writeIndex(index) {
  try {
    fsSync2.mkdirSync(AMP_AGENTS_DIR, { recursive: true });
    const tmpFile = AMP_INDEX_FILE + ".tmp";
    fsSync2.writeFileSync(tmpFile, JSON.stringify(index, null, 2));
    fsSync2.renameSync(tmpFile, AMP_INDEX_FILE);
  } catch (error) {
    console.error("[AMP Index] Failed to write index:", error);
  }
}
async function removeFromIndex(agentName) {
  await withLock("amp-index", () => {
    const index = readIndex();
    delete index[agentName];
    writeIndex(index);
  });
}
async function renameInIndex(oldName, newName, agentId) {
  await withLock("amp-index", () => {
    const index = readIndex();
    delete index[oldName];
    index[newName] = agentId;
    writeIndex(index);
  });
}
var AMP_DIR, AMP_AGENTS_DIR, AMP_INDEX_FILE;
var init_amp_inbox_writer = __esm({
  "src/lib/amp-inbox-writer.ts"() {
    init_ecosystem_constants();
    init_file_lock();
    AMP_DIR = path21.join(os9.homedir(), ".agent-messaging");
    AMP_AGENTS_DIR = path21.join(AMP_DIR, "agents");
    AMP_INDEX_FILE = path21.join(AMP_AGENTS_DIR, ".index.json");
  }
});

// src/lib/ecosystem-state-paths.mjs
import { homedir as homedir3 } from "os";
import { join as join5 } from "path";
function getStateDir2() {
  return join5(homedir3(), STATE_DIR_NAME2);
}
function statePath2(...segments) {
  return join5(getStateDir2(), ...segments);
}
var STATE_DIR_NAME2;
var init_ecosystem_state_paths = __esm({
  "src/lib/ecosystem-state-paths.mjs"() {
    STATE_DIR_NAME2 = ".aimaestro";
  }
});

// src/lib/hosts-config-server.mjs
var HOSTS_CONFIG_PATH2;
var init_hosts_config_server = __esm({
  "src/lib/hosts-config-server.mjs"() {
    init_ecosystem_state_paths();
    HOSTS_CONFIG_PATH2 = statePath2("hosts.json");
  }
});

// src/lib/messageQueue.ts
import path22 from "path";
import os10 from "os";
function invalidateAgentCache(identifier) {
  if (identifier) {
    agentAddressCache.delete(identifier.toLowerCase());
  } else {
    agentAddressCache.clear();
  }
}
var AMP_AGENTS_DIR2, CLEANUP_FLAG, AGENT_CACHE_TTL_MS, agentAddressCache, _agentCacheSweepInterval;
var init_messageQueue = __esm({
  "src/lib/messageQueue.ts"() {
    init_hosts_config_server();
    init_agent_registry();
    init_agent();
    init_file_lock();
    AMP_AGENTS_DIR2 = path22.join(os10.homedir(), ".agent-messaging", "agents");
    CLEANUP_FLAG = path22.join(os10.homedir(), ".agent-messaging", ".cleanup-old-duplicates-done");
    AGENT_CACHE_TTL_MS = 5 * 60 * 1e3;
    agentAddressCache = /* @__PURE__ */ new Map();
    _agentCacheSweepInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of agentAddressCache) {
        if (now - entry.resolvedAt > AGENT_CACHE_TTL_MS) {
          agentAddressCache.delete(key);
        }
      }
    }, 5 * 60 * 1e3);
    _agentCacheSweepInterval.unref();
  }
});

// src/lib/agent-workdir-policy.ts
import { homedir as homedir4 } from "os";
import { resolve as resolve2 } from "path";
function checkAuthorizedAgentWorkdir(cwd, agentName) {
  const policy = checkWorkdirPathPolicy(cwd);
  if (!policy.ok) return policy;
  const resolved = resolve2(cwd.startsWith("~") ? cwd.replace(/^~/, HOME2) : cwd);
  if (isUnder2(resolved, AGENTS_ROOT)) return { ok: true };
  let registered = [];
  try {
    if (agentName) {
      const agent = getAgentByNameAnyHost(agentName);
      registered = agent?.workingDirectory ? [agent.workingDirectory] : [];
    } else {
      registered = loadAgents().filter((a) => !a.deletedAt && a.workingDirectory).map((a) => a.workingDirectory);
    }
  } catch (err) {
    return {
      ok: false,
      reason: `agent registry unreadable, cannot authorize external workdir (${err.message})`
    };
  }
  const authorized = registered.some((wd) => isUnder2(resolved, resolve2(wd)));
  if (!authorized) {
    return {
      ok: false,
      reason: `${resolved} is outside ${AGENTS_ROOT} and is not the registered working directory of ${agentName ? `agent "${agentName}"` : "any live agent"}. External folders must be adopted at creation time (allowExternalFolder).`
    };
  }
  return { ok: true };
}
function assertAuthorizedAgentWorkdir(cwd, agentName) {
  const verdict = checkAuthorizedAgentWorkdir(cwd, agentName);
  if (!verdict.ok) {
    throw new Error(`[agent-workdir-policy] Invalid cwd: ${verdict.reason}`);
  }
}
var HOME2;
var init_agent_workdir_policy = __esm({
  "src/lib/agent-workdir-policy.ts"() {
    init_agent_registry();
    init_workdir_path_policy();
    HOME2 = homedir4();
  }
});

// src/lib/agent-keychain-probe.ts
import path23 from "path";
import os11 from "os";
var KEYCHAIN_PROBE_VERSION, KEYCHAIN_PROBE_READY, KEYCHAIN_PROBE_BLIND, KEYCHAIN_PROBE_SCRIPT, KEYCHAIN_PROBE_INSTALL_PATH;
var init_agent_keychain_probe = __esm({
  "src/lib/agent-keychain-probe.ts"() {
    KEYCHAIN_PROBE_VERSION = 1;
    KEYCHAIN_PROBE_READY = "AIM_KC_READY";
    KEYCHAIN_PROBE_BLIND = "AIM_KC_BLIND";
    KEYCHAIN_PROBE_SCRIPT = `#!/bin/sh
# ai-maestro agent keychain preflight \u2014 version ${KEYCHAIN_PROBE_VERSION} (TRDD-CNF1X3J7)
# Can THIS pane read the Claude Code OAuth item from the login keychain? Every
# agent pane is forked by one tmux server and inherits its security session; a
# keychain-blind session makes 'claude' print "Not logged in" while the agent
# still looks alive. stdout of the secret is discarded \u2014 never echo it.
if security find-generic-password -s "Claude Code-credentials" -w >/dev/null 2>&1; then
  echo ${KEYCHAIN_PROBE_READY}
else
  echo ${KEYCHAIN_PROBE_BLIND}
fi
`;
    KEYCHAIN_PROBE_INSTALL_PATH = path23.join(
      os11.homedir(),
      ".aimaestro",
      "agent-keychain-probe.sh"
    );
  }
});

// src/lib/agent-runtime.ts
import { execFile, execFileSync as nodeExecFileSync } from "child_process";
import { promisify } from "util";
function tmuxFailure(verb, err, secrets) {
  const e = err;
  let stderr = String(e.stderr ?? "").trim().slice(0, 300);
  for (const secret of secrets) {
    if (secret.length >= 8) stderr = stderr.split(secret).join("[redacted]");
  }
  const status = e.code ?? (e.signal ? `signal ${e.signal}` : `exit ${e.status ?? "unknown"}`);
  return new Error(`[agent-runtime] tmux ${verb} failed (${status}): ${stderr}`);
}
function validateSessionName(name, label = "session name") {
  if (typeof name !== "string" || name.length === 0) {
    throw new Error(`[agent-runtime] Invalid ${label}: must be a non-empty string`);
  }
  if (name.length > 200) {
    throw new Error(`[agent-runtime] Invalid ${label}: too long`);
  }
  if (!SAFE_SESSION_NAME.test(name)) {
    throw new Error(`[agent-runtime] Invalid ${label}: ${JSON.stringify(name)} \u2014 must match ${SAFE_SESSION_NAME} (no ':', '.', '@', or other tmux target separators)`);
  }
}
function validateCwd(cwd) {
  assertAuthorizedAgentWorkdir(cwd);
}
function psChildCommands(psOutput, pid) {
  const out = [];
  for (const line of psOutput.split("\n")) {
    const m = line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/);
    if (m && Number(m[2]) === pid) out.push(m[3].split("/").pop() ?? "");
  }
  return out;
}
function sessionExistsSync(name, socketPath) {
  try {
    const args = socketPath ? ["-S", socketPath, "has-session", "-t", name] : ["has-session", "-t", name];
    nodeExecFileSync("tmux", args, { timeout: 2e3, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
function killSessionSync(name) {
  try {
    nodeExecFileSync("tmux", ["kill-session", "-t", name], { timeout: 2e3, stdio: "ignore" });
  } catch {
  }
}
function renameSessionSync(oldName, newName) {
  nodeExecFileSync("tmux", ["rename-session", "-t", oldName, newName]);
}
var execFileAsync, SAFE_SESSION_NAME, TmuxRuntime, defaultRuntime;
var init_agent_runtime = __esm({
  "src/lib/agent-runtime.ts"() {
    init_agent_workdir_policy();
    init_agent_keychain_probe();
    execFileAsync = promisify(execFile);
    SAFE_SESSION_NAME = /^[a-zA-Z0-9_-]+$/;
    TmuxRuntime = class {
      type = "tmux";
      // -- Discovery -----------------------------------------------------------
      async listSessions() {
        try {
          let stdout;
          try {
            const result = await execFileAsync("tmux", ["list-sessions"]);
            stdout = result.stdout;
          } catch {
            return [];
          }
          if (!stdout.trim()) return [];
          const lines = stdout.trim().split("\n");
          const results = [];
          for (const line of lines) {
            const match = line.match(/^([^:]+):\s+(\d+)\s+windows?\s+\(created\s+(.+?)\)/);
            if (!match) continue;
            const [, name, windows, createdStr] = match;
            const normalizedDate = createdStr.trim().replace(/\s+/g, " ");
            let createdAt;
            try {
              const parsedDate = new Date(normalizedDate);
              createdAt = isNaN(parsedDate.getTime()) ? (/* @__PURE__ */ new Date()).toISOString() : parsedDate.toISOString();
            } catch {
              createdAt = (/* @__PURE__ */ new Date()).toISOString();
            }
            let workingDirectory = "";
            try {
              const { stdout: cwdOutput } = await execFileAsync(
                "tmux",
                ["display-message", "-t", name, "-p", "#{pane_current_path}"]
              );
              workingDirectory = cwdOutput.trim();
            } catch {
              workingDirectory = "";
            }
            results.push({
              name,
              windows: parseInt(windows, 10),
              createdAt,
              workingDirectory
            });
          }
          return results;
        } catch {
          return [];
        }
      }
      // -- Existence / status --------------------------------------------------
      async sessionExists(name) {
        try {
          await execFileAsync("tmux", ["has-session", "-t", name]);
          return true;
        } catch {
          return false;
        }
      }
      async getWorkingDirectory(name) {
        try {
          const { stdout } = await execFileAsync(
            "tmux",
            ["display-message", "-t", name, "-p", "#{pane_current_path}"]
          );
          return stdout.trim();
        } catch {
          return "";
        }
      }
      async getForegroundCommand(name) {
        try {
          const { stdout } = await execFileAsync(
            "tmux",
            ["display-message", "-t", name, "-p", "#{pane_current_command}"],
            { encoding: "utf8", timeout: 3e3 }
          );
          return stdout.trim();
        } catch {
          return "";
        }
      }
      async paneChildCommands(name) {
        try {
          const { stdout: panePid } = await execFileAsync(
            "tmux",
            ["display-message", "-t", name, "-p", "#{pane_pid}"],
            { encoding: "utf8", timeout: 3e3 }
          );
          const pid = Number(panePid.trim());
          if (!Number.isInteger(pid) || pid <= 0) return null;
          const { stdout } = await execFileAsync("ps", ["-A", "-o", "pid=,ppid=,comm="], { encoding: "utf8", timeout: 3e3 });
          return psChildCommands(stdout, pid);
        } catch {
          return null;
        }
      }
      async isInCopyMode(name) {
        try {
          const { stdout } = await execFileAsync(
            "tmux",
            ["display-message", "-t", name, "-p", "#{pane_in_mode}"]
          );
          return stdout.trim() === "1";
        } catch {
          return false;
        }
      }
      async cancelCopyMode(name) {
        try {
          const inCopyMode = await this.isInCopyMode(name);
          if (inCopyMode) {
            await execFileAsync("tmux", ["send-keys", "-t", name, "q"]);
            await new Promise((resolve3) => setTimeout(resolve3, 50));
          }
        } catch {
        }
      }
      // -- Lifecycle -----------------------------------------------------------
      async createSession(name, cwd, env) {
        validateSessionName(name, "session name");
        validateCwd(cwd);
        const finalEnv = { ...env ?? {}, AIMAESTRO_AGENT: "1" };
        const args = ["new-session", "-d", "-s", name, "-c", cwd];
        for (const [key, value] of Object.entries(finalEnv)) {
          if (!/^[A-Z_][A-Z0-9_]*$/.test(key)) {
            throw new Error(`[agent-runtime] Invalid env var name: ${key}`);
          }
          args.push("-e", `${key}=${value}`);
        }
        try {
          await execFileAsync("tmux", args);
        } catch (e) {
          throw tmuxFailure(args[0], e, Object.values(finalEnv));
        }
      }
      async killSession(name) {
        let killError;
        try {
          await execFileAsync("tmux", ["kill-session", "-t", name]);
        } catch (err) {
          killError = err;
        }
        const { revokeSessionSecretForSession: revokeSessionSecretForSession2 } = await Promise.resolve().then(() => (init_agent_registry(), agent_registry_exports));
        await revokeSessionSecretForSession2(name);
        if (killError) throw killError;
      }
      async renameSession(oldName, newName) {
        validateSessionName(oldName, "old session name");
        validateSessionName(newName, "new session name");
        await execFileAsync("tmux", ["rename-session", "-t", oldName, newName]);
      }
      // -- I/O -----------------------------------------------------------------
      async sendKeys(name, keys, opts = {}) {
        const { literal = false, enter = false } = opts;
        if (literal) {
          if (enter) {
            await execFileAsync("tmux", ["send-keys", "-t", name, "-l", keys]);
            await execFileAsync("tmux", ["send-keys", "-t", name, "Enter"]);
          } else {
            await execFileAsync("tmux", ["send-keys", "-t", name, "-l", keys]);
          }
        } else {
          const args = ["send-keys", "-t", name, keys];
          if (enter) {
            args.push("Enter");
          }
          await execFileAsync("tmux", args);
        }
      }
      async capturePane(name, lines = 2e3) {
        try {
          const { stdout } = await execFileAsync(
            "tmux",
            ["capture-pane", "-t", name, "-p", "-S", `-${lines}`],
            { encoding: "utf8", timeout: 3e3 }
          );
          return stdout;
        } catch {
          try {
            const { stdout } = await execFileAsync(
              "tmux",
              ["capture-pane", "-t", name, "-p"],
              { encoding: "utf8", timeout: 3e3 }
            );
            return stdout;
          } catch {
            return "";
          }
        }
      }
      // -- Environment ---------------------------------------------------------
      async setEnvironment(name, key, value) {
        await execFileAsync("tmux", ["set-environment", "-t", name, key, value]).catch((e) => {
          throw tmuxFailure("set-environment", e, [value]);
        });
      }
      async unsetEnvironment(name, key) {
        try {
          await execFileAsync("tmux", ["set-environment", "-t", name, "-r", key]);
        } catch {
        }
      }
      // -- PTY -----------------------------------------------------------------
      getAttachCommand(name, socketPath) {
        if (socketPath) {
          return { command: "tmux", args: ["-S", socketPath, "attach-session", "-t", name] };
        }
        return { command: "tmux", args: ["attach-session", "-t", name] };
      }
    };
    defaultRuntime = new TmuxRuntime();
  }
});

// src/lib/security-config.ts
import path24 from "path";
function loadSecurityConfig() {
  if (_cached) return _cached;
  return structuredClone(DEFAULTS);
}
var CONFIG_PATH, DEFAULTS, _cached;
var init_security_config = __esm({
  "src/lib/security-config.ts"() {
    init_ecosystem_constants();
    CONFIG_PATH = path24.join(getStateDir(), "security-config.enc");
    DEFAULTS = {
      keyRotation: {
        intervalDays: 30,
        overlapDays: 7
      },
      argon2: {
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4
      },
      ibct: {
        defaultTtlSeconds: 3600,
        maxDelegationDepth: 3
      },
      ledger: {
        readOnlyOnTamper: true,
        verifyOnStartup: true,
        maxEntriesPerFile: 1e4,
        compactAfterEntries: 5e3,
        // R33/R34 staged-rollout flag — default OFF (opt-in, decision D5). Zero
        // behavior change until explicitly enabled after a clean backfill+verify.
        enforceAidAssociation: false
      },
      passwordPolicy: {
        minLength: 8,
        maxLength: 256
      },
      sessionAuth: {
        sessionTtlDays: 7,
        sudoTokenTtlSeconds: 60
      },
      rateLimiting: {
        ibctTokenRequestsPerMinute: 30,
        loginAttemptsPerMinute: 5,
        apiRequestsPerMinute: 300
      },
      agentCreation: {
        minIntervalSeconds: 10,
        maxAgentsPerHost: 50
      },
      killSwitch: {
        maxConsecutiveAuthFailures: 20,
        lockoutDurationMinutes: 30
      }
    };
    _cached = null;
  }
});

// src/lib/key-rotation.ts
import crypto2 from "crypto";
import fs21 from "fs";
import path25 from "path";
function loadMetadata() {
  try {
    return JSON.parse(fs21.readFileSync(METADATA_PATH, "utf-8"));
  } catch {
    return {
      currentKeyCreatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      previousKeyExpires: null,
      rotationCount: 0,
      lastRotatedAt: null
    };
  }
}
function saveMetadata(meta) {
  const dir = path25.dirname(METADATA_PATH);
  if (!fs21.existsSync(dir)) fs21.mkdirSync(dir, { recursive: true, mode: 448 });
  const tmp = `${METADATA_PATH}.tmp.${process.pid}`;
  fs21.writeFileSync(tmp, JSON.stringify(meta, null, 2), { mode: 384 });
  fs21.renameSync(tmp, METADATA_PATH);
}
function getPreviousPublicKeyHex() {
  const meta = loadMetadata();
  if (!meta.previousKeyExpires) return null;
  if (Date.now() > new Date(meta.previousKeyExpires).getTime()) {
    cleanupPreviousKeys();
    return null;
  }
  try {
    return fs21.readFileSync(PREVIOUS_PUB_PATH, "utf-8").trim();
  } catch {
    return null;
  }
}
function verifyWithCurrentOrPrevious(data, signatureBase64) {
  const currentPubHex = fs21.readFileSync(path25.join(HOST_KEYS_DIR2, "public.hex"), "utf-8").trim();
  if (verifyWithKey(data, signatureBase64, currentPubHex)) return true;
  const prevPubHex = getPreviousPublicKeyHex();
  if (prevPubHex && verifyWithKey(data, signatureBase64, prevPubHex)) return true;
  return false;
}
function verifyWithKey(data, signatureBase64, publicKeyHex) {
  try {
    const publicKey = crypto2.createPublicKey({
      key: Buffer.from(publicKeyHex, "hex"),
      format: "der",
      type: "spki"
    });
    return crypto2.verify(null, Buffer.from(data), publicKey, Buffer.from(signatureBase64, "base64"));
  } catch (err) {
    console.error("[key-rotation] Signature verification error (not a mismatch \u2014 crypto error):", err instanceof Error ? err.message : err);
    return false;
  }
}
function cleanupPreviousKeys() {
  try {
    fs21.unlinkSync(PREVIOUS_PRIV_PATH);
  } catch {
  }
  try {
    fs21.unlinkSync(PREVIOUS_PUB_PATH);
  } catch {
  }
  const meta = loadMetadata();
  meta.previousKeyExpires = null;
  saveMetadata(meta);
}
var HOST_KEYS_DIR2, METADATA_PATH, PREVIOUS_PUB_PATH, PREVIOUS_PRIV_PATH, JOURNAL_PATH;
var init_key_rotation = __esm({
  "src/lib/key-rotation.ts"() {
    init_ecosystem_constants();
    init_security_config();
    init_file_lock();
    HOST_KEYS_DIR2 = path25.join(getStateDir(), "host-keys");
    METADATA_PATH = path25.join(HOST_KEYS_DIR2, "rotation-metadata.json");
    PREVIOUS_PUB_PATH = path25.join(HOST_KEYS_DIR2, "previous-public.hex");
    PREVIOUS_PRIV_PATH = path25.join(HOST_KEYS_DIR2, "previous-private.hex");
    JOURNAL_PATH = path25.join(HOST_KEYS_DIR2, "rotation-journal.json");
  }
});

// src/lib/signed-ledger.ts
import crypto3 from "crypto";
import fs22 from "fs";
import path26 from "path";
function blake2bTrunc256(data) {
  return crypto3.createHash("blake2b512").update(data).digest().subarray(0, 32).toString("hex");
}
function canonicalize(entry) {
  const base = [
    entry.seq,
    entry.ts,
    entry.prevHash,
    entry.op,
    entry.path,
    entry.diff,
    entry.signerHostId,
    entry.signerKeyFingerprint
  ];
  const hasAuth = entry.authAction !== void 0 || entry.authAgentId !== void 0 || entry.authActor !== void 0;
  if (hasAuth) {
    base.push(entry.authAction ?? null, entry.authAgentId ?? null, entry.authActor ?? null);
  }
  return JSON.stringify(base);
}
function computeEntryHash(entry) {
  return blake2bTrunc256(canonicalize(entry) + entry.signature);
}
function hostKeyFingerprint() {
  const pubHex = getHostPublicKeyHex();
  return blake2bTrunc256(pubHex).substring(0, 32);
}
function previousHostKeyFingerprint() {
  const prevPubHex = getPreviousPublicKeyHex();
  return prevPubHex ? blake2bTrunc256(prevPubHex).substring(0, 32) : null;
}
var GENESIS_HASH, SignedLedger;
var init_signed_ledger = __esm({
  "src/lib/signed-ledger.ts"() {
    init_host_keys();
    init_file_lock();
    init_hosts_config();
    init_key_rotation();
    init_security_config();
    GENESIS_HASH = "0".repeat(64);
    SignedLedger = class {
      filePath;
      lockName;
      entries = [];
      loaded = false;
      constructor(registryPath2) {
        const dir = path26.dirname(registryPath2);
        const base = path26.basename(registryPath2, path26.extname(registryPath2));
        this.filePath = path26.join(dir, `${base}.ledger.json`);
        this.lockName = `ledger:${base}`;
      }
      ensureLoaded() {
        if (this.loaded) return;
        try {
          const raw = fs22.readFileSync(this.filePath, "utf-8");
          const parsed = JSON.parse(raw);
          if (parsed.version !== 1) {
            throw new Error(`Unsupported ledger version: ${parsed.version}`);
          }
          if (!Array.isArray(parsed.entries)) {
            throw new Error(`Corrupt ledger: 'entries' is not an array in ${this.filePath}`);
          }
          this.entries = parsed.entries;
        } catch (err) {
          if (err.code === "ENOENT") {
            this.entries = [];
          } else {
            throw err;
          }
        }
        this.loaded = true;
      }
      persist() {
        const dir = path26.dirname(this.filePath);
        if (!fs22.existsSync(dir)) {
          fs22.mkdirSync(dir, { recursive: true });
        }
        const data = { version: 1, entries: this.entries };
        const json2 = JSON.stringify(data, null, 2);
        const tmpPath = `${this.filePath}.tmp.${process.pid}.${Date.now()}`;
        fs22.writeFileSync(tmpPath, json2, { mode: 384 });
        fs22.renameSync(tmpPath, this.filePath);
      }
      lastHash() {
        if (this.entries.length === 0) return GENESIS_HASH;
        return computeEntryHash(this.entries[this.entries.length - 1]);
      }
      async append(op, registryPath2, diff, opts) {
        const release = await acquireLock2(this.lockName);
        try {
          this.loaded = false;
          this.ensureLoaded();
          const partial = {
            seq: this.nextSeq(),
            ts: (/* @__PURE__ */ new Date()).toISOString(),
            prevHash: this.lastHash(),
            op,
            path: registryPath2,
            diff,
            signerHostId: getSelfHostId(),
            signerKeyFingerprint: hostKeyFingerprint(),
            // Only set fields when defined — preserves omit-when-absent
            // canonicalization semantics (see canonicalize() above).
            ...opts?.authAction !== void 0 && { authAction: opts.authAction },
            ...opts?.authAgentId !== void 0 && { authAgentId: opts.authAgentId },
            ...opts?.authActor !== void 0 && { authActor: opts.authActor }
          };
          const signature = signHostAttestation(canonicalize(partial));
          const entry = { ...partial, signature };
          this.entries.push(entry);
          const cfg = loadSecurityConfig().ledger;
          if (this.entries.length > cfg.maxEntriesPerFile) {
            this.rotateLedger();
          }
          this.persist();
          return entry;
        } finally {
          release();
        }
      }
      async verify() {
        const release = await acquireLock2(this.lockName);
        try {
          this.loaded = false;
          this.ensureLoaded();
          const localFingerprint = hostKeyFingerprint();
          const prevFingerprint = previousHostKeyFingerprint();
          const first = this.entries[0];
          let expectedSeq = first?.seq ?? 0;
          let expectedPrevHash = first && first.seq === 0 ? GENESIS_HASH : first?.prevHash ?? GENESIS_HASH;
          for (let i = 0; i < this.entries.length; i++) {
            const entry = this.entries[i];
            if (entry.prevHash !== expectedPrevHash) {
              return {
                ok: false,
                seq: entry.seq,
                reason: `Hash chain broken at index ${i}: expected prevHash ${expectedPrevHash.substring(0, 16)}\u2026, got ${entry.prevHash.substring(0, 16)}\u2026`
              };
            }
            if (entry.seq !== expectedSeq) {
              return {
                ok: false,
                seq: entry.seq,
                reason: `Sequence gap: entry at index ${i} has seq ${entry.seq}, expected ${expectedSeq}`
              };
            }
            const canon = canonicalize(entry);
            try {
              const fpr = entry.signerKeyFingerprint;
              if (fpr === localFingerprint || prevFingerprint !== null && fpr === prevFingerprint) {
                if (!verifyWithCurrentOrPrevious(canon, entry.signature)) {
                  return { ok: false, seq: entry.seq, reason: `Invalid signature at index ${i}` };
                }
              }
            } catch {
              return { ok: false, seq: entry.seq, reason: `Signature verification threw at index ${i}` };
            }
            expectedPrevHash = computeEntryHash(entry);
            expectedSeq = entry.seq + 1;
          }
          return { ok: true };
        } finally {
          release();
        }
      }
      // ─── Lock-free read methods (REG-MIN-01) ───────────────────────────────
      // The three read methods below — `stats`, `getEntries`, `getEntriesForPath` —
      // intentionally do NOT acquire `withLock(\`ledger:${this.base}\`, ...)`. They
      // are diagnostic / audit-trail queries, not security-gating reads, and the
      // performance cost of holding the ledger lock for every read would be
      // significant when the ledger contains thousands of entries.
      //
      // Concurrent `append()` calls DO acquire the lock and rebuild
      // `this.entries` after force-reloading. A reader that arrives during an
      // append therefore sees one of two consistent snapshots — never a partial
      // mutation, because `this.entries` is replaced by reference, not patched.
      // That's good enough for stats/audit. The only cost is eventual
      // consistency — a reader may see an entry count that is one or two behind
      // a just-completed append. For the current use cases (admin dashboard,
      // ledger-rotate decision, audit export) that's acceptable.
      //
      // The append-only invariant itself — entries are signed, hashes chain,
      // never mutated — is enforced under the lock in `append()` and `rotateLedger()`.
      // No reader can corrupt the ledger.
      stats() {
        this.ensureLoaded();
        const last = this.entries[this.entries.length - 1];
        return {
          entryCount: this.entries.length,
          lastSeq: last?.seq ?? -1,
          lastTs: last?.ts ?? "",
          rootHash: this.lastHash()
        };
      }
      getEntries() {
        this.ensureLoaded();
        return this.entries;
      }
      getEntriesForPath(registryPath2) {
        this.ensureLoaded();
        return this.entries.filter((e) => e.path === registryPath2);
      }
      /**
       * The next sequence number.
       *
       * MUST come from the LAST ENTRY'S seq, never from `entries.length`.
       * rotateLedger() truncates `this.entries` to a TAIL, so after the first
       * rotation the array length no longer counts every entry ever written.
       * Deriving seq from the length therefore RESTARTED the counter mid-file:
       * the live registry ledger grew to seq 10000, rotated down to 5000 kept
       * entries, and the next append was numbered 5000 again — a duplicate of a
       * seq already archived. verify() then reports a permanent "Sequence gap"
       * and the whole server drops into READ-ONLY mode, 503-ing every write.
       *
       * Behaviour is identical on a ledger that has never rotated (there,
       * last.seq + 1 === entries.length), so this only changes the rotated case,
       * which was broken.
       */
      nextSeq() {
        const last = this.entries[this.entries.length - 1];
        return last ? last.seq + 1 : 0;
      }
      rotateLedger() {
        const cfg = loadSecurityConfig().ledger;
        if (!Number.isInteger(cfg.compactAfterEntries) || cfg.compactAfterEntries <= 0 || cfg.compactAfterEntries >= cfg.maxEntriesPerFile) {
          throw new Error(
            `[signed-ledger] Invalid rotation config: compactAfterEntries (${cfg.compactAfterEntries}) must be a positive integer strictly less than maxEntriesPerFile (${cfg.maxEntriesPerFile})`
          );
        }
        const archivePath = this.filePath.replace(".ledger.json", `.ledger.${Date.now()}.archive.json`);
        const archiveEntries = this.entries.slice(0, this.entries.length - cfg.compactAfterEntries);
        const keepEntries = this.entries.slice(this.entries.length - cfg.compactAfterEntries);
        const archiveData = { version: 1, entries: archiveEntries };
        const archiveTmp = `${archivePath}.tmp.${process.pid}`;
        fs22.writeFileSync(archiveTmp, JSON.stringify(archiveData), { mode: 384 });
        fs22.renameSync(archiveTmp, archivePath);
        this.entries = keepEntries;
        console.log(`[signed-ledger] Rotated: archived ${archiveEntries.length} entries to ${path26.basename(archivePath)}, keeping ${keepEntries.length}`);
      }
    };
  }
});

// src/lib/ledger-emit.ts
function emitAgentOp(op, diff, auth) {
  const opts = auth ? {
    authAction: auth.action,
    authAgentId: auth.agentId ?? void 0,
    authActor: auth.actor
  } : void 0;
  registryLedger.append(op, "agents/registry.json", diff, opts).catch((err) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[ledger-emit] AUDIT GAP: ${op} on agents/registry.json NOT recorded: ${msg}`);
  });
}
var init_ledger_emit = __esm({
  "src/lib/ledger-emit.ts"() {
    init_agent_registry();
  }
});

// src/lib/aid-ledger-authority.ts
var aid_ledger_authority_exports = {};
__export(aid_ledger_authority_exports, {
  invalidateRecoveryCache: () => invalidateRecoveryCache,
  isAidAssociated: () => isAidAssociated,
  reconstructAgentAuthState: () => reconstructAgentAuthState,
  recordAidAssociation: () => recordAidAssociation,
  recordAidReissue: () => recordAidReissue,
  recordAidRevocation: () => recordAidRevocation,
  recordForeignApproval: () => recordForeignApproval
});
import fs23 from "fs";
import path27 from "path";
function getRecoveryCachePath() {
  return path27.join(getStateDir(), "aid-recovery-cache.json");
}
function loadRecoveryCache() {
  const p = getRecoveryCachePath();
  try {
    if (!fs23.existsSync(p)) return { version: 1, rows: {} };
    const parsed = JSON.parse(fs23.readFileSync(p, "utf-8"));
    if (parsed && parsed.version === 1 && parsed.rows && typeof parsed.rows === "object") {
      return parsed;
    }
    return { version: 1, rows: {} };
  } catch {
    return { version: 1, rows: {} };
  }
}
function writeRecoveryCache(cache) {
  const p = getRecoveryCachePath();
  try {
    const dir = path27.dirname(p);
    if (!fs23.existsSync(dir)) fs23.mkdirSync(dir, { recursive: true });
    const tmp = `${p}.tmp.${process.pid}.${Date.now()}`;
    fs23.writeFileSync(tmp, JSON.stringify(cache, null, 2), { mode: 384 });
    fs23.renameSync(tmp, p);
  } catch (err) {
    console.warn(
      "[aid-ledger-authority] recovery-cache write failed (non-fatal):",
      err instanceof Error ? err.message : err
    );
  }
}
function cacheGet(fingerprint) {
  return loadRecoveryCache().rows[fingerprint];
}
function cachePut(fingerprint, row) {
  const cache = loadRecoveryCache();
  cache.rows[fingerprint] = row;
  writeRecoveryCache(cache);
}
function invalidateRecoveryCache(fingerprint) {
  try {
    if (fingerprint === void 0) {
      const p = getRecoveryCachePath();
      if (fs23.existsSync(p)) fs23.unlinkSync(p);
      return;
    }
    const cache = loadRecoveryCache();
    if (fingerprint in cache.rows) {
      delete cache.rows[fingerprint];
      writeRecoveryCache(cache);
    }
  } catch {
  }
}
function getRegistryLedgerDir() {
  return path27.join(getStateDir(), "agents");
}
function getAllRegistryEntries() {
  const dir = getRegistryLedgerDir();
  const entries = [];
  try {
    if (fs23.existsSync(dir)) {
      const archiveFiles = fs23.readdirSync(dir).filter((f) => /^registry\.ledger\.\d+\.archive\.json$/.test(f)).sort((a, b) => {
        const ta = Number(a.match(/\.ledger\.(\d+)\.archive\.json$/)?.[1] ?? 0);
        const tb = Number(b.match(/\.ledger\.(\d+)\.archive\.json$/)?.[1] ?? 0);
        return ta - tb;
      });
      for (const f of archiveFiles) {
        try {
          const parsed = JSON.parse(fs23.readFileSync(path27.join(dir, f), "utf-8"));
          if (parsed && Array.isArray(parsed.entries)) {
            entries.push(...parsed.entries);
          }
        } catch {
        }
      }
    }
  } catch {
  }
  try {
    entries.push(...registryLedger.getEntries());
  } catch (err) {
    console.warn(
      "[aid-ledger-authority] could not read live registry ledger:",
      err instanceof Error ? err.message : err
    );
  }
  return entries;
}
function readAidBindingFromEntry(entry) {
  if (entry.op !== "aid_associate" && entry.op !== "aid_reissue" && entry.op !== "aid_revoke") {
    return null;
  }
  for (const patch of entry.diff) {
    if ((patch.op === "add" || patch.op === "replace") && patch.path.startsWith("/aid/")) {
      const v = patch.value;
      if (!v || typeof v !== "object") continue;
      const agentId = typeof v.agentId === "string" ? v.agentId : void 0;
      const fingerprint = typeof v.fingerprint === "string" && v.fingerprint || typeof v.newFingerprint === "string" && v.newFingerprint || decodeURIComponent(patch.path.slice("/aid/".length));
      if (!agentId || !fingerprint) continue;
      const revoked = entry.op === "aid_revoke" || v.revoked === true;
      return { agentId, fingerprint, revoked };
    }
  }
  return null;
}
function isAidAssociated(fingerprint) {
  if (!fingerprint) return { ok: false };
  const cached = cacheGet(fingerprint);
  if (cached) {
    return { ok: !cached.revoked, agentId: cached.agentId, revoked: cached.revoked };
  }
  let last = null;
  for (const entry of getAllRegistryEntries()) {
    const binding = readAidBindingFromEntry(entry);
    if (binding && binding.fingerprint === fingerprint) {
      last = binding;
    }
  }
  if (!last) {
    return { ok: false };
  }
  cachePut(fingerprint, {
    agentId: last.agentId,
    governanceTitle: "",
    teamId: null,
    revoked: last.revoked
  });
  return { ok: !last.revoked, agentId: last.agentId, revoked: last.revoked };
}
function reconstructAgentAuthState(fingerprint) {
  if (!fingerprint) return null;
  const allEntries = getAllRegistryEntries();
  let binding = null;
  for (const entry of allEntries) {
    const b = readAidBindingFromEntry(entry);
    if (b && b.fingerprint === fingerprint) binding = b;
  }
  if (!binding || binding.revoked) return null;
  const agentId = binding.agentId;
  let governanceTitle = null;
  let teamId = null;
  let teamSeen = false;
  for (const entry of allEntries) {
    if (entry.op === "change_title") {
      const t = extractTitleForAgent(entry, agentId);
      if (t !== void 0) governanceTitle = t;
    } else if (entry.op === "change_team") {
      const tm = extractTeamForAgent(entry, agentId);
      if (tm !== void 0) {
        teamId = tm;
        teamSeen = true;
      }
    } else if (entry.op === "create_agent") {
      const created = extractCreateForAgent(entry, agentId);
      if (created) {
        if (governanceTitle === null && created.governanceTitle != null) governanceTitle = created.governanceTitle;
        if (!teamSeen && created.team !== void 0) {
          teamId = created.team;
        }
      }
    }
  }
  const recovered = {
    agentId,
    governanceTitle: governanceTitle ?? "autonomous",
    teamId,
    fingerprint
  };
  cachePut(fingerprint, {
    agentId,
    governanceTitle: recovered.governanceTitle,
    teamId: recovered.teamId,
    revoked: false
  });
  return recovered;
}
function extractTitleForAgent(entry, agentId) {
  for (const patch of entry.diff) {
    if ((patch.op === "replace" || patch.op === "add") && patch.path === `/agents/${agentId}/governanceTitle`) {
      return typeof patch.value === "string" ? patch.value : void 0;
    }
  }
  return void 0;
}
function extractTeamForAgent(entry, agentId) {
  for (const patch of entry.diff) {
    if ((patch.op === "replace" || patch.op === "add") && patch.path === `/agents/${agentId}/team`) {
      const v = patch.value;
      return typeof v === "string" ? v : null;
    }
  }
  return void 0;
}
function extractCreateForAgent(entry, agentId) {
  for (const patch of entry.diff) {
    if (patch.op === "add" && patch.path === `/agents/${agentId}`) {
      const v = patch.value;
      if (!v || typeof v !== "object") return null;
      return {
        governanceTitle: typeof v.governanceTitle === "string" ? v.governanceTitle : null,
        team: typeof v.team === "string" ? v.team : null
      };
    }
  }
  return null;
}
function emitAidOp(op, diff, fingerprint, action, agentId, actor) {
  try {
    emitAgentOp(op, diff, { action, agentId, actor });
  } catch (err) {
    console.error(
      `[aid-ledger-authority] AUDIT GAP: ${op} NOT recorded:`,
      err instanceof Error ? err.message : err
    );
  }
  invalidateRecoveryCache(fingerprint);
}
function recordAidAssociation(agentId, fingerprint, hostId, opts) {
  if (!agentId || !fingerprint) return;
  const existing = isAidAssociated(fingerprint);
  if (existing.ok && existing.agentId === agentId && !existing.revoked) {
    return;
  }
  const value = {
    agentId,
    fingerprint,
    hostId,
    kind: "agent",
    issuedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  if (opts?.backfill) value.backfill = true;
  emitAidOp(
    "aid_associate",
    [{ op: "add", path: `/aid/${encodeURIComponent(fingerprint)}`, value }],
    fingerprint,
    opts?.backfill ? "aid-associate-backfill" : "aid-associate",
    agentId,
    opts?.actor ?? "system"
  );
}
function recordAidReissue(agentId, oldFingerprint, newFingerprint, sourceHostId, actor = "user") {
  if (!agentId || !newFingerprint) return;
  const value = {
    agentId,
    oldFingerprint,
    newFingerprint,
    sourceHostId,
    issuedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  emitAidOp(
    "aid_reissue",
    [{ op: "replace", path: `/aid/${encodeURIComponent(newFingerprint)}`, value }],
    newFingerprint,
    "aid-reissue",
    agentId,
    actor
  );
  invalidateRecoveryCache(oldFingerprint);
  recordAidAssociation(agentId, newFingerprint, sourceHostId, { actor });
}
function recordForeignApproval(fingerprint, kind, sourceHostId, approvedBy, actor = "user") {
  if (!fingerprint) return;
  const value = {
    fingerprint,
    kind,
    sourceHostId,
    approvedBy,
    decidedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  emitAidOp(
    "aid_approve_foreign",
    [{ op: "add", path: `/aid-approval/${encodeURIComponent(fingerprint)}`, value }],
    fingerprint,
    "aid-approve-foreign",
    null,
    actor
  );
}
function recordAidRevocation(agentId, fingerprint, reason, actor = "user") {
  if (!fingerprint) return;
  const value = {
    agentId,
    fingerprint,
    revoked: true,
    reason,
    revokedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  emitAidOp(
    "aid_revoke",
    [{ op: "replace", path: `/aid/${encodeURIComponent(fingerprint)}`, value }],
    fingerprint,
    "aid-revoke",
    agentId,
    actor
  );
}
var init_aid_ledger_authority = __esm({
  "src/lib/aid-ledger-authority.ts"() {
    init_ecosystem_constants();
    init_agent_registry();
    init_ledger_emit();
  }
});

// src/lib/agent-registry.ts
var agent_registry_exports = {};
__export(agent_registry_exports, {
  DEFAULT_AI_MAESTRO_SKILLS: () => DEFAULT_AI_MAESTRO_SKILLS,
  SYSTEM_HELPER_NAMES: () => SYSTEM_HELPER_NAMES,
  addAMPAddress: () => addAMPAddress,
  addCustomSkill: () => addCustomSkill,
  addEmailAddress: () => addEmailAddress,
  addMarketplaceSkills: () => addMarketplaceSkills,
  addSessionToAgent: () => addSessionToAgent,
  checkLocalAgentExists: () => checkLocalAgentExists,
  checkMeshAgentExists: () => checkMeshAgentExists,
  createAgent: () => createAgent,
  deleteAgent: () => deleteAgent,
  deleteAgentBySession: () => deleteAgentBySession,
  diagnoseHostIds: () => diagnoseHostIds,
  findAgentByAMPAddress: () => findAgentByAMPAddress,
  findAgentByEmail: () => findAgentByEmail,
  getAMPAddressIndex: () => getAMPAddressIndex,
  getAMPRegisteredAgents: () => getAMPRegisteredAgents,
  getAgent: () => getAgent,
  getAgentAMPAddresses: () => getAgentAMPAddresses,
  getAgentByAlias: () => getAgentByAlias,
  getAgentByAliasAnyHost: () => getAgentByAliasAnyHost,
  getAgentByLabel: () => getAgentByLabel,
  getAgentByLabelAnyHost: () => getAgentByLabelAnyHost,
  getAgentByName: () => getAgentByName,
  getAgentByNameAnyHost: () => getAgentByNameAnyHost,
  getAgentByPartialName: () => getAgentByPartialName,
  getAgentBySession: () => getAgentBySession,
  getAgentEmailAddresses: () => getAgentEmailAddresses,
  getAgentSkills: () => getAgentSkills,
  getAgentsByHost: () => getAgentsByHost,
  getEmailIndex: () => getEmailIndex,
  getLegacyAgents: () => getLegacyAgents,
  incrementAgentMetric: () => incrementAgentMetric,
  isEmailAddressAvailableLocally: () => isEmailAddressAvailableLocally,
  linkSession: () => linkSession,
  listAgents: () => listAgents,
  loadAgents: () => loadAgents,
  loadAgentsLoud: () => loadAgentsLoud,
  loadAgentsStrict: () => loadAgentsStrict,
  markAgentAsAMPRegistered: () => markAgentAsAMPRegistered,
  needsHostIdNormalization: () => needsHostIdNormalization,
  normalizeAllAgentHostIds: () => normalizeAllAgentHostIds,
  normalizeHostId: () => normalizeHostId,
  recordClaudeSessionId: () => recordClaudeSessionId,
  registryLedger: () => registryLedger,
  removeAMPAddress: () => removeAMPAddress,
  removeCustomSkill: () => removeCustomSkill,
  removeEmailAddress: () => removeEmailAddress,
  removeMarketplaceSkills: () => removeMarketplaceSkills,
  removeSessionFromAgent: () => removeSessionFromAgent,
  renameAgent: () => renameAgent,
  renameAgentSession: () => renameAgentSession,
  resolveAlias: () => resolveAlias,
  revokeSessionSecret: () => revokeSessionSecret,
  revokeSessionSecretForSession: () => revokeSessionSecretForSession,
  saveAgents: () => saveAgents,
  searchAgents: () => searchAgents,
  unlinkSession: () => unlinkSession,
  updateAMPAddress: () => updateAMPAddress,
  updateAgent: () => updateAgent,
  updateAgentMetrics: () => updateAgentMetrics,
  updateAgentStatus: () => updateAgentStatus,
  updateAgentWorkingDirectory: () => updateAgentWorkingDirectory,
  updateAiMaestroSkills: () => updateAiMaestroSkills,
  updateEmailAddress: () => updateEmailAddress
});
import fs24 from "fs";
import path28 from "path";
import os12 from "os";
function assertAgentNameAllowed(name) {
  if (SYSTEM_HELPER_NAMES.has(name)) {
    throw new Error(`"${name}" is a reserved system helper name and cannot be registered as an agent`);
  }
}
function computeHash(str3) {
  let hash = 0;
  for (let i = 0; i < str3.length; i++) {
    const char = str3.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash;
}
function getGenderFromId(agentId) {
  const hash = computeHash(agentId);
  return Math.abs(hash >> 8) % 2 === 0 ? "male" : "female";
}
function getUsedLabelsAndAvatars(hostId) {
  const agents = loadAgents().filter((a) => !a.deletedAt);
  const labels = /* @__PURE__ */ new Set();
  const avatars = /* @__PURE__ */ new Set();
  for (const agent of agents) {
    if (agent.hostId === hostId) {
      if (agent.label) labels.add(agent.label);
      if (agent.avatar) avatars.add(agent.avatar);
    }
  }
  return { labels, avatars };
}
function generateUniquePersonaName(agentId, usedLabels) {
  const hash = computeHash(agentId);
  const isMale = getGenderFromId(agentId) === "male";
  const names = isMale ? MALE_NAMES : FEMALE_NAMES;
  let index = Math.abs(hash) % names.length;
  let attempts = 0;
  while (usedLabels.has(names[index]) && attempts < names.length) {
    index = (index + 1) % names.length;
    attempts++;
  }
  let result = names[index];
  if (usedLabels.has(result)) {
    let suffix = 2;
    while (usedLabels.has(`${result}-${suffix}`)) suffix++;
    result = `${result}-${suffix}`;
  }
  return result;
}
function generateUniqueAvatarUrl(agentId, usedAvatars) {
  const hash = computeHash(agentId);
  const gender = getGenderFromId(agentId) === "male" ? "men" : "women";
  let index = Math.abs(hash) % 100;
  let attempts = 0;
  while (attempts < 100) {
    const url = `/avatars/${gender}_${index.toString().padStart(2, "0")}.jpg`;
    if (!usedAvatars.has(url)) {
      return url;
    }
    index = (index + 1) % 100;
    attempts++;
  }
  return `/avatars/${gender}_${(Math.abs(hash) % 100).toString().padStart(2, "0")}.jpg`;
}
function ensureAgentsDir() {
  if (!fs24.existsSync(AGENTS_DIR)) {
    fs24.mkdirSync(AGENTS_DIR, { recursive: true });
  }
}
function loadAgents() {
  try {
    ensureAgentsDir();
    if (!fs24.existsSync(REGISTRY_FILE)) {
      _cachedAgents = null;
      _cachedMtimeMs = 0;
      return [];
    }
    const stat3 = fs24.statSync(REGISTRY_FILE);
    if (_cachedAgents && stat3.mtimeMs === _cachedMtimeMs) {
      return _cachedAgents;
    }
    const data = fs24.readFileSync(REGISTRY_FILE, "utf-8");
    const agents = JSON.parse(data);
    if (!Array.isArray(agents)) return [];
    if (!_claudeArgsMigrationDone) {
      let needsMigration = false;
      for (const agent of agents) {
        if (agent.claudeArgs && !agent.programArgs) {
          agent.programArgs = agent.claudeArgs;
          delete agent.claudeArgs;
          needsMigration = true;
        }
      }
      for (const agent of agents) {
        if ("role" in agent) {
          delete agent.role;
          needsMigration = true;
        }
      }
      if (needsMigration) {
        void withLock("agents", async () => {
          saveAgents(agents);
        }).then(() => console.log("[Agent Registry] Migrated registry (claudeArgs \u2192 programArgs; role field stripped) (locked)")).catch((err) => console.error("[Agent Registry] Migration save failed:", err));
      }
      _claudeArgsMigrationDone = true;
    }
    _cachedAgents = agents;
    _cachedMtimeMs = stat3.mtimeMs;
    return agents;
  } catch (error) {
    console.error("[agent-registry] loadAgents failed \u2014 returning empty list:", error);
    return [];
  }
}
function loadAgentsStrict() {
  if (!fs24.existsSync(REGISTRY_FILE)) return [];
  try {
    const stat3 = fs24.statSync(REGISTRY_FILE);
    if (_cachedAgents && stat3.mtimeMs === _cachedMtimeMs) return _cachedAgents;
    const parsed = JSON.parse(fs24.readFileSync(REGISTRY_FILE, "utf-8"));
    if (!Array.isArray(parsed)) throw new Error("registry is not a JSON array");
    return parsed;
  } catch (error) {
    throw new Error(`agent registry ${REGISTRY_FILE} is unreadable: ${error instanceof Error ? error.message : String(error)}`);
  }
}
async function loadAgentsLoud() {
  const read = await readJsonArray(REGISTRY_FILE);
  if (read.ok) {
    return { ok: true, agents: read.data };
  }
  return { ok: false, reason: read.reason, error: read.error };
}
function saveAgents(agents) {
  if (fs24.existsSync(REGISTRY_FILE)) {
    loadAgentsStrict();
  }
  try {
    ensureAgentsDir();
    const prevAgents = _cachedAgents ?? [];
    const diff = (0, import_fast_json_patch.compare)(prevAgents, agents);
    const op = prevAgents.length === 0 && agents.length > 0 ? "create" : agents.length < prevAgents.length ? "delete" : "update";
    const data = JSON.stringify(agents, null, 2);
    const tmpPath = `${REGISTRY_FILE}.tmp.${process.pid}`;
    fs24.writeFileSync(tmpPath, data, "utf-8");
    fs24.renameSync(tmpPath, REGISTRY_FILE);
    const stat3 = fs24.statSync(REGISTRY_FILE);
    _cachedAgents = agents;
    _cachedMtimeMs = stat3.mtimeMs;
    if (diff.length > 0) {
      registryLedger.append(op, "agents/registry.json", diff).catch((err) => {
        console.error("[signed-ledger] AUDIT GAP: registry mutation NOT recorded in ledger:", err instanceof Error ? err.message : err);
      });
    }
    return true;
  } catch (error) {
    console.error("Failed to save agents:", error);
    return false;
  }
}
function getAgent(id, includeDeleted = false) {
  const agents = loadAgents();
  const agent = agents.find((a) => a.id === id) || null;
  if (agent && agent.deletedAt && !includeDeleted) return null;
  return agent;
}
function getAgentByName(name, hostId) {
  const agents = loadAgents();
  const normalizedName = name.toLowerCase();
  if (hostId) {
    return agents.find(
      (a) => !a.deletedAt && a.name?.toLowerCase() === normalizedName && a.hostId?.toLowerCase() === hostId.toLowerCase()
    ) || null;
  }
  const selfHostId = getSelfHostId().toLowerCase();
  return agents.find(
    (a) => !a.deletedAt && a.name?.toLowerCase() === normalizedName && a.hostId?.toLowerCase() === selfHostId
  ) || null;
}
function getAgentByNameAnyHost(name) {
  const agents = loadAgents();
  return agents.find((a) => !a.deletedAt && a.name?.toLowerCase() === name.toLowerCase()) || null;
}
function getAgentByAlias(alias, hostId) {
  const agents = loadAgents();
  const normalizedAlias = alias.toLowerCase();
  const targetHostId = hostId?.toLowerCase() || getSelfHostId().toLowerCase();
  return agents.find(
    (a) => !a.deletedAt && (a.name?.toLowerCase() === normalizedAlias || a.alias?.toLowerCase() === normalizedAlias) && a.hostId?.toLowerCase() === targetHostId
  ) || null;
}
function getAgentByAliasAnyHost(alias) {
  const agents = loadAgents();
  const normalizedAlias = alias.toLowerCase();
  return agents.find(
    (a) => !a.deletedAt && (a.name?.toLowerCase() === normalizedAlias || a.alias?.toLowerCase() === normalizedAlias)
  ) || null;
}
function getAgentByLabel(label, hostId) {
  const agents = loadAgents();
  const normalizedLabel = label.toLowerCase();
  const targetHostId = (hostId || getSelfHostId()).toLowerCase();
  return agents.find(
    (a) => !a.deletedAt && a.label?.toLowerCase() === normalizedLabel && a.hostId?.toLowerCase() === targetHostId
  ) || null;
}
function getAgentByLabelAnyHost(label) {
  const agents = loadAgents();
  const normalizedLabel = label.toLowerCase();
  return agents.find((a) => !a.deletedAt && a.label?.toLowerCase() === normalizedLabel) || null;
}
function getAgentByPartialName(partialName) {
  const agents = loadAgents();
  const lower = partialName.toLowerCase();
  const matches = agents.filter((a) => {
    if (a.deletedAt) return false;
    const agentName = a.name || a.alias || "";
    const segments = agentName.split(/[-_]/);
    return segments.length > 1 && segments[segments.length - 1].toLowerCase() === lower;
  });
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  const selfId = getSelfHostId()?.toLowerCase();
  const selfHostMatch = selfId ? matches.find((a) => (a.hostId || "").toLowerCase() === selfId) : null;
  return selfHostMatch || matches[0];
}
function getAgentBySession(sessionName, hostId) {
  const byFullName = getAgentByName(sessionName, hostId);
  if (byFullName) return byFullName;
  const { agentName } = parseSessionName(sessionName);
  const byName = getAgentByName(agentName, hostId);
  if (byName) return byName;
  const atIdx = sessionName.indexOf("@");
  if (atIdx > 0) {
    const possibleId = sessionName.substring(0, atIdx);
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(possibleId)) {
      return getAgent(possibleId) || null;
    }
  }
  return null;
}
async function createAgent(request) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const agentName = (request.name || request.alias)?.toLowerCase();
    if (!agentName) {
      throw new Error("Agent name is required");
    }
    assertAgentNameAllowed(agentName);
    const deploymentType = request.deploymentType || "local";
    const selfHost = getSelfHost();
    const selfHostIdValue = getSelfHostId();
    const hostId = request.hostId ? request.hostId.toLowerCase().replace(/\.local$/, "") : selfHost?.id || selfHostIdValue;
    const hostName = selfHost?.name || selfHostIdValue;
    const hostUrl = selfHost?.url || `http://${selfHostIdValue}:23000`;
    const existing = getAgentByName(agentName, hostId);
    if (existing) {
      throw new Error(`Agent "${agentName}" already exists on host "${hostId}"`);
    }
    const workingDirectory = request.workingDirectory ? request.workingDirectory : path28.join(os12.homedir(), "agents", agentName);
    const wdVerdict = checkWorkdirPathPolicy(workingDirectory);
    if (!wdVerdict.ok) {
      throw new Error(
        `Refusing to register agent "${agentName}": working directory is forbidden \u2014 ${wdVerdict.reason}`
      );
    }
    const sessions2 = [];
    if (request.createSession) {
      const sessionIndex = request.sessionIndex || 0;
      sessions2.push({
        index: sessionIndex,
        status: "offline",
        workingDirectory,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    const agentId = v4_default();
    const { labels: usedLabels, avatars: usedAvatars } = getUsedLabelsAndAvatars(hostId);
    let label = request.label || request.displayName;
    if (!label) {
      label = generateUniquePersonaName(agentId, usedLabels);
    }
    let avatar = request.avatar;
    if (!avatar) {
      avatar = generateUniqueAvatarUrl(agentId, usedAvatars);
    }
    const agent = {
      id: agentId,
      name: agentName,
      label,
      avatar,
      workingDirectory,
      sessions: sessions2,
      hostId,
      hostName,
      hostUrl,
      program: request.program,
      model: request.model,
      taskDescription: request.taskDescription,
      // Default --dangerously-skip-permissions for Claude agents (required for auto-continue, standard for managed agents)
      programArgs: request.programArgs || (request.program?.toLowerCase().includes("claude") ? "--dangerously-skip-permissions" : ""),
      launchCount: 0,
      tags: normalizeTags(request.tags),
      capabilities: [],
      owner: request.owner,
      // No `role` — the field is not part of the taxonomy (TRDD-4Z62YRDG, ai-maestro#122;
      // USER ruling 2026-08-06: an agent has a TITLE (governanceTitle) and a ROLE-PLUGIN,
      // nothing else). Messaging authority derives from the title at message time
      // (isManager()/isChiefOfStaffAnywhere()); the loadAgents migration strips the key
      // from old records. Do not reintroduce it, even as an explicit-request passthrough.
      team: request.team,
      documentation: request.documentation,
      metadata: request.metadata,
      deployment: {
        type: deploymentType,
        ...deploymentType === "local" && {
          local: {
            hostname: os12.hostname(),
            platform: os12.platform()
          }
        }
      },
      metrics: {
        totalSessions: 0,
        totalMessages: 0,
        totalTasksCompleted: 0,
        uptimeHours: 0,
        totalApiCalls: 0,
        totalTokensUsed: 0,
        estimatedCost: 0,
        lastCostUpdate: (/* @__PURE__ */ new Date()).toISOString()
      },
      tools: {
        // Keep tools object for backward compatibility with other tools
        // Session is now in agent.sessions array
      },
      status: "offline",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastActive: (/* @__PURE__ */ new Date()).toISOString(),
      preferences: {
        defaultWorkingDirectory: request.workingDirectory
      }
    };
    agents.push(agent);
    saveAgents(agents);
    invalidateAgentCache();
    return agent;
  });
}
async function updateAgent(id, updates) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === id);
    if (index === -1) {
      return null;
    }
    if (updates.workingDirectory !== void 0) {
      const verdict = checkWorkdirPathPolicy(updates.workingDirectory);
      if (!verdict.ok) {
        throw new Error(
          `Refusing to set working directory for agent ${id}: forbidden \u2014 ${verdict.reason}`
        );
      }
    }
    const newName = (updates.name || updates.alias)?.toLowerCase();
    const currentName = agents[index].name || agents[index].alias;
    const agentHostId = agents[index].hostId || getSelfHostId();
    if (newName && newName.toLowerCase() !== currentName?.toLowerCase()) {
      assertAgentNameAllowed(newName);
      const existing = getAgentByName(newName, agentHostId);
      if (existing && existing.id !== id) {
        throw new Error(`Agent "${newName}" already exists on host "${agentHostId}"`);
      }
      if (currentName) {
        const sessions2 = agents[index].sessions || [];
        for (const session of sessions2) {
          const oldSessionName = computeSessionName(currentName, session.index);
          const newSessionName = computeSessionName(newName, session.index);
          try {
            if (sessionExistsSync(oldSessionName)) {
              renameSessionSync(oldSessionName, newSessionName);
              console.log(`[Agent Registry] Renamed tmux session: ${oldSessionName} -> ${newSessionName}`);
            }
          } catch (err) {
            console.error(`[Agent Registry] Failed to rename tmux session ${oldSessionName}:`, err);
          }
        }
      }
    }
    if (updates.tags) {
      updates.tags = normalizeTags(updates.tags);
    }
    const updateData = {
      ...updates,
      // Map deprecated fields to new fields
      ...newName && { name: newName },
      ...updates.label || updates.displayName ? { label: updates.label || updates.displayName } : {}
    };
    delete updateData.alias;
    delete updateData.displayName;
    const mergedMetadata = updates.metadata && Object.keys(updates.metadata).length === 0 ? {} : { ...agents[index].metadata, ...updates.metadata };
    const mergedDocumentation = updates.documentation && Object.keys(updates.documentation).length === 0 ? {} : { ...agents[index].documentation, ...updates.documentation };
    const mergedPreferences = updates.preferences && Object.keys(updates.preferences).length === 0 ? {} : { ...agents[index].preferences, ...updates.preferences };
    agents[index] = {
      ...agents[index],
      ...updateData,
      documentation: mergedDocumentation,
      metadata: mergedMetadata,
      preferences: mergedPreferences,
      lastActive: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
async function revokeSessionSecret(agentId) {
  const agent = getAgent(agentId, true);
  if (!agent?.metadata?.sessionSecretHash) return;
  await updateAgent(agentId, { metadata: { sessionSecretHash: null } });
}
async function revokeSessionSecretForSession(sessionName) {
  const agent = getAgentBySession(sessionName);
  if (agent) await revokeSessionSecret(agent.id);
}
async function updateAgentMetrics(id, metrics) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === id);
    if (index === -1) {
      return null;
    }
    agents[index].metrics = {
      ...agents[index].metrics,
      ...metrics,
      lastCostUpdate: (/* @__PURE__ */ new Date()).toISOString()
    };
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    return agents[index];
  });
}
async function incrementAgentMetric(id, metric, amount = 1) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === id);
    if (index === -1) {
      return false;
    }
    if (!agents[index].metrics) {
      agents[index].metrics = {};
    }
    const metrics = agents[index].metrics;
    const existing = metrics[metric];
    if (existing === void 0 || typeof existing === "number") {
      const currentValue = typeof existing === "number" ? existing : 0;
      metrics[metric] = currentValue + amount;
    }
    agents[index].metrics.lastCostUpdate = (/* @__PURE__ */ new Date()).toISOString();
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    return saveAgents(agents);
  });
}
function killAgentSessions(agent) {
  const agentName = agent.name || agent.alias;
  if (!agentName) return;
  if (agent.metadata?.sessionSecretHash) agent.metadata.sessionSecretHash = null;
  const sessions2 = agent.sessions || [];
  for (const session of sessions2) {
    const sessionName = computeSessionName(agentName, session.index);
    killSessionSync(sessionName);
    console.log(`[Agent Registry] Killed tmux session: ${sessionName}`);
  }
  if (sessions2.length === 0) {
    killSessionSync(agentName);
    console.log(`[Agent Registry] Killed tmux session: ${agentName}`);
  }
}
function backupAgentData(agent) {
  const agentName = agent.name || agent.alias;
  const backupBaseDir = path28.join(AIMAESTRO_DIR, "backups", "agents");
  const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-");
  const backupDir = path28.join(backupBaseDir, `${agent.id}-${timestamp}`);
  try {
    fs24.mkdirSync(backupDir, { recursive: true });
    const agentDir = path28.join(AGENTS_DIR, agent.id);
    if (fs24.existsSync(agentDir)) {
      const backupAgentDir = path28.join(backupDir, "agent-data");
      fs24.cpSync(agentDir, backupAgentDir, { recursive: true, dereference: true });
    }
    const messagesDir = path28.join(AIMAESTRO_DIR, "messages");
    for (const folder of ["inbox", "sent", "archived"]) {
      const msgDir = path28.join(messagesDir, folder, agent.id);
      if (fs24.existsSync(msgDir)) {
        const backupMsgDir = path28.join(backupDir, "messages", folder);
        fs24.cpSync(msgDir, backupMsgDir, { recursive: true, dereference: true });
      }
    }
    const ampAgentsDir = path28.join(os12.homedir(), ".agent-messaging", "agents");
    const ampUuidDir = path28.join(ampAgentsDir, agent.id);
    if (fs24.existsSync(ampUuidDir)) {
      const backupAmpDir = path28.join(backupDir, "amp-data");
      fs24.cpSync(ampUuidDir, backupAmpDir, { recursive: true, dereference: true });
    }
    fs24.writeFileSync(
      path28.join(backupDir, "registry-entry.json"),
      JSON.stringify(agent, null, 2)
    );
    const ampIndexEntry = {
      agentName,
      agentId: agent.id,
      backedUpAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    fs24.writeFileSync(
      path28.join(backupDir, "amp-index-entry.json"),
      JSON.stringify(ampIndexEntry, null, 2)
    );
    console.log(`[Agent Registry] Backed up agent ${agentName} to ${backupDir}`);
    return backupDir;
  } catch (backupError) {
    console.warn(`[Agent Registry] Could not create pre-delete backup for ${agentName}:`, backupError);
    return null;
  }
}
async function deleteAgent(id, hard = false) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const agentToDelete = agents.find((a) => a.id === id);
    if (!agentToDelete) {
      return false;
    }
    const agentName = agentToDelete.name || agentToDelete.alias;
    killAgentSessions(agentToDelete);
    if (!hard) {
      const agentIndex = agents.findIndex((a) => a.id === id);
      agents[agentIndex].deletedAt = (/* @__PURE__ */ new Date()).toISOString();
      agents[agentIndex].status = "deleted";
      saveAgents(agents);
      invalidateAgentCache();
      console.log(`[Agent Registry] Soft-deleted agent ${agentName} (id: ${id})`);
      return true;
    }
    backupAgentData(agentToDelete);
    const filtered = agents.filter((a) => a.id !== id);
    saveAgents(filtered);
    invalidateAgentCache();
    const agentDir = path28.join(AGENTS_DIR, id);
    if (fs24.existsSync(agentDir)) {
      try {
        fs24.rmSync(agentDir, { recursive: true });
      } catch (error) {
        console.error(`[Agent Registry] Failed to clean up agent directory ${id}:`, error);
      }
    }
    const messageBaseDir = path28.join(AIMAESTRO_DIR, "messages");
    const messageBoxes = ["inbox", "sent", "archived"];
    for (const box of messageBoxes) {
      const boxDir = path28.join(messageBaseDir, box, id);
      if (fs24.existsSync(boxDir)) {
        try {
          fs24.rmSync(boxDir, { recursive: true });
          console.log(`[Agent Registry] Cleaned up ${box} messages for agent ${id}`);
        } catch (error) {
          console.error(`[Agent Registry] Failed to clean up ${box} messages for agent ${id}:`, error);
        }
      }
    }
    try {
      const ampAgentsDir = path28.join(os12.homedir(), ".agent-messaging", "agents");
      const uuidDir = path28.join(ampAgentsDir, id);
      if (fs24.existsSync(uuidDir)) {
        fs24.rmSync(uuidDir, { recursive: true });
        console.log(`[Agent Registry] Cleaned up AMP UUID dir for agent ${id}`);
      }
      if (agentName && typeof removeFromIndex === "function") {
        const p = removeFromIndex(agentName);
        if (p && typeof p.catch === "function") {
          p.catch(
            (err) => console.warn(`[Agent Registry] Failed to remove ${agentName} from AMP index:`, err)
          );
        }
      }
    } catch (ampError) {
      console.warn(`[Agent Registry] Could not clean up AMP directories for agent ${id}:`, ampError);
    }
    return true;
  });
}
function listAgents(includeDeleted = false) {
  const agents = loadAgents();
  const filtered = includeDeleted ? agents : agents.filter((a) => !a.deletedAt);
  return filtered.map((a) => {
    const agentName = a.name || a.alias || "unknown";
    const sessions2 = a.sessions || [];
    const onlineSession = sessions2.find((s) => s.status === "online");
    const currentSession = onlineSession ? computeSessionName(agentName, onlineSession.index) : void 0;
    return {
      id: a.id,
      name: agentName,
      label: a.label,
      avatar: a.avatar,
      hostId: a.hostId || getSelfHostId(),
      hostUrl: a.hostUrl,
      status: a.status,
      lastActive: a.lastActive,
      sessions: sessions2,
      deployment: a.deployment,
      deletedAt: a.deletedAt,
      // DEPRECATED: for backward compatibility
      alias: agentName,
      currentSession
    };
  });
}
async function updateAgentStatus(id, status) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === id);
    if (index === -1) {
      return false;
    }
    if (agents[index].deletedAt && status !== "deleted") {
      return false;
    }
    agents[index].status = status;
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    const saved = saveAgents(agents);
    if (saved) invalidateAgentCache();
    return saved;
  });
}
async function linkSession(agentId, sessionName, workingDirectory, opts) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return false;
    }
    const { index: sessionIndex } = parseSessionName(sessionName);
    if (!agents[index].sessions) {
      agents[index].sessions = [];
    }
    const existingSessionIdx = agents[index].sessions.findIndex((s) => s.index === sessionIndex);
    const sessionData = {
      index: sessionIndex,
      status: "online",
      workingDirectory,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastActive: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (existingSessionIdx >= 0) {
      agents[index].sessions[existingSessionIdx] = sessionData;
    } else {
      agents[index].sessions.push(sessionData);
    }
    if (!agents[index].workingDirectory) {
      agents[index].workingDirectory = workingDirectory;
    }
    agents[index].status = "active";
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    if (opts?.incrementLaunch) {
      agents[index].launchCount = (agents[index].launchCount || 0) + 1;
    }
    const saved = saveAgents(agents);
    if (saved) invalidateAgentCache();
    return saved;
  });
}
async function updateAgentWorkingDirectory(agentId, workingDirectory, sessionIndex = 0) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return false;
    }
    const oldWd = agents[index].workingDirectory;
    if (oldWd === workingDirectory) {
      return true;
    }
    const wdVerdict = checkWorkdirPathPolicy(workingDirectory);
    if (!wdVerdict.ok) {
      throw new Error(
        `Refusing to set working directory for agent ${agentId}: forbidden \u2014 ${wdVerdict.reason}`
      );
    }
    console.log(`[Agent Registry] Updating workingDirectory for ${agentId.substring(0, 8)}:`);
    console.log(`[Agent Registry]   Old: ${oldWd}`);
    console.log(`[Agent Registry]   New: ${workingDirectory}`);
    agents[index].workingDirectory = workingDirectory;
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    if (agents[index].sessions) {
      const sessionIdx = agents[index].sessions.findIndex((s) => s.index === sessionIndex);
      if (sessionIdx >= 0) {
        agents[index].sessions[sessionIdx].workingDirectory = workingDirectory;
        agents[index].sessions[sessionIdx].lastActive = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
    if (agents[index].preferences) {
      agents[index].preferences.defaultWorkingDirectory = workingDirectory;
    }
    return saveAgents(agents);
  });
}
async function recordClaudeSessionId(agentIdOrName, claudeSessionId, sessionIndex = 0) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentIdOrName || a.name === agentIdOrName);
    if (index === -1) {
      return false;
    }
    if (!agents[index].sessions) {
      return false;
    }
    const sessionIdx = agents[index].sessions.findIndex((s) => s.index === sessionIndex);
    if (sessionIdx === -1) {
      return false;
    }
    agents[index].sessions[sessionIdx].claudeSessionId = claudeSessionId;
    return saveAgents(agents);
  });
}
async function unlinkSession(agentId, sessionIndex) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return false;
    }
    if (agents[index].sessions) {
      if (sessionIndex !== void 0) {
        const sessionIdx = agents[index].sessions.findIndex((s) => s.index === sessionIndex);
        if (sessionIdx >= 0) {
          agents[index].sessions[sessionIdx].status = "offline";
          agents[index].sessions[sessionIdx].lastActive = (/* @__PURE__ */ new Date()).toISOString();
        }
      } else {
        agents[index].sessions.forEach((s) => {
          s.status = "offline";
          s.lastActive = (/* @__PURE__ */ new Date()).toISOString();
        });
      }
    }
    const hasOnlineSession = agents[index].sessions?.some((s) => s.status === "online") ?? false;
    agents[index].status = hasOnlineSession ? "active" : "offline";
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    const saved = saveAgents(agents);
    if (saved) invalidateAgentCache();
    return saved;
  });
}
function normalizeTags(tags) {
  if (!tags || tags.length === 0) return [];
  return tags.map((tag) => tag.toLowerCase());
}
function searchAgents(query) {
  const agents = loadAgents();
  const lowerQuery = query.toLowerCase();
  return agents.filter((a) => {
    if (a.deletedAt) return false;
    const agentName = a.name || a.alias || "";
    const agentLabel = a.label || "";
    return agentName.toLowerCase().includes(lowerQuery) || agentLabel.toLowerCase().includes(lowerQuery) || a.taskDescription?.toLowerCase().includes(lowerQuery) || a.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery));
  });
}
function resolveAlias(nameOrId, defaultHostId) {
  if (nameOrId.includes("@")) {
    const atIndex = nameOrId.indexOf("@");
    const name = nameOrId.substring(0, atIndex);
    const hostId2 = nameOrId.substring(atIndex + 1);
    const agent2 = getAgentByName(name, hostId2);
    return agent2?.id || null;
  }
  const byId2 = getAgent(nameOrId);
  if (byId2) {
    return byId2.id;
  }
  const hostId = defaultHostId || getSelfHostId();
  const agent = getAgentByName(nameOrId, hostId);
  return agent?.id || null;
}
async function renameAgent(agentId, newName) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return false;
    }
    const agentHostId = agents[index].hostId || getSelfHostId();
    const normalizedNewName = newName.toLowerCase();
    const existing = getAgentByName(normalizedNewName, agentHostId);
    if (existing && existing.id !== agentId) {
      console.error(`[Agent Registry] Cannot rename: agent "${normalizedNewName}" already exists on host "${agentHostId}"`);
      return false;
    }
    const oldName = agents[index].name || agents[index].alias;
    console.log(`[Agent Registry] Renaming agent from "${oldName}" to "${normalizedNewName}"`);
    if (oldName) {
      const sessions2 = agents[index].sessions || [];
      for (const session of sessions2) {
        const oldSessionName = computeSessionName(oldName, session.index);
        const newSessionName = computeSessionName(normalizedNewName, session.index);
        try {
          if (sessionExistsSync(oldSessionName)) {
            renameSessionSync(oldSessionName, newSessionName);
            console.log(`[Agent Registry] Renamed tmux session: ${oldSessionName} -> ${newSessionName}`);
          }
        } catch (err) {
          console.error(`[Agent Registry] Failed to rename tmux session ${oldSessionName}:`, err);
        }
      }
    }
    agents[index].name = normalizedNewName;
    delete agents[index].alias;
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    const saved = saveAgents(agents);
    if (saved) invalidateAgentCache(oldName || void 0);
    if (saved && oldName && typeof renameInIndex === "function") {
      const p = renameInIndex(oldName, normalizedNewName, agentId);
      if (p && typeof p.then === "function") {
        p.then(() => {
          console.log(`[Agent Registry] Updated AMP index: ${oldName} -> ${normalizedNewName} (${agentId})`);
        }).catch((err) => {
          console.warn(`[Agent Registry] Failed to update AMP index:`, err);
        });
      }
      try {
        const ampAgentsDir = path28.join(os12.homedir(), ".agent-messaging", "agents");
        const configPath = path28.join(ampAgentsDir, agentId, "config.json");
        if (fs24.existsSync(configPath)) {
          try {
            const configData = JSON.parse(fs24.readFileSync(configPath, "utf-8"));
            if (configData.agent) {
              configData.agent.name = normalizedNewName;
              if (configData.agent.address && typeof configData.agent.address === "string") {
                const atIdx = configData.agent.address.indexOf("@");
                if (atIdx !== -1) {
                  configData.agent.address = `${normalizedNewName}${configData.agent.address.substring(atIdx)}`;
                }
              }
            }
            const tmpConfigPath = `${configPath}.tmp.${process.pid}`;
            fs24.writeFileSync(tmpConfigPath, JSON.stringify(configData, null, 2));
            fs24.renameSync(tmpConfigPath, configPath);
          } catch {
          }
        }
      } catch (ampError) {
        console.warn(`[Agent Registry] Could not update AMP index for rename:`, ampError);
      }
    }
    return saved;
  });
}
async function renameAgentSession(oldSessionName, newSessionName) {
  const { agentName: oldAgentName } = parseSessionName(oldSessionName);
  const { agentName: newAgentName } = parseSessionName(newSessionName);
  const agent = getAgentByName(oldAgentName);
  if (!agent) {
    return false;
  }
  if (oldAgentName !== newAgentName) {
    return renameAgent(agent.id, newAgentName);
  }
  return true;
}
async function deleteAgentBySession(sessionName, hard = false) {
  const agent = getAgentBySession(sessionName);
  if (!agent) {
    return false;
  }
  return deleteAgent(agent.id, hard);
}
async function addSessionToAgent(agentId, workingDirectory) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].sessions) {
      agents[index].sessions = [];
    }
    const existingIndices = agents[index].sessions.map((s) => s.index);
    let nextIndex = 0;
    while (existingIndices.includes(nextIndex)) {
      nextIndex++;
    }
    agents[index].sessions.push({
      index: nextIndex,
      status: "offline",
      workingDirectory: workingDirectory || agents[index].workingDirectory,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    return nextIndex;
  });
}
async function removeSessionFromAgent(agentId, sessionIndex) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return false;
    }
    if (!agents[index].sessions) {
      return false;
    }
    const sessionIdx = agents[index].sessions.findIndex((s) => s.index === sessionIndex);
    if (sessionIdx === -1) {
      return false;
    }
    const agentName = agents[index].name || agents[index].alias;
    if (agentName) {
      const sessionName = computeSessionName(agentName, sessionIndex);
      try {
        killSessionSync(sessionName);
        console.log(`[Agent Registry] Killed tmux session: ${sessionName}`);
      } catch (error) {
      }
    }
    const meta = agents[index].metadata;
    if (meta?.sessionSecretHash) meta.sessionSecretHash = null;
    agents[index].sessions.splice(sessionIdx, 1);
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    return saveAgents(agents);
  });
}
function normalizeEmail(email) {
  return email.toLowerCase().trim();
}
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}
function getEmailIndex() {
  const agents = loadAgents();
  const index = {};
  for (const agent of agents) {
    if (agent.deletedAt) continue;
    const agentName = agent.name || agent.alias || "unknown";
    const addresses = agent.tools?.email?.addresses || [];
    if (agent.tools?.email?.address && addresses.length === 0) {
      const legacyEmail = normalizeEmail(agent.tools.email.address);
      index[legacyEmail] = {
        agentId: agent.id,
        agentName,
        hostId: agent.hostId || getSelfHostId(),
        primary: true
      };
    }
    for (const addr of addresses) {
      const email = normalizeEmail(addr.address);
      index[email] = {
        agentId: agent.id,
        agentName,
        hostId: agent.hostId || getSelfHostId(),
        displayName: addr.displayName,
        primary: addr.primary || false,
        metadata: addr.metadata
      };
    }
  }
  return index;
}
function findAgentByEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  const agents = loadAgents();
  for (const agent of agents) {
    if (agent.deletedAt) continue;
    if (agent.tools?.email?.address) {
      if (normalizeEmail(agent.tools.email.address) === normalizedEmail) {
        return agent.id;
      }
    }
    const addresses = agent.tools?.email?.addresses || [];
    for (const addr of addresses) {
      if (normalizeEmail(addr.address) === normalizedEmail) {
        return agent.id;
      }
    }
  }
  return null;
}
function isEmailAddressAvailableLocally(email, excludeAgentId) {
  const ownerId = findAgentByEmail(email);
  if (!ownerId) return true;
  if (excludeAgentId && ownerId === excludeAgentId) return true;
  return false;
}
async function addEmailAddress(agentId, emailAddress) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedEmail = normalizeEmail(emailAddress.address);
    if (!isValidEmail(normalizedEmail)) {
      throw new Error(`Invalid email format: ${emailAddress.address}`);
    }
    const existingOwnerId = findAgentByEmail(normalizedEmail);
    if (existingOwnerId && existingOwnerId !== agentId) {
      const existingOwner = getAgent(existingOwnerId);
      const error = {
        error: "conflict",
        message: `Email address ${normalizedEmail} is already claimed`,
        claimedBy: {
          agentName: existingOwner?.name || existingOwner?.alias || "unknown",
          hostId: existingOwner?.hostId || getSelfHostId()
        }
      };
      throw error;
    }
    if (!agents[index].tools) {
      agents[index].tools = {};
    }
    if (!agents[index].tools.email) {
      agents[index].tools.email = {
        enabled: true,
        addresses: []
      };
    }
    if (!agents[index].tools.email.addresses) {
      agents[index].tools.email.addresses = [];
    }
    if (agents[index].tools.email.addresses.length >= 10) {
      throw new Error("Maximum of 10 email addresses per agent");
    }
    const existingIdx = agents[index].tools.email.addresses.findIndex(
      (a) => normalizeEmail(a.address) === normalizedEmail
    );
    if (existingIdx >= 0) {
      throw new Error(`Email address ${normalizedEmail} already exists on this agent`);
    }
    if (emailAddress.primary) {
      agents[index].tools.email.addresses.forEach((a) => {
        a.primary = false;
      });
    }
    agents[index].tools.email.addresses.push({
      ...emailAddress,
      address: normalizedEmail
    });
    if (agents[index].tools.email.addresses.length === 1) {
      agents[index].tools.email.addresses[0].primary = true;
    }
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
async function removeEmailAddress(agentId, email) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedEmail = normalizeEmail(email);
    if (!agents[index].tools?.email?.addresses) {
      throw new Error(`Agent has no email addresses`);
    }
    const addrIndex = agents[index].tools.email.addresses.findIndex(
      (a) => normalizeEmail(a.address) === normalizedEmail
    );
    if (addrIndex === -1) {
      throw new Error(`Email address not found: ${email}`);
    }
    const wasRemovePrimary = agents[index].tools.email.addresses[addrIndex].primary;
    agents[index].tools.email.addresses.splice(addrIndex, 1);
    if (wasRemovePrimary && agents[index].tools.email.addresses.length > 0) {
      agents[index].tools.email.addresses[0].primary = true;
    }
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
function getAgentEmailAddresses(agentId) {
  const agent = getAgent(agentId);
  if (!agent) return [];
  const addresses = [];
  if (agent.tools?.email?.address && (!agent.tools.email.addresses || agent.tools.email.addresses.length === 0)) {
    addresses.push({
      address: agent.tools.email.address,
      primary: true
    });
  }
  if (agent.tools?.email?.addresses) {
    addresses.push(...agent.tools.email.addresses);
  }
  return addresses;
}
async function updateEmailAddress(agentId, email, updates) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedEmail = normalizeEmail(email);
    if (!agents[index].tools?.email?.addresses) {
      throw new Error(`Agent has no email addresses`);
    }
    const addrIndex = agents[index].tools.email.addresses.findIndex(
      (a) => normalizeEmail(a.address) === normalizedEmail
    );
    if (addrIndex === -1) {
      throw new Error(`Email address not found: ${email}`);
    }
    if (updates.primary) {
      agents[index].tools.email.addresses.forEach((a) => {
        a.primary = false;
      });
    }
    agents[index].tools.email.addresses[addrIndex] = {
      ...agents[index].tools.email.addresses[addrIndex],
      ...updates
    };
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
function normalizeAMPAddress(address) {
  return address.toLowerCase().trim();
}
function isValidAMPAddress(address) {
  const ampRegex = /^[a-z0-9][a-z0-9._-]*@[a-z0-9][a-z0-9.-]+$/;
  return ampRegex.test(address.toLowerCase()) && address.length <= 254;
}
function getAMPAddressIndex() {
  const agents = loadAgents();
  const index = {};
  for (const agent of agents) {
    if (agent.deletedAt) continue;
    const agentName = agent.name || agent.alias || "unknown";
    const addresses = agent.tools?.amp?.addresses || [];
    if (agent.metadata?.amp?.address && addresses.length === 0) {
      const legacyAddr = normalizeAMPAddress(agent.metadata.amp.address);
      index[legacyAddr] = {
        agentId: agent.id,
        agentName,
        hostId: agent.hostId || getSelfHostId(),
        provider: "aimaestro.local",
        type: "local"
      };
    }
    for (const addr of addresses) {
      const ampAddr = normalizeAMPAddress(addr.address);
      index[ampAddr] = {
        agentId: agent.id,
        agentName,
        hostId: agent.hostId || getSelfHostId(),
        provider: addr.provider,
        type: addr.type,
        // Preserve temporal registration metadata from the source AMPAddress
        registeredAt: addr.registeredAt
      };
    }
  }
  return index;
}
function findAgentByAMPAddress(address) {
  const normalizedAddr = normalizeAMPAddress(address);
  const agents = loadAgents();
  for (const agent of agents) {
    if (agent.deletedAt) continue;
    if (agent.metadata?.amp?.address) {
      if (normalizeAMPAddress(agent.metadata.amp.address) === normalizedAddr) {
        return agent.id;
      }
    }
    const addresses = agent.tools?.amp?.addresses || [];
    for (const addr of addresses) {
      if (normalizeAMPAddress(addr.address) === normalizedAddr) {
        return agent.id;
      }
    }
  }
  return null;
}
function getAgentAMPAddresses(agentId) {
  const agent = getAgent(agentId);
  if (!agent) return [];
  const addresses = [];
  if (agent.metadata?.amp?.address && (!agent.tools?.amp?.addresses || agent.tools.amp.addresses.length === 0)) {
    addresses.push({
      address: agent.metadata.amp.address,
      provider: "aimaestro.local",
      type: "local",
      primary: true,
      tenant: agent.metadata.amp.tenant,
      registeredAt: agent.metadata.amp.registeredAt
    });
  }
  if (agent.tools?.amp?.addresses) {
    addresses.push(...agent.tools.amp.addresses);
  }
  return addresses;
}
async function addAMPAddress(agentId, ampAddress) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedAddr = normalizeAMPAddress(ampAddress.address);
    if (!isValidAMPAddress(normalizedAddr)) {
      throw new Error(`Invalid AMP address format: ${ampAddress.address}`);
    }
    const existingOwnerId = findAgentByAMPAddress(normalizedAddr);
    if (existingOwnerId && existingOwnerId !== agentId) {
      const existingOwner = getAgent(existingOwnerId);
      throw new Error(`AMP address ${normalizedAddr} is already claimed by ${existingOwner?.name || "unknown"}`);
    }
    if (!agents[index].tools) {
      agents[index].tools = {};
    }
    if (!agents[index].tools.amp) {
      agents[index].tools.amp = {
        enabled: true,
        addresses: []
      };
    }
    if (!agents[index].tools.amp.addresses) {
      agents[index].tools.amp.addresses = [];
    }
    if (agents[index].tools.amp.addresses.length >= 10) {
      throw new Error("Maximum of 10 AMP addresses per agent");
    }
    const existingIdx = agents[index].tools.amp.addresses.findIndex(
      (a) => normalizeAMPAddress(a.address) === normalizedAddr
    );
    if (existingIdx >= 0) {
      agents[index].tools.amp.addresses[existingIdx] = {
        ...agents[index].tools.amp.addresses[existingIdx],
        ...ampAddress,
        address: normalizedAddr
      };
      agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
      saveAgents(agents);
      invalidateAgentCache();
      return agents[index];
    }
    if (ampAddress.primary) {
      agents[index].tools.amp.addresses.forEach((a) => {
        a.primary = false;
      });
    }
    agents[index].tools.amp.addresses.push({
      ...ampAddress,
      address: normalizedAddr
    });
    if (agents[index].tools.amp.addresses.length === 1) {
      agents[index].tools.amp.addresses[0].primary = true;
    }
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
async function removeAMPAddress(agentId, address) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedAddr = normalizeAMPAddress(address);
    if (!agents[index].tools?.amp?.addresses) {
      throw new Error(`Agent has no AMP addresses`);
    }
    const addrIndex = agents[index].tools.amp.addresses.findIndex(
      (a) => normalizeAMPAddress(a.address) === normalizedAddr
    );
    if (addrIndex === -1) {
      throw new Error(`AMP address not found: ${address}`);
    }
    const wasRemovePrimary = agents[index].tools.amp.addresses[addrIndex].primary;
    agents[index].tools.amp.addresses.splice(addrIndex, 1);
    if (wasRemovePrimary && agents[index].tools.amp.addresses.length > 0) {
      agents[index].tools.amp.addresses[0].primary = true;
    }
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
async function updateAMPAddress(agentId, address, updates) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      throw new Error(`Agent not found: ${agentId}`);
    }
    const normalizedAddr = normalizeAMPAddress(address);
    if (!agents[index].tools?.amp?.addresses) {
      throw new Error(`Agent has no AMP addresses`);
    }
    const addrIndex = agents[index].tools.amp.addresses.findIndex(
      (a) => normalizeAMPAddress(a.address) === normalizedAddr
    );
    if (addrIndex === -1) {
      throw new Error(`AMP address not found: ${address}`);
    }
    if (updates.primary) {
      agents[index].tools.amp.addresses.forEach((a) => {
        a.primary = false;
      });
    }
    agents[index].tools.amp.addresses[addrIndex] = {
      ...agents[index].tools.amp.addresses[addrIndex],
      ...updates
    };
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    invalidateAgentCache();
    return agents[index];
  });
}
function getAgentSkills(agentId) {
  const agent = getAgent(agentId);
  if (!agent) return null;
  return agent.skills || {
    marketplace: [],
    aiMaestro: {
      enabled: true,
      skills: DEFAULT_AI_MAESTRO_SKILLS
    },
    custom: []
  };
}
async function addMarketplaceSkills(agentId, skillsToAdd) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].skills) {
      agents[index].skills = {
        marketplace: [],
        aiMaestro: {
          enabled: true,
          skills: DEFAULT_AI_MAESTRO_SKILLS
        },
        custom: []
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    for (const skill of skillsToAdd) {
      const existing = agents[index].skills.marketplace.find((s) => s.id === skill.id);
      if (existing) {
        if (skill.version) {
          existing.version = skill.version;
        }
        continue;
      }
      agents[index].skills.marketplace.push({
        id: skill.id,
        marketplace: skill.marketplace,
        plugin: skill.plugin,
        name: skill.name,
        version: skill.version,
        installedAt: now
      });
    }
    agents[index].lastActive = now;
    saveAgents(agents);
    return agents[index];
  });
}
async function removeMarketplaceSkills(agentId, skillIds) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].skills?.marketplace) {
      return agents[index];
    }
    agents[index].skills.marketplace = agents[index].skills.marketplace.filter(
      (s) => !skillIds.includes(s.id)
    );
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    return agents[index];
  });
}
async function addCustomSkill(agentId, skill) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].skills) {
      agents[index].skills = {
        marketplace: [],
        aiMaestro: {
          enabled: true,
          skills: DEFAULT_AI_MAESTRO_SKILLS
        },
        custom: []
      };
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existingIndex = agents[index].skills.custom.findIndex(
      (s) => s.name.toLowerCase() === skill.name.toLowerCase()
    );
    const agentSkillsDir = path28.join(AGENTS_DIR, agentId, "skills", skill.name);
    const skillFilePath = path28.join(agentSkillsDir, "SKILL.md");
    const relativePath = path28.join("skills", skill.name);
    try {
      fs24.mkdirSync(agentSkillsDir, { recursive: true });
      fs24.writeFileSync(skillFilePath, skill.content, "utf-8");
    } catch (error) {
      console.error("Failed to write custom skill file:", error);
      return null;
    }
    const customSkill = {
      name: skill.name,
      path: relativePath,
      description: skill.description,
      createdAt: existingIndex >= 0 ? agents[index].skills.custom[existingIndex].createdAt : now,
      updatedAt: now
    };
    if (existingIndex >= 0) {
      agents[index].skills.custom[existingIndex] = customSkill;
    } else {
      agents[index].skills.custom.push(customSkill);
    }
    agents[index].lastActive = now;
    saveAgents(agents);
    return agents[index];
  });
}
async function removeCustomSkill(agentId, skillName) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].skills?.custom) {
      return agents[index];
    }
    const skillIndex = agents[index].skills.custom.findIndex(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (skillIndex === -1) {
      return agents[index];
    }
    const skill = agents[index].skills.custom[skillIndex];
    const skillDir = path28.join(AGENTS_DIR, agentId, skill.path);
    try {
      if (fs24.existsSync(skillDir)) {
        fs24.rmSync(skillDir, { recursive: true });
      }
    } catch (error) {
      console.error("Failed to delete custom skill folder:", error);
    }
    agents[index].skills.custom.splice(skillIndex, 1);
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    return agents[index];
  });
}
async function updateAiMaestroSkills(agentId, config) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    if (!agents[index].skills) {
      agents[index].skills = {
        marketplace: [],
        aiMaestro: {
          enabled: true,
          skills: DEFAULT_AI_MAESTRO_SKILLS
        },
        custom: []
      };
    }
    if (config.enabled !== void 0) {
      agents[index].skills.aiMaestro.enabled = config.enabled;
    }
    if (config.skills !== void 0) {
      agents[index].skills.aiMaestro.skills = config.skills;
    }
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    saveAgents(agents);
    return agents[index];
  });
}
function normalizeHostId(hostId) {
  const selfHostId = getSelfHostId();
  if (!hostId || hostId === "" || hostId === "local") {
    return selfHostId;
  }
  return hostId.toLowerCase().replace(/\.local$/, "");
}
function needsHostIdNormalization(hostId) {
  if (!hostId) return true;
  if (hostId === "local") return true;
  if (hostId !== hostId.toLowerCase()) return true;
  if (hostId.endsWith(".local")) return true;
  return false;
}
async function normalizeAllAgentHostIds() {
  return withLock("agents", () => {
    const agents = loadAgents();
    const result = {
      updated: 0,
      skipped: 0,
      agents: []
    };
    let hasChanges = false;
    for (const agent of agents) {
      const oldHostId = agent.hostId || "local";
      const newHostId = normalizeHostId(agent.hostId);
      if (oldHostId !== newHostId) {
        agent.hostId = newHostId;
        if (agent.hostName) {
          agent.hostName = normalizeHostId(agent.hostName);
        }
        result.updated++;
        result.agents.push({
          id: agent.id,
          name: agent.name || agent.alias || "unknown",
          oldHostId,
          newHostId
        });
        hasChanges = true;
      } else {
        result.skipped++;
      }
    }
    if (hasChanges) {
      saveAgents(agents);
      console.log(`[Agent Registry] Normalized ${result.updated} agent hostIds`);
    }
    return result;
  });
}
function getAgentsByHost(includeDeleted = false) {
  const agents = loadAgents();
  const byHost = /* @__PURE__ */ new Map();
  for (const agent of agents) {
    if (!includeDeleted && agent.deletedAt) continue;
    const hostId = normalizeHostId(agent.hostId);
    if (!byHost.has(hostId)) {
      byHost.set(hostId, []);
    }
    byHost.get(hostId).push(agent);
  }
  return byHost;
}
function diagnoseHostIds() {
  const agents = loadAgents();
  const canonical2 = getSelfHostId();
  const hostIdCounts = /* @__PURE__ */ new Map();
  for (const agent of agents) {
    const hostId = agent.hostId || "local";
    hostIdCounts.set(hostId, (hostIdCounts.get(hostId) || 0) + 1);
  }
  const hostIds = Array.from(hostIdCounts.entries()).map(([hostId, count]) => ({
    hostId,
    count,
    needsNormalization: needsHostIdNormalization(hostId)
  }));
  const agentsNeedingNormalization = hostIds.filter((h) => h.needsNormalization).reduce((sum, h) => sum + h.count, 0);
  return {
    canonical: canonical2,
    hostIds,
    totalAgents: agents.length,
    agentsNeedingNormalization
  };
}
function checkLocalAgentExists(name) {
  const selfHostId = getSelfHostId();
  return getAgentByName(name, selfHostId);
}
async function checkMeshAgentExists(name, timeout = 5e3) {
  const { getPeerHosts: getPeerHosts2 } = await Promise.resolve().then(() => (init_hosts_config(), hosts_config_exports));
  const result = {
    exists: false,
    host: void 0,
    agent: void 0,
    checkedHosts: [],
    failedHosts: []
  };
  const selfHostId = getSelfHostId();
  const localAgent = getAgentByName(name, selfHostId) || getAgentByAlias(name, selfHostId) || getAgentByNameAnyHost(name) || getAgentByAliasAnyHost(name) || getAgentByPartialName(name);
  if (localAgent) {
    result.exists = true;
    result.host = selfHostId;
    result.agent = {
      id: localAgent.id,
      name: localAgent.name || localAgent.alias || "",
      label: localAgent.label,
      hostId: localAgent.hostId || selfHostId,
      status: localAgent.status,
      lastActive: localAgent.lastActive,
      sessions: localAgent.sessions || [],
      deployment: localAgent.deployment
    };
    result.checkedHosts.push(selfHostId);
    return result;
  }
  result.checkedHosts.push(selfHostId);
  const peerHosts = getPeerHosts2();
  const normalizedName = name.toLowerCase();
  const checks = peerHosts.map(async (host) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      const response = await fetch(`${host.url}/api/agents/by-name/${encodeURIComponent(normalizedName)}`, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        if (data.agent) {
          return { host: host.id, agent: data.agent, success: true };
        }
      }
      return { host: host.id, success: true };
    } catch (error) {
      return { host: host.id, success: false, error };
    }
  });
  const results = await Promise.all(checks);
  for (const checkResult of results) {
    if (checkResult.success) {
      result.checkedHosts.push(checkResult.host);
      if (checkResult.agent) {
        result.exists = true;
        result.host = checkResult.host;
        result.agent = checkResult.agent;
      }
    } else {
      result.failedHosts.push(checkResult.host);
    }
  }
  return result;
}
async function markAgentAsAMPRegistered(agentId, ampData) {
  return withLock("agents", () => {
    const agents = loadAgents();
    const index = agents.findIndex((a) => a.id === agentId);
    if (index === -1) {
      return null;
    }
    agents[index].ampRegistered = true;
    agents[index].metadata = {
      ...agents[index].metadata,
      amp: {
        ...agents[index].metadata?.amp,
        address: ampData.address,
        tenant: ampData.tenant,
        fingerprint: ampData.fingerprint,
        registeredAt: ampData.registeredAt,
        apiKeyHash: ampData.apiKeyHash
      }
    };
    agents[index].lastActive = (/* @__PURE__ */ new Date()).toISOString();
    if (ampData.address) {
      if (!agents[index].tools) {
        agents[index].tools = {};
      }
      if (!agents[index].tools.amp) {
        agents[index].tools.amp = { enabled: true, addresses: [] };
      }
      if (!agents[index].tools.amp.addresses) {
        agents[index].tools.amp.addresses = [];
      }
      const normalizedAddr = ampData.address.toLowerCase().trim();
      const alreadyExists = agents[index].tools.amp.addresses.some(
        (a) => a.address.toLowerCase().trim() === normalizedAddr
      );
      if (!alreadyExists) {
        const domain = normalizedAddr.split("@")[1] || "aimaestro.local";
        const isLocal = domain.includes("aimaestro.local");
        const isPrimary = agents[index].tools.amp.addresses.length === 0;
        agents[index].tools.amp.addresses.push({
          address: normalizedAddr,
          provider: domain,
          type: isLocal ? "local" : "cloud",
          primary: isPrimary,
          tenant: ampData.tenant,
          registeredAt: ampData.registeredAt
        });
      }
    }
    saveAgents(agents);
    try {
      const { recordAidAssociation: recordAidAssociation2 } = (init_aid_ledger_authority(), __toCommonJS(aid_ledger_authority_exports));
      recordAidAssociation2(agentId, ampData.fingerprint, getSelfHostId(), { actor: "system" });
    } catch (err) {
      console.error(
        "[agent-registry] AUDIT GAP: aid_associate NOT recorded for",
        agentId,
        err instanceof Error ? err.message : err
      );
    }
    return agents[index];
  });
}
function getAMPRegisteredAgents() {
  const agents = loadAgents();
  return agents.filter((a) => !a.deletedAt && a.ampRegistered === true);
}
function getLegacyAgents() {
  const agents = loadAgents();
  return agents.filter((a) => !a.deletedAt && a.ampRegistered !== true);
}
var import_fast_json_patch, AIMAESTRO_DIR, AGENTS_DIR, REGISTRY_FILE, registryLedger, SYSTEM_HELPER_NAMES, FEMALE_NAMES, MALE_NAMES, _cachedAgents, _cachedMtimeMs, _claudeArgsMigrationDone, DEFAULT_AI_MAESTRO_SKILLS;
var init_agent_registry = __esm({
  "src/lib/agent-registry.ts"() {
    init_dist_node();
    import_fast_json_patch = __toESM(require_fast_json_patch(), 1);
    init_json_io();
    init_agent();
    init_hosts_config();
    init_workdir_path_policy();
    init_amp_inbox_writer();
    init_messageQueue();
    init_agent_runtime();
    init_file_lock();
    init_ecosystem_constants();
    init_signed_ledger();
    AIMAESTRO_DIR = getStateDir();
    AGENTS_DIR = path28.join(AIMAESTRO_DIR, "agents");
    REGISTRY_FILE = path28.join(AGENTS_DIR, "registry.json");
    registryLedger = new SignedLedger(REGISTRY_FILE);
    SYSTEM_HELPER_NAMES = /* @__PURE__ */ new Set([
      "haephestos",
      "haephestos-creation-helper",
      "creation-helper",
      "role-plugins",
      "cemetery"
    ]);
    FEMALE_NAMES = [
      "Maria",
      "Sofia",
      "Lucia",
      "Julia",
      "Natalia",
      "Olivia",
      "Victoria",
      "Valeria",
      "Cecilia",
      "Emilia",
      "Amelia",
      "Patricia",
      "Sylvia",
      "Lydia",
      "Gloria",
      "Virginia",
      "Eugenia",
      "Aurelia",
      "Daria",
      "Flavia",
      "Livia",
      "Nadia",
      "Ophelia",
      "Saskia",
      "Talia",
      "Alicia",
      "Anastasia",
      "Antonia",
      "Dahlia",
      "Giulia",
      "Octavia",
      "Tatiana",
      "Xenia",
      "Aria",
      "Mia",
      "Kaia",
      "Gia",
      "Laetitia",
      "Cynthia",
      "Titania",
      "Acacia",
      "Cassia",
      "Cordelia",
      "Fuchsia",
      "Honoria",
      "Lavinia",
      "Luciana"
    ];
    MALE_NAMES = [
      "Kai",
      "Nikolai",
      "Malachi",
      "Cain",
      "Blaine",
      "Zain",
      "Aidan",
      "Rainer",
      "Gaius",
      "Caius",
      "Daire",
      "Jairus",
      "Zaire",
      "Jair",
      "Malakai",
      "Raiden",
      "Craig",
      "Aiken",
      "Kaine",
      "Zaiden",
      "Caiden",
      "Faisal",
      "Naim",
      "Chaim",
      "Blaise",
      "Raimundo",
      "Kairo",
      "Saif",
      "Raine",
      "Dailey",
      "Aindrea",
      "Laird",
      "Rais",
      "Aime",
      "Baird",
      "Cais",
      "Daimhin",
      "Ephraim",
      "Germain",
      "Haim"
    ];
    _cachedAgents = null;
    _cachedMtimeMs = 0;
    _claudeArgsMigrationDone = false;
    DEFAULT_AI_MAESTRO_SKILLS = [
      "agent-messaging",
      "docs-search",
      "graph-query",
      "memory-search",
      "planning"
    ];
  }
});

// src/lib/governance-peers.ts
var PEERS_DIR;
var init_governance_peers = __esm({
  "src/lib/governance-peers.ts"() {
    init_governance2();
    init_team_registry();
    init_file_lock();
    init_ecosystem_constants();
    PEERS_DIR = statePath("governance-peers");
  }
});

// src/lib/governance-sync.ts
var init_governance_sync = __esm({
  "src/lib/governance-sync.ts"() {
    init_hosts_config();
    init_host_keys();
    init_governance2();
    init_agent_registry();
    init_team_registry();
    init_governance_peers();
  }
});

// src/lib/team-registry.ts
import fs25 from "fs";
import path29 from "path";
function ensureTeamsDir() {
  if (!fs25.existsSync(TEAMS_DIR)) {
    fs25.mkdirSync(TEAMS_DIR, { recursive: true });
  }
}
function loadTeams() {
  try {
    ensureTeamsDir();
    if (!fs25.existsSync(TEAMS_FILE)) {
      return [];
    }
    const data = fs25.readFileSync(TEAMS_FILE, "utf-8");
    const parsed = JSON.parse(data);
    const teams = Array.isArray(parsed.teams) ? parsed.teams : [];
    let needsSave = false;
    for (const team of teams) {
      if (team.type !== "closed") {
        team.type = "closed";
        needsSave = true;
      }
    }
    if (needsSave && !migrationDone) {
      migrationDone = true;
      saveTeams(teams);
    }
    _prevTeams = teams;
    return teams;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}
function saveTeams(teams) {
  ensureTeamsDir();
  const diff = (0, import_fast_json_patch2.compare)(_prevTeams, teams);
  const op = _prevTeams.length === 0 && teams.length > 0 ? "create" : teams.length < _prevTeams.length ? "delete" : "update";
  const file = { version: 1, teams };
  const tmpFile = TEAMS_FILE + ".tmp." + process.pid;
  fs25.writeFileSync(tmpFile, JSON.stringify(file, null, 2), "utf-8");
  fs25.renameSync(tmpFile, TEAMS_FILE);
  _prevTeams = teams;
  if (diff.length > 0) {
    teamsLedger.append(op, "teams/teams.json", diff).catch((err) => {
      console.error("[signed-ledger] AUDIT GAP: teams mutation NOT recorded in ledger:", err instanceof Error ? err.message : err);
    });
  }
}
var import_fast_json_patch2, migrationDone, AIMAESTRO_DIR2, TEAMS_DIR, TEAMS_FILE, teamsLedger, _prevTeams;
var init_team_registry = __esm({
  "src/lib/team-registry.ts"() {
    import_fast_json_patch2 = __toESM(require_fast_json_patch(), 1);
    init_file_lock();
    init_governance_sync();
    init_ecosystem_constants();
    init_signed_ledger();
    migrationDone = false;
    AIMAESTRO_DIR2 = getStateDir();
    TEAMS_DIR = path29.join(AIMAESTRO_DIR2, "teams");
    TEAMS_FILE = path29.join(TEAMS_DIR, "teams.json");
    teamsLedger = new SignedLedger(TEAMS_FILE);
    _prevTeams = [];
  }
});

// src/types/governance.ts
var DEFAULT_GOVERNANCE_CONFIG;
var init_governance = __esm({
  "src/types/governance.ts"() {
    DEFAULT_GOVERNANCE_CONFIG = {
      version: 1,
      passwordHash: null,
      passwordSetAt: null,
      managerId: null,
      userAuthorityModelEnabled: false,
      maestroUserId: null,
      maestroDelegateUserId: null
    };
  }
});

// src/lib/session-auth.ts
var DAY_MS, g, sessions, sessionMutex;
var init_session_auth = __esm({
  "src/lib/session-auth.ts"() {
    init_security_config();
    DAY_MS = 24 * 60 * 60 * 1e3;
    g = globalThis;
    sessions = g.__aiMaestroSessionsMap ?? /* @__PURE__ */ new Map();
    if (!g.__aiMaestroSessionsMap) g.__aiMaestroSessionsMap = sessions;
    sessionMutex = g.__aiMaestroSessionMutex ?? Promise.resolve();
    Object.defineProperty(g, "__aiMaestroSessionMutex", {
      get: () => sessionMutex,
      set: (v) => {
        sessionMutex = v;
      },
      configurable: true
    });
  }
});

// src/lib/user-registry.ts
var user_registry_exports = {};
__export(user_registry_exports, {
  createMaestroFromLegacy: () => createMaestroFromLegacy,
  getActiveMaestroUserId: () => getActiveMaestroUserId,
  getActiveMaestroUserIdFromList: () => getActiveMaestroUserIdFromList,
  getMaestroDelegateUserId: () => getMaestroDelegateUserId,
  getMaestroUserId: () => getMaestroUserId,
  getUser: () => getUser,
  getUserByAid: () => getUserByAid,
  getUserByName: () => getUserByName,
  loadUsers: () => loadUsers,
  saveUser: () => saveUser,
  setUserEmail: () => setUserEmail,
  softDeleteUser: () => softDeleteUser
});
import fs26 from "fs";
import path30 from "path";
function ensureAimaestroDir() {
  if (!fs26.existsSync(AIMAESTRO_DIR3)) {
    fs26.mkdirSync(AIMAESTRO_DIR3, { recursive: true });
  }
}
function loadUsers() {
  try {
    ensureAimaestroDir();
    if (!fs26.existsSync(USERS_FILE)) {
      _prevUsers = [];
      return [];
    }
    const data = fs26.readFileSync(USERS_FILE, "utf-8");
    const parsed = JSON.parse(data);
    const users = Array.isArray(parsed.users) ? parsed.users : [];
    _prevUsers = JSON.parse(data).users ?? [];
    return users;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}
function writeUsers(users) {
  ensureAimaestroDir();
  const diff = (0, import_fast_json_patch3.compare)(_prevUsers, users);
  const op = _prevUsers.length === 0 && users.length > 0 ? "create" : users.length < _prevUsers.length ? "delete" : "update";
  const file = { version: 1, users };
  const tmpFile = USERS_FILE + ".tmp." + process.pid;
  fs26.writeFileSync(tmpFile, JSON.stringify(file, null, 2), "utf-8");
  fs26.renameSync(tmpFile, USERS_FILE);
  _prevUsers = users;
  if (diff.length > 0) {
    usersLedger.append(op, "users/users.json", diff).catch((err) => {
      console.error("[signed-ledger] AUDIT GAP: users mutation NOT recorded in ledger:", err instanceof Error ? err.message : err);
    });
  }
}
function getUser(id) {
  if (!id) return null;
  const u = loadUsers().find((u2) => u2.id === id);
  return u && !u.deletedAt ? u : null;
}
function getUserByAid(aid) {
  if (!aid) return null;
  const u = loadUsers().find((u2) => u2.aid === aid);
  return u && !u.deletedAt ? u : null;
}
function getUserByName(name) {
  if (!name) return null;
  const u = loadUsers().find((u2) => u2.name === name);
  return u && !u.deletedAt ? u : null;
}
async function saveUser(rec) {
  return withLock("users", () => {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === rec.id);
    if (idx >= 0) {
      users[idx] = rec;
    } else {
      users.push(rec);
    }
    writeUsers(users);
    return rec;
  });
}
async function setUserEmail(id, email) {
  return withLock("users", () => {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0 || users[idx].deletedAt) return null;
    users[idx] = { ...users[idx], email: email ? email.trim() : null };
    writeUsers(users);
    return users[idx];
  });
}
async function softDeleteUser(id) {
  const updated = await withLock("users", () => {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0 || users[idx].deletedAt) return null;
    users[idx] = { ...users[idx], deletedAt: (/* @__PURE__ */ new Date()).toISOString() };
    writeUsers(users);
    return users[idx];
  });
  if (!updated) return null;
  if (updated.assistantAgentId) {
    try {
      const agentRegistry = (init_agent_registry(), __toCommonJS(agent_registry_exports));
      await agentRegistry.deleteAgent(updated.assistantAgentId, false);
    } catch (err) {
      console.error("[user-registry] R39.6 ASSISTANT cascade-delete failed for", updated.assistantAgentId, "\u2014", err instanceof Error ? err.message : err);
    }
  }
  return updated;
}
function getActiveMaestroUserIdFromList() {
  const users = loadUsers().filter((u) => !u.deletedAt);
  const delegate = users.find((u) => u.title === "maestro-delegate");
  if (delegate) return delegate.id;
  const maestro = users.find((u) => u.title === "maestro");
  return maestro ? maestro.id : null;
}
function getActiveMaestroUserId() {
  return getActiveMaestroUserIdFromList();
}
function getMaestroDelegateUserId() {
  const u = loadUsers().find((u2) => u2.title === "maestro-delegate" && !u2.deletedAt);
  return u ? u.id : null;
}
function getMaestroUserId() {
  const u = loadUsers().find((u2) => u2.title === "maestro" && !u2.deletedAt);
  return u ? u.id : null;
}
function createMaestroFromLegacy(legacy) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const rec = {
    id: v4_default(),
    aid: "",
    // populated when the user's AID is registered; empty = not yet bound
    name: legacy.name,
    avatar: legacy.avatar,
    title: "maestro",
    native: true,
    passwordHash: legacy.passwordHash,
    passwordSetAt: legacy.passwordSetAt,
    assistantAgentId: null,
    // MAESTRO uses the MANAGER agent — no ASSISTANT (R39.1)
    createdAt: now
  };
  const users = loadUsers();
  users.push(rec);
  writeUsers(users);
  return rec;
}
var import_fast_json_patch3, AIMAESTRO_DIR3, USERS_FILE, usersLedger, _prevUsers;
var init_user_registry = __esm({
  "src/lib/user-registry.ts"() {
    init_dist_node();
    import_fast_json_patch3 = __toESM(require_fast_json_patch(), 1);
    init_file_lock();
    init_ecosystem_constants();
    init_signed_ledger();
    AIMAESTRO_DIR3 = getStateDir();
    USERS_FILE = path30.join(AIMAESTRO_DIR3, "users.json");
    usersLedger = new SignedLedger(USERS_FILE);
    _prevUsers = [];
  }
});

// src/lib/governance.ts
import fs27 from "fs";
import path31 from "path";
function ensureAimaestroDir2() {
  if (!fs27.existsSync(AIMAESTRO_DIR4)) {
    fs27.mkdirSync(AIMAESTRO_DIR4, { recursive: true });
  }
}
function generateUserName() {
  const n = Math.floor(Math.random() * 999) + 1;
  return `user${String(n).padStart(3, "0")}`;
}
function maybeMigrateMaestroUser(parsed) {
  if (_userMigrationDone) return;
  if (parsed.userAuthorityModelEnabled !== true) return;
  if (parsed.maestroUserId) {
    _userMigrationDone = true;
    return;
  }
  _userMigrationDone = true;
  try {
    const userRegistry = (init_user_registry(), __toCommonJS(user_registry_exports));
    const existing = userRegistry.getActiveMaestroUserIdFromList();
    if (existing) {
      const fresh2 = { ...parsed, maestroUserId: existing };
      saveGovernance(fresh2);
      return;
    }
    const rec = userRegistry.createMaestroFromLegacy({
      name: parsed.userName ?? generateUserName(),
      avatar: parsed.userAvatar,
      passwordHash: parsed.passwordHash,
      passwordSetAt: parsed.passwordSetAt
    });
    const fresh = { ...parsed, maestroUserId: rec.id };
    saveGovernance(fresh);
  } catch (err) {
    _userMigrationDone = false;
    console.error("[governance] R36/R37 first-MAESTRO migration failed (will retry):", err instanceof Error ? err.message : err);
  }
}
function loadGovernance() {
  ensureAimaestroDir2();
  if (!fs27.existsSync(GOVERNANCE_FILE)) {
    const init = { ...DEFAULT_GOVERNANCE_CONFIG, userName: generateUserName() };
    saveGovernance(init);
    return init;
  }
  try {
    const data = fs27.readFileSync(GOVERNANCE_FILE, "utf-8");
    const parsed = JSON.parse(data);
    if (parsed.version !== 1) {
      console.error(`[governance] Unsupported config version: ${parsed.version} (expected 1). Returning defaults. File NOT overwritten -- manual migration required: ${GOVERNANCE_FILE}`);
      return { ...DEFAULT_GOVERNANCE_CONFIG };
    }
    if (!parsed.userName) {
      parsed.userName = generateUserName();
      if (!_governanceMigrationDone) {
        _governanceMigrationDone = true;
        saveGovernance(parsed);
      }
    }
    _prevGovernance = parsed;
    maybeMigrateMaestroUser(parsed);
    return parsed;
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.error("[governance] CORRUPTION: governance.json contains invalid JSON \u2014 returning defaults. Manual inspection required:", GOVERNANCE_FILE);
      try {
        const backupPath = GOVERNANCE_FILE + ".corrupted." + Date.now();
        fs27.copyFileSync(GOVERNANCE_FILE, backupPath);
        console.error(`[governance] Corrupted config backed up to ${backupPath}`);
      } catch {
      }
      saveGovernance(DEFAULT_GOVERNANCE_CONFIG);
    } else {
      const code = error.code;
      if (code === "ENOENT") {
        console.warn("[governance] governance.json disappeared between check and read \u2014 reinitializing defaults");
        saveGovernance(DEFAULT_GOVERNANCE_CONFIG);
      } else {
        console.error(`[governance] Failed to read governance config (${code ?? "unknown"}):`, error);
      }
    }
    return { ...DEFAULT_GOVERNANCE_CONFIG };
  }
}
function saveGovernance(config) {
  ensureAimaestroDir2();
  const prev = _prevGovernance ?? DEFAULT_GOVERNANCE_CONFIG;
  const diff = (0, import_fast_json_patch4.compare)(prev, config);
  const tmpFile = GOVERNANCE_FILE + `.tmp.${process.pid}`;
  fs27.writeFileSync(tmpFile, JSON.stringify(config, null, 2), "utf-8");
  fs27.renameSync(tmpFile, GOVERNANCE_FILE);
  _prevGovernance = config;
  if (diff.length > 0) {
    governanceLedger.append("update", "governance.json", diff).catch((err) => {
      console.error("[signed-ledger] AUDIT GAP: governance mutation NOT recorded in ledger:", err instanceof Error ? err.message : err);
    });
  }
}
function isManager(agentId) {
  const config = loadGovernance();
  if (!config.managerId || !agentId) return false;
  return config.managerId === agentId;
}
function isChiefOfStaffAnywhere(agentId) {
  if (!agentId) return false;
  const teams = loadTeams();
  return teams.some(
    (team) => team.chiefOfStaffId === agentId
  );
}
var import_fast_json_patch4, AIMAESTRO_DIR4, GOVERNANCE_FILE, governanceLedger, _prevGovernance, _governanceMigrationDone, _userMigrationDone;
var init_governance2 = __esm({
  "src/lib/governance.ts"() {
    import_fast_json_patch4 = __toESM(require_fast_json_patch(), 1);
    init_team_registry();
    init_file_lock();
    init_governance();
    init_governance_sync();
    init_agent_registry();
    init_ecosystem_constants();
    init_signed_ledger();
    init_session_auth();
    AIMAESTRO_DIR4 = getStateDir();
    GOVERNANCE_FILE = path31.join(AIMAESTRO_DIR4, "governance.json");
    governanceLedger = new SignedLedger(GOVERNANCE_FILE);
    _prevGovernance = null;
    _governanceMigrationDone = false;
    _userMigrationDone = false;
  }
});

// src/lib/authorization.ts
function agentAuthority(title) {
  if (!title) return 0;
  const rung = Object.hasOwn(TRDD_AUTHORITY, title) ? TRDD_AUTHORITY[title] : void 0;
  return rung === void 0 || rung >= TRDD_AUTHORITY.user ? 0 : rung;
}
function authorize(auth, action, targetAgentId, trdd) {
  if (auth.error) {
    return { allowed: false, reason: auth.error };
  }
  if (auth.userId && auth.userTitle !== "maestro" && auth.userTitle !== "maestro-delegate") {
    return {
      allowed: false,
      reason: `User "${auth.userTitle ?? "user"}" is not authorized to ${action} via the AI Maestro API`
    };
  }
  if (!auth.agentId) {
    return { allowed: true };
  }
  const title = auth.governanceTitle || lookupGovernanceTitle(auth.agentId);
  if (action === "change-title") {
    if (targetAgentId && targetAgentId === auth.agentId) {
      return { allowed: false, reason: "No agent can change its own governance title" };
    }
    if (title === "manager") {
      return { allowed: true };
    }
    if (title === "chief-of-staff") {
      if (!targetAgentId) {
        return { allowed: false, reason: "Chief-of-Staff must specify target agent for title change" };
      }
      const supervision = cosSupervision(auth.agentId, targetAgentId);
      if (supervision === "ok") {
        let rawTargetTitle;
        try {
          const targetAgent = getAgent(targetAgentId);
          if (!targetAgent) {
            return { allowed: false, reason: `Chief-of-Staff cannot change the title of ${targetAgentId}: target agent is not in the registry (TRDD-A50RC5G8)` };
          }
          rawTargetTitle = targetAgent.governanceTitle;
        } catch (err) {
          console.error("[authorization] change-title target lookup failed:", err);
          return { allowed: false, reason: "Chief-of-Staff cannot change the title of an agent whose record could not be read (TRDD-A50RC5G8)" };
        }
        const targetTitle = typeof rawTargetTitle === "string" ? rawTargetTitle.trim().toLowerCase() : "";
        if (targetTitle === "manager" || targetTitle === "assistant") {
          return { allowed: false, reason: "Chief-of-Staff cannot change the title of a MANAGER or an ASSISTANT (TRDD-A50RC5G8)" };
        }
        return { allowed: true };
      }
      if (supervision === "unreadable") {
        return { allowed: false, reason: "Team registry could not be read; refusing to change the title (TRDD-A50RC5G8)" };
      }
      return { allowed: false, reason: "Chief-of-Staff can only change titles of agents in their own team" };
    }
    return { allowed: false, reason: `Only MANAGER or CHIEF-OF-STAFF can change governance titles` };
  }
  if (action === "delete-agent") {
    if (targetAgentId && targetAgentId === auth.agentId) {
      return { allowed: false, reason: "No agent can delete itself via API" };
    }
    if (title === "manager") {
      return { allowed: true };
    }
    if (title === "chief-of-staff") {
      const supervision = targetAgentId ? cosSupervision(auth.agentId, targetAgentId) : "not-cos";
      if (supervision === "unreadable") {
        return { allowed: false, reason: "Team registry could not be read; refusing (soft delete only)" };
      }
      if (supervision === "not-cos") {
        return {
          allowed: false,
          reason: "You are not the chief of staff of any team that contains this agent (soft delete only)"
        };
      }
      if (supervision === "other-team") {
        return { allowed: false, reason: "Chief-of-Staff can only delete agents in their own team (soft delete only)" };
      }
      let rawTitle;
      try {
        const targetAgent = getAgent(targetAgentId);
        if (!targetAgent) {
          return {
            allowed: false,
            reason: `A CHIEF-OF-STAFF may not delete ${targetAgentId}: target agent is not in the registry (TRDD-A50RC5G8)`
          };
        }
        rawTitle = targetAgent.governanceTitle;
      } catch (err) {
        console.error("[authorization] delete-agent target lookup failed:", err);
        return {
          allowed: false,
          reason: "A CHIEF-OF-STAFF may not delete an agent whose record could not be read (TRDD-A50RC5G8)"
        };
      }
      const targetTitle = typeof rawTitle === "string" ? rawTitle.trim().toLowerCase() : "";
      if (!targetTitle) {
        return {
          allowed: false,
          reason: "A CHIEF-OF-STAFF may not delete an agent that has no governance title (TRDD-A50RC5G8)"
        };
      }
      if (!COS_DELETABLE_TITLES.includes(targetTitle)) {
        return {
          allowed: false,
          reason: `A CHIEF-OF-STAFF may delete only team members it supervises (${COS_DELETABLE_TITLES.join(", ")}); target title is ${targetTitle}`
        };
      }
      return { allowed: true };
    }
    return { allowed: false, reason: "Only MANAGER, or a CHIEF-OF-STAFF over its own team, can delete agents (soft delete only)" };
  }
  if (action === "manage-team") {
    if (title === "manager") {
      return { allowed: true };
    }
    return { allowed: false, reason: "Only MANAGER can manage teams" };
  }
  if (action === "create-agent") {
    if (title === "manager" || title === "chief-of-staff") {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: "Only MANAGER and CHIEF-OF-STAFF can create agents (R30.1/R30.2); a COS additionally requires a MANAGER mandate"
    };
  }
  if (action === "register-agent") {
    return { allowed: false, reason: "Only the system owner can register agent records" };
  }
  if (action === "export-agent") {
    return {
      allowed: false,
      reason: "Only the system owner can export an agent \u2014 the archive contains keys/private.pem"
    };
  }
  if (action === "manage-trdd") {
    if (!trdd) {
      return {
        allowed: false,
        reason: "manage-trdd requires the TRDD context (verb + min-approval-requirement)"
      };
    }
    const callerRung = agentAuthority(title);
    const requiredRung = Object.hasOwn(TRDD_AUTHORITY, trdd.minApproval) ? TRDD_AUTHORITY[trdd.minApproval] : TRDD_AUTHORITY.manager;
    switch (trdd.verb) {
      // `edit` = the mechanical column transitions, which are EXEMPT from
      // approval (aimaestro-manager-approval-defaults.md §A). So the gate is
      // OWNERSHIP, not tier: the card's assignee drives its own card, its team's
      // ORCHESTRATOR dispatches it, MANAGER may always act.
      case "edit": {
        if (title === "manager") return { allowed: true };
        if (trdd.assigneeAgentId && trdd.assigneeAgentId === auth.agentId) {
          return { allowed: true };
        }
        if (title === "orchestrator" && trdd.assigneeAgentId) {
          const orch = orchestratorOverAssignee(auth.agentId, trdd.assigneeAgentId);
          if (orch === "ok") return { allowed: true };
          if (orch === "unreadable") {
            return { allowed: false, reason: "Team registry could not be read; refusing to edit the TRDD (TRDD-A50RC5G8)" };
          }
          return {
            allowed: false,
            reason: "ORCHESTRATOR can only edit TRDDs assigned within its own team"
          };
        }
        return {
          allowed: false,
          reason: "Only the TRDD assignee, its team ORCHESTRATOR, or MANAGER can edit a TRDD"
        };
      }
      // approve / promote share one rule because promotion IS the approval act.
      // Letting them diverge would make `promote` a way to launder an approval
      // the caller could not grant.
      case "approve":
      case "promote": {
        if (trdd.createdByAgentId && trdd.createdByAgentId === auth.agentId) {
          return { allowed: false, reason: `An agent cannot ${trdd.verb} a TRDD it authored` };
        }
        if (trdd.minApproval === "user") {
          return {
            allowed: false,
            reason: `This TRDD requires USER approval \u2014 no agent can ${trdd.verb} it`
          };
        }
        if (callerRung < requiredRung) {
          return {
            allowed: false,
            reason: `${title || "agent"} cannot ${trdd.verb} a TRDD requiring ${trdd.minApproval} approval`
          };
        }
        return { allowed: true };
      }
      // `refuse` carries the same authority as approve — deciding a proposal is
      // ONE gate, whichever way it goes. Self is deliberately NOT banned here:
      // refusing your own proposal is a withdrawal, and withdrawing costs the
      // system nothing.
      case "refuse": {
        if (trdd.minApproval === "user") {
          return {
            allowed: false,
            reason: "This TRDD requires USER approval \u2014 no agent can refuse it"
          };
        }
        if (callerRung < requiredRung) {
          return {
            allowed: false,
            reason: `${title || "agent"} cannot refuse a TRDD requiring ${trdd.minApproval} approval`
          };
        }
        return { allowed: true };
      }
      // `archive` makes a card DEFINITIVE (TRDD-MQE5D28T D3, owner rulings 2026-09-24).
      // Who may do it depends on the card's life stage, read from disk BEFORE the move:
      //   proposals/ → its AUTHOR only. MANAGER and CHIEF-OF-STAFF never archive a proposal.
      //   failed     → MANAGER, or the CHIEF-OF-STAFF of the assignee's team — never the
      //                owner. The column checked is the one on disk, so asking for
      //                `state: cancelled` cannot launder a failed card past this rule.
      //   otherwise  → MANAGER or the owner (assignee or author), as before.
      // These rules bind AGENTS: the human system owner is granted before this matrix
      // (`!auth.agentId`), which is intended — outside the harness the USER decides.
      // WHICH target states are legal is a DATA invariant enforced in trdd-authz.ts,
      // because it must bind that human owner too.
      case "archive": {
        if (!trdd.zone) {
          return { allowed: false, reason: "archive requires the card's folder (zone) to decide who may archive it" };
        }
        if (trdd.zone === "archived") {
          return {
            allowed: false,
            reason: "Archived cards are immutable, definitive history \u2014 they cannot be archived again (owner ruling 2026-09-24: no option may exist to un-archive a TRDD)"
          };
        }
        if (trdd.zone === "proposals") {
          if (trdd.createdByAgentId && trdd.createdByAgentId === auth.agentId) return { allowed: true };
          return {
            allowed: false,
            reason: "Only its author can archive a proposal \u2014 MANAGER and CHIEF-OF-STAFF never archive a proposal (owner ruling 2026-09-24)"
          };
        }
        if (trdd.column === "failed") {
          if (title === "manager") return { allowed: true };
          if (title === "chief-of-staff" && trdd.assigneeAgentId) {
            const supervision = cosSupervision(auth.agentId, trdd.assigneeAgentId);
            if (supervision === "ok") {
              return { allowed: true };
            }
            if (supervision === "unreadable") {
              return { allowed: false, reason: "Team registry could not be read; refusing to archive a failed TRDD (TRDD-A50RC5G8)" };
            }
          }
          return {
            allowed: false,
            reason: "Archiving a failed TRDD makes it definitive \u2014 only MANAGER, or the CHIEF-OF-STAFF of its assignee's team, may decide that (owner rulings 2026-09-24)"
          };
        }
        if (title === "manager") return { allowed: true };
        const isOwner = trdd.assigneeAgentId && trdd.assigneeAgentId === auth.agentId || trdd.createdByAgentId && trdd.createdByAgentId === auth.agentId;
        if (isOwner) return { allowed: true };
        return { allowed: false, reason: "Only the TRDD owner or MANAGER can archive a TRDD" };
      }
      default: {
        const unknown = trdd.verb;
        return { allowed: false, reason: `Unknown TRDD verb: ${String(unknown)}` };
      }
    }
  }
  if (DRIVE_ACTIONS.has(action) && targetAgentId !== auth.agentId) {
    return {
      allowed: false,
      reason: `R42: no agent may ${action} on another agent \u2014 not even a MANAGER or CHIEF-OF-STAFF. Messaging is the only channel of agent-to-agent influence: ask, never inject.`
    };
  }
  if (action === "unblock-prompt" && targetAgentId !== auth.agentId) {
    if (!targetAgentId) {
      return {
        allowed: false,
        reason: "R42.8: unblocking requires a resolved target agent \u2014 refusing an unidentified target"
      };
    }
    let targetTitle = null;
    try {
      const targetAgent = getAgent(targetAgentId);
      if (!targetAgent) {
        return {
          allowed: false,
          reason: `R42.8: target agent ${targetAgentId} is not in the registry \u2014 refusing to unblock an unknown session`
        };
      }
      targetTitle = targetAgent.governanceTitle?.toLowerCase() ?? null;
    } catch (err) {
      console.error("[authorization] R42.8 target lookup failed:", err);
      return {
        allowed: false,
        reason: "R42.8: could not read the target agent record \u2014 refusing to unblock"
      };
    }
    if (targetTitle === "assistant") {
      return {
        allowed: false,
        reason: "R42.8: no title may unblock an ASSISTANT \u2014 its session is a human conversation surface, so injected text is indistinguishable from something the human said."
      };
    }
    if (title === "manager") {
      return { allowed: true };
    }
    if (title === "chief-of-staff") {
      const supervision = cosSupervision(auth.agentId, targetAgentId);
      if (supervision === "ok") {
        return { allowed: true };
      }
      if (supervision === "unreadable") {
        return { allowed: false, reason: "R42.8: team registry could not be read \u2014 refusing to unblock (TRDD-A50RC5G8)" };
      }
      return {
        allowed: false,
        reason: "R42.8: a CHIEF-OF-STAFF may only unblock agents of its OWN team"
      };
    }
    return {
      allowed: false,
      reason: `R42.8: only a MANAGER or a CHIEF-OF-STAFF may unblock another agent (caller title: ${title})`
    };
  }
  if (targetAgentId && targetAgentId === auth.agentId) {
    if (SELF_DRIVE_ACTIONS.has(action)) {
      return { allowed: true };
    }
    return { allowed: false, reason: "No agent can modify itself via the AI Maestro API" };
  }
  return decideFromPolicy(ACTION_POLICY, auth, title, action, targetAgentId);
}
function decideFromPolicy(table, auth, title, action, targetAgentId) {
  if (!auth.agentId) return { allowed: false, reason: "No caller identity for a matrix decision" };
  const policy = table[action];
  if (!policy) {
    return {
      allowed: false,
      reason: `No authorization policy is defined for action "${String(action)}" \u2014 denying (TRDD-L6VV9Q7U)`
    };
  }
  if (policy.kind === "branch") {
    return {
      allowed: false,
      reason: `The policy for "${action}" is decided by its own branch, which did not run \u2014 denying rather than inheriting a grant (TRDD-L6VV9Q7U)`
    };
  }
  if (policy.kind === "unruled") {
    return {
      allowed: false,
      reason: `No rule authorises "${action}" \u2014 undecided governance question, denied by default (TRDD-L6VV9Q7U: ${policy.rule})`
    };
  }
  if (title === "manager") {
    if (policy.manager) return { allowed: true };
    return { allowed: false, reason: `MANAGER may not ${action} another agent (${policy.rule})` };
  }
  if (title === "chief-of-staff") {
    if (!targetAgentId) {
      return { allowed: false, reason: "Chief-of-Staff must specify a target agent" };
    }
    if (!policy.cosOwnTeam) {
      return { allowed: false, reason: `Chief-of-Staff may not ${action} another agent (${policy.rule})` };
    }
    const supervision = cosSupervision(auth.agentId, targetAgentId);
    if (supervision === "ok") {
      return { allowed: true };
    }
    if (supervision === "unreadable") {
      return { allowed: false, reason: `Team registry could not be read; refusing to ${action} (TRDD-A50RC5G8)` };
    }
    return { allowed: false, reason: `Chief-of-Staff can only ${action} agents in their own team` };
  }
  if (!targetAgentId) {
    return { allowed: false, reason: `${title || "agent"} cannot ${action}` };
  }
  return { allowed: false, reason: `${title || "agent"} cannot ${action} other agents` };
}
function lookupGovernanceTitle(agentId) {
  try {
    if (isManager(agentId)) return "manager";
    if (isChiefOfStaffAnywhere(agentId)) return "chief-of-staff";
    const agent = getAgent(agentId);
    return agent?.governanceTitle || "autonomous";
  } catch (err) {
    console.warn("[authorization] lookupGovernanceTitle failed, falling back to autonomous:", { agentId, err });
    return "autonomous";
  }
}
function cosSupervision(cosId, targetId) {
  try {
    const chaired = loadTeams().filter((team) => team.chiefOfStaffId === cosId);
    if (chaired.length === 0) return "not-cos";
    return chaired.some((team) => team.agentIds?.includes(targetId) || team.orchestratorId === targetId) ? "ok" : "other-team";
  } catch (err) {
    console.warn("[authorization] cosSupervision failed, denying:", { cosId, targetId, err });
    return "unreadable";
  }
}
function orchestratorOverAssignee(orchId, assigneeId) {
  try {
    return loadTeams().some(
      (team) => team.orchestratorId === orchId && (team.agentIds?.includes(assigneeId) || team.chiefOfStaffId === assigneeId || team.orchestratorId === assigneeId)
    ) ? "ok" : "denied";
  } catch (err) {
    console.warn("[authorization] orchestratorOverAssignee failed, denying:", { orchId, assigneeId, err });
    return "unreadable";
  }
}
var TRDD_AUTHORITY, SELF_DRIVE_ACTIONS, DRIVE_ACTIONS, ACTION_POLICY_ROWS, ACTION_POLICY, COS_DELETABLE_TITLES;
var init_authorization = __esm({
  "src/lib/authorization.ts"() {
    init_governance2();
    init_agent_registry();
    init_team_registry();
    TRDD_AUTHORITY = {
      none: 0,
      orchestrator: 1,
      "chief-of-staff": 2,
      manager: 3,
      user: 4
    };
    SELF_DRIVE_ACTIONS = /* @__PURE__ */ new Set([
      "send-command",
      "hibernate-agent",
      // Answering your OWN pending prompt is the original `ama-session` use case and
      // predates R42.8 — it is self-drive, not an exception to anything.
      "unblock-prompt"
    ]);
    DRIVE_ACTIONS = /* @__PURE__ */ new Set([
      "send-command",
      "restart-session"
    ]);
    ACTION_POLICY_ROWS = {
      // ── Governed by a dedicated branch ABOVE the matrix ──────────────────────
      // Each of these returns before the matrix is reached, because its rule is not
      // expressible as a title grant: it carries a self-ban, a required target shape,
      // an approval tier, or an unconditional refusal. The row keeps the Record
      // exhaustive AND makes REMOVING the branch fail CLOSED here, instead of quietly
      // reopening the fall-through grant the branch was written to close.
      "change-title": { kind: "branch", rule: "R9/R10 + the no-self-title-change ban \u2014 the change-title branch above" },
      "delete-agent": { kind: "branch", rule: "R11 + the no-self-delete ban + USER ruling 2026-10-05 (MANAGER, or CHIEF-OF-STAFF over its own team; soft only) \u2014 the delete-agent branch above" },
      "manage-team": { kind: "branch", rule: "R9/R10/R12 \u2014 the manage-team branch above" },
      "create-agent": { kind: "branch", rule: "R30.1/R30.2 \u2014 the create-agent branch above" },
      "register-agent": { kind: "branch", rule: "SVC2-CRIT-04, system-owner only \u2014 the register-agent branch above" },
      "export-agent": { kind: "branch", rule: "TRDD-YEE33F3A, system-owner only \u2014 the export-agent branch above" },
      "manage-trdd": { kind: "branch", rule: "TRDD-K2WJH7RF, the approval-tier matrix \u2014 the manage-trdd branch above" },
      "unblock-prompt": { kind: "branch", rule: "R42.8 \u2014 the unblock-prompt branch above (never an ASSISTANT target; MANAGER, or CHIEF-OF-STAFF over its own team)" },
      // ── Evaluated by the matrix tail (the former "General rules") ────────────
      // `manager` / `cosOwnTeam` are the grants that used to be IMPLICIT in the two
      // blanket branches. Each row states the rule that authorises it: these are the
      // DECIDED policies the card contrasts with the undecided four below.
      "modify-agent": { kind: "grant", manager: true, cosOwnTeam: true, rule: "R42.6 (cross-agent CONFIGURATION is preserved; only cross-agent DRIVE is revoked)" },
      "manage-skills": { kind: "grant", manager: true, cosOwnTeam: true, rule: "R42.6 (cross-agent CONFIGURATION is preserved; only cross-agent DRIVE is revoked)" },
      "wake-agent": { kind: "grant", manager: true, cosOwnTeam: true, rule: "R10.3 (LIFECYCLE: start a process; it never makes the victim act)" },
      "hibernate-agent": { kind: "grant", manager: true, cosOwnTeam: true, rule: "R10.3 (LIFECYCLE: stop a process; it never makes the victim act)" },
      "view-agent": { kind: "grant", manager: true, cosOwnTeam: true, rule: "read-only \u2014 the card classes it harmless, so there is no restriction to state" },
      // R42 revokes cross-agent DRIVE for EVERY title. The R42 branch above denies it
      // first, so these rows are reached only on a self-target, which SELF_DRIVE_ACTIONS
      // already decided. `false/false` restates the rule HERE too, so no future
      // re-ordering of the branches can resurrect the grant it revoked.
      "send-command": { kind: "grant", manager: false, cosOwnTeam: false, rule: "R42 (no agent may inject a command into another agent, under any title)" },
      "restart-session": { kind: "grant", manager: false, cosOwnTeam: false, rule: "R42 (stop/restart are keystroke injection, whatever the route is named)" },
      // ── UNRULED LEGACY GRANTS — status quo preserved, NOT a decision (TRDD-L6VV9Q7U) ──
      // These four are the ones the card names. This change is a pure no-op: they keep
      // the grant they always had (MANAGER and own-team CHIEF-OF-STAFF allowed), which
      // was never a decision but the ABSENCE of one. Each rule string starts with
      // 'UNRULED' so the set stays greppable and a test pins it; the USER ruling moves
      // the row. An engineer must not choose for them in either direction.
      "delete-session": { kind: "grant", manager: true, cosOwnTeam: true, rule: "UNRULED \u2014 status quo preserved, NOT a decision. PENDING USER ANSWER asked 2026-10-05: a process-level session kill may be a hard-kill reserved to the user (see TRDD-A50RC5G8). TRDD-L6VV9Q7U ruling 1." },
      "create-session": { kind: "grant", manager: true, cosOwnTeam: true, rule: "UNRULED \u2014 status quo preserved, NOT a decision. Pending TRDD-L6VV9Q7U ruling 2: registry-write + tmux-spawn primitive; register-agent is system-owner only." },
      "link-session": { kind: "grant", manager: true, cosOwnTeam: true, rule: "UNRULED \u2014 status quo preserved, NOT a decision. Pending TRDD-L6VV9Q7U ruling 2: the same registry-write primitive family as create-session/register-agent." },
      "manage-group": { kind: "grant", manager: true, cosOwnTeam: true, rule: "UNRULED \u2014 status quo preserved, NOT a decision. Pending TRDD-L6VV9Q7U ruling 3: R1 defines groups but never says who administers them." }
    };
    for (const row of Object.values(ACTION_POLICY_ROWS)) Object.freeze(row);
    ACTION_POLICY = Object.freeze(ACTION_POLICY_ROWS);
    COS_DELETABLE_TITLES = ["member", "architect", "orchestrator", "integrator"];
  }
});

// src/lib/trdd-verb-decision.ts
var trdd_verb_decision_exports = {};
__export(trdd_verb_decision_exports, {
  decideTrddVerb: () => decideTrddVerb,
  readMinApproval: () => readMinApproval,
  str: () => str2,
  trddActorIdentity: () => trddActorIdentity
});
function str2(v) {
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  return null;
}
function readMinApproval(fm) {
  const raw = str2(fm["min-approval-requirement"])?.toLowerCase();
  if (raw && LADDER.has(raw)) return raw;
  const legacy = str2(fm["approval-tier"]);
  if (legacy && Object.hasOwn(LEGACY_TIER, legacy)) return LEGACY_TIER[legacy];
  return "manager";
}
function resolveActor(v) {
  const s = str2(v);
  if (!s || s === "null" || s === "none" || s === "unassigned") return null;
  const id = parseTrddIdentity(s);
  if (id) {
    if (id.kind !== "agent") return null;
    const agent = getAgent(id.uuid);
    if (!agent) return null;
    if (agent.name !== id.name) {
      console.warn(`[trdd-verb-decision] identity ${s} names "${id.name}" but agent ${id.uuid} is registered as "${agent.name}" \u2014 resolving by id`);
    }
    return id.uuid;
  }
  if (getAgent(s)) return s;
  return getAgentByNameAnyHost(s)?.id ?? null;
}
function trddActorIdentity(agentId) {
  if (!agentId) return "user";
  const agent = getAgent(agentId);
  const identity = agent ? parseTrddIdentity(`${agent.name}#${agentId}`) : null;
  if (!identity) throw new Error(`authenticated agent ${agentId} has no registry name in the identity grammar`);
  return formatTrddIdentity(identity);
}
function decideTrddVerb(auth, designDir2, id, verb) {
  const trdd = readTrdd(designDir2, id);
  if (!trdd) {
    return { allowed: false, status: 404, reason: `TRDD ${id} not found` };
  }
  const fm = trdd.frontmatter ?? {};
  const decision = authorize(auth, "manage-trdd", void 0, {
    verb,
    minApproval: readMinApproval(fm),
    assigneeAgentId: resolveActor(fm["assignee"]),
    createdByAgentId: resolveActor(fm["created-by"]),
    // The life stage and the column AS ON DISK: `archive` authority turns on both
    // (proposal → author only; failed → MANAGER / team COS), and reading them here,
    // inside the document lock, is what stops a requested target state from
    // standing in for the card's real one.
    zone: trdd.zone,
    column: trdd.column
  });
  if (!decision.allowed) {
    return { allowed: false, status: 403, reason: decision.reason ?? `${verb} not authorized` };
  }
  return { allowed: true };
}
var LADDER, LEGACY_TIER;
var init_trdd_verb_decision = __esm({
  "src/lib/trdd-verb-decision.ts"() {
    init_authorization();
    init_trdd_store();
    init_agent_registry();
    init_trdd_vocabulary();
    LADDER = /* @__PURE__ */ new Set(["none", "orchestrator", "chief-of-staff", "manager", "user"]);
    LEGACY_TIER = {
      "0": "none",
      "1": "chief-of-staff",
      "2": "manager",
      "3": "user"
    };
  }
});

// src/scripts/trddgrep.mjs
import fs28 from "fs";
import path32 from "path";
import process2 from "process";
var { makeStdioPipeSafe: makeStdioPipeSafe2 } = await Promise.resolve().then(() => (init_stdio(), stdio_exports));
makeStdioPipeSafe2("trddgrep");
var { TRDD_ZONES: TRDD_ZONES2, listTrddFiles: listTrddFiles2, parseTrddFile: parseTrddFile2, assertDesignDir: assertDesignDir2, STATE_HEADING_SOURCE: STATE_HEADING_SOURCE2, findTrddInSibling: findTrddInSibling2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
var { parseFrontmatterUntyped: parseFrontmatterUntyped2 } = await Promise.resolve().then(() => (init_gray_matter_nocache(), gray_matter_nocache_exports));
var { SHIPPED: SHIPPED2, normalizeTrddRef: normalizeTrddRef2, localRefList: localRefList2, normalizePriority: normalizePriority2, comparePriority: comparePriority2, BLOCKER_FIELDS: BLOCKER_FIELDS2, classifyBlockerRef: classifyBlockerRef2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
var { readyQueueFrom: readyQueueFrom2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
var { findDesignRoot: findDesignRoot2 } = await Promise.resolve().then(() => (init_design_root(), design_root_exports));
var C = {
  b: (s) => `\x1B[1m${s}\x1B[0m`,
  d: (s) => `\x1B[2m${s}\x1B[0m`,
  r: (s) => `\x1B[31m${s}\x1B[0m`,
  g: (s) => `\x1B[32m${s}\x1B[0m`,
  y: (s) => `\x1B[33m${s}\x1B[0m`,
  c: (s) => `\x1B[36m${s}\x1B[0m`
};
process2.on("uncaughtException", (err) => {
  const stale = err?.name === "StaleDocumentError";
  console.error(`${stale ? "STALE " : ""}trddgrep: could not run \u2014 ${err?.message ?? err}`);
  if (process2.env.TRDD_DEBUG) console.error(err?.stack ?? "");
  process2.exit(2);
});
var rawArgv = process2.argv.slice(2);
if (rawArgv.length === 1 && rawArgv[0] === "--version") {
  const { versionLine: versionLine2 } = await Promise.resolve().then(() => (init_plugin_version(), plugin_version_exports));
  console.log(versionLine2());
  process2.exit(0);
}
var noIndex = rawArgv.includes("--no-index");
var rest = rawArgv.filter((a) => a !== "--no-index");
function takeFlag2(list, name) {
  const i = list.indexOf(name);
  if (i < 0) return [void 0, list];
  const value = list[i + 1];
  if (value === void 0) {
    console.error(`trddgrep: ${name} needs a value`);
    process2.exit(2);
  }
  return [value, [...list.slice(0, i), ...list.slice(i + 2)]];
}
function parseVerbArgs(verb, tokens, { switches = [], valued = [], positionals, usage, strictFlags = true }) {
  const sw = /* @__PURE__ */ new Set();
  const values = {};
  const pos = [];
  const own = /* @__PURE__ */ new Set([...switches, ...valued]);
  const fail = (msg) => {
    console.error(`trddgrep: ${msg} \u2014 usage: ${usage}`);
    process2.exit(2);
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (switches.includes(t)) {
      sw.add(t);
    } else if (valued.includes(t)) {
      const v = tokens[i + 1];
      if (v === void 0 || own.has(v)) fail(`${t} needs a value`);
      if (t in values) fail(`${t} given twice on \`${verb}\``);
      values[t] = v;
      i++;
    } else if (strictFlags && t.startsWith("--")) {
      fail(`unrecognised option ${t} on \`${verb}\``);
    } else {
      pos.push(t);
    }
  }
  if (pos.length < positionals.length) fail(`\`${verb}\` is missing ${positionals.slice(pos.length).join(" ")}`);
  if (pos.length > positionals.length) fail(`unrecognised argument(s) on \`${verb}\`: ${pos.slice(positionals.length).join(" ")}`);
  return { switches: sw, values, positionals: pos };
}
var pathVal;
[pathVal, rest] = takeFlag2(rest, "--path");
var designDirVal;
var limitVal;
var columnVal;
var minSeverityVal;
var ruleVal;
[designDirVal, rest] = takeFlag2(rest, "--design-dir");
[limitVal, rest] = takeFlag2(rest, "--limit");
[columnVal, rest] = takeFlag2(rest, "--column");
[minSeverityVal, rest] = takeFlag2(rest, "--min-severity");
[ruleVal, rest] = takeFlag2(rest, "--rule");
var porcelainIdx = rest.indexOf("--porcelain");
var porcelain = porcelainIdx !== -1;
if (porcelain) rest = [...rest.slice(0, porcelainIdx), ...rest.slice(porcelainIdx + 1)];
var jsonIdx = rest.indexOf("--json");
var json = jsonIdx !== -1;
if (json) rest = [...rest.slice(0, jsonIdx), ...rest.slice(jsonIdx + 1)];
var DESIGN_DIVIDER = "<!-- @trdd:design-body -->";
var designBodyIdx = rest.indexOf("--design-body");
var noDesignBodyIdx = rest.indexOf("--no-design-body");
if (designBodyIdx !== -1 && noDesignBodyIdx !== -1) {
  console.error("trddgrep: --design-body and --no-design-body are mutually exclusive \u2014 pass one");
  process2.exit(2);
}
var bodyScope = designBodyIdx !== -1 ? "design" : noDesignBodyIdx !== -1 ? "original" : "all";
rest = rest.filter((t) => t !== "--design-body" && t !== "--no-design-body");
function hasDesignDivider(body) {
  return body.split("\n").some((l) => l.trim() === DESIGN_DIVIDER);
}
function bodySlice(body) {
  if (bodyScope === "all") return body;
  const lines = body.split("\n");
  const i = lines.findIndex((l) => l.trim() === DESIGN_DIVIDER);
  if (i < 0) return bodyScope === "design" ? null : body;
  return bodyScope === "design" ? lines.slice(i + 1).join("\n") : lines.slice(0, i).join("\n");
}
var found = designDirVal ? { rule: "flag", designDir: "", boundary: null } : findDesignRoot2();
var designDir = path32.resolve(designDirVal ?? found.designDir);
if (found.rule === "walk-up") {
  console.error(`trddgrep: corpus ${designDir} (found by walk-up from ${process2.cwd()})`);
}
if (found.rule === "local-walk-up") {
  console.error(`trddgrep: corpus ${designDir} (found by walk-up from ${process2.cwd()}, bounded at ${found.boundary})`);
}
var argv = rest;
var cmd = argv[0] ?? "board";
var EDIT_FLAGS = /* @__PURE__ */ new Set(["--at-line", "--expect", "--replace", "--allow-empty-replace", "--expect-blank"]);
if (EDIT_FLAGS.has(cmd)) {
  console.error(
    `trddgrep: put the verb first \u2014 \`trddgrep edit <id> ${cmd} \u2026\`; the edit flags follow it.`
  );
  process2.exit(2);
}
var KNOWN_FLAGS = /* @__PURE__ */ new Set([
  "--strict",
  // validate | lint | doctor
  "--all",
  // index-verify
  "--repair",
  // index-verify
  "--take-over-foreign",
  // index-verify (only with --repair)
  "--dry-run",
  // fix
  "--design-body",
  // show | search — stripped above; listed so acceptance is not
  "--no-design-body",
  // a function of which filter ran first
  "--help",
  // `trddgrep --help` itself (this scan includes argv[0]); after any verb a --help is that verb's to refuse or, on a mutating verb, print usage (TRDD-YTMZIMXM)
  "-h"
  // INERT: this scan tests only `--` tokens, so -h never reaches it; listed for symmetry only (TRDD-YTMZIMXM)
]);
var STRICT_PARSE_VERBS = /* @__PURE__ */ new Set(["edit", "new", "move", "set", "append", "check-box", "archive"]);
var MUTATING_VERB_USAGE = /* @__PURE__ */ new Map([
  ["edit", "trddgrep edit <id> --at-line N --expect X --replace Y [--no-bump]"],
  ["new", "trddgrep new --title T --task-type X [--author W] [--assignee W] [--column C] [--min-approval none|orchestrator|chief-of-staff|manager|user] [--authority W] [--parent ID] [--npt A,B] [--eht A,B] [--body TEXT]"],
  ["move", "trddgrep move <id> <column> [--approver <identity>] [--reason <text>] [--superseded-by <id>] [--clear-blocker]"],
  ["set", "trddgrep set <id> <field> <value> [--no-bump]"],
  ["append", 'trddgrep append <id> "## Approval log" "<text>" [--create] [--no-bump]'],
  ["check-box", "trddgrep check-box <id> <1-based box number> [--uncheck] [--no-bump]"],
  ["archive", "trddgrep archive <TRDD-ID | file path> [--approver <identity>] [--as completed|cancelled|superseded] [--reason <text>] [--superseded-by <id>] [--clear-blocker]"],
  ["fix", "trddgrep fix <id> [--dry-run]  or  trddgrep fix --path <file> [--dry-run]"],
  ["index-verify", "trddgrep index-verify [--all] [--repair] [--take-over-foreign]"]
]);
if (MUTATING_VERB_USAGE.has(cmd) && (argv[1] === "--help" || argv[1] === "-h")) {
  console.log(`usage: ${MUTATING_VERB_USAGE.get(cmd)}`);
  process2.exit(0);
}
if (!STRICT_PARSE_VERBS.has(cmd)) {
  const unknownFlag = argv.find((t) => t.startsWith("--") && !KNOWN_FLAGS.has(t));
  if (unknownFlag) {
    console.error(`trddgrep: could not run \u2014 unknown option ${unknownFlag} \u2014 see \`trddgrep help\``);
    process2.exit(2);
  }
}
var BODY_READING_VERBS = /* @__PURE__ */ new Set(["show"]);
var CORPUS_VERBS = /* @__PURE__ */ new Set([
  "why",
  "unblocks",
  "roots",
  "next",
  "show",
  "board",
  "doctor",
  "lint",
  "validate",
  "index-verify",
  "fix",
  "edit",
  "env",
  "help",
  "--help",
  "-h"
]);
if (bodyScope !== "all" && (CORPUS_VERBS.has(cmd) || MUTATING_VERB_USAGE.has(cmd)) && !BODY_READING_VERBS.has(cmd)) {
  console.error(
    `trddgrep: --${bodyScope === "design" ? "" : "no-"}design-body narrows which prose \`show\` and the ranked search read; it has no meaning on \`${cmd}\``
  );
  process2.exit(2);
}
if (json && cmd !== "show") {
  console.error(`trddgrep: --json is the \`show <id> --json\` output; it has no meaning on \`${cmd}\``);
  process2.exit(2);
}
if (json && (porcelain || bodyScope !== "all")) {
  console.error("trddgrep: show --json prints the whole card as one object \u2014 it cannot be combined with --porcelain, --design-body or --no-design-body");
  process2.exit(2);
}
var NO_POSITIONAL_VERBS = /* @__PURE__ */ new Map([
  ["lint", ["--strict"]],
  ["validate", ["--strict"]],
  ["doctor", ["--strict"]],
  ["index-verify", ["--all", "--repair", "--take-over-foreign"]],
  ["next", []],
  ["roots", []],
  ["env", []]
]);
if (NO_POSITIONAL_VERBS.has(cmd)) {
  const switches = NO_POSITIONAL_VERBS.get(cmd);
  parseVerbArgs(cmd, argv.slice(1), {
    switches,
    positionals: [],
    // A mutating verb reads its line from MUTATING_VERB_USAGE, so its --help and its refusal agree (TRDD-YTMZIMXM).
    usage: MUTATING_VERB_USAGE.get(cmd) ?? `trddgrep ${cmd}${switches.map((s) => ` [${s}]`).join("")}`
  });
}
var DEFAULT_LIMIT = 20;
var limit = limitVal === void 0 ? DEFAULT_LIMIT : Number(limitVal);
if (!Number.isInteger(limit) || limit < 0) {
  console.error(
    `trddgrep: --limit takes a non-negative integer (0 = no limit), not ${JSON.stringify(limitVal)}`
  );
  process2.exit(2);
}
var capped = (list) => limit === 0 ? list : list.slice(0, limit);
var droppedNote = (list, hint) => limit > 0 && list.length > limit ? `  ${C.y(`\u2026 +${list.length - limit} more not shown`)} ${C.d(hint)}` : null;
var ruleFilter = null;
var filterFindings = (findings) => findings;
if (minSeverityVal !== void 0 || ruleVal !== void 0) {
  const { SEVERITIES: SEVERITIES2, LINT_RULE_CODES: LINT_RULE_CODES2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
  const severityRank = Object.fromEntries(SEVERITIES2.map((s, i) => [s, i]));
  if (minSeverityVal !== void 0 && !Object.hasOwn(severityRank, minSeverityVal)) {
    console.error(`trddgrep: --min-severity takes ${SEVERITIES2.join("|")}, not ${JSON.stringify(minSeverityVal)}`);
    process2.exit(2);
  }
  const minSeverityRank = minSeverityVal === void 0 ? 0 : severityRank[minSeverityVal];
  if (ruleVal !== void 0) {
    const entries = ruleVal.split(",").map((s) => s.trim());
    if (entries.some((s) => s === "")) {
      console.error(`trddgrep: --rule takes a comma list of rule codes with no empty entry, not ${JSON.stringify(ruleVal)}`);
      process2.exit(2);
    }
    const unknown = entries.filter((s) => !LINT_RULE_CODES2.has(s));
    if (unknown.length > 0) {
      console.error(
        `trddgrep: --rule: unknown rule code(s) ${unknown.join(", ")} \u2014 valid codes (LINT_RULE_CODES in lib/trdd-doctor.ts): ` + [...LINT_RULE_CODES2].sort().join(", ")
      );
      process2.exit(2);
    }
    ruleFilter = new Set(entries);
  }
  filterFindings = (findings) => findings.filter((f) => severityRank[f.severity] >= minSeverityRank && (!ruleFilter || ruleFilter.has(f.rule)));
}
if (cmd === "help" || cmd === "--help" || cmd === "-h") {
  try {
    assertDesignDir2(designDir);
  } catch {
    console.log("trddgrep - query, CREATE, MOVE AND validate the TRDD corpus (offline; no server)");
    console.log("Run this from inside a project with a design/ corpus for the full command reference,");
    console.log("or pass --design-dir <path>.");
    process2.exit(0);
  }
}
if (cmd !== "env" && found.rule === "not-found" && !fs28.existsSync(designDir)) {
  console.error(`trddgrep: no design/ found from ${process2.cwd()} up to git toplevel ${found.boundary}`);
}
if (cmd !== "env" && found.rule === "local-scope") {
  console.error(`trddgrep: start ${process2.cwd()} is under .claude/local (LOCAL scope); no walk-up to the project design/`);
}
if (found.rule === "local-scope" && found.boundary === null && (STRICT_PARSE_VERBS.has(cmd) || cmd === "fix" || cmd === "index-verify" && argv.includes("--repair"))) {
  process2.exit(2);
}
if (cmd !== "env") assertDesignDir2(designDir);
if (!["help", "--help", "-h", "env"].includes(cmd) && fs28.existsSync(designDir)) {
  try {
    const { observeCorpus: observeCorpus2 } = await Promise.resolve().then(() => (init_registry(), registry_exports));
    for (const w of await observeCorpus2(designDir, cmd === "index-verify" ? "verify" : "first-sight")) console.error(`trddgrep: ${w}`);
  } catch (err) {
    console.error(`trddgrep: corpus registry not updated \u2014 ${err?.message ?? err}`);
  }
}
var vanished = [];
function cardFieldsFrom(fm) {
  return {
    // A STRING or null, never a number — the one form the index's TEXT column can
    // round-trip to. Invisible at the surface: `P${0}` and `P${'0'}` print the same.
    priority: normalizePriority2(fm.priority),
    // The refs that impose ORDER, through the graph's OWN helpers. trddgrep carried a
    // private `list()` that accepted ONLY arrays, so a scalar `npt: TRDD-X` was a
    // reference to `lib/trdd-graph.ts` and to the pillar index but NOT to this file —
    // the same "two consumers of one store, divergent on identical input" bug Phase 1
    // fixed one layer down. This tool owns nothing: `BLOCKER_FIELDS` names the fields
    // and `localRefList` reads them, and the INDEX filters its edge rows on the same tuple.
    // `localRefList` so a non-local `blocked-by:` spelling is dropped here exactly as the
    // graph and the index drop it (TRDD-PTFPGSLV) — the walk-vs-index differential depends
    // on the two feeders sharing one notion of an edge.
    blockerRefs: BLOCKER_FIELDS2.flatMap((f) => localRefList2(f, fm[f])),
    // Scored only by the default SEARCH, which is walk-only by design — so this is
    // the one card field the index does not carry (see `lib/pillar/index-open.ts`).
    labels: String(fm.labels ?? "")
  };
}
function* walkCards() {
  for (const zone of TRDD_ZONES2) {
    for (const file of listTrddFiles2(designDir, zone)) {
      const t = parseTrddFile2(file, zone);
      if (!t) {
        vanished.push(file);
        continue;
      }
      yield [
        {
          id: normalizeTrddRef2(t.id),
          zone,
          filePath: file,
          column: String(t.column ?? "").trim() || "(none)",
          title: String(t.title ?? "").trim(),
          ...cardFieldsFrom(t.frontmatter ?? {}),
          // S12: carried, never retained as text — the read verbs omit this card's row and name it on stderr.
          ...t.parseError ? { parseError: t.parseError } : {}
        },
        t.body ?? ""
      ];
    }
  }
}
function reportVanished() {
  if (!vanished.length) return;
  console.error(`trddgrep: ${vanished.length} file(s) vanished mid-scan and were skipped:`);
  for (const f of vanished.slice(0, 5)) console.error(`  \xB7 ${path32.relative(process2.cwd(), f)}`);
  if (vanished.length > 5) console.error(`  \u2026 and ${vanished.length - 5} more`);
}
var omitted = /* @__PURE__ */ new Map();
var omit = (c) => {
  omitted.set(c.id, c);
};
var keep = (c) => {
  if (!c.parseError) return true;
  omit(c);
  return false;
};
var UNPRINTABLE2 = /[\p{Cc}\p{Cf}]/gu;
var oneLine2 = (s) => String(s).replace(/\s*\n\s*/g, " ").replace(UNPRINTABLE2, "").trim();
var unparsedLine = (c, msg) => `trddgrep: ${c.id} omitted \u2014 frontmatter does not parse: ${oneLine2(path32.resolve(c.filePath))} \u2014 ${oneLine2(msg)}`;
function exitPartial() {
  for (const c of omitted.values()) console.error(unparsedLine(c, c.parseError));
  process2.exit(3);
}
function exitUnparsed(c, msg) {
  console.error(unparsedLine(c, msg));
  process2.exit(3);
}
if (cmd === "fix") {
  const fx = parseVerbArgs("fix", argv.slice(1), {
    switches: ["--dry-run"],
    positionals: pathVal ? [] : ["<id>"],
    usage: MUTATING_VERB_USAGE.get("fix")
    // the line `fix --help` prints (TRDD-YTMZIMXM)
  });
  const [fixId] = fx.positionals;
  const { fixCorpus: fixCorpus2, lintCorpus: lintCorpus2, loadCorpus: loadCorpus2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
  const dryRun = fx.switches.has("--dry-run");
  const { cards: allCards } = loadCorpus2(designDir);
  let target;
  if (pathVal) {
    let resolved;
    try {
      resolved = fs28.realpathSync.native(path32.resolve(pathVal));
    } catch (err) {
      if (err?.code !== "ENOENT" && err?.code !== "ENOTDIR") throw err;
      console.log(C.r(`
no TRDD at path '${pathVal}'
`));
      process2.exit(1);
    }
    target = allCards.find((c) => fs28.realpathSync.native(c.filePath) === resolved);
    if (!target) {
      console.log(C.r(`
no TRDD at path '${pathVal}'
`));
      process2.exit(1);
    }
  } else {
    const wantId = normalizeTrddRef2(fixId);
    target = allCards.find((c) => c.id === wantId);
    if (!target) {
      console.log(C.r(`
no TRDD with id '${fixId}' in either root
`));
      process2.exit(1);
    }
  }
  const { unparsedCardRefusal: unparsedCardRefusal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
  const unparsedFix = unparsedCardRefusal2(target, "fix");
  if (unparsedFix) {
    console.error(`trddgrep: ${unparsedFix}`);
    process2.exit(2);
  }
  const before = lintCorpus2(designDir).findings.filter((f) => f.id === target.id);
  const results = fixCorpus2(designDir, { dryRun, selector: (c) => c.id === target.id });
  if (results.length === 0) {
    console.log(C.g(`nothing for \`fix\` to repair on ${target.id} \u2014 run \`trddgrep validate\``));
    process2.exit(0);
  }
  console.log(C.b(`
${dryRun ? "WOULD REPAIR" : "REPAIRED"} ${results.length} file(s):
`));
  for (const r of results) {
    const badge = r.bumped ? C.y("  [updated: bumped]") : C.d("  [mechanical]");
    console.log(`  ${C.b(r.id)}  ${C.d(path32.relative(process2.cwd(), r.filePath))}${badge}`);
    for (const c of r.changes) console.log(`      \u2022 ${c}`);
  }
  const after = dryRun ? before : lintCorpus2(designDir).findings.filter((f) => f.id === target.id);
  console.log(C.d(`
lint(${target.id}) before: ${before.length} \u2192 after: ${after.length}`));
  console.log(dryRun ? C.d("\n(dry run \u2014 nothing written)") : C.y("\nReview and commit."));
  process2.exit(0);
}
var cards = [];
var byId = /* @__PURE__ */ new Map();
async function tryIndex() {
  if (noIndex) return null;
  try {
    const { loadTrddGraphViaIndex: loadTrddGraphViaIndex2 } = await Promise.resolve().then(() => (init_index_open(), index_open_exports));
    const { resolveIndex: resolveIndex2 } = await Promise.resolve().then(() => (init_index_decision(), index_decision_exports));
    const decision = resolveIndex2(designDir, "build");
    if (decision.warning) console.error(`trddgrep: ${decision.warning}`);
    if (decision.kind === "none") return null;
    return loadTrddGraphViaIndex2(decision.file, designDir);
  } catch (err) {
    console.error(`trddgrep: the index could not answer \u2014 ${err?.message ?? err}`);
    console.error("trddgrep: falling back to the corpus walk (--no-index skips this attempt)");
    return null;
  }
}
async function loadGraph() {
  const indexed = await tryIndex();
  if (indexed) {
    cards.push(...indexed);
    for (const c of cards) {
      if (c.column !== "(none)") continue;
      const t = parseTrddFile2(c.filePath, c.zone);
      if (t?.parseError) c.parseError = t.parseError;
    }
    byId = new Map(cards.map((c) => [c.id, c]));
    return;
  }
  for (const [c] of walkCards()) cards.push(c);
  byId = new Map(cards.map((c) => [c.id, c]));
  reportVanished();
}
var outsideCache = /* @__PURE__ */ new Map();
var outside = (id) => {
  if (!outsideCache.has(id)) {
    const t = findTrddInSibling2(designDir, id);
    outsideCache.set(id, t ? {
      id: normalizeTrddRef2(t.id),
      zone: t.zone,
      filePath: t.filePath,
      column: String(t.column ?? "").trim() || "(none)",
      title: String(t.title ?? "").trim(),
      priority: normalizePriority2(t.frontmatter?.priority),
      blockerRefs: [],
      crossRoot: path32.dirname(path32.dirname(t.filePath))
    } : null);
  }
  return outsideCache.get(id);
};
var cardOf = (id) => byId.get(id) ?? outside(id);
var done = (id) => {
  const c = cardOf(id);
  return !c || SHIPPED2.has(c.column);
};
var blockers = (c) => c.blockerRefs.filter((k) => cardOf(k));
var openBlockers = (c) => blockers(c).filter((k) => !done(k));
var crossLine = (c) => `PROJECT card ${c.id}, column ${c.column}; its own chain: trddgrep --design-dir ${c.crossRoot} why ${c.id}`;
var porcelainRow = (c) => [path32.resolve(c.filePath), c.id, c.column, c.zone, c.title].join("	");
var stateMatch = (body) => body.match(new RegExp(`${STATE_HEADING_SOURCE2}[^\\n]*\\n([\\s\\S]*?)(?=\\n## |(?![\\s\\S]))`, "im"));
var fmt = (c) => `${C.b(c.id)} ${C.d(`P${c.priority ?? "?"}`)} ${String(c.column).padEnd(13)} ${String(c.title).slice(0, 62)}${c.crossRoot ? "  [PROJECT]" : ""}`;
var need = (id) => {
  const c = byId.get(normalizeTrddRef2(id ?? ""));
  if (c?.parseError) exitUnparsed(c, c.parseError);
  if (!c) {
    console.log(C.r(`
no TRDD with id '${id}' in either root
`));
    process2.exit(1);
  }
  return c;
};
function rootsOf(c, seen = /* @__PURE__ */ new Set(), depth = 0, out = []) {
  if (seen.has(c.id)) {
    out.push({ card: c, depth, cyclic: true });
    return out;
  }
  if (c.crossRoot) {
    out.push({ card: c, depth, cyclic: false, crossRoot: true });
    return out;
  }
  seen.add(c.id);
  const open2 = openBlockers(c);
  if (open2.length === 0) {
    out.push({ card: c, depth, cyclic: false });
    return out;
  }
  for (const k of open2) rootsOf(cardOf(k), new Set(seen), depth + 1, out);
  return out;
}
function printChain(c, depth = 0, path33 = /* @__PURE__ */ new Set(), shown = /* @__PURE__ */ new Set()) {
  const pad = "  ".repeat(depth + 1);
  if (path33.has(c.id)) {
    console.log(`${pad}${C.r("\u21BB CYCLE back to")} ${c.id} \u2014 nothing in this ring can EVER start`);
    return;
  }
  if (shown.has(c.id)) {
    console.log(`${pad}${C.d("\u21BA the blocker is already shown in this chain")}`);
    return;
  }
  if (c.parseError) {
    omit(c);
    console.log(`${pad}${C.r("? a blocker whose frontmatter does not parse \u2014 named on stderr")}`);
    return;
  }
  if (c.crossRoot) {
    shown.add(c.id);
    console.log(`${pad}${C.y("\u25C7")} ${crossLine(c)}`);
    return;
  }
  const open2 = [...new Set(openBlockers(c))];
  path33 = /* @__PURE__ */ new Set([...path33, c.id]);
  shown.add(c.id);
  if (open2.length === 0) {
    console.log(`${pad}${C.g("\u25C6 ROOT")} ${fmt(c)}`);
    if (c.column === "human_review" || c.column === "proposal") {
      console.log(`${pad}       ${C.y("\u21D2 waiting on a HUMAN decision \u2014 no agent work can move this")}`);
    }
    if (c.column === "blocked") {
      console.log(`${pad}       ${C.y("\u21D2 blocked on an EXTERNAL/cross-project ref \u2014 see its blocked-by (trddgrep show " + c.id + ")")}`);
    }
    return;
  }
  if (depth > 0) console.log(`${pad}${fmt(c)}`);
  console.log(`${pad}${C.d("\u2514\u2500 blocked by")}`);
  for (const k of open2) printChain(cardOf(k), depth + 1, path33, shown);
}
if (["why", "unblocks", "roots", "show", "board", "next"].includes(cmd)) await loadGraph();
switch (cmd) {
  case "why": {
    const c = need(parseVerbArgs("why", argv.slice(1), { positionals: ["<id>"], usage: "trddgrep why <id>" }).positionals[0]);
    console.log(`
${fmt(c)}
`);
    const open2 = openBlockers(c);
    if (open2.length === 0) {
      if (String(c.column) === "blocked") {
        console.log(C.y(`  BLOCKED with no locally-resolvable blocker \u2014 its blocked-by names an external issue or a cross-project TRDD. Read the card: trddgrep show ${c.id}
`));
      } else {
        console.log(C.g("  READY \u2014 every prerequisite is satisfied. Nothing is holding it up.\n"));
      }
      break;
    }
    printChain(c);
    const roots = rootsOf(c).filter((r) => !r.cyclic);
    const uniqOf = (rs) => [...new Map(rs.map((r) => [r.card.id, r.card])).values()];
    const uniq = uniqOf(roots.filter((r) => !r.crossRoot && keep(r.card)));
    const cross = uniqOf(roots.filter((r) => r.crossRoot));
    if (uniq.length || !cross.length) {
      console.log(`
  ${C.b("ROOT CAUSE")} \u2014 move ${uniq.length === 1 ? "this" : "these"} and the rest follows:`);
      for (const r of uniq) console.log(`    ${fmt(r)}`);
    }
    if (cross.length) {
      console.log(`
  ${C.b("CROSS-ROOT HOLDUPS")} \u2014 cards in the PROJECT root; this board cannot see what holds them:`);
      for (const r of cross) console.log(`    ${crossLine(r)}`);
    }
    console.log();
    break;
  }
  case "unblocks": {
    const c = need(parseVerbArgs("unblocks", argv.slice(1), { positionals: ["<id>"], usage: "trddgrep unblocks <id>" }).positionals[0]);
    const direct = cards.filter((x) => !done(x.id) && blockers(x).includes(c.id));
    console.log(`
${fmt(c)}
`);
    if (direct.length === 0) {
      console.log(C.d("  blocks nothing \u2014 finishing it frees no other card\n"));
      break;
    }
    console.log(`  ${C.g(`finishing it directly unblocks ${direct.length}`)}:`);
    for (const d of direct) console.log(`    ${fmt(d)}`);
    console.log();
    break;
  }
  case "roots": {
    const open2 = cards.filter((c) => !done(c.id) && c.zone === "tasks");
    const blocks = /* @__PURE__ */ new Map();
    for (const c of open2) for (const k of openBlockers(c)) blocks.set(k, (blocks.get(k) ?? 0) + 1);
    const roots = [...blocks.keys()].map((k) => byId.get(k)).filter((c) => c && keep(c) && openBlockers(c).length === 0).sort((a, b) => (blocks.get(b.id) ?? 0) - (blocks.get(a.id) ?? 0));
    const cross = [...blocks.keys()].filter((k) => !byId.has(k)).map(outside).sort((a, b) => (blocks.get(b.id) ?? 0) - (blocks.get(a.id) ?? 0));
    if (roots.length === 0 && cross.length === 0) {
      console.log(C.g("\nno root blockers \u2014 nothing on the board is waiting on anything\n"));
      break;
    }
    if (roots.length) console.log(C.b("\nROOT BLOCKERS \u2014 the critical path. Everything else moves once these do.\n"));
    for (const r of capped(roots)) {
      const human = r.column === "human_review" || r.column === "proposal" || r.zone === "proposals";
      const ext = r.column === "blocked";
      console.log(`  ${fmt(r)}`);
      console.log(`      ${C.g(`holds up ${blocks.get(r.id)}`)}${human ? "  " + C.y("\u21D2 needs a HUMAN decision") : ""}${ext ? "  " + C.y("\u21D2 itself blocked on an EXTERNAL/cross-project ref (trddgrep show " + r.id + ")") : ""}`);
    }
    const rootsNote = droppedNote(roots, "(sorted worst-first; --limit 0 for all)");
    if (rootsNote) console.log(rootsNote);
    if (cross.length) {
      console.log(C.b("\nCROSS-ROOT HOLDUPS \u2014 cards in the PROJECT root that hold up cards here; their own chains live in that root.\n"));
      for (const r of cross) {
        console.log(`  ${crossLine(r)}`);
        console.log(`      ${C.g(`holds up ${blocks.get(r.id)}`)}`);
      }
    }
    console.log();
    break;
  }
  case "next": {
    const q = readyQueueFrom2(
      cards.map((c) => ({
        id: c.id,
        column: c.column,
        title: c.title,
        priority: c.priority,
        orderEdges: c.blockerRefs,
        // An archived card keeps whatever column it had (TRDD-MQE5D28T D2); without its
        // zone the ranker would list an archived `dev` card as ready work.
        zone: c.zone
      })),
      // A ref outside this graph resolves in the PROJECT sibling (TRDD-HQJDM7TH), lookup-only:
      // an OPEN PROJECT npt/blocked-by holds the LOCAL card, and the sibling is never ranked.
      outside
    );
    for (const c of cards) if (c.parseError && c.zone !== "archived") omit(c);
    if (q.length === 0) {
      const holdups = new Set(cards.filter((c) => c.zone !== "archived" && !done(c.id)).flatMap(openBlockers));
      const xroots = [...new Set([...holdups].map((k) => byId.has(k) ? null : outside(k).crossRoot))];
      if (holdups.size > 0 && !xroots.includes(null)) {
        console.log(C.y(`
NOTHING IS READY \u2014 every holdup is a card in the PROJECT root. Work that board: ${xroots.map((d) => `trddgrep --design-dir ${d} next`).join(" ; ")}
`));
        break;
      }
      console.log(C.y("\nNOTHING IS READY \u2014 every open card waits on another. Check for a cycle: trddgrep roots\n"));
      break;
    }
    console.log(C.b(`
READY \u2014 ${q.length} card(s), ranked by how much finishing them frees
`));
    for (const r of capped(q)) {
      const lev = r.unblocks > 0 ? C.g(`unblocks ${r.unblocks}`) : C.d("unblocks 0");
      console.log(`  ${C.b(r.id.padEnd(9))} ${C.d(`P${r.priority ?? "?"}`)} ${String(r.column).padEnd(13)} ${lev.padEnd(22)} ${String(r.title).slice(0, 54)}`);
    }
    const nextNote = droppedNote(q, "(ranked; --limit 0 for all)");
    if (nextNote) console.log(nextNote);
    console.log();
    break;
  }
  case "show": {
    const c = need(parseVerbArgs("show", argv.slice(1), { positionals: ["<id>"], usage: "trddgrep show <id> [--porcelain | --json] [--design-body | --no-design-body]" }).positionals[0]);
    let scoped = null;
    if (bodyScope !== "all") {
      const pre = parseTrddFile2(c.filePath, c.zone);
      if (!pre) {
        console.log(C.r("\n  the file moved mid-command (a concurrent git mv) \u2014 re-run\n"));
        break;
      }
      scoped = bodySlice(pre.body ?? "");
      if (scoped === null) {
        console.error(
          `trddgrep: ${c.id} has no design body \u2014 the file carries no ${DESIGN_DIVIDER} divider (plain \`show ${c.id}\`, with no flag, prints the whole body)`
        );
        process2.exit(1);
      }
    }
    if (json) {
      const t = parseTrddFile2(c.filePath, c.zone);
      if (!t) {
        console.error(`trddgrep: ${c.id} moved mid-command (a concurrent git mv) \u2014 re-run`);
        process2.exit(2);
      }
      if (t.parseError) {
        exitUnparsed(c, t.parseError);
      }
      const { refValues: refValues2 } = await Promise.resolve().then(() => (init_trdd_vocabulary(), trdd_vocabulary_exports));
      const fm = t.frontmatter ?? {};
      const state2 = stateMatch(t.body ?? "");
      let raw;
      try {
        raw = fs28.readFileSync(t.filePath, "utf8");
      } catch (err) {
        if (err?.code !== "ENOENT") throw err;
        console.error(`trddgrep: ${c.id} moved mid-command (a concurrent git mv) \u2014 re-run`);
        process2.exit(2);
      }
      let frontmatter;
      try {
        frontmatter = parseFrontmatterUntyped2(raw, t.filePath);
      } catch (err) {
        exitUnparsed(c, err?.message ?? err);
      }
      const asWrittenUnlessLocal = (r) => {
        if (classifyBlockerRef2(r) !== "local") return r;
        const id = normalizeTrddRef2(r);
        return /^[A-Z0-9]{8}(?:-(?:NPT|EHT)-.*)?$/.test(id) ? id : r;
      };
      console.log(JSON.stringify({
        id: c.id,
        path: path32.resolve(c.filePath),
        column: c.column,
        zone: c.zone,
        title: c.title,
        frontmatter,
        "blocked-by": refValues2(fm["blocked-by"]).map(asWrittenUnlessLocal),
        npt: refValues2(fm.npt).map(asWrittenUnlessLocal),
        eht: refValues2(fm.eht).map(asWrittenUnlessLocal),
        "implementation-commits": refValues2(fm["implementation-commits"]),
        state: state2 ? state2[1].trim() : null
      }));
      break;
    }
    if (porcelain) {
      console.log(porcelainRow(c));
      break;
    }
    console.log(`
${fmt(c)}`);
    console.log(C.d(`  ${path32.relative(process2.cwd(), c.filePath)}`));
    const ob = openBlockers(c);
    if (ob.length) console.log(`  ${C.r("blocked by")} ${ob.join(", ")}   ${C.d("(trddgrep why " + c.id + ")")}`);
    const fresh = bodyScope === "all" ? parseTrddFile2(c.filePath, c.zone) : { body: scoped };
    if (!fresh) {
      console.log(C.r("\n  the file moved mid-command (a concurrent git mv) \u2014 re-run\n"));
      break;
    }
    if (bodyScope === "design") {
      console.log(C.b(`
  \u23F5 DESIGN BODY (after ${DESIGN_DIVIDER})
`));
      for (const l of fresh.body.trim().split("\n")) console.log(`  ${l}`);
      console.log();
      break;
    }
    const hasDivider = bodyScope === "all" && hasDesignDivider(fresh.body);
    if (bodyScope === "all" && !hasDivider) {
      console.log(C.b("\n  \u23F5 BODY (no design-body divider \u2014 full card shown)\n"));
      for (const l of fresh.body.trim().split("\n")) console.log(`  ${l}`);
      console.log();
      break;
    }
    const state = stateMatch(fresh.body);
    if (state) {
      console.log(C.b("\n  \u23F5 STATE (authoritative \u2014 supersedes the body)\n"));
      for (const l of state[1].trim().split("\n").slice(0, 30)) console.log(`  ${l}`);
    } else {
      console.log(C.d("\n  (no STATE block \u2014 read the file)"));
    }
    console.log();
    break;
  }
  case "board": {
    if (porcelain) {
      const zoneRank = (z) => TRDD_ZONES2.indexOf(z);
      const rows = cards.filter((c) => keep(c) && (columnVal === void 0 || c.column === columnVal)).sort((a, b) => zoneRank(a.zone) - zoneRank(b.zone) || (a.filePath < b.filePath ? -1 : a.filePath > b.filePath ? 1 : 0));
      const shown = limitVal === void 0 ? rows : capped(rows);
      for (const c of shown) console.log(porcelainRow(c));
      if (shown.length < rows.length) console.error(`\u2026 and ${rows.length - shown.length} more (--limit 0 for all)`);
      if (rows.length === 0 && columnVal !== void 0) console.error(`trddgrep: no cards in column ${JSON.stringify(columnVal)}`);
      break;
    }
    const grouped = /* @__PURE__ */ new Map();
    for (const c of cards) {
      if (c.zone !== "tasks") continue;
      if (c.parseError) {
        omit(c);
        continue;
      }
      if (columnVal !== void 0 && c.column !== columnVal) continue;
      if (!grouped.has(c.column)) grouped.set(c.column, []);
      grouped.get(c.column).push(c);
    }
    const n = [...grouped.values()].reduce((a, b) => a + b.length, 0);
    if (n === 0 && columnVal !== void 0) {
      console.log(
        C.y(`
no open cards in column ${JSON.stringify(columnVal)}`) + C.d(" \u2014 `trddgrep board` lists every column\n")
      );
      break;
    }
    const filtered = columnVal !== void 0 ? `, column ${columnVal}` : "";
    console.log(C.b(`
${n} open cards (design/tasks${filtered})
`));
    for (const [col, cs] of [...grouped].sort((a, b) => b[1].length - a[1].length)) {
      const head = col === "(none)" ? C.r("(NO COLUMN \u2014 INVISIBLE TO THE BOARD)") : C.b(col.toUpperCase());
      console.log(`\u2550\u2550\u2550 ${head} (${cs.length})`);
      const sorted = cs.sort((a, b) => comparePriority2(a.priority, b.priority));
      for (const c of capped(sorted)) {
        const blk = openBlockers(c).length;
        console.log(`  ${fmt(c)}${blk ? "  " + C.r(`\u26D4${blk}`) : ""}`);
      }
      const note = droppedNote(sorted, `(--column ${col} for this one, --limit 0 for all)`);
      if (note) console.log(note);
      console.log();
    }
    break;
  }
  // ---- the WRITE GATE half, so one tool both retrieves and validates (memgrep's shape) ----
  // `lint` is for a human: findings grouped by rule, worst first.
  // `validate` is for a machine: one TAB row per finding, so `cut -f2` and `awk -F'\t'` are
  // exact. Greppability is a PROMISED property of that output, not an accident of it — a
  // consumer that split on prose would break the next time a message is reworded, which is
  // why the row is keyed on the stable CODE and never on the message text.
  // `doctor` is an ALIAS for `lint`, not a fourth thing: the repo-local script was called
  // `trdd-doctor` and `yarn trdd:doctor`, so that is the word an agent carries — and no
  // `trdd-doctor` name is distributed, by design (one tool per corpus, four names total).
  // An alias costs a line; a name an agent guesses and does not find costs the tool.
  case "doctor":
  case "lint":
  case "validate": {
    const { lintCorpus: lintCorpus2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
    const report = lintCorpus2(designDir);
    if (report.scanned === 0) {
      console.error(
        `trddgrep: scanned 0 TRDDs under ${designDir} \u2014 refusing to certify a corpus it never read`
      );
      process2.exit(2);
    }
    const strict = argv.includes("--strict");
    const shown = filterFindings(report.findings);
    const shownErrors = shown.filter((f) => f.severity === "error").length;
    const shownWarnings = shown.length - shownErrors;
    if (cmd === "validate") {
      for (const f of shown) {
        console.log([f.severity.toUpperCase(), f.rule, f.id, path32.relative(process2.cwd(), f.filePath), f.message].join("	"));
      }
      process2.exit(shownErrors > 0 || strict && shownWarnings > 0 ? 1 : 0);
    }
    if (shown.length === 0) {
      console.log(C.g(`\u2713 ${report.scanned} TRDDs \u2014 ${minSeverityVal || ruleFilter ? "no findings match the filter" : "corpus is clean"}`));
      process2.exit(0);
    }
    const byRule = /* @__PURE__ */ new Map();
    for (const f of shown) {
      if (!byRule.has(f.rule)) byRule.set(f.rule, []);
      byRule.get(f.rule).push(f);
    }
    console.log(C.b(`
${report.scanned} scanned \xB7 ${C.r(`${shownErrors} error`)} \xB7 ${C.y(`${shownWarnings} warn`)}
`));
    const order = [...byRule].sort((a, b) => (a[1][0].severity === b[1][0].severity ? 0 : a[1][0].severity === "error" ? -1 : 1) || b[1].length - a[1].length);
    for (const [rule, fs_] of order) {
      const sev = fs_[0].severity === "error" ? C.r("ERROR") : C.y("WARN ");
      console.log(`${sev} ${C.b(rule)} \xD7${fs_.length}${fs_[0].autofixable ? C.g(" [--fix]") : ""}`);
      console.log(`      ${C.d(fs_[0].message.slice(0, 150))}`);
      for (const f of fs_.slice(0, 6)) console.log(`      \xB7 ${f.id.padEnd(9)} ${C.d(path32.relative(process2.cwd(), f.filePath))}`);
      if (fs_.length > 6) console.log(C.d(`      \u2026 and ${fs_.length - 6} more`));
      console.log();
    }
    process2.exit(shownErrors > 0 || strict && shownWarnings > 0 ? 1 : 0);
  }
  // ---- the INDEX's own health (TRDD-C4YJAUD9) ----
  //
  // This is the REPAIRER half. The server's sweep detects and deliberately cannot fix
  // (`3P-IDX-07`, and an index file does not record its corpus root so it could never rebuild), while this
  // command is the only path that HOLDS the corpus path — so it is the only one that can.
  // It is also the ONLY verification a standalone repo user with no ai-maestro server
  // running will ever get, which is why it exists even though the sweep covers the host.
  //
  // `--repair` adds no deletion code: it asks `openIndex` for the FULL depth and lets the
  // ALREADY-TESTED self-heal do the work. A second "is this healable?" decision is exactly
  // what drifted apart once before and cost a healthy index (see NEVER_HEALED).
  case "index-verify": {
    const all = argv.includes("--all");
    const repair = argv.includes("--repair");
    const takeOver = argv.includes("--take-over-foreign");
    if (takeOver && !repair) {
      console.error("trddgrep: usage: index-verify --repair --take-over-foreign (--take-over-foreign is only valid together with --repair)");
      process2.exit(2);
    }
    if (all && repair) {
      console.error("trddgrep: --repair is per-corpus (it needs the corpus path); --all is detect-only");
      process2.exit(2);
    }
    let mod;
    try {
      mod = await Promise.resolve().then(() => (init_index_verify(), index_verify_exports));
      const { loadSqlite: loadSqlite2 } = await Promise.resolve().then(() => (init_sqlite_loader(), sqlite_loader_exports));
      loadSqlite2();
    } catch (err) {
      console.error(
        err?.code === "sqlite-unavailable" ? `trddgrep: ${err.message}` : `trddgrep: cannot load the index verifier \u2014 ${err?.message ?? err}`
      );
      process2.exit(2);
    }
    const rank = { ok: 0, behind: 1, downgrade: 1, "foreign-builder": 1, damaged: 1, busy: 2, unreadable: 2 };
    const describe = (v2) => {
      const base = `${path32.basename(v2.file)}: ${C.b(v2.state)}`;
      const why = v2.faults.length ? v2.faults.map((f) => `${f.code}: ${f.detail}`).join("; ") : v2.detail ?? "";
      return why ? `${base} \u2014 ${why}` : base;
    };
    if (all) {
      const { indexFileFor: indexFileFor3 } = await Promise.resolve().then(() => (init_state_dir(), state_dir_exports));
      const { userDesignRoot: userDesignRoot2 } = await Promise.resolve().then(() => (init_user_design_root(), user_design_root_exports));
      const { readRegistry: readRegistry3 } = await Promise.resolve().then(() => (init_registry(), registry_exports));
      const reg = await readRegistry3();
      if (!reg.ok) console.error(`trddgrep: corpus registry unreadable (${reg.error}) \u2014 sweeping this corpus and the USER one only`);
      if (reg.ok) {
        for (const [k, e] of Object.entries(reg.corpora)) if (e.missing) console.log(C.y(`registry corpus ${k} is missing (since ${e.missing})`));
      }
      const { isInTreeLocal: isInTreeLocal2 } = await Promise.resolve().then(() => (init_index_decision(), index_decision_exports));
      const registered = reg.ok ? Object.values(reg.corpora).filter((e) => !e.missing).map((e) => e.path) : [];
      const corpora = [designDir, userDesignRoot2(), ...registered].filter((c) => !isInTreeLocal2(c));
      const dirs = [...new Set(corpora.map((c) => path32.dirname(indexFileFor3(c))))];
      const rs = dirs.map((dir) => mod.runIndexVerifySweep({ dir }));
      const r = { dir: dirs.join(", "), verdicts: rs.flatMap((x) => x.verdicts), recorded: rs.flatMap((x) => x.recorded) };
      if (r.verdicts.length === 0) {
        console.log(C.d(`
no index files under ${r.dir} \u2014 nothing has been indexed on this host yet
`));
        break;
      }
      console.log(C.b(`
${r.verdicts.length} index(es) under ${r.dir}
`));
      let worst = 0;
      for (const v2 of r.verdicts) {
        const colour2 = v2.state === "ok" ? C.g : v2.state === "damaged" ? C.r : C.y;
        console.log(`  ${colour2(describe(v2))}`);
        worst = Math.max(worst, rank[v2.state] ?? 2);
      }
      if (r.recorded.length) console.log(C.y(`
  ${r.recorded.length} newly recorded in the heal ledger`));
      console.log();
      process2.exit(worst);
    }
    const { indexFileFor: indexFileFor2 } = await Promise.resolve().then(() => (init_state_dir(), state_dir_exports));
    let file;
    try {
      file = indexFileFor2(designDir);
    } catch (err) {
      console.error(`trddgrep: ${err?.message ?? err}`);
      process2.exit(2);
    }
    const fsm = await import("fs");
    if (!fsm.existsSync(file)) {
      if (!repair) {
        console.log(C.d(`
no index for this corpus yet \u2014 built on the first index-backed query
  ${file}
`));
        break;
      }
      console.log(C.d(`no index yet \u2014 building it: ${file}`));
    }
    if (repair) {
      const { resolveIndex: resolveIndex2 } = await Promise.resolve().then(() => (init_index_decision(), index_decision_exports));
      const decision = resolveIndex2(designDir, "build");
      if (decision.warning) console.error(`trddgrep: ${decision.warning}`);
      if (decision.kind === "none") {
        console.error(`trddgrep: no index for this corpus (${decision.reason}); nothing to repair`);
        process2.exit(2);
      }
      const { openIndex: openIndex2 } = await Promise.resolve().then(() => (init_index_db(), index_db_exports));
      const { syncIndex: syncIndex2 } = await Promise.resolve().then(() => (init_index_build(), index_build_exports));
      const { TRDD_KIND: TRDD_KIND2 } = await Promise.resolve().then(() => (init_kinds(), kinds_exports));
      const { readHealLedger: readHealLedger2 } = await Promise.resolve().then(() => (init_index_db(), index_db_exports));
      const before = readHealLedger2(mod.ledgerFileFor(file)).length;
      let db;
      try {
        db = openIndex2(file, { verify: "full", takeoverForeign: takeOver });
      } catch (err) {
        if (err?.fault?.code === "busy") {
          console.error(`${path32.basename(file)}: busy \u2014 another writer holds it; retry`);
          process2.exit(2);
        }
        if (err?.fault?.code === "foreign-builder") {
          if (takeOver) {
            console.error(`${path32.basename(file)}: the index changed while it was being taken over (another process replaced or re-created it); stop any other process using this index (e.g. stop a stale ai-maestro server, or rebuild it first: yarn build && pm2 restart ecosystem.config.js --update-env), then retry`);
            process2.exit(2);
          }
          const { SCHEMA_DIGEST: SCHEMA_DIGEST2 } = await Promise.resolve().then(() => (init_index_db(), index_db_exports));
          const theirs = /digest (\d+)/.exec(err.fault.detail ?? "")?.[1] ?? "?";
          console.error(
            `${path32.basename(file)}: built by another trddgrep binary (stamp ${theirs}, ours ${SCHEMA_DIGEST2}) \u2014 rerun with --repair --take-over-foreign to delete and rebuild it; first stop any other process using this index (e.g. stop a stale ai-maestro server, or rebuild it first: yarn build && pm2 restart ecosystem.config.js --update-env), or it can corrupt the rebuilt index`
          );
          process2.exit(2);
        }
        throw err;
      }
      try {
        const s = syncIndex2(db, designDir, TRDD_KIND2);
        console.log(C.g(`
\u2713 repaired/rebuilt \u2014 ${s.records ?? 0} record(s), ${s.edges ?? 0} edge(s) synced`));
      } finally {
        db.close();
      }
      const after = readHealLedger2(mod.ledgerFileFor(file));
      if (after.length > before) {
        console.log(C.y(`  heal recorded: ${after[after.length - 1].reason}`));
        for (const f of after[after.length - 1].faults) console.log(C.d(`    \xB7 ${f}`));
      } else {
        console.log(C.d("  no heal was needed \u2014 the index was already valid"));
      }
      console.log();
    }
    const v = mod.verifyIndexFile(file);
    const colour = v.state === "ok" ? C.g : v.state === "damaged" ? C.r : C.y;
    console.log(`${colour(describe(v))}`);
    if (v.state === "damaged" && !repair) {
      console.log(C.d("  repair with: trddgrep index-verify --repair"));
    }
    console.log();
    process2.exit(rank[v.state] ?? 2);
  }
  // ---- AT LINE N REPLACE X WITH Y, the USER-specified transaction (TRDD-D7KVF4HQ).
  //
  // The directive named all THREE tools — "the trddgrep, specgrep and prrdgrep ... must
  // use a editing procedure like AT LINE N REPLACE X WITH Y". `fix` above is not that
  // verb: it applies the doctor's mechanically-DERIVABLE repairs, so it decides for
  // itself what to write. This one writes exactly what the caller says and BLOCKS when
  // the caller's view of the line is stale.
  //
  // It goes through `lib/pillar/cli.ts`, the same core prrdgrep and specgrep use, rather
  // than a fourth implementation — the whole reason that core exists is that three tools
  // must not drift into three concurrency stories. `--at-line` is REQUIRED here and
  // optional there: a TRDD is a per-DOCUMENT pillar whose record has no declaration
  // line, and defaulting to line 1 would be a confident write to the wrong place.
  case "edit": {
    const { TRDD_KIND: TRDD_KIND2 } = await Promise.resolve().then(() => (init_kinds(), kinds_exports));
    const { parseEditFlags: parseEditFlags2, runPillarEdit: runPillarEdit2, palette: palette2 } = await Promise.resolve().then(() => (init_cli(), cli_exports));
    const { edits, rest: editRest } = parseEditFlags2(argv.slice(1));
    const ev = parseVerbArgs("edit", editRest, {
      switches: ["--no-bump"],
      positionals: ["<id>"],
      usage: MUTATING_VERB_USAGE.get("edit")
    });
    const [editId] = ev.positionals;
    const { updatedBumpEdits: updatedBumpEdits2, isoLocal: isoLocal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    const deriveEdits = ev.switches.has("--no-bump") ? void 0 : updatedBumpEdits2(isoLocal2().iso);
    await runPillarEdit2(TRDD_KIND2, designDir, editId, edits, palette2(false), "trddgrep", { deriveEdits });
    break;
  }
  // ---- CREATE. The verb `PRRD G12.1` assumes exists (TRDD-I8UC56GZ).
  //
  // Every malformed card in this corpus was hand-written, and the failure is always the
  // same shape: a `cat > file <<EOF` writes a plausible card missing the two or three
  // fields no human remembers, and the linter's usual warning count is consistent with
  // their absence, so running it confirms nothing. A create verb writes them in the
  // first place.
  //
  // The MINTING, the mandate routing (authority >= floor ⇒ a self-approved mandate in
  // tasks/, below it ⇒ a proposal awaiting the approver) and the frontmatter-injection
  // guards are `lib/trdd-create.ts`, which the HTTP create route has used since
  // TRDD-40DYBI4T. Nothing of that is reimplemented here — this verb is the CLI surface
  // that library never had, which is why the tools looked like they had no create verb.
  case "new": {
    const { createTrdd: createTrdd2, readProjectId: readProjectId2 } = await Promise.resolve().then(() => (init_trdd_create(), trdd_create_exports));
    const { candidateFrontmatter: candidateFrontmatter2, validateTrddCandidate: validateTrddCandidate2 } = await Promise.resolve().then(() => (init_trdd_candidate(), trdd_candidate_exports));
    const { parseTrddFile: parseTrddFile3 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    let list = argv.slice(1);
    const take = (name) => {
      const i = list.indexOf(name);
      if (i < 0) return void 0;
      const v = list[i + 1];
      if (v === void 0) {
        console.error(`trddgrep: ${name} needs a value`);
        process2.exit(2);
      }
      list = [...list.slice(0, i), ...list.slice(i + 2)];
      return v;
    };
    const title = take("--title");
    const taskType = take("--task-type");
    const author = take("--author");
    const assignee = take("--assignee");
    const minApproval = take("--min-approval");
    const authority = take("--authority");
    const parent = take("--parent");
    const npt = take("--npt");
    const eht = take("--eht");
    const body = take("--body");
    if (list.length > 0) {
      console.error(
        `trddgrep: unrecognised argument(s) on \`new\`: ${list.join(" ")} \u2014 see \`trddgrep help\``
      );
      process2.exit(2);
    }
    if (!title) {
      console.error("trddgrep: `new` needs --title (and --task-type); see `trddgrep help`");
      process2.exit(2);
    }
    if (!taskType) {
      console.error("trddgrep: `new` needs --task-type (feature|bugfix|refactor|docs|infra|security|artifact|spike|audit)");
      process2.exit(2);
    }
    if (columnVal === "blocked") {
      console.error(
        'trddgrep: refusing to create \u2014 a card cannot be created blocked: `new` cannot record a blocker, so the card would be blocked on nothing. Create it in another column, then `trddgrep set <id> blocked-by "[<blocker-id>]"` and `trddgrep move <id> blocked`'
      );
      process2.exit(2);
    }
    const splitIds = (v) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const { resolveCliIdentity: resolveCliIdentity2, mainAgentProjectMismatch: mainAgentProjectMismatch2 } = await Promise.resolve().then(() => (init_trdd_identity(), trdd_identity_exports));
    const pid = readProjectId2(designDir);
    const projectId = "id" in pid ? pid.id : null;
    const who = resolveCliIdentity2({ explicit: author, flag: "--author", projectId });
    if (!who.ok) {
      console.error(`trddgrep: refusing to create \u2014 ${who.error}`);
      process2.exit(2);
    }
    const assigneeMismatch = assignee ? mainAgentProjectMismatch2(assignee, projectId) : null;
    if (assigneeMismatch) {
      console.error(`trddgrep: refusing to create \u2014 --assignee ${assigneeMismatch}`);
      process2.exit(2);
    }
    let result;
    try {
      result = createTrdd2(designDir, {
        title,
        taskType,
        column: columnVal,
        minApproval: minApproval ?? "none",
        authorAuthority: authority ?? "none",
        author: who.identity,
        ...assignee ? { assignee } : {},
        ...parent ? { parent } : {},
        npt: splitIds(npt),
        eht: splitIds(eht),
        ...body ? { body } : {}
      });
    } catch (err) {
      console.error(`trddgrep: refusing to create \u2014 ${err?.message ?? err}`);
      process2.exit(2);
    }
    const written = fs28.readFileSync(result.file, "utf-8");
    const violations = validateTrddCandidate2(candidateFrontmatter2(written.split("\n")), result.zone);
    if (!parseTrddFile3(result.file, result.zone)) {
      violations.push("the TRDD store cannot parse the file just written \u2014 it would be invisible to every board query");
    }
    if (violations.length) {
      fs28.unlinkSync(result.file);
      console.error(`trddgrep: refusing to leave an invalid TRDD \u2014 created and REMOVED ${result.file}:`);
      for (const v of violations) console.error(`  \u2022 ${v}`);
      process2.exit(2);
    }
    console.log(C.g(`created ${C.b(result.id)}  ${path32.relative(process2.cwd(), result.file)}`));
    console.log(C.d(`  zone=${result.zone}  column=${result.column}`));
    if (result.warning) console.error(C.y(`trddgrep: ${result.warning}`));
    console.log(C.y(`  git add ${path32.relative(process2.cwd(), result.file)} && git commit`));
    process2.exit(0);
  }
  // ---- SET one frontmatter field. The verb that removes the LINE NUMBER from a field edit.
  //
  // `edit --at-line N --expect … --replace …` makes a line number stand in for the field
  // you meant. Its staleness guard covers a MOVED line and cannot cover an ABSENT one:
  // the card hand-authored earlier today was patched twice with a regex anchored on a
  // `created-by:` line it did not have, both inserts failed SILENTLY, and the card then
  // claimed a state it did not carry. A setter that INSERTS a missing field cannot
  // produce that shape.
  case "set": {
    const st = parseVerbArgs("set", argv.slice(1), {
      switches: ["--no-bump"],
      positionals: ["<id>", "<field>", "<value>"],
      usage: MUTATING_VERB_USAGE.get("set"),
      strictFlags: false
    });
    const [setId, field, value] = st.positionals;
    const noBump = st.switches.has("--no-bump");
    if (["created-by", "current-owner", "assignee", "approval-judge"].includes(field) && value !== "") {
      const { parseTrddIdentity: parseTrddIdentity2, TRDD_IDENTITY_FORMS: TRDD_IDENTITY_FORMS2 } = await Promise.resolve().then(() => (init_trdd_vocabulary(), trdd_vocabulary_exports));
      const { mainAgentProjectMismatch: mainAgentProjectMismatch2 } = await Promise.resolve().then(() => (init_trdd_identity(), trdd_identity_exports));
      const { readProjectId: readProjectId2 } = await Promise.resolve().then(() => (init_trdd_create(), trdd_create_exports));
      if (!parseTrddIdentity2(value)) {
        console.error(`trddgrep: refusing to set ${field} \u2014 ${JSON.stringify(value)} is not an identity \u2014 use ${TRDD_IDENTITY_FORMS2} (ai-maestro#168)`);
        process2.exit(2);
      }
      const pid = readProjectId2(designDir);
      const mismatch = mainAgentProjectMismatch2(value, "id" in pid ? pid.id : null);
      if (mismatch) {
        console.error(`trddgrep: refusing to set ${field} \u2014 ${mismatch}`);
        process2.exit(2);
      }
    }
    const { setTrddField: setTrddField2, isoLocal: isoLocal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    const res = await setTrddField2(designDir, setId, field, value, { iso: isoLocal2().iso, bump: !noBump });
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`);
      process2.exit(res.status === 404 ? 1 : 2);
    }
    console.log(C.g(`${C.b(res.id)}  ${field}: ${value}`));
    console.log(C.d(`  ${path32.relative(process2.cwd(), res.filePath)}${noBump ? "  (mechanical \u2014 updated: untouched)" : ""}`));
    if (res.stagedRename) console.log(`staged rename: ${res.stagedRename.from} -> ${res.stagedRename.to}`);
    process2.exit(0);
  }
  // ---- APPEND to a named `## ` section, and TICK an acceptance box by ORDINAL.
  //
  // Both replace a LINE NUMBER with the address the caller actually means. `append`
  // replaces `edit --at-line N --expect <an existing line> --replace <that line + the new
  // text>`, which this session performed four times; `check-box` replaces hunting for the
  // line a `- [ ]` sits on. The line-number route is CAS-guarded and safe — what it is
  // not is honest about what is being addressed.
  case "append": {
    const ap = parseVerbArgs("append", argv.slice(1), {
      switches: ["--no-bump", "--create"],
      positionals: ["<id>", "<heading>", "<line>"],
      usage: MUTATING_VERB_USAGE.get("append"),
      strictFlags: false
    });
    const [aId, heading, text] = ap.positionals;
    const aNoBump = ap.switches.has("--no-bump");
    const aCreate = ap.switches.has("--create");
    const { appendTrddSection: appendTrddSection2, isoLocal: isoLocal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    const res = await appendTrddSection2(designDir, aId, heading, text, { iso: isoLocal2().iso, bump: !aNoBump, create: aCreate });
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`);
      process2.exit(res.status === 404 ? 1 : 2);
    }
    const marker = heading.startsWith("## ") ? heading : `## ${heading}`;
    console.log(C.g(`${C.b(res.id)}  ${res.created ? "created" : "appended to existing"} ${marker}`));
    console.log(C.d(`  ${path32.relative(process2.cwd(), res.filePath)}`));
    process2.exit(0);
  }
  case "check-box": {
    const cb = parseVerbArgs("check-box", argv.slice(1), {
      switches: ["--uncheck", "--no-bump"],
      positionals: ["<id>", "<box number>"],
      usage: MUTATING_VERB_USAGE.get("check-box"),
      strictFlags: false
    });
    const [bId, bOrdinal] = cb.positionals;
    const ordinal = Number(bOrdinal);
    if (!Number.isInteger(ordinal) || ordinal < 1) {
      console.error("trddgrep: `check-box` needs an id and a 1-based box number \u2014 `trddgrep check-box <id> 3 [--uncheck]`");
      process2.exit(2);
    }
    const uncheck = cb.switches.has("--uncheck");
    const bNoBump = cb.switches.has("--no-bump");
    const { checkTrddBox: checkTrddBox2, isoLocal: isoLocal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    const res = await checkTrddBox2(designDir, bId, ordinal, { iso: isoLocal2().iso, check: !uncheck, bump: !bNoBump });
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`);
      process2.exit(res.status === 404 && /TRDD not found/.test(res.error ?? "") ? 1 : 2);
    }
    console.log(C.g(`${C.b(res.id)}  box ${ordinal} \u2192 [${uncheck ? " " : "x"}]`));
    console.log(C.d(`  ${path32.relative(process2.cwd(), res.filePath)}`));
    process2.exit(0);
  }
  // ---- MOVE. The column edit AND the zone `git mv`, as ONE operation.
  //
  // A transition is two hand steps today — edit `column:`, then `git mv` between
  // design/proposals|tasks|archived — and doing one without the other is how a
  // card ends terminal in the OPEN zone, which makes the open count a lie. This session
  // shipped exactly that defect once, and its own linter caught it. (`refused` is a
  // column value only — moving TO or FROM it never `git mv`s, owner ruling 2026-09-24.)
  //
  // The four transitions are ALREADY implemented, with the git mv, the rollback and the
  // lock, in `lib/trdd-store.ts` — they were reachable only through the HTTP API. This
  // verb is a dispatcher over them, keyed on `expectedZone` so the CLI and the linter
  // cannot disagree about where a column belongs. It writes no transition logic of its own.
  case "move": {
    const mv = parseVerbArgs("move", argv.slice(1), {
      switches: ["--clear-blocker"],
      valued: ["--approver", "--reason", "--superseded-by"],
      positionals: ["<id>", "<column>"],
      usage: MUTATING_VERB_USAGE.get("move")
    });
    const [mvId, targetColumn] = mv.positionals;
    const approver = mv.values["--approver"];
    const reason = mv.values["--reason"];
    const supersededBy = mv.values["--superseded-by"];
    const clearBlocker = mv.switches.has("--clear-blocker");
    const { findTrdd: findTrdd2, isoLocal: isoLocal2, promoteTrdd: promoteTrdd2, refuseTrdd: refuseTrdd2, advanceColumn: advanceColumn2, archiveTrdd: archiveTrdd2, unparsedCardRefusal: unparsedCardRefusal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    const { VALID_COLUMNS: VALID_COLUMNS2, expectedZone: expectedZone2 } = await Promise.resolve().then(() => (init_trdd_vocabulary(), trdd_vocabulary_exports));
    const card = findTrdd2(designDir, mvId);
    if (!card) {
      console.error(`trddgrep: no TRDD ${JSON.stringify(mvId)} under ${designDir}`);
      process2.exit(1);
    }
    const unparsedMove = unparsedCardRefusal2(card, "move");
    if (unparsedMove) {
      console.error(`trddgrep: ${unparsedMove}`);
      process2.exit(2);
    }
    if (!VALID_COLUMNS2.includes(targetColumn)) {
      console.error(`trddgrep: ${JSON.stringify(targetColumn)} is not a ratified column \u2014 one of: ${VALID_COLUMNS2.join(" ")}`);
      process2.exit(2);
    }
    const { iso } = isoLocal2();
    const { resolveCliIdentity: resolveCliIdentity2 } = await Promise.resolve().then(() => (init_trdd_identity(), trdd_identity_exports));
    const { readProjectId: readProjectId2 } = await Promise.resolve().then(() => (init_trdd_create(), trdd_create_exports));
    const identityOrDie = () => {
      const pid = readProjectId2(designDir);
      const r = resolveCliIdentity2({ explicit: approver, flag: "--approver", projectId: "id" in pid ? pid.id : null });
      if (!r.ok) {
        console.error(`trddgrep: refusing to move \u2014 ${r.error}`);
        process2.exit(2);
      }
      return r.identity;
    };
    const recordsApprover = expectedZone2(targetColumn, card.frontmatter ?? {}) === "archived" || targetColumn === "refused" || targetColumn === "planned" && card.zone === "proposals";
    const who = recordsApprover ? identityOrDie() : approver === void 0 ? void 0 : identityOrDie();
    const namedApprover = approver === void 0 ? void 0 : who;
    const want = expectedZone2(targetColumn, card.frontmatter ?? {}) ?? "tasks";
    let res;
    if (want === "archived") {
      res = await archiveTrdd2(designDir, card.id, { approver: who, state: targetColumn, reason, supersededBy, iso, clearBlocker, approval: namedApprover ? { judge: namedApprover } : void 0 });
    } else if (targetColumn === "refused") {
      res = await refuseTrdd2(designDir, card.id, { approver: who, reason, iso });
    } else if (targetColumn === "proposal") {
      if (card.zone !== "proposals") {
        console.error(`trddgrep: moving a card BACK to column 'proposal' is not a supported transition \u2014 a card that left proposals/ was approved, and un-approving it is a governance decision, not a move`);
        process2.exit(2);
      }
      res = await advanceColumn2(designDir, card.id, targetColumn, { iso, note: reason, approver: who, clearBlocker, approval: namedApprover ? { judge: namedApprover } : void 0 });
    } else if (card.zone === "proposals") {
      if (targetColumn !== "planned") {
        console.error(`trddgrep: ${card.id} is a proposal \u2014 approve it first with \`trddgrep move ${card.id} planned\`, then advance it to ${targetColumn}`);
        process2.exit(2);
      }
      res = await promoteTrdd2(designDir, card.id, { approver: who, rationale: reason, iso });
    } else {
      res = await advanceColumn2(designDir, card.id, targetColumn, { iso, note: reason, approver: who, clearBlocker, approval: namedApprover ? { judge: namedApprover } : void 0 });
    }
    if (!res.ok) {
      console.error(`trddgrep: ${res.error}`);
      process2.exit(res.status === 404 ? 1 : 2);
    }
    const moved = res.from && res.to && res.from !== res.to;
    console.log(C.g(`${C.b(res.id)} \u2192 column ${res.column}${moved ? `  (design/${res.from}/ \u2192 design/${res.to}/)` : ""}`));
    console.log(C.d(`  ${path32.relative(process2.cwd(), res.filePath)}`));
    if (moved) console.log(C.y("  the rename is STAGED \u2014 commit it with the content in one commit"));
    process2.exit(0);
  }
  // ---- ARCHIVE. A dedicated verb for the terminal move `move` already performs when the
  // target column is a finished one (TRDD-4NISAY49) — but `move` never authorizes: it
  // trusts whoever is holding the keyboard. `archive` is the FIRST CLI write verb that
  // decides who may act, because the act it performs is IRREVERSIBLE (TRDD-MQE5D28T D8 —
  // an archived card can never be un-archived). It reuses `decideTrddVerb`
  // (lib/trdd-authz.ts), the exact decision the HTTP route makes, so the CLI and the API
  // cannot disagree about who may archive a card.
  //
  // Target may be an id OR a file path (a worker handed a path by its own tooling should
  // not have to reverse-engineer the id first). A path is realpath-resolved and MUST
  // land inside proposals/, tasks/ or archived/ of the resolved corpus — never used to
  // reach outside it.
  //
  // WHO MAY ARCHIVE, from the CLI's identity (ai-maestro#168 grammar):
  //   `user`             → the human owner — always allowed (mirrors authorize()'s
  //                         own `!auth.agentId` system-owner grant).
  //   `main-agent@<pid>` → a project's main session — same grant, no registered agentId.
  //   AID-resolved        → the ONE verifiable agent identity a CLI can produce: the
  //                         caller proved it holds a live agent's session secret. Runs
  //                         through `decideTrddVerb` exactly as the route would.
  //   an explicit `--approver <name>#<uuid>` → SELF-DECLARED, unverifiable from a CLI
  //                         with no session to check it against — refused. An agent
  //                         proves who it is with AID_AUTH, not by typing a name.
  case "archive": {
    const ar = parseVerbArgs("archive", argv.slice(1), {
      switches: ["--clear-blocker"],
      valued: ["--approver", "--as", "--reason", "--superseded-by"],
      positionals: ["<TRDD-ID | file path>"],
      usage: MUTATING_VERB_USAGE.get("archive")
    });
    const [target] = ar.positionals;
    const clearBlocker = ar.switches.has("--clear-blocker");
    const approver = ar.values["--approver"];
    const asState = ar.values["--as"];
    const reason = ar.values["--reason"];
    const supersededBy = ar.values["--superseded-by"];
    const { TRDD_ZONES: TRDD_ZONES3, trddIdFromFilename: trddIdFromFilename2, TRDD_KIND: TRDD_KIND2 } = await Promise.resolve().then(() => (init_kinds(), kinds_exports));
    const { listTrddFiles: listTrddFiles3, isoLocal: isoLocal2, archiveTrdd: archiveTrdd2, withTrddLock: withTrddLock2, findTrdd: findTrdd2, unparsedCardRefusal: unparsedCardRefusal2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
    let id;
    const asPath = path32.resolve(process2.cwd(), target);
    if (fs28.existsSync(asPath) && fs28.statSync(asPath).isFile()) {
      let resolved;
      try {
        resolved = fs28.realpathSync.native(asPath);
      } catch {
        console.error(`trddgrep: could not resolve path '${target}'`);
        process2.exit(2);
      }
      const corpusReal = fs28.realpathSync.native(designDir);
      const rel = path32.relative(corpusReal, resolved);
      const zoneDir = rel.split(path32.sep)[0];
      if (rel.startsWith("..") || path32.isAbsolute(rel) || !TRDD_ZONES3.includes(zoneDir)) {
        console.error(`trddgrep: '${target}' is not inside ${designDir}/{${TRDD_ZONES3.join(",")}} \u2014 refusing to archive a path outside the corpus`);
        process2.exit(2);
      }
      const fromName = trddIdFromFilename2(path32.basename(resolved));
      if (!fromName) {
        console.error(`trddgrep: '${target}' is not a TRDD file`);
        process2.exit(2);
      }
      id = fromName;
    } else {
      id = target;
    }
    const want = TRDD_KIND2.normalizeId(id);
    const matches = [];
    for (const zone of TRDD_ZONES3) {
      for (const file of listTrddFiles3(designDir, zone)) {
        if (trddIdFromFilename2(path32.basename(file)) === want) matches.push(file);
      }
    }
    if (matches.length > 1) {
      console.error(`trddgrep: more than one file carries id ${want} \u2014 refusing to archive (irreversible, never picks one): ${matches.join(", ")}`);
      process2.exit(2);
    }
    if (matches.length === 0) {
      console.error(`trddgrep: no TRDD ${JSON.stringify(target)} under ${designDir}`);
      process2.exit(1);
    }
    const unparsedArchive = unparsedCardRefusal2(findTrdd2(designDir, id), "archive");
    if (unparsedArchive) {
      console.error(`trddgrep: ${unparsedArchive}`);
      process2.exit(2);
    }
    const { iso } = isoLocal2();
    const { resolveCliIdentity: resolveCliIdentity2 } = await Promise.resolve().then(() => (init_trdd_identity(), trdd_identity_exports));
    const { readProjectId: readProjectId2 } = await Promise.resolve().then(() => (init_trdd_create(), trdd_create_exports));
    const { parseTrddIdentity: parseTrddIdentity2 } = await Promise.resolve().then(() => (init_trdd_vocabulary(), trdd_vocabulary_exports));
    const { ARCHIVABLE_STATES: ARCHIVABLE_STATES2 } = await Promise.resolve().then(() => (init_trdd_archivable_states(), trdd_archivable_states_exports));
    const asStateNorm = asState === void 0 ? void 0 : asState.toLowerCase();
    if (asStateNorm !== void 0 && !ARCHIVABLE_STATES2.has(asStateNorm)) {
      console.error(`trddgrep: --as must be one of ${[...ARCHIVABLE_STATES2].join(" | ")} (got '${asState}'). To archive a failed card, omit --as \u2014 it is archived as-is, keeping 'failed' (definitive).`);
      process2.exit(2);
    }
    const pid = readProjectId2(designDir);
    const who = resolveCliIdentity2({ explicit: approver, flag: "--approver", projectId: "id" in pid ? pid.id : null });
    if (!who.ok) {
      console.error(`trddgrep: refusing to archive \u2014 ${who.error}`);
      process2.exit(2);
    }
    const identity = parseTrddIdentity2(who.identity);
    const outcome = await withTrddLock2(designDir, id, async () => {
      if (who.source === "flag" && identity?.kind === "agent") {
        return {
          ok: false,
          status: 2,
          error: "an agent must prove its identity with AID_AUTH to archive \u2014 a self-declared --approver name#uuid cannot be verified from the CLI"
        };
      }
      if (who.source === "aid") {
        const { decideTrddVerb: decideTrddVerb2 } = await Promise.resolve().then(() => (init_trdd_verb_decision(), trdd_verb_decision_exports));
        if (!identity || identity.kind !== "agent") {
          return { ok: false, status: 2, error: "internal error \u2014 AID-resolved identity is not an agent identity" };
        }
        const decision = decideTrddVerb2({ agentId: identity.uuid }, designDir, id, "archive");
        if (!decision.allowed) {
          return { ok: false, status: decision.status === 404 ? 1 : 2, error: decision.reason };
        }
      }
      return await archiveTrdd2(designDir, id, { approver: who.identity, state: asStateNorm, reason, supersededBy, iso, clearBlocker });
    });
    if (!outcome.ok) {
      console.error(`trddgrep: ${outcome.error}`);
      process2.exit(outcome.status === 404 ? 1 : 2);
    }
    console.log(C.g(`${C.b(outcome.id)}  archived (design/${outcome.from}/ \u2192 design/${outcome.to}/)  column: ${outcome.column}`));
    console.log(C.d(`  ${path32.relative(process2.cwd(), outcome.filePath)}`));
    process2.exit(0);
  }
  // ---- which corpus am I, and why. The USER's mandate (2026-07-30) is that the tools
  // DETECT their environment rather than being configured per project, so that detection
  // has to be inspectable: an agent that cannot see what the tool concluded cannot tell
  // "standalone project" from "the registry was unreadable". Read-only by construction —
  // resolvePillarEnvironment never creates the state dir it looks in.
  case "env": {
    const { resolvePillarEnvironment: resolvePillarEnvironment2 } = await Promise.resolve().then(() => (init_environment(), environment_exports));
    const env = resolvePillarEnvironment2();
    console.log(`mode=${env.mode}`);
    if (env.mode === "agent") {
      console.log(`agent=${env.agentName}`);
      console.log(`workdir=${env.workdir}`);
    }
    console.log(`reason=${env.reason}`);
    console.log(`corpus=${designDir}`);
    console.log(`corpus_rule=${found.rule}`);
    const { resolveIndex: resolveIndex2 } = await Promise.resolve().then(() => (init_index_decision(), index_decision_exports));
    const predicted = resolveIndex2(designDir, "predict");
    console.log(predicted.kind === "index" ? `index=${predicted.file}${predicted.note ? ` ${predicted.note}` : ""}` : `index=none ${predicted.reason}`);
    const { readRegistry: readRegistry3, registryPath: registryPath2, registrySummary: registrySummary2 } = await Promise.resolve().then(() => (init_registry(), registry_exports));
    const reg = await readRegistry3();
    if (reg.ok) {
      const s = registrySummary2(reg.corpora);
      console.log(`registry=${registryPath2()} ${s.total} corpora (${s.missing} missing)`);
    } else {
      console.log(`registry=${registryPath2()} unreadable (${reg.error})`);
    }
    process2.exit(0);
  }
  case "help":
  case "--help":
  case "-h":
    console.log(`
${C.b("trddgrep")} \u2014 query, CREATE, MOVE AND validate the TRDD corpus (offline; no server)

  ${C.y("MANDATORY \u2014 PRRD G12.1 (GOLDEN).")} ${C.d("Every write to a TRDD goes through this tool:")}
  ${C.d("  new \xB7 move \xB7 edit \xB7 fix. Hand edits (an editor, sed, a heredoc, a redirection) are")}
  ${C.d("  forbidden \u2014 they bypass the lock, the staleness guard and the field gate, and every")}
  ${C.d("  malformed card in this corpus was hand-written. If a verb you need is MISSING, FILE")}
  ${C.d("  that as a TRDD; do not work around it. The sibling tools are prrdgrep and specgrep.")}

  ${C.c("trddgrep")}                  the board
  ${C.c("trddgrep next")}             what is workable RIGHT NOW, ranked by what it frees
  ${C.c("trddgrep why <id>")}         the transitive blocker chain, down to the ROOT CAUSE
  ${C.c("trddgrep unblocks <id>")}    what finishing this would free
  ${C.c("trddgrep roots")}            every root blocker \u2014 the critical path of the board
  ${C.c("trddgrep show <id>")}        the card + its STATE block
  ${C.c("trddgrep <pattern>")}        ranked search over title, labels, id, body
  ${C.d("  \u2026 several words are matched as ONE phrase, in order, joined by a single space")}
  ${C.d('    (the same join prrdgrep and specgrep use): trddgrep a b = trddgrep "a b"')}
  ${C.d("  \u2026 a word starting with -- is never searched: a global flag (--porcelain, --limit,")}
  ${C.d("    --column, --design-body, --no-index, \u2026) is taken as that flag, and any other is")}
  ${C.d("    refused as an unknown option (exit 2), even one another verb owns (--strict); to")}
  ${C.d('    search for one, write its first dash as a class: trddgrep "[-]-no-bump"')}
  ${C.d("  \u2026 a card whose frontmatter does not parse (bad YAML, a non-mapping top level, a")}
  ${C.d("    language fence such as ---js) has no readable row: board, next, search, show, why,")}
  ${C.d("    unblocks, roots and --porcelain OMIT it from stdout, print every other row, name each")}
  ${C.d("    omitted card on stderr (file + parse error, one line each) and exit 3 \u2014 a partial")}
  ${C.d("    answer, never 0, and 3 outranks a search miss (1). lint and validate report it as")}
  ${C.d("    UNPARSEABLE instead (exit 1). Repair its frontmatter by hand; lint names the parse error")}

  ${C.c("trddgrep lint")}             every finding, grouped by rule (errors first)
  ${C.c("trddgrep validate")}         the WRITE GATE \u2014 TAB rows: SEV\u21E5CODE\u21E5id\u21E5path\u21E5msg
  ${C.d("  \u2026 add --strict to either to fail on warnings too (exit 1)")}
  ${C.d("  \u2026 --min-severity warn|error and --rule CODE[,CODE\u2026] narrow what is SHOWN; exit")}
  ${C.d("    reflects the shown set, so a filter matching nothing exits 0")}

  ${C.c("--porcelain")}               machine-readable show, search and the bare board: one record per
  ${C.d("    line, TAB-separated, in this order (additive-only contract): path (absolute)")}
  ${C.d("    \xB7 id \xB7 column \xB7 zone \xB7 title (last \u2014 a rogue tab in it cannot shift fields).")}
  ${C.d("    No prose on stdout; a capped search says so on stderr. Exit codes: 0 match \xB7 1 none \xB7")}
  ${C.d("    2 could-not-run \xB7 3 partial answer (a card was omitted, see below). Bare trddgrep --porcelain lists EVERY card,")}
  ${C.d("    every zone, sorted by zone then path, uncapped unless --limit is given.")}
  ${C.c("trddgrep show <id> --json")}  the whole card as ONE JSON object, frozen keys: id, path, column,
  ${C.d("    zone, title, frontmatter (untyped: scalars are strings, quotes decoded; sequences arrays; mappings")}
  ${C.d('    objects; comments dropped; a bare key: is null, ~ and null are the strings "~" and "null"),')}
  ${C.d("    blocked-by, npt, eht, implementation-commits, state (or null)")}
  ${C.c("trddgrep --version")}        prints 3-pillars-tasks-management <version> (prrdgrep, specgrep too);
  ${C.d("    --version must be the only argument: next to any other it is an unknown option (exit 2)")}
  ${C.c("trddgrep fix")}              write the mechanically-derivable repairs (--dry-run first)

  ${C.c("trddgrep new --title T --task-type X")}   mint a card with EVERY mandatory field
  ${C.d("  --author W --assignee W --column C --min-approval none|orchestrator|chief-of-staff|manager|user")}
  ${C.d("  --authority W --parent ID --npt A,B --eht A,B --body TEXT")}
  ${C.d("  The ZONE is decided by AUTHORITY vs the floor, never by a flag: at or above it the")}
  ${C.d("  card is a self-approved MANDATE in tasks/, below it a proposal awaiting the approver.")}
  ${C.d("  --authority defaults to none \u2014 the only default that can never over-grant.")}

  ${C.c("trddgrep set <id> <field> <value>")}   one frontmatter field, no line numbers
  ${C.d("  --no-bump   a MECHANICAL repair \u2014 leaves `updated:` alone so the board order holds.")}
  ${C.d("  Inserts the field when absent, so the silent no-op a regex patch produces cannot")}
  ${C.d("  happen. Refuses `column` \u2014 that is half a transition; use move.")}
  ${C.d("  In a git repo, a tracked card's title change renames the file with git mv, which")}
  ${C.d("  stages the rename; commit it by naming both paths, or unstage it with git restore")}
  ${C.d("  --staged. An untracked card is renamed without staging.")}

  ${C.c("trddgrep append <id> <heading> <line>")}   add a line to the END of a named section
  ${C.d("  [--create] [--no-bump]. Refuses an unmatched heading by default (exit 2, file")}
  ${C.d("  untouched) \u2014 it will NOT invent a `## <heading>` for you; pass --create to add a")}
  ${C.d("  new section (refused on a terminal-column card, except `## Approval log`, which is")}
  ${C.d("  append-only and exempt). `STATE` (any case, with or without `## `) is a built-in")}
  ${C.d("  alias for the `## \u23F5 STATE \u2014 ...` block, matched by heading, not by exact text \u2014")}
  ${C.d("  it never matches `## STATE-notes` or similar.")}
  ${C.c("trddgrep check-box <id> <n>")}   tick the Nth acceptance box  [--uncheck] [--no-bump]
  ${C.d("  Both address what you MEAN \u2014 a section, a box ordinal \u2014 instead of a line number.")}
  ${C.d("  check-box counts exactly what the terminal gate counts, fenced code excluded, and")}
  ${C.d("  refuses a tick that changes nothing rather than reporting a no-op as success.")}

  ${C.c("trddgrep move <id> <column>")}   the column edit AND the zone git-mv, as ONE operation
  ${C.d("  --approver W --reason TEXT --superseded-by ID --clear-blocker")}
  ${C.d("  Doing one half without the other is how a card ends terminal in the OPEN zone, which")}
  ${C.d("  makes the open count a lie. The target zone comes from the same table the linter")}
  ${C.d("  reads, so the two cannot disagree. Archiving as complete/published/live requires a")}
  ${C.d("  finished acceptance checklist; a proposal must be approved (\u2192 planned) before it advances.")}
  ${C.d("  Leaving `blocked` also owns `blocked-by`: it clears when every blocker is terminal,")}
  ${C.d("  else the move is REFUSED (409) naming the ids still open \u2014 pass --clear-blocker to force it.")}
  ${C.d("  A card ALREADY in archived/ is refused outright \u2014 definitive history, un-archiveable")}
  ${C.d("  (TRDD-MQE5D28T D8). Record that a newer card replaces it with `supersedes: [id]` on")}
  ${C.d("  the replacement, never by rewriting the archived card.")}

  ${C.c("trddgrep edit <id> --at-line N --expect X --replace Y")}   [--no-bump]
  ${C.d("  AT LINE N, REPLACE X WITH Y \u2014 under the document lock. If X is not at line N the")}
  ${C.d("  card changed since you read it and the edit is BLOCKED (exit 2, stderr starts STALE).")}
  ${C.d("  --at-line is REQUIRED: a TRDD record spans the whole document, so there is no line")}
  ${C.d("  to default to. Repeat the triple for a batch; a batch is ALL-OR-NOTHING.")}
  ${C.d("  An empty --replace is refused (a failed $(...) yields one); to delete the matched text")}
  ${C.d("  on purpose, put --allow-empty-replace after THAT edit's --replace (before the next edit")}
  ${C.d("  opens). It takes no value.")}
  ${C.d("  A BLANK line has no text to match, so --expect cannot name it; --expect-blank names")}
  ${C.d("  that comparand instead (the line must carry NO CONTENT) and DELETES the line, leaving")}
  ${C.d("  the document shorter rather than leaving an empty line behind. It takes no value,")}
  ${C.d("  follows THAT edit's --at-line, and needs --allow-empty-replace on the same edit.")}
  ${C.d("  `updated:` is BUMPED by default, in the same locked write (TRDD rule 7), like set/append/check-box.")}
  ${C.d("  --no-bump   a MECHANICAL repair \u2014 leaves `updated:` alone.")}
  ${C.d("  An edit that targets the `updated:` line itself writes YOUR value, with no extra bump.")}
  ${C.d("  A card with no `updated:` field is refused unless you pass --no-bump.")}

  ${C.c("trddgrep env")}              which corpus this is \u2014 standalone project or ai-maestro agent

  ${C.c("trddgrep index-verify")}     the FULL index check (integrity_check) for this corpus
  ${C.d("  --repair   rebuild it if damaged \u2014 the only path that CAN, it holds the corpus")}
  ${C.d("  --repair --take-over-foreign   also delete and rebuild an index built by ANOTHER binary (different DDL).")}
  ${C.d("             HAZARD: other processes with the index open can corrupt the rebuilt index (a connection held on the")}
  ${C.d("             old index can unlink the rebuilt index -wal and -shm by path when it closes). First stop or rebuild any")}
  ${C.d("             ai-maestro server running an older bundle (yarn build, then pm2 restart).")}
  ${C.d("  --all      the index files of this corpus, the USER corpus and every non-missing registry corpus, detect-only (the server sweeps this 6-hourly)")}

  ${C.d("Exit: 0 clean \xB7 1 findings \xB7 2 THE CHECK COULD NOT RUN. 2 outranks 1 \u2014 grep's own")}
  ${C.d('precedence. So never write `trddgrep validate || \u2026`: that collapses "found')}
  ${C.d('findings" into "could not run", the exact conflation the third code prevents.')}

  ${C.d("--limit N    rows per list before board/roots/next stop AND SAY SO (default 20;")}
  ${C.d("             0 = no limit, which reproduces the un-capped output exactly). The")}
  ${C.d("             search has always had its own stated cap of 25 and is unaffected.")}
  ${C.d("--column C   board only \u2014 list just column C (its heading still shows the true size)")}

  ${C.d("--design-body / --no-design-body   which HALF of the body show and the search read.")}
  ${C.d("             A card's design lives in the SAME file, after the exact divider line")}
  ${C.d("             " + DESIGN_DIVIDER + " (3P-TRDD-13). --design-body reads only what")}
  ${C.d("             follows it, --no-design-body only what precedes it; neither together.")}
  ${C.d("             A card with NO divider has no design body: it is SKIPPED entirely under")}
  ${C.d("             --design-body (show exits 1), and is all original body under the other.")}
  ${C.d("             Neither flag = the whole body, unchanged. Other verbs read no prose and")}
  ${C.d("             REFUSE these (exit 2) rather than ignore them.")}

  ${C.d("--no-index   answer the graph from the corpus WALK, not the SQLite index.")}
  ${C.d("             The index serves why/unblocks/roots/board/next; search is walk-only")}
  ${C.d("             by design, and `show` re-reads its one file for freshness.")}

Repair of the mechanically-derivable findings: ${C.c("yarn trdd:fix")}
`);
    break;
  default: {
    const strayFlag = argv.find((t) => t.startsWith("--"));
    if (strayFlag) {
      console.error(`trddgrep: could not run \u2014 unknown option ${strayFlag} \u2014 see \`trddgrep help\``);
      process2.exit(2);
    }
    const pattern = argv.join(" ");
    let rx, rxAll;
    try {
      rx = new RegExp(pattern, "i");
      rxAll = new RegExp(pattern, "gi");
    } catch (err) {
      console.error(`trddgrep: could not run \u2014 invalid search pattern: ${err?.message ?? err}`);
      process2.exit(2);
    }
    const hits = [];
    for (const [c, fullBody] of walkCards()) {
      if (c.parseError) {
        omit(c);
        continue;
      }
      const body = bodySlice(fullBody);
      if (body === null) continue;
      let score = 0;
      if (rx.test(c.id)) score += 10;
      if (rx.test(c.title)) score += 5;
      if (rx.test(c.labels)) score += 3;
      const bodyHits = (body.match(rxAll) ?? []).length;
      score += Math.min(bodyHits, 3);
      if (score > 0) hits.push({ c, score, bodyHits });
    }
    reportVanished();
    hits.sort((a, b) => b.score - a.score || (a.c.zone === "tasks" ? -1 : 1));
    if (hits.length === 0) {
      const phraseHint = /\s/.test(pattern) ? "the words are matched as ONE phrase; try fewer words, or a regex such as a.*b\n" : "";
      if (!porcelain) console.log(C.d(`
no TRDD matches /${pattern}/i
${phraseHint}`));
      if (omitted.size) exitPartial();
      process2.exit(1);
    }
    if (porcelain) {
      for (const h of hits.slice(0, 25)) {
        console.log(porcelainRow(h.c));
      }
      if (hits.length > 25) console.error(`\u2026 and ${hits.length - 25} more (narrow the pattern)`);
      break;
    }
    console.log(C.b(`
${hits.length} match(es) for /${pattern}/i
`));
    for (const h of hits.slice(0, 25)) {
      const z = h.c.zone === "tasks" ? C.g("open") : C.d(h.c.zone);
      console.log(`  ${fmt(h.c)} ${C.d(`[${z}${h.bodyHits ? `, ${h.bodyHits} in body` : ""}]`)}`);
    }
    if (hits.length > 25) console.log(C.d(`
  \u2026 and ${hits.length - 25} more`));
    console.log();
  }
}
if (omitted.size) exitPartial();
/*! Bundled license information:

is-extendable/index.js:
  (*!
   * is-extendable <https://github.com/jonschlinkert/is-extendable>
   *
   * Copyright (c) 2015, Jon Schlinkert.
   * Licensed under the MIT License.
   *)

strip-bom-string/index.js:
  (*!
   * strip-bom-string <https://github.com/jonschlinkert/strip-bom-string>
   *
   * Copyright (c) 2015, 2017, Jon Schlinkert.
   * Released under the MIT License.
   *)

fast-json-patch/commonjs/helpers.js:
  (*!
   * https://github.com/Starcounter-Jack/JSON-Patch
   * (c) 2017-2022 Joachim Wester
   * MIT licensed
   *)

fast-json-patch/commonjs/duplex.js:
  (*!
   * https://github.com/Starcounter-Jack/JSON-Patch
   * (c) 2017-2021 Joachim Wester
   * MIT license
   *)
*/
