import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { motionSystem } from '../../src/systems/motion-system.js';
import {
  DOG_ENTITY_ID,
  DOG_SPEED_PX_PER_S,
  FIELD_HEIGHT_PX,
  FIELD_WIDTH_PX,
  FIXED_STEP_MS,
  HOME_X,
  HOME_Y,
} from '../../src/constants.js';

const NOW_MS = 0;
const STEP_PX = DOG_SPEED_PX_PER_S * (FIXED_STEP_MS / 1000); // 2 px per step
const DIAGONAL_AXIS_PX_PER_S = DOG_SPEED_PX_PER_S / Math.SQRT2;

// A frame that holds the given logical keys. Level input: delivered to every step.
const holding = (...heldKeys) => ({ frameId: 0, heldKeys, pressedKeys: [] });

// Runs the motion system n times with the same held keys, from a given world.
function steer(world, heldKeys, n = 1) {
  let current = world;
  for (let i = 0; i < n; i += 1) {
    current = motionSystem(current, holding(...heldKeys), NOW_MS);
  }
  return current;
}

// A fresh world with the dog placed at a given point, at rest.
function dogAt(x, y) {
  const world = createWorld(1);
  return withChanges(world, {
    position: { [DOG_ENTITY_ID]: { entityId: DOG_ENTITY_ID, x, y } },
  });
}

describe('holding a direction moves the dog at the single-axis speed (AC4.1.1)', () => {
  it('holding right sets dx to DOG_SPEED_PX_PER_S and dy to zero', () => {
    const next = steer(createWorld(1), ['right']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dx, DOG_SPEED_PX_PER_S);
    assert.equal(next.velocity[DOG_ENTITY_ID].dy, 0);
  });

  it('one step moves the dog 2 px along x', () => {
    const next = steer(createWorld(1), ['right']);
    assert.ok(
      Math.abs(next.position[DOG_ENTITY_ID].x - (HOME_X + STEP_PX)) < 1e-9
    );
    assert.equal(next.position[DOG_ENTITY_ID].y, HOME_Y);
  });

  it('holding up moves the dog toward smaller y', () => {
    const next = steer(createWorld(1), ['up']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dy, -DOG_SPEED_PX_PER_S);
    assert.ok(next.position[DOG_ENTITY_ID].y < HOME_Y);
  });
});

describe('releasing every movement key stops the dog at once (AC4.1.1)', () => {
  it('with no key held the velocity is zero on the next step', () => {
    const moving = steer(createWorld(1), ['right'], 5);
    const stopped = steer(moving, [], 1);
    assert.equal(stopped.velocity[DOG_ENTITY_ID].dx, 0);
    assert.equal(stopped.velocity[DOG_ENTITY_ID].dy, 0);
  });

  it('a stopped dog does not drift', () => {
    const moving = steer(createWorld(1), ['right'], 5);
    const stopped = steer(moving, [], 10);
    assert.equal(
      stopped.position[DOG_ENTITY_ID].x,
      moving.position[DOG_ENTITY_ID].x
    );
  });
});

describe('a diagonal is normalised to the single-axis maximum (AC4.1.2)', () => {
  it('right and down give components of the single-axis speed over root two', () => {
    const next = steer(createWorld(1), ['right', 'down']);
    assert.ok(
      Math.abs(next.velocity[DOG_ENTITY_ID].dx - DIAGONAL_AXIS_PX_PER_S) < 1e-9
    );
    assert.ok(
      Math.abs(next.velocity[DOG_ENTITY_ID].dy - DIAGONAL_AXIS_PX_PER_S) < 1e-9
    );
  });

  it('the diagonal vector has the magnitude of DOG_SPEED_PX_PER_S', () => {
    const v = steer(createWorld(1), ['left', 'up']).velocity[DOG_ENTITY_ID];
    assert.ok(Math.abs(Math.hypot(v.dx, v.dy) - DOG_SPEED_PX_PER_S) < 1e-9);
  });
});

describe('the W and up-arrow keys are one input (AC4.1.4)', () => {
  it('the logical name up, once, moves at normal speed', () => {
    const next = steer(createWorld(1), ['up']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dy, -DOG_SPEED_PX_PER_S);
  });

  it('the logical name up, twice in the held set, still moves at normal speed', () => {
    const next = steer(createWorld(1), ['up', 'up']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dy, -DOG_SPEED_PX_PER_S);
  });
});

describe('opposite keys cancel on their axis (FR4.6)', () => {
  it('left and right together give no horizontal movement', () => {
    const next = steer(createWorld(1), ['left', 'right']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dx, 0);
  });

  it('left and right cancel while up is still honoured', () => {
    const next = steer(createWorld(1), ['left', 'right', 'up']);
    assert.equal(next.velocity[DOG_ENTITY_ID].dx, 0);
    assert.equal(next.velocity[DOG_ENTITY_ID].dy, -DOG_SPEED_PX_PER_S);
  });
});

describe('the dog centre is kept inside the field by half its width (AC4.1.3)', () => {
  it('stops at the left inset, half a dog from the edge', () => {
    const next = steer(dogAt(10, 150), ['left'], 20);
    assert.equal(next.position[DOG_ENTITY_ID].x, 8);
  });

  it('stops at the right inset, half a dog from the edge', () => {
    const next = steer(dogAt(630, 150), ['right'], 20);
    assert.equal(next.position[DOG_ENTITY_ID].x, FIELD_WIDTH_PX - 8);
  });

  it('stops at the top and bottom insets by half its height', () => {
    assert.equal(
      steer(dogAt(300, 10), ['up'], 20).position[DOG_ENTITY_ID].y,
      8
    );
    assert.equal(
      steer(dogAt(300, 310), ['down'], 20).position[DOG_ENTITY_ID].y,
      FIELD_HEIGHT_PX - 8
    );
  });
});

describe('movement is not blocked by the countdown (AC3.1.4)', () => {
  it('the dog moves during a countdown phase exactly as during play', () => {
    const counting = createWorld(1);
    assert.equal(counting.round.phase, 'countdown');
    const next = steer(counting, ['right'], 3);
    assert.ok(next.position[DOG_ENTITY_ID].x > HOME_X);
  });
});
