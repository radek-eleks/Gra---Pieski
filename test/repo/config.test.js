import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Reads the real repository files. They are the subject under test, so nothing
// here is fabricated.
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const read = (relative) =>
  fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8');

const pkg = JSON.parse(read('package.json'));
const dependencies = pkg.dependencies ?? {};
const devDependencies = pkg.devDependencies ?? {};

// Bundlers, transpilers and browser-test packages that the design rules out
// (NFR4.2, NFR6.1). A name matches exactly, by "name-" prefix, or by scope.
const BANNED = [
  'webpack',
  'vite',
  'rollup',
  'esbuild',
  'babel',
  'typescript',
  'jsdom',
  'puppeteer',
  'playwright',
];
const isBanned = (name) =>
  BANNED.some(
    (b) => name === b || name.startsWith(`${b}-`) || name.startsWith(`@${b}/`)
  );

describe('package.json has no runtime dependencies (NFR4.3, SUP4)', () => {
  it('dependencies is absent or empty', () => {
    assert.deepEqual(Object.keys(dependencies), []);
  });
});

describe('package.json has no build step and no bundler (NFR4.2, NFR6.1)', () => {
  it('declares no build script', () => {
    assert.equal(pkg.scripts.build, undefined);
  });

  it('no script invokes a bundler or transpiler', () => {
    for (const command of Object.values(pkg.scripts)) {
      assert.doesNotMatch(
        command,
        /\b(webpack|vite|rollup|esbuild|babel|tsc)\b/
      );
    }
  });

  it('neither dependency map names a bundler, transpiler or browser-test package', () => {
    const names = [
      ...Object.keys(dependencies),
      ...Object.keys(devDependencies),
    ];
    assert.deepEqual(names.filter(isBanned), []);
  });
});

describe('the lint, format and test commands are pinned (contract C1)', () => {
  it('exposes test, serve, lint, format and format:check', () => {
    for (const script of ['test', 'serve', 'lint', 'format', 'format:check']) {
      assert.equal(
        typeof pkg.scripts[script],
        'string',
        `missing script ${script}`
      );
    }
  });

  it('declares the Node major the CI reads through engines', () => {
    assert.equal(typeof pkg.engines?.node, 'string');
  });
});

describe('npm is configured to skip install scripts (SUP6)', () => {
  it('.npmrc sets ignore-scripts=true', () => {
    assert.match(read('.npmrc'), /^\s*ignore-scripts\s*=\s*true\s*$/m);
  });
});

describe('the lockfile is committed (SUP1)', () => {
  it('package-lock.json exists', () => {
    assert.equal(
      fs.existsSync(path.join(REPO_ROOT, 'package-lock.json')),
      true
    );
  });
});
