import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { step } from '../../src/simulation.js';
import { DOG_ENTITY_ID } from '../../src/constants.js';

// NFR2.1: the cost of a step must not grow with the number of entities. This file
// is its own command, and it is deliberately left out of the watch loop: a timing
// assertion beside the server tests is exactly the contention that makes it flake.
//
// Two assertions, in one process so they share a JIT state and a machine:
//   1. the ratio of a ten-entity step to a two-entity step is under 3
//   2. the ten-entity median is under 0.05 ms, a coarse net for a gross regression
// The ratio is the real guard. The absolute figure is about 75x the measured cost.

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const WARM_UP_STEPS = 5000;
const BATCH_STEPS = 2000;
const BATCHES_PER_SIZE = 10;
const RATIO_LIMIT = 3;
const ABSOLUTE_LIMIT_MS = 0.05;

// A world with `count` entities: the dog plus extra rows in the tables a step
// copies. The systems act on the dog and the stick; the extra rows are the load.
function worldWithEntities(count) {
  let world = createWorld(20260101);
  const position = { ...world.position };
  const velocity = { ...world.velocity };
  const entities = { ...world.entities };
  for (let id = DOG_ENTITY_ID + 1; id < DOG_ENTITY_ID + count; id += 1) {
    entities[id] = { id, kind: 'filler' };
    position[id] = { entityId: id, x: 100 + id, y: 100 + id };
    velocity[id] = { entityId: id, dx: 0, dy: 0 };
  }
  world = withChanges(world, { entities, position, velocity });
  return world;
}

// Milliseconds per step over one batch, timed with the high-resolution clock.
function timeBatch(world, steps) {
  const start = performance.now();
  let current = world;
  for (let i = 0; i < steps; i += 1) {
    current = step(current, NO_INPUT, 0);
  }
  const elapsed = performance.now() - start;
  return { ms: elapsed / steps, world: current };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

describe('the step cost does not grow with the entity count (NFR2.1)', () => {
  it('ten entities cost under three times two entities, and under 0.05 ms', () => {
    let two = worldWithEntities(2);
    let ten = worldWithEntities(10);

    // Warm up both worlds before timing anything: a cold step measures the JIT.
    two = timeBatch(two, WARM_UP_STEPS).world;
    ten = timeBatch(ten, WARM_UP_STEPS).world;

    // Interleaved batches, two then ten, so a drift in the machine hits both alike.
    const twoSamples = [];
    const tenSamples = [];
    for (let round = 0; round < BATCHES_PER_SIZE; round += 1) {
      const a = timeBatch(two, BATCH_STEPS);
      two = a.world;
      twoSamples.push(a.ms);
      const b = timeBatch(ten, BATCH_STEPS);
      ten = b.world;
      tenSamples.push(b.ms);
    }

    const twoMedian = median(twoSamples);
    const tenMedian = median(tenSamples);
    const ratio = tenMedian / twoMedian;

    assert.ok(
      ratio < RATIO_LIMIT,
      `ten/two ratio ${ratio.toFixed(2)} is not under ${RATIO_LIMIT} ` +
        `(two ${twoMedian.toFixed(5)} ms, ten ${tenMedian.toFixed(5)} ms)`
    );
    assert.ok(
      tenMedian < ABSOLUTE_LIMIT_MS,
      `ten-entity median ${tenMedian.toFixed(5)} ms is not under ${ABSOLUTE_LIMIT_MS} ms`
    );
  });
});
