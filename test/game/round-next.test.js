import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { roundSystem } from '../../src/systems/round-system.js';
import {
  COUNTDOWN_START_STEP,
  COUNTDOWN_STEP_MS,
  DOG_ENTITY_ID,
  STICK_ENTITY_ID,
} from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const NOW_MS = 9000;

// A world on the step after a fetch completed: the stick is still in the tables,
// the completion flag is set, and the phase is whatever MotionSystem left it at.
function completedWorld(phase) {
  const base = createWorld(7);
  return withChanges(base, {
    entities: {
      ...base.entities,
      [STICK_ENTITY_ID]: { id: STICK_ENTITY_ID, kind: 'stick' },
    },
    position: {
      ...base.position,
      [STICK_ENTITY_ID]: { entityId: STICK_ENTITY_ID, x: 80, y: 260 },
    },
    sprite: {
      ...base.sprite,
      [STICK_ENTITY_ID]: {
        entityId: STICK_ENTITY_ID,
        spriteId: 'stick',
        variant: 'plain',
      },
    },
    stick: {
      [STICK_ENTITY_ID]: {
        entityId: STICK_ENTITY_ID,
        state: 'rest',
        restX: 80,
        restY: 260,
        flightMsRemaining: 0,
      },
    },
    round: {
      ...base.round,
      phase,
      countdownStep: 0,
      countdownMsRemaining: 0,
      fetchJustCompleted: true,
    },
  });
}

describe('a completed fetch removes the stick and starts the next countdown (AC3.2.1)', () => {
  it('removes the stick entity from every entity-keyed table', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.equal(next.entities[STICK_ENTITY_ID], undefined);
    assert.equal(next.position[STICK_ENTITY_ID], undefined);
    assert.equal(next.sprite[STICK_ENTITY_ID], undefined);
    assert.equal(next.stick[STICK_ENTITY_ID], undefined);
  });

  it('leaves the dog in place', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.ok(next.entities[DOG_ENTITY_ID]);
    assert.ok(next.position[DOG_ENTITY_ID]);
  });

  it('increments fetchCount by one', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.equal(next.round.fetchCount, 1);
  });

  it('starts a new countdown from three, with a full clock', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.equal(next.round.phase, 'countdown');
    assert.equal(next.round.countdownStep, COUNTDOWN_START_STEP);
    assert.equal(next.round.countdownMsRemaining, COUNTDOWN_STEP_MS);
  });

  it('clears the completion flag', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.equal(next.round.fetchJustCompleted, false);
  });

  it('appends the countdownTick for the new three', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.deepEqual(next.events.entries, [
      { kind: 'countdownTick', atMs: NOW_MS, step: 3 },
    ]);
  });
});

describe('the completion flag is checked before the phase (functional spec, step 8)', () => {
  it('a stale countdown phase does not steer the branch', () => {
    // The phase says countdown, which on its own would tick the clock down. The
    // flag must win: the clock is refilled, not decremented, and the fetch counts.
    const next = roundSystem(completedWorld('countdown'), NO_INPUT, NOW_MS);
    assert.equal(next.round.countdownMsRemaining, COUNTDOWN_STEP_MS);
    assert.equal(next.round.fetchCount, 1);
    assert.equal(next.round.fetchJustCompleted, false);
  });

  it('a stale chasing phase does not steer the branch either', () => {
    const next = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    assert.equal(next.round.phase, 'countdown');
  });

  it('the reset does not also take a countdown step on the same frame', () => {
    const next = roundSystem(completedWorld('countdown'), NO_INPUT, NOW_MS);
    assert.equal(next.round.countdownMsRemaining, COUNTDOWN_STEP_MS);
  });
});

describe('the round then runs its next countdown normally', () => {
  it('after a reset, the new countdown ticks down from three', () => {
    let world = roundSystem(completedWorld('chasing'), NO_INPUT, NOW_MS);
    world = roundSystem(world, NO_INPUT, NOW_MS);
    assert.equal(world.round.countdownStep, 3);
    assert.equal(world.round.phase, 'countdown');
  });
});
