import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/world.js';
import { screenSystem } from '../../src/systems/screen-system.js';
import { hazardSystem } from '../../src/systems/hazard-system.js';
import { motionSystem } from '../../src/systems/motion-system.js';
import { DOG_ENTITY_ID } from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const HELD_RIGHT = Object.freeze({
  frameId: 1,
  heldKeys: ['right'],
  pressedKeys: [],
});
const NOW_MS = 0;

// A no-op system returns the world it was given, by reference, so a step that
// changes nothing costs one comparison and no copy (performance design, NFR2.2).
describe('the no-op systems return their input by identity', () => {
  it('ScreenSystem returns the same world object (U3 builds it)', () => {
    const world = createWorld(1);
    assert.equal(screenSystem(world, NO_INPUT, NOW_MS), world);
  });

  it('HazardSystem returns the same world object (U4 builds it)', () => {
    const world = createWorld(1);
    assert.equal(hazardSystem(world, NO_INPUT, NOW_MS), world);
  });
});

describe('MotionSystem keeps score, round and rng by reference when nothing is picked up', () => {
  it('a dog steering in open field leaves score, round and rng untouched', () => {
    const world = createWorld(1);
    const next = motionSystem(world, HELD_RIGHT, NOW_MS);
    assert.notEqual(next.position, world.position, 'the dog did move');
    assert.equal(next.score, world.score);
    assert.equal(next.round, world.round);
    assert.equal(next.rng, world.rng);
    assert.equal(next.screen, world.screen);
  });

  it('a standing dog gets back its own position table when nothing else changes', () => {
    const world = createWorld(1);
    const next = motionSystem(world, NO_INPUT, NOW_MS);
    assert.equal(
      next.position[DOG_ENTITY_ID].x,
      world.position[DOG_ENTITY_ID].x
    );
    assert.equal(next.score, world.score);
  });
});
