import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hostGuard } from '../../server/host-guard.js';

const PORT = 8080;

describe('hostGuard accepts only the loopback names for the port in use', () => {
  it('127.0.0.1 with the port is allowed', () => {
    assert.deepEqual(hostGuard('127.0.0.1:8080', PORT), { ok: true });
  });

  it('localhost with the port is allowed', () => {
    assert.deepEqual(hostGuard('localhost:8080', PORT), { ok: true });
  });

  it('a mixed-case hostname is allowed', () => {
    assert.deepEqual(hostGuard('LocalHost:8080', PORT), { ok: true });
  });
});

describe('hostGuard refuses anything else with 403', () => {
  it('a different host (DNS rebinding) is 403', () => {
    const decision = hostGuard('evil.example.com:8080', PORT);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 403);
  });

  it('the right host on a different port is 403', () => {
    const decision = hostGuard('127.0.0.1:9999', PORT);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 403);
  });

  it('the right host without a port is 403', () => {
    const decision = hostGuard('127.0.0.1', PORT);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 403);
  });

  it('a missing Host header is 403', () => {
    const decision = hostGuard(undefined, PORT);
    assert.equal(decision.ok, false);
    assert.equal(decision.status, 403);
  });
});
