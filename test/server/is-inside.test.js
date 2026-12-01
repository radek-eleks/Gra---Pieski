import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { isInside } from '../../server/is-inside.js';

const ROOT = path.resolve(path.sep, 'repo', 'Pieski');

describe('isInside', () => {
  it('treats a path inside the root as inside', () => {
    assert.equal(isInside(ROOT, path.join(ROOT, 'src', 'shell', 'x.js')), true);
  });

  it('treats the root itself as inside', () => {
    assert.equal(isInside(ROOT, ROOT), true);
  });

  it('treats the parent directory as outside', () => {
    assert.equal(isInside(ROOT, path.join(ROOT, '..')), false);
  });

  it('treats a path climbing out with ".." as outside', () => {
    assert.equal(isInside(ROOT, path.join(ROOT, '..', 'x')), false);
  });

  it('treats an absolute path elsewhere as outside', () => {
    assert.equal(
      isInside(ROOT, path.resolve(path.sep, 'elsewhere', 'x.js')),
      false
    );
  });

  it('treats a sibling directory that shares the root prefix as outside', () => {
    // A startsWith(root) check would wrongly accept this (NFR4.5 step 7).
    const sibling = path.join(path.dirname(ROOT), 'Pieski-evil', 'x.html');
    assert.equal(isInside(ROOT, sibling), false);
  });

  it('treats a legitimate file whose name starts with ".." as inside', () => {
    // A bare startsWith('..') check would wrongly reject this.
    assert.equal(isInside(ROOT, path.join(ROOT, '..foo.js')), true);
  });
});
