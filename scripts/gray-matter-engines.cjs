'use strict';
// Replacement for node_modules/gray-matter/lib/engines.js in the shipped bundles (TRDD-P0F9IGRW).
// WHY: gray-matter's javascript front-matter engine runs the block through `eval`, and CPV 5.30.0 strict flags an
// eval in a shipped binary. src/lib/gray-matter-nocache.ts already refuses a language fence before it calls matter()
// (LOCK 1) and overrides the executable engines with throwing functions (LOCK 2), so that engine is unreachable; this
// file removes the dead eval from the bundles instead of shipping it. scripts/build-options.mjs routes gray-matter's
// own `./engines` require here at build time. yaml and json are identical to the originals.

const yaml = require('js-yaml');

const engines = exports = module.exports;

engines.yaml = {
  parse: yaml.safeLoad.bind(yaml),
  stringify: yaml.safeDump.bind(yaml)
};

engines.json = {
  parse: JSON.parse.bind(JSON),
  stringify: function(obj, options) {
    const opts = Object.assign({replacer: null, space: 2}, options);
    return JSON.stringify(obj, opts.replacer, opts.space);
  }
};

const refuse = function() {
  throw new Error('3-pillars: JavaScript front matter is refused; the build removed gray-matter\'s eval engine (TRDD-P0F9IGRW)');
};

engines.javascript = {
  parse: refuse,
  stringify: refuse
};
