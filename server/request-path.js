// Lexical path resolution for a request target (NFR4.5 steps 1 to 7, and the
// lexical form of step 9). Pure: takes a raw request target, returns a decision,
// never touches the filesystem and never depends on process.cwd() or the drive.
//
// Works in repository-relative posix terms. The result is a relative path such
// as "src/main.js", which resolve-file.js turns into a real path under ROOT.

import { ENTRY_PAGE, allowlist } from './allowlist.js';

function refuse(status, reason) {
  return { ok: false, status, reason };
}

export function requestPath(rawTarget) {
  if (typeof rawTarget !== 'string')
    return refuse(400, 'missing request target');

  // Step 1: strip the query and fragment, then refuse absolute-form and
  // network-path targets (UNC and absolute-URL vectors).
  const target = rawTarget.split(/[?#]/, 1)[0];
  if (!target.startsWith('/') || target.startsWith('//')) {
    return refuse(400, 'absolute-form or network-path target');
  }

  // Step 2: percent-decode exactly once. Decoding twice would re-admit %252e%252e.
  let decoded;
  try {
    decoded = decodeURIComponent(target);
  } catch {
    return refuse(400, 'malformed percent-encoding');
  }

  // Steps 3 to 5: NUL, backslash (Windows separator) and colon (drive letters
  // and alternate data streams) are refused before any path is formed.
  if (decoded.includes('\0')) return refuse(400, 'NUL byte');
  if (decoded.includes('\\')) return refuse(400, 'backslash');
  if (decoded.includes(':')) return refuse(400, 'colon');

  // A trailing slash on anything but the root names a directory, and this
  // server has none to serve. Without this, "/src/main.js/" would lose its
  // empty last segment below and serve the file under a second URL, which
  // GitHub Pages would 404 (NFR8.1: local behaviour equals published
  // behaviour).
  if (decoded.length > 1 && decoded.endsWith('/')) {
    return refuse(404, 'trailing slash');
  }

  // Steps 6 and 7, lexically: a ".." segment is refused outright, and "/"
  // (no segments at all) names the entry page.
  const segments = decoded.split('/').filter((s) => s !== '' && s !== '.');
  if (segments.includes('..')) return refuse(403, 'parent-directory segment');
  const rel = segments.length === 0 ? ENTRY_PAGE : segments.join('/');

  // Step 9, lexical form: the allowlist is applied before any filesystem call.
  const verdict = allowlist(rel);
  if (!verdict.ok) return verdict;
  return { ok: true, rel };
}
