// ESLint flat configuration. Dependency-free on purpose: no shared configs and
// no `globals` package are imported, so the rules and globals are spelled out.

const SERVED_RESTRICTED_GLOBALS = [
  { name: 'fetch', message: 'The game makes no network requests (NFR5.2).' },
  {
    name: 'XMLHttpRequest',
    message: 'The game makes no network requests (NFR5.2).',
  },
  {
    name: 'WebSocket',
    message: 'The game makes no network requests (NFR5.2).',
  },
  {
    name: 'localStorage',
    message: 'The game writes nothing to browser storage (NFR5.2).',
  },
  {
    name: 'sessionStorage',
    message: 'The game writes nothing to browser storage (NFR5.2).',
  },
  {
    name: 'indexedDB',
    message: 'The game writes nothing to browser storage (NFR5.2).',
  },
];

const SERVED_RESTRICTED_PROPERTIES = [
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
];

const NODE_GLOBALS = {
  process: 'readonly',
  console: 'readonly',
  Buffer: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
};

const BROWSER_GLOBALS = {
  window: 'readonly',
  document: 'readonly',
  crypto: 'readonly',
};

export default [
  {
    ignores: ['node_modules/**', 'aidlc/**', '.claude/**', 'Claude outputs/**'],
  },
  {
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
    },
  },
  {
    // The served game: what the browser loads from src/ (NFR5, C5).
    files: ['src/**/*.js'],
    languageOptions: {
      globals: { ...NODE_GLOBALS, ...BROWSER_GLOBALS },
    },
    rules: {
      'no-restricted-globals': ['error', ...SERVED_RESTRICTED_GLOBALS],
      'no-restricted-properties': ['error', ...SERVED_RESTRICTED_PROPERTIES],
      // Every tunable number lives in named constants (C5). Trivial values are
      // exempt, and sprite modules (C8) are exempt because their grids are data.
      'no-magic-numbers': [
        'error',
        { ignore: [0, 1, 2, -1], enforceConst: true },
      ],
    },
  },
  {
    files: ['src/sprites/**/*.js'],
    rules: {
      'no-magic-numbers': 'off',
    },
  },
];
