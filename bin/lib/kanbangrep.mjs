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

// src/lib/pillar/finish.ts
var finish_exports = {};
__export(finish_exports, {
  ERROR_CLASSES: () => ERROR_CLASSES,
  askForErrorClass: () => askForErrorClass,
  classOfError: () => classOfError,
  classOfResult: () => classOfResult,
  classedError: () => classedError,
  finish: () => finish,
  offerCorrection: () => offerCorrection
});
import process2 from "node:process";
function askForErrorClass(option) {
  asked = option || process2.env.THREEP_ERROR_CLASS === "1";
}
function offerCorrection(meant) {
  correction = meant;
}
function finish(code, errorClass) {
  const meant = errorClass === "USAGE" || errorClass === "RULE" ? correction() : null;
  if (meant !== null) process2.stderr.write(`try: ${meant}
`);
  if (asked && code !== 0 && errorClass !== "ANSWER") process2.stderr.write(`error-class: ${errorClass}
`);
  process2.exit(code);
}
function classedError(errorClass, message2) {
  return Object.assign(new Error(message2), { errorClass });
}
function classOfError(err, unnamed = "FAILED") {
  const { errorClass, code } = err ?? {};
  return errorClass ?? (typeof code === "string" ? "FAILED" : unnamed);
}
function classOfResult({ status, errorClass }) {
  return errorClass ?? (status === 404 ? "NOT-FOUND" : status === 400 ? "USAGE" : status === 409 ? "RULE" : "FAILED");
}
var ERROR_CLASSES, asked, correction;
var init_finish = __esm({
  "src/lib/pillar/finish.ts"() {
    ERROR_CLASSES = [
      "USAGE",
      // the command line is wrong
      "AUTHOR",
      // no usable author, approver or assignee, or a text that is no identity
      "NOT-FOUND",
      // no such TRDD, rule, clause, section or corpus
      "RULE",
      // the command line is right and a rule refuses it
      "STALE",
      // the file changed since it was read: read it again and repeat
      "FAILED",
      // the tool could not do its work
      "PARTIAL"
      // the answer is there, but a document could not be read
    ];
    asked = false;
    correction = () => null;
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

// src/lib/pillar/group-folders.ts
var group_folders_exports = {};
__export(group_folders_exports, {
  groupOf: () => groupOf,
  groupRefusal: () => groupRefusal
});
import os from "os";
import path2 from "path";
function groupOf(target, home = os.homedir()) {
  for (const [base, at] of [[path2.join(home, ...FOLDER), path2.resolve(target)], [corpusIdentity(path2.join(home, ...FOLDER)), corpusIdentity(target)]]) {
    const [group] = path2.relative(base, at).split(path2.sep);
    if (group !== "" && group !== ".." && !path2.isAbsolute(path2.relative(base, at))) return group;
  }
  return null;
}
function groupRefusal(designDir) {
  const group = groupOf(designDir);
  if (group === null) return null;
  return `${designDir} belongs to the group ${JSON.stringify(group)}. Only its members read and write it, and nothing on this machine can vouch that the caller is one: membership is given by the MANAGER of an AI Maestro server, and no server can confirm it to these tools yet`;
}
var FOLDER;
var init_group_folders = __esm({
  "src/lib/pillar/group-folders.ts"() {
    init_corpus_identity();
    FOLDER = [".claude", "cross-projects-coordination"];
  }
});

// src/lib/pillar/user-design-root.ts
import os2 from "os";
import path3 from "path";
function defaultUserDesignRoot(home = os2.homedir()) {
  return path3.join(home, ".claude", "3-pillars", "design");
}
function userDesignRoot(env = process.env, home = os2.homedir()) {
  const override = env.PILLARS_USER_DESIGN_DIR;
  if (override) return path3.resolve(override);
  return defaultUserDesignRoot(home);
}
var init_user_design_root = __esm({
  "src/lib/pillar/user-design-root.ts"() {
  }
});

// src/lib/pillar/kinds.ts
import os3 from "os";
import path4 from "path";
function isLocalScopeName(fileName) {
  return path4.basename(fileName).endsWith(`${LOCAL_SCOPE_SUFFIX}.md`);
}
function splitLocalSuffix(tail) {
  if (tail.endsWith(LOCAL_SCOPE_SUFFIX)) {
    return { slug: tail.slice(0, -LOCAL_SCOPE_SUFFIX.length), suffix: LOCAL_SCOPE_SUFFIX };
  }
  return { slug: tail, suffix: "" };
}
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
  if (v2) return { prefix: v2[1] + v2[2] + "-", ...splitLocalSuffix(v2[3]) };
  if (TRDD_V2_SHAPE_RE.test(name)) return null;
  const v1 = name.match(TRDD_V1_FILENAME_RE);
  if (v1) return { prefix: v1[1], ...splitLocalSuffix(v1[3]) };
  return null;
}
function defaultDesignDirFor(cwd = process.cwd()) {
  return path4.join(cwd, DESIGN_DIRNAME);
}
function corpusRootFor(designDir, kind, scope = "project") {
  const base = scope === "local" ? path4.join(path4.dirname(designDir), ".claude", "local", "design") : designDir;
  return path4.join(base, kind.corpusSubdir);
}
function projectDesignDirForLocal(designDir, env = process.env, home) {
  if (scopeOfDesignDir(designDir, env, home) !== "local") return null;
  const local = path4.resolve(designDir);
  const candidate = defaultDesignDirFor(path4.dirname(path4.dirname(path4.dirname(local))));
  return path4.resolve(corpusRootFor(candidate, TRDD_KIND, "local")) === local ? candidate : null;
}
function scopeOfDesignDir(designDir, env = process.env, home) {
  if (isLocalScopeName(designDir)) return "local";
  const real = corpusIdentity(designDir);
  const userRoots = [userDesignRoot(env, home), path4.join(home ?? os3.homedir(), ".claude", "3-pillars", "design")];
  const isUser = userRoots.some((root) => {
    const rel = path4.relative(corpusIdentity(root), real);
    return rel === "" || rel !== ".." && !rel.startsWith(".." + path4.sep) && !path4.isAbsolute(rel) && !rel.split(path4.sep).includes("design");
  });
  if (isUser || groupOf(designDir, home) !== null) return "user";
  const segs = real.split(path4.sep);
  for (let i = 0; i + 3 <= segs.length; i++) {
    if (segs[i] === ".claude" && segs[i + 1] === "local" && segs[i + 2] === "design") return "local";
    if (segs[i] === ".claude" && segs[i + 1] === "projects" && segs[i + 3] === "design") return "local";
  }
  return "project";
}
var TRDD_V2_STAMP, TRDD_V2_FILENAME_RE, TRDD_V2_SHAPE_RE, TRDD_V1_FILENAME_RE, LOCAL_SCOPE_SUFFIX, TRDD_ZONES, TRDD_KIND, PRRD_META_KEY, PRRD_META_VALUE, PRRD_META_ENTRY, PRRD_META_KEY_RE, PRRD_META_VALUE_RE, PRRD_META_TAIL_RE, PRRD_META_KEY_PAIR_RE, DESIGN_DIRNAME;
var init_kinds = __esm({
  "src/lib/pillar/kinds.ts"() {
    init_corpus_identity();
    init_group_folders();
    init_user_design_root();
    TRDD_V2_STAMP = "TRDD-\\d{8}_\\d{6}[+-]\\d{4}-";
    TRDD_V2_FILENAME_RE = new RegExp(`^(${TRDD_V2_STAMP})([A-Za-z0-9]{8})-(.+)\\.md$`);
    TRDD_V2_SHAPE_RE = new RegExp(`^${TRDD_V2_STAMP}`);
    TRDD_V1_FILENAME_RE = /^(TRDD-([0-9a-f]{8})(?:-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?-)(.+)\.md$/i;
    LOCAL_SCOPE_SUFFIX = "_localscope";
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
    PRRD_META_KEY = "[a-z][a-z0-9-]*";
    PRRD_META_VALUE = "[^\\s,{}]+";
    PRRD_META_ENTRY = `${PRRD_META_KEY}:${PRRD_META_VALUE}`;
    PRRD_META_KEY_RE = new RegExp(`^${PRRD_META_KEY}$`);
    PRRD_META_VALUE_RE = new RegExp(`^${PRRD_META_VALUE}$`);
    PRRD_META_TAIL_RE = new RegExp(`(?<![ \\t])[ \\t]+\\{(${PRRD_META_ENTRY}(?:, *${PRRD_META_ENTRY})*)\\}\\s*$`);
    PRRD_META_KEY_PAIR_RE = new RegExp(`(?:^|[\\s,])${PRRD_META_KEY}:`);
    DESIGN_DIRNAME = "design";
  }
});

// node_modules/kind-of/index.js
var require_kind_of = __commonJS({
  "node_modules/kind-of/index.js"(exports, module) {
    var toString = Object.prototype.toString;
    module.exports = function kindOf(val) {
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
  "node_modules/is-extendable/index.js"(exports, module) {
    "use strict";
    module.exports = function isExtendable(val) {
      return typeof val !== "undefined" && val !== null && (typeof val === "object" || typeof val === "function");
    };
  }
});

// node_modules/extend-shallow/index.js
var require_extend_shallow = __commonJS({
  "node_modules/extend-shallow/index.js"(exports, module) {
    "use strict";
    var isObject = require_is_extendable();
    module.exports = function extend(o) {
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
  "node_modules/section-matter/index.js"(exports, module) {
    "use strict";
    var typeOf = require_kind_of();
    var extend = require_extend_shallow();
    module.exports = function(input, options2) {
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
  "node_modules/js-yaml/lib/js-yaml/common.js"(exports, module) {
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
    function repeat(string2, count) {
      var result = "", cycle;
      for (cycle = 0; cycle < count; cycle += 1) {
        result += string2;
      }
      return result;
    }
    function isNegativeZero(number) {
      return number === 0 && Number.NEGATIVE_INFINITY === 1 / number;
    }
    module.exports.isNothing = isNothing;
    module.exports.isObject = isObject;
    module.exports.toArray = toArray;
    module.exports.repeat = repeat;
    module.exports.isNegativeZero = isNegativeZero;
    module.exports.extend = extend;
  }
});

// node_modules/js-yaml/lib/js-yaml/exception.js
var require_exception = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/exception.js"(exports, module) {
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
    module.exports = YAMLException;
  }
});

// node_modules/js-yaml/lib/js-yaml/mark.js
var require_mark = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/mark.js"(exports, module) {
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
    module.exports = Mark;
  }
});

// node_modules/js-yaml/lib/js-yaml/type.js
var require_type = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type.js"(exports, module) {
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
    module.exports = Type;
  }
});

// node_modules/js-yaml/lib/js-yaml/schema.js
var require_schema = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema.js"(exports, module) {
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
    module.exports = Schema;
  }
});

