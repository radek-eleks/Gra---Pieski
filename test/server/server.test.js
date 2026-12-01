import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Integration tests: each one spawns the real server.js with PORT=0 and talks to
// it over loopback. Nothing is mocked. http is used rather than fetch because the
// Host header must be controllable (fetch does not let a caller set it).

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const SERVER_JS = path.join(REPO_ROOT, 'server.js');
const ADDRESS_LINE = /http:\/\/127\.0\.0\.1:(\d+)/;
const START_TIMEOUT_MS = 10000;

function startServer(port) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER_JS], {
      cwd: REPO_ROOT,
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`server did not print an address; stderr: ${stderr}`));
    }, START_TIMEOUT_MS);
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = ADDRESS_LINE.exec(stdout);
      if (match) {
        clearTimeout(timer);
        resolve({ child, port: Number(match[1]), stdout });
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(
        new Error(
          `server exited with ${code} before printing an address: ${stderr}`
        )
      );
    });
  });
}

function stopServer(child) {
  return new Promise((resolve) => {
    if (child.exitCode !== null) return resolve();
    child.once('exit', () => resolve());
    child.kill();
  });
}

// Writes raw request bytes to the server and resolves with the status code of the
// reply. Used only where http.request cannot produce the request under test.
function rawStatus(port, bytes) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    let reply = '';
    socket.on('data', (chunk) => {
      reply += chunk;
    });
    socket.on('error', reject);
    socket.on('end', () => {
      const match = /^HTTP\/\d\.\d (\d{3})/.exec(reply);
      if (!match) reject(new Error(`no status line in reply: ${reply}`));
      else resolve(Number(match[1]));
    });
    socket.on('connect', () => socket.write(bytes));
  });
}

function request(port, { method = 'GET', target = '/', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method, path: target, headers },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          })
        );
      }
    );
    req.on('error', reject);
    req.end();
  });
}

describe('server.js, one running instance', () => {
  let server;

  before(async () => {
    server = await startServer(0);
  });

  after(async () => {
    await stopServer(server.child);
  });

  it('prints the literal loopback address it listens on', () => {
    assert.match(
      server.stdout,
      new RegExp(`http://127\\.0\\.0\\.1:${server.port}\\b`)
    );
  });

  it('serves the entry page at / with text/html', async () => {
    const res = await request(server.port, { target: '/' });
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
    assert.match(res.body, /<canvas/);
  });

  it('serves a src/ module with text/javascript', async () => {
    const res = await request(server.port, { target: '/src/main.js' });
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'text/javascript; charset=utf-8');
  });

  it('sends nosniff on every response, refusals included', async () => {
    const responses = await Promise.all([
      request(server.port, { target: '/' }),
      request(server.port, { target: '/.git/config' }),
      request(server.port, { method: 'POST', target: '/' }),
      request(server.port, { target: '/src/missing.js' }),
      request(server.port, { headers: { host: 'evil.example.com' } }),
    ]);
    for (const res of responses) {
      assert.equal(
        res.headers['x-content-type-options'],
        'nosniff',
        `status ${res.status}`
      );
    }
  });

  it('answers HEAD with the headers of GET and no body', async () => {
    const res = await request(server.port, { method: 'HEAD', target: '/' });
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
    assert.equal(res.body, '');
  });

  it('refuses a foreign Host header with 403 and no file content', async () => {
    const res = await request(server.port, {
      target: '/',
      headers: { host: 'evil.example.com' },
    });
    assert.equal(res.status, 403);
    assert.doesNotMatch(res.body, /<canvas/);
  });

  it('refuses a request with no Host header with 403', async () => {
    // HTTP/1.1 requires Host, and Node's parser answers a request without one with
    // 400 before our code runs. HTTP/1.0 does not require it, so this sends one
    // raw, to reach the Host guard itself.
    const status = await rawStatus(server.port, 'GET / HTTP/1.0\r\n\r\n');
    assert.equal(status, 403);
  });

  it('refuses /.git/config with 403 and no file content', async () => {
    const res = await request(server.port, { target: '/.git/config' });
    assert.equal(res.status, 403);
    assert.doesNotMatch(res.body, /\[core\]/);
  });

  it('refuses POST with 405 and Allow: GET, HEAD', async () => {
    const res = await request(server.port, { method: 'POST', target: '/' });
    assert.equal(res.status, 405);
    assert.equal(res.headers.allow, 'GET, HEAD');
  });
});

describe('server.js, start-up behaviour', () => {
  it('does not accept connections on a non-loopback address', async (t) => {
    const lanAddresses = Object.values(os.networkInterfaces())
      .flat()
      .filter((info) => info.family === 'IPv4' && !info.internal)
      .map((info) => info.address);
    if (lanAddresses.length === 0) {
      t.skip('no non-loopback IPv4 interface on this machine');
      return;
    }
    const server = await startServer(0);
    try {
      const outcome = await new Promise((resolve) => {
        const socket = net.connect({
          host: lanAddresses[0],
          port: server.port,
        });
        socket.once('connect', () => {
          socket.destroy();
          resolve('connected');
        });
        socket.once('error', (err) => resolve(err.code));
      });
      assert.equal(outcome, 'ECONNREFUSED');
    } finally {
      await stopServer(server.child);
    }
  });

  it('exits non-zero, naming the port, when the port is already in use', async () => {
    const first = await startServer(0);
    try {
      const second = spawn(process.execPath, [SERVER_JS], {
        cwd: REPO_ROOT,
        env: { ...process.env, PORT: String(first.port) },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stderr = '';
      second.stderr.on('data', (chunk) => {
        stderr += chunk;
      });
      const code = await new Promise((resolve) => second.once('exit', resolve));
      assert.notEqual(code, 0);
      assert.match(stderr, new RegExp(`\\b${first.port}\\b`));
    } finally {
      await stopServer(first.child);
    }
  });
});
