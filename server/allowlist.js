// The served set, as one predicate shared by the lexical check (request-path.js)
// and the filesystem check (resolve-file.js), so the two cannot diverge (NFR4.5
// step 9). Pure: takes a repository-relative posix path, touches nothing.
//
// Two literal rules, not a listing of the disk (design assumption A-D2): the
// entry page, or anything under src/. Only .html and .js are served from there.

import path from 'node:path';

export const ENTRY_PAGE = 'index.html';

const SERVED_DIRECTORY = 'src';
const SERVED_EXTENSIONS = new Set(['.html', '.js']);

function refuse(status, reason) {
  return { ok: false, status, reason };
}

export function allowlist(rel) {
  const inSrc =
    rel === SERVED_DIRECTORY || rel.startsWith(SERVED_DIRECTORY + '/');
  if (rel !== ENTRY_PAGE && !inSrc)
    return refuse(403, 'outside the served set');
  if (!SERVED_EXTENSIONS.has(path.posix.extname(rel))) {
    return refuse(404, 'not a served file type');
  }
  return { ok: true };
}
