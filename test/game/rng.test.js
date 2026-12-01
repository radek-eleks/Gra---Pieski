import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from '../../src/rng.js';

// Seeds are literals named for what they produce, as test/README convention says.
const SEED_ROUND_STREAM = 0x1badcafe;
const SEED_OTHER_STREAM = 0x5eed0001;

function take(stream, count) {
  const values = [];
  let current = stream;
  for (let i = 0; i < count; i += 1) {
    const out = draw(current);
    values.push(out.value);
    current = out.next;
  }
  return values;
}

describe('the same seed produces the same sequence across runs (NFR5.5)', () => {
  it('two traversals of one seed give identical values', () => {
    const first = take({ seed: SEED_ROUND_STREAM, drawCount: 0 }, 50);
    const second = take({ seed: SEED_ROUND_STREAM, drawCount: 0 }, 50);
    assert.deepEqual(first, second);
  });

  it('every value is a number in the half-open interval [0, 1)', () => {
    for (const value of take({ seed: SEED_ROUND_STREAM, drawCount: 0 }, 1000)) {
      assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
    }
  });

  it('draw at a given count depends only on the seed and that count', () => {
    // Random access: the 30th draw from a fresh stream equals the 30th draw
    // reached by stepping through the first 29. No hidden cursor exists.
    const sequential = take({ seed: SEED_ROUND_STREAM, drawCount: 0 }, 30);
    const direct = draw({ seed: SEED_ROUND_STREAM, drawCount: 29 }).value;
    assert.equal(direct, sequential[29]);
  });
});

describe('draw returns the next state and mutates nothing', () => {
  it('increments drawCount on the returned next stream only', () => {
    const before = { seed: SEED_ROUND_STREAM, drawCount: 4 };
    const snapshot = { ...before };
    const out = draw(before);
    assert.deepEqual(before, snapshot, 'the input stream was mutated');
    assert.deepEqual(out.next, { seed: SEED_ROUND_STREAM, drawCount: 5 });
  });

  it('leaves the input object unfrozen-state unchanged when called twice', () => {
    const stream = { seed: SEED_ROUND_STREAM, drawCount: 0 };
    const a = draw(stream);
    const b = draw(stream);
    assert.equal(a.value, b.value);
    assert.deepEqual(a.next, b.next);
  });
});

describe('two streams are independent (ADR-006, C2)', () => {
  it('drawing from one stream does not change the other', () => {
    const roundStream = { seed: SEED_ROUND_STREAM, drawCount: 0 };
    const hazardStream = { seed: SEED_OTHER_STREAM, drawCount: 0 };
    const hazardBefore = draw(hazardStream).value;
    take(roundStream, 100);
    const hazardAfter = draw(hazardStream).value;
    assert.equal(hazardAfter, hazardBefore);
  });

  it('different seeds give different first values', () => {
    const a = draw({ seed: SEED_ROUND_STREAM, drawCount: 0 }).value;
    const b = draw({ seed: SEED_OTHER_STREAM, drawCount: 0 }).value;
    assert.notEqual(a, b);
  });

  it('a stream keyed by a hazard seed pair advances without touching the round pair', () => {
    const world = { rng: { seed: SEED_ROUND_STREAM, drawCount: 3 } };
    const hazard = { seed: SEED_OTHER_STREAM, drawCount: 0 };
    const out = draw(hazard);
    assert.deepEqual(world.rng, { seed: SEED_ROUND_STREAM, drawCount: 3 });
    assert.deepEqual(out.next, { seed: SEED_OTHER_STREAM, drawCount: 1 });
  });
});
