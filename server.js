// Local static server for the game (NFR4). Dependency-free: Node's standard
// library only. Serves index.html and src/ and refuses everything else.
//
// The pipeline runs in this order, and the filesystem is not touched until the
// method and Host checks have passed:
//   method guard -> host guard -> lexical path -> filesystem path -> respond
// Every response, refusals included, goes through respond.js.

import http from 'node:http';
import { methodGuard } from './server/method-guard.js';
import { hostGuard } from './server/host-guard.js';
import { requestPath } from './server/request-path.js';
import { resolveFile } from './server/resolve-file.js';
import { respond } from './server/respond.js';

const LOOPBACK = '127.0.0.1';
const DEFAULT_PORT = 8080;

function portFromEnvironment(value) {
  if (value === undefined || value === '') return DEFAULT_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error(
      `PORT must be a whole number from 0 to 65535, not "${value}".`
    );
    process.exit(1);
  }
  return port;
}

function handle(req, res) {
  const method = methodGuard(req.method);
  if (!method.ok) return respond(res, method, req.method);

  // The port is read from the listening server, so PORT=0 works.
  const host = hostGuard(req.headers.host, server.address().port);
  if (!host.ok) return respond(res, host, req.method);

  const target = requestPath(req.url);
  if (!target.ok) return respond(res, target, req.method);

  let file;
  try {
    file = resolveFile(target.rel);
  } catch (err) {
    console.error(
      `resolve failed for ${target.rel}: ${err.code ?? err.message}`
    );
    return respond(
      res,
      { ok: false, status: 500, reason: 'internal error' },
      req.method
    );
  }
  return respond(res, file, req.method);
}

const server = http.createServer(handle);
const port = portFromEnvironment(process.env.PORT);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${port} is already in use on ${LOOPBACK}. Set PORT to a free port and try again.`
    );
    process.exit(1);
  }
  throw err;
});

server.listen(port, LOOPBACK, () => {
  console.log(
    `Serving Pieski at http://127.0.0.1:${server.address().port} (Ctrl+C to stop)`
  );
});
