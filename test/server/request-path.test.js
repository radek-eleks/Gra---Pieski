import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { requestPath } from '../../server/request-path.js';

// Each refusal row asserts the status and that no relative path is returned.
const ACCEPTED = [
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/index.html?v=3#top', 'index.html'],
  ['/src/main.js', 'src/main.js'],
  ['/src/main.js?cache=no', 'src/main.js'],
];

const REFUSED = [
  ['http://127.0.0.1/index.html', 400, 'absolute-form target'],
  ['//host/share', 400, 'network-path target'],
  ['/%', 400, 'malformed percent-encoding'],
  ['/%00index.html', 400, 'NUL byte'],
  ['/src%5cmain.js', 400, 'backslash after one decode'],
  ['/..%5cpackage.json', 400, 'backslash used to climb'],
  ['/C:/Windows/win.ini', 400, 'drive letter'],
  ['/index.html::$DATA', 400, 'alternate data stream'],
  ['/../package.json', 403, 'literal ".." segment'],
  ['/%2e%2e/package.json', 403, 'encoded ".." segment'],
  [
    '/%252e%252e/package.json',
    403,
    'double-encoded ".." is a literal name, outside the allowlist',
  ],
  ['/.git/config', 403, 'version-control folder'],
  ['/aidlc/spaces/default/memory/project.md', 403, 'AI-DLC record'],
  ['/package.json', 403, 'project manifest'],
  ['/server.js', 403, 'server source'],
  ['/src/style.css', 404, 'extension that is not served'],
  ['/src/notes.md', 404, 'Markdown is not served'],
  ['/src/main.js/', 404, 'trailing slash on a file names a directory'],
  ['/index.html/', 404, 'trailing slash on the entry page'],
  ['/src/', 404, 'trailing slash on a directory'],
];

describe('requestPath accepts allowlisted targets', () => {
  for (const [target, rel] of ACCEPTED) {
    it(`${target} maps to ${rel}`, () => {
      assert.deepEqual(requestPath(target), { ok: true, rel });
    });
  }
});

describe('requestPath refuses everything else', () => {
  for (const [target, status, why] of REFUSED) {
    it(`${target} is ${status} (${why})`, () => {
      const decision = requestPath(target);
      assert.equal(decision.ok, false);
      assert.equal(decision.status, status);
      assert.equal(typeof decision.reason, 'string');
      assert.equal('rel' in decision, false);
    });
  }
});
