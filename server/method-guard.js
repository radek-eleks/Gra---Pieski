// First check in the request pipeline (NFR4.6). Pure: takes a method string.
// Only GET and HEAD are served; anything else is 405 with an Allow header.

const ALLOWED_METHODS = new Set(['GET', 'HEAD']);

export function methodGuard(method) {
  if (ALLOWED_METHODS.has(method)) return { ok: true };
  return {
    ok: false,
    status: 405,
    reason: 'method not allowed',
    allow: 'GET, HEAD',
  };
}
