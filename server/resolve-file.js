// Filesystem path resolution (NFR4.5 steps 8 and 9, on real paths). Takes a
// repository-relative path that request-path.js has already admitted lexically,
// resolves it under ROOT, and says whether a regular file may be served.
//
// The decision carries the canonical absolute path, and respond.js opens that
// path, never the requested one, so nothing re-derives a path after the check.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowlist } from './allowlist.js';
import { isInside } from './is-inside.js';

// The project root is derived from this file's location, not process.cwd()
// (design assumption A-D1). server/ sits directly under it.
export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

function refuse(status, reason) {
  return { ok: false, status, reason };
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

export function resolveFile(rel, root = ROOT) {
  // The allowlist runs again here, on the requested form, before the filesystem
  // is touched. A path outside the served set is never looked up.
  const lexical = allowlist(rel);
  if (!lexical.ok) return lexical;

  const requested = path.join(root, ...rel.split('/'));

  // realpath.native returns the on-disk spelling: true letter case and no 8.3
  // short names. The JavaScript realpath does neither on Windows.
  let realRoot;
  let realTarget;
  try {
    realRoot = fs.realpathSync.native(root);
    realTarget = fs.realpathSync.native(requested);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR')
      return refuse(404, 'not found');
    throw err;
  }

  // Containment on the canonical paths catches a junction or symlink that
  // points outside the root.
  if (!isInside(realRoot, realTarget))
    return refuse(403, 'resolves outside the project');

  // The canonical path must pass the allowlist too, and must match the request
  // exactly. A path that matches only by case, or that needed normalising, is a
  // 404: the local server refuses what GitHub Pages would refuse.
  const canonicalRel = toPosix(path.relative(realRoot, realTarget));
  const canonical = allowlist(canonicalRel);
  if (!canonical.ok) return canonical;
  if (canonicalRel !== rel) return refuse(404, 'not an exact match');

  let stat;
  try {
    stat = fs.statSync(realTarget);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR')
      return refuse(404, 'not found');
    throw err;
  }
  if (!stat.isFile()) return refuse(404, 'not a file');

  return { ok: true, absPath: realTarget };
}
