// Containment check shared by the lexical and the filesystem path checks, so the
// two cannot drift apart (NFR4.5 step 7). Pure: takes two strings, touches nothing.
//
// Uses path.relative, never startsWith(root): a sibling directory such as
// "Pieski-evil" shares the root's prefix but is not inside it.

import path from 'node:path';

export function isInside(root, target) {
  const rel = path.relative(root, target);
  if (rel === '') return true; // the root itself
  if (path.isAbsolute(rel)) return false; // a different drive on Windows
  // The '..' + sep form, not a bare startsWith('..'), so "..foo.js" is inside.
  return rel !== '..' && !rel.startsWith('..' + path.sep);
}
