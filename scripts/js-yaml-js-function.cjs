'use strict';
// Replacement for node_modules/js-yaml/lib/js-yaml/type/js/function.js in the shipped bundles (TRDD-P0F9IGRW).
// WHY: that js-yaml 3.15.2 module is the explicit !!js/function type, whose constructor compiles source text into a function; CPV 5.30.0 flags it CRITICAL (RC-125/RC-126) in a shipped binary.
// src/lib/gray-matter-nocache.ts parses YAML only with safeLoad and FAILSAFE_SCHEMA, so these types are never used.
// This stub keeps the tag registered but resolve() refuses every value, so a document carrying the explicit tag is
// rejected by js-yaml; there is no construct and no predicate, so nothing is built from it and nothing dumps as it.
// scripts/build-options.mjs routes js-yaml's own '../type/js/function' require here at build time. It is not a copy of js-yaml code.
// The Type is js-yaml's own module instance (the Schema checks instanceof against it).

const Type = require('js-yaml/lib/js-yaml/type');

module.exports = new Type('tag:yaml.org,2002:js/function', {
  kind: 'scalar',
  resolve: () => false
});
