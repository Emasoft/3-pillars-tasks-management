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
import fs2 from "fs";
import os from "os";
import path2 from "path";
function accountHome() {
  try {
    return [os.userInfo().homedir];
  } catch {
    return [];
  }
}
function onDisk(target) {
  const rest = [];
  for (let at = path2.resolve(target); ; at = path2.dirname(at)) {
    try {
      return path2.join(fs2.realpathSync.native(at), ...rest);
    } catch {
      if (path2.dirname(at) === at) return path2.resolve(target);
      rest.unshift(path2.basename(at));
    }
  }
}
function identity(folder) {
  try {
    const { dev, ino } = fs2.statSync(folder, { bigint: true });
    return `${dev}:${ino}`;
  } catch {
    return void 0;
  }
}
function belowSame(base, target) {
  const missing = [];
  let there = path2.resolve(base);
  let wanted = identity(there);
  while (wanted === void 0 && path2.dirname(there) !== there) {
    missing.unshift(path2.basename(there).toLowerCase());
    there = path2.dirname(there);
    wanted = identity(there);
  }
  if (wanted === void 0) return null;
  for (const spelled of [path2.resolve(target), onDisk(target)]) {
    const below = [];
    for (let at = spelled; path2.dirname(at) !== at; at = path2.dirname(at)) {
      below.unshift(path2.basename(at));
      if (below.length > missing.length && identity(path2.dirname(at)) === wanted && missing.every((name, each) => below[each].toLowerCase() === name)) return below[missing.length];
    }
  }
  return null;
}
function belowByClimbing(base, target) {
  const wanted = identity(base);
  if (wanted === void 0) return null;
  const nameOf = (group) => {
    try {
      return fs2.readdirSync(base).find((name) => identity(path2.join(base, name)) === group) ?? "?";
    } catch {
      return "?";
    }
  };
  let at = path2.resolve(target);
  while (identity(at) === void 0 && path2.dirname(at) !== at) at = path2.dirname(at);
  for (let here = identity(at); here !== void 0; ) {
    at += "/..";
    const above = identity(at);
    if (above === wanted) return nameOf(here);
    if (above === here) return null;
    here = above;
  }
  return null;
}
function groupOf(target, home = os.homedir()) {
  for (const groups of [home, ...accountHome()].map((dir) => path2.join(dir, ...FOLDER))) {
    const inside = belowSame(groups, target) ?? belowByClimbing(groups, target);
    if (inside !== null) return inside;
    for (const [base, at] of [[path2.resolve(groups), path2.resolve(target)], [onDisk(groups), onDisk(target)]]) {
      if (at.toLowerCase().startsWith(base.toLowerCase() + path2.sep)) return at.split(path2.sep)[base.split(path2.sep).length];
    }
  }
  return null;
}
var FOLDER;
var init_group_folders = __esm({
  "src/lib/pillar/group-folders.ts"() {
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
function trddIdFromFilename(name) {
  const v2 = name.match(TRDD_V2_FILENAME_RE);
  if (v2) return v2[2].toUpperCase();
  const v1 = name.match(TRDD_V1_FILENAME_RE);
  return v1 ? v1[2].toUpperCase() : null;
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
    module.exports = function(input, options) {
      if (typeof options === "function") {
        options = { parse: options };
      }
      var file = toObject(input);
      var defaults = { section_delimiter: "---", parse: identity2 };
      var opts = extend({}, defaults, options);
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
    function identity2(val) {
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
    function Type(tag, options) {
      options = options || {};
      Object.keys(options).forEach(function(name) {
        if (TYPE_CONSTRUCTOR_OPTIONS.indexOf(name) === -1) {
          throw new YAMLException('Unknown option "' + name + '" is met in definition of "' + tag + '" YAML type.');
        }
      });
      this.tag = tag;
      this.kind = options["kind"] || null;
      this.resolve = options["resolve"] || function() {
        return true;
      };
      this.construct = options["construct"] || function(data) {
        return data;
      };
      this.instanceOf = options["instanceOf"] || null;
      this.predicate = options["predicate"] || null;
      this.represent = options["represent"] || null;
      this.defaultStyle = options["defaultStyle"] || null;
      this.styleAliases = compileStyleAliases(options["styleAliases"] || null);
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
    var MAX_SEQ_KEY_ITEMS = 20;
    var MAX_SEQ_KEY_LENGTH = 256;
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
    function State(input, options) {
      this.input = input;
      this.filename = options["filename"] || null;
      this.schema = options["schema"] || DEFAULT_FULL_SCHEMA;
      this.onWarning = options["onWarning"] || null;
      this.legacy = options["legacy"] || false;
      this.json = options["json"] || false;
      this.listener = options["listener"] || null;
      this.maxTotalMergeKeys = typeof options["maxTotalMergeKeys"] === "number" ? options["maxTotalMergeKeys"] : 1e4;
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
    function normalizeKey(key) {
      var result, index, item, remaining, cls, part;
      if (Array.isArray(key)) {
        result = "";
        for (index = 0; index < key.length; index += 1) {
          if (index === MAX_SEQ_KEY_ITEMS || result.length === MAX_SEQ_KEY_LENGTH) return result + "...";
          item = key[index];
          if (Array.isArray(item)) return null;
          if (index > 0) result += ",";
          remaining = MAX_SEQ_KEY_LENGTH - result.length;
          if (item === null || typeof item === "undefined") {
            item = "";
          } else if (typeof item === "object") {
            cls = _class(item);
            if (cls === "[object Object]") item = "[object Object]";
            else if (cls === "[object Uint8Array]") item = "[Binary]";
          }
          part = String(item);
          if (part.length > remaining) return result + part.slice(0, remaining) + "...";
          result += part;
        }
        return result;
      }
      if (typeof key === "object" && key !== null) {
        cls = _class(key);
        if (cls === "[object Object]") return "[object Object]";
        if (cls === "[object Uint8Array]") return null;
      }
      return String(key);
    }
    function storeMappingPair(state, _result, overridableKeys, keyTag, keyNode, valueNode, startLine, startPos) {
      var index, quantity, normalizedKey;
      normalizedKey = normalizeKey(keyNode);
      if (normalizedKey === null) {
        throwError(state, Array.isArray(keyNode) ? "nested arrays are not supported inside keys" : "binary keys are not supported");
      }
      keyNode = normalizedKey;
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
    function loadDocuments(input, options) {
      input = String(input);
      options = options || {};
      if (input.length !== 0) {
        if (input.charCodeAt(input.length - 1) !== 10 && input.charCodeAt(input.length - 1) !== 13) {
          input += "\n";
        }
        if (input.charCodeAt(0) === 65279) {
          input = input.slice(1);
        }
      }
      var state = new State(input, options);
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
    function loadAll(input, iterator, options) {
      if (iterator !== null && typeof iterator === "object" && typeof options === "undefined") {
        options = iterator;
        iterator = null;
      }
      var documents = loadDocuments(input, options);
      if (typeof iterator !== "function") {
        return documents;
      }
      for (var index = 0, length = documents.length; index < length; index += 1) {
        iterator(documents[index]);
      }
    }
    function load(input, options) {
      var documents = loadDocuments(input, options);
      if (documents.length === 0) {
        return void 0;
      } else if (documents.length === 1) {
        return documents[0];
      }
      throw new YAMLException("expected a single document in the stream, but found more");
    }
    function safeLoadAll(input, iterator, options) {
      if (typeof iterator === "object" && iterator !== null && typeof options === "undefined") {
        options = iterator;
        iterator = null;
      }
      return loadAll(input, iterator, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options));
    }
    function safeLoad(input, options) {
      return load(input, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options));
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
    function State(options) {
      this.schema = options["schema"] || DEFAULT_FULL_SCHEMA;
      this.indent = Math.max(1, options["indent"] || 2);
      this.noArrayIndent = options["noArrayIndent"] || false;
      this.skipInvalid = options["skipInvalid"] || false;
      this.flowLevel = common.isNothing(options["flowLevel"]) ? -1 : options["flowLevel"];
      this.styleMap = compileStyleMap(this.schema, options["styles"] || null);
      this.sortKeys = options["sortKeys"] || false;
      this.lineWidth = options["lineWidth"] || 80;
      this.noRefs = options["noRefs"] || false;
      this.noCompatMode = options["noCompatMode"] || false;
      this.condenseFlow = options["condenseFlow"] || false;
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
      var keep = clip && (string[string.length - 2] === "\n" || string === "\n");
      var chomp = keep ? "+" : clip ? "" : "-";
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
    function dump(input, options) {
      options = options || {};
      var state = new State(options);
      if (!state.noRefs) getDuplicateReferences(input, state);
      if (writeNode(state, 0, input, true, true)) return state.dump + "\n";
      return "";
    }
    function safeDump(input, options) {
      return dump(input, common.extend({ schema: DEFAULT_SAFE_SCHEMA }, options));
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
      stringify: function(obj, options) {
        const opts = Object.assign({ replacer: null, space: 2 }, options);
        return JSON.stringify(obj, opts.replacer, opts.space);
      }
    };
    var refuse = function() {
      throw new Error("3-pillars: JavaScript front matter is refused; the build removed gray-matter's eval engine (TRDD-P0F9IGRW)");
    };
    engines.javascript = {
      parse: refuse,
      stringify: refuse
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
    module.exports = function(options) {
      const opts = Object.assign({}, options);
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
    module.exports = function(name, options) {
      let engine = options.engines[name] || options.engines[aliase(name)];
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
    module.exports = function(file, data, options) {
      if (data == null && options == null) {
        switch (typeOf(file)) {
          case "object":
            data = file.data;
            options = {};
            break;
          case "string":
            return file;
          default: {
            throw new TypeError("expected file to be a string or object");
          }
        }
      }
      const str = file.content;
      const opts = defaults(options);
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
      const open = opts.delimiters[0];
      const close = opts.delimiters[1];
      const matter2 = engine.stringify(data, options).trim();
      let buf = "";
      if (matter2 !== "{}") {
        buf = newline(open) + newline(matter2) + newline(close);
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
    module.exports = function(file, options) {
      const opts = defaults(options);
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
      utils.define(file, "stringify", function(data, options) {
        if (options && options.language) {
          file.language = options.language;
        }
        return stringify(file, data, options);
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
    module.exports = function(language, str, options) {
      const opts = defaults(options);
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
    var fs4 = __require("fs");
    var sections = require_section_matter();
    var defaults = require_defaults();
    var stringify = require_stringify();
    var excerpt = require_excerpt();
    var engines = require_gray_matter_engines();
    var toFile = require_to_file();
    var parse = require_parse();
    var utils = require_utils();
    function matter2(input, options) {
      if (input === "") {
        return { data: {}, content: input, excerpt: "", orig: input };
      }
      let file = toFile(input);
      const cached = matter2.cache[file.content];
      if (!options) {
        if (cached) {
          file = Object.assign({}, cached);
          file.orig = cached.orig;
          return file;
        }
        matter2.cache[file.content] = file;
      }
      return parseMatter(file, options);
    }
    function parseMatter(file, options) {
      const opts = defaults(options);
      const open = opts.delimiters[0];
      const close = "\n" + opts.delimiters[1];
      let str = file.content;
      if (opts.language) {
        file.language = opts.language;
      }
      const openLen = open.length;
      if (!utils.startsWith(str, open, openLen)) {
        excerpt(file, opts);
        return file;
      }
      if (str.charAt(openLen) === open.slice(-1)) {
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
    matter2.stringify = function(file, data, options) {
      if (typeof file === "string") file = matter2(file, options);
      return stringify(file, data, options);
    };
    matter2.read = function(filepath, options) {
      const str = fs4.readFileSync(filepath, "utf8");
      const file = matter2(str, options);
      file.path = filepath;
      return file;
    };
    matter2.test = function(str, options) {
      return utils.startsWith(str, defaults(options).delimiters[0]);
    };
    matter2.language = function(str, options) {
      const opts = defaults(options);
      const open = opts.delimiters[0];
      if (matter2.test(str)) {
        str = str.slice(open.length);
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
var TRDD_FIELDS, UNDECIDED_FIELDS;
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
  }
});

// src/lib/gray-matter-nocache.ts
import path5 from "node:path";
function refuseLanguageFence(raw, filePath) {
  const text = raw.charCodeAt(0) === 65279 ? raw.slice(1) : raw;
  if (!text.startsWith("---") || text.charAt(3) === "-") return;
  const eol = text.search(/\r?\n/);
  const rest = text.slice(3, eol < 0 ? void 0 : eol).replace(/[ \t\r]+$/, "");
  if (rest === "") return;
  if (rest.includes("\r")) {
    const first = rest.split("\r").map((line) => line.replace(UNPRINTABLE, "").trim()).find(Boolean) ?? "";
    throw new Error(`${CR_REFUSAL}; write them as LF (its first line of text: ${Array.from(first).slice(0, 40).join("")}) \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
  }
  const language = rest.replace(UNPRINTABLE, "").trim();
  throw new Error(`${FENCE_REFUSAL} (${language}); only a bare --- is allowed \u2014 ${filePath.replace(UNPRINTABLE, "")}`);
}
function strayClosing(lines) {
  const close = lines.findIndex((l, i) => i > 0 && l.startsWith("---"));
  if (close < 0 || !isFenceLine(lines[close])) return -1;
  const text = lines.findIndex((l, i) => i > close && TEXT_START.test(l));
  const below = lines.slice(close + 1, text < 0 ? void 0 : text);
  const next = below.map(isFenceLine).lastIndexOf(true);
  return next >= 0 && below.slice(0, next).some((l) => CARD_LINE.test(l)) ? close : -1;
}
function linesAbove(lines, filePath) {
  if (isFenceLine(lines[0])) return 0;
  const name = path5.basename(filePath).toLowerCase();
  const text = lines.findIndex((l) => TEXT_START.test(l));
  const at = lines.findIndex((l, i) => {
    if (!isFenceLine(l)) return false;
    const block = lines.slice(i + 1);
    const end = block.findIndex((x) => x.startsWith("---"));
    const rows = end < 0 ? block : block.slice(0, end);
    const id = rows.map((r) => /^["']?trdd-id["']?\s*:\s*["']?([A-Za-z0-9]{8})/.exec(r)?.[1].toLowerCase()).find((x) => x !== void 0);
    if (id !== void 0 && name.includes(`-${id}`)) return true;
    if (text >= 0 && i > text) return false;
    const start = rows.findIndex((r) => TEXT_START.test(r));
    const fields = start < 0 ? rows : rows.slice(0, start);
    return id !== void 0 || name.startsWith("trdd-") && (fields.some((r) => CARD_LINE.test(r)) || strayClosing(lines.slice(i)) >= 0);
  });
  return Math.max(at, 0);
}
function unopenedAt(lines) {
  const field = lines.findIndex((l) => CARD_LINE.test(l));
  const text = lines.findIndex((l) => TEXT_START.test(l));
  return text < 0 || field < text ? field : -1;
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
    const text = lines.findIndex((l, i) => i > close && TEXT_START.test(l));
    if (close > 0 && isFenceLine(lines[close]) && lines.slice(close + 1, text < 0 ? void 0 : text).some((l) => CARD_LINE.test(l))) {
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
    const text = below.search(/^(?:#{1,6}\s| {0,3}(?:`{3}|~{3}))/m);
    const between = (text < 0 ? below : below.slice(0, text)).replace(/^[^\n]*/, "");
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
var init_fence_mask = __esm({
  "src/lib/pillar/fence-mask.ts"() {
  }
});

// src/lib/pillar/finish.ts
var init_finish = __esm({
  "src/lib/pillar/finish.ts"() {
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
var TERMINAL_DONE, SHIPPED, BRACKET_COLUMNS, VALID_COLUMNS, WORKING_COLUMNS, DECISION_BLOCKER_PREFIX, HIDDEN_CLASS, HIDDEN, DOCUMENT_REFUSED;
var init_trdd_vocabulary = __esm({
  "src/lib/trdd-vocabulary.ts"() {
    init_task();
    TERMINAL_DONE = /* @__PURE__ */ new Set([
      "complete",
      "completed",
      "published",
      "live",
      "superseded"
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
    DECISION_BLOCKER_PREFIX = "decision:";
    HIDDEN_CLASS = String.raw`\u{AD}\u{34F}\u{115F}\u{1160}\u{17B4}\u{17B5}\u{180E}\u{200B}\u{202A}-\u{202E}\u{2060}-\u{206F}\u{3164}\u{FEFF}\u{FFA0}\u{FFF9}-\u{FFFB}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}`;
    HIDDEN = new RegExp(`[${HIDDEN_CLASS}]`, "u");
    DOCUMENT_REFUSED = new RegExp(String.raw`[\u{0}-\u{8}\u{B}-\u{1F}\u{7F}-\u{9F}\u{2028}\u{2029}\u{FFFE}\u{FFFF}\u{D800}-\u{DFFF}` + `${HIDDEN_CLASS}]`, "gu");
  }
});

// src/lib/trdd-body.ts
var init_trdd_body = __esm({
  "src/lib/trdd-body.ts"() {
  }
});

// src/lib/pillar/self-name.ts
var init_self_name = __esm({
  "src/lib/pillar/self-name.ts"() {
  }
});

// src/lib/pillar/trdd-candidate.ts
var WRITE_ONCE_FIELDS, RECORD_ONLY_FIELDS;
var init_trdd_candidate = __esm({
  "src/lib/pillar/trdd-candidate.ts"() {
    init_trdd_vocabulary();
    init_trdd_fields();
    init_trdd_body();
    init_kinds();
    init_self_name();
    WRITE_ONCE_FIELDS = ["created-by", "created"];
    RECORD_ONLY_FIELDS = ["approval-judge", "approval-datetime", "mandate", "mandated-by", "verdict-token", "approval-token", "mandate-token", "pre-block-column", "pre-fail-column"];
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
import path6 from "path";
function listDocuments(root, kind, zone) {
  const dir = zone ? path6.join(root, zone) : root;
  if (kind.subfolders) return readSubfolders(root, kind, zone).files;
  return entriesOf(dir, kind, () => fs3.readdirSync(dir)).filter((n) => kind.isDocument(n)).sort().map((n) => path6.join(dir, n));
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
  const top = zone ? path6.join(root, zone) : root;
  const files = [];
  const linked = [];
  const read = (dir) => {
    for (const entry of entriesOf(dir, kind, () => fs3.readdirSync(dir, { withFileTypes: true }))) {
      const at = path6.join(dir, entry.name);
      const isLink = entry.isSymbolicLink();
      if (entry.isDirectory() || isLink && fs3.statSync(at, { throwIfNoEntry: false })?.isDirectory()) {
        if (kind.zones.includes(path6.relative(root, at))) continue;
        if (isLink) linked.push(at);
        else read(at);
      } else if (kind.isDocument(entry.name)) {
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

// src/lib/trdd-edit-guard.ts
var init_trdd_edit_guard = __esm({
  "src/lib/trdd-edit-guard.ts"() {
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
var EVERY_COLUMN;
var init_column_order = __esm({
  "src/lib/column-order.ts"() {
    init_column_transitions();
    init_trdd_candidate();
    EVERY_COLUMN = [...column_transitions_default.order, ...column_transitions_default.after_complete.publish, ...column_transitions_default.after_complete.deploy];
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
var TRDD_RE, OTHER_RE, PROJECT_RE;
var init_trdd_dependencies = __esm({
  "src/lib/trdd-dependencies.ts"() {
    init_trdd_vocabulary();
    TRDD_RE = /^TRDD-([A-Z0-9]{8})$/i;
    OTHER_RE = /^([A-Za-z0-9][A-Za-z0-9._-]*):TRDD-([A-Z0-9]{8})$/i;
    PROJECT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
  }
});

// src/lib/trdd-key-phrases.ts
function phraseEntries(value) {
  return [...new Set(typeof value === "string" ? splitFlowList(value) : refValues(value))];
}
function keyPhrases(value) {
  return phraseEntries(value).filter((p) => PHRASE_RE.test(p));
}
var PHRASE_RE;
var init_trdd_key_phrases = __esm({
  "src/lib/trdd-key-phrases.ts"() {
    init_trdd_vocabulary();
    PHRASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  }
});

// src/lib/json-io.ts
import { AsyncLocalStorage } from "async_hooks";
var heldLocks;
var init_json_io = __esm({
  "src/lib/json-io.ts"() {
    heldLocks = new AsyncLocalStorage();
  }
});

// src/lib/pillar/edit.ts
var init_edit = __esm({
  "src/lib/pillar/edit.ts"() {
    init_json_io();
    init_finish();
  }
});

// src/lib/pillar/trdd-header-guard.ts
var GUARDED_KEYS;
var init_trdd_header_guard = __esm({
  "src/lib/pillar/trdd-header-guard.ts"() {
    init_gray_matter_nocache();
    init_kinds();
    init_trdd_vocabulary();
    init_self_name();
    init_trdd_candidate();
    GUARDED_KEYS = [...RECORD_ONLY_FIELDS, ...WRITE_ONCE_FIELDS, "approved", "column"];
  }
});

// src/lib/trdd-archive-worktree.ts
var init_trdd_archive_worktree = __esm({
  "src/lib/trdd-archive-worktree.ts"() {
  }
});

// src/lib/trdd-store.ts
import path7 from "path";
function listTrddFiles(designDir, zone) {
  return listDocuments(designDir, TRDD_KIND, zone);
}
function parseTrddFile(filePath, zone) {
  const id = idFromFilename(path7.basename(filePath));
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
      if (idFromFilename(path7.basename(file)) === want) {
        return parseTrddFile(file, zone);
      }
    }
  }
  return null;
}
function findTrddInSibling(designDir, id) {
  const sibling = projectDesignDirForLocal(designDir);
  return sibling ? findTrdd(sibling, id) : null;
}
var idFromFilename, STATE_HEADING_SOURCE, NOT_A_PERSON;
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
    NOT_A_PERSON = new Set(`username user yourname your-name your_name yourusername your-username you me name myuser myname your my xxx victim attacker \u2026 u tester someone default public shared`.split(` `));
  }
});

// src/lib/trdd-graph.ts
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
  if (field === "depends-on") return dependencyList(v).deps.flatMap((d) => d.kind === "trdd" ? [d.id] : []);
  if (field !== "blocked-by") return refList(v);
  return rawRefValues(v).filter((s) => classifyBlockerRef(s) === "local").map(normalizeTrddRef).filter(Boolean);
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
var PROJECT_IGNORE_LINE;
var init_index_decision = __esm({
  "src/lib/pillar/index-decision.ts"() {
    init_corpus_identity();
    init_state_dir();
    init_kinds();
    PROJECT_IGNORE_LINE = `*${INDEX_FILE_SUFFIX}*`;
  }
});

// src/lib/pillar/registry.ts
import os4 from "os";
import path8 from "path";
function registryPath(home = os4.homedir()) {
  return path8.join(home, ".claude", "3-pillars", "corpora.json");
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
var LOCAL_SCOPE_FILE_IGNORE_PATTERN;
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
  }
});

// src/lib/trdd-project-id.ts
var init_trdd_project_id = __esm({
  "src/lib/trdd-project-id.ts"() {
  }
});

// src/lib/trdd-dependency-lookup.ts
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
var TERMINAL_DONE2, REQUIRED_DATE_FIELDS, dateMissingRule, graphRuleCode, LINT_RULE_LITERALS, LINT_RULE_CODES, NOT_AGENT_READY_COLUMNS;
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
    NOT_AGENT_READY_COLUMNS = ["backburner", "design_human_review", "human_review"];
  }
});

// src/lib/pillar/card-graph.ts
init_trdd_store();
init_trdd_graph();
init_trdd_key_phrases();
init_gray_matter_nocache();
init_registry();
init_group_folders();
init_kinds();
init_trdd_doctor();
import path9 from "path";
function cardFieldsFrom(fm) {
  return {
    // A STRING or null, never a number — the one form the index's TEXT column can
    // round-trip to. Invisible at the surface: `P${0}` and `P${'0'}` print the same.
    priority: normalizePriority(fm.priority),
    // The refs that impose ORDER, through the graph's OWN helpers. trddgrep carried a
    // private `list()` that accepted ONLY arrays, so a scalar `npt: TRDD-X` was a
    // reference to `lib/trdd-graph.ts` and to the pillar index but NOT to this file —
    // the same "two consumers of one store, divergent on identical input" bug Phase 1
    // fixed one layer down. This tool owns nothing: `BLOCKER_FIELDS` names the fields
    // and `localRefList` reads them, and the INDEX filters its edge rows on the same tuple.
    // `localRefList` so a non-local `blocked-by:` spelling is dropped here exactly as the
    // graph and the index drop it (TRDD-PTFPGSLV) — the walk-vs-index differential depends
    // on the two feeders sharing one notion of an edge.
    blockerRefs: orderRefs(fm),
    // Scored only by the default SEARCH, which is walk-only by design — so this is
    // the one card field the index does not carry (see `lib/pillar/index-open.ts`).
    labels: String(fm.labels ?? ""),
    keyPhrases: keyPhrases(fm["key-phrases"]),
    // The 4th scalar, read by `next` for an `approval` card only (TRDD-G16IRDB1). The index does not carry it
    // (adding a column needs a migration for one column's one test), so trddgrep reads it from the file for the
    // few approval cards on the index path. null = absent or blank.
    minApproval: String(fm["min-approval-requirement"] ?? "").trim() || null
  };
}
function* walkCards(designDir, vanished) {
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      const t = parseTrddFile(file, zone);
      if (!t) {
        vanished.push(file);
        continue;
      }
      yield [
        {
          id: normalizeTrddRef(t.id),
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
function cardGraph(designDir, byId) {
  const outsideCache = /* @__PURE__ */ new Map();
  const outside = (id) => {
    if (!outsideCache.has(id)) {
      const t = findTrddInSibling(designDir, id);
      outsideCache.set(id, t ? {
        id: normalizeTrddRef(t.id),
        zone: t.zone,
        filePath: t.filePath,
        column: String(t.column ?? "").trim() || "(none)",
        title: String(t.title ?? "").trim(),
        priority: normalizePriority(t.frontmatter?.priority),
        blockerRefs: [],
        keyPhrases: [],
        crossRoot: path9.dirname(path9.dirname(t.filePath))
      } : null);
    }
    return outsideCache.get(id) ?? null;
  };
  const cardOf = (id) => byId.get(id) ?? outside(id);
  const done = (id) => {
    const c = cardOf(id);
    return !c || SHIPPED.has(c.column);
  };
  const blockers = (c) => c.blockerRefs.filter((k) => cardOf(k));
  const openBlockers = (c) => blockers(c).filter((k) => !done(k));
  return { outside, cardOf, done, blockers, openBlockers };
}
function readyQueueInput(cards) {
  return cards.map((c) => ({
    id: c.id,
    column: c.column,
    title: c.title,
    priority: c.priority,
    orderEdges: c.blockerRefs,
    // An archived card keeps whatever column it had (TRDD-MQE5D28T D2); without its
    // zone the ranker would list an archived `dev` card as ready work.
    zone: c.zone,
    // Only an `approval` card reads it (TRDD-G16IRDB1): a user-approver card is the owner's, not agent work.
    minApproval: c.minApproval ?? null
  }));
}
export {
  cardFieldsFrom,
  cardGraph,
  groupOf,
  parseFrontmatter,
  projectDesignDirForLocal,
  readyQueueFrom,
  readyQueueInput,
  registryPath,
  walkCards
};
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
