// Content types for the two served extensions (NFR4.8). Pure. An extension that
// is not in the map returns undefined; the allowlist guarantees only .html and
// .js reach here, so respond.js treats undefined as an internal error.

const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
]);

export function mimeFor(ext) {
  return CONTENT_TYPES.get(ext);
}
