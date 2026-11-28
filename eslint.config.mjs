// ESLint flat config for the repo's JavaScript (.js, .mjs, .cjs). TypeScript (.ts) is not linted here:
// typescript-eslint 8.x declares peerDependency typescript <6.1.0, and this repo pins typescript 7.0.2,
// so the TypeScript parser cannot be installed without --legacy-peer-deps.
import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      'bin/lib/**',
      'node_modules/**',
      // scripts/build_tools.py's default build-deps folder in a checkout (TRDD-P0F9IGRW): a generated copy of src/ beside
      // the build libraries, gitignored like the rest of .deps/.
      '.deps/**',
      'reports/**',
      'reports_dev/**',
      '**/*_dev/**',
      '.claude/**',
      'design/**',
      '.trashcan/**',
      // uv's virtual environment (TRDD-P3A58658): the CPV pipeline runs `uv sync --extra dev` here and in CI,
      // and third-party JavaScript under .venv/ (coverage's HTML report) is not this repo's code.
      '.venv/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.node,
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
];
