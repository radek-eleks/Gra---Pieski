// Second check in the request pipeline, before any file is touched (NFR4.7).
// Pure: takes the Host header and the port actually listening. The hostname is
// compared case-insensitively; the port must be present and exact. A missing
// header is refused. This is the defence against DNS rebinding.

export function hostGuard(hostHeader, port) {
  const allowed = [`127.0.0.1:${port}`, `localhost:${port}`];
  const host = typeof hostHeader === 'string' ? hostHeader.toLowerCase() : '';
  if (allowed.includes(host)) return { ok: true };
  return { ok: false, status: 403, reason: 'host not allowed' };
}
