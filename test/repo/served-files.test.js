import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintSnippet } from '../helpers/lint.js';

// The NFR5 walkers. They cover every file the browser is served: index.html and
// everything under src/. An empty dependency map says nothing about a fetch
// written by hand, so these read the served files themselves.
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const servedFiles = [
  path.join(REPO_ROOT, 'index.html'),
  ...walk(path.join(REPO_ROOT, 'src')).filter((f) => /\.(html|js)$/.test(f)),
];

const relativeName = (file) =>
  path.relative(REPO_ROOT, file).split(path.sep).join('/');

// Patterns for the NFR5.1 external-origin and root-absolute checks.
const EXTERNAL_ORIGIN = /https?:\/\//;
const PROTOCOL_RELATIVE_SPECIFIER = /(?:from|import)\s*\(?\s*["']\/\//;
const ROOT_ABSOLUTE_REFERENCE = /(?:href|src)\s*=\s*["']\/(?!\/)/;
const ROOT_ABSOLUTE_SPECIFIER = /(?:from|import)\s*\(?\s*["']\//;

// Patterns for the NFR5.2 forbidden-API check.
const FORBIDDEN_APIS = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
  /\bsendBeacon\b/,
  /\blocalStorage\b/,
  /\bsessionStorage\b/,
  /\bindexedDB\b/,
  /\bdocument\.cookie\b/,
];

describe('the served set is the entry page and src/', () => {
  it('includes index.html and at least one src/ module', () => {
    const names = servedFiles.map(relativeName);
    assert.ok(names.includes('index.html'));
    assert.ok(names.includes('src/main.js'));
  });
});

describe('no served file references an external origin (NFR5.1)', () => {
  for (const file of servedFiles) {
    it(`${relativeName(file)} has no http or https URL`, () => {
      assert.doesNotMatch(fs.readFileSync(file, 'utf8'), EXTERNAL_ORIGIN);
    });

    it(`${relativeName(file)} has no protocol-relative import or reference`, () => {
      const text = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(text, PROTOCOL_RELATIVE_SPECIFIER);
      assert.doesNotMatch(text, /(?:href|src)\s*=\s*["']\/\//);
    });
  }
});

describe('no served file uses a root-absolute reference (NFR8.1)', () => {
  for (const file of servedFiles) {
    it(`${relativeName(file)} uses relative URLs only`, () => {
      const text = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(text, ROOT_ABSOLUTE_REFERENCE);
      assert.doesNotMatch(text, ROOT_ABSOLUTE_SPECIFIER);
    });
  }
});

describe('the JavaScript API check is ESLint, and reads code rather than text (NFR5.6)', () => {
  it('a comment containing "fetch (" in a module passes', async () => {
    const messages = await lintSnippet(
      '// completes the fetch (AC5.1)\nexport const done = true;\n',
      'src/systems/motion-system.js'
    );
    assert.deepEqual(messages, []);
  });

  it('a real fetch( call in a module fails, naming the rule', async () => {
    const messages = await lintSnippet(
      'export const r = fetch("/x");\n',
      'src/systems/motion-system.js'
    );
    assert.ok(messages.some((m) => m.ruleId === 'no-restricted-globals'));
  });
});

// JavaScript is checked for these APIs by ESLint (no-restricted-globals and
// no-restricted-properties), which reads the parse tree, so a comment that says
// "the fetch (AC5.1)" cannot trip it. The walker keeps the check for index.html.
describe('no served HTML file uses network, storage or cookie APIs (NFR5.2)', () => {
  for (const file of servedFiles.filter((f) => !f.endsWith('.js'))) {
    it(`${relativeName(file)} uses none of the forbidden APIs`, () => {
      const text = fs.readFileSync(file, 'utf8');
      const found = FORBIDDEN_APIS.filter((pattern) => pattern.test(text)).map(
        String
      );
      assert.deepEqual(found, []);
    });
  }
});
