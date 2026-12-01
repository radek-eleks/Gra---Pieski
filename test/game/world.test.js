import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/world.js';
import {
  COUNTDOWN_STEP_MS,
  DOG_ENTITY_ID,
  FIXED_STEP_MS,
} from '../../src/constants.js';

// The C2 shape-conformance test. It is the one place the full world shape is
// written down, and the guard that makes additive-only enforceable: a renamed,
// retyped or removed field fails here even when no behaviour test notices.
// Contract C2's established_in_u2 list, plus the fields the functional spec adds
// to it (Round.countdownMsRemaining and the Stick component).

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });

function isRow(row, fields) {
  assert.equal(
    typeof row,
    'object',
    `row is not an object: ${JSON.stringify(row)}`
  );
  assert.notEqual(row, null);
  for (const [name, type] of Object.entries(fields)) {
    assert.ok(name in row, `row is missing ${name}: ${JSON.stringify(row)}`);
    if (type === 'string-enum') continue;
    assert.equal(typeof row[name], type, `${name} should be ${type}`);
  }
}

// Every table is keyed by entity id, or is a singleton, as C2 states.
function assertShape(world) {
  // entities: { id, kind }
  for (const row of Object.values(world.entities)) {
    isRow(row, { id: 'number', kind: 'string' });
  }
  // position: { entityId, x, y }
  for (const row of Object.values(world.position)) {
    isRow(row, { entityId: 'number', x: 'number', y: 'number' });
  }
  // velocity: { entityId, dx, dy }
  for (const row of Object.values(world.velocity)) {
    isRow(row, { entityId: 'number', dx: 'number', dy: 'number' });
  }
  // facing: { entityId, direction, runDistance, leaning }
  for (const row of Object.values(world.facing)) {
    isRow(row, {
      entityId: 'number',
      direction: 'string',
      runDistance: 'number',
      leaning: 'number',
    });
  }
  // sprite: { entityId, spriteId, variant }
  for (const row of Object.values(world.sprite)) {
    isRow(row, { entityId: 'number', spriteId: 'string', variant: 'string' });
  }
  // carry: { entityId, carriedEntityId }
  for (const row of Object.values(world.carry)) {
    isRow(row, { entityId: 'number', carriedEntityId: 'number' });
  }
  // Stick (U2 addition): state, rest place, flight clock
  for (const row of Object.values(world.stick)) {
    isRow(row, {
      entityId: 'number',
      state: 'string-enum',
      restX: 'number',
      restY: 'number',
      flightMsRemaining: 'number',
    });
    assert.ok(
      row.state === 'flight' || row.state === 'rest',
      `state ${row.state}`
    );
  }
  // round: { phase, countdownStep, fetchCount, fetchJustCompleted }
  //        plus countdownMsRemaining (U2 addition)
  isRow(world.round, {
    phase: 'string',
    countdownStep: 'number',
    countdownMsRemaining: 'number',
    fetchCount: 'number',
    fetchJustCompleted: 'boolean',
  });
  // score: { points }
  isRow(world.score, { points: 'number' });
  // screen: { screen }, fixed to "playing" in U2
  isRow(world.screen, { screen: 'string' });
  // rng: { seed, drawCount }, the round stream
  isRow(world.rng, { seed: 'number', drawCount: 'number' });
  // events: { entries }, the outbox (C6)
  isRow(world.events, { entries: 'object' });
  assert.ok(Array.isArray(world.events.entries));
}

describe('createWorld returns the mid-countdown first frame', () => {
  const world = createWorld(12345);

  it('is on the playing screen, mid-countdown', () => {
    assert.equal(world.screen.screen, 'playing');
    assert.equal(world.round.phase, 'countdown');
    assert.equal(world.round.countdownStep, 3);
    assert.equal(world.round.countdownMsRemaining, COUNTDOWN_STEP_MS);
  });

  it('starts with no fetches and no points', () => {
    assert.equal(world.round.fetchCount, 0);
    assert.equal(world.round.fetchJustCompleted, false);
    assert.equal(world.score.points, 0);
  });

  it('has the dog at home with zero velocity', () => {
    assert.equal(world.position[DOG_ENTITY_ID].x, 80);
    assert.equal(world.position[DOG_ENTITY_ID].y, 260);
    assert.equal(world.velocity[DOG_ENTITY_ID].dx, 0);
    assert.equal(world.velocity[DOG_ENTITY_ID].dy, 0);
  });

  it('has no stick entity yet', () => {
    assert.deepEqual(world.stick, {});
    assert.equal(world.entities[2], undefined);
  });

  it('carries nothing', () => {
    assert.deepEqual(world.carry, {});
  });
});

describe('createWorld records its seed in the round stream', () => {
  it('stores the seed and starts the draw count at zero', () => {
    const world = createWorld(987);
    assert.equal(world.rng.seed, 987);
    assert.equal(world.rng.drawCount, 0);
  });

  it('keeps two worlds from one seed equal in shape and value', () => {
    assert.deepEqual(createWorld(5), createWorld(5));
  });
});

describe('the C2 shape-conformance test (ADR-002, C2)', () => {
  it('a freshly built world has the full established field set, with types', () => {
    assertShape(createWorld(42));
  });

  it('a world after 200 fixed steps still has the full field set, with types', async () => {
    // Imported here so the fresh-world cases above run before Simulation exists.
    const { run } = await import('../../src/simulation.js');
    let world = createWorld(42);
    let accumulatorMs = 0;
    for (let i = 0; i < 200; i += 1) {
      const out = run(world, NO_INPUT, FIXED_STEP_MS, accumulatorMs);
      world = out.world;
      accumulatorMs = out.accumulatorMs;
    }
    assertShape(world);
    assert.equal(
      world.stick[2].state,
      'flight',
      'the stick was thrown by step 180'
    );
  });
});
