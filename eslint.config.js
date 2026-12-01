// ESLint flat configuration. Dependency-free on purpose: no shared configs and
// no `globals` package are imported, so the rules and globals are spelled out.
//
// Two scopes carry the NFR2.4 / NFR5 guarantees:
//   - src/** is restricted by default, so a module that moves stays covered.
//   - src/main.js and src/shell/** are the only shipped files allowed to read the
//     DOM and the clock. Everything else in src/ is a simulation module.
//
// In flat config a later entry for a rule key REPLACES an earlier one. So every
// block that sets a restriction key spreads the shared list for that key, and no
// block sets one key alone. test/repo/eslint-config.test.js loads this file and
// checks the table in nfr-design/performance-design.md against it.

const restrict = (names, message) => names.map((name) => ({ name, message }));

// Named-global lists. U1 shipped the network and storage lists; U2 adds the
// clock, the DOM and the entropy source for the simulation scope.
const NETWORK_GLOBALS = restrict(
  ['fetch', 'XMLHttpRequest', 'WebSocket'],
  'The game makes no network requests (NFR5.2).'
);

const STORAGE_GLOBALS = restrict(
  ['localStorage', 'sessionStorage', 'indexedDB'],
  'The game writes nothing to browser storage (NFR5.2).'
);

const CLOCK_GLOBALS = restrict(
  [
    'Date',
    'performance',
    'process',
    'setTimeout',
    'clearTimeout',
    'setInterval',
    'clearInterval',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ],
  'The simulation reads no clock (NFR2.4, NFR6).'
);

const DOM_GLOBALS = restrict(
  ['window', 'document', 'globalThis'],
  'The simulation touches no DOM and no global object (NFR6).'
);

const ENTROPY_GLOBALS = restrict(
  ['crypto'],
  'The simulation reads no entropy; randomness comes from Rng (NFR5.5).'
);

// Property restrictions. U1's list, plus Math.random for the simulation.
const RESTRICTED_PROPERTIES = [
  {
    object: 'window',
    property: 'fetch',
    message: 'The game makes no network requests (NFR5.2).',
  },
  {
    object: 'window',
    property: 'localStorage',
    message: 'No browser storage (NFR5.2).',
  },
  {
    object: 'window',
    property: 'sessionStorage',
    message: 'No browser storage (NFR5.2).',
  },
  {
    object: 'window',
    property: 'indexedDB',
    message: 'No browser storage (NFR5.2).',
  },
  {
    object: 'navigator',
    property: 'sendBeacon',
    message: 'The game makes no network requests (NFR5.2).',
  },
  { object: 'document', property: 'cookie', message: 'No cookies (NFR5.2).' },
  {
    object: 'Math',
    property: 'random',
    message: 'The simulation uses no randomness outside Rng (NFR5.5).',
  },
];

// Import selectors. esquery regex literals cannot contain an unescaped slash,
// so the slash is written as \x2F. The [source] guard on the export forms stops
// `export const a = 1` matching, which has no source node.
const RELATIVE = '^(?:\\.\\.?\\x2F)';
const IMPORT_SELECTORS_SRC = [
  {
    selector: `ImportDeclaration[source.value!=/${RELATIVE}/]`,
    message: 'Under src/ only relative imports are allowed (SUP4, NFR7.4).',
  },
  {
    selector: `ExportAllDeclaration[source][source.value!=/${RELATIVE}/]`,
    message: 'Under src/ only relative re-exports are allowed (SUP4, NFR7.4).',
  },
  {
    selector: `ExportNamedDeclaration[source][source.value!=/${RELATIVE}/]`,
    message: 'Under src/ only relative re-exports are allowed (SUP4, NFR7.4).',
  },
  {
    selector: 'ImportExpression',
    message:
      'Dynamic import() is refused: its specifier cannot be inspected (NFR7.4).',
  },
];

// Outside src/, node: builtins are legitimate; bare package names are not.
const IMPORT_SELECTORS_NODE = [
  {
    selector: `ImportDeclaration[source.value!=/^(?:\\.\\.?\\x2F|node:)/]`,
    message:
      'Packages are not allowed: the project has no dependencies (SUP4).',
  },
  {
    selector: `ExportAllDeclaration[source][source.value!=/^(?:\\.\\.?\\x2F|node:)/]`,
    message:
      'Packages are not allowed: the project has no dependencies (SUP4).',
  },
  {
    selector: `ExportNamedDeclaration[source][source.value!=/^(?:\\.\\.?\\x2F|node:)/]`,
    message:
      'Packages are not allowed: the project has no dependencies (SUP4).',
  },
  {
    selector: 'ImportExpression',
    message:
      'Dynamic import() is refused: its specifier cannot be inspected (SUP4).',
  },
];

