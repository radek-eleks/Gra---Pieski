import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// node --test prints skip counts into the step log, where nobody reads them. A
// junction or symlink test that quietly stops running looks like a passing build.
// This test runs the resolve-file suite and asserts the link-escape case ran.
// The name is duplicated from test/server/resolve-file.test.js on purpose:
// importing that file here would register its tests in this process.
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const LINK_ESCAPE_TEST =
  'a link inside src/ that points outside the root is refused';

// When this suite runs under node --test, NODE_TEST_CONTEXT is set and makes a
// nested run report in its internal format, not TAP. It is removed for the child.
const childEnv = { ...process.env };
delete childEnv.NODE_TEST_CONTEXT;

const run = spawnSync(
  process.execPath,
  ['--test', '--test-reporter=tap', 'test/server/resolve-file.test.js'],
  { cwd: REPO_ROOT, encoding: 'utf8', env: childEnv }
);
const reported = run.stdout.split('\n');

describe('platform-specific tests for this platform ran rather than skipped', () => {
  it('the resolve-file suite itself passes', () => {
    assert.equal(run.status, 0, run.stdout + run.stderr);
  });

  it('the link-escape case ran on this platform, on both Windows (junction) and Linux (symlink)', () => {
    // Must match the TAP RESULT line, not the `# Subtest: <name>` line that
    // precedes it. A bare includes() finds the Subtest line, which can never
    // carry `# SKIP`, so the assertion below would pass however the test ran.
    const line = reported.find(
      (l) => /^\s*(not )?ok \d+ - /.test(l) && l.includes(LINK_ESCAPE_TEST)
    );
    assert.ok(line, 'the link-escape test produced no TAP result line');
    assert.doesNotMatch(line, /# SKIP/, `link-escape test skipped: ${line}`);
  });

  it('the only skips allowed are the stated 8.3 short-name cases', () => {
    const skips = reported.filter((l) => /# SKIP/.test(l));
    for (const line of skips) {
      assert.match(line, /8\.3|8dot3/, `unexpected skip: ${line}`);
    }
  });
});
