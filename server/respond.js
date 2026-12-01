// The single response writer (NFR4.6, NFR4.8). Every response, a refusal or a
// file, goes through here, so X-Content-Type-Options: nosniff is on all of them
// and cannot drift. HEAD is a flag here, not a second code path. The file is
// opened at the canonical path that resolve-file.js returned.

import fs from 'node:fs';
import path from 'node:path';
import { mimeFor } from './mime.js';

export function respond(res, decision, method) {
  const head = method === 'HEAD';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!decision.ok) {
    sendRefusal(res, decision, head);
    return;
  }
  sendFile(res, decision.absPath, head);
}

function sendRefusal(res, { status, reason, allow }, head) {
  const body = `${status} ${reason}\n`;
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  if (allow) res.setHeader('Allow', allow);
  res.end(head ? undefined : body);
}

function sendFile(res, file, head) {
  const contentType = mimeFor(path.extname(file));
  if (!contentType) {
    // The allowlist admits only .html and .js, so this is an invariant violation.
    sendRefusal(res, { status: 500, reason: 'internal error' }, head);
    return;
  }
  fs.stat(file, (statErr, stat) => {
    if (statErr) {
      console.error(`stat failed for ${file}: ${statErr.code}`);
      sendRefusal(res, { status: 500, reason: 'internal error' }, head);
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stat.size);
    if (head) {
      res.end();
      return;
    }
    const stream = fs.createReadStream(file);
    stream.on('error', (readErr) => {
      console.error(`read failed for ${file}: ${readErr.code}`);
      res.destroy();
    });
    // pipe() does not destroy the source when the destination closes, so a
    // client that aborts mid-response would leak the file descriptor.
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
}