// Destructuring Math aliases its random, which no member rule sees.
const ALIAS_SELECTORS = [
  {
    selector: 'VariableDeclarator[init.name="Math"][id.type="ObjectPattern"]',
    message: 'Aliasing Math.random by destructuring is refused (NFR5.5).',
  },
  {
    selector:
      'AssignmentExpression[right.name="Math"][left.type="ObjectPattern"]',
    message: 'Aliasing Math.random by destructuring is refused (NFR5.5).',
  },
];

const SHELL_KEEPS = [
  'Date',
  'performance',
  'requestAnimationFrame',
  'cancelAnimationFrame',
];

const NODE_GLOBALS = {
  process: 'readonly',
  console: 'readonly',
  Buffer: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
};

const SHELL_GLOBALS = {
  window: 'readonly',
  document: 'readonly',
  crypto: 'readonly',
  performance: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  KeyboardEvent: 'readonly',
  HTMLElement: 'readonly',
  console: 'readonly',
};

export default [
  {
    ignores: ['node_modules/**', 'aidlc/**', '.claude/**', 'Claude outputs/**'],
  },
  {
    // Every project file outside test/: the zero-dependency rule (SUP4) and the
    // network and storage bans apply to server/ as well as src/.
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: NODE_GLOBALS,
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: 'error',
      'no-restricted-globals': [
        'error',
        ...NETWORK_GLOBALS,
        ...STORAGE_GLOBALS,
      ],
      'no-restricted-properties': ['error', ...RESTRICTED_PROPERTIES],
      'no-restricted-syntax': ['error', ...IMPORT_SELECTORS_NODE],
    },
  },
  {
    // The served game: what the browser loads from src/ (NFR5, C5). Restricted
    // by default; the shell block below relaxes it deliberately.
    files: ['src/**/*.js'],
    languageOptions: {
      globals: NODE_GLOBALS,
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
    rules: {
      'no-restricted-globals': [
        'error',
        ...NETWORK_GLOBALS,
        ...STORAGE_GLOBALS,
        ...CLOCK_GLOBALS,
        ...DOM_GLOBALS,
        ...ENTROPY_GLOBALS,
      ],
      'no-restricted-properties': ['error', ...RESTRICTED_PROPERTIES],
      'no-restricted-syntax': [
        'error',
        ...IMPORT_SELECTORS_SRC,
        ...ALIAS_SELECTORS,
      ],
      // Every tunable number lives in named constants (C5). Trivial values are
      // exempt, and sprite modules (C8) are exempt because their grids are data.
      'no-magic-numbers': [
        'error',
        { ignore: [0, 1, 2, -1], enforceConst: true },
      ],
    },
  },
  {
    // The shell: the only place that reads the DOM, the clock and the entropy
    // source for the session id. globalThis, process and the timers stay
    // restricted, because the shell needs the DOM and the clock, not an escape
    // hatch.
    files: ['src/main.js', 'src/shell/**/*.js'],
    languageOptions: {
      globals: SHELL_GLOBALS,
    },
    rules: {
      'no-restricted-globals': [
        'error',
        ...NETWORK_GLOBALS,
        ...STORAGE_GLOBALS,
        ...CLOCK_GLOBALS.filter((g) => !SHELL_KEEPS.includes(g.name)),
        ...DOM_GLOBALS.filter((g) => g.name === 'globalThis'),
      ],
      'no-restricted-properties': ['error', ...RESTRICTED_PROPERTIES],
      'no-restricted-syntax': [
        'error',
        ...IMPORT_SELECTORS_SRC,
        ...ALIAS_SELECTORS,
      ],
    },
  },
  {
    // rng.js is the module whose whole job is determinism. Its only relaxation
    // is the magic-number rule: the mulberry32 constants are hex values with no
    // nameable meaning. Entropy and clock restrictions still apply to it.
    files: ['src/rng.js'],
    rules: {
      'no-magic-numbers': 'off',
    },
  },
  {
    files: ['src/sprites/**/*.js'],
    rules: {
      'no-magic-numbers': 'off',
    },
  },
  {
    // Tests run in plain Node and may import node:test and eslint. The import
    // rule is off here; the rest of the baseline still applies.
    files: ['test/**/*.js'],
    languageOptions: {
      globals: { performance: 'readonly' },
    },
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
];
