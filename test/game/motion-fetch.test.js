import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { motionSystem } from '../../src/systems/motion-system.js';
import {
  DOG_ENTITY_ID,
  DOG_MOUTH_DX_PX,
  DOG_MOUTH_DY_PX,
  HOME_X,
  HOME_Y,
  HOME_RADIUS_PX,
  PICKUP_RADIUS_PX,
  STICK_ENTITY_ID,
} from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const NOW_MS = 4000;

// A chasing round with the dog at (dogX, dogY), at rest, and a stick at
// (stickX, stickY) in the given state. The dog does not move: no keys are held.
function chasingWorld({ dogX, dogY, stickX, stickY, state = 'rest' }) {
  const base = createWorld(1);
  return withChanges(base, {
    entities: {
      ...base.entities,
      [STICK_ENTITY_ID]: { id: STICK_ENTITY_ID, kind: 'stick' },
    },
    position: {
      [DOG_ENTITY_ID]: { entityId: DOG_ENTITY_ID, x: dogX, y: dogY },
      [STICK_ENTITY_ID]: { entityId: STICK_ENTITY_ID, x: stickX, y: stickY },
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
        state,
        restX: stickX,
        restY: stickY,
        flightMsRemaining: 0,
      },
    },
    round: { ...base.round, phase: 'chasing', countdownStep: 0 },
  });
}

const motion = (world) => motionSystem(world, NO_INPUT, NOW_MS);

describe('pickup requires a resting stick and an empty carry (AC5.1.1, AC5.1.2)', () => {
  it('a stick at rest within the pickup radius is picked up', () => {
    const world = chasingWorld({
      dogX: 100,
      dogY: 200,
      stickX: 110,
      stickY: 200,
    });
    const next = motion(world);
    assert.deepEqual(next.carry[DOG_ENTITY_ID], {
      entityId: DOG_ENTITY_ID,
      carriedEntityId: STICK_ENTITY_ID,
    });
  });

  it('pickup sets the dog sprite to the carrying variant and the phase to carrying', () => {
    const next = motion(
      chasingWorld({ dogX: 100, dogY: 200, stickX: 110, stickY: 200 })
    );
    assert.equal(next.sprite[DOG_ENTITY_ID].variant, 'carrying');
    assert.equal(next.round.phase, 'carrying');
  });

  it('the stick entity persists through pickup; only its drawn place changes', () => {
    const next = motion(
      chasingWorld({ dogX: 100, dogY: 200, stickX: 110, stickY: 200 })
    );
    assert.ok(next.entities[STICK_ENTITY_ID]);
    assert.equal(next.stick[STICK_ENTITY_ID].state, 'rest');
  });

  it('a stick in flight crossing the dog is not picked up (AC5.1.2)', () => {
    const world = chasingWorld({
      dogX: 100,
      dogY: 200,
      stickX: 100,
      stickY: 200,
      state: 'flight',
    });
    const next = motion(world);
    assert.deepEqual(next.carry, {});
    assert.equal(next.round.phase, 'chasing');
  });

  it('a stick outside the pickup radius is not picked up', () => {
    const world = chasingWorld({
      dogX: 100,
      dogY: 200,
      stickX: 100 + PICKUP_RADIUS_PX + 5,
      stickY: 200,
    });
    assert.deepEqual(motion(world).carry, {});
  });
});

describe('while carrying, the stick follows the dog at its mouth (AC5.2.2)', () => {
  it('after pickup the carried stick is drawn at the dog mouth anchor', () => {
    const next = motion(
      chasingWorld({ dogX: 100, dogY: 200, stickX: 110, stickY: 200 })
    );
    assert.equal(next.position[STICK_ENTITY_ID].x, 100 + DOG_MOUTH_DX_PX);
    assert.equal(next.position[STICK_ENTITY_ID].y, 200 + DOG_MOUTH_DY_PX);
  });
});

describe('re-crossing the pickup point while carrying does nothing (AC5.1.3)', () => {
  it('a carrying dog over a resting stick keeps the same carry row', () => {
    const picked = motion(
      chasingWorld({ dogX: 100, dogY: 200, stickX: 110, stickY: 200 })
    );
    const again = motion(picked);
    assert.equal(again.carry, picked.carry);
    assert.equal(again.round.phase, 'carrying');
  });
});

// A dog already carrying a stick at (dogX, dogY). The stick rests with it.
function carryingWorld(dogX, dogY) {
  const world = chasingWorld({ dogX, dogY, stickX: dogX, stickY: dogY });
  return withChanges(world, {
    carry: {
      [DOG_ENTITY_ID]: {
        entityId: DOG_ENTITY_ID,
        carriedEntityId: STICK_ENTITY_ID,
      },
    },
    sprite: {
      ...world.sprite,
      [DOG_ENTITY_ID]: {
        entityId: DOG_ENTITY_ID,
        spriteId: 'dog',
        variant: 'carrying',
      },
    },
    round: { ...world.round, phase: 'carrying' },
  });
}

describe('completion at home clears the carry and records one fetch (AC5.2.1)', () => {
  it('a carrying dog inside the home radius completes the fetch', () => {
    const next = motion(carryingWorld(HOME_X, HOME_Y));
    assert.deepEqual(next.carry, {});
    assert.equal(next.sprite[DOG_ENTITY_ID].variant, 'idle');
    assert.equal(next.round.fetchJustCompleted, true);
  });

  it('completion appends exactly one fetchCompleted event carrying the time', () => {
    const next = motion(carryingWorld(HOME_X, HOME_Y));
    assert.deepEqual(next.events.entries, [
      { kind: 'fetchCompleted', atMs: NOW_MS },
    ]);
  });

  it('completion returns the phase to chasing, since the dog no longer carries', () => {
    const next = motion(carryingWorld(HOME_X, HOME_Y));
    assert.equal(next.round.phase, 'chasing');
  });

  it('a carrying dog outside the home radius does not complete', () => {
    const next = motion(carryingWorld(HOME_X, HOME_Y - HOME_RADIUS_PX - 5));
    assert.equal(next.round.fetchJustCompleted, false);
    assert.ok(next.carry[DOG_ENTITY_ID], 'the dog is still carrying');
  });
});

describe('clearing Carry stops completion firing every step', () => {
  it('a second step at home appends no second fetchCompleted event', () => {
    const once = motion(
      chasingWorld({
        dogX: HOME_X,
        dogY: HOME_Y,
        stickX: HOME_X,
        stickY: HOME_Y,
      })
    );
    const twice = motion(once);
    assert.equal(twice.events.entries.length, 1);
  });
});

describe('a stick resting on home is picked up and completed in one step (AC5.2.3)', () => {
  it('pickup runs before completion, so the fetch completes on the same contact', () => {
    const world = chasingWorld({
      dogX: HOME_X,
      dogY: HOME_Y,
      stickX: HOME_X,
      stickY: HOME_Y,
    });
    const next = motion(world);
    assert.equal(next.round.fetchJustCompleted, true);
    assert.equal(next.events.entries.length, 1);
    assert.deepEqual(next.carry, {});
  });
});
