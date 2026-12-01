import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ruleIdsFor, lintSnippet } from '../helpers/lint.js';

// The per-scope table from nfr-design/performance-design.md, asserted against the
// REAL eslint.config.js. Every scope carries a positive control: a snippet that
// must be reported. Without it, an "allowed" row could pass only because no
// block matched the file at all.

const RESTRICTED = [
  'no-restricted-globals',
  'no-restricted-properties',
  'no-restricted-syntax',
];

const restrictedOnly = (ids) => ids.filter((id) => RESTRICTED.includes(id));

async function assertReports(file, snippet) {
  const ids = restrictedOnly(await ruleIdsFor(snippet, file));
  assert.ok(
    ids.length > 0,
    `expected ${file} to report ${JSON.stringify(snippet)}, got ${JSON.stringify(ids)}`
  );
}

async function assertAllowed(file, snippet) {
  const messages = await lintSnippet(snippet, file);
  const ids = restrictedOnly(messages.map((m) => m.ruleId));
  assert.deepEqual(ids, [], `${file} should allow ${JSON.stringify(snippet)}`);
}

describe('src/systems/** is the strictest scope (NFR2.4)', () => {
  const file = 'src/systems/scoring-system.js';

  it('positive control: fetch is reported', async () => {
    await assertReports(file, "export const r = fetch('/x');");
  });

  for (const snippet of [
    'export const s = localStorage;',
    'export const c = document.cookie;',
    "import 'lodash';",
    "export const m = import('./x.js');",
    'export const t = Date.now();',
    'export const p = performance.now();',
    'export const w = window;',
    'export const g = globalThis;',
    'export const r = Math.random();',
  ]) {
    it(`reports ${snippet}`, async () => {
      await assertReports(file, snippet);
    });
  }

  it('reports a destructured alias of Math.random', async () => {
    await assertReports(file, 'const { random } = Math;\nexport { random };');
  });

  it('reports an assigned alias of Math.random', async () => {
    await assertReports(
      file,
      'let random;\n({ random } = Math);\nexport { random };'
    );
  });
});

describe('src/shell/** may read the DOM and the clock, but not the network (NFR2.4, NFR5.2)', () => {
  const file = 'src/shell/input-adapter.js';

  it('positive control: fetch is reported', async () => {
    await assertReports(file, "export const r = fetch('/x');");
  });

  it('reports localStorage', async () => {
    await assertReports(file, 'export const s = localStorage;');
  });

  it("reports import 'lodash'", async () => {
    await assertReports(file, "import 'lodash';");
  });

  for (const snippet of [
    'export const t = Date.now();',
    'export const p = performance.now();',
    'export const w = window;',
    'export const d = document;',
    'export const f = requestAnimationFrame;',
  ]) {
    it(`allows ${snippet}`, async () => {
      await assertAllowed(file, snippet);
    });
  }
});

describe('src/main.js has the same relaxation as the shell (NFR2.4)', () => {
  const file = 'src/main.js';

  it('positive control: fetch is reported', async () => {
    await assertReports(file, "export const r = fetch('/x');");
  });

  it('allows the clock and the DOM', async () => {
    await assertAllowed(
      file,
      'export const t = Date.now() + performance.now();\nexport const d = document;'
    );
  });
});

describe('server/** is held to the zero-dependency rule (SUP4, NFR5.2)', () => {
  const file = 'server/static-files.js';

  it('reports fetch', async () => {
    await assertReports(file, "export const r = fetch('/x');");
  });

  it("reports import 'lodash'", async () => {
    await assertReports(file, "import 'lodash';");
  });

  it("allows import 'node:path'", async () => {
    await assertAllowed(
      file,
      "import path from 'node:path';\nexport const p = path;"
    );
  });
});

describe('test/** is exempt from the import rule only', () => {
  const file = 'test/game/example.test.js';

  it("allows import 'node:test' and import 'eslint'", async () => {
    await assertAllowed(
      file,
      "import { describe } from 'node:test';\nimport { Linter } from 'eslint';\nexport const x = [describe, Linter];"
    );
  });
});

describe('no-magic-numbers is relaxed only for rng.js and the sprite modules', () => {
  const body = 'export function f() {\n  return 4242;\n}\n';

  it('reports a bare number in a simulation module', async () => {
    await assertMagic('src/systems/scoring-system.js', body, true);
  });

  it('reports a bare number in the shell', async () => {
    await assertMagic('src/shell/input-adapter.js', body, true);
  });

  it('allows a bare number in rng.js', async () => {
    await assertMagic('src/rng.js', body, false);
  });

  it('allows a bare number in a sprite module', async () => {
    await assertMagic('src/sprites/dog.js', body, false);
  });
});

async function assertMagic(file, code, expected) {
  const ids = (await ruleIdsFor(code, file)).filter(
    (id) => id === 'no-magic-numbers'
  );
  assert.equal(ids.length > 0, expected, `${file}: ${JSON.stringify(ids)}`);
}

describe('inline disable comments cannot switch a restriction off under src/ (NFR5.6)', () => {
  it('an eslint-disable comment does not silence a restricted global', async () => {
    const code =
      '// eslint-disable-next-line no-restricted-globals\nexport const r = fetch;\n';
    await assertReports('src/systems/scoring-system.js', code);
  });
});
