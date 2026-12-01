import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { resolveFile } from '../../server/resolve-file.js';

const IS_WINDOWS = process.platform === 'win32';

// Name shared with test/repo/skip-guard.test.js, which asserts this case did not
// skip on the platform running the suite (a silent skip must never pass).
export const LINK_ESCAPE_TEST =
  'a link inside src/ that points outside the root is refused';

let base;
let root;
let outside;

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

// Removes a link without following it. A junction or symlink is unlinked on its
// own, so the directory it points to (and its contents) is never deleted.
function removeLink(link) {
  if (IS_WINDOWS) fs.rmdirSync(link);
  else fs.unlinkSync(link);
}

// The 8.3 short name of a directory, asked of the volume by cmd.exe, or the
// directory's own name when 8dot3name is disabled.
function shortNameOf(dir) {
  const out = execFileSync(
    'cmd.exe',
    ['/d', '/s', '/c', `"for %I in ("${dir}") do @echo %~sI"`],
    { encoding: 'utf8', windowsVerbatimArguments: true }
  );
  return out.trim();
}

before(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'pieski-resolve-'));
  root = path.join(base, 'root');
  outside = path.join(base, 'outside');
  writeFile(path.join(root, 'index.html'), '<!doctype html>');
  writeFile(path.join(root, 'src', 'main.js'), 'export {};');
  writeFile(path.join(root, 'src', 'shell', 'view-metrics.js'), 'export {};');
  // A directory whose name looks like a served file: the stat check must catch it.
  fs.mkdirSync(path.join(root, 'src', 'lib.js'), { recursive: true });
  writeFile(path.join(outside, 'secret.js'), 'export const secret = 1;');
});

after(() => {
  fs.rmSync(base, { recursive: true, force: true });
});

describe('resolveFile serves files inside the allowlist', () => {
  it('index.html resolves to its canonical path', () => {
    assert.deepEqual(resolveFile('index.html', root), {
      ok: true,
      absPath: fs.realpathSync.native(path.join(root, 'index.html')),
    });
  });

  it('a file directly under src/ resolves', () => {
    const decision = resolveFile('src/main.js', root);
    assert.equal(decision.ok, true);
    assert.equal(
      decision.absPath,
      fs.realpathSync.native(path.join(root, 'src', 'main.js'))
    );
  });

  it('a file in a nested folder under src/ resolves', () => {
    const decision = resolveFile('src/shell/view-metrics.js', root);
    assert.equal(decision.ok, true);
  });
});

describe('resolveFile answers 404 where there is no servable file', () => {
  it('a directory under src/ is 404', () => {
    const decision = resolveFile('src/shell', root);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 404);
  });

  it('a directory whose name ends in .js is 404', () => {
    const decision = resolveFile('src/lib.js', root);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 404);
  });

  it('a missing file is 404', () => {
    const decision = resolveFile('src/missing.js', root);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 404);
  });

  it('a case-only match is 404, as on case-sensitive GitHub Pages', () => {
    // main.js exists; Main.js matches it only by case. Windows canonicalises the
    // case, so the case-sensitive comparison refuses it; Linux finds no such file.
    const decision = resolveFile('src/Main.js', root);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 404);
  });
});

describe('resolveFile refuses escapes', () => {
  it('an encoded traversal that survives one decode is 403 by the allowlist', () => {
    // %252e%252e decodes once to "%2e%2e", a literal directory name. Only the
    // allowlist refuses it, and it is refused before any file is looked up.
    const decision = resolveFile('%2e%2e/package.json', root);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 403);
  });

  it(LINK_ESCAPE_TEST, () => {
    // Directory junctions need no elevation on Windows, so this runs there and
    // does not skip. Linux uses a symlink, the equivalent link. Creation errors
    // are thrown, not skipped.
    const link = path.join(root, 'src', 'escape');
    fs.symlinkSync(outside, link, IS_WINDOWS ? 'junction' : 'dir');
    try {
      const decision = resolveFile('src/escape/secret.js', root);
      assert.equal(decision.ok, false);
      assert.equal(decision.status, 403);
      assert.equal('absPath' in decision, false);
    } finally {
      removeLink(link);
    }
  });

  it('an 8.3 short-name root is canonicalised before the containment check', (t) => {
    if (!IS_WINDOWS) {
      t.skip('8.3 short names exist only on Windows');
      return;
    }
    const dir = path.join(base, 'eight-dot-three-probe-directory');
    writeFile(path.join(dir, 'index.html'), '<!doctype html>');
    const shortDir = shortNameOf(dir);
    if (path.basename(shortDir) === path.basename(dir)) {
      t.skip('8dot3name is disabled on this volume');
      return;
    }
    assert.notEqual(shortDir, dir);
    assert.deepEqual(resolveFile('index.html', shortDir), {
      ok: true,
      absPath: fs.realpathSync.native(path.join(dir, 'index.html')),
    });
  });
});