// node_modules/js-yaml/lib/js-yaml/type/str.js
var require_str = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/str.js"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:str", {
      kind: "scalar",
      construct: function(data) {
        return data !== null ? data : "";
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/seq.js
var require_seq = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/seq.js"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:seq", {
      kind: "sequence",
      construct: function(data) {
        return data !== null ? data : [];
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/map.js
var require_map = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/map.js"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:map", {
      kind: "mapping",
      construct: function(data) {
        return data !== null ? data : {};
      }
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/failsafe.js
var require_failsafe = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/failsafe.js"(exports, module) {
    "use strict";
    var Schema = require_schema();
    module.exports = new Schema({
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
  "node_modules/js-yaml/lib/js-yaml/type/null.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:null", {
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
  "node_modules/js-yaml/lib/js-yaml/type/bool.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:bool", {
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
  "node_modules/js-yaml/lib/js-yaml/type/int.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:int", {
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
  "node_modules/js-yaml/lib/js-yaml/type/float.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:float", {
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
  "node_modules/js-yaml/lib/js-yaml/schema/json.js"(exports, module) {
    "use strict";
    var Schema = require_schema();
    module.exports = new Schema({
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
  "node_modules/js-yaml/lib/js-yaml/schema/core.js"(exports, module) {
    "use strict";
    var Schema = require_schema();
    module.exports = new Schema({
      include: [
        require_json()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/timestamp.js"(exports, module) {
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
      var match, year, month, day, hour, minute, second2, fraction = 0, delta = null, tz_hour, tz_minute, date;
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
      second2 = +match[6];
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
      date = new Date(Date.UTC(year, month, day, hour, minute, second2, fraction));
      if (delta) date.setTime(date.getTime() - delta);
      return date;
    }
    function representYamlTimestamp(object) {
      return object.toISOString();
    }
    module.exports = new Type("tag:yaml.org,2002:timestamp", {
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
  "node_modules/js-yaml/lib/js-yaml/type/merge.js"(exports, module) {
    "use strict";
    var Type = require_type();
    function resolveYamlMerge(data) {
      return data === "<<" || data === null;
    }
    module.exports = new Type("tag:yaml.org,2002:merge", {
      kind: "scalar",
      resolve: resolveYamlMerge
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/binary.js
var require_binary = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/binary.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:binary", {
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
  "node_modules/js-yaml/lib/js-yaml/type/omap.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:omap", {
      kind: "sequence",
      resolve: resolveYamlOmap,
      construct: constructYamlOmap
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/pairs.js
var require_pairs = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/pairs.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:pairs", {
      kind: "sequence",
      resolve: resolveYamlPairs,
      construct: constructYamlPairs
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/type/set.js
var require_set = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/type/set.js"(exports, module) {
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
    module.exports = new Type("tag:yaml.org,2002:set", {
      kind: "mapping",
      resolve: resolveYamlSet,
      construct: constructYamlSet
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/default_safe.js
var require_default_safe = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/default_safe.js"(exports, module) {
    "use strict";
    var Schema = require_schema();
    module.exports = new Schema({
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

// scripts/js-yaml-js-undefined.cjs
var require_js_yaml_js_undefined = __commonJS({
  "scripts/js-yaml-js-undefined.cjs"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:js/undefined", {
      kind: "scalar",
      resolve: () => false
    });
  }
});

// scripts/js-yaml-js-regexp.cjs
var require_js_yaml_js_regexp = __commonJS({
  "scripts/js-yaml-js-regexp.cjs"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:js/regexp", {
      kind: "scalar",
      resolve: () => false
    });
  }
});

// scripts/js-yaml-js-function.cjs
var require_js_yaml_js_function = __commonJS({
  "scripts/js-yaml-js-function.cjs"(exports, module) {
    "use strict";
    var Type = require_type();
    module.exports = new Type("tag:yaml.org,2002:js/function", {
      kind: "scalar",
      resolve: () => false
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/schema/default_full.js
var require_default_full = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/schema/default_full.js"(exports, module) {
    "use strict";
    var Schema = require_schema();
    module.exports = Schema.DEFAULT = new Schema({
      include: [
        require_default_safe()
      ],
      explicit: [
        require_js_yaml_js_undefined(),
        require_js_yaml_js_regexp(),
        require_js_yaml_js_function()
      ]
    });
  }
});

// node_modules/js-yaml/lib/js-yaml/loader.js
var require_loader = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/loader.js"(exports, module) {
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
    function generateError(state, message2) {
      return new YAMLException(
        message2,
        new Mark(state.filename, state.input, state.position, state.line, state.position - state.lineStart)
      );
    }
    function throwError(state, message2) {
      throw generateError(state, message2);
    }
    function throwWarning(state, message2) {
      if (state.onWarning) {
        state.onWarning.call(null, generateError(state, message2));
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
    module.exports.loadAll = loadAll;
    module.exports.load = load;
    module.exports.safeLoadAll = safeLoadAll;
    module.exports.safeLoad = safeLoad;
  }
});

// node_modules/js-yaml/lib/js-yaml/dumper.js
var require_dumper = __commonJS({
  "node_modules/js-yaml/lib/js-yaml/dumper.js"(exports, module) {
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
      var string2, handle, length;
      string2 = character.toString(16).toUpperCase();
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
      return "\\" + handle + common.repeat("0", length - string2.length) + string2;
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
    function indentString(string2, spaces) {
      var ind = common.repeat(" ", spaces), position = 0, next = -1, result = "", line, length = string2.length;
      while (position < length) {
        next = string2.indexOf("\n", position);
        if (next === -1) {
          line = string2.slice(position);
          position = length;
        } else {
          line = string2.slice(position, next + 1);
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
    function testImplicitResolving(state, str) {
      var index, length, type;
      for (index = 0, length = state.implicitTypes.length; index < length; index += 1) {
        type = state.implicitTypes[index];
        if (type.resolve(str)) {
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
    function needIndentIndicator(string2) {
      var leadingSpaceRe = /^\n* /;
      return leadingSpaceRe.test(string2);
    }
    var STYLE_PLAIN = 1;
    var STYLE_SINGLE = 2;
    var STYLE_LITERAL = 3;
    var STYLE_FOLDED = 4;
    var STYLE_DOUBLE = 5;
    function chooseScalarStyle(string2, singleLineOnly, indentPerLevel, lineWidth, testAmbiguousType) {
      var i;
      var char, prev_char;
      var hasLineBreak = false;
      var hasFoldableLine = false;
      var shouldTrackWidth = lineWidth !== -1;
      var previousLineBreak = -1;
      var plain2 = isPlainSafeFirst(string2.charCodeAt(0)) && !isWhitespace(string2.charCodeAt(string2.length - 1));
      if (singleLineOnly) {
        for (i = 0; i < string2.length; i++) {
          char = string2.charCodeAt(i);
          if (!isPrintable(char)) {
            return STYLE_DOUBLE;
          }
          prev_char = i > 0 ? string2.charCodeAt(i - 1) : null;
          plain2 = plain2 && isPlainSafe(char, prev_char);
        }
      } else {
        for (i = 0; i < string2.length; i++) {
          char = string2.charCodeAt(i);
          if (char === CHAR_LINE_FEED) {
            hasLineBreak = true;
            if (shouldTrackWidth) {
              hasFoldableLine = hasFoldableLine || // Foldable line = too long, and not more-indented.
              i - previousLineBreak - 1 > lineWidth && string2[previousLineBreak + 1] !== " ";
              previousLineBreak = i;
            }
          } else if (!isPrintable(char)) {
            return STYLE_DOUBLE;
          }
          prev_char = i > 0 ? string2.charCodeAt(i - 1) : null;
          plain2 = plain2 && isPlainSafe(char, prev_char);
        }
        hasFoldableLine = hasFoldableLine || shouldTrackWidth && (i - previousLineBreak - 1 > lineWidth && string2[previousLineBreak + 1] !== " ");
      }
      if (!hasLineBreak && !hasFoldableLine) {
        return plain2 && !testAmbiguousType(string2) ? STYLE_PLAIN : STYLE_SINGLE;
      }
      if (indentPerLevel > 9 && needIndentIndicator(string2)) {
        return STYLE_DOUBLE;
      }
      return hasFoldableLine ? STYLE_FOLDED : STYLE_LITERAL;
    }
    function writeScalar(state, string2, level, iskey) {
      state.dump = (function() {
        if (string2.length === 0) {
          return "''";
        }
        if (!state.noCompatMode && DEPRECATED_BOOLEANS_SYNTAX.indexOf(string2) !== -1) {
          return "'" + string2 + "'";
        }
        var indent = state.indent * Math.max(1, level);
        var lineWidth = state.lineWidth === -1 ? -1 : Math.max(Math.min(state.lineWidth, 40), state.lineWidth - indent);
        var singleLineOnly = iskey || state.flowLevel > -1 && level >= state.flowLevel;
        function testAmbiguity(string3) {
          return testImplicitResolving(state, string3);
        }
        switch (chooseScalarStyle(string2, singleLineOnly, state.indent, lineWidth, testAmbiguity)) {
          case STYLE_PLAIN:
            return string2;
          case STYLE_SINGLE:
            return "'" + string2.replace(/'/g, "''") + "'";
          case STYLE_LITERAL:
            return "|" + blockHeader(string2, state.indent) + dropEndingNewline(indentString(string2, indent));
          case STYLE_FOLDED:
            return ">" + blockHeader(string2, state.indent) + dropEndingNewline(indentString(foldString(string2, lineWidth), indent));
          case STYLE_DOUBLE:
            return '"' + escapeString(string2, lineWidth) + '"';
          default:
            throw new YAMLException("impossible error: invalid scalar style");
        }
      })();
    }
    function blockHeader(string2, indentPerLevel) {
      var indentIndicator = needIndentIndicator(string2) ? String(indentPerLevel) : "";
      var clip = string2[string2.length - 1] === "\n";
      var keep = clip && (string2[string2.length - 2] === "\n" || string2 === "\n");
      var chomp = keep ? "+" : clip ? "" : "-";
      return indentIndicator + chomp + "\n";
    }
    function dropEndingNewline(string2) {
      return string2[string2.length - 1] === "\n" ? string2.slice(0, -1) : string2;
    }
    function foldString(string2, width) {
      var lineRe = /(\n+)([^\n]*)/g;
      var result = (function() {
        var nextLF = string2.indexOf("\n");
        nextLF = nextLF !== -1 ? nextLF : string2.length;
        lineRe.lastIndex = nextLF;
        return foldLine(string2.slice(0, nextLF), width);
      })();
      var prevMoreIndented = string2[0] === "\n" || string2[0] === " ";
      var moreIndented;
      var match;
      while (match = lineRe.exec(string2)) {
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
    function escapeString(string2) {
      var result = "";
      var char, nextChar;
      var escapeSeq;
      for (var i = 0; i < string2.length; i++) {
        char = string2.charCodeAt(i);
        if (char >= 55296 && char <= 56319) {
          nextChar = string2.charCodeAt(i + 1);
          if (nextChar >= 56320 && nextChar <= 57343) {
            result += encodeHex((char - 55296) * 1024 + nextChar - 56320 + 65536);
            i++;
            continue;
          }
        }
        escapeSeq = ESCAPE_SEQUENCES[char];
        result += !escapeSeq && isPrintable(char) ? string2[i] : escapeSeq || encodeHex(char);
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
    module.exports.dump = dump;
    module.exports.safeDump = safeDump;
  }
});

// node_modules/js-yaml/lib/js-yaml.js
var require_js_yaml = __commonJS({
  "node_modules/js-yaml/lib/js-yaml.js"(exports, module) {
    "use strict";
    var loader = require_loader();
    var dumper = require_dumper();
    function deprecated(name) {
      return function() {
        throw new Error("Function " + name + " is deprecated and cannot be used.");
      };
    }
    module.exports.Type = require_type();
    module.exports.Schema = require_schema();
    module.exports.FAILSAFE_SCHEMA = require_failsafe();
    module.exports.JSON_SCHEMA = require_json();
    module.exports.CORE_SCHEMA = require_core();
    module.exports.DEFAULT_SAFE_SCHEMA = require_default_safe();
    module.exports.DEFAULT_FULL_SCHEMA = require_default_full();
    module.exports.load = loader.load;
    module.exports.loadAll = loader.loadAll;
    module.exports.safeLoad = loader.safeLoad;
    module.exports.safeLoadAll = loader.safeLoadAll;
    module.exports.dump = dumper.dump;
    module.exports.safeDump = dumper.safeDump;
    module.exports.YAMLException = require_exception();
    module.exports.MINIMAL_SCHEMA = require_failsafe();
    module.exports.SAFE_SCHEMA = require_default_safe();
    module.exports.DEFAULT_SCHEMA = require_default_full();
    module.exports.scan = deprecated("scan");
    module.exports.parse = deprecated("parse");
    module.exports.compose = deprecated("compose");
    module.exports.addConstructor = deprecated("addConstructor");
  }
});

// node_modules/js-yaml/index.js
var require_js_yaml2 = __commonJS({
  "node_modules/js-yaml/index.js"(exports, module) {
    "use strict";
    var yaml2 = require_js_yaml();
    module.exports = yaml2;
  }
});

// scripts/gray-matter-engines.cjs
var require_gray_matter_engines = __commonJS({
  "scripts/gray-matter-engines.cjs"(exports, module) {
    "use strict";
    var yaml2 = require_js_yaml2();
    var engines = exports = module.exports;
    engines.yaml = {
      parse: yaml2.safeLoad.bind(yaml2),
      stringify: yaml2.safeDump.bind(yaml2)
    };
    engines.json = {
      parse: JSON.parse.bind(JSON),
      stringify: function(obj, options2) {
        const opts = Object.assign({ replacer: null, space: 2 }, options2);
        return JSON.stringify(obj, opts.replacer, opts.space);
      }
    };
    var refuse2 = function() {
      throw new Error("3-pillars: JavaScript front matter is refused; the build removed gray-matter's eval engine (TRDD-P0F9IGRW)");
    };
    engines.javascript = {
      parse: refuse2,
      stringify: refuse2
    };
  }
});

// node_modules/strip-bom-string/index.js
var require_strip_bom_string = __commonJS({
  "node_modules/strip-bom-string/index.js"(exports, module) {
    "use strict";
    module.exports = function(str) {
      if (typeof str === "string" && str.charAt(0) === "\uFEFF") {
        return str.slice(1);
      }
      return str;
    };
  }
});

// node_modules/gray-matter/lib/utils.js
var require_utils = __commonJS({
  "node_modules/gray-matter/lib/utils.js"(exports) {
    "use strict";
    var stripBom = require_strip_bom_string();
    var typeOf = require_kind_of();
    exports.define = function(obj, key, val) {
      Reflect.defineProperty(obj, key, {
        enumerable: false,
        configurable: true,
        writable: true,
        value: val
      });
    };
    exports.isBuffer = function(val) {
      return typeOf(val) === "buffer";
    };
    exports.isObject = function(val) {
      return typeOf(val) === "object";
    };
    exports.toBuffer = function(input) {
      return typeof input === "string" ? Buffer.from(input) : input;
    };
    exports.toString = function(input) {
      if (exports.isBuffer(input)) return stripBom(String(input));
      if (typeof input !== "string") {
        throw new TypeError("expected input to be a string or buffer");
      }
      return stripBom(input);
    };
    exports.arrayify = function(val) {
      return val ? Array.isArray(val) ? val : [val] : [];
    };
    exports.startsWith = function(str, substr, len) {
      if (typeof len !== "number") len = substr.length;
      return str.slice(0, len) === substr;
    };
  }
});

// node_modules/gray-matter/lib/defaults.js
var require_defaults = __commonJS({
  "node_modules/gray-matter/lib/defaults.js"(exports, module) {
    "use strict";
    var engines = require_gray_matter_engines();
    var utils = require_utils();
    module.exports = function(options2) {
      const opts = Object.assign({}, options2);
      opts.delimiters = utils.arrayify(opts.delims || opts.delimiters || "---");
      if (opts.delimiters.length === 1) {
        opts.delimiters.push(opts.delimiters[0]);
      }
      opts.language = (opts.language || opts.lang || "yaml").toLowerCase();
      opts.engines = Object.assign({}, engines, opts.parsers, opts.engines);
      return opts;
    };
  }
});

// node_modules/gray-matter/lib/engine.js
var require_engine = __commonJS({
  "node_modules/gray-matter/lib/engine.js"(exports, module) {
    "use strict";
    module.exports = function(name, options2) {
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
  "node_modules/gray-matter/lib/stringify.js"(exports, module) {
    "use strict";
    var typeOf = require_kind_of();
    var getEngine = require_engine();
    var defaults = require_defaults();
    module.exports = function(file, data, options2) {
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
      const str = file.content;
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
        if (str.indexOf(file.excerpt.trim()) === -1) {
          buf += newline(file.excerpt) + newline(close);
        }
      }
      return buf + newline(str);
    };
    function newline(str) {
      return str.slice(-1) !== "\n" ? str + "\n" : str;
    }
  }
});

// node_modules/gray-matter/lib/excerpt.js
var require_excerpt = __commonJS({
  "node_modules/gray-matter/lib/excerpt.js"(exports, module) {
    "use strict";
    var defaults = require_defaults();
    module.exports = function(file, options2) {
      const opts = defaults(options2);
      if (file.data == null) {
        file.data = {};
      }
      if (typeof opts.excerpt === "function") {
        return opts.excerpt(file, opts);
      }
      const sep = file.data.excerpt_separator || opts.excerpt_separator;
      if (sep == null && (opts.excerpt === false || opts.excerpt == null)) {
        return file;
      }
      const delimiter = typeof opts.excerpt === "string" ? opts.excerpt : sep || opts.delimiters[0];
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
  "node_modules/gray-matter/lib/to-file.js"(exports, module) {
    "use strict";
    var typeOf = require_kind_of();
    var stringify = require_stringify();
    var utils = require_utils();
    module.exports = function(file) {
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
  "node_modules/gray-matter/lib/parse.js"(exports, module) {
    "use strict";
    var getEngine = require_engine();
    var defaults = require_defaults();
    module.exports = function(language, str, options2) {
      const opts = defaults(options2);
      const engine = getEngine(language, opts);
      if (typeof engine.parse !== "function") {
        throw new TypeError('expected "' + language + '.parse" to be a function');
      }
      return engine.parse(str, opts);
    };
  }
});

// node_modules/gray-matter/index.js
var require_gray_matter = __commonJS({
  "node_modules/gray-matter/index.js"(exports, module) {
    "use strict";
    var fs14 = __require("fs");
    var sections = require_section_matter();
    var defaults = require_defaults();
    var stringify = require_stringify();
    var excerpt = require_excerpt();
    var engines = require_gray_matter_engines();
    var toFile = require_to_file();
    var parse = require_parse();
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
      let str = file.content;
      if (opts.language) {
        file.language = opts.language;
      }
      const openLen = open2.length;
      if (!utils.startsWith(str, open2, openLen)) {
        excerpt(file, opts);
        return file;
      }
      if (str.charAt(openLen) === open2.slice(-1)) {
        return file;
      }
      str = str.slice(openLen);
      const len = str.length;
      const language = matter2.language(str, opts);
      if (language.name) {
        file.language = language.name;
        str = str.slice(language.raw.length);
      }
      let closeIndex = str.indexOf(close);
      if (closeIndex === -1) {
        closeIndex = len;
      }
      file.matter = str.slice(0, closeIndex);
      const block = file.matter.replace(/^\s*#[^\n]+/gm, "").trim();
      if (block === "") {
        file.isEmpty = true;
        file.empty = file.content;
        file.data = {};
      } else {
        file.data = parse(file.language, file.matter, opts);
      }
      if (closeIndex === len) {
        file.content = "";
      } else {
        file.content = str.slice(closeIndex + close.length);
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
    matter2.engines = engines;
    matter2.stringify = function(file, data, options2) {
      if (typeof file === "string") file = matter2(file, options2);
      return stringify(file, data, options2);
    };
    matter2.read = function(filepath, options2) {
      const str = fs14.readFileSync(filepath, "utf8");
      const file = matter2(str, options2);
      file.path = filepath;
      return file;
    };
    matter2.test = function(str, options2) {
      return utils.startsWith(str, defaults(options2).delimiters[0]);
    };
    matter2.language = function(str, options2) {
      const opts = defaults(options2);
      const open2 = opts.delimiters[0];
      if (matter2.test(str)) {
        str = str.slice(open2.length);
      }
      const language = str.slice(0, str.search(/\r?\n/));
      return {
        raw: language,
        name: language ? language.trim() : ""
      };
    };
    matter2.cache = {};
    matter2.clearCache = function() {
      matter2.cache = {};
    };
    module.exports = matter2;
  }
});

// src/lib/trdd-fields.ts
function unknownFields(names) {
  return [...names].filter((n) => !TRDD_FIELDS.has(n) && !UNDECIDED_FIELDS.has(n));
}
function unknownFieldRefusal(name) {
  return `${name} ${UNKNOWN}: the schema is closed and only the USER changes it (spec 3p-trdd-fields-v1). Write it in the text of the TRDD instead`;
}
var TRDD_FIELDS, UNDECIDED_FIELDS, UNKNOWN, isUnknownFieldRefusal;
var init_trdd_fields = __esm({
  "src/lib/trdd-fields.ts"() {
    TRDD_FIELDS = /* @__PURE__ */ new Set([
      // 2. Dependencies
      "depends-on",
      "blocked-by",
      "pre-block-column",
      "npt",
      "eht",
      // 3. Search
      "key-phrases",
      "labels",
      // 4. Identity
      "trdd-id",
      "title",
      "column",
      "status",
      "task-type",
      "artifact-kinds",
      "created",
      "updated",
      "review-after",
      "scope",
      "project-id",
      "host-id",
      "repo",
      // 5. People and approval
      "created-by",
      "current-owner",
      "assignee",
      "min-approval-requirement",
      "approved",
      "approval-judge",
      "approval-datetime",
      "mandate",
      "mandated-by",
      // 6. Lineage and rules
      "parent-trdd",
      "derived",
      "derived-kind",
      "supersedes",
      "superseded-by",
      "pre-fail-column",
      "relevant-rules",
      "derived-trdds",
      // 7. Design
      "design-included",
      "design-approved",
      "first-design-draft",
      "last-design-revision",
      // 8. Planning and requirements
      "priority",
      "severity",
      "effort",
      "test-requirements",
      "audit-requirements",
      "review-requirements",
      "fixtures",
      "required-credentials",
      "runtime-targets",
      "docker-image",
      "impacts",
      "migration-direction",
      // 9. Delivery and evidence
      "release-via",
      "delivery",
      "target-branch",
      "feature-branch",
      "merge-strategy",
      "must-pass-tests-before-merge",
      "publish-target",
      "publish-channel",
      "deploy-target",
      "soak-duration",
      "attempts",
      "test-failures",
      "last-test-result",
      "last-test-at",
      "implementation-commits",
      "pr-url",
      "ci-runs",
      "published-version",
      "published-at",
      "live-since",
      "external-refs",
      "audit-trigger",
      "audit-target",
      "audit-evidence",
      "audit-conclusion"
    ]);
    UNDECIDED_FIELDS = /* @__PURE__ */ new Set([
      "unblock-when",
      "verdict-token",
      "approval-token",
      "mandate-token",
      "ticket-severity",
      "ticket-kind",
      "ticket-origin",
      "ticket-dedupe-key",
      "ticket-evidence"
    ]);
    UNKNOWN = "is no field of a TRDD";
    isUnknownFieldRefusal = (message2) => message2.includes(UNKNOWN);
  }
});

// src/lib/gray-matter-nocache.ts
import path5 from "node:path";
function isFenceRefusal(message2) {
  return typeof message2 === "string" && (message2.startsWith(FENCE_REFUSAL) || message2.startsWith(CR_REFUSAL));
}
function refuseLanguageFence(raw, filePath) {
  const text3 = raw.charCodeAt(0) === 65279 ? raw.slice(1) : raw;
  if (!text3.startsWith("---") || text3.charAt(3) === "-") return;
  const eol = text3.search(/\r?\n/);
  const rest = text3.slice(3, eol < 0 ? void 0 : eol).replace(/[ \t\r]+$/, "");
  if (rest === "") return;
  if (rest.includes("\r")) {
    const first = rest.split("\r").map((line) => line.replace(UNPRINTABLE, "").trim()).find(Boolean) ?? "";
    throw new Error(`${CR_REFUSAL}; write them as LF (its first line of text: ${Array.from(first).slice(0, 40).join("")}) \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
  }
  const language = rest.replace(UNPRINTABLE, "").trim();
  throw new Error(`${FENCE_REFUSAL} (${language}); only a bare --- is allowed \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
}
function withoutFile(message2, filePath) {
  const end = ` \u2014 ${filePath.replace(UNPRINTABLE, "")}`;
  return message2.endsWith(end) ? message2.slice(0, -end.length) : message2;
}
function titleSurvivesHeader(title) {
  try {
    return parseFrontmatter(`---
title: ${title}
---
`, "title").data.title === title;
  } catch {
    return false;
  }
}
function headerTitle(title) {
  return titleSurvivesHeader(title) ? title : JSON.stringify(title);
}
function strayClosing(lines) {
  const close = lines.findIndex((l, i) => i > 0 && l.startsWith("---"));
  if (close < 0 || !isFenceLine(lines[close])) return -1;
  const text3 = lines.findIndex((l, i) => i > close && TEXT_START.test(l));
  const below = lines.slice(close + 1, text3 < 0 ? void 0 : text3);
  const next = below.map(isFenceLine).lastIndexOf(true);
  return next >= 0 && below.slice(0, next).some((l) => CARD_LINE.test(l)) ? close : -1;
}
function linesAbove(lines, filePath) {
  if (isFenceLine(lines[0])) return 0;
  const name = path5.basename(filePath).toLowerCase();
  const text3 = lines.findIndex((l) => TEXT_START.test(l));
  const at = lines.findIndex((l, i) => {
    if (!isFenceLine(l)) return false;
    const block = lines.slice(i + 1);
    const end = block.findIndex((x) => x.startsWith("---"));
    const rows = end < 0 ? block : block.slice(0, end);
    const id = rows.map((r) => /^["']?trdd-id["']?\s*:\s*["']?([A-Za-z0-9]{8})/.exec(r)?.[1].toLowerCase()).find((x) => x !== void 0);
    if (id !== void 0 && name.includes(`-${id}`)) return true;
    if (text3 >= 0 && i > text3) return false;
    const start = rows.findIndex((r) => TEXT_START.test(r));
    const fields = start < 0 ? rows : rows.slice(0, start);
    return id !== void 0 || name.startsWith("trdd-") && (fields.some((r) => CARD_LINE.test(r)) || strayClosing(lines.slice(i)) >= 0);
  });
  return Math.max(at, 0);
}
function unopenedAt(lines) {
  const field = lines.findIndex((l) => CARD_LINE.test(l));
  const text3 = lines.findIndex((l) => TEXT_START.test(l));
  return text3 < 0 || field < text3 ? field : -1;
}
function mendHeader(document, filePath) {
  const above = linesAbove(document, filePath);
  const lines = document.slice(above);
  let stray = -1;
  let lost = null;
  const isCard = /^TRDD-/i.test(path5.basename(filePath));
  const field = isCard && !isFenceLine(lines[0]) ? unopenedAt(lines) : -1;
  if (field >= 0) return { above: field - 1, stray, lost: "opening", lines: ["---", ...lines.slice(field)] };
  if (isCard && isFenceLine(lines[0])) {
    for (let at = strayClosing(lines); at > 0; at = strayClosing(lines)) {
      if (stray < 0) stray = above + at;
      lines[at] = "";
    }
    const close = lines.findIndex((l, i) => i > 0 && l.startsWith("---"));
    if (close < 0 || lines.slice(0, close).some((l, i) => i > 0 && lines[i - 1].trim() === "" && /^#{1,6}\s/.test(l))) lost = "closing";
    const text3 = lines.findIndex((l, i) => i > close && TEXT_START.test(l));
    if (close > 0 && isFenceLine(lines[close]) && lines.slice(close + 1, text3 < 0 ? void 0 : text3).some((l) => CARD_LINE.test(l))) {
      if (stray < 0) stray = above + close;
      lines[close] = "";
      lost = "closing";
    }
  }
  return { above, stray, lost, lines };
}
function refuseDamagedHeader(raw, filePath) {
  const bare = raw.replace(/^\uFEFF/, "");
  const closed = /^---[ \t\r]*\n(?:(?!---)[^]*?\n)?---/.exec(bare);
  if (closed && !/\n[^\S\n]*\n#{1,6}\s/.test(closed[0])) {
    const below = bare.slice(closed[0].length);
    const text3 = below.search(/^(?:#{1,6}\s| {0,3}(?:`{3}|~{3}))/m);
    const between = (text3 < 0 ? below : below.slice(0, text3)).replace(/^[^\n]*/, "");
    if (!/^---[ \t\r]*$/m.test(between) && !CARD_LINE_IN.test(between)) return;
  }
  const { above, stray, lost, lines } = mendHeader(raw.split("\n"), filePath);
  if (lost === "opening") throw new Error(`${UNOPENED_REFUSAL}: line ${above + 2} looks like a field`);
  if (above > 0) throw new Error(`${DISPLACED_REFUSAL} but on line ${above + 1}: take away what stands above it`);
  if (lost) throw new Error(LOST_REFUSAL);
  if (stray > 0) {
    const field = lines.findIndex((l, i) => i > stray - above && CARD_LINE.test(l));
    throw new Error(`${STRAY_REFUSAL}: line ${stray + 1} is a --- and line ${above + field + 1} below it looks like a field`);
  }
}
function parseFrontmatter(raw, filePath) {
  refuseLanguageFence(raw, filePath);
  refuseDamagedHeader(raw, filePath);
  const parsed = (0, import_gray_matter.default)(raw, MATTER_OPTIONS);
  const data = parsed.data;
  if (data !== void 0 && data !== null && (typeof data !== "object" || Array.isArray(data))) {
    throw new Error(`frontmatter is not a mapping \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
  }
  return { data: data ?? {}, content: parsed.content ?? "" };
}
function yamlFragmentParses(text3) {
  try {
    yaml.safeLoad(text3, { schema: yaml.FAILSAFE_SCHEMA });
    return true;
  } catch {
    return false;
  }
}
var import_gray_matter, import_js_yaml, yaml, refuseEngine, MATTER_OPTIONS, FENCE_REFUSAL, CR_REFUSAL, UNPRINTABLE, isFenceLine, CARD_LINE, TEXT_START, DISPLACED_REFUSAL, STRAY_REFUSAL, LOST_REFUSAL, UNOPENED_REFUSAL, CARD_LINE_IN, UNTYPED_OPTIONS;
var init_gray_matter_nocache = __esm({
  "src/lib/gray-matter-nocache.ts"() {
    import_gray_matter = __toESM(require_gray_matter(), 1);
    init_trdd_fields();
    import_js_yaml = __toESM(require_js_yaml2(), 1);
    yaml = import_js_yaml.default;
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
    CR_REFUSAL = "the header has bare CR line ends";
    UNPRINTABLE = /[\p{Cc}\p{Cf}]/gu;
    isFenceLine = (line) => line !== void 0 && line.replace(/^\uFEFF/, "").trimEnd() === "---";
    CARD_LINE = new RegExp(`^["']?(?:${[...TRDD_FIELDS, ...UNDECIDED_FIELDS].join("|")}|approval-[a-z-]+)["']?\\s*:`);
    TEXT_START = /^(?:#{1,6}\s| {0,3}(?:`{3}|~{3}))/;
    DISPLACED_REFUSAL = "the header does not start on line 1";
    STRAY_REFUSAL = "the header is closed above some of its fields";
    LOST_REFUSAL = "the header has no closing --- right below its last field";
    UNOPENED_REFUSAL = "the header has no opening --- right above its first field";
    CARD_LINE_IN = new RegExp(CARD_LINE.source, "m");
    UNTYPED_OPTIONS = {
      // `as object`: gray-matter's types want an object back; a non-mapping result is caught by the caller above.
      engines: { ...MATTER_OPTIONS.engines, yaml: (block) => yaml.safeLoad(block, { schema: yaml.FAILSAFE_SCHEMA }) }
    };
  }
});

// src/lib/pillar/fence-mask.ts
function sectionFenceMask(lines) {
  const { mask, openAt } = scanFences(lines);
  return openAt < 0 ? mask : mask.fill(false, openAt + 1);
}
function scanFences(lines) {
  const mask = [];
  let open2 = null;
  for (const l of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l);
    if (open2 === null) {
      if (m && !(m[1][0] === "`" && m[2].includes("`"))) open2 = { ch: m[1][0], len: m[1].length, at: mask.length };
      mask.push(open2 !== null);
      continue;
    }
    mask.push(true);
    if (m && m[1][0] === open2.ch && m[1].length >= open2.len && m[2].trim() === "") open2 = null;
  }
  return { mask, openAt: open2 === null ? -1 : open2.at };
}
var init_fence_mask = __esm({
  "src/lib/pillar/fence-mask.ts"() {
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
  FIELD_KEY_GRAMMAR: () => FIELD_KEY_GRAMMAR,
  NPT_GATED_COLUMNS: () => NPT_GATED_COLUMNS,
  ONE_LINE_REFUSED: () => ONE_LINE_REFUSED,
  SHIPPED: () => SHIPPED,
  TERMINAL_DONE: () => TERMINAL_DONE,
  TIER_TO_REQUIREMENT: () => TIER_TO_REQUIREMENT,
  TRDD_IDENTITY_FORMS: () => TRDD_IDENTITY_FORMS,
  TRDD_STATUSES: () => TRDD_STATUSES,
  V1_STATUS_TO_COLUMN: () => V1_STATUS_TO_COLUMN,
  VALID_COLUMNS: () => VALID_COLUMNS,
  WORKING_COLUMNS: () => WORKING_COLUMNS,
  addsUnsafeText: () => addsUnsafeText,
  bareId: () => bareId,
  blockedWithoutBlockerViolation: () => blockedWithoutBlockerViolation,
  bodyClaimVerdict: () => bodyClaimVerdict,
  decisionBlockerViolation: () => decisionBlockerViolation,
  defaultColumnForMissing: () => defaultColumnForMissing,
  expectedZone: () => expectedZone,
  findUnsafeText: () => findUnsafeText,
  formatTrddIdentity: () => formatTrddIdentity,
  frontmatterDay: () => frontmatterDay,
  isArchivedUndelivered: () => isArchivedUndelivered,
  isDecisionBlocker: () => isDecisionBlocker,
  isDefinitiveCard: () => isDefinitiveCard,
  isFlockChildOpen: () => isFlockChildOpen,
  isPipelineStateValue: () => isPipelineStateValue,
  isRecordedSuccessor: () => isRecordedSuccessor,
  parseDecisionBlocker: () => parseDecisionBlocker,
  parseSupersededById: () => parseSupersededById,
  parseTrddIdentity: () => parseTrddIdentity,
  refValues: () => refValues,
  splitFlowList: () => splitFlowList,
  statusForZone: () => statusForZone,
  supersededByFlowList: () => supersededByFlowList,
  supersededByListRefusal: () => supersededByListRefusal,
  unquoteRef: () => unquoteRef,
  writtenId: () => writtenId,
  writtenIdList: () => writtenIdList
});
function isFlockChildOpen(column) {
  return !TERMINAL_DONE.has(column);
}
function isRecordedSuccessor(parentId, childId, parentSupersededBy, childSupersedes) {
  return parentSupersededBy.includes(childId) || childSupersedes.includes(parentId);
}
function isDefinitiveCard(column, zone) {
  return DEFINITIVE_COLUMNS.has(column) || zone === "archived";
}
function isArchivedUndelivered(card) {
  return card.zone === "archived" && !SHIPPED.has(card.column);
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
function writtenIdList(value) {
  const entries2 = splitFlowList(value);
  return entries2.length > 0 && entries2.every((entry2) => TRDD_ID.test(entry2)) ? `[${entries2.map(writtenId).join(", ")}]` : value;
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
  for (const entry2 of splitFlowList(raw)) {
    if (!isDecisionBlocker(entry2)) continue;
    const who = parseDecisionBlocker(entry2)?.who ?? "";
    if (who === "") {
      return `"${field}" carries a MALFORMED decision ref (${JSON.stringify(entry2)}) \u2014 no text after the colon, so it names nobody. Write \`decision:<who>\` (who owes the decision). A decision never auto-clears, so a malformed one leaves the card blocked forever`;
    }
  }
  return null;
}
function blockedWithoutBlockerViolation(column, blockedByRaw) {
  if (column !== "blocked" || splitFlowList(blockedByRaw).length > 0) return null;
  return '"blocked-by" would be empty while column is "blocked" \u2014 a blocked card must name its blocker. To unblock it, use `trddgrep move <id> <col> --clear-blocker`, which clears blocked-by and moves the card out of blocked in one transition';
}
function addsUnsafeText(prev, next) {
  const refusedIn = (text3) => text3.replace(/\r\n/g, "\n").match(DOCUMENT_REFUSED) ?? [];
  if (prev.includes("\n") && !prev.includes("\r\n") && next.includes("\r\n")) return "a line break";
  const left = /* @__PURE__ */ new Map();
  for (const c of refusedIn(prev)) left.set(c, (left.get(c) ?? 0) + 1);
  for (const c of refusedIn(next)) {
    const n = (left.get(c) ?? 0) - 1;
    if (n < 0) return findUnsafeText(c);
    left.set(c, n);
  }
  return null;
}
function findUnsafeText(value, opts = {}) {
  for (const ch of value) {
    if (ch === "	" && opts.allowTab) continue;
    if (HIDDEN.test(ch)) return "a hidden or direction-changing character";
    if (!ONE_LINE_REFUSED.test(ch)) continue;
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 10 || cp === 13) return "a line break";
    if (cp === 8232 || cp === 8233) return "a line separator";
    if (cp === 9) return "a tab";
    if (cp >= 55296 && cp <= 57343) return "a lone surrogate";
    if (cp === 65534 || cp === 65535) return "a non-character";
    return "a control character";
  }
  return null;
}
function parseSupersededById(raw) {
  const id = raw.trim();
  const unsafe = findUnsafeText(id);
  if (unsafe) return { ok: false, reason: `refusing superseded-by: it holds ${unsafe}; it must be one 8-character id on one line` };
  if (!/^[A-Za-z0-9]{8}$/.test(id)) {
    return { ok: false, reason: "refusing superseded-by: it is not an id (one 8-character id of letters and digits; no TRDD- prefix, no list, no brackets)" };
  }
  return { ok: true, id: id.toUpperCase() };
}
function supersededByListRefusal(raw) {
  const text3 = raw.trim();
  const opens = text3.startsWith("[");
  if (opens !== text3.endsWith("]")) return "refusing superseded-by: the brackets are not balanced";
  const inner = (opens ? text3.slice(1, -1) : text3).trim();
  if (inner === "") return "refusing superseded-by: it is empty";
  for (const part of inner.split(",").map((p) => p.trim())) {
    const m = /^(TRDD-)?([A-Za-z0-9]{8})$/.exec(part);
    if (!m) return "refusing superseded-by: it is not an id list (8-character ids of letters and digits, each with an optional TRDD- prefix, comma separated, brackets optional)";
    if (!m[1] && (/^[0-9]+$/.test(m[2]) || /^[0-9]+[Ee][0-9]+$/.test(m[2]))) {
      return "refusing superseded-by: a bare all-digit id would be read as a number; write it with the TRDD- prefix";
    }
  }
  return null;
}
function supersededByFlowList(id) {
  return /^[0-9]+$/.test(id) || /^[0-9]+E[0-9]+$/.test(id) ? `["${id}"]` : `[${id}]`;
}
var V1_STATUS_TO_COLUMN, TERMINAL_DONE, COMPLETION_CLAIMING_COLUMNS, NPT_GATED_COLUMNS, DEFINITIVE_COLUMNS, SHIPPED, BRACKET_COLUMNS, VALID_COLUMNS, WORKING_COLUMNS, AUTHORITY_RANK, TIER_TO_REQUIREMENT, TRDD_STATUSES, ZONE_TO_STATUS, MAIN_AGENT_IDENTITY, AGENT_IDENTITY, TRDD_IDENTITY_FORMS, DECISION_BLOCKER_PREFIX, TRDD_ID, bareId, writtenId, ONE_LINE_REFUSED, HIDDEN_CLASS, HIDDEN, DOCUMENT_REFUSED, FIELD_KEY_GRAMMAR;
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
    NPT_GATED_COLUMNS = [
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
      "live_auditing"
    ];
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
    TRDD_ID = /^\s*(?:TRDD-)?([A-Z0-9]{8})\s*$/i;
    bareId = (text3) => TRDD_ID.exec(text3)?.[1].toUpperCase() ?? text3;
    writtenId = (text3) => TRDD_ID.test(text3) ? `TRDD-${bareId(text3)}` : text3;
    ONE_LINE_REFUSED = /[\u0000-\u001F\u007F-\u009F\u{2028}\u{2029}\u{FFFE}\u{FFFF}\uD800-\uDFFF]/u;
    HIDDEN_CLASS = String.raw`\u{AD}\u{34F}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180E}\u{200B}\u{202A}-\u{202E}\u{2060}-\u{206F}\u{3164}\u{FEFF}\u{FFA0}\u{FFF9}-\u{FFFB}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}`;
    HIDDEN = new RegExp(`[${HIDDEN_CLASS}]`, "u");
    DOCUMENT_REFUSED = new RegExp(String.raw`[\u{0}-\u{8}\u{B}-\u{1F}\u{7F}-\u{9F}\u{2028}\u{2029}\u{FFFE}\u{FFFF}\u{D800}-\u{DFFF}` + `${HIDDEN_CLASS}]`, "gu");
    FIELD_KEY_GRAMMAR = /^[A-Za-z][A-Za-z0-9_-]*$/;
  }
});

// src/lib/trdd-body.ts
function bodyStartIndex(lines) {
  if (lines[0]?.trimEnd() !== "---") return 0;
  const close = lines.findIndex((l, i) => i > 0 && l.trimEnd() === "---");
  return close === -1 ? null : close + 1;
}
function fencedLines(lines, start) {
  const fenced = lines.map(() => false);
  let open2 = null;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (open2 === null) {
      const m = line.match(/^\s*(`{3,}|~{3,})/);
      if (m) {
        open2 = { marker: m[1].charAt(0), length: m[1].length };
        fenced[i] = true;
      }
      continue;
    }
    fenced[i] = true;
    const close = line.match(/^\s*(`{3,}|~{3,})\s*$/);
    if (close && close[1].charAt(0) === open2.marker && close[1].length >= open2.length) open2 = null;
  }
  return fenced;
}
function bodyStateClaimLines(lines) {
  const start = bodyStartIndex(lines);
  if (start === null) return [];
  const fenced = fencedLines(lines, start);
  const claims = [];
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (fenced[i] || /^\s*>/.test(line)) continue;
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
  const fenced = fencedLines(lines, start);
  const boxes = [];
  for (let i = start; i < lines.length; i++) {
    if (fenced[i]) continue;
    const line = lines[i];
    const m = line.match(/^(\s*[-*]\s\[)([ xX~])(\].*)$/);
    if (!m) continue;
    boxes.push({ index: i, mark: m[2], prefix: m[1], suffix: m[3] });
  }
  return boxes;
}
function hasAcceptanceHeading(body) {
  const lines = body.split("\n");
  const start = bodyStartIndex(lines);
  if (start === null) return false;
  const fenced = fencedLines(lines, start);
  return lines.some(
    (line, index) => index >= start && !fenced[index] && /^ {0,3}##[ \t]+Acceptance(?:[ \t]+#+)?[ \t]*\r?$/i.test(line)
  );
}
function countAcceptanceBoxes(body) {
  const boxes = acceptanceBoxes(body.split("\n"));
  return { total: boxes.length, open: boxes.filter((b) => b.mark === " ").length };
}
var OBSOLETE_BOX_FORM;
var init_trdd_body = __esm({
  "src/lib/trdd-body.ts"() {
    OBSOLETE_BOX_FORM = "`- [~] ~~<text>~~ <reason>`";
  }
});

// src/lib/pillar/self-name.ts
var self_name_exports = {};
__export(self_name_exports, {
  runningCopyLines: () => runningCopyLines,
  shellWord: () => shellWord,
  toolCommand: () => toolCommand
});
import fs2 from "fs";
import path6 from "path";
function shellWord(s) {
  return /^[A-Za-z0-9_@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`;
}
function toolCommand(name, argv1 = process.argv[1]) {
  if (!argv1) return name;
  const abs = path6.resolve(argv1);
  const dir = path6.dirname(abs);
  const here = path6.basename(abs);
  const candidates = [];
  if (here === `${name}.mjs`) candidates.push(abs);
  candidates.push(path6.join(dir, `${name}.mjs`), path6.join(dir, name));
  for (const cand of candidates) {
    try {
      if (fs2.statSync(cand).isFile()) return shellWord(path6.normalize(cand));
    } catch {
    }
  }
  return name;
}
function runsThisCopy(hit, name, bundle) {
  const launcher = path6.join(path6.dirname(bundle), "..", name);
  const real = fs2.realpathSync(hit);
  if ([bundle, launcher, `${launcher}.mjs`].some((own) => fs2.existsSync(own) && fs2.realpathSync(own) === real)) return true;
  if (fs2.statSync(real).size > 65536) return false;
  const text3 = fs2.readFileSync(real, "utf8");
  return text3.includes(launcher) || text3.includes(shellWord(launcher));
}
function runningCopyLines(name, argv1 = process.argv[1], searched = process.env.PATH ?? "") {
  if (!argv1) return [];
  const bundle = path6.resolve(argv1);
  const lines = [`binary=${bundle}`];
  for (const dir of searched.split(path6.delimiter)) {
    const hit = path6.join(dir || ".", name);
    try {
      fs2.accessSync(hit, fs2.constants.X_OK);
      if (!fs2.statSync(hit).isFile()) continue;
      if (!runsThisCopy(hit, name, bundle)) lines.push(`shadowed-by=${hit}`);
      break;
    } catch {
    }
  }
  return lines;
}
var init_self_name = __esm({
  "src/lib/pillar/self-name.ts"() {
  }
});

// src/lib/pillar/trdd-candidate.ts
function archivedWriteRefusal(zone, what) {
  return zone === "archived" ? `refusing ${what}: the card is in design/archived/ \u2014 archived cards are immutable, definitive history (TRDD-MQE5D28T D8); nothing may change one, not even \`updated:\` or the Approval log` : null;
}
function finishedWriteRefusal(column, zone, what, fromBody = false) {
  const finished = zone === null ? DEFINITIVE_COLUMNS.has(column) : isDefinitiveCard(column, zone);
  if (!finished) return null;
  const where = fromBody ? `the header has no column, and a finished \`column: ${column}\` line sits elsewhere in the file` : `column: ${column}`;
  return `refusing ${what}: the card is finished (${where}) \u2014 new work needs a new card (or reopen this one with \`${toolCommand("trddgrep")} move <id> <column>\`)`;
}
function bareValue(raw) {
  return raw.replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
}
function opensHeader(firstLine) {
  return firstLine?.replace(/^\uFEFF/, "").trimEnd() === "---";
}
function finishedColumnsIn(text3, zone) {
  const lines = text3.split(/\r\n|\r|\n/);
  const columnLine = /^\s*["']?column["']?\s*:(.*)$/;
  const clean = (raw) => bareValue(raw.replace(/^\s*([!&]\S*(\s+|$))+/, "")).replace(/^["']|["']$/g, "").trim();
  const values = [];
  lines.forEach((l, i) => {
    const m = columnLine.exec(l);
    if (!m) return;
    const value = clean(m[1] ?? "");
    const later = lines.slice(i + 1).find((n) => n.trim() !== "" && !n.trim().startsWith("#"));
    values.push(value === "" || /^[|>][-+0-9]*$/.test(value) ? clean(later ?? "") : value);
  });
  return values.filter((v) => finishedWriteRefusal(v, zone, "") !== null);
}
function repairableHeaderEnd(lines) {
  const end = lines.findIndex((l, i) => i > 0 && l.startsWith("---"));
  return end > 0 && !lines.slice(1, end).some((l) => l.startsWith("# ")) ? end : -1;
}
function finishedRepairable(text3, zone) {
  return zone !== "archived" && opensHeader(text3.split(/\r\n|\r|\n/)[0] ?? "") && repairableHeaderEnd(text3.split("\n")) > 0;
}
function columnSetRefusal() {
  return `refusing to set \`column:\` directly \u2014 a column change is half of a transition, and writing it without the zone \`git mv\` is how a card ends terminal in the OPEN zone. Use \`${toolCommand("trddgrep")} move <id> <column>\``;
}
function restorableColumn(value) {
  const column = String(value ?? "").trim();
  return ["blocked", "failed", "superseded", "cancelled"].includes(column) ? "" : column;
}
function recordOnlyRefusal(field) {
  if (field === "pre-block-column" || field === "pre-fail-column") {
    return `${field}: is written only by the move verb, never by a generic field write`;
  }
  const only = `${field}: is written only by the create/approve code paths, never by a generic field write`;
  return field === "mandated-by" ? `${only}. To lower a false one: \`${toolCommand("trddgrep")} set <id> mandated-by <lower title> --approver <who> --reason <why>\`` : only;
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
  const rows = lines.flatMap((l) => l.split("\n"));
  if ((rows[0] ?? "").trim() !== "---") return null;
  const fm = {};
  for (let i = 1; i < rows.length; i++) {
    const line = (rows[i] ?? "").replace(/\r$/, "");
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
  for (const name of unknownFields(Object.keys(fm))) {
    bad.push(unknownFieldRefusal(name));
  }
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
    // A header that could not be read before (`prev` null) hides which fields it held already, so its repair is not refused for one of
    // them; lint names it once the header reads.
    ...validateTrddCandidate(next, zone).filter((v) => !before.has(v) && !(prev === null && isUnknownFieldRefusal(v))),
    ...protectedFieldViolations(prev, next, opts)
  ];
}
var TRDD_ID_REFUSAL, WRITE_ONCE_FIELDS, RECORD_ONLY_FIELDS, ISO_OFFSET_RE, ID_RE;
var init_trdd_candidate = __esm({
  "src/lib/pillar/trdd-candidate.ts"() {
    init_trdd_vocabulary();
    init_trdd_fields();
    init_trdd_body();
    init_kinds();
    init_self_name();
    TRDD_ID_REFUSAL = "refusing the write: trdd-id is written once, when the card is created";
    WRITE_ONCE_FIELDS = ["created-by", "created"];
    RECORD_ONLY_FIELDS = ["approval-judge", "approval-datetime", "mandate", "mandated-by", "verdict-token", "approval-token", "mandate-token", "pre-block-column", "pre-fail-column"];
    ISO_OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/;
    ID_RE = /^[A-Z0-9]{8}$/;
  }
});

// src/lib/pillar/prrd-meta.ts
var init_prrd_meta = __esm({
  "src/lib/pillar/prrd-meta.ts"() {
    init_kinds();
    init_trdd_candidate();
  }
});

// src/lib/pillar/store.ts
import fs3 from "fs";
import path7 from "path";
function assertCorpusRoot(root, kind) {
  let st;
  try {
    st = fs3.statSync(root);
  } catch (err) {
    const code = err?.code;
    throw classedError(
      code === "ENOENT" ? "NOT-FOUND" : "FAILED",
      code === "ENOENT" ? `no ${kind.label} corpus at ${root} \u2014 wrong working directory, or pass --design-dir` : `cannot stat ${kind.label} corpus ${root}: ${err.message}`
    );
  }
  if (!st.isDirectory()) throw classedError("NOT-FOUND", `${kind.label} corpus path is not a directory: ${root}`);
}
function listDocuments(root, kind, zone) {
  const dir = zone ? path7.join(root, zone) : root;
  if (kind.subfolders) return readSubfolders(root, kind, zone).files;
  return entriesOf(dir, kind, () => fs3.readdirSync(dir)).filter((n) => kind.isDocument(n)).sort().map((n) => path7.join(dir, n));
}
function entriesOf(dir, kind, read) {
  try {
    return read();
  } catch (err) {
    if (err?.code === "ENOENT") return [];
    throw new Error(`cannot read ${kind.label} zone ${dir}: ${err.message}`);
  }
}
function readSubfolders(root, kind, zone) {
  const top = zone ? path7.join(root, zone) : root;
  const files = [];
  const linked = [];
  const read = (dir) => {
    for (const entry2 of entriesOf(dir, kind, () => fs3.readdirSync(dir, { withFileTypes: true }))) {
      const at = path7.join(dir, entry2.name);
      const isLink = entry2.isSymbolicLink();
      if (entry2.isDirectory() || isLink && fs3.statSync(at, { throwIfNoEntry: false })?.isDirectory()) {
        if (kind.zones.includes(path7.relative(root, at))) continue;
        if (isLink) linked.push(at);
        else read(at);
      } else if (kind.isDocument(entry2.name)) {
        files.push(at);
      }
    }
  };
  read(top);
  return { files: files.sort(), linked: linked.sort() };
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
var init_store = __esm({
  "src/lib/pillar/store.ts"() {
    init_gray_matter_nocache();
    init_fence_mask();
    init_finish();
    init_prrd_meta();
  }
});

// src/lib/trdd-dependencies.ts
function parseDependency(raw) {
  const s = raw.trim();
  const own = TRDD_RE.exec(s);
  if (own) return { kind: "trdd", id: own[1].toUpperCase(), text: `TRDD-${own[1].toUpperCase()}` };
  const other = OTHER_RE.exec(s);
  if (other) return { kind: "other-project", project: other[1], id: other[2].toUpperCase(), text: `${other[1]}:TRDD-${other[2].toUpperCase()}` };
  if (!PROJECT_RE.test(s) || /^TRDD-/i.test(s) || /^[A-Z0-9]{8}$/.test(s)) return null;
  return { kind: "project", project: s, text: s };
}
function dependencyList(value) {
  const deps = /* @__PURE__ */ new Map();
  const bad = [];
  for (const raw of typeof value === "string" ? splitFlowList(value) : refValues(value)) {
    const dep = parseDependency(raw);
    if (dep) deps.set(dep.text, dep);
    else bad.push(raw);
  }
  return { deps: [...deps.values()], bad };
}
function declaresDependencies(fm) {
  return fm !== void 0 && "depends-on" in fm;
}
function openDependencies(deps, columnOf) {
  return deps.filter((dep) => dep.kind === "project" || !SHIPPED.has(columnOf(dep) ?? ""));
}
function dependenciesFromBlockedBy(value, exists) {
  const deps = /* @__PURE__ */ new Map();
  const stuck = [];
  for (const raw of typeof value === "string" ? splitFlowList(value) : refValues(value)) {
    const dep = parseDependency(/^[A-Z0-9]{8}$/i.test(raw) && exists(raw.toUpperCase()) ? `TRDD-${raw}` : raw);
    if (!dep || dep.kind === "project" || dep.kind === "trdd" && !exists(dep.id)) stuck.push(raw);
    else deps.set(dep.text, dep);
  }
  return { deps: [...deps.values()], stuck };
}
function dependencyEdits(card, open2) {
  const edits = [["blocked-by", dependencyValue(open2)]];
  if (card.zone !== "tasks") return { edits, moved: null };
  if (open2.length > 0) {
    if (card.column === "blocked" || card.column === "failed" || DEFINITIVE_COLUMNS.has(card.column)) return { edits, moved: null };
    edits.push(["column", "blocked"], ["pre-block-column", card.column || "backburner"]);
    return { edits, moved: { from: card.column, to: "blocked" } };
  }
  if (card.column !== "blocked") return { edits, moved: null };
  const to = card.restore || "backburner";
  edits.push(["column", to], ["pre-block-column", null]);
  return { edits, moved: { from: "blocked", to } };
}
function blockedByWriteRefusal(run2) {
  return `refusing to write \`blocked-by:\` by hand \u2014 it is the part of \`depends-on:\` that is not completed yet, and the tool computes it. Name what this TRDD depends on with \`${run2} set <id> depends-on "[TRDD-<id>]"\``;
}
function dependsOnEditRefusal(run2) {
  return `refusing to edit \`depends-on:\` as text \u2014 \`blocked-by:\` and the column follow from it. Use \`${run2} set <id> depends-on "[TRDD-<id>]"\``;
}
var TRDD_RE, OTHER_RE, PROJECT_RE, DEPENDENCY_FORMS, dependencyValue, idList;
var init_trdd_dependencies = __esm({
  "src/lib/trdd-dependencies.ts"() {
    init_trdd_vocabulary();
    TRDD_RE = /^TRDD-([A-Z0-9]{8})$/i;
    OTHER_RE = /^([A-Za-z0-9][A-Za-z0-9._-]*):TRDD-([A-Z0-9]{8})$/i;
    PROJECT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
    DEPENDENCY_FORMS = "`TRDD-<id>`, `<project-id>:TRDD-<id>` or `<project-id>`";
    dependencyValue = (deps) => `[${deps.map((d) => d.text).join(", ")}]`;
    idList = (ids) => `[${[...new Set(ids)].map((id) => `TRDD-${id}`).join(", ")}]`;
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
  if (Number.isNaN(d.getTime())) return false;
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (!ymd) return true;
  const year = Number(ymd[1]);
  const month = Number(ymd[2]);
  const day = Number(ymd[3]);
  const cal = /* @__PURE__ */ new Date(0);
  cal.setUTCFullYear(year, month - 1, day);
  return cal.getUTCFullYear() === year && cal.getUTCMonth() === month - 1 && cal.getUTCDate() === day;
}
function updatedValueRefusal(raw) {
  if (!isIsoDate(raw)) return `"updated" value "${raw}" does not parse as an ISO-8601 date`;
  return new Date(raw).getTime() > Date.now() ? `"updated" value "${raw}" is in the future \u2014 never type a timestamp, read the clock` : null;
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
  if ("trdd-id" in fields) return { ok: false, error: TRDD_ID_REFUSAL };
  if ("depends-on" in fields) return { ok: false, error: dependsOnEditRefusal(toolCommand("trddgrep")) };
  if ("blocked-by" in fields) return { ok: false, error: blockedByWriteRefusal(toolCommand("trddgrep")) };
  const foreign = unknownFields(Object.keys(fields));
  if (foreign.length) return { ok: false, error: foreign.map(unknownFieldRefusal).join("; ") };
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
  const columnChanged2 = resultColumn !== currentColumn;
  if (columnChanged2) {
    const wantZone = expectedZone(resultColumn, merged);
    if (wantZone && wantZone !== zone) {
      return {
        ok: false,
        error: `"column" value "${resultColumn}" belongs in design/${wantZone}/, but this TRDD is in design/${zone}/ \u2014 edit does not move folders; use the promote/refuse/archive verb for that transition`
      };
    }
  }
  const resultAllBlockers = [...refsFromCurrentValue(current["blocked-by"]), ...decisionRefsFromCurrentValue(current["blocked-by"])];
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
    const future = field === "updated" ? updatedValueRefusal(raw) : null;
    if (future) return { ok: false, error: future };
  }
  return { ok: true };
}
var REF_FIELDS, DATE_FIELDS, FROZEN_ALLOWED_FIELDS;
var init_trdd_edit_guard = __esm({
  "src/lib/trdd-edit-guard.ts"() {
    init_trdd_vocabulary();
    init_self_name();
    init_trdd_dependencies();
    init_trdd_fields();
    init_trdd_candidate();
    REF_FIELDS = ["npt", "eht", "parent-trdd", "supersedes", "superseded-by"];
    DATE_FIELDS = ["created", "updated", "approval-datetime"];
    FROZEN_ALLOWED_FIELDS = /* @__PURE__ */ new Set(["updated", "superseded-by"]);
  }
});

// src/lib/column-transitions.json
var column_transitions_default;
var init_column_transitions = __esm({
  "src/lib/column-transitions.json"() {
    column_transitions_default = {
      order: ["planned", "backburner", "approval", "design", "design_ai_review", "design_human_review", "todo", "verify_assumptions", "plan", "dispatch", "dev", "testing", "ai_review", "human_review", "complete"],
      after_complete: {
        publish: ["publish", "published"],
        deploy: ["deploy", "live", "live_auditing"]
      },
      optional: {
        planned: true,
        backburner: { field: "approved", equals: "true" },
        approval: { field: "approved", equals: "true" },
        design_human_review: { field: "min-approval-requirement", equals: "none" },
        human_review: { field: "review-requirements", lacks: "human-review" },
        live_auditing: true
      },
      from_any: ["blocked", "failed", "superseded", "cancelled"],
      return_to: { blocked: "pre-block-column", failed: "pre-fail-column" },
      missing_record: "backburner",
      aliases: { completed: "complete" }
    };
  }
});

// src/lib/column-order.ts
function isOptional(column, fields) {
  const rule = column_transitions_default.optional[column];
  if (rule === void 0 || rule === true) return rule === true;
  const value = fields[rule.field];
  if (rule.equals !== void 0) return text(value) === rule.equals;
  return !(Array.isArray(value) ? value : [value]).some((item) => text(item) === rule.lacks);
}
function orderBreach(from, to, fields) {
  const target = plain(to);
  const goal = EVERY_COLUMN.indexOf(target);
  if (goal < 0) return null;
  if (from === "refused") return { why: "it was refused and is not approved yet", instead: "Propose it again first by a move to 'proposal'", log: "It was refused, not approved" };
  if (from === "proposal") {
    if (target === column_transitions_default.order[0]) return null;
    return { why: "it is a proposal and not approved yet", instead: `Approve it first by a move to '${column_transitions_default.order[0]}'`, log: "It was a proposal, not approved" };
  }
  const recordField = entry(column_transitions_default.return_to, from);
  const held = plain(recordField ? restorableColumn(fields[recordField]) : from);
  const known = EVERY_COLUMN.includes(held);
  const start = known ? held : column_transitions_default.missing_record;
  const at = EVERY_COLUMN.indexOf(start);
  if (goal <= at) return null;
  if (recordField || !known) {
    const last = known ? `'${start}' is the last column it held before '${from}'` : recordField ? `no column that it held before '${from}' is recorded` : `'${from}' has no place in the order of the columns`;
    return { why: last, instead: `Move it to '${start}' first, and go on from there`, log: `Went past '${start}': ${last}` };
  }
  const via = text(fields["release-via"]) || "none";
  const path17 = [...column_transitions_default.order, ...entry(column_transitions_default.after_complete, via) ?? []];
  if (!path17.includes(target)) {
    const off = `'${to}' is not on its way, because release-via is ${via}`;
    return { why: off, instead: "Set release-via first if it is wrong", log: `Left its way: ${off}` };
  }
  const skipped = path17.filter((column) => {
    const place = EVERY_COLUMN.indexOf(column);
    return place > at && place < goal && !isOptional(column, fields);
  });
  if (skipped.length === 0) return null;
  const names = skipped.join(", ");
  return { why: `it would skip ${names}`, instead: `Move it to '${skipped[0]}' first, and go on from there`, log: `Skipped ${names}` };
}
var text, entry, plain, EVERY_COLUMN;
var init_column_order = __esm({
  "src/lib/column-order.ts"() {
    init_column_transitions();
    init_trdd_candidate();
    text = (value) => String(value ?? "").trim();
    entry = (table, name) => Object.hasOwn(table, name) ? table[name] : void 0;
    plain = (column) => entry(column_transitions_default.aliases, column) ?? column;
    EVERY_COLUMN = [...column_transitions_default.order, ...column_transitions_default.after_complete.publish, ...column_transitions_default.after_complete.deploy];
  }
});

// src/lib/trdd-key-phrases.ts
function phraseEntries(value) {
  return [...new Set(typeof value === "string" ? splitFlowList(value) : refValues(value))];
}
function keyPhrases(value) {
  return phraseEntries(value).filter((p) => PHRASE_RE.test(p));
}
function keyPhraseRefusal(value) {
  const bad = malformedPhrases(value);
  if (bad.length === 0) return null;
  return `${bad.map((b) => JSON.stringify(b)).join(", ")} is no key phrase: one precise subject in lower-case words joined by hyphens, such as frontend-testing`;
}
var PHRASE_RE, malformedPhrases, keyPhrasesValue;
var init_trdd_key_phrases = __esm({
  "src/lib/trdd-key-phrases.ts"() {
    init_trdd_vocabulary();
    PHRASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    malformedPhrases = (value) => phraseEntries(value).filter((p) => !PHRASE_RE.test(p));
    keyPhrasesValue = (value) => `[${keyPhrases(value).join(", ")}]`;
  }
});

// src/lib/json-io.ts
import { existsSync } from "fs";
import { readFile, rename, mkdir, rm, open, readdir, unlink, stat, utimes } from "fs/promises";
import { AsyncLocalStorage } from "async_hooks";
import { randomBytes } from "crypto";
import { join, basename, dirname } from "path";
async function readJson(path17) {
  if (!existsSync(path17)) return { ok: false, reason: "missing" };
  let parsed;
  try {
    parsed = JSON.parse(await readFile(path17, "utf-8"));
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
function holdsJsonLock(test) {
  return [...heldLocks.getStore() ?? []].some(test);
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
      const alive = setInterval(() => {
        const now = /* @__PURE__ */ new Date();
        utimes(lockDir, now, now).catch(() => {
        });
      }, staleMs / 4);
      alive.unref();
      return async () => {
        clearInterval(alive);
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
  const held = heldLocks.getStore();
  if (held?.has(filePath)) return fn();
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
      const nextHeld = new Set(held ?? []);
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
async function writeTemp(target, raw) {
  for (; ; ) {
    const tmp = `${target}.tmp-${randomBytes(8).toString("hex")}`;
    let fh;
    try {
      fh = await open(tmp, "wx", 384);
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
      continue;
    }
    try {
      try {
        await fh.writeFile(raw, "utf-8");
        await fh.sync();
      } finally {
        await fh.close();
      }
    } catch (err) {
      await unlink(tmp).catch(() => {
      });
      throw err;
    }
    return tmp;
  }
}
function parseOrRefuse(path17, raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new UnreadableTargetError(path17, err instanceof Error ? err.message : String(err));
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new UnreadableTargetError(
      path17,
      `parses as ${Array.isArray(parsed) ? "an array" : parsed === null ? "null" : typeof parsed}, not a JSON object`
    );
  }
  return parsed;
}
async function keepBackup(path17, raw) {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "").replace("T", "_").slice(0, 17);
  const backup = `${path17}.aim-bak-${stamp}-${process.pid}-${String(++_atomicWriteCounter).padStart(6, "0")}`;
  try {
    const tmp = await writeTemp(backup, raw);
    await rename(tmp, backup).catch(async (err) => {
      await unlink(tmp).catch(() => {
      });
      throw err;
    });
    const dir = dirname(path17), prefix = `${basename(path17)}.aim-bak-`;
    const aged = [];
    for (const file of (await readdir(dir)).filter((f) => f.startsWith(prefix))) {
      try {
        aged.push({ file, stamp: file.slice(prefix.length).replace(/-\d+-\d+(\.tmp(-[0-9a-f]+)?)?$/, ""), mtimeMs: (await stat(join(dir, file))).mtimeMs });
      } catch {
      }
    }
    aged.sort((a, b) => (a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : a.mtimeMs - b.mtimeMs) || (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
    for (const { file } of aged.slice(0, Math.max(0, aged.length - BACKUP_KEEP))) {
      try {
        await unlink(join(dir, file));
      } catch {
      }
    }
    return backup;
  } catch {
    return null;
  }
}
async function updateJson(path17, mutator, opts = {}) {
  const maxRetries = Math.max(0, opts.retries ?? 3);
  let readFailures = 0;
  let staleFailures = 0;
  let attempt = 0;
  return withJsonLock(path17, async () => {
    for (; ; ) {
      attempt++;
      let rawBefore = null;
      try {
        rawBefore = await readFile(path17, "utf-8");
      } catch (err) {
        if (err?.code !== "ENOENT") throw err;
        if (!opts.createIfMissing) {
          throw new Error(`${path17} does not exist (pass { createIfMissing: true } to allow creation)`);
        }
      }
      let baseData;
      try {
        baseData = rawBefore === null ? {} : parseOrRefuse(path17, rawBefore);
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
          `updateJson(${path17}): the mutator RETURNED a value. It must MUTATE the object it is given and return nothing \u2014 a returned object is silently discarded, and rebuilding one is the minimal-object shape that wipes configs.`
        );
      }
      const serialized = JSON.stringify(data, null, 2) + "\n";
      if (rawBefore !== null && serialized === rawBefore) {
        return { changed: false, backupPath: null, attempts: attempt, auditOk: true };
      }
      if (!opts.allowKeyLoss && rawBefore !== null) {
        const lost = Object.keys(baseData).filter((k) => !(k in data));
        if (lost.length > 0) throw new KeyLossRefused(path17, lost);
      }
      const backupPath = rawBefore !== null ? await keepBackup(path17, rawBefore) : null;
      let tmp = null;
      try {
        tmp = await writeTemp(path17, serialized);
        const rawNow = await readFile(path17, "utf-8").catch(() => null);
        if (rawNow !== rawBefore) {
          await rm(tmp, { force: true });
          staleFailures++;
          if (staleFailures > maxRetries) throw new ConcurrentModificationError(path17, staleFailures);
          await new Promise((r) => setTimeout(r, 200 * staleFailures));
          continue;
        }
        await rename(tmp, path17);
      } catch (err) {
        if (tmp !== null) await rm(tmp, { force: true }).catch(() => {
        });
        throw err;
      }
      const after = await readJson(path17);
      const auditOk = after.ok && JSON.stringify(after.data) === JSON.stringify(data);
      if (!auditOk) {
        console.warn(
          `[json-io] POST-COMMIT AUDIT MISMATCH on ${path17} \u2014 the file does not match what we just wrote. NOT rolling back: the most likely cause is a non-participating writer (the claude CLI takes no lock of ours) whose change would be destroyed by a restore. Backup: ${backupPath ?? "(none)"}`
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
      constructor(path17, cause) {
        super(`${path17} exists but does not parse (${cause}); refusing to overwrite it \u2014 the state is UNKNOWN, not absent`);
        this.path = path17;
        this.cause = cause;
        this.name = "UnreadableTargetError";
      }
    };
    _atomicWriteCounter = 0;
    STALE_LOCK_MS = 6e4;
    LOCK_MAX_WAIT_MS = 9e4;
    LOCK_POLL_MS = 50;
    BACKUP_KEEP = 10;
    inProcessQueue = /* @__PURE__ */ new Map();
    heldLocks = new AsyncLocalStorage();
    ConcurrentModificationError = class extends Error {
      constructor(path17, attempts) {
        super(`${path17} kept changing underneath us across ${attempts} attempts \u2014 giving up rather than clobbering a writer we do not control`);
        this.path = path17;
        this.attempts = attempts;
        this.name = "ConcurrentModificationError";
      }
    };
    KeyLossRefused = class extends Error {
      constructor(path17, lost) {
        super(`refusing to write ${path17}: the mutation drops top-level keys ${JSON.stringify(lost)} \u2014 pass { allowKeyLoss: true } if that is genuinely intended`);
        this.path = path17;
        this.lost = lost;
        this.name = "KeyLossRefused";
      }
    };
  }
});

// src/lib/pillar/edit.ts
import fsSync from "fs";
import cryptoSync from "crypto";
import { basename as basename2, join as join2 } from "path";
function documentLockKey(corpusRoot, kind, id) {
  return join2(corpusRoot, `.${kind}-lock-${id}`);
}
function resolveExistingMode(st) {
  return st.isFile() ? st.mode & 4095 : 420;
}
function atomicWriteSync(filePath, content) {
  let mode = 420;
  try {
    mode = resolveExistingMode(fsSync.statSync(filePath));
  } catch {
  }
  let tmp = "";
  let fd = -1;
  let created = false;
  try {
    for (; ; ) {
      tmp = `${filePath}.tmp-${cryptoSync.randomBytes(8).toString("hex")}`;
      try {
        fd = fsSync.openSync(tmp, "wx", 384);
        created = true;
        break;
      } catch (err) {
        if (err.code !== "EEXIST") throw err;
      }
    }
    fsSync.writeFileSync(fd, content, "utf-8");
    fsSync.fchmodSync(fd, mode);
    fsSync.closeSync(fd);
    fd = -1;
    fsSync.renameSync(tmp, filePath);
  } catch (err) {
    if (fd !== -1) {
      try {
        fsSync.closeSync(fd);
      } catch {
      }
    }
    if (created) {
      try {
        fsSync.unlinkSync(tmp);
      } catch {
      }
    }
    throw err;
  }
}
var init_edit = __esm({
  "src/lib/pillar/edit.ts"() {
    init_json_io();
    init_finish();
  }
});

// src/lib/pillar/trdd-header-guard.ts
import path8 from "node:path";
import { isDeepStrictEqual } from "node:util";
function fences(lines) {
  if (!isFence(lines[0]?.replace(/^\uFEFF/, ""))) return { open: false, reader: -1, writer: -1 };
  return {
    open: true,
    reader: lines.findIndex((l, i) => i > 0 && l.startsWith("---")),
    writer: lines.findIndex((l, i) => i > 0 && isFence(l))
  };
}
function headerBodyStart(lines) {
  const f = fences(lines);
  if (!f.open) return 0;
  if (f.reader < 0 && f.writer < 0) throw new NoFrontmatterError("the opening `---` fence is never closed");
  return 1 + Math.max(f.reader, f.writer);
}
function headerOf(document, filePath) {
  const { above, stray, lost, lines } = mendHeader(document.split("\n"), filePath);
  const f = fences(lines);
  const rows = [];
  if (f.open) {
    for (let i = 1; i < (f.writer < 0 ? lines.length : f.writer); i++) {
      for (const text3 of lines[i].replace(/\r$/, "").split("\r")) rows.push({ text: text3, line: above + i + 1 });
    }
  }
  return { rows, diverged: above !== 0 || lost === "opening" || stray > 0 || f.open && f.reader !== f.writer, lost };
}
function typed(document, filePath) {
  try {
    return parseFrontmatter(document, filePath).data;
  } catch {
    return null;
  }
}
function typedOfLine(key, value, filePath) {
  const data = typed(`---
${key}: ${value}
---
`, filePath);
  return data === null ? UNREADABLE : data[key];
}
function looseLines(rows, key) {
  const re = new RegExp(`^([ \\t]*)(["']?${key}["']?[ \\t]*):(.*)$`);
  const out = [];
  for (const row of rows) {
    const m = re.exec(row.text);
    if (m) out.push({ norm: JSON.stringify([m[1], m[2], m[3].trim()]), strict: m[1] === "" && m[2] === key, value: m[3].trim() });
  }
  return out;
}
function keysOf(name, spelled, first, rest) {
  if (PLAIN_KEY.test(first.text)) return [name];
  for (const text3 of [[first, ...rest].map((r) => r.text).join("\n"), first.text, `${spelled}: 0`]) {
    for (const before of ["", `${FIRST_FIELD}: 0
`]) {
      const read = Object.keys(typed(`---
${before}${text3}
---
`, "") ?? {}).filter((key) => key !== FIRST_FIELD);
      if (read.length) return read;
    }
  }
  return [name];
}
function entries(rows) {
  const cut = [{ key: "", spelled: "", value: "", first: null, rest: [] }];
  for (const row of rows) {
    const m = KEY_LINE.exec(row.text);
    if (m) cut.push({ key: m[1].trim().replace(/^(["'])(.*)\1$/, "$2"), spelled: m[1], value: m[2].trim(), first: row, rest: [] });
    else cut[cut.length - 1].rest.push(row);
  }
  return cut.map(({ key, spelled, value, first, rest }) => {
    const content = rest.map((r) => r.text).filter((t) => t.trim() !== "" && !t.trim().startsWith("#"));
    const block = BLOCK_SCALAR.test(value);
    const list = (value === "" || value.startsWith("#")) && content.length > 0 && LIST_ITEM.test(content[0]) && content.every((t) => LIST_ITEM.test(t) || ITEM_MEMBER.test(t));
    const multiLine = content.length > 0 || first !== null && !yamlFragmentParses(first.text);
    const keys = first === null ? [] : keysOf(key, spelled, first, rest);
    return { key: keys[0] ?? key, keys, first, rest, multiLine, block, list };
  });
}
function lineShapeRefusal(prev, next) {
  const nextEntries = entries(next.rows);
  const blockText = new Set(nextEntries.filter((e) => e.block).flatMap((e) => e.rest.filter((r) => /^(?:[ \t]|$)/.test(r.text))));
  const old = /* @__PURE__ */ new Map();
  for (const r of prev.rows) old.set(r.text, (old.get(r.text) ?? 0) + 1);
  for (const row of next.rows) {
    const seen = old.get(row.text) ?? 0;
    if (seen > 0) old.set(row.text, seen - 1);
    else if (!blockText.has(row) && !yamlFragmentParses(row.text)) return `new header line ${row.line} does not parse on its own as YAML`;
  }
  const spread = new Set(entries(prev.rows).filter((e) => e.multiLine && !e.block && !e.list).map((e) => e.key));
  const bad = nextEntries.find((e) => e.multiLine && !e.block && !e.list && !spread.has(e.key));
  if (!bad) return null;
  const at = (bad.first ?? bad.rest[0]).line;
  return `the value at header line ${at} would be spread over several lines; only a block scalar (| or >) or a list may span lines`;
}
function headerFields(text3, filePath) {
  const data = typed(text3, filePath);
  const header = headerOf(text3, filePath);
  if (data !== null && !header.diverged) return data;
  const names = entries(header.rows).flatMap((e) => e.keys);
  return Object.fromEntries(names.map((k) => [k, entryValue(header.rows, k, filePath)]));
}
function fieldDiffers(a, b, key) {
  return a[key] !== UNREADABLE && b[key] !== UNREADABLE && !same(a[key], b[key]);
}
function valueRows(rows, key, interior = false, filePath = "") {
  const found = guardedEntry(rows, key);
  if (found === void 0) return void 0;
  const { entry: e, first, followed } = found;
  let rest = e.rest;
  if (yamlFragmentParses(first.text)) {
    const valueRow = (t) => /^[ \t]/.test(t) || /^-(?:[ \t]|$)/.test(t);
    const blankOrComment = (t) => t.trim() === "" || t.trim().startsWith("#");
    const endsBlock = (r, i) => e.block && r.text.startsWith("#") && !e.rest.slice(i + 1).some((l) => valueRow(l.text) && l.text.trim() !== "");
    const keepFree = e.block || interior;
    rest = keepFree ? e.rest.filter((r, i) => valueRow(r.text) || blankOrComment(r.text) && !endsBlock(r, i)) : e.rest.filter((r) => valueRow(r.text) && !blankOrComment(r.text));
    const read = (list) => readEntry([first, ...list].map((r) => r.text).join("\n"), key, filePath, followed);
    while (keepFree && rest.length > 0) {
      const last = rest[rest.length - 1].text.trim();
      const shorter = rest.slice(0, -1);
      const trailing = last === "" || !e.block && last.startsWith("#");
      if (!trailing) break;
      if (!interior) {
        if (last !== "") break;
        rest = shorter;
        continue;
      }
      const withIt = read(rest);
      const without = read(shorter);
      if (withIt === UNREADABLE || without === UNREADABLE || !same(withIt, without)) break;
      rest = shorter;
    }
  }
  return [first, ...rest].map((r) => r.text).join("\n");
}
function guardedEntry(rows, key) {
  const all = entries(rows);
  const at = all.findIndex((x) => x.first !== null && x.keys.includes(key));
  const entry2 = all[at];
  if (entry2?.first == null) return void 0;
  return { entry: entry2, first: entry2.first, followed: at < all.length - 1 || entry2.rest.some((r) => /^[^ \t-]/.test(r.text)) };
}
function readEntry(text3, key, filePath, followed) {
  const data = typed(`---
${text3}
${followed ? "x-header-guard-end: 0\n" : ""}---
`, filePath);
  return data === null || !Object.hasOwn(data, key) ? UNREADABLE : data[key];
}
function entryValue(rows, key, filePath) {
  const text3 = valueRows(rows, key, true, filePath);
  const found = guardedEntry(rows, key);
  if (text3 === void 0 || found === void 0) return void 0;
  return readEntry(text3, key, filePath, found.followed);
}
function oneValue(rows, key) {
  const texts = entries(rows).filter((e) => e.first !== null && e.keys.includes(key)).map((e) => [e.first, ...e.rest.filter((r) => /^[ \t]+\S|^-(?:[ \t]|$)/.test(r.text))].map((r) => r?.text).join("\n"));
  return new Set(texts).size <= 1;
}
function cutOffRows(rows, key) {
  const all = entries(rows);
  const at = all.findIndex((x) => x.first !== null && x.keys.includes(key));
  const cut = [];
  let behind = 0;
  for (let i = at + 1; at >= 0 && i < all.length; i++) {
    const { first, rest } = all[i];
    if (first === null || yamlFragmentParses(first.text) || typed(`---
${[first, ...rest].map((r) => r.text).join("\n")}
---
`, "") !== null) break;
    const values = rest.map((r) => r.text).filter((t) => /^[ \t]+\S|^-(?:[ \t]|$)/.test(t));
    cut.push(first.text, ...values);
    behind += values.length;
  }
  return behind > 0 ? cut : [];
}
function stand(rows, lines) {
  let found = 0;
  for (const row of rows) if (row.text === lines[found]) found++;
  return found === lines.length;
}
function damagedRefusal(prevData, nextData, prev, next, filePath) {
  const lines = [];
  for (const key of GUARDED_KEYS) {
    const p = looseLines(prev.rows, key).map((l) => l.norm);
    const n = looseLines(next.rows, key).map((l) => l.norm);
    let at = 0;
    const kept = key === "column" && p.length >= 2 ? n.length === 1 && n[0] === p[0] : p.every((l) => n.includes(l)) && n.every((l) => (at = p.indexOf(l, at) + 1) > 0) && (n.length === p.length || oneValue(prev.rows, key));
    if (!kept) lines.push(key);
  }
  if (lines.length) return `guarded line(s) ${lines.join(", ")} would change on a header that needs repair`;
  if (!prev.diverged && next.diverged) return "the write would leave a header whose closing line the writers and the reader disagree on";
  const changed = [...GUARDED_KEYS, UNREAD_MERGE].filter((key) => {
    const was = valueRows(prev.rows, key);
    if (was === void 0) return valueRows(next.rows, key) !== void 0;
    if (valueRows(next.rows, key) !== was || !stand(next.rows, cutOffRows(prev.rows, key))) return true;
    const before = entryValue(prev.rows, key, filePath);
    if (before === UNREADABLE) return valueRows(next.rows, key, true, filePath) !== valueRows(prev.rows, key, true, filePath);
    const after = entryValue(next.rows, key, filePath);
    return after === UNREADABLE || !same(after, before);
  });
  if (changed.length) {
    return `a line that can hold the value of guarded field(s) ${changed.join(", ")} would change on a header that needs repair: what it held cannot be known, so a person has to repair it by hand`;
  }
  if (nextData === null) return null;
  const values = [];
  for (const key of GUARDED_KEYS) {
    const now = nextData[key];
    const before = prevData?.[key];
    const fromLine = entryValue(prev.rows, key, filePath);
    const found = fromLine !== void 0;
    const matches = !empty(before) && same(now, before) || found && same(now, fromLine);
    const want = empty(before) ? found ? fromLine : UNREADABLE : before;
    const lost = want !== UNREADABLE && !empty(want) && !same(now, want) && !(prevData !== null && found && same(now, fromLine));
    const frozen = found && fromLine === UNREADABLE && empty(before) && empty(now);
    if (!empty(now) && !matches || lost || frozen) values.push(key);
  }
  return values.length ? named(values) : null;
}
function floorText(data, rows, filePath) {
  const read = (key) => data === null ? entryValue(rows, key, filePath) : data[key];
  const field = read(FLOOR);
  if (field === UNREADABLE) return (valueRows(rows, FLOOR) ?? "").replace(/^[^:]*:/, "").toLowerCase();
  const text3 = empty(field) ? TIER_TO_REQUIREMENT[String(read("approval-tier"))] : field;
  return typeof text3 === "string" ? text3.trim().toLowerCase() : "";
}
function loweringRefusal(was, now) {
  const before = was.split(/[^a-z-]+/).filter(isAuthority).sort((a, b) => AUTHORITY_RANK[b] - AUTHORITY_RANK[a])[0];
  const after = isAuthority(now) ? now : null;
  if (before === void 0 || AUTHORITY_RANK[after ?? "none"] >= AUTHORITY_RANK[before]) return null;
  return `${FLOOR} would go from ${before} to ${after ?? "no authority"}. That takes an order of the user: \`${toolCommand("trddgrep")} set <id> ${FLOOR} <authority> --approver user --reason "<what the user said>"\`. Who types it is not checked; the Approval log keeps the claim, so make it only when it is true`;
}
function headerWriteRefusal(prevText, nextText, filePath, allow, mode) {
  const refuse2 = (why) => why === null ? null : `header guard (TRDD-BIARK6KN): ${why}`;
  const prevData = typed(prevText, filePath);
  const nextData = typed(nextText, filePath);
  const prev = headerOf(prevText, filePath);
  const next = headerOf(nextText, filePath);
  const floorLines = (header) => JSON.stringify([FLOOR, "approval-tier"].map((key) => valueRows(header.rows, key)));
  const lowered = allow.lowersFloor || nextData === null && floorLines(prev) === floorLines(next) ? null : loweringRefusal(floorText(prevData, prev.rows, filePath), floorText(nextData, next.rows, filePath));
  if (prevData === null || prev.diverged) {
    if (mode === "verb") {
      const zoneDir = path8.basename(path8.dirname(path8.resolve(filePath)));
      const zone = TRDD_ZONES.includes(zoneDir) ? zoneDir : null;
      let advice = prev.lost ? "repair the file by hand" : "repair it with `edit` first";
      if (finishedColumnsIn(prevText, zone).length) {
        advice = prevData === null && finishedRepairable(prevText, zone) ? "it may be repairable with `edit`, otherwise repair the file by hand" : "repair the file by hand";
      }
      return refuse2(`the header does not parse, or its closing line is ambiguous: ${advice}`);
    }
    const why = damagedRefusal(prevData, nextData, prev, next, filePath);
    return refuse2(why ?? lineShapeRefusal(prev, next)) ?? lowered;
  }
  if (nextData === null) return refuse2("the write would leave the header unreadable");
  if (next.diverged) return refuse2("the write would leave a header whose closing line the writers and the reader disagree on");
  const writes = new Map(allow.writes ?? []);
  const bad = [];
  for (const key of GUARDED_KEYS) {
    const was = prevData[key];
    const now = nextData[key];
    const filled = allow.fill?.includes(key) === true && empty(was);
    if (writes.has(key)) {
      const value = writes.get(key) ?? null;
      if (value === null ? !empty(now) : !same(now, typedOfLine(key, value, filePath))) bad.push(key);
    } else if (!same(now, was) && !filled && !(allow.sameInstant?.includes(key) === true && second(now) === second(was))) {
      bad.push(key);
    } else if (!filled && looseLines(next.rows, key).length > looseLines(prev.rows, key).length) {
      bad.push(key);
    }
  }
  if (bad.length) return refuse2(named(bad));
  const shape = mode === "edit" ? lineShapeRefusal(prev, next) : null;
  return refuse2(shape && `${shape}. \`${toolCommand("trddgrep")} set <id> <field> <value>\` writes a whole value`) ?? lowered;
}
var NoFrontmatterError, GUARDED_KEYS, isFence, UNREADABLE, empty, same, second, KEY_LINE, BLOCK_SCALAR, LIST_ITEM, ITEM_MEMBER, PLAIN_KEY, FIRST_FIELD, UNREAD_MERGE, named, FLOOR, isAuthority;
var init_trdd_header_guard = __esm({
  "src/lib/pillar/trdd-header-guard.ts"() {
    init_gray_matter_nocache();
    init_kinds();
    init_trdd_vocabulary();
    init_self_name();
    init_trdd_candidate();
    NoFrontmatterError = class extends Error {
      errorClass = "RULE";
      constructor(reason) {
        super(`cannot set a frontmatter field: ${reason}`);
        this.name = "NoFrontmatterError";
      }
    };
    GUARDED_KEYS = [...RECORD_ONLY_FIELDS, ...WRITE_ONCE_FIELDS, "approved", "column"];
    isFence = (line) => line !== void 0 && line.trimEnd() === "---";
    UNREADABLE = /* @__PURE__ */ Symbol("unreadable");
    empty = (v) => v === void 0 || v === null || v === "";
    same = (a, b) => empty(a) && empty(b) || isDeepStrictEqual(a, b);
    second = (v) => Math.floor((v instanceof Date ? v.getTime() : typeof v === "string" ? Date.parse(v) : NaN) / 1e3);
    KEY_LINE = /^(?![ \t#]|-(?:[ \t]|$))(.*?):(?:[ \t]+|$)(.*)$/;
    BLOCK_SCALAR = /^[|>][+-]?[0-9]?[+-]?[ \t]*(?:#.*)?$/;
    LIST_ITEM = /^[ \t]*-(?:[ \t]|$)/;
    ITEM_MEMBER = /^[ \t]+[^ \t#:"'-][^:]*:(?:[ \t]|$)/;
    PLAIN_KEY = /^[A-Za-z][A-Za-z0-9_-]*:(?:[ \t]|$)/;
    FIRST_FIELD = "x-header-guard-first";
    UNREAD_MERGE = "<<";
    named = (keys) => `guarded field(s) ${keys.join(", ")} would change`;
    FLOOR = "min-approval-requirement";
    isAuthority = (word) => Object.hasOwn(AUTHORITY_RANK, word);
  }
});

// src/lib/trdd-archive-worktree.ts
import { constants } from "node:fs";
import fs4 from "node:fs/promises";
import path9 from "node:path";
async function directory(dir) {
  const entry2 = await stat2(dir);
  if (!entry2.isDirectory()) throw new Error(`archive zone is not a physical directory: ${dir}`);
  return entry2;
}
async function archiveWorktreeOnly(designDir, filePath, render) {
  const relative = path9.relative(designDir, filePath);
  const zone = path9.dirname(relative);
  if (zone !== "tasks" && zone !== "proposals") throw new Error("archive source is not in a writable TRDD zone");
  const root = await fs4.realpath(designDir);
  const fromDir = path9.join(root, zone);
  const toDir = path9.join(root, "archived");
  const from = path9.join(fromDir, path9.basename(relative));
  const to = path9.join(toDir, path9.basename(relative));
  const fromParent = await directory(fromDir);
  const original = await stat2(from);
  if (!original.isFile() || original.nlink !== 1n) throw new Error("archive source must be a regular, single-link file");
  const source = await fs4.open(from, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  let content;
  try {
    if (!sameSource(original, await source.stat({ bigint: true }))) throw new Error("archive source changed while opening");
    content = await source.readFile("utf8");
    if (!sameSource(original, await source.stat({ bigint: true }))) throw new Error("archive source changed while reading");
  } finally {
    await source.close();
  }
  const rendered = render(content);
  await fs4.mkdir(toDir, { recursive: true });
  const toParent = await directory(toDir);
  const tempDir = await fs4.mkdtemp(path9.join(toDir, ".trdd-archive-"));
  const temp = path9.join(tempDir, "card");
  let ownedDir;
  let ownedFile;
  let failure;
  let cleanupWarning;
  const sourceStillCurrent = async () => sameEntry(fromParent, await directory(fromDir)) && sameEntry(toParent, await directory(toDir)) && sameSource(original, await stat2(from));
  try {
    ownedDir = await directory(tempDir);
    const staged = await fs4.open(temp, "wx", 384);
    let finished;
    try {
      ownedFile = await staged.stat({ bigint: true });
      await staged.writeFile(rendered, "utf8");
      await staged.chmod(Number(original.mode & 0o7777n));
      finished = await staged.stat({ bigint: true });
      if (finished.mode !== original.mode) throw new Error("cannot preserve archive source mode");
    } finally {
      await staged.close();
    }
    if (!await sourceStillCurrent()) throw new Error("archive paths changed before publication");
    try {
      await fs4.link(temp, to);
    } catch (error) {
      if (error.code === "EEXIST") {
        throw new Error(`archive destination already exists: ${to}`, { cause: error });
      }
      throw new Error(`cannot publish archive without replacement: ${message(error)}`, { cause: error });
    }
    const pairStillOwned = async () => sameFile(finished, await stat2(to)) && await sourceStillCurrent();
    try {
      if (!await pairStillOwned()) throw new Error("archive paths changed before source removal");
      await fs4.unlink(from);
    } catch (error) {
      let recovered = false;
      let detail = "paths no longer match their snapshots";
      try {
        if (await pairStillOwned()) {
          await fs4.unlink(to);
          recovered = true;
        }
      } catch (rollbackError) {
        detail = message(rollbackError);
      }
      if (recovered) throw new Error(`archive not completed; original retained: ${message(error)}`, { cause: error });
      throw new Error(
        `ARCHIVE_PARTIAL: ${message(error)}; recovery stopped: ${detail}. Inspect ${JSON.stringify(from)} and ${JSON.stringify(to)}. Verify the card ID and contents. If both exist, move only the verified non-authoritative copy aside to an unused path before retrying or staging. Do not overwrite either copy.`,
        { cause: error }
      );
    }
  } catch (error) {
    failure = error instanceof Error ? error : new Error(message(error));
  } finally {
    try {
      if (!ownedDir || !sameEntry(ownedDir, await directory(tempDir))) throw new Error("temporary directory changed");
      if (ownedFile) {
        if (!sameEntry(ownedFile, await stat2(temp))) throw new Error("temporary file changed");
        await fs4.unlink(temp);
      }
      await fs4.rmdir(tempDir);
    } catch (error) {
      cleanupWarning = `archive temporary directory requires inspection: ${tempDir}: ${message(error)}`;
    }
  }
  if (failure) {
    if (cleanupWarning) throw new Error(`${failure.message}; ${cleanupWarning}`, { cause: failure });
    throw failure;
  }
  return { filePath: to, cleanupWarning };
}
var stat2, sameEntry, sameFile, sameSource, message;
var init_trdd_archive_worktree = __esm({
  "src/lib/trdd-archive-worktree.ts"() {
    stat2 = (file) => fs4.lstat(file, { bigint: true });
    sameEntry = (a, b) => a.dev === b.dev && a.ino === b.ino;
    sameFile = (a, b) => b.isFile() && sameEntry(a, b) && a.size === b.size && a.mode === b.mode && a.mtimeNs === b.mtimeNs;
    sameSource = (a, b) => sameFile(a, b) && a.ctimeNs === b.ctimeNs && b.nlink === 1n;
    message = (error) => error instanceof Error ? error.message : String(error);
  }
});

// src/lib/pillar/state-dir.ts
var INDEX_FILE_SUFFIX;
var init_state_dir = __esm({
  "src/lib/pillar/state-dir.ts"() {
    init_corpus_identity();
    init_kinds();
    INDEX_FILE_SUFFIX = "_index_3ps.db";
  }
});

// src/lib/pillar/index-decision.ts
import fs5 from "fs";
function isCorpusRoot(designDir) {
  let names;
  try {
    names = fs5.readdirSync(designDir, { withFileTypes: true });
  } catch {
    return false;
  }
  return names.some((e) => e.isDirectory() && CORPUS_ZONES.includes(e.name) || e.isFile() && /^TRDD-.*\.md$/.test(e.name));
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
  inScratchDevFolder: () => inScratchDevFolder,
  observeCorpus: () => observeCorpus,
  pruneMissingFromRegistry: () => pruneMissingFromRegistry,
  readRegistry: () => readRegistry,
  registryPath: () => registryPath,
  registrySummary: () => registrySummary
});
import fs6 from "fs";
import os4 from "os";
import path10 from "path";
function registryPath(home = os4.homedir()) {
  return path10.join(home, ".claude", "3-pillars", "corpora.json");
}
async function readRegistry(home = os4.homedir()) {
  const r = await readJson(registryPath(home));
  if (r.ok) return { ok: true, corpora: r.data.corpora ?? {} };
  if (r.reason === "missing") return { ok: true, corpora: {} };
  return { ok: false, error: r.error ?? "unreadable" };
}
function underTempRoot(key) {
  return [os4.tmpdir(), "/tmp"].some((t) => {
    let root = path10.resolve(t);
    try {
      root = fs6.realpathSync(root);
    } catch {
    }
    return key === root || key.startsWith(root.endsWith(path10.sep) ? root : root + path10.sep);
  });
}
function inScratchDevFolder(key) {
  let devBelow = false;
  for (let dir = key; ; dir = path10.dirname(dir)) {
    if (devBelow && fs6.existsSync(path10.join(dir, ".git"))) return true;
    if (path10.basename(dir).endsWith("_dev")) devBelow = true;
    if (dir === path10.dirname(dir)) return false;
  }
}
async function observeCorpus(designDir, mode, env = process.env, home = os4.homedir()) {
  const key = corpusIdentity(designDir);
  const cur = await readRegistry(home);
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`);
  const append = !(key in cur.corpora) && isCorpusRoot(designDir) && !underTempRoot(key) && !inScratchDevFolder(key);
  const flips = (corpora) => mode === "verify" ? Object.entries(corpora).filter(([k, e]) => fs6.existsSync(k) === Boolean(e.missing)) : [];
  if (!append && flips(cur.corpora).length === 0) return [];
  const scope = scopeOfDesignDir(designDir, env, home);
  const warnings = [];
  await updateJson(registryPath(home), (data) => {
    warnings.length = 0;
    const corpora = data.corpora ??= {};
    data.version = 1;
    if (append) corpora[key] ??= { path: path10.resolve(designDir), scope, firstSeen: (/* @__PURE__ */ new Date()).toISOString() };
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
async function pruneMissingFromRegistry(home = os4.homedir()) {
  const cur = await readRegistry(home);
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`);
  const pruned = [];
  const doomed = (k, e) => underTempRoot(k) || inScratchDevFolder(k) || Boolean(e.missing) && !fs6.existsSync(k);
  const clearable = (k, e) => Boolean(e.missing) && fs6.existsSync(k);
  if (Object.entries(cur.corpora).every(([k, e]) => !doomed(k, e) && !clearable(k, e))) return [];
  await updateJson(registryPath(home), (data) => {
    pruned.length = 0;
    const corpora = data.corpora ??= {};
    data.version = 1;
    for (const [k, e] of Object.entries(corpora)) {
      if (doomed(k, e)) {
        delete corpora[k];
        pruned.push(k);
      } else if (clearable(k, e)) delete e.missing;
    }
  }, { createIfMissing: true });
  return pruned.sort();
}
var init_registry = __esm({
  "src/lib/pillar/registry.ts"() {
    init_corpus_identity();
    init_json_io();
    init_index_decision();
    init_kinds();
  }
});

// src/lib/pillar/freshness.ts
import { execFileSync } from "child_process";
function gitRoot(dir) {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: dir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return null;
  }
}
var init_freshness = __esm({
  "src/lib/pillar/freshness.ts"() {
  }
});

// src/lib/pillar/prrd-number-record.ts
var init_prrd_number_record = __esm({
  "src/lib/pillar/prrd-number-record.ts"() {
  }
});

// src/lib/pillar/prrd-init.ts
import fs7 from "fs";
import path11 from "path";
import { spawnSync } from "child_process";
function normalizeProjectId(name) {
  const id = name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[^A-Za-z0-9]+/, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) return null;
  if (YAML_NON_STRING_SCALAR.some((re) => re.test(id))) return null;
  return parseTrddIdentity(`main-agent@${id}`)?.kind === "main-agent" ? id : null;
}
function corpusProjectNames(designDir) {
  const checkout = mainCheckoutRoot(designDir);
  const dir = path11.resolve(designDir);
  const names = [path11.basename(checkout ?? projectFolderOf(dir)), ...checkout === null ? [path11.basename(dir)] : []];
  return [...new Set(names.map(normalizeProjectId).filter((name) => name !== null))];
}
function projectFolderOf(designDir) {
  if (path11.basename(designDir) !== DESIGN_DIRNAME) return designDir;
  const holder = path11.dirname(designDir);
  if (path11.dirname(holder).endsWith(path11.join(path11.sep, ".claude", "projects"))) return designDir;
  return holder.endsWith(path11.join(path11.sep, ".claude", "local")) ? path11.dirname(path11.dirname(holder)) : holder;
}
function isIgnored(projectRoot, relPath, refusal) {
  const r = spawnSync("git", ["-C", projectRoot, "check-ignore", "-q", "--", relPath], { encoding: "utf8" });
  if (r.status === 0) return true;
  if (r.status === 1) return false;
  throw classedError("FAILED", `${refusal}: git check-ignore failed in ${projectRoot}: ${(r.stderr || r.error?.message || "").trim()}`);
}
function ensurePatternIgnored(gitignoreDir, pattern2, probeRel, refusal, steps, warnings, noGitWarning) {
  const gitignore = path11.join(gitignoreDir, ".gitignore");
  if (gitRoot(gitignoreDir) === null) {
    steps.push({ action: "gitignore-no-git", path: gitignoreDir });
    if (noGitWarning !== null) warnings.push(noGitWarning);
    return;
  }
  if (isIgnored(gitignoreDir, probeRel, refusal)) {
    steps.push({ action: "gitignore-already-ignored", path: gitignore });
    return;
  }
  const existed = fs7.existsSync(gitignore);
  const before = existed ? fs7.readFileSync(gitignore, "utf8") : "";
  const sep = before === "" || before.endsWith("\n") ? "" : "\n";
  fs7.appendFileSync(gitignore, `${sep}${pattern2}
`);
  if (!isIgnored(gitignoreDir, probeRel, refusal)) {
    if (!existed) fs7.rmSync(gitignore, { force: true });
    else fs7.writeFileSync(gitignore, before);
    throw new IgnoreNotAchievedError(`${refusal}: appended ${pattern2} to ${gitignore} but git still does not ignore ${probeRel}`);
  }
  steps.push({ action: "gitignore-appended", path: gitignore });
}
function ensureLocalCardIgnored(cardFile, dryRun) {
  const dir = path11.dirname(cardFile);
  const root = gitRoot(dir);
  if (root === null) return "no-git";
  const probe = path11.relative(root, path11.join(fs7.realpathSync(dir), path11.basename(cardFile)));
  if (isIgnored(root, probe, "git ignore check")) return "already-ignored";
  if (dryRun) return "would-append";
  ensurePatternIgnored(root, LOCAL_SCOPE_FILE_IGNORE_PATTERN, probe, "git ignore check", [], [], null);
  return "appended";
}
function mainCheckoutRoot(dir) {
  const top = gitRoot(dir);
  if (top === null) return null;
  const r = spawnSync("git", ["-C", dir, "rev-parse", "--git-common-dir"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`init refused: git rev-parse --git-common-dir failed in ${dir}: ${(r.stderr || r.error?.message || "").trim()}`);
  const commonDir = path11.resolve(dir, r.stdout.replace(/\r?\n$/, ""));
  return path11.basename(commonDir) === ".git" ? path11.dirname(commonDir) : top;
}
var LOCAL_SCOPE_FILE_IGNORE_PATTERN, YAML_NON_STRING_SCALAR, IgnoreNotAchievedError;
var init_prrd_init = __esm({
  "src/lib/pillar/prrd-init.ts"() {
    init_kinds();
    init_freshness();
    init_user_design_root();
    init_trdd_vocabulary();
    init_edit();
    init_finish();
    init_prrd_number_record();
    LOCAL_SCOPE_FILE_IGNORE_PATTERN = `**/design/**/*${LOCAL_SCOPE_SUFFIX}.md`;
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
    IgnoreNotAchievedError = class extends Error {
      errorClass = "FAILED";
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
  closedBlockerRefs: () => closedBlockerRefs,
  comparePriority: () => comparePriority,
  decisionRefList: () => decisionRefList,
  externalRefList: () => externalRefList,
  flockChildLookup: () => flockChildLookup,
  localRefList: () => localRefList,
  missingFlockChildren: () => missingFlockChildren,
  normalizePriority: () => normalizePriority,
  normalizeTrddRef: () => normalizeTrddRef,
  openFlockChildren: () => openFlockChildren,
  openNptRefs: () => openNptRefs,
  optionalRef: () => optionalRef,
  orderRefs: () => orderRefs,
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
function citedStemCard(ref, find) {
  if (!V1_DERIVED_SLUG_RE.test(ref)) return null;
  const card = find(ref.slice(0, 8));
  if (!card) return null;
  const stem = (card.filePath.split(/[\\/]/).pop() ?? "").replace(/\.md$/i, "").replace(new RegExp(`${LOCAL_SCOPE_SUFFIX}$`), "").toUpperCase();
  return stem.endsWith(`-${ref}`) ? card : null;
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
  if (field === "depends-on") return dependencyList(v).deps.flatMap((d) => d.kind === "trdd" ? [d.id] : []);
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
function orderRefs(fm) {
  return [...new Set(BLOCKER_FIELDS.flatMap((f) => localRefList(f, fm[f])))];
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
    // An entry that only `derived-trdds` names still has to be terminal before this TRDD is complete, which is what `eht` means.
    eht: [.../* @__PURE__ */ new Set([...refList(fm.eht), ...refList(fm["derived-trdds"]).filter((id) => !refList(fm.npt).includes(id))])],
    dependsOn: declaresDependencies(fm) ? localRefList("depends-on", fm["depends-on"]) : null,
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
    if (!isFlockChildOpen(k.column)) return false;
    if (isRecordedSuccessor(parent.id, k.id, parent.supersededBy, k.supersedes)) return false;
    return true;
  });
}
function missingFlockChildren(parent, lookup) {
  return [...parent.npt, ...parent.eht].filter((c) => !lookup(c) && !V1_DERIVED_SLUG_RE.test(c));
}
function openNptRefs(npt, lookup) {
  return refList(npt).filter((k) => {
    const n = lookup(k);
    return Boolean(n) && !SHIPPED.has(n.column);
  });
}
function closedBlockerRefs(blockedBy, lookup) {
  const out = [];
  for (const ref of localRefList("blocked-by", blockedBy)) {
    const n = lookup(ref);
    if (!n) out.push({ ref, reason: "unresolved" });
    else if (SHIPPED.has(n.column)) out.push({ ref, reason: "done", column: n.column });
  }
  return out;
}
function flockChildLookup(designDir, own) {
  const missNodes = /* @__PURE__ */ new Map();
  return (id) => {
    const mine = own(id) ?? citedStemCard(id, own);
    if (mine) return mine;
    if (!designDir) return null;
    if (!missNodes.has(id)) {
      const t = findTrddInSibling(designDir, id);
      missNodes.set(id, t ? toGraphNode(t) : null);
    }
    return missNodes.get(id) ?? null;
  };
}
function checkTrddInvariants(nodes, designDir) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const refOf = flockChildLookup(designDir, (c) => byId.get(c));
  const v = [];
  const idsOf = (refs) => refs.map((r) => refOf(r)?.id ?? r);
  const claims = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    for (const kind of ["npt", "eht"]) {
      for (const c of n[kind]) {
        const key = refOf(c)?.id ?? c;
        claims.set(key, [...claims.get(key) ?? [], { parent: n.id, kind }]);
      }
    }
  }
  for (const n of nodes) {
    if (n.derived && (n.npt.length || n.eht.length)) {
      v.push({ kind: "depth1", id: n.id, detail: `derived, yet npt=[${n.npt}] eht=[${n.eht}]`, related: idsOf([...n.npt, ...n.eht]) });
    }
    if (n.parent) {
      const p = refOf(n.parent);
      if (!p) v.push({ kind: "childMissing", id: n.id, detail: `parent-trdd ${n.parent} not found`, related: [n.parent] });
      else if (p.derived) v.push({ kind: "parentIsDerived", id: n.id, detail: `parent ${n.parent} is itself derived`, related: [p.id] });
    }
    const cs = claims.get(n.id) ?? [];
    if (cs.length > 1) {
      v.push({ kind: "twoParents", id: n.id, detail: `claimed by ${cs.map((c) => `${c.parent}:${c.kind}`).join(", ")}`, related: cs.map((c) => c.parent) });
    }
    for (const c of cs) {
      if (n.npt.includes(c.parent) || n.eht.includes(c.parent)) {
        v.push({ kind: "cycle", id: n.id, detail: `${n.id} and ${c.parent} each claim the other as a child`, related: [c.parent] });
      }
    }
    if (n.derived) {
      if (cs.length === 0) {
        if (!isArchivedUndelivered(n)) v.push({ kind: "unclaimed", id: n.id, detail: "declares derived, but no parent lists it" });
      } else if (cs.length === 1) {
        const [c] = cs;
        if (n.derivedKind && n.derivedKind !== c.kind) {
          v.push({ kind: "kindMismatch", id: n.id, detail: `says ${n.derivedKind}, ${c.parent} lists it under ${c.kind}`, related: [c.parent] });
        }
        if (n.parent !== c.parent) {
          v.push({ kind: "parentMismatch", id: n.id, detail: `parent-trdd=${n.parent}, but claimed by ${c.parent}`, related: [...n.parent ? idsOf([n.parent]) : [], c.parent] });
        }
      }
    }
    const missing = new Set(missingFlockChildren(n, refOf));
    for (const kind of ["npt", "eht"]) {
      for (const c of n[kind]) {
        const child = refOf(c);
        if (!child) {
          v.push(
            !missing.has(c) ? { kind: "danglingV1Slug", id: n.id, detail: `${kind} names ${c} \u2014 a v1-era derived-task slug never minted as its own card`, related: [c] } : { kind: "childMissing", id: n.id, detail: `${kind} names ${c}, which does not exist`, related: [c] }
          );
        } else if (child.hasDerivedField && !child.derived) {
          v.push({ kind: "childDerivedFalse", id: n.id, detail: `${kind} names ${c}, which says derived: false`, related: [child.id] });
        }
      }
    }
    const archived = n.zone === "archived";
    if (COMPLETION_CLAIMING_COLUMNS.has(n.column)) {
      const open2 = openFlockChildren(n, refOf);
      if (open2.length) v.push({ kind: "falseComplete", id: n.id, detail: `column=${n.column} with open children: ${open2}`, related: idsOf(open2) });
    }
    if (n.dependsOn === null && (n.blockedBy.length || n.externalBlockers.length || n.decisionBlockers.length)) {
      const allBlockers = [...n.blockedBy, ...n.externalBlockers, ...n.decisionBlockers];
      if (!archived && !TERMINAL_DONE.has(n.column) && n.column !== "blocked" && n.column !== "failed") {
        v.push({ kind: "blockedNotBlocked", id: n.id, detail: `column=${n.column} with blocked-by=[${allBlockers}]`, related: idsOf(n.blockedBy) });
      }
      for (const b of n.blockedBy) {
        const bd = refOf(b);
        if (!bd) v.push({ kind: "unknownBlocker", id: n.id, detail: `blocked-by ${b}, which does not exist`, related: [b] });
        else if (!archived && SHIPPED.has(bd.column)) {
          v.push({ kind: "danglingBlocker", id: n.id, detail: `blocked-by ${b}, which is ${bd.column} \u2014 stale`, related: [bd.id] });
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
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const waitsOn = (id) => {
    const n = byId.get(id);
    if (!n) return [];
    const resolve = (x) => byId.get(x) ?? citedStemCard(x, (k) => byId.get(k));
    return [...new Set([...n.dependsOn ?? n.blockedBy, ...n.npt, ...n.eht].map((x) => resolve(x)?.id))].filter((x) => x !== void 0);
  };
  const state = /* @__PURE__ */ new Map();
  const reported = /* @__PURE__ */ new Set();
  const out = [];
  for (const start of nodes) {
    if (state.get(start.id)) continue;
    const path17 = [];
    const stack = [{ id: start.id, next: 0 }];
    state.set(start.id, "open");
    path17.push(start.id);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const edges = waitsOn(top.id);
      if (top.next >= edges.length) {
        state.set(top.id, "done");
        stack.pop();
        path17.pop();
        continue;
      }
      const nxt = edges[top.next++];
      const s = state.get(nxt);
      if (s === "done") continue;
      if (s === "open") {
        const ring = path17.slice(path17.indexOf(nxt));
        const min = ring.indexOf([...ring].sort()[0]);
        const rot = [...ring.slice(min), ...ring.slice(0, min)];
        const key = rot.join(">");
        if (!reported.has(key)) {
          reported.add(key);
          out.push({
            kind: "orderCycle",
            id: rot[0],
            detail: `wait-for ring (nothing in it can ever start): ${[...rot, rot[0]].join(" \u2192 ")}`,
            related: rot.slice(1)
          });
        }
        continue;
      }
      state.set(nxt, "open");
      path17.push(nxt);
      stack.push({ id: nxt, next: 0 });
    }
  }
  return out;
}
var VIOLATION_KINDS, UUID_REMAINDER_RE, V1_DERIVED_SLUG_RE, EXTERNAL_ISSUE_RE, CROSS_PROJECT_RE, BLOCKER_FIELDS;
var init_trdd_graph = __esm({
  "src/lib/trdd-graph.ts"() {
    init_trdd_store();
    init_kinds();
    init_trdd_vocabulary();
    init_trdd_vocabulary();
    init_trdd_dependencies();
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
    BLOCKER_FIELDS = ["depends-on", "blocked-by", "npt"];
  }
});

// src/lib/trdd-project-id.ts
import fs8 from "fs";
import path12 from "path";
function readProjectId(designDir) {
  const prrd = path12.join(designDir, "requirements", "PRRD.md");
  let text3;
  try {
    text3 = fs8.readFileSync(prrd, "utf8");
  } catch {
    return { why: `no project-id: ${prrd} is unreadable or absent` };
  }
  const bom = String.fromCharCode(65279);
  while (text3.startsWith(bom)) text3 = text3.slice(bom.length);
  const open2 = /^---[ \t]*\r?\n/.exec(text3);
  if (!open2) return { why: `no project-id: ${prrd} has no frontmatter` };
  const body = text3.slice(open2[0].length);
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
var init_trdd_project_id = __esm({
  "src/lib/trdd-project-id.ts"() {
  }
});

// src/lib/trdd-dependency-lookup.ts
var trdd_dependency_lookup_exports = {};
__export(trdd_dependency_lookup_exports, {
  columnLookup: () => columnLookup,
  dependencyProblem: () => dependencyProblem
});
import fs9 from "fs";
function projectNamesOf(designDir) {
  const own = readProjectId(designDir);
  return "id" in own ? [own.id] : corpusProjectNames(designDir);
}
function designDirsOf(project) {
  let corpora;
  try {
    corpora = JSON.parse(fs9.readFileSync(registryPath(), "utf8")).corpora ?? {};
  } catch {
    return [];
  }
  return Object.values(corpora).filter((c) => c.scope === "project" && !inScratchDevFolder(c.path) && fs9.existsSync(c.path) && projectNamesOf(c.path).includes(project)).map((c) => c.path);
}
function columnLookup(designDir) {
  const known = /* @__PURE__ */ new Map();
  const dirs = /* @__PURE__ */ new Map();
  return (dep) => {
    if (dep.kind === "project") return null;
    let column = known.get(dep.text);
    if (column === void 0) {
      const columnIn = (card) => card ? resolveTrddColumn(card) : null;
      if (dep.kind === "trdd") column = columnIn(findTrddAcrossRoots(designDir, dep.id));
      else {
        if (!dirs.has(dep.project)) dirs.set(dep.project, designDirsOf(dep.project));
        column = dirs.get(dep.project).map((dir) => columnIn(findTrdd(dir, dep.id))).find((c) => c !== null) ?? null;
      }
      known.set(dep.text, column);
    }
    return column;
  };
}
function waitsFor(designDir, id) {
  const card = findTrddAcrossRoots(designDir, id);
  if (!card || SHIPPED.has(card.column)) return [];
  const fm = card.frontmatter ?? {};
  const named2 = declaresDependencies(fm) ? dependencyList(fm["depends-on"]).deps : dependenciesFromBlockedBy(fm["blocked-by"], (x) => findTrddAcrossRoots(designDir, x) !== null).deps;
  const npt = dependencyList(refValues(fm["npt"]).map((r) => /^TRDD-/i.test(r) ? r : `TRDD-${r}`)).deps;
  return [...named2, ...npt].flatMap((d) => d.kind === "trdd" ? [d.id] : []);
}
function dependencyProblem(designDir, id, deps) {
  const [own, ...oldNames] = projectNamesOf(designDir);
  const isOwn = (dep) => dep.project === own || oldNames.includes(dep.project) && findTrddAcrossRoots(designDir, dep.id) !== null;
  for (const dep of deps) {
    if (dep.kind === "project" && dep.project === own) return `depends-on: ${dep.text} is this project itself. Name the TRDD that has to be completed first`;
    if (dep.kind === "other-project" && isOwn(dep)) return `depends-on: ${dep.text} is a TRDD of this project. Write it as TRDD-${dep.id}`;
    if (dep.kind !== "trdd") continue;
    if (dep.id === id) return `depends-on: a TRDD cannot depend on itself (${dep.text})`;
    if (!findTrddAcrossRoots(designDir, dep.id)) return `depends-on: ${dep.text} names no TRDD of this corpus. Create it first, then name it`;
  }
  const seen = /* @__PURE__ */ new Set();
  const queue = deps.flatMap((d) => d.kind === "trdd" ? [{ at: d.id, trail: [id, d.id] }] : []);
  for (let step = queue.pop(); step; step = queue.pop()) {
    if (step.at === id) return `depends-on: these TRDDs would wait for each other and none could start: ${step.trail.map((t) => `TRDD-${t}`).join(" -> ")}`;
    if (seen.has(step.at)) continue;
    seen.add(step.at);
    for (const next of waitsFor(designDir, step.at)) queue.push({ at: next, trail: [...step.trail, next] });
  }
  return null;
}
var init_trdd_dependency_lookup = __esm({
  "src/lib/trdd-dependency-lookup.ts"() {
    init_registry();
    init_prrd_init();
    init_trdd_store();
    init_trdd_graph();
    init_trdd_project_id();
    init_trdd_dependencies();
    init_trdd_vocabulary();
  }
});

// src/lib/trdd-doctor.ts
var trdd_doctor_exports = {};
__export(trdd_doctor_exports, {
  AUTHORITY_RANK: () => AUTHORITY_RANK,
  BRACKET_COLUMNS: () => BRACKET_COLUMNS,
  CHECKLIST_GATE_SINCE: () => CHECKLIST_GATE_SINCE,
  LINT_RULE_CODES: () => LINT_RULE_CODES,
  NOT_AGENT_READY_COLUMNS: () => NOT_AGENT_READY_COLUMNS,
  REFERENCE_CONSISTENCY_RULES: () => REFERENCE_CONSISTENCY_RULES,
  SEVERITIES: () => SEVERITIES,
  TERMINAL_DONE: () => TERMINAL_DONE2,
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
  findingsOfCard: () => findingsOfCard,
  fixCorpus: () => fixCorpus,
  isPipelineStateValue: () => isPipelineStateValue,
  lintCorpus: () => lintCorpus,
  loadCorpus: () => loadCorpus,
  parseIsoMs: () => parseIsoMs,
  readyQueueFrom: () => readyQueueFrom,
  referenceNeighbourhood: () => referenceNeighbourhood,
  removeBodyStateClaimLine: () => removeBodyStateClaimLine
});
import fs10 from "fs";
import path13 from "path";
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
function removeBodyStateClaimLine(text3) {
  const lines = text3.split("\n");
  const bodyStart = bodyStartIndex(lines);
  if (bodyStart === null) return null;
  const hit = bodyStateClaimLines(lines)[0];
  if (!hit) return null;
  lines.splice(hit.index, 1);
  return lines.join("\n");
}
function dateFieldRepairable(field, column) {
  return field === "updated" || !TERMINAL_DONE2.includes(column);
}
function frontmatterEnd(text3) {
  return text3.indexOf("\n---", 3);
}
function inHeader(text3, pattern2, to) {
  const header = headerPart(text3);
  return header.replace(pattern2, to) + text3.slice(header.length);
}
function offFormatFinding(field, text3) {
  const form = "the mandated form is `%Y-%m-%dT%H:%M:%S%z`, a local offset written as +0200";
  const repair = "Auto-fix CONVERTS the instant it already holds; it never stamps `now`";
  if (/z$/i.test(text3)) return `\`${field}:\` carries a UTC-\`Z\` instant; ${form} \u2014 two date dialects in one grep-first corpus. ${repair}`;
  if (/[+-]\d{1,2}:\d{2}$/.test(text3)) return `\`${field}: ${text3}\` writes the offset with a colon; ${form}. ${repair}`;
  if (/\d:\d{2}(\.\d+)?[ \t]*[+-]\d/.test(text3)) return `\`${field}: ${text3}\` writes its offset in another form; ${form}. ${repair}`;
  return `\`${field}: ${text3}\` has no offset, so it is read as UTC; ${form}. ${repair}`;
}
function offFormatDatetime(v) {
  if (!(v instanceof Date) || Number.isNaN(v.getTime())) return null;
  const noTimeOfDay = v.getUTCHours() === 0 && v.getUTCMinutes() === 0 && v.getUTCSeconds() === 0 && v.getUTCMilliseconds() === 0;
  return noTimeOfDay ? null : v;
}
function stateBlock(body) {
  const block = body.match(/##\s*⏵?\s*STATE[\s\S]{0,1200}/i)?.[0] ?? "";
  const nextHeading = block.search(/\n#{1,2}(\s|$)/);
  return nextHeading === -1 ? block : block.slice(0, nextHeading);
}
function loadCorpus(designDir, onUnreadable) {
  const cards = [];
  const unparsed = [];
  const nodes = [];
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      let parsed = null;
      let dated = [];
      let header = "";
      try {
        parsed = parseTrddFile(file, zone);
        const fm = parsed?.frontmatter ?? {};
        dated = Object.keys(fm).filter((key) => fm[key] instanceof Date);
        if (dated.length) header = headerPart(fs10.readFileSync(file, "utf-8"));
      } catch (err) {
        if (!onUnreadable) throw err;
        onUnreadable(file, err);
        continue;
      }
      if (!parsed) {
        unparsed.push(file);
        continue;
      }
      const body = parsed.body ?? "";
      const written = (key) => new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:[ \\t]*(.*)$`, "m").exec(header)?.[1]?.replace(/\s+#.*$/, "").trim() ?? "";
      cards.push({
        dateText: Object.fromEntries(dated.map((key) => [key, written(key)])),
        id: normalizeTrddRef(parsed.id),
        zone,
        filePath: file,
        column: String(parsed.column ?? "").trim(),
        title: String(parsed.title ?? "").trim(),
        fm: parsed.frontmatter ?? {},
        ...parsed.parseError ? { parseError: parsed.parseError } : {},
        stateReadsDone: STATE_READS_DONE.test(stateBlock(body)),
        h1: body.match(/^#\s+(.+)$/m)?.[1] ?? "",
        bodyStateClaim: findBodyStateClaim(body),
        boxes: countAcceptanceBoxes(body),
        designDividers: countDesignDividers(body)
      });
      const node = toGraphNode(parsed);
      if (node) nodes.push(node);
    }
  }
  return { cards, unparsed, nodes };
}
function hidesFinishedColumn(c) {
  return finishedColumnsIn(fs10.readFileSync(c.filePath, "utf-8"), c.zone).length > 0;
}
function lintCorpus(designDir) {
  const { cards, unparsed, nodes } = loadCorpus(designDir);
  const findings = [];
  const archivedPaths = new Set(cards.filter((c) => c.zone === "archived" || !c.column && hidesFinishedColumn(c)).map((c) => c.filePath));
  const add = (f) => {
    if (!LINT_RULE_CODES.has(f.rule)) throw new Error(`lint emitted rule ${f.rule}, which is not in LINT_RULE_CODES \u2014 register it`);
    findings.push(archivedPaths.has(f.filePath) ? { ...f, autofixable: false } : f);
  };
  const corpusScope = scopeOfDesignDir(designDir);
  const corpusRealRoot = corpusIdentity(designDir);
  const localIds = new Set(cards.filter((x) => isLocalScopeName(x.filePath)).map((x) => x.id));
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
  for (const file of misnamedTrddFiles(designDir)) {
    add({
      rule: "FILENAME-MALFORMED",
      severity: "error",
      id: "?",
      filePath: file,
      message: "no command reads this file, so its card is on no board: a card file is named TRDD-<YYYYMMDD_HHMMSS><+HHMM>-<id of 8 letters or digits>-<slug>.md. Rename it to that form, or, if it is no card, to a name that does not begin with TRDD-",
      autofixable: false
    });
  }
  for (const c of cards) {
    if (!c.parseError) continue;
    add({
      rule: "UNPARSEABLE",
      severity: "error",
      id: c.id,
      filePath: c.filePath,
      message: `frontmatter does not parse (${withoutFile(c.parseError, c.filePath)}) \u2014 every field reads as ABSENT, so the board sees a card with no column and no title while the real ones sit in the file. Repair the YAML by hand: an autofix here would insert a SECOND copy of each missing field and do it again on every run`,
      autofixable: false
    });
  }
  const byId = /* @__PURE__ */ new Map();
  for (const c of cards) {
    if (!byId.has(c.id)) byId.set(c.id, []);
    byId.get(c.id).push(c);
  }
  const crossRoot = /* @__PURE__ */ new Map();
  const refCard = (k) => {
    const mine = byId.get(k)?.[0];
    if (mine) return mine;
    if (!crossRoot.has(k)) crossRoot.set(k, findTrddInSibling(designDir, k));
    return crossRoot.get(k) ?? null;
  };
  const parentOf = (id) => {
    const card = refCard(id);
    return card ? optionalRef(("fm" in card ? card.fm : card.frontmatter)["parent-trdd"]) : null;
  };
  const otherProjects = columnLookup(designDir);
  const columnOf = (dep) => {
    if (dep.kind !== "trdd") return otherProjects(dep);
    const card = refCard(dep.id);
    return card ? "frontmatter" in card ? resolveTrddColumn(card) : card.column : null;
  };
  const claimedBy = /* @__PURE__ */ new Map();
  const isFrozenClaimer = (id) => {
    const claimer = byId.get(id)?.[0];
    return claimer !== void 0 && isDefinitiveCard(claimer.column, claimer.zone);
  };
  for (const c of cards) {
    for (const kind of ["npt", "eht"]) {
      for (const child of asList(c.fm[kind])) {
        const k = normalizeTrddRef(child.replace(/^TRDD-/i, ""));
        if (!claimedBy.has(k)) claimedBy.set(k, []);
        claimedBy.get(k).push({ parent: c.id, kind });
      }
    }
  }
  for (const [id, dupes] of byId) {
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
    const refusedDir = path13.join(designDir, "refused");
    const leftover = fs10.readdirSync(refusedDir).filter((f) => /^TRDD-.*\.md$/i.test(f));
    if (leftover.length > 0) {
      add({
        rule: "LEGACY-REFUSED-FOLDER",
        severity: "warn",
        id: "(corpus)",
        filePath: refusedDir,
        message: `${leftover.length} card(s) still sit in the legacy design/refused/ folder \u2014 there is no refused folder; a refused card is a column in proposals/. Move them.`,
        autofixable: false
      });
    }
  } catch (err) {
    if (err?.code !== "ENOENT") throw err;
  }
  for (const c of cards) {
    if (c.parseError) continue;
    const fmHas = (k) => c.fm[k] !== void 0 && c.fm[k] !== null && String(c.fm[k]) !== "";
    if (!c.column) {
      add({
        rule: "COLUMN-MISSING",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: hidesFinishedColumn(c) ? "no `column:` in the header, but a finished `column:` line sits outside the header (a stray --- line above it, or an example written in the body) \u2014 repair the file by hand; fix leaves it alone" : `no \`column:\` \u2014 the card cannot be placed on the board, so it appears in NO count and NO column (it is invisible, not broken). Auto-fix sets \`${defaultColumnForMissing(c.fm)}\` per the uncertainty law (3P-TRDD-11: backburner unless approved; design, or design_ai_review when a design body is already present)`,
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
      add({
        rule: "STATUS-MISSING",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `no \`status:\` \u2014 design/${c.zone}/ implies \`status: ${statusForZone(c.zone)}\`. Auto-fix adds it (mechanical \u2014 no \`updated:\` bump)`,
        autofixable: true
      });
    }
    const suffixed = isLocalScopeName(c.filePath);
    const cardScope = suffixed ? "local" : corpusScope;
    const declaredScope = fmHas("scope") ? String(c.fm["scope"]).trim() : "";
    const missingSuffix = missingSuffixShape(c, corpusScope);
    const trackedByGit = suffixed || missingSuffix ? gitTracks(c.filePath) : false;
    const renamable = !trackedByGit && c.zone !== "archived";
    if (declaredScope && declaredScope !== cardScope) {
      let message2 = `\`scope: ${declaredScope}\` contradicts the card's own location, which is a ${cardScope} ${suffixed ? `card (its file name ends in ${LOCAL_SCOPE_SUFFIX}.md)` : "corpus"}. The PATH is authoritative, so either the card moved and the field went stale, or the field was hand-written wrong. Not auto-repaired: rewriting the field and moving the file are both plausible fixes and only a human knows which move was intended.`;
      let autofixable = false;
      if (suffixed && declaredScope === "project") {
        autofixable = c.zone !== "archived";
        message2 = `\`scope: project\` contradicts the card's file name, which ends in ${LOCAL_SCOPE_SUFFIX}.md and so makes it LOCAL. The name is authoritative.${autofixable ? " Auto-fix sets `scope: local` and drops `project-id:` (mechanical)." : " An archived card is immutable, so fix will not touch it."}`;
      } else if (missingSuffix === "declared-local") {
        autofixable = renamable;
        message2 = trackedByGit ? `\`scope: local\` in a project corpus, but the card has no ${LOCAL_SCOPE_SUFFIX}.md suffix and git TRACKS it: a rename cannot untrack it (it would only stage a delete plus an untracked file). The USER must decide: git rm --cached it and commit, or change the field to project. Not auto-repaired.` : `\`scope: local\` in a project corpus, but the card's name does not end in ${LOCAL_SCOPE_SUFFIX}.md (a LOCAL card's name always does).${renamable ? " Auto-fix renames it, inserting the suffix before .md (id, stamp and slug kept)." : " An archived card is immutable, so fix will not rename it."}`;
      }
      add({
        rule: "SCOPE-CONTRADICTS-PATH",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: message2,
        autofixable
      });
    }
    if (missingSuffix === "local-root") {
      add({
        rule: "LOCAL-SUFFIX-MISSING",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: trackedByGit ? `the card lies in a LOCAL root but its name does not end in ${LOCAL_SCOPE_SUFFIX}.md, and git TRACKS it: a rename cannot untrack it. Not auto-repaired; the USER decides (git rm --cached, then rename).` : `the card lies in a LOCAL root but its name does not end in ${LOCAL_SCOPE_SUFFIX}.md (every LOCAL card's name does).${renamable ? " Auto-fix renames it, inserting the suffix before .md (id, stamp and slug kept)." : " An archived card is immutable, so fix will not rename it: rename it by hand."}`,
        autofixable: renamable
      });
    }
    if (suffixed && trackedByGit) {
      add({
        rule: "LOCAL-CARD-TRACKED",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `the card's name ends in ${LOCAL_SCOPE_SUFFIX}.md (LOCAL scope) but git TRACKS it: an ignore rule cannot untrack a committed file, so it is pushed with the repository. \`git rm --cached\` it and commit, or drop the suffix and the scope. Not auto-repaired.`,
        autofixable: false
      });
    }
    if (cardScope === "project") {
      for (const field of CARD_REFERENCE_FIELDS) {
        for (const ref of asList(c.fm[field])) {
          const k = normalizeTrddRef(ref.replace(/^TRDD-/i, ""));
          if (!localIds.has(k)) continue;
          add({
            rule: "PROJECT-CITES-LOCAL",
            related: [k],
            // TRDD-T2D3IT36: names the LOCAL card, so `lint <that card>` keeps it
            // An archived citing card is immutable history nobody may edit (G7), so an error would keep the corpus red forever: warn, as the graph rules do.
            severity: c.zone === "archived" ? "warn" : "error",
            id: c.id,
            filePath: c.filePath,
            message: `\`${field}:\` cites TRDD-${k}, a LOCAL card (its name ends in ${LOCAL_SCOPE_SUFFIX}.md): git ignores it, so the reference dangles for every other contributor. A PROJECT card must not cite a LOCAL one; only LOCAL to PROJECT is legal. Not auto-repaired: drop the reference, or make the cited card PROJECT scope.`,
            autofixable: false
          });
        }
      }
    }
    const realCard = corpusIdentity(c.filePath);
    if (realCard !== corpusRealRoot && !realCard.startsWith(corpusRealRoot + path13.sep)) {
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
        message: offFormatFinding(field, c.dateText[field] ?? ""),
        autofixable: true
      });
    }
    if (c.bodyStateClaim) {
      const agrees = bodyClaimAgreesWithColumn(c.bodyStateClaim, c.column);
      const v1Filename = /TRDD-[0-9a-f]{8}-[0-9a-f]{4}-/i.test(path13.basename(c.filePath));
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
        autofixable: agrees && !TERMINAL_DONE2.includes(c.column)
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
    const unknown = isDefinitiveCard(c.column, c.zone) || c.zone === "archived" ? [] : unknownFields(Object.keys(c.fm)).filter((n) => n !== "approval-tier" && !RETIRED_BLOCKER_FIELDS.includes(n));
    if (unknown.length > 0) {
      add({
        rule: "FIELD-UNKNOWN",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `${unknown.map((n) => `\`${n}:\``).join(", ")} ${unknown.length === 1 ? "is no field" : "are no fields"} of a TRDD: the schema is closed and only the USER changes it (spec 3p-trdd-fields-v1). Move what it says into the text`,
        autofixable: false
      });
    }
    const badPhrase = c.zone === "archived" ? null : keyPhraseRefusal(c.fm["key-phrases"]);
    if (badPhrase) {
      add({
        rule: "KEY-PHRASE-MALFORMED",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `\`key-phrases:\` \u2014 ${badPhrase}. The search and the index skip it`,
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
      const day = frontmatterDay(c.dateText["updated"] || c.fm["updated"]);
      const boundaryNote = day ? "" : " (the 2026-07-31 grandfather boundary could not be evaluated: `updated:` is unparseable \u2014 failing open; the boundary reads `updated:` as a proxy for the terminal transition)";
      if (!day || day >= CHECKLIST_GATE_SINCE) {
        const back = restorableColumn(c.fm["pre-block-column"]) || "dev";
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
            message: archived2 ? `is '${c.column}' with ${c.boxes.open} of ${c.boxes.total} acceptance box(es) still unchecked${history}${boundaryNote}` : `is '${c.column}' with ${c.boxes.open} of ${c.boxes.total} acceptance box(es) still unchecked \u2014 a false completion. Either the work is not done (move it back to '${back}') or the box is obsolete: write it as ${OBSOLETE_BOX_FORM}, never silently ticked${boundaryNote}`,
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
    const declares = declaresDependencies(c.fm);
    const dependency = dependencyDefect(c, columnOf);
    if (dependency) {
      const { rule, severity, message: message2, edits, related } = dependency;
      add({ rule, severity, related, id: c.id, filePath: c.filePath, message: message2, autofixable: edits !== null });
    }
    if (!archived && !declares && c.column === "blocked" && allBlockers.length === 0) {
      add({
        rule: "BLOCKED-WITHOUT-BLOCKER",
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: "column is `blocked` but `blocked-by:` is empty \u2014 nothing records what would unblock it, so it can NEVER be noticed as unblocked. A card that cannot be unblocked is a card that is silently abandoned",
        autofixable: false
      });
    }
    if (!archived && c.column === "blocked" && !restorableColumn(c.fm["pre-block-column"])) {
      add({
        rule: "BLOCKED-NO-RESTORE-POINT",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: "blocked without a usable `pre-block-column:` \u2014 when the blocker clears there is no record of where to put it back, so it will land in the wrong column or be forgotten",
        autofixable: false
      });
    }
    const derivedLists = derivedListEdits(c, parentOf);
    if (derivedLists) {
      add({
        rule: "DERIVED-TRDDS-STALE",
        related: [...new Set(["derived-trdds", "npt", "eht"].flatMap((f) => listedIds(c, f)))],
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `\`derived-trdds:\` does not agree with \`npt:\` and \`eht:\`; auto-fix writes ${derivedLists.map(([k, v]) => `${k} ${v}`).join(", ")}`,
        autofixable: true
      });
    }
    const strangers = archived || isDefinitiveCard(c.column, c.zone) ? [] : listedIds(c, "derived-trdds").filter((id) => parentOf(id) !== c.id);
    if (strangers.length > 0) {
      add({
        rule: "DERIVED-PARENT-MISMATCH",
        related: strangers,
        severity: "error",
        id: c.id,
        filePath: c.filePath,
        message: `\`derived-trdds:\` names ${strangers.map((id) => `TRDD-${id}`).join(", ")}, which ${strangers.length === 1 ? "does" : "do"} not name this one in \`parent-trdd:\``,
        autofixable: false
      });
    }
    const retired = RETIRED_BLOCKER_FIELDS.filter((field) => field in c.fm);
    if (retired.length > 0 && !isDefinitiveCard(c.column, c.zone)) {
      add({
        rule: "BLOCKER-FIELD-RETIRED",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: `carries ${retired.map((field) => `\`${field}:\``).join(", ")} \u2014 retired: a blocker is named in \`blocked-by:\`, never found by a command or a pattern. Nothing reads these fields; auto-fix removes them`,
        autofixable: true
      });
    }
    const unblockWhen = c.fm["unblock-when"];
    if (c.column !== "blocked" && Array.isArray(unblockWhen) && unblockWhen.length > 0) {
      add({
        rule: "UNBLOCK-WHEN-INACTIVE",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        message: "has a non-empty `unblock-when:` list outside `column: blocked`; these conditions are inactive",
        autofixable: false
      });
    }
    if (!declares && c.column === "blocked" && allBlockers.length > 0) {
      const unresolved = blockedBy.filter((b) => !refCard(b));
      if (unresolved.length > 0) {
        add({
          rule: "BLOCKER-UNRESOLVED",
          related: unresolved,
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
        } else if (
          // TRDD-1QS56HGG: offline lint cannot prove a non-local blocker cleared.
          // A release is judged ONLY from at least one LOCAL card blocker: an
          // external (`gh:`/cross-project) or `decision:` blocker is never proven
          // cleared offline (its probe is the only judge), so with no local ref
          // `resolved` is empty and the every() below is vacuously true.
          blockedBy.length > 0 && resolved.length === allBlockers.length && resolved.every((r) => SHIPPED.has(r.card.column))
        ) {
          const restore = restorableColumn(c.fm["pre-block-column"]);
          add({
            rule: "BLOCKER-RELEASED",
            related: resolved.map((r) => r.id),
            severity: "error",
            id: c.id,
            filePath: c.filePath,
            message: `\`blocked-by:\` [${resolved.map((r) => `${r.id}:${r.card.column}`).join(", ")}] are ALL terminal-done \u2014 nothing is left holding this block. Restore to \`${restore || "no restore point recorded \u2014 pre-block-column: names no column to restore"}\` (this doctor never auto-moves a card; the release is a decision the owner records)`,
            autofixable: false
          });
        }
      }
    }
    if (NPT_GATED_COLUMNS.includes(c.column)) {
      const openNpt = openNptRefs(c.fm["npt"], refCard);
      if (openNpt.length > 0) {
        add({
          rule: "ORDER-NPT-VIOLATED",
          related: openNpt,
          severity: "error",
          id: c.id,
          filePath: c.filePath,
          message: `is '${c.column}' (dispatch, dev or later) while its NPT(s) ${openNpt.join(", ")} are unfinished \u2014 an NPT must complete BEFORE the parent is put in development. This card is being built/tested/reviewed against a prerequisite that does not exist yet`,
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
          // TRDD-T2D3IT36: the message names the parent, so the finding must be reachable from `lint <parent>`.
          related: [claims[0].parent],
          // An archived card cannot be repaired (D8), so its message names the undo. A claimer that is still open can simply drop
          // the claim; an archived or finished claimer cannot be edited, which leaves a second claim (turns the error into a warning).
          message: c.zone !== "archived" ? `is claimed as an ${claims[0].kind.toUpperCase()} by TRDD-${claims[0].parent} but does not declare \`derived: true\` \u2014 repair the missing half, never delete the half that is there` : `is claimed as an ${claims[0].kind.toUpperCase()} by TRDD-${claims[0].parent} but does not declare \`derived: true\`; this card is archived and cannot be edited. ` + (!isFrozenClaimer(claims[0].parent) ? `To clear it, drop TRDD-${c.id} from the ${claims[0].kind} list of TRDD-${claims[0].parent}, keeping the other entries (\`set ${claims[0].parent} ${claims[0].kind} "[<other ids>]"\` replaces the whole list)` : `TRDD-${claims[0].parent} is archived or finished too, and such a card is not to be edited. To clear it, add TRDD-${c.id} to the eht list of an open card, keeping the entries already there (\`set <open-id> eht "[<existing ids>, ${c.id}]"\` replaces the whole list): that records a second claim, so validate will then report GRAPH-TWO-PARENTS on this card; do it only if that is acceptable`),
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
    if ((approved === true || approved === "rejected") && !fmHas("approval-token") && !fmHas("mandate-token") && rankFloor !== void 0 && rankFloor > AUTHORITY_RANK["none"] && !TERMINAL_DONE2.includes(c.column) && c.zone !== "archived") {
      add({
        rule: "APPROVAL-NO-TOKEN",
        severity: "warn",
        id: c.id,
        filePath: c.filePath,
        // TRDD-XMSRU7BZ: the old text sent a standalone user to another product server and to a verify() function this plugin does not ship. This plugin mints no tokens (approval-token is record-only, TRDD-CEZSHEZI), so the message names only what is true here: the approval rests on the card text, and the approver is the one named in approval-judge, when that field is set.
        message: inProposals ? "records an approval decision but no `approval-token:`/`mandate-token:` \u2014 this plugin mints no tokens, so the approval rests on the text of the card, which anyone with write access can change; in this zone the repair is the approval round-trip itself (approve or refuse the proposal)" : "records an approval decision but no `approval-token:`/`mandate-token:` \u2014 this plugin mints no tokens, so the approval rests on the text of the card, which anyone with write access can change; confirm the decision with the approver named in `approval-judge:` (if that field is missing, APPROVAL-NO-JUDGE reports it)",
        autofixable: false
      });
    }
    const NO_WORK_CLAIMED = /* @__PURE__ */ new Set(["proposal", "superseded", "refused", "cancelled"]);
    if (approved === false && c.column && !NO_WORK_CLAIMED.has(c.column)) {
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
            related: [k],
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
        if (dep && isArchivedUndelivered(dep)) {
          add({
            rule: "GRAPH-BLOCKED-BY-DEFINITIVE",
            related: [dep.id],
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
  for (const v of checkTrddInvariants(nodes, designDir)) {
    const id = normalizeTrddRef(v.id);
    const onArchived = byId.get(id)?.[0]?.zone === "archived";
    add({
      rule: graphRuleCode(v.kind),
      // TRDD-T2D3IT36: the violation lists the other cards its detail names; only set when it names any, so a finding that names none carries no key.
      ...v.related ? { related: v.related } : {},
      severity: GRAPH_WARN_KINDS.has(v.kind) || onArchived ? "warn" : "error",
      id,
      filePath: byId.get(id)?.[0]?.filePath ?? "?",
      message: v.detail,
      autofixable: false
    });
  }
  const errors = findings.filter((f) => f.severity === "error").length;
  return { findings, scanned: cards.length, errors, warnings: findings.length - errors, cardIds: cards.map((c) => c.id) };
}
function findingsOfCard(findings, cardIds, id) {
  const kept = [];
  const corpusLevel = [];
  for (const f of findings) {
    if (f.id === id || f.related?.includes(id)) kept.push(f);
    else if (!cardIds.has(f.id)) corpusLevel.push(f);
  }
  return { kept, corpusLevel };
}
function orderEdges(c) {
  return orderRefs(c.fm);
}
function readyQueueFrom(inputs, outside) {
  const byId = new Map(inputs.map((c) => [c.id, c]));
  const cards = [...byId.values()];
  const isDone = (id) => {
    const c = byId.get(id) ?? outside(id);
    return !c || SHIPPED.has(c.column);
  };
  const unblocks = /* @__PURE__ */ new Map();
  for (const c of cards) {
    if (TERMINAL_DONE2.includes(c.column) || c.zone === "archived") continue;
    for (const dep of c.orderEdges) unblocks.set(dep, (unblocks.get(dep) ?? 0) + 1);
  }
  return cards.filter(
    (c) => c.zone !== "archived" && WORKING_COLUMNS.includes(c.column) && c.column !== "blocked" && !NOT_AGENT_READY_COLUMNS.includes(c.column) && // An approval card whose approver is the USER is the owner's to decide; other approval cards stay (main agent approves inside its mandate).
    !(c.column === "approval" && c.minApproval === "user")
  ).filter((c) => c.orderEdges.every(isDone)).map((c) => ({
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
function gitFirstCommitDate(filePath) {
  try {
    const out = execFileSync2("git", ["log", "--reverse", "--format=%aI", "--", filePath], {
      cwd: path13.dirname(filePath),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    const first = out.split("\n").find(Boolean);
    return first ? first.replace(/([+-]\d{2}):(\d{2})$/, "$1$2") : null;
  } catch {
    return null;
  }
}
function gitTracks(filePath) {
  try {
    execFileSync2("git", ["ls-files", "--error-unmatch", "--", path13.basename(filePath)], {
      cwd: path13.dirname(filePath),
      stdio: ["ignore", "ignore", "pipe"],
      env: { ...process.env, LC_ALL: "C" }
    });
    return true;
  } catch (err) {
    const e = err;
    if (e.status === 1) return false;
    if (e.status === 128 && /not a git repository/i.test(String(e.stderr ?? ""))) return false;
    if (e.code === "ENOENT") return false;
    throw err;
  }
}
function missingSuffixShape(c, corpusScope) {
  if (isLocalScopeName(c.filePath)) return null;
  if (corpusScope === "local") return "local-root";
  if (corpusScope === "project" && String(c.fm["scope"] ?? "").trim() === "local") return "declared-local";
  return null;
}
function localSuffixedPath(filePath) {
  return path13.join(path13.dirname(filePath), path13.basename(filePath).replace(/\.md$/i, `${LOCAL_SCOPE_SUFFIX}.md`));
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
function derivedListEdits(c, parentOf) {
  if (c.zone === "archived" || isDefinitiveCard(c.column, c.zone)) return null;
  const [derived, npt, eht] = ["derived-trdds", "npt", "eht"].map((f) => listedIds(c, f));
  const missing = [...npt, ...eht].filter((id) => !derived.includes(id) && parentOf(id) === c.id);
  const homeless = derived.filter((id) => !npt.includes(id) && !eht.includes(id));
  const edits = [];
  if (missing.length > 0) edits.push(["derived-trdds", idList([...derived, ...missing])]);
  if (homeless.length > 0) edits.push(["eht", idList([...eht, ...homeless])]);
  return edits.length > 0 ? edits : null;
}
function dependencyDefect(c, columnOf) {
  if (c.zone === "archived" || isDefinitiveCard(c.column, c.zone)) return null;
  const exists = (id) => columnOf({ kind: "trdd", id, text: `TRDD-${id}` }) !== null;
  const named2 = orderRefs(c.fm).filter((id) => id !== c.id);
  const related = named2.length > 0 ? named2 : void 0;
  const byWriter = { edits: null, moved: null, repair: "", related };
  const repairedTo = (deps2) => {
    const open2 = openDependencies(deps2, columnOf);
    const { edits, moved } = dependencyEdits({ column: c.column, zone: c.zone, restore: restorableColumn(c.fm["pre-block-column"]) }, open2);
    const repair = `depends-on ${dependencyValue(deps2)}, blocked-by ${dependencyValue(open2)}${moved ? `, column ${moved.from} -> ${moved.to}` : ""}`;
    return { open: open2, moved, repair, related, edits: [["depends-on", dependencyValue(deps2)], ...edits] };
  };
  const npt = refList(c.fm["npt"]).filter((id) => /^[A-Z0-9]{8}$/.test(id) && exists(id)).map((id) => ({ kind: "trdd", id, text: `TRDD-${id}` }));
  const withNpt = (deps2) => [...deps2, ...npt.filter((n) => !deps2.some((d) => d.text === n.text))];
  if (!declaresDependencies(c.fm)) {
    const { deps: deps2, stuck } = dependenciesFromBlockedBy(c.fm["blocked-by"], exists);
    if (stuck.length > 0) {
      return {
        rule: "BLOCKED-BY-BY-HAND",
        severity: "warn",
        message: `\`blocked-by:\` was written by hand and names ${stuck.join(", ")}, which is no TRDD. Create a TRDD for it, then name what this one depends on in \`depends-on:\``,
        ...byWriter
      };
    }
    if (deps2.length > 0) {
      return {
        rule: "BLOCKED-BY-BY-HAND",
        severity: "warn",
        message: "`blocked-by:` was written by hand, without the `depends-on:` it is computed from; auto-fix moves its entries there",
        ...repairedTo(withNpt(deps2))
      };
    }
  }
  const { deps, bad } = dependencyList(c.fm["depends-on"]);
  if (bad.length > 0) {
    return {
      rule: "DEPENDS-ON-INVALID",
      severity: "error",
      message: `\`depends-on:\` holds ${bad.join(", ")} \u2014 an entry is ${DEPENDENCY_FORMS}`,
      ...byWriter
    };
  }
  const unknown = deps.filter((d) => d.kind === "trdd" && !exists(d.id));
  if (unknown.length > 0) {
    return {
      rule: "DEPENDS-ON-INVALID",
      severity: "error",
      message: `\`depends-on:\` names ${unknown.map((d) => d.text).join(", ")}, which is no TRDD of this corpus`,
      ...byWriter
    };
  }
  const full = withNpt(deps);
  if (full.length > deps.length) {
    return {
      rule: "DEPENDS-ON-MISSES-NPT",
      severity: "warn",
      message: `\`npt:\` names ${full.slice(deps.length).map((d) => d.text).join(", ")}, which \`depends-on:\` does not; a prerequisite is a dependency, so auto-fix adds it`,
      ...repairedTo(full)
    };
  }
  if (!declaresDependencies(c.fm)) return null;
  const now = repairedTo(deps);
  const stored = dependencyList(c.fm["blocked-by"]);
  const same2 = stored.bad.length === 0 && dependencyValue([...stored.deps].sort(byText)) === dependencyValue([...now.open].sort(byText));
  if (same2 && !now.moved) return null;
  const what = same2 ? `column is ${c.column}` : `\`blocked-by:\` is ${dependencyValue(stored.deps)}`;
  return {
    rule: "BLOCKED-BY-STALE",
    severity: "error",
    message: `${what}, but of \`depends-on:\` ${now.open.length ? `${now.open.map((d) => d.text).join(", ")} ${now.open.length === 1 ? "is" : "are"} not completed yet` : "everything is completed"}; auto-fix writes ${now.repair}`,
    ...now
  };
}
function cardReferences(c) {
  const out = [];
  for (const field of CARD_REFERENCE_FIELDS) out.push(...localRefList(field, c.fm[field]));
  out.push(...unblockWhenTrddRefs(c.fm["unblock-when"]));
  return out;
}
function referenceNeighbourhood(cards, targetId) {
  const target = normalizeTrddRef(targetId);
  const neighbours = /* @__PURE__ */ new Set([target]);
  const byId = /* @__PURE__ */ new Map();
  for (const c of cards) byId.set(c.id, c);
  const targetCard = byId.get(target);
  if (targetCard) for (const ref of cardReferences(targetCard)) neighbours.add(ref);
  for (const c of cards) if (cardReferences(c).includes(target)) neighbours.add(c.id);
  return neighbours;
}
function fixCorpus(designDir, opts = {}) {
  const { cards } = loadCorpus(designDir);
  const stamp = opts.now ?? isoLocal().iso;
  const results = [];
  const corpusScope = scopeOfDesignDir(designDir);
  const columnOf = columnLookup(designDir);
  const parents = new Map(cards.map((c) => [c.id, optionalRef(c.fm["parent-trdd"])]));
  const parentOf = (id) => parents.get(id) ?? null;
  const claimedBy = /* @__PURE__ */ new Map();
  for (const c of cards) {
    for (const kind of ["npt", "eht"]) {
      for (const child of asList(c.fm[kind])) {
        const k = normalizeTrddRef(child.replace(/^TRDD-/i, ""));
        if (!claimedBy.has(k)) claimedBy.set(k, []);
        claimedBy.get(k).push({ parent: c.id, kind });
      }
    }
  }
  const neighbourhoodTarget = opts.neighbourhoodOf ? normalizeTrddRef(opts.neighbourhoodOf) : null;
  const neighbourhood = neighbourhoodTarget ? referenceNeighbourhood(cards, neighbourhoodTarget) : null;
  for (const c of cards) {
    if (c.parseError) continue;
    if (c.zone === "archived") continue;
    if (!c.column && hidesFinishedColumn(c)) continue;
    if (opts.selector && !opts.selector(c)) continue;
    if (neighbourhood && !neighbourhood.has(c.id)) continue;
    const isTarget = !neighbourhoodTarget || c.id === neighbourhoodTarget;
    const changes = [];
    let semantic = false;
    let renameTo = null;
    let pendingIgnore = null;
    let dependencyWrites = [];
    const record = (kind, msg) => {
      changes.push(msg);
      if (kind === "semantic") semantic = true;
    };
    let text3;
    try {
      text3 = fs10.readFileSync(c.filePath, "utf8");
    } catch (err) {
      if (err?.code === "ENOENT") continue;
      throw err;
    }
    const original = text3;
    const hasFm = /^---\r?\n/.test(text3.replace(/^\uFEFF/, ""));
    if (!hasFm) {
      if (isTarget) {
        const title = c.h1.replace(/^TRDD-[0-9a-fA-F-]+\s+—\s+/, "").trim();
        const created = gitFirstCommitDate(c.filePath) ?? stamp;
        const id = normalizeTrddRef(path13.basename(c.filePath).replace(/^TRDD-(?:\d{8}_\d{6}[+-]\d{4}-)?/, "").slice(0, 8));
        const fm = [
          "---",
          `trdd-id: ${id}`,
          `title: ${headerTitle(title.replace(/:/g, " \u2014"))}`,
          // A card with NO frontmatter can prove nothing about its own approval, so the
          // helper lands it at `backburner` (3P-TRDD-11). It used to be hard-coded `todo`,
          // which since 3.0.0 would assert both "approved" and "designed" about a file whose
          // fields we are inventing in this very block.
          `column: ${defaultColumnForMissing(c.fm)}`,
          `status: ${statusForZone(c.zone)}`,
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
        text3 = fm + text3;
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
          text3 = inHeader(text3, /^status:.*\n/m, "");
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
          text3 = inHeader(text3, /^status:.*$/m, `column: ${mapped}`);
          col = mapped;
          record("semantic", `status: ${statusRaw} \u2192 column: ${mapped} (a column value in the wrong field)`);
        }
        if (!c.column && !statusIsPipelineState) {
          const hasColumnKey = /^column:/m.test(headerPart(text3));
          const fallbackColumn = defaultColumnForMissing(c.fm);
          const next = hasColumnKey ? inHeader(text3, /^column:.*$/m, `column: ${fallbackColumn}`) : inHeader(text3, /^(trdd-id:.*)$/m, `$1
column: ${fallbackColumn}`);
          if (next !== text3) {
            text3 = next;
            col = fallbackColumn;
            record("semantic", `column: ${fallbackColumn} (was missing \u2014 the uncertainty law)`);
          }
        }
        for (const [field, value] of Object.entries(c.fm)) {
          const dt = offFormatDatetime(value);
          if (!dt || !dateFieldRepairable(field, col)) continue;
          const line = new RegExp(`^${field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:.*$`, "m");
          if (!line.test(headerPart(text3))) continue;
          const converted = isoLocal(dt).iso;
          text3 = inHeader(text3, line, `${field}: ${converted}`);
          record("mechanical", `${field}: re-spelled with the mandated local offset (${converted}) \u2014 same instant`);
        }
        if (!isDefinitiveCard(col, c.zone)) {
          for (const field of RETIRED_BLOCKER_FIELDS) {
            const without = removeFrontmatterField(text3, field);
            if (without === text3) continue;
            text3 = without;
            record("mechanical", `${field}: removed \u2014 a blocker is named in blocked-by, never found by a command or a pattern`);
          }
        }
        const derivedLists = isTarget ? derivedListEdits({ ...c, column: col }, parentOf) : null;
        if (derivedLists) {
          for (const [key, value] of derivedLists) text3 = setFrontmatterField(text3, key, value);
          record("semantic", derivedLists.map(([k, v]) => `${k} ${v}`).join(", "));
        }
        const dependency = isTarget ? dependencyDefect({ ...c, column: col }, columnOf) : null;
        if (dependency?.edits) {
          for (const [key, value] of dependency.edits) text3 = value === null ? removeFrontmatterField(text3, key) : setFrontmatterField(text3, key, value);
          dependencyWrites = dependency.edits;
          if (dependency.moved) text3 = appendApprovalLog(text3, `- ${stamp} \u2014 column \u2192 ${dependency.moved.to}. Set by fix from depends-on.`);
          record("semantic", dependency.repair);
        }
        const header = headerPart(text3);
        if (!isDefinitiveCard(col, c.zone) && !/^status:/m.test(header)) {
          const line = `status: ${statusForZone(c.zone)}`;
          const next = /^trdd-id:/m.test(header) ? header.replace(/^(trdd-id:.*)$/m, `$1
${line}`) : header.replace(/^---\r?\n/, (open2) => `${open2}${line}
`);
          if (next !== header) {
            text3 = next + text3.slice(header.length);
            record("mechanical", `${line} (was missing \u2014 design/${c.zone}/ already implies it)`);
          }
        }
        if (c.fm["trdd-id"] && !/^[A-Z0-9]{8}$/.test(String(c.fm["trdd-id"]))) {
          const short = normalizeTrddRef(String(c.fm["trdd-id"]).slice(0, 8));
          text3 = inHeader(text3, /^trdd-id:.*$/m, `trdd-id: ${short}`);
          record("mechanical", `trdd-id \u2192 ${short} (8-char UPPERCASE base36)`);
        }
        if (!c.title) {
          const title = c.h1.replace(/^TRDD-[0-9a-fA-F-]+\s+—\s+/, "").trim();
          if (title) {
            const hasTitleKey = /^title:/m.test(headerPart(text3));
            const line = `title: ${headerTitle(title.replace(/:/g, " \u2014"))}`;
            const next = hasTitleKey ? inHeader(text3, /^title:.*$/m, line) : inHeader(text3, /^(trdd-id:.*)$/m, `$1
${line}`);
            if (next !== text3) {
              text3 = next;
              record("mechanical", "title lifted from the H1");
            }
          }
        }
        const frozen = TERMINAL_DONE2.includes(c.column);
        if (!frozen && c.bodyStateClaim && bodyClaimAgreesWithColumn(c.bodyStateClaim, c.column)) {
          const stripped = removeBodyStateClaimLine(text3);
          if (stripped !== null) {
            text3 = stripped;
            record(
              "mechanical",
              `dropped the body's \`Status: ${c.bodyStateClaim.slice(0, 40)}\` line (a second copy of \`column: ${c.column}\`, free to go stale)`
            );
          }
        }
        if (isLocalScopeName(c.filePath) && String(c.fm["scope"] ?? "").trim() === "project") {
          text3 = inHeader(inHeader(text3, /^scope:.*$/m, "scope: local"), /^project-id:.*\r?\n/m, "");
          record("mechanical", `scope: project \u2192 local, project-id dropped (the file name ends in ${LOCAL_SCOPE_SUFFIX}.md, which makes the card LOCAL)`);
        }
      }
      const claims = claimedBy.get(c.id) ?? [];
      const parentField = normalizeTrddRef(String(c.fm["parent-trdd"] ?? "").replace(/^TRDD-/i, ""));
      if ((isTarget || REFERENCE_CONSISTENCY_RULES.has("DERIVED-FLAG-MISSING")) && c.fm["derived"] !== true && claims.length === 1 && parentField === claims[0].parent) {
        const kind = claims[0].kind;
        text3 = /^derived:/m.test(headerPart(text3)) ? inHeader(text3, /^derived:.*$/m, "derived: true") : inHeader(text3, /^(parent-trdd:.*)$/m, `$1
derived: true
derived-kind: ${kind}`);
        if (!/^derived-kind:/m.test(headerPart(text3))) {
          text3 = inHeader(text3, /^(derived: true)$/m, `$1
derived-kind: ${kind}`);
        }
        record("mechanical", `derived: true + derived-kind: ${kind} (TRDD-${claims[0].parent} lists it in its \`${kind}:\` \u2014 the back-link was missing)`);
      }
    }
    if (isTarget && missingSuffixShape(c, corpusScope) && !gitTracks(c.filePath)) {
      const target = localSuffixedPath(c.filePath);
      if (fs10.existsSync(target)) throw new Error(`the destination ${path13.basename(target)} already exists \u2014 refusing to overwrite it`);
      let ignore = "no-git";
      try {
        ignore = ensureLocalCardIgnored(target, true);
        if (ignore === "would-append" && opts.dryRun !== true) pendingIgnore = target;
      } catch (err) {
        if (!(err instanceof IgnoreNotAchievedError)) throw err;
        ignore = "refused";
        console.error(`fix: ${path13.basename(c.filePath)} not renamed \u2014 ${err.message}`);
      }
      if (ignore !== "refused") {
        renameTo = target;
        const ignoreNote = ignore === "appended" ? " and the .gitignore line was added" : ignore === "would-append" ? opts.dryRun === true ? " and would try to add the .gitignore line (git does not ignore the new name yet)" : " and the .gitignore line is added" : "";
        record("mechanical", `renamed ${path13.basename(c.filePath)} \u2192 ${path13.basename(target)} (a LOCAL card's name ends in ${LOCAL_SCOPE_SUFFIX}.md)${ignoreNote}`);
      }
    }
    if (changes.length > 0) {
      if (semantic) {
        text3 = /^updated:/m.test(headerPart(text3)) ? inHeader(text3, /^updated:.*$/m, `updated: ${stamp}`) : inHeader(text3, /^(created:.*)$/m, `$1
updated: ${stamp}`);
      }
      const refused = headerWriteRefusal(original, text3, c.filePath, { writes: dependencyWrites, fill: ["column", "created"], sameInstant: ["created", "approval-datetime"] }, "verb");
      if (refused) {
        if (opts.onRefused) opts.onRefused(c.id, refused);
        else {
          console.error(`fix: ${c.id} not repaired, ${refused}`);
          results.push({ filePath: c.filePath, id: c.id, changes: [], bumped: false, refused });
        }
        continue;
      }
      if (!opts.dryRun) {
        if (pendingIgnore) {
          try {
            ensureLocalCardIgnored(pendingIgnore, false);
          } catch (err) {
            if (!(err instanceof IgnoreNotAchievedError)) throw err;
            console.error(`fix: ${path13.basename(c.filePath)} not renamed \u2014 ${err.message}`);
            continue;
          }
        }
        atomicWriteSync(fs10.realpathSync(c.filePath), text3);
        if (renameTo) fs10.renameSync(c.filePath, renameTo);
      }
      results.push({ filePath: renameTo ?? c.filePath, id: c.id, changes, bumped: semantic });
    }
  }
  return results;
}
var TERMINAL_DONE2, SEVERITIES, REQUIRED_DATE_FIELDS, dateMissingRule, graphRuleCode, LINT_RULE_LITERALS, LINT_RULE_CODES, CHECKLIST_GATE_SINCE, RETIRED_BLOCKER_FIELDS, asList, headerPart, STATE_DONE_UPPER, STATE_DONE_ANYCASE, STATE_READS_DONE, NOT_AGENT_READY_COLUMNS, CARD_REFERENCE_FIELDS, listedIds, byText, REFERENCE_CONSISTENCY_RULES;
var init_trdd_doctor = __esm({
  "src/lib/trdd-doctor.ts"() {
    init_trdd_body();
    init_trdd_store();
    init_trdd_dependencies();
    init_trdd_fields();
    init_trdd_key_phrases();
    init_trdd_dependency_lookup();
    init_trdd_graph();
    init_trdd_vocabulary();
    init_trdd_vocabulary();
    init_gray_matter_nocache();
    init_trdd_candidate();
    init_kinds();
    init_prrd_init();
    init_edit();
    init_trdd_header_guard();
    init_corpus_identity();
    TERMINAL_DONE2 = [...TERMINAL_DONE];
    SEVERITIES = ["warn", "error"];
    REQUIRED_DATE_FIELDS = ["created", "updated"];
    dateMissingRule = (req) => `${req.toUpperCase()}-MISSING`;
    graphRuleCode = (kind) => `GRAPH-${kind.replace(/([A-Z])/g, "-$1").toUpperCase()}`;
    LINT_RULE_LITERALS = [
      "UNPARSEABLE",
      "FILENAME-MALFORMED",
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
      "BLOCKER-FIELD-RETIRED",
      "FIELD-UNKNOWN",
      "DERIVED-TRDDS-STALE",
      "DERIVED-PARENT-MISMATCH",
      "KEY-PHRASE-MALFORMED",
      "BLOCKED-BY-STALE",
      "BLOCKED-BY-BY-HAND",
      "DEPENDS-ON-INVALID",
      "DEPENDS-ON-MISSES-NPT",
      "BLOCKER-UNRESOLVED",
      "BLOCKER-DECISION-PENDING",
      "BLOCKER-RELEASED",
      "UNBLOCK-WHEN-INACTIVE",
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
      "LOCAL-SUFFIX-MISSING",
      "LOCAL-CARD-TRACKED",
      "PROJECT-CITES-LOCAL"
    ];
    LINT_RULE_CODES = /* @__PURE__ */ new Set([
      ...LINT_RULE_LITERALS,
      ...REQUIRED_DATE_FIELDS.map(dateMissingRule),
      ...VIOLATION_KINDS.map(graphRuleCode)
    ]);
    CHECKLIST_GATE_SINCE = "2026-07-31";
    RETIRED_BLOCKER_FIELDS = ["blocker-probe", "blocker-holds-if", "blocker-probe-canary"];
    asList = (v) => refList(v);
    headerPart = (text3) => text3.slice(0, frontmatterEnd(text3) + 1);
    STATE_DONE_UPPER = /\bRESOLVED\b/;
    STATE_DONE_ANYCASE = /\b(EXECUTION COMPLETE|DEPLOYED \+ LIVE-VERIFIED)\b/i;
    STATE_READS_DONE = {
      test: (text3) => STATE_DONE_UPPER.test(text3) || STATE_DONE_ANYCASE.test(text3)
    };
    NOT_AGENT_READY_COLUMNS = ["backburner", "design_human_review", "human_review"];
    CARD_REFERENCE_FIELDS = ["depends-on", "blocked-by", "npt", "eht", "derived-trdds", "parent-trdd", "supersedes", "superseded-by"];
    listedIds = (c, field) => refList(c.fm[field]).filter((id) => /^[A-Z0-9]{8}$/.test(id));
    byText = (a, b) => a.text < b.text ? -1 : 1;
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
  columnChanged: () => columnChanged,
  duplicateIdRefusal: () => duplicateIdRefusal,
  duplicatedIds: () => duplicatedIds,
  editTrdd: () => editTrdd,
  existingSectionHeadings: () => existingSectionHeadings,
  findTrdd: () => findTrdd,
  findTrddAcrossRoots: () => findTrddAcrossRoots,
  findTrddInSibling: () => findTrddInSibling,
  isoLocal: () => isoLocal,
  listDerived: () => listDerived,
  listTrddFiles: () => listTrddFiles,
  lowerMandate: () => lowerMandate,
  migrateLegacyApprovalTier: () => migrateLegacyApprovalTier,
  misnamedTrddFiles: () => misnamedTrddFiles,
  parseTrddFile: () => parseTrddFile,
  promoteTrdd: () => promoteTrdd,
  reasonTail: () => reasonTail,
  refuseTrdd: () => refuseTrdd,
  refusedApprovalRefusal: () => refusedApprovalRefusal,
  removeFrontmatterField: () => removeFrontmatterField,
  setFrontmatterField: () => setFrontmatterField,
  setTrddField: () => setTrddField,
  trddLockKey: () => trddLockKey,
  unparsedCardRefusal: () => unparsedCardRefusal,
  unsetTrddField: () => unsetTrddField,
  updatedBumpEdits: () => updatedBumpEdits,
  withDependencyLock: () => withDependencyLock,
  withTrddLock: () => withTrddLock
});
import fs11 from "fs";
import path14 from "path";
import { execFileSync as execFileSync3 } from "child_process";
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
function assertDesignDir(designDir) {
  assertCorpusRoot(designDir, TRDD_KIND);
}
function listTrddFiles(designDir, zone) {
  return listDocuments(designDir, TRDD_KIND, zone);
}
function parseTrddFile(filePath, zone) {
  const id = idFromFilename(path14.basename(filePath));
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
function findTrdd(designDir, id) {
  const want = TRDD_KIND.normalizeId(id);
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      if (idFromFilename(path14.basename(file)) === want) {
        return parseTrddFile(file, zone);
      }
    }
  }
  return null;
}
function duplicateIdRefusal(designDir, id, verb) {
  const want = TRDD_KIND.normalizeId(id);
  const files = TRDD_ZONES.flatMap((zone) => listTrddFiles(designDir, zone)).filter((file) => idFromFilename(path14.basename(file)) === want);
  if (files.length < 2) return null;
  return `${verb} refused, nothing written: more than one file carries id ${want} (${files.map((file) => path14.relative(designDir, file)).join(", ")}), so it is not clear which one is meant. Keep one of them under this id: delete the other, or give it a new id by hand (in its file name and in its trdd-id line). Then run the command again`;
}
function misnamedTrddFiles(designDir) {
  const misnamed = { ...TRDD_KIND, isDocument: (name) => /^TRDD-.*\.md$/.test(name) && !TRDD_KIND.isDocument(name) };
  return TRDD_ZONES.flatMap((zone) => listDocuments(designDir, misnamed, zone));
}
function duplicatedIds(designDir) {
  const files = /* @__PURE__ */ new Map();
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      const id = idFromFilename(path14.basename(file));
      if (id) files.set(id, (files.get(id) ?? 0) + 1);
    }
  }
  return [...files].filter(([, count]) => count > 1).map(([id]) => id);
}
function writeRefusal(designDir, trdd, verb) {
  return duplicateIdRefusal(designDir, trdd.id, verb) ?? unparsedCardRefusal(trdd, verb);
}
function unparsedCardRefusal(trdd, verb) {
  if (!trdd?.parseError) return null;
  const head = `could not run \u2014 ${verb} refused, nothing written: ${trdd.id} frontmatter does not parse (${oneLine(trdd.parseError)})`;
  if (isFenceRefusal(trdd.parseError)) return `${head} \u2014 ${unparsedRepairHint(trdd)}`;
  const edit = `\`${toolCommand("trddgrep")} edit\` (guarded line replace)`;
  const finished = finishedRepairOf(trdd.filePath);
  let tail = `only ${edit} can repair it`;
  if (finished === "maybe") tail = `a single broken header line may be repairable with ${edit}, otherwise repair the file by hand`;
  if (finished === "by-hand" || corpusRootOf(trdd.filePath) === null || [LOST_REFUSAL, UNOPENED_REFUSAL].some((lost) => trdd.parseError?.startsWith(lost))) tail = "repair it by hand (see below)";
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
  const zoneDir = path14.dirname(path14.resolve(filePath));
  const zones = TRDD_ZONES;
  return zones.includes(path14.basename(zoneDir)) ? path14.dirname(zoneDir) : null;
}
function unparsedRepairHint(trdd) {
  const parseError = trdd.parseError ?? "";
  if (parseError.startsWith(CR_REFUSAL)) return "to repair it by hand: save that file with LF line ends";
  if (isFenceRefusal(parseError)) {
    return `\`${toolCommand("trddgrep")} edit\` refuses a language fence as well; replace the first line of that file with a bare \`---\` by hand`;
  }
  if (parseError.startsWith(DISPLACED_REFUSAL) && finishedRepairOf(trdd.filePath) === null) {
    const edit2 = `${toolCommand("trddgrep")} edit ${trdd.id} --no-bump --at-line 1`;
    return `to repair it, take the lines above the header away, one at a time: a blank line 1 with \`${edit2} --expect-blank --replace '' --allow-empty-replace\`; one with text first with \`${edit2} --expect '<its text>' --replace '' --allow-empty-replace\`, which leaves it blank`;
  }
  const stray = parseError.startsWith(STRAY_REFUSAL) && finishedRepairOf(trdd.filePath) === null ? /line (\d+) .*line (\d+)/.exec(parseError) : null;
  if (stray) {
    const empty2 = `${toolCommand("trddgrep")} edit ${trdd.id} --no-bump --at-line ${stray[1]} --expect '---' --replace '' --allow-empty-replace`;
    return `look at line ${stray[2]} first. If it is a field of the header, the --- on line ${stray[1]} is a stray one; to repair it, run \`${empty2}\`. If it is a sentence of the text, line ${stray[1]} is right; move the sentence below the first heading by hand`;
  }
  if (parseError.startsWith(LOST_REFUSAL)) return `to repair it by hand: add a line \`---\` right below the last field of the header in ${path14.basename(trdd.filePath)}. Above it no other --- may stand, and no comment with a blank line over it. Between it and the first heading no line may look like a field, such as \`status: ...\``;
  if (parseError.startsWith(UNOPENED_REFUSAL)) return `to repair it by hand: put a line \`---\` right above the first field of the header in ${path14.basename(trdd.filePath)}, as line 1, and take away what stands in its place. If the line named is a sentence of the text and this card has no header, move it below the first heading`;
  const root = corpusRootOf(trdd.filePath);
  const at = Number(/ at line (\d+)/.exec(parseError)?.[1]);
  const stopped = Number.isInteger(at) && at >= 1 ? `the parser stopped at line ${at}; the broken line is at or before it; ` : "";
  if (root === null) {
    const what = stopped ? "the broken line" : "the frontmatter";
    return `${stopped}to repair it by hand: ${path14.basename(trdd.filePath)} is not directly in a proposals/, tasks/ or archived/ folder of a design corpus, so \`${toolCommand("trddgrep")} edit\` cannot reach it; correct ${what} in that file`;
  }
  const finished = finishedRepairOf(trdd.filePath);
  if (finished === "by-hand") {
    return `${stopped}to repair it by hand: the card is finished and \`edit\` cannot repair this header (no closing ---, a "# " line before it, or the card is archived); correct the frontmatter in ${path14.basename(trdd.filePath)}`;
  }
  const edit = `${toolCommand("trddgrep")} --design-dir ${shellQuote(root)} edit ${trdd.id}`;
  const placeholders = `${edit} --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'`;
  if (finished === "maybe") {
    return `${stopped}it may be repairable with edit, otherwise repair the file by hand; the edit form: ${placeholders}`;
  }
  return `${stopped}to repair it: ${placeholders}`;
}
function finishedRepairOf(filePath) {
  let text3;
  try {
    text3 = fs11.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
  const zoneDir = path14.basename(path14.dirname(path14.resolve(filePath)));
  const zone = TRDD_ZONES.includes(zoneDir) ? zoneDir : null;
  if (finishedColumnsIn(text3, zone).length === 0) return null;
  return finishedRepairable(text3, zone) ? "maybe" : "by-hand";
}
function frozenJudgedColumn(trdd) {
  let text3;
  try {
    text3 = fs11.readFileSync(trdd.filePath, "utf-8");
  } catch {
    return trdd.column;
  }
  return opensHeader(text3.split(/\r\n|\r|\n/)[0]) && trdd.column ? trdd.column : finishedColumnsIn(text3, trdd.zone)[0] ?? trdd.column;
}
function frozenRefusal(trdd, what) {
  const column = frozenJudgedColumn(trdd);
  return finishedWriteRefusal(column, trdd.zone, what, column !== trdd.column);
}
function findTrddAcrossRoots(designDir, id) {
  return findTrdd(designDir, id) ?? findTrddInSibling(designDir, id);
}
function findTrddInSibling(designDir, id) {
  const sibling = projectDesignDirForLocal(designDir);
  return sibling ? findTrdd(sibling, id) : null;
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function refuseUnsafe(headerPairs, logPairs = []) {
  const noText = [...headerPairs, ...logPairs].find(([, text3]) => text3 !== void 0 && text3 !== null && typeof text3 !== "string");
  if (noText) return { ok: false, status: 400, error: `refusing ${noText[0]}: it is not text` };
  const judged = [
    ...headerPairs.map(([label, text3]) => [label, text3 === void 0 ? void 0 : String(text3), false]),
    ...logPairs.map(([label, text3]) => [label, text3 === void 0 ? void 0 : String(text3).trim(), true])
  ];
  for (const [label, text3, allowTab] of judged) {
    if (text3 === void 0) continue;
    const unsafe = findUnsafeText(text3, { allowTab });
    if (unsafe) return { ok: false, status: 400, error: `refusing ${label}: it holds ${unsafe}; it must be one line of plain text` };
  }
  return null;
}
function headerRefusal(prevText, nextText, filePath, what, allow = {}) {
  const why = headerWriteRefusal(prevText, nextText, filePath, allow, "verb");
  return why ? { ok: false, status: 409, error: `refusing the ${what}: ${why}` } : null;
}
function spreadRows(lines, at, end) {
  let last = at;
  const isText = /:\s*[|>][-+0-9]*\s*(?:#.*)?$/.test(lines[at]);
  for (let i = at + 1; i < end; i++) {
    if (!isText && /^\s*#/.test(lines[i])) continue;
    if (/^[ \t]+\S|^-(?:\s|$)/.test(lines[i])) last = i;
    else if (lines[i].trim() !== "") {
      if (/^["']?[A-Za-z][\w-]*["']?\s*:/.test(lines[i]) || yamlFragmentParses(lines.slice(at, i).join("\n"))) break;
      last = i;
    }
  }
  return last - at + 1;
}
function setFrontmatterField(content, field, value) {
  if (!FIELD_KEY_GRAMMAR.test(field)) {
    throw classedError("USAGE", "refusing to set a frontmatter field: the name must be a letter then letters, digits, hyphen or underscore");
  }
  const unsafeValue = findUnsafeText(String(value));
  if (unsafeValue) throw classedError("USAGE", `refusing to set a frontmatter field: the value holds ${unsafeValue}; it must be one line of plain text`);
  const lines = content.split("\n");
  const isFence2 = (line2) => line2 !== void 0 && line2.replace(/^\uFEFF/, "").trimEnd() === "---";
  if (!isFence2(lines[0])) {
    throw new NoFrontmatterError("the document does not open with a `---` fence");
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (isFence2(lines[i])) {
      end = i;
      break;
    }
  }
  if (end === -1) {
    throw new NoFrontmatterError("the opening `---` fence is never closed");
  }
  const eol = lines[0].endsWith("\r") ? "\r" : "";
  const re = new RegExp(`^${escapeRe(field)}:`);
  const line = `${`${field}: ${value}`.trimEnd()}${eol}`;
  for (let i = 1; i < end; i++) {
    if (re.test(lines[i])) {
      lines.splice(i, spreadRows(lines, i, end), line);
      return lines.join("\n");
    }
  }
  lines.splice(end, 0, line);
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
        throw classedError("RULE", `cannot bump \`updated:\`: ${err.message}. Pass --no-bump for a raw edit.`);
      }
      throw err;
    }
    if (bumped.length < lines.length) {
      throw classedError(
        "RULE",
        `cannot bump \`updated:\`: its value stands on more than one line. Run \`${toolCommand("trddgrep")} set <id> updated <iso>\` first, or pass --no-bump.`
      );
    }
    if (bumped.length !== lines.length) {
      throw classedError(
        "RULE",
        `cannot bump \`updated:\`: the card has no \`updated:\` field, and inserting one would shift the lines you read. Pass --no-bump, or run \`${toolCommand("trddgrep")} set <id> updated <iso>\` first.`
      );
    }
    const at = bumped.findIndex((l, k) => l !== lines[k]);
    if (at === -1) return [];
    const fenceEnd = lines.findIndex((l, k) => k > 0 && l.trimEnd() === "---");
    const callerOwnsUpdated = edits.some(
      (e) => e.line === at + 1 || e.line - 1 < fenceEnd && /^updated:/.test(after(e) ?? "")
    );
    if (callerOwnsUpdated) return [];
    return [{ line: at + 1, expect: lines[at], replace: bumped[at] }];
  };
}
function removeFrontmatterField(content, field) {
  const lines = content.split("\n");
  const isFence2 = (l) => l !== void 0 && l.replace(/^\uFEFF/, "").trimEnd() === "---";
  if (!isFence2(lines[0])) return content;
  const re = new RegExp(`^${escapeRe(field)}:`);
  const end = lines.findIndex((l, i) => i > 0 && isFence2(l));
  const at = lines.findIndex((l, i) => i > 0 && i < end && re.test(l));
  if (at > 0) lines.splice(at, spreadRows(lines, at, end));
  return lines.join("\n");
}
function appendApprovalLog(content, logLine) {
  return appendToSection(content, "## Approval log", logLine);
}
function reasonTail(text3) {
  const reason = text3.trim();
  if (reason === "") return "";
  return ` ${reason.endsWith(".") ? reason : `${reason}.`}`;
}
function isStateAlias(heading) {
  return heading.replace(/^##\s*/, "").trim().toLowerCase() === "state";
}
function existingSectionHeadings(content) {
  const lines = content.split("\n");
  return lines.slice(headerBodyStart(lines)).filter((l) => /^##\s+\S/.test(l.trimEnd())).map((l) => l.trim());
}
function findHeadingLine(lines, heading) {
  const from = headerBodyStart(lines);
  const fenced = sectionFenceMask(lines);
  const body = lines.slice(from).map((l, i) => fenced[from + i] ? "" : l);
  let at;
  if (isStateAlias(heading)) {
    const re = new RegExp(STATE_HEADING_SOURCE, "i");
    at = body.findIndex((l) => re.test(l.trimEnd()));
  } else {
    const norm = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
    const wanted2 = norm(heading.startsWith("## ") ? heading : `## ${heading}`);
    at = body.findIndex((l) => norm(l) === wanted2);
  }
  return at === -1 ? -1 : from + at;
}
function appendToSection(content, marker, logLine, opts) {
  for (const [label, text3, allowTab] of [["section heading", marker, false], ["log line", logLine, true]]) {
    const unsafe = findUnsafeText(text3, { allowTab });
    if (unsafe) throw classedError("USAGE", `refusing to append: the ${label} holds ${unsafe}; it must be one line of plain text`);
  }
  const create = opts?.create ?? true;
  const lines = content.split("\n");
  const start = findHeadingLine(lines, marker);
  if (start === -1) {
    if (!create) {
      throw new SectionNotFoundError(marker, existingSectionHeadings(content));
    }
    const state = isStateAlias(marker);
    const canonicalMarker = state ? `## \u23F5 STATE \u2014 READ THIS FIRST ON RESUME (authoritative; supersedes the body) \u2014 ${isoLocal().iso.slice(0, 10)}` : marker.startsWith("## ") ? marker : `## ${marker}`;
    const from = headerBodyStart(lines);
    const fencedHere = sectionFenceMask(lines);
    const startsSection = (l, i) => i >= from && !fencedHere[i] && l.startsWith("## ");
    const firstSection = lines.findIndex((l, i) => i > 0 && startsSection(l, i));
    if (state) {
      const leadEnd = firstSection === -1 ? lines.length : firstSection;
      let at = leadEnd;
      while (at > Math.max(1, from) && lines[at - 1].trim() === "") at--;
      lines.splice(at, 0, "", canonicalMarker, "", logLine, ...(lines[at] ?? "").startsWith("## ") ? [""] : []);
      return lines.join("\n");
    }
    const sep = content.endsWith("\n") ? "" : "\n";
    const lastSection = lines.reduce((acc, l, i) => startsSection(l, i) ? i : acc, -1);
    if (lastSection !== -1 && /^##\s+approval log\s*$/i.test(lines[lastSection].trim())) {
      const above = lines.slice(0, lastSection);
      if (above.length > 0 && above[above.length - 1].trim() !== "") above.push("");
      return `${above.join("\n")}
${canonicalMarker}

${logLine}

${lines.slice(lastSection).join("\n")}`;
    }
    return `${content}${sep}
${canonicalMarker}

${logLine}
`;
  }
  const fencedAll = sectionFenceMask(lines);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (!fencedAll[i] && /^#{1,2} /.test(lines[i])) {
      end = i;
      break;
    }
  }
  let insertAt = end;
  while (insertAt > start + 1 && lines[insertAt - 1].trim() === "") insertAt--;
  const gluedToLog = /^##\s+approval log\s*$/i.test((lines[insertAt] ?? "").trim());
  lines.splice(insertAt, 0, logLine, ...gluedToLog ? [""] : []);
  return lines.join("\n");
}
function editTrdd(designDir, id, fields, iso) {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "field edit");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const badKey = Object.keys(fields).find((k) => !FIELD_KEY_GRAMMAR.test(k));
    if (badKey !== void 0) {
      return { ok: false, status: 400, error: "refusing the edit: a field name is a letter then letters, digits, hyphen or underscore (no colon, space, quote or control character)" };
    }
    const unsafe = refuseUnsafe([...Object.entries(fields).map(([k, v]) => [k, v]), ["iso", iso]]);
    if (unsafe) return unsafe;
    const guard = validateTrddFieldEdits(
      { ...fields, updated: iso },
      trdd.frontmatter,
      // Cross-root (TRDD-SEDTR2J8): a LOCAL card may cite a PROJECT card, so the guard must not refuse that ref.
      (refId) => Boolean(findTrddAcrossRoots(designDir, refId)),
      trdd.zone
    );
    if (!guard.ok) return { ok: false, error: guard.error, status: 400 };
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    let content = before;
    for (const [k, v] of Object.entries(fields)) {
      content = setFrontmatterField(content, k, v);
    }
    content = setFrontmatterField(content, "updated", iso);
    const writes = Object.entries(fields).filter(([k]) => k === "column" || k === "approved");
    const refused = headerRefusal(before, content, trdd.filePath, "edit", { writes, fill: ["created-by", "created"] });
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column: trdd.column, filePath: trdd.filePath };
  });
}
function gitTracks2(filePath) {
  try {
    execFileSync3("git", ["ls-files", "--error-unmatch", "--", path14.basename(filePath)], { cwd: path14.dirname(filePath), stdio: "pipe", env: { ...process.env, LC_ALL: "C" } });
    return true;
  } catch (err) {
    const { status, code, stderr } = err;
    if (status === 1 || /not a git repository/.test(String(stderr ?? ""))) return false;
    let dir = path14.resolve(path14.dirname(filePath));
    while (code === "ENOENT" && !fs11.existsSync(path14.join(dir, ".git"))) {
      if (dir === path14.dirname(dir)) return false;
      dir = path14.dirname(dir);
    }
    throw err;
  }
}
function gitMove(from, to) {
  try {
    execFileSync3("git", ["mv", from, to], { cwd: path14.dirname(from), stdio: "pipe" });
  } catch (err) {
    if (!fs11.existsSync(from) && fs11.existsSync(to)) fs11.renameSync(to, from);
    throw err;
  }
}
function gitWords(err) {
  return oneLine(String(err.stderr ?? "") || err.message);
}
function unstagedWarning(filePath) {
  return `the card moved, but git could not stage its changed fields. Stage them before you commit: git -C ${shellQuote(path14.dirname(filePath))} add -- ${shellQuote(path14.basename(filePath))}`;
}
function moveZone(designDir, from, toZone) {
  const toDir = path14.join(designDir, toZone);
  fs11.mkdirSync(toDir, { recursive: true });
  const toPath = path14.join(toDir, path14.basename(from.filePath));
  if (fs11.existsSync(toPath)) {
    throw new Error(`the destination ${path14.basename(toPath)} already exists \u2014 refusing to overwrite it`);
  }
  try {
    if (gitTracks2(from.filePath)) {
      gitMove(from.filePath, toPath);
      return { toPath, tracked: true };
    }
  } catch (err) {
    return { refusal: `git could not move ${path14.relative(designDir, from.filePath)}, so nothing was moved or changed. git says: ${gitWords(err)} Put right what git names, then run the command again` };
  }
  fs11.renameSync(from.filePath, toPath);
  return { toPath, tracked: false };
}
function stageMovedFile(designDir, filePath) {
  try {
    execFileSync3("git", ["add", "-u", "--", filePath], {
      cwd: path14.dirname(designDir),
      stdio: "pipe"
    });
    return true;
  } catch {
    return false;
  }
}
function renamedTrddPath(trdd, newTitle) {
  const base = path14.basename(trdd.filePath);
  const parts = splitTrddFilename(base);
  if (!parts) return null;
  const slug = trddSlugFromTitle(newTitle);
  const nextName = `${parts.prefix}${slug}${parts.suffix}.md`;
  return path14.join(path14.dirname(trdd.filePath), nextName);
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
function renameTrddFile(fromPath, toPath) {
  if (fs11.existsSync(toPath)) {
    throw new Error(`the destination ${path14.basename(toPath)} already exists \u2014 refusing to overwrite it`);
  }
  try {
    if (gitTracks2(fromPath)) {
      gitMove(fromPath, toPath);
      return { tracked: true };
    }
  } catch (err) {
    throw new Error(`git could not rename it, so nothing was changed. git says: ${gitWords(err)} Put right what git names, then run the command again`);
  }
  fs11.renameSync(fromPath, toPath);
  return { tracked: false };
}
function undoRenameTrddFile(designDir, fromPath, toPath, tracked, originalContent) {
  const projectRoot = path14.dirname(designDir);
  try {
    if (tracked) execFileSync3("git", ["mv", toPath, fromPath], { cwd: projectRoot, stdio: "pipe" });
    else fs11.renameSync(toPath, fromPath);
  } catch {
    try {
      fs11.renameSync(toPath, fromPath);
    } catch {
    }
  }
  if (originalContent !== void 0 && fs11.existsSync(fromPath)) {
    try {
      atomicWriteSync(fromPath, originalContent);
    } catch {
    }
  }
}
function trddLockKey(designDir, id) {
  return documentLockKey(designDir, "trdd", TRDD_KIND.normalizeId(id));
}
function withTrddLock(designDir, id, fn) {
  return withJsonLock(trddLockKey(designDir, id), async () => fn());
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
function renderTrddEdit(source, edits, logLine) {
  let content = migrateLegacyApprovalTier(source).content;
  for (const [k, v] of edits) content = v === null ? removeFrontmatterField(content, k) : setFrontmatterField(content, k, v);
  return appendApprovalLog(content, logLine);
}
function editAt(filePath, edits, logLine) {
  const source = fs11.readFileSync(filePath, "utf-8");
  const next = renderTrddEdit(source, edits, logLine);
  const why = headerWriteRefusal(source, next, filePath, { writes: edits }, "verb");
  if (why) throw classedError("RULE", `refusing the write: ${why}`);
  atomicWriteSync(filePath, next);
}
function undoMoveZone(designDir, fromPath, toPath, tracked) {
  const projectRoot = path14.dirname(designDir);
  try {
    if (tracked) execFileSync3("git", ["mv", toPath, fromPath], { cwd: projectRoot, stdio: "pipe" });
    else fs11.renameSync(toPath, fromPath);
  } catch {
    try {
      fs11.renameSync(toPath, fromPath);
    } catch {
    }
  }
}
function editAfterMove(designDir, originalPath, newPath, tracked, edits, logLine) {
  try {
    editAt(newPath, edits, logLine);
  } catch (err) {
    undoMoveZone(designDir, originalPath, newPath, tracked);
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
function columnChanged(trdd, expected) {
  if (expected === void 0 || trdd.column === expected) return null;
  return { ok: false, status: 409, errorClass: "STALE", error: `${trdd.id} is in ${trdd.column ? `column ${trdd.column}` : "no column"}, not ${expected} as expected; nothing was written` };
}
function refusedApprovalRefusal(id) {
  return `${id} was refused, so it cannot be approved as it stands. Propose it again first: \`${toolCommand("trddgrep")} move ${id} proposal\`, then approve it with \`move ${id} planned\``;
}
function promoteTrdd(designDir, id, opts) {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const moved = columnChanged(trdd, opts.expectColumn);
    if (moved) return moved;
    const unsafe = refuseUnsafe([["approver", opts.approver], ["iso", opts.iso]], [["rationale", opts.rationale]]);
    if (unsafe) return unsafe;
    if (trdd.zone !== "proposals") {
      return { ok: false, error: `Only a proposal can be approved; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    if (trdd.column === "refused") return { ok: false, error: refusedApprovalRefusal(trdd.id), status: 409 };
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
    const logLine = `- ${opts.iso} \u2014 APPROVED by ${opts.approver}${reqStr}.${reasonTail(opts.rationale ?? "promoted proposal \u2192 planned")}`;
    const dependencies = await dependencyState(designDir, trdd.frontmatter ?? {});
    const dependency = dependencies ? dependencyEdits({ column: "planned", zone: "tasks", restore: "" }, dependencies.open) : null;
    if (dependency) {
      for (const [key, value] of dependency.edits) {
        if (key === "column") fields[0] = ["column", value];
        else fields.push([key, value]);
      }
    }
    const source = fs11.readFileSync(trdd.filePath, "utf-8");
    const refused = headerRefusal(source, renderTrddEdit(source, fields, logLine), trdd.filePath, "move", { writes: fields });
    if (refused) return refused;
    const zoneMove = moveZone(designDir, trdd, "tasks");
    if ("refusal" in zoneMove) return { ok: false, status: 409, errorClass: "FAILED", error: zoneMove.refusal };
    const { toPath: newPath, tracked } = zoneMove;
    editAfterMove(designDir, trdd.filePath, newPath, tracked, fields, logLine);
    const unstaged = tracked && !stageMovedFile(designDir, newPath);
    return { ok: true, id: trdd.id, from: "proposals", to: "tasks", column: dependency?.moved?.to ?? "planned", filePath: newPath, tracked, ...dependency?.moved ? { dependencyMove: dependency.moved } : {}, ...unstaged ? { cleanupWarning: unstagedWarning(newPath) } : {} };
  });
}
function refuseTrdd(designDir, id, opts) {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const moved = columnChanged(trdd, opts.expectColumn);
    if (moved) return moved;
    const unsafe = refuseUnsafe([["approver", opts.approver], ["iso", opts.iso]], [["reason", opts.reason]]);
    if (unsafe) return unsafe;
    if (trdd.zone !== "proposals") {
      return { ok: false, error: `Only a proposal can be refused; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    const reqStr = minApprovalSuffix(trdd.frontmatter);
    const fields = [["column", "refused"], ["updated", opts.iso]];
    if (!trdd.frontmatter?.status) fields.push(["status", statusForZone("proposals")]);
    const logLine = `- ${opts.iso} \u2014 REFUSED by ${opts.approver}${reqStr}.${reasonTail(opts.reason ?? "refused at proposal gate")}`;
    const source = fs11.readFileSync(trdd.filePath, "utf-8");
    const refused = headerRefusal(source, renderTrddEdit(source, fields, logLine), trdd.filePath, "move", { writes: fields });
    if (refused) return refused;
    editAt(trdd.filePath, fields, logLine);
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
async function dependencyState(designDir, fm) {
  if (!declaresDependencies(fm)) return null;
  const { columnLookup: columnLookup2 } = await Promise.resolve().then(() => (init_trdd_dependency_lookup(), trdd_dependency_lookup_exports));
  const { deps } = dependencyList(fm["depends-on"]);
  return { deps, open: openDependencies(deps, columnLookup2(designDir)) };
}
async function refreshDependents(designDir, id, iso) {
  const changes = [];
  for (const zone of ["tasks", "proposals"]) {
    for (const file of listTrddFiles(designDir, zone)) {
      try {
        if (!fs11.existsSync(file) || !fs11.readFileSync(file, "utf-8").toUpperCase().includes(id)) continue;
        const change = await refreshDependent(designDir, idFromFilename(path14.basename(file)) ?? "", iso, id);
        if (change) changes.push(change);
      } catch (err) {
        console.error(`trddgrep: ${path14.basename(file)} was not updated after TRDD-${id}: ${oneLine(err.message)}`);
      }
    }
  }
  return changes;
}
function refreshDependent(designDir, id, iso, dependency) {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd || trdd.zone === "archived") return null;
    const twice = duplicateIdRefusal(designDir, trdd.id, "the update of blocked-by");
    if (twice) {
      console.error(`trddgrep: ${trdd.id} depends on TRDD-${dependency} and was not updated: ${twice}`);
      return null;
    }
    if (trdd.parseError) {
      if (/depends-on/.test(fs11.readFileSync(trdd.filePath, "utf-8"))) console.error(`trddgrep: ${trdd.id} names TRDD-${dependency} and was not updated: ${oneLine(trdd.parseError)}`);
      return null;
    }
    const state = await dependencyState(designDir, trdd.frontmatter ?? {});
    if (!state?.deps.some((d) => d.kind === "trdd" && d.id === dependency)) return null;
    const { edits, moved } = dependencyEdits(dependencyCard(trdd), state.open);
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    let content = withFields(before, edits);
    if (content === before) return null;
    content = setFrontmatterField(content, "updated", iso);
    if (moved) content = appendApprovalLog(content, `- ${iso} \u2014 column \u2192 ${moved.to}. TRDD-${dependency} changed; blocked-by is now ${dependencyValue(state.open)}.`);
    const refused = headerRefusal(before, content, trdd.filePath, "update of blocked-by", { writes: edits });
    if (refused) {
      console.error(`trddgrep: ${trdd.id} depends on TRDD-${dependency} and was not updated: ${refused.error}`);
      return null;
    }
    atomicWriteSync(trdd.filePath, content);
    return { id: trdd.id, filePath: trdd.filePath, moved };
  });
}
function withFields(content, edits) {
  return edits.reduce((text3, [key, value]) => value === null ? removeFrontmatterField(text3, key) : setFrontmatterField(text3, key, value), content);
}
function withDependencyLock(designDir, fn) {
  const key = trddLockKey(designDir, "DEPENDSO");
  if (!holdsJsonLock((k) => k === key) && holdsJsonLock((k) => path14.basename(k).startsWith(".trdd-lock-"))) {
    return Promise.reject(new Error("the dependency lock must be taken before the lock of a TRDD, never inside it"));
  }
  return withTrddLock(designDir, "DEPENDSO", fn);
}
function withDependents(designDir, id, iso, target, move) {
  const columnNow = () => findTrdd(designDir, id)?.column ?? "";
  if (!SHIPPED.has(target ?? columnNow()) && !SHIPPED.has(columnNow())) return move();
  return withDependencyLock(designDir, async () => {
    const was = columnNow();
    const res = await move();
    if (!res.ok || SHIPPED.has(was) === SHIPPED.has(res.column ?? "")) return res;
    const released = await refreshDependents(designDir, res.id, iso);
    return released.length ? { ...res, released } : res;
  });
}
function listDerived(designDir, parent, child, kind, iso) {
  return withDependencyLock(designDir, () => withTrddLock(designDir, parent, () => {
    const field = kind === "npt" ? "npt" : "derived-trdds";
    const listed = refValues(findTrdd(designDir, parent)?.frontmatter?.[field]);
    return setTrddField(designDir, parent, field, `[${[...listed, `TRDD-${child}`].join(", ")}]`, { iso });
  }));
}
function advanceColumn(designDir, id, column, opts) {
  return withDependents(designDir, id, opts.iso, column, () => advanceColumnOnly(designDir, id, column, opts));
}
function advanceColumnOnly(designDir, id, column, opts) {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "move");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const moved = columnChanged(trdd, opts.expectColumn);
    if (moved) return moved;
    const unsafe = refuseUnsafe([["approver", opts.approver], ["judge", opts.approval?.judge], ["iso", opts.iso]], [["note", opts.note]]);
    if (unsafe) return unsafe;
    const proposalsReproposeOnly = trdd.zone === "proposals" && column === "proposal";
    if (trdd.zone !== "tasks" && !proposalsReproposeOnly) {
      return { ok: false, error: `Only an open (tasks/) TRDD can be advanced, or a proposals/ card re-proposed to column 'proposal'; ${trdd.id} is in ${trdd.zone}`, status: 409 };
    }
    const dependencies = trdd.zone === "tasks" ? await dependencyState(designDir, trdd.frontmatter ?? {}) : null;
    const dependencyWrites = [];
    if (dependencies) {
      let { open: open2 } = dependencies;
      if (column === "blocked" && open2.length === 0) {
        return { ok: false, status: 409, error: `cannot move ${trdd.id} into blocked \u2014 nothing in its depends-on is open. A TRDD is blocked while a TRDD or project it depends on is not completed: name it with \`${toolCommand("trddgrep")} set ${trdd.id} depends-on "[TRDD-<id>]"\`` };
      }
      if (column !== "blocked" && column !== "failed" && open2.length > 0) {
        if (!opts.clearBlocker) {
          return { ok: false, status: 409, error: `cannot move ${trdd.id} to '${column}' \u2014 it depends on ${textsOf(open2)}, not completed yet, so it belongs in blocked. Complete ${open2.length === 1 ? "it" : "them"} first, or, if this TRDD does not depend on ${open2.length === 1 ? "it" : "them"}, take ${open2.length === 1 ? "it" : "them"} out of depends-on (\`--clear-blocker\` takes out all that are open)` };
        }
        const cleared = open2;
        dependencyWrites.push(["depends-on", dependencyValue(dependencies.deps.filter((d) => !cleared.includes(d)))]);
        open2 = [];
      }
      dependencyWrites.push(["blocked-by", dependencyValue(open2)]);
      if (column !== "blocked") dependencyWrites.push(["pre-block-column", null]);
    }
    let clearBlockedBy = false;
    if (!dependencies && trdd.column === "blocked" && column !== "blocked" && column !== "failed") {
      const refs = blockedByRefs(trdd.frontmatter?.["blocked-by"]);
      if (refs.length > 0) {
        if (opts.clearBlocker) {
          clearBlockedBy = true;
        } else {
          const stillOpen = refs.filter((ref) => {
            const blocker = findTrddAcrossRoots(designDir, ref);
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
    const completionRefusal = await completionGateRefusal(designDir, trdd, column);
    if (completionRefusal) return { ok: false, status: 409, error: completionRefusal };
    const nptRefusal = await nptGateRefusal(designDir, trdd, column);
    if (nptRefusal) return { ok: false, status: 409, error: nptRefusal };
    const derivedRefusal = await derivedLinkGateRefusal(designDir, trdd, column);
    if (derivedRefusal) return { ok: false, status: 409, error: derivedRefusal };
    const pathRefusal = DEFINITIVE_COLUMNS.has(column) ? homePathGateRefusal(trdd, opts.note) : null;
    if (pathRefusal) return { ok: false, status: 409, error: pathRefusal };
    const order = orderGate(trdd, column, opts.allowSkip, opts.note);
    if ("refusal" in order) return order.refusal;
    const recorded = (k) => restorableColumn(trdd.frontmatter?.[k]);
    const heldColumn = trdd.column === "blocked" ? recorded("pre-block-column") : trdd.column === "failed" ? recorded("pre-fail-column") : restorableColumn(trdd.column);
    const setPreFailColumn = column === "failed" && trdd.column !== "failed" ? heldColumn : "";
    const dropPreFailColumn = column !== "failed" && trdd.column === "failed";
    let setPreBlockColumn = "";
    if (column === "blocked") {
      if (!dependencies && blockedByRefs(trdd.frontmatter?.["blocked-by"]).length === 0) {
        return {
          ok: false,
          error: `cannot move ${trdd.id} into blocked \u2014 it names nothing it depends on. Use \`${toolCommand("trddgrep")} set ${trdd.id} depends-on "[TRDD-<id>]"\`, which moves it`,
          status: 409
        };
      }
      const { closedBlockerRefs: closedBlockerRefs2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
      const closed = dependencies ? [] : closedBlockerRefs2(trdd.frontmatter?.["blocked-by"], (k) => findTrddAcrossRoots(designDir, k));
      if (closed.length) {
        const why = closed.map(
          (c) => c.reason === "done" ? `${c.ref} is ${c.column} \u2014 a completed TRDD cannot hold a block (lint: danglingBlocker)` : `${c.ref} resolves to no card (lint: unknownBlocker)`
        );
        return {
          ok: false,
          error: `cannot move into blocked \u2014 ${why.join("; ")} (blocked-by is ${JSON.stringify(trdd.frontmatter?.["blocked-by"])}; refs are shown normalized). Drop those refs from blocked-by (keep only open cards, a decision: or a gh: ref), then move`,
          status: 409
        };
      }
      if (trdd.column !== "blocked") setPreBlockColumn = heldColumn || "backburner";
    }
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    let content = before;
    content = migrateLegacyApprovalTier(content).content;
    content = setFrontmatterField(content, "column", column);
    content = setFrontmatterField(content, "updated", opts.iso);
    const designRejected = column === "design" && (heldColumn === "design_ai_review" || heldColumn === "design_human_review");
    if (designRejected) content = setFrontmatterField(content, "last-design-revision", opts.iso);
    const approvalEdits = approvalRecordEdits(
      opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : void 0,
      trdd.frontmatter,
      column
    );
    for (const [k, v] of approvalEdits) {
      content = setFrontmatterField(content, k, v);
    }
    if (!trdd.frontmatter?.status) {
      content = setFrontmatterField(content, "status", statusForZone(trdd.zone));
    }
    if (setPreBlockColumn) {
      content = setFrontmatterField(content, "pre-block-column", setPreBlockColumn);
    }
    if (setPreFailColumn) content = setFrontmatterField(content, "pre-fail-column", setPreFailColumn);
    if (dropPreFailColumn) content = removeFrontmatterField(content, "pre-fail-column");
    let clearNote = "";
    const dropPreBlockColumn = trdd.column === "blocked" && column === "failed";
    if (dropPreBlockColumn) content = removeFrontmatterField(content, "pre-block-column");
    if (dependencyWrites.length) {
      content = withFields(content, dependencyWrites);
      if (dependencyWrites[0][0] === "depends-on") clearNote = ` Took ${textsOf(dependencies.open)} out of depends-on (--clear-blocker).`;
    }
    if (clearBlockedBy) {
      content = setFrontmatterField(content, "blocked-by", "[]");
      content = removeFrontmatterField(content, "pre-block-column");
      clearNote = opts.clearBlocker ? " Cleared blocked-by (--clear-blocker override)." : " Cleared blocked-by (all blockers terminal).";
    }
    content = removeFrontmatterField(content, "verdict-token");
    const who = opts.approver ? ` by ${opts.approver}` : "";
    content = appendApprovalLog(
      content,
      `- ${opts.iso} \u2014 column \u2192 ${column}${who}.${reasonTail(opts.note ?? "")}${clearNote}${order.log}`
    );
    const writes = [["column", column], ...approvalEdits, ["verdict-token", null]];
    if (setPreBlockColumn) writes.push(["pre-block-column", setPreBlockColumn]);
    if (designRejected) writes.push(["last-design-revision", opts.iso]);
    if (clearBlockedBy || dropPreBlockColumn || dependencies && column !== "blocked") writes.push(["pre-block-column", null]);
    if (setPreFailColumn) writes.push(["pre-fail-column", setPreFailColumn]);
    if (dropPreFailColumn) writes.push(["pre-fail-column", null]);
    const refused = headerRefusal(before, content, trdd.filePath, "move", { writes });
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column, filePath: trdd.filePath };
  });
}
async function completionGateRefusal(designDir, trdd, column) {
  if (!COMPLETION_CLAIMING_COLUMNS.has(column)) return null;
  const { toGraphNode: toGraphNode2, openFlockChildren: openFlockChildren2, missingFlockChildren: missingFlockChildren2, flockChildLookup: flockChildLookup2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
  const parent = toGraphNode2(trdd);
  if (parent) {
    const childOf = flockChildLookup2(designDir, (c) => {
      const child = findTrdd(designDir, c);
      return child ? toGraphNode2(child) : null;
    });
    const open2 = openFlockChildren2(parent, childOf);
    if (open2.length > 0) {
      return `${trdd.id} has open npt/eht children: ${open2.join(", ")} \u2014 moving it to '${column}' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes`;
    }
    const missing = missingFlockChildren2(parent, childOf);
    const resolved = missing.map((ref) => ({ ref, card: findTrddAcrossRoots(designDir, ref) }));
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
  const body = trdd.body ?? "";
  const boxes = countAcceptanceBoxes(body);
  if (boxes.total === 0) {
    if (hasAcceptanceHeading(body)) {
      return `${trdd.id} has an Acceptance section but no parseable checkbox. Recover its actual promises, including unmet ones, with a guarded ${toolCommand("trddgrep")} edit, then retry the move`;
    }
    return `${trdd.id} has NO acceptance checklist, so moving it to '${column}' would record a completion that proves nothing: nothing states what the card promised or whether it delivered. Add the actual promises with ${toolCommand("trddgrep")} append and --create, or use a guarded ${toolCommand("trddgrep")} edit if an example heading could match. Then retry the move`;
  }
  if (boxes.open > 0) {
    return `${trdd.id} has ${boxes.open} of ${boxes.total} acceptance box(es) still unchecked \u2014 moving it to '${column}' would be a false completion. Either the work is not done, or the box is obsolete: write it as ${OBSOLETE_BOX_FORM} (never silently ticked)`;
  }
  return null;
}
async function nptGateRefusal(designDir, trdd, column) {
  if (!NPT_GATED_COLUMNS.includes(column)) return null;
  const { openNptRefs: openNptRefs2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
  const open2 = openNptRefs2(trdd.frontmatter?.["npt"], (k) => findTrddAcrossRoots(designDir, k));
  if (open2.length === 0) return null;
  return `${trdd.id} cannot move to '${column}' \u2014 its npt card(s) ${open2.join(", ")} are not complete yet (an NPT must finish BEFORE the card is put in development, owner golden rule 82). Finish them first, or remove them from this card's npt: field if they are not real prerequisites, then move`;
}
function notAsked(id) {
  return (file, why) => {
    if (typeof why !== "string" && !fs11.existsSync(file)) return;
    console.error(`trddgrep: ${path14.basename(file)} cannot be read, so it was not asked whether it lists TRDD-${id}: ${oneLine(typeof why === "string" ? why : why.message)}`);
  };
}
function openHoldersOf(designDir, id) {
  return ["tasks", "proposals"].flatMap(
    (zone) => listTrddFiles(designDir, zone).flatMap((file) => {
      let card = null;
      try {
        const text3 = fs11.readFileSync(file, "utf-8");
        if (text3.toUpperCase().includes(id)) card = parseTrddFile(file, zone);
        if (card?.parseError && /derived-trdds/.test(text3)) notAsked(id)(file, card.parseError);
      } catch (err) {
        notAsked(id)(file, err);
      }
      if (!card || card.id === id || DEFINITIVE_COLUMNS.has(card.column)) return [];
      return refValues(card.frontmatter?.["derived-trdds"]).map(normalizeBlockerRef).includes(id) ? [card.id] : [];
    })
  );
}
async function derivedLinkGateRefusal(designDir, trdd, column, archiving = false) {
  if (!archiving && !DEFINITIVE_COLUMNS.has(column)) return null;
  const derived = trdd.frontmatter?.["derived"] === true;
  const cannot = `${trdd.id} cannot ${DEFINITIVE_COLUMNS.has(column) ? `move to '${column}'` : "be archived"}`;
  const namesParent = String(trdd.frontmatter?.["parent-trdd"] ?? "").trim() !== "";
  const holders = namesParent || !SHIPPED.has(column) ? [] : openHoldersOf(designDir, trdd.id);
  if (holders.length > 0) {
    const [who, parent] = holders.length === 1 ? [`TRDD-${holders[0]} lists`, holders[0]] : [`${holders.map((h) => `TRDD-${h}`).join(" and ")} list`, "<one of them>"];
    const run2 = (rest) => `\`${toolCommand("trddgrep")} ${rest}\``;
    return `${cannot} \u2014 ${who} it in derived-trdds: but it names no parent in parent-trdd:. A finished card cannot be changed, so the two could then only be made to agree by taking it out of the list, which loses the record. If it was created for that TRDD, first run ${run2(`set ${trdd.id} parent-trdd ${parent}`)}, ${run2(`fix ${parent}`)} and ${run2(`fix ${trdd.id}`)}, in this order. If it was not, first take it out of that list`;
  }
  if (!derived && !namesParent) return null;
  const { loadCorpus: loadCorpus2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
  const { normalizeTrddRef: normalizeTrddRef2, refList: refList2, checkTrddInvariants: checkTrddInvariants2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
  const id = normalizeTrddRef2(trdd.id);
  const { cards, nodes } = loadCorpus2(designDir, notAsked(id));
  if (derived) {
    const wrong = checkTrddInvariants2(nodes, designDir).find((v) => v.kind === "kindMismatch" && normalizeTrddRef2(v.id) === id);
    if (!wrong) return null;
    const kind = nodes.find((n) => n.id === wrong.related?.[0])?.npt.map(normalizeTrddRef2).includes(id) ? "npt" : "eht";
    return `${cannot} \u2014 its derived-kind ${wrong.detail}, and a finished card cannot be changed, so its own field could not be put right afterwards. Run \`${toolCommand("trddgrep")} set ${trdd.id} derived-kind ${kind}\` first, then move`;
  }
  const claimers = [];
  for (const card of cards) {
    for (const kind of ["npt", "eht"]) {
      for (const child of refList2(card.fm[kind])) {
        if (normalizeTrddRef2(child.replace(/^TRDD-/i, "")) === id) claimers.push(card.id);
      }
    }
  }
  if (claimers.length !== 1) return null;
  if (normalizeTrddRef2(String(trdd.frontmatter?.["parent-trdd"] ?? "")) !== claimers[0]) return null;
  return `${cannot} \u2014 TRDD-${claimers[0]} lists it in its eht:/npt: but it does not declare derived: true, and an archived card cannot be changed: the doctor's DERIVED-FLAG-MISSING could then be cleared only on open cards, by taking it out of the lists of TRDD-${claimers[0]}, which loses the link, or by a second card that lists it too, which names a parent it does not have (issue 48). Run \`${toolCommand("trddgrep")} fix ${trdd.id}\` first, then move`;
}
function orderGate(trdd, column, allowSkip, reason) {
  if (allowSkip && !reason?.trim()) {
    return { refusal: { ok: false, status: 400, error: "--allow-skip needs --reason <why the columns are skipped>" } };
  }
  const headerless = Object.keys(trdd.frontmatter ?? {}).length === 0;
  const breach = column === trdd.column || headerless ? null : orderBreach(trdd.column ?? "", column, trdd.frontmatter ?? {});
  if (!breach) return { log: "" };
  if (allowSkip) return { log: ` ${breach.log} (--allow-skip).` };
  return { refusal: { ok: false, status: 409, error: `${trdd.id} cannot move from '${trdd.column || "no column"}' to '${column}': ${breach.why}. ${breach.instead}, or pass --allow-skip with --reason <why>` } };
}
function homePathGateRefusal(trdd, logText) {
  const refuse2 = (where) => `refusing to finish or archive ${trdd.id}: ${where} holds a home folder path, or text a release check reads as one (/Users/<name>/ or /home/<name>/, also inside a longer path); start a relative path at that folder without the leading slash, or write the account segment as <name>, in web links and routes too; a real link cannot be kept as written (reopen a finished card with move first; an archived card can no longer be edited)`;
  if (namesAccount(logText ?? ``)) return refuse2(`the reason`);
  const at = fs11.readFileSync(trdd.filePath, `utf-8`).split(`
`).findIndex(namesAccount);
  return at < 0 ? null : refuse2(`line ${at + 1}`);
}
async function soleClaimArchiveRefusal(designDir, trdd) {
  const { normalizeTrddRef: normalizeTrddRef2, refList: refList2 } = await Promise.resolve().then(() => (init_trdd_graph(), trdd_graph_exports));
  const ownChildren = [...refList2(trdd.frontmatter?.["eht"]), ...refList2(trdd.frontmatter?.["npt"])];
  if (ownChildren.length === 0) return null;
  const { loadCorpus: loadCorpus2 } = await Promise.resolve().then(() => (init_trdd_doctor(), trdd_doctor_exports));
  const id = normalizeTrddRef2(trdd.id);
  const cards = loadCorpus2(designDir, notAsked(id)).cards;
  const kept = [];
  for (const ref of ownChildren) {
    const childId = normalizeTrddRef2(ref.replace(/^TRDD-/i, ""));
    const child = cards.find((c) => c.id === childId);
    if (!child || child.zone !== "archived") continue;
    if (child.fm["derived"] === true) continue;
    if (normalizeTrddRef2(String(child.fm["parent-trdd"] ?? "")) !== id) continue;
    kept.push(childId);
  }
  for (const childId of kept) {
    let claimers = 0;
    for (const card of cards) {
      for (const kind of ["npt", "eht"]) {
        for (const child of refList2(card.fm[kind])) {
          if (normalizeTrddRef2(child.replace(/^TRDD-/i, "")) === childId) claimers++;
        }
      }
    }
    if (claimers === 1) {
      return `${trdd.id} cannot be archived \u2014 its eht:/npt: holds the only claim on archived TRDD-${childId}, which lacks derived: true, so once this card is archived that claim can no longer be removed to clear DERIVED-FLAG-MISSING. Remove TRDD-${childId} from this card's eht:/npt: first, then move`;
    }
  }
  return null;
}
async function namedDependencies(designDir, trdd, field, value) {
  const { columnLookup: columnLookup2, dependencyProblem: dependencyProblem2 } = await Promise.resolve().then(() => (init_trdd_dependency_lookup(), trdd_dependency_lookup_exports));
  const fm = trdd.frontmatter ?? {};
  let texts = splitFlowList(value);
  if (field === "npt") {
    let earlier = dependencyList(fm["depends-on"]).deps;
    if (!declaresDependencies(fm)) {
      const old = dependenciesFromBlockedBy(fm["blocked-by"], (x) => findTrddAcrossRoots(designDir, x) !== null);
      if (old.stuck.length) return { ok: false, error: `blocked-by names ${old.stuck.join(", ")}, which is no TRDD. Create a TRDD for it, then name it in depends-on` };
      earlier = old.deps;
    }
    const prefixed = (refs) => refs.map((t) => /^TRDD-/i.test(t) ? t.toUpperCase() : `TRDD-${t.toUpperCase()}`);
    const were = new Set(prefixed(refValues(fm["npt"])));
    texts = [...earlier.map((d) => d.text).filter((t) => !were.has(t)), ...prefixed(texts)];
  }
  const { deps, bad } = dependencyList(texts);
  if (bad.length) return { ok: false, error: `depends-on takes ${DEPENDENCY_FORMS}, not ${bad.map((b) => JSON.stringify(b)).join(", ")}. Something that has no TRDD yet, such as an issue or a decision, gets one first` };
  const problem = dependencyProblem2(designDir, trdd.id, deps);
  return problem ? { ok: false, error: problem } : { ok: true, deps, open: openDependencies(deps, columnLookup2(designDir)) };
}
function flockFaults(child, lists) {
  const faults = /* @__PURE__ */ new Set();
  const inList = (list) => lists[list].includes(child.id);
  const mayLeave = isArchivedUndelivered(child) || child.zone === "archived" && child.frontmatter?.["derived"] !== true;
  if (!mayLeave && !inList("npt") && !inList("eht")) faults.add("in neither list");
  if (!mayLeave && !inList("derived-trdds")) faults.add("not in derived-trdds");
  const kind = child.frontmatter?.["derived-kind"];
  if ((kind === "npt" || kind === "eht") && frozenRefusal(child, "to move") !== null && inList(kind === "npt" ? "eht" : "npt")) {
    faults.add("in the other list");
    if (!inList(kind)) faults.add("only in the other list");
  }
  return faults;
}
function flockRefusal(child, parent, fault) {
  const run2 = (rest) => `\`${toolCommand("trddgrep")} ${rest}\``;
  const state = child.zone === "archived" ? "archived" : "finished";
  if (fault === "in the other list" || fault === "only in the other list") {
    const kind = String(child.frontmatter?.["derived-kind"]);
    return `${child.id} is ${state} and says derived-kind: ${kind}, which cannot be changed there, so it belongs in ${kind} and in no other list`;
  }
  const stays = `${child.id} was created for ${parent} (parent-trdd), so it stays in npt or eht and in derived-trdds. `;
  if (child.zone === "archived") return `${stays}It is archived and was completed, so it holds nothing back, and what it says about its parent never changes`;
  if (frozenRefusal(child, "to leave")) return `${stays}It is finished but can be reopened. To take it out, reopen it first with ${run2(`move ${child.id} <column>`)}`;
  return `${stays}To move it from one list to the other: name it in the new one, take it out of the old one, then run ${run2(`set ${child.id} derived-kind <npt or eht>`)}. If it is not for this TRDD any more, first run ${run2(`set ${child.id} parent-trdd '""'`)} and ${run2(`set ${child.id} derived false`)}`;
}
function derivedEdits(designDir, trdd, field, value) {
  const idsOf = (v) => [...new Set((typeof v === "string" ? splitFlowList(v) : refValues(v)).map(normalizeBlockerRef))];
  const parentOf = (id) => idsOf(findTrddAcrossRoots(designDir, id)?.frontmatter?.["parent-trdd"])[0] ?? "";
  const fm = trdd.frontmatter ?? {};
  const wanted2 = idsOf(value);
  if (field !== "npt") {
    if (wanted2.includes(trdd.id)) return `${field}: a TRDD cannot be derived from itself`;
    const unknown = wanted2.filter((id) => !findTrddAcrossRoots(designDir, id));
    if (unknown.length) return `${field}: ${unknown.join(", ")} names no TRDD of this corpus. Create it first, then name it`;
  }
  const was = { npt: idsOf(fm["npt"]), eht: idsOf(fm["eht"]), "derived-trdds": idsOf(fm["derived-trdds"]) };
  if (field === "derived-trdds") {
    const strangers = wanted2.filter((id) => parentOf(id) !== trdd.id);
    if (strangers.length) return `derived-trdds: ${strangers.join(", ")} does not name ${trdd.id} in parent-trdd. Set that first, or name it in depends-on if it was not created for this TRDD`;
  }
  const leaving = field === "derived-trdds" ? was[field].filter((id) => !wanted2.includes(id)) : [];
  const is = { ...was, [field]: wanted2 };
  if (field === "derived-trdds") is.eht = [...was.eht.filter((id) => !leaving.includes(id)), ...wanted2.filter((id) => !was.npt.includes(id) && !was.eht.includes(id))];
  else {
    const kept = was["derived-trdds"].filter((id) => is.npt.includes(id) || is.eht.includes(id) || !was[field].includes(id));
    is["derived-trdds"] = [.../* @__PURE__ */ new Set([...kept, ...wanted2.filter((id) => parentOf(id) === trdd.id)])];
  }
  for (const id of /* @__PURE__ */ new Set([...was.npt, ...was.eht, ...was["derived-trdds"], ...wanted2])) {
    const child = findTrddAcrossRoots(designDir, id);
    if (!child || parentOf(id) !== trdd.id) continue;
    const before = flockFaults(child, was);
    const fault = [...flockFaults(child, is)].find((f) => !before.has(f));
    if (fault) return `${field}: ${flockRefusal(child, trdd.id, fault)}`;
  }
  const stillFirst = leaving.filter((id) => was.npt.includes(id));
  if (stillFirst.length) return `derived-trdds: ${stillFirst.join(", ")} is in npt too. Take it out of npt first`;
  if (field === "derived-trdds") return [["derived-trdds", idList(wanted2)], ["eht", idList(is.eht)]];
  return is["derived-trdds"].length + was["derived-trdds"].length === 0 ? [] : [["derived-trdds", idList(is["derived-trdds"])]];
}
function setTrddField(designDir, id, field, value, opts = { iso: isoLocal().iso }) {
  const write3 = () => setTrddFieldOnly(designDir, id, field, value, opts);
  return ["depends-on", "npt", "eht", "derived-trdds", "parent-trdd"].includes(field) ? withDependencyLock(designDir, write3) : write3();
}
function lowerMandate(designDir, id, value, opts) {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "set");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, "to lower `mandated-by:`");
    if (archived) return { ok: false, status: 409, error: archived };
    const unsafe = refuseUnsafe([["value", value], ["approver", opts.approver], ["iso", opts.iso]], [["reason", opts.reason]]);
    if (unsafe) return unsafe;
    const titles = Object.keys(AUTHORITY_RANK).join(", ");
    if (!Object.hasOwn(AUTHORITY_RANK, value)) return { ok: false, status: 400, error: `refusing the set: ${JSON.stringify(value)} is no title. Give one of: ${titles}` };
    if (!opts.reason.trim()) return { ok: false, status: 400, error: "refusing the set: say why in --reason" };
    const was = String(trdd.frontmatter?.["mandated-by"] ?? "").trim();
    if (!was) return { ok: false, status: 409, error: `refusing the set: ${trdd.id} has no mandated-by, so there is no claim to lower` };
    const held = was.toLowerCase() === "self" ? "none" : was.toLowerCase();
    const titled = Object.hasOwn(AUTHORITY_RANK, held);
    if (!titled && value !== "none") return { ok: false, status: 409, error: `refusing the set: ${JSON.stringify(was)} is no title, so mandated-by can be lowered only to none` };
    if (titled && AUTHORITY_RANK[value] >= AUTHORITY_RANK[held]) {
      return { ok: false, status: 409, error: `refusing the set: ${JSON.stringify(value)} is not lower than ${JSON.stringify(was)}. mandated-by can only be lowered` };
    }
    const floor = String(trdd.frontmatter?.["min-approval-requirement"] ?? TIER_TO_REQUIREMENT[String(trdd.frontmatter?.["approval-tier"])] ?? "none").trim().toLowerCase();
    const short = AUTHORITY_RANK[value] < (AUTHORITY_RANK[floor] ?? 0) ? ` This is below min-approval-requirement: ${floor}, so this TRDD still needs that approval and lint reports it.` : "";
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    const content = appendApprovalLog(
      setFrontmatterField(before, "mandated-by", value),
      `- ${opts.iso} \u2014 mandated-by lowered from ${was} to ${value} by ${opts.approver}.${reasonTail(opts.reason)}${short}`
    );
    const refused = headerRefusal(before, content, trdd.filePath, "set", { writes: [["mandated-by", value]] });
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, value, column: trdd.column, filePath: trdd.filePath, ...short ? { cleanupWarning: short.trim() } : {} };
  });
}
function keptFieldRefusal(field) {
  if (field === "blocked-by") return blockedByWriteRefusal(toolCommand("trddgrep"));
  if (REQUIRED_FIELDS.has(field)) return `refusing to remove \`${field}:\`: every TRDD has it`;
  if (field === "approved" || RECORD_ONLY_FIELDS.includes(field)) return `refusing to remove \`${field}:\`: it records a decision, and only the command that made the decision writes it`;
  if (LINK_LISTS.has(field)) return `refusing to remove \`${field}:\`: empty it instead, with \`${toolCommand("trddgrep")} set <id> ${field} "[]"\``;
  return null;
}
function unsetTrddField(designDir, id, field, opts) {
  const write3 = () => withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "set");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, `to remove \`${field}:\``);
    if (archived) return { ok: false, status: 409, error: archived };
    if (!FIELD_KEY_GRAMMAR.test(field)) return { ok: false, status: 400, error: "refusing the set: a field name is a letter then letters, digits, hyphen or underscore" };
    const kept = keptFieldRefusal(field);
    if (kept) return { ok: false, status: 409, error: kept };
    const finished = frozenRefusal(trdd, `to remove \`${field}:\``);
    if (finished) return { ok: false, status: 409, error: finished };
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    const migrated = migrateLegacyApprovalTier(before).content;
    let content = removeFrontmatterField(migrated, field);
    if (content === migrated) return { ok: false, status: 409, error: `refusing the set: ${trdd.id} has no \`${field}:\`, so there is nothing to remove` };
    if (opts.bump !== false) content = setFrontmatterField(content, "updated", opts.iso);
    const violations = introducedViolations(candidateFrontmatter(before.split("\n")), candidateFrontmatter(content.split("\n")), trdd.zone);
    if (violations.length) return { ok: false, status: 409, error: `refusing the set \u2014 it would introduce: ${violations.join("; ")}` };
    const refused = headerRefusal(before, content, trdd.filePath, "set");
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column: trdd.column, filePath: trdd.filePath };
  });
  return field === "parent-trdd" ? withDependencyLock(designDir, write3) : write3();
}
function setTrddFieldOnly(designDir, id, field, value, opts) {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "set");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, `to set \`${field}:\``);
    if (archived) return { ok: false, status: 409, error: archived };
    if (field === "column") {
      return {
        ok: false,
        status: 409,
        error: columnSetRefusal()
      };
    }
    if (field === "trdd-id") return { ok: false, status: 409, error: TRDD_ID_REFUSAL };
    if (field === "blocked-by") return { ok: false, status: 409, error: blockedByWriteRefusal(toolCommand("trddgrep")) };
    const finished = field === "superseded-by" || field === "updated" ? null : frozenRefusal(trdd, `to set \`${field}:\``);
    if (finished) return { ok: false, status: 409, error: finished };
    if (!FIELD_KEY_GRAMMAR.test(field)) {
      return { ok: false, status: 400, error: "refusing the set: field and value must be one line, and a field name is a letter then letters, digits, hyphen or underscore (no colon, space, quote or control character)" };
    }
    const unsafeSet = refuseUnsafe([["value", value], ["iso", opts.iso]], [["reason", opts.userOrder]]);
    if (unsafeSet) return unsafeSet;
    if (field === "updated") {
      if (!ISO_OFFSET_RE.test(value)) {
        return { ok: false, status: 409, error: `refusing the set \u2014 updated: ${JSON.stringify(value)} is not ISO 8601 with a local offset (YYYY-MM-DDTHH:MM:SS+HHMM)` };
      }
      const badStamp = updatedValueRefusal(value);
      if (badStamp) return { ok: false, status: 409, error: `refusing the set \u2014 ${badStamp}` };
    }
    const supersededRefusal = field === "superseded-by" ? supersededByListRefusal(value) : null;
    if (supersededRefusal) return { ok: false, status: 400, error: supersededRefusal + supersededWay() };
    if (field === "key-phrases") {
      const bad = keyPhraseRefusal(value);
      if (bad) return { ok: false, status: 400, error: `refusing the set \u2014 ${bad}` };
      value = keyPhrasesValue(value);
    }
    if (field === "parent-trdd") value = writtenId(value);
    if (field === "npt" || field === "eht" || field === "derived-trdds") value = writtenIdList(value);
    const named2 = field === "depends-on" || field === "npt" ? await namedDependencies(designDir, trdd, field, value) : null;
    if (named2 && !named2.ok) return { ok: false, status: 409, error: `refusing the set \u2014 ${named2.error}; nothing was changed` };
    const derived = field === "npt" || field === "eht" || field === "derived-trdds" ? derivedEdits(designDir, trdd, field, value) : null;
    if (typeof derived === "string") return { ok: false, status: 409, error: `refusing the set \u2014 ${derived}; nothing was changed` };
    const before = fs11.readFileSync(trdd.filePath, "utf-8");
    let content = migrateLegacyApprovalTier(before).content;
    content = setFrontmatterField(content, field, value);
    if (derived) content = withFields(content, derived);
    if (opts.bump !== false && field !== "updated") content = setFrontmatterField(content, "updated", opts.iso);
    const violations = introducedViolations(
      candidateFrontmatter(before.split("\n")),
      candidateFrontmatter(content.split("\n")),
      trdd.zone
    );
    if (violations.length) {
      return { ok: false, status: 409, error: `refusing the set \u2014 it would introduce: ${violations.join("; ")}` };
    }
    let dependencyMove;
    const [reads, meant] = [headerFields(content, trdd.filePath), headerFields(`---
${field}: ${value}
---
`, trdd.filePath)];
    const nothing = !/^(?:|null|~|\[\s*\]|""|'')$/i.test(value.trim()) && (meant[field] === void 0 || meant[field] === null || meant[field] === "");
    if (nothing || field !== "title" && fieldDiffers(reads, meant, field)) {
      return { ok: false, status: 409, error: `refusing the set \u2014 the header reads ${JSON.stringify(value)} in ${field} as ${nothing ? "empty" : "another value"}; put the value in quotes` };
    }
    const dependencyWrites = [];
    if (named2) {
      const { edits, moved } = dependencyEdits(dependencyCard(trdd), named2.open);
      dependencyWrites.push(["depends-on", dependencyValue(named2.deps)], ...edits);
      content = withFields(content, dependencyWrites);
      if (moved) {
        dependencyMove = moved;
        content = appendApprovalLog(content, `- ${opts.iso} \u2014 column \u2192 ${moved.to}. ${field} was set; blocked-by is now ${dependencyValue(named2.open)}.`);
      }
    }
    const lowersFloor = field === "min-approval-requirement" && opts.userOrder !== void 0;
    if (lowersFloor) {
      const was = headerFields(migrateLegacyApprovalTier(before).content, trdd.filePath)[field];
      content = appendApprovalLog(content, `- ${opts.iso} \u2014 ${field} changed from ${was ?? "nothing"} to ${value || "nothing"} by user.${reasonTail(opts.userOrder ?? "")}`);
    }
    const headerRefused = headerRefusal(before, content, trdd.filePath, "set", { writes: dependencyWrites, fill: ["created-by", "created"], lowersFloor });
    if (headerRefused) return headerRefused;
    let renamedTo = null;
    let renameTracked = false;
    let stagedRename;
    if (field === "title") {
      if (!titleSurvivesHeader(value)) {
        return { ok: false, status: 409, error: `refusing title for ${trdd.id} \u2014 YAML would not read it back as the same text (a number, a date, true or null, a leading quote, bracket or @, \` #\`, or a space at either end)` };
      }
      const target = renamedTrddPath(trdd, value);
      if (!target) {
        return {
          ok: false,
          status: 409,
          error: `refusing to rename ${trdd.id} \u2014 its filename is not a TRDD filename the slug grammar recognises, so the identifying part cannot be preserved`
        };
      }
      if (target !== trdd.filePath) {
        if (fs11.existsSync(target)) {
          return {
            ok: false,
            status: 409,
            error: `refusing to rename ${trdd.id} \u2014 ${path14.basename(target)} already exists in design/${trdd.zone}/; nothing was changed`
          };
        }
        try {
          renameTracked = renameTrddFile(trdd.filePath, target).tracked;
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
        const top = fs11.realpathSync(
          execFileSync3("git", ["rev-parse", "--show-toplevel"], { cwd: path14.dirname(designDir), encoding: "utf-8", stdio: "pipe" }).trim()
        );
        const dir = fs11.realpathSync(path14.dirname(renamedTo));
        const announced = {
          from: path14.relative(top, path14.join(dir, path14.basename(trdd.filePath))),
          to: path14.relative(top, path14.join(dir, path14.basename(renamedTo)))
        };
        if (!stageMovedFile(designDir, renamedTo)) {
          throw new Error(
            `could not stage the renamed card ${path14.basename(renamedTo)} \u2014 the index would otherwise hold the OLD blob at the NEW path`
          );
        }
        stagedRename = announced;
      }
    } catch (err) {
      if (renamedTo) undoRenameTrddFile(designDir, trdd.filePath, renamedTo, renameTracked, before);
      throw err;
    }
    return {
      ok: true,
      id: trdd.id,
      value: content.match(new RegExp(`^${escapeRe(field)}: (.*)$`, "m"))?.[1] ?? value,
      column: dependencyMove?.to ?? trdd.column ?? "",
      filePath: renamedTo ?? trdd.filePath,
      ...stagedRename ? { stagedRename } : {},
      ...dependencyMove ? { dependencyMove } : {}
    };
  });
}
function appendTrddSection(designDir, id, heading, text3, opts) {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "append");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, "the append");
    if (archived) return { ok: false, status: 409, error: archived };
    const marker = heading.startsWith("## ") ? heading : `## ${heading}`;
    if (/[\r\n\u0000-\u001f]/.test(text3) || /[\r\n\u0000-\u001f]/.test(heading)) {
      return { ok: false, status: 400, error: "the heading and the text must each be one line \u2014 a newline here could open a second `---` fence and everything after it would read as frontmatter" };
    }
    const unsafeAppend = refuseUnsafe([["text", text3], ["heading", heading], ["iso", opts.iso]]);
    if (unsafeAppend) return unsafeAppend;
    const isApprovalLog = marker.replace(/^##\s*/, "").trim().toLowerCase() === "approval log";
    const addsBlock = /^(#{1,6}(\s|$)|```|~~~|<|[-=]+$|([-*+]|\d+[.)])\s+\[[ xX]\])/.test(text3.trim());
    const finished = isApprovalLog && !addsBlock ? null : frozenRefusal(trdd, isApprovalLog ? "an Approval log line that is a heading, a setext underline, a code fence, an HTML opener or a task box" : "the append");
    if (finished) return { ok: false, status: 409, error: finished };
    let content = fs11.readFileSync(trdd.filePath, "utf-8");
    const willCreate = findHeadingLine(content.split("\n"), heading) === -1;
    if (willCreate && !opts.create) {
      return {
        ok: false,
        status: 400,
        errorClass: "NOT-FOUND",
        error: `no section named "${heading}"; existing sections: ${existingSectionHeadings(content).join(", ") || "(none)"} \u2014 pass --create to add it`
      };
    }
    const before = content;
    content = appendToSection(content, marker, text3, { create: true });
    if (opts.bump !== false) content = setFrontmatterField(content, "updated", opts.iso);
    const refused = headerRefusal(before, content, trdd.filePath, "append");
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, content);
    return { ok: true, id: trdd.id, column: trdd.column ?? "", filePath: trdd.filePath, created: willCreate };
  });
}
function checkTrddBox(designDir, id, ordinal, opts) {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "check-box");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const archived = archivedWriteRefusal(trdd.zone, "to change a checkbox");
    if (archived) return { ok: false, status: 409, error: archived };
    const finished = frozenRefusal(trdd, "to change a checkbox");
    if (finished) return { ok: false, status: 409, error: finished };
    const content = fs11.readFileSync(trdd.filePath, "utf-8");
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
    const refused = headerRefusal(content, next, trdd.filePath, "check-box");
    if (refused) return refused;
    atomicWriteSync(trdd.filePath, next);
    return { ok: true, id: trdd.id, column: trdd.column ?? "", filePath: trdd.filePath };
  });
}
function archiveTrdd(designDir, id, opts) {
  return withDependents(designDir, id, opts.iso, opts.state, () => archiveTrddOnly(designDir, id, opts));
}
function archiveTrddOnly(designDir, id, opts) {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id);
    if (!trdd) return { ok: false, error: "TRDD not found", status: 404 };
    const unparsed = writeRefusal(designDir, trdd, "archive");
    if (unparsed) return { ok: false, status: 409, error: unparsed };
    const moved = columnChanged(trdd, opts.expectColumn);
    if (moved) return moved;
    let supersededId;
    if (opts.supersededBy) {
      const parsed = parseSupersededById(opts.supersededBy);
      if (!parsed.ok) return { ok: false, status: 400, error: parsed.reason + supersededWay() };
      supersededId = parsed.id;
    }
    const unsafe = refuseUnsafe([["approver", opts.approver], ["judge", opts.approval?.judge], ["iso", opts.iso], ["state", opts.state]], [["reason", opts.reason]]);
    if (unsafe) return unsafe;
    if (trdd.zone === "archived") {
      return {
        ok: false,
        status: 409,
        error: `${trdd.id} is already archived \u2014 ${archivedWriteRefusal("archived", "a second archive")}. To record that a newer card replaces it, set \`supersedes: [${trdd.id}]\` on the replacement`
      };
    }
    const finalColumn = opts.state ?? trdd.column ?? "";
    if (opts.worktreeOnly === "move" && expectedZone(finalColumn, trdd.frontmatter) !== "archived") {
      return { ok: false, status: 409, error: "--no-stage applies only to moves into archived/" };
    }
    let clearBlockedBy = false;
    const claimsCompletion = COMPLETION_CLAIMING_COLUMNS.has(finalColumn);
    const dependencies = claimsCompletion ? await dependencyState(designDir, trdd.frontmatter ?? {}) : null;
    if (dependencies && dependencies.open.length > 0 && !opts.clearBlocker) {
      return { ok: false, status: 409, error: `cannot move ${trdd.id} to '${finalColumn}' \u2014 it depends on ${textsOf(dependencies.open)}, not completed yet. Complete that first, or take it out of depends-on if this TRDD does not depend on it (\`--clear-blocker\` takes out all that are open)` };
    }
    if (opts.state && (claimsCompletion || opts.clearBlocker) && !dependencies && trdd.column === "blocked") {
      const refs = blockedByRefs(trdd.frontmatter?.["blocked-by"]);
      if (refs.length > 0) {
        if (opts.clearBlocker) {
          clearBlockedBy = true;
        } else {
          const stillOpen = refs.filter((ref) => {
            const blocker = findTrddAcrossRoots(designDir, ref);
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
    const completionRefusal = await completionGateRefusal(designDir, trdd, finalColumn);
    if (completionRefusal) return { ok: false, status: 409, error: completionRefusal };
    const derivedRefusal = await derivedLinkGateRefusal(designDir, trdd, finalColumn, true);
    if (derivedRefusal) return { ok: false, status: 409, error: derivedRefusal };
    const archivePathRefusal = homePathGateRefusal(trdd, opts.reason);
    if (archivePathRefusal) return { ok: false, status: 409, error: archivePathRefusal };
    const order = orderGate(trdd, finalColumn, opts.allowSkip, opts.reason);
    if ("refusal" in order) return order.refusal;
    const soleClaimRefusal = await soleClaimArchiveRefusal(designDir, trdd);
    if (soleClaimRefusal) return { ok: false, status: 409, error: soleClaimRefusal };
    const edits = [["updated", opts.iso], ["status", statusForZone("archived")]];
    if (opts.state) edits.unshift(["column", opts.state]);
    for (const [k, v] of approvalRecordEdits(
      opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : void 0,
      trdd.frontmatter,
      finalColumn
    )) {
      edits.push([k, v]);
    }
    if (opts.state === "superseded" && supersededId) {
      edits.push(["superseded-by", supersededByFlowList(supersededId)]);
    }
    let clearNote = "";
    if (dependencies) {
      const { deps, open: open2 } = dependencies;
      if (open2.length) {
        edits.push(["depends-on", dependencyValue(deps.filter((d) => !open2.includes(d)))]);
        clearNote = ` Took ${textsOf(open2)} out of depends-on (--clear-blocker).`;
      }
      edits.push(["blocked-by", "[]"]);
    }
    if (opts.state && trdd.column === "blocked") edits.push(["pre-block-column", null]);
    if (clearBlockedBy) {
      edits.push(["blocked-by", "[]"]);
      clearNote = opts.clearBlocker ? " Cleared blocked-by (--clear-blocker override)." : " Cleared blocked-by (all blockers terminal).";
    }
    const logLine = opts.state ? `- ${opts.iso} \u2014 ${opts.state.toUpperCase()} by ${opts.approver}.${reasonTail(opts.reason ?? `archived as ${opts.state} (from column ${trdd.column || "none"})`)}${clearNote}${order.log}` : `- ${opts.iso} \u2014 ARCHIVED (column kept: ${finalColumn}) by ${opts.approver}.${reasonTail(opts.reason ?? "archived as-is \u2014 definitive")}`;
    const source = fs11.readFileSync(trdd.filePath, "utf-8");
    const refused = headerRefusal(source, renderTrddEdit(source, edits, logLine), trdd.filePath, "archive", { writes: edits });
    if (refused) return refused;
    const stagedMove = opts.worktreeOnly ? void 0 : moveZone(designDir, trdd, "archived");
    if (stagedMove && "refusal" in stagedMove) return { ok: false, status: 409, errorClass: "FAILED", error: stagedMove.refusal };
    if (!stagedMove) {
      const result = await archiveWorktreeOnly(designDir, trdd.filePath, (source2) => renderTrddEdit(source2, edits, logLine));
      return { ok: true, id: trdd.id, from: trdd.zone, to: "archived", column: finalColumn, ...result, tracked: false };
    }
    const { toPath: newPath, tracked } = stagedMove;
    editAfterMove(designDir, trdd.filePath, newPath, tracked, edits, logLine);
    const unstaged = tracked && !stageMovedFile(designDir, newPath);
    return { ok: true, id: trdd.id, from: trdd.zone, to: "archived", column: finalColumn, filePath: newPath, tracked, ...unstaged ? { cleanupWarning: unstagedWarning(newPath) } : {} };
  });
}
var idFromFilename, STATE_HEADING_SOURCE, SectionNotFoundError, LEGACY_TIER_LABEL, PENDING_COLUMNS, textsOf, dependencyCard, HOME_PATH, NOT_A_PERSON, namesAccount, REQUIRED_FIELDS, LINK_LISTS, supersededWay;
var init_trdd_store = __esm({
  "src/lib/trdd-store.ts"() {
    init_kinds();
    init_store();
    init_gray_matter_nocache();
    init_trdd_edit_guard();
    init_trdd_vocabulary();
    init_trdd_candidate();
    init_column_order();
    init_trdd_body();
    init_trdd_dependencies();
    init_trdd_key_phrases();
    init_json_io();
    init_edit();
    init_trdd_header_guard();
    init_trdd_archive_worktree();
    init_self_name();
    init_finish();
    init_fence_mask();
    init_trdd_vocabulary();
    idFromFilename = trddIdFromFilename;
    STATE_HEADING_SOURCE = String.raw`^##[ \t]*⏵?[ \t]*STATE(?![\w-])(?![ \t]+\w)`;
    SectionNotFoundError = class extends Error {
      constructor(heading, existing) {
        super(`no section named "${heading}"; existing sections: ${existing.length ? existing.join(", ") : "(none)"}`);
        this.name = "SectionNotFoundError";
      }
    };
    LEGACY_TIER_LABEL = { "0": "none", "1": "chief-of-staff", "2": "manager", "3": "user" };
    PENDING_COLUMNS = /* @__PURE__ */ new Set(["proposal", "superseded", "cancelled"]);
    textsOf = (deps) => deps.map((d) => d.text).join(", ");
    dependencyCard = (trdd) => ({
      column: trdd.column,
      zone: trdd.zone,
      restore: restorableColumn(trdd.frontmatter?.["pre-block-column"])
    });
    HOME_PATH = /\/(?:Users|home)\/([^\\/\s<>"'`$*()[\]{}|]+)\/|[A-Za-z]:[\\/][Uu][Ss][Ee][Rr][Ss][\\/]([^\\/\s<>"'`$*()[\]{}|%]+)/g;
    NOT_A_PERSON = new Set(`username user yourname your-name your_name yourusername your-username you me name myuser myname your my xxx victim attacker \u2026 u tester someone default public shared`.split(` `));
    namesAccount = (text3) => [...text3.matchAll(HOME_PATH)].some((m) => {
      const name = (m[1] ?? m[2]).toLowerCase();
      if (name === `all` && /^\s+users(?:[\\/]|$)/i.test(text3.slice((m.index ?? 0) + m[0].length))) return false;
      return !/^\.+$/.test(name) && !NOT_A_PERSON.has(name.replace(/[.,;:]+$/, ``));
    });
    REQUIRED_FIELDS = /* @__PURE__ */ new Set(["trdd-id", "title", "column", "status", "created", "updated", "current-owner", "created-by", "task-type", "min-approval-requirement"]);
    LINK_LISTS = /* @__PURE__ */ new Set(["depends-on", "npt", "eht", "derived-trdds"]);
    supersededWay = () => `. If what replaced it is no TRDD (an issue of another repository, for one), cancel it and say what replaced it: \`${toolCommand("trddgrep")} move <id> cancelled --reason "<what replaced it>"\``;
  }
});

// src/lib/pillar/kanban-export.ts
var kanban_export_exports = {};
__export(kanban_export_exports, {
  FORMATS: () => FORMATS,
  byColumn: () => byColumn,
  readKanban: () => readKanban,
  write: () => write,
  writeCounts: () => writeCounts
});
import fs12 from "node:fs";
function cardOf(trdd, project, scope) {
  const { filePath: file, zone } = trdd;
  const fm = trdd.frontmatter ?? {};
  const dependsOn = fm["depends-on"];
  const parent = refsOf(refValues(fm["parent-trdd"]), true)[0];
  return {
    project,
    scope: scope === "project" && scopeOfDesignDir(file) === "local" ? "local" : scope,
    zone,
    column: String(trdd.column ?? "").trim() || "(none)",
    id: normalizeTrddRef(trdd.id),
    title: String(trdd.title ?? "").trim(),
    priority: normalizePriority(fm.priority) ?? "",
    "task-type": textOf(fm["task-type"]),
    assignee: textOf(fm.assignee),
    created: textOf(fm.created),
    updated: textOf(fm.updated),
    "parent-trdd": parent ?? "",
    "depends-on": refsOf(typeof dependsOn === "string" ? splitFlowList(dependsOn) : refValues(dependsOn), false),
    "blocked-by": refsOf(refValues(fm["blocked-by"]), !declaresDependencies(fm)),
    path: file,
    damaged: trdd.parseError ? trdd.parseError.split("\n")[0] : ""
  };
}
function wanted(trdd, card, { columns, assignee, pattern: pattern2 }) {
  if (card.damaged) return true;
  if (columns && !columns.includes(card.column)) return false;
  if (assignee !== void 0 && assignee !== card.assignee) return false;
  return !pattern2 || [card.id, card.title, String(trdd.frontmatter.labels ?? ""), trdd.body].some((text3) => pattern2.test(text3));
}
function readKanban(designDirs, filter2 = {}) {
  const kanban = { taken: (/* @__PURE__ */ new Date()).toISOString(), projects: [], unread: [], cards: [] };
  const seen = /* @__PURE__ */ new Set();
  for (const dir of designDirs) {
    const ofGroup = groupRefusal(dir);
    if (ofGroup !== null) {
      kanban.unread.push({ path: dir, reason: ofGroup });
      continue;
    }
    let real;
    try {
      real = fs12.realpathSync(dir);
      if (!fs12.statSync(real).isDirectory()) throw new Error("not a folder");
    } catch (err) {
      kanban.unread.push({ path: dir, reason: err.code === "ENOENT" ? "the folder is gone" : err.message });
      continue;
    }
    if (seen.has(real)) continue;
    seen.add(real);
    const project = corpusProjectNames(dir)[0] ?? "";
    if (filter2.project !== void 0 && filter2.project !== project) continue;
    const scope = scopeOfDesignDir(dir);
    const before = kanban.cards.length;
    try {
      for (const zone of TRDD_ZONES) {
        if (filter2.zones && !filter2.zones.includes(zone)) continue;
        for (const file of listTrddFiles(dir, zone)) {
          const trdd = parseTrddFile(file, zone);
          if (!trdd) {
            kanban.unread.push({ path: file, reason: "moved or removed while the folder was read" });
            continue;
          }
          const card = cardOf(trdd, project, scope);
          if (wanted(trdd, card, filter2)) kanban.cards.push(card);
        }
      }
    } catch (err) {
      kanban.unread.push({ path: dir, reason: err.message });
    }
    kanban.projects.push({ project, scope, path: dir, cards: kanban.cards.length - before });
  }
  return kanban;
}
function byColumn(cards) {
  const lanes = /* @__PURE__ */ new Map();
  for (const card of cards) {
    const column = card.damaged ? "damaged" : card.column;
    const lane = lanes.get(column);
    if (lane) lane.push(card);
    else lanes.set(column, [card]);
  }
  const place = (column) => BOARD.includes(column) ? BOARD.indexOf(column) : BOARD.length;
  return [...lanes].sort(([a], [b]) => place(a) - place(b) || a.localeCompare(b));
}
function text2({ projects, cards }) {
  const many = projects.length > 1;
  return byColumn(cards).map(([column, list]) => [`${column} (${list.length})`, ...list.map((c) => `  ${c.id}  ${many ? `${c.project}  ` : ""}${flat(c.damaged ? `${c.title || c.path}: ${c.damaged}` : c.title)}`)].join("\n")).join("\n\n");
}
function xml({ taken, projects, unread, cards }) {
  const attributes = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${markup(String(v))}"`).join("");
  const field = (name, value) => Array.isArray(value) ? value.map((v) => `<${name}>${markup(v)}</${name}>`).join("") : value === "" ? "" : `<${name}>${markup(value)}</${name}>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<kanban schema="1" taken="${taken}">`,
    ...projects.map((p) => `  <project${attributes(p)}/>`),
    ...unread.map((u) => `  <unread${attributes(u)}/>`),
    ...cards.map((c) => `  <card>${FIELDS.map((f) => field(f, c[f])).join("")}</card>`),
    "</kanban>"
  ].join("\n");
}
function md({ taken, cards }) {
  const lanes = byColumn(cards).map(([column, list]) => [`## ${cell(column)} (${list.length})`, "", "| TRDD | Title | Project | Updated |", "|---|---|---|---|", ...list.map((c) => `| ${cell(c.id)} | ${cell(c.damaged || c.title)} | ${cell(c.project)} | ${cell(c.updated)} |`)].join("\n"));
  return [`# Kanban, ${taken}`, ...lanes].join("\n\n");
}
function html({ taken, projects, unread, cards }) {
  const shown = (c) => `<article><code>${markup(c.id)}</code> <small>${markup(c.project)}</small><p>${markup(flat(c.title || c.path))}</p>${c.damaged ? `<p><strong>${markup(c.damaged)}</strong></p>` : ""}${c["blocked-by"].length ? `<p>blocked by ${markup(flat(c["blocked-by"]))}</p>` : ""}<small>${markup(c.updated)}</small></article>`;
  return [
    "<!doctype html>",
    '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kanban</title>',
    `<style>${STYLE}</style></head><body>`,
    `<h1>Kanban</h1><p>TRDDs: ${cards.length}. Design folders: ${projects.length}. Read at ${markup(taken)}.</p>`,
    ...unread.map((u) => `<p><strong>Not read: ${markup(u.path)}, ${markup(u.reason)}</strong></p>`),
    `<main>${byColumn(cards).map(([column, list]) => `<section><h2>${markup(column)} ${list.length}</h2>${list.map(shown).join("")}</section>`).join("\n")}</main>`,
    "</body></html>"
  ].join("\n");
}
function writeCounts({ taken, cards }, json) {
  const counts = [...new Set(cards.map((c) => c.project))].flatMap((project) => byColumn(cards.filter((c) => c.project === project)).map(([column, list]) => ({ project, column, cards: list.length })));
  return json ? JSON.stringify({ schema: 1, taken, counts }, null, 2) : counts.map((c) => `${c.cards}	${c.column}	${c.project}`).join("\n");
}
var FORMATS, FIELDS, textOf, refsOf, BOARD, oneLine2, flat, markup, cell, STYLE, WRITERS, write;
var init_kanban_export = __esm({
  "src/lib/pillar/kanban-export.ts"() {
    init_trdd_store();
    init_trdd_graph();
    init_trdd_dependencies();
    init_trdd_vocabulary();
    init_kinds();
    init_prrd_init();
    init_group_folders();
    FORMATS = ["text", "json", "ndjson", "xml", "html", "md", "tsv"];
    FIELDS = ["project", "scope", "zone", "column", "id", "title", "priority", "task-type", "assignee", "created", "updated", "parent-trdd", "depends-on", "blocked-by", "path", "damaged"];
    textOf = (value) => value instanceof Date ? value.toISOString() : value === null || value === void 0 || typeof value === "object" ? "" : String(value).trim();
    refsOf = (raw, anyCase) => raw.map((ref) => /^TRDD-/i.test(ref) || /^[A-Z0-9]{8}$/.test(anyCase ? ref.toUpperCase() : ref) ? normalizeTrddRef(ref) : ref);
    BOARD = [.../* @__PURE__ */ new Set(["proposal", "planned", ...VALID_COLUMNS])];
    oneLine2 = (text3) => text3.replace(/[\s\p{Cc}]+/gu, " ").trim();
    flat = (value) => oneLine2(Array.isArray(value) ? value.join(", ") : value);
    markup = (text3) => text3.replace(/[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, "\uFFFD").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    cell = (value) => flat(value).replace(/[\\|<>`*_[\]]/g, (c) => `\\${c}`);
    STYLE = `
:root { color-scheme: light dark; --line: #8886; --soft: #8882; }
body { margin: 24px; font: 14px/1.4 system-ui, sans-serif; }
main { display: flex; gap: 16px; align-items: flex-start; width: max-content; }
section { width: 260px; }
h1 { font-size: 20px; } h2 { font-size: 15px; border-bottom: 2px solid var(--line); padding-bottom: 6px; }
article { border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: var(--soft); overflow-wrap: anywhere; }
code { font-weight: 600; } p { margin: 4px 0; } small { opacity: 0.75; }
`;
    WRITERS = {
      text: text2,
      json: (kanban) => JSON.stringify({ schema: 1, ...kanban }, null, 2),
      ndjson: ({ cards }) => cards.map((c) => JSON.stringify(c)).join("\n"),
      xml,
      html,
      md,
      tsv: ({ cards }) => [FIELDS.join("	"), ...cards.map((c) => FIELDS.map((f) => flat(c[f])).join("	"))].join("\n")
    };
    write = (kanban, format2) => WRITERS[format2](kanban);
  }
});

// src/lib/pillar/design-root.ts
var design_root_exports = {};
__export(design_root_exports, {
  findDesignRoot: () => findDesignRoot
});
import fs13 from "fs";
import path15 from "path";
function findDesignRoot(start = process.cwd()) {
  const lexStart = path15.resolve(start);
  const top = gitRoot(lexStart);
  if (top === null) {
    return { designDir: path15.join(lexStart, DESIGN_DIRNAME), rule: "no-git", boundary: null };
  }
  const notFound = {
    designDir: path15.join(lexStart, DESIGN_DIRNAME),
    rule: "not-found",
    boundary: top
  };
  let realTop;
  try {
    realTop = fs13.realpathSync(top);
  } catch {
    return notFound;
  }
  const localSuffix = path15.sep + path15.join(".claude", "local");
  let localDir = null;
  for (let a = lexStart; ; a = path15.dirname(a)) {
    if (a.endsWith(localSuffix)) {
      localDir = a;
      break;
    }
    let realA;
    try {
      realA = fs13.realpathSync(a);
    } catch {
      break;
    }
    if (realA === realTop || path15.dirname(a) === a) break;
  }
  if (localDir === null) {
    try {
      const segs = path15.relative(realTop, fs13.realpathSync(lexStart)).split(path15.sep);
      for (let i = 0; i + 1 < segs.length; i++) {
        if (segs[i] === ".claude" && segs[i + 1] === "local") {
          return { designDir: path15.join(lexStart, DESIGN_DIRNAME), rule: "local-scope", boundary: null };
        }
      }
    } catch {
    }
  }
  let d = lexStart;
  for (; ; ) {
    let realD;
    try {
      realD = fs13.realpathSync(d);
    } catch {
      return notFound;
    }
    const rel = path15.relative(realTop, realD);
    if (rel === ".." || rel.startsWith(".." + path15.sep) || path15.isAbsolute(rel)) return notFound;
    const cand = path15.join(d, DESIGN_DIRNAME);
    if (fs13.existsSync(cand) && fs13.statSync(cand).isDirectory()) {
      if (d === lexStart) return { designDir: cand, rule: "cwd", boundary: localDir ?? top };
      return { designDir: cand, rule: localDir === null ? "walk-up" : "local-walk-up", boundary: localDir ?? top };
    }
    if (localDir !== null && d === localDir) {
      return { designDir: path15.join(localDir, DESIGN_DIRNAME), rule: "local-scope", boundary: localDir };
    }
    if (realD === realTop) return notFound;
    const parent = path15.dirname(d);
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

// src/lib/pillar/correction.ts
var correction_exports = {};
__export(correction_exports, {
  correctFrom: () => correctFrom,
  nearest: () => nearest,
  valueOf: () => valueOf
});
import process3 from "node:process";
function slips(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}
function nearest(typed2, words2) {
  const allowed = typed2.length < 8 ? 1 : 2;
  const near = [...new Set(words2)].map((word) => [slips(typed2, word), word]).filter(([n]) => n > 0 && n <= allowed).sort(([a], [b]) => a - b);
  return near.length > 0 && near[0][0] !== near[1]?.[0] ? near[0][1] : null;
}
function valueOf(option, value, words2, wrong = value, args = process3.argv.slice(2)) {
  const meant = words2.map((word) => value.split(",").map((entry2) => entry2.trim() === wrong ? word : entry2).join(","));
  const joined = args.indexOf(`${option}=${value}`);
  return joined >= 0 ? { index: joined, words: meant.map((word) => `${option}=${word}`) } : { index: args.indexOf(option) + 1, words: meant };
}
function correctFrom(tool, options2, fixed = [], args = process3.argv.slice(2)) {
  offerCorrection(() => {
    const known = new Set(options2);
    const marker = args.indexOf("--");
    const wrong = args.flatMap((arg, index2) => {
      const [name] = arg.split("=");
      const place = fixed.find((f) => f.index === index2);
      if (place) return place.words.includes(arg) ? [] : [{ index: index2, right: nearest(arg, place.words) }];
      if (!name.startsWith("--") || arg === "--" || marker >= 0 && index2 > marker || known.has(name)) return [];
      const right2 = nearest(name, known);
      return [{ index: index2, right: right2 && right2 + arg.slice(name.length) }];
    });
    const [only] = wrong;
    if (wrong.length !== 1 || only.right === null) return null;
    const { index, right } = only;
    const command = [toolCommand(tool), ...args.map((arg, i) => shellWord(i === index ? right : arg))].join(" ");
    return command.length <= LONGEST ? command : `${shellWord(right)} instead of ${shellWord(args[index])}`;
  });
}
var LONGEST;
var init_correction = __esm({
  "src/lib/pillar/correction.ts"() {
    init_finish();
    init_self_name();
    LONGEST = 300;
  }
});

// src/lib/pillar/plugin-version.ts
var plugin_version_exports = {};
__export(plugin_version_exports, {
  PLUGIN_NAME: () => PLUGIN_NAME,
  versionLine: () => versionLine
});
function versionLine() {
  return `${PLUGIN_NAME} ${"0.3.0"}`;
}
var PLUGIN_NAME;
var init_plugin_version = __esm({
  "src/lib/pillar/plugin-version.ts"() {
    PLUGIN_NAME = "3-pillars-tasks-management";
  }
});

// src/scripts/kanbangrep.mjs
import path16 from "node:path";
import process4 from "node:process";
import { parseArgs } from "node:util";
var { makeStdioPipeSafe: makeStdioPipeSafe2 } = await Promise.resolve().then(() => (init_stdio(), stdio_exports));
makeStdioPipeSafe2("kanbangrep");
var ending = await Promise.resolve().then(() => (init_finish(), finish_exports));
var finish2 = ending.finish;
var { askForErrorClass: askForErrorClass2, classedError: classedError2, classOfError: classOfError2, ERROR_CLASSES: ERROR_CLASSES2 } = ending;
var { FORMATS: FORMATS2, readKanban: readKanban2, write: write2, writeCounts: writeCounts2 } = await Promise.resolve().then(() => (init_kanban_export(), kanban_export_exports));
var { TRDD_ZONES: TRDD_ZONES2, assertDesignDir: assertDesignDir2 } = await Promise.resolve().then(() => (init_trdd_store(), trdd_store_exports));
var { VALID_COLUMNS: VALID_COLUMNS2 } = await Promise.resolve().then(() => (init_trdd_vocabulary(), trdd_vocabulary_exports));
var { findDesignRoot: findDesignRoot2 } = await Promise.resolve().then(() => (init_design_root(), design_root_exports));
var { groupRefusal: groupRefusal2 } = await Promise.resolve().then(() => (init_group_folders(), group_folders_exports));
var { inScratchDevFolder: inScratchDevFolder2, readRegistry: readRegistry2, registryPath: registryPath2 } = await Promise.resolve().then(() => (init_registry(), registry_exports));
var { toolCommand: toolCommand2 } = await Promise.resolve().then(() => (init_self_name(), self_name_exports));
var { correctFrom: correctFrom2, valueOf: valueOf2 } = await Promise.resolve().then(() => (init_correction(), correction_exports));
var { versionLine: versionLine2 } = await Promise.resolve().then(() => (init_plugin_version(), plugin_version_exports));
var run = toolCommand2("kanbangrep");
var HELP = `${run} - the TRDDs of one project or of all, by column (it only reads)

  The TRDD files are the kanban. This prints a picture of them, taken at the moment of the call; it keeps nothing.

  ${run}                          the project of this folder
  ${run} --all                    every project that the tools have seen on this machine,
                           without scratch copies in a *_dev folder of a Git work tree
  ${run} --design-dir DIR         this design folder; may be given several times
  ${run} [...] PATTERN            only the TRDDs with a match in their id, title, labels or text, as trddgrep searches:
                                   a regular expression, upper and lower case alike, several words as one phrase

  --column C[,D]     only these columns
  --zone Z[,Y]       only these folders: ${TRDD_ZONES2.join(", ")}
  --project NAME     only this project (with --all)
  --assignee WHO     only the TRDDs of this assignee
  --format F         ${FORMATS2.join(", ")}
  --counts           how many TRDDs each column holds: count, column, project (TAB rows, or --format json)
  --error-class      a refusal ends with error-class: <CLASS> on stderr (${ERROR_CLASSES2.join(", ")})
  --version

  json, ndjson, xml and tsv hold every field; tsv has a first line with their names. A TRDD whose header cannot be read is in the
  output, with the reason, whatever filter is given, and the exit code is 3, as for a folder or a file that could not be read.
  Exit codes: 0 ok, 1 no TRDD matches, 2 could not run, 3 partial answer. To change a TRDD use trddgrep.
`;
var refuse = (message2) => {
  console.error(`kanbangrep: ${message2} - see \`${run} help\``);
  finish2(2, "USAGE");
};
askForErrorClass2(process4.argv.includes("--error-class"));
var string = (
  /** @type {const} */
  { type: "string" }
);
var boolean = (
  /** @type {const} */
  { type: "boolean" }
);
var options = (
  /** @type {const} */
  {
    all: boolean,
    "design-dir": { type: "string", multiple: true },
    column: string,
    zone: string,
    project: string,
    assignee: string,
    format: string,
    counts: boolean,
    "error-class": boolean,
    help: { type: "boolean", short: "h" },
    version: boolean
  }
);
var OPTIONS = Object.keys(options).map((name) => `--${name}`);
correctFrom2("kanbangrep", OPTIONS);
var given = {};
var words = [];
try {
  const parsed = parseArgs({ allowPositionals: true, options });
  given = parsed.values;
  words = parsed.positionals;
} catch (err) {
  refuse(
    /** @type {Error} */
    err.message.split("\n")[0]
  );
}
if (given.version) {
  console.log(versionLine2());
  process4.exit(0);
}
if (given.help || words.length === 1 && words[0] === "help") {
  console.log(HELP);
  process4.exit(0);
}
var pattern;
try {
  if (words.length) pattern = new RegExp(words.join(" "), "i");
} catch (err) {
  refuse(`invalid search pattern: ${/** @type {Error} */
  err.message}`);
}
var format = given.format ?? "text";
var listOf = (value, legal, flag) => {
  if (value === void 0) return void 0;
  const names = value.split(",").map((s) => s.trim());
  const bad = names.find((name) => !legal.includes(name));
  if (bad !== void 0) {
    correctFrom2("kanbangrep", OPTIONS, [valueOf2(flag, value, legal, bad)]);
    refuse(`${flag} takes ${legal.join(", ")}, not ${JSON.stringify(bad)}`);
  }
  return names;
};
var [picked] = listOf(format, FORMATS2, "--format") ?? [];
if (format.includes(",")) refuse("--format takes one format");
var filter = { columns: listOf(given.column, VALID_COLUMNS2, "--column"), zones: listOf(given.zone, TRDD_ZONES2, "--zone"), project: given.project, assignee: given.assignee, pattern };
if (given.all && given["design-dir"]) refuse("--all and --design-dir exclude each other");
if (given.counts && !["text", "tsv", "json"].includes(format)) refuse("--counts prints text, tsv or json");
try {
  let folders;
  if (given.all) {
    const registry = await readRegistry2();
    if (!registry.ok) throw new Error(`cannot read ${registryPath2()}: ${registry.error}`);
    const listed = Object.values(registry.corpora).map((entry2) => entry2.path);
    folders = listed.filter((dir) => !inScratchDevFolder2(dir));
    if (folders.length < listed.length) console.error(`kanbangrep: ${listed.length - folders.length} scratch copies in a *_dev folder left out; trddgrep index-verify --prune drops them from the list`);
  } else {
    folders = (given["design-dir"] ?? [findDesignRoot2().designDir]).map((dir) => path16.resolve(dir));
    for (const dir of folders) {
      const ofGroup = groupRefusal2(dir);
      if (ofGroup !== null) throw classedError2("RULE", ofGroup);
      assertDesignDir2(dir);
    }
  }
  const kanban = readKanban2(folders, filter);
  const broken = kanban.unread.filter((u) => u.reason !== "the folder is gone");
  for (const { path: dir, reason } of broken) console.error(`kanbangrep: not read: ${dir}: ${reason}`);
  if (kanban.unread.length > broken.length) console.error(`kanbangrep: ${kanban.unread.length - broken.length} registered folder(s) are gone; json and xml name them`);
  const damaged = kanban.cards.filter((card) => card.damaged);
  for (const card of damaged) console.error(`kanbangrep: ${card.id} cannot be read: ${card.path}: ${card.damaged}`);
  const output = given.counts ? writeCounts2(kanban, format === "json") : write2(
    kanban,
    /** @type {import('../lib/pillar/kanban-export.ts').Format} */
    picked
  );
  if (output) console.log(output);
  if (damaged.length || broken.length) finish2(3, "PARTIAL");
  if (kanban.cards.length === 0) {
    console.error(given.all && folders.length === 0 ? "kanbangrep: no project is known yet: trddgrep puts one on the list the first time it runs there, but never one in a temporary folder" : "kanbangrep: no TRDD matches");
    finish2(1, "ANSWER");
  }
} catch (err) {
  console.error(`kanbangrep: could not run - ${/** @type {Error} */
  err?.message ?? err}`);
  finish2(2, classOfError2(err));
}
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
*/
