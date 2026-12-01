import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { methodGuard } from '../../server/method-guard.js';

describe('methodGuard serves only GET and HEAD', () => {
  for (const method of ['GET', 'HEAD']) {
    it(`${method} is allowed`, () => {
      assert.deepEqual(methodGuard(method), { ok: true });
    });
  }

  for (const method of ['POST', 'PUT', 'DELETE']) {
    it(`${method} is 405 with Allow: GET, HEAD`, () => {
      const decision = methodGuard(method);
      assert.equal(decision.ok, false);
      assert.equal(decision.status, 405);
      assert.equal(decision.allow, 'GET, HEAD');
    });
  }
});
