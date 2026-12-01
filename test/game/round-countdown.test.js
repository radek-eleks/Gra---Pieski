import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/world.js';
import { roundSystem } from '../../src/systems/round-system.js';
import { FIXED_STEP_MS, COUNTDOWN_STEP_MS } from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const NOW_MS = 0;

// Runs the round system n times on one world, passing the same nowMs. It is the
// system alone: no Simulation, no Motion, so only the countdown is under test.
function stepRound(world, n) {
  let current = world;
  for (let i = 0; i < n; i += 1) {
    current = roundSystem(current, NO_INPUT, NOW_MS);
  }
  return current;
}

describe('the step clock subtracts one fixed step per step (AC3.1.1)', () => {
  it('one step takes FIXED_STEP_MS off the remaining countdown', () => {
    const next = roundSystem(createWorld(1), NO_INPUT, NOW_MS);
    assert.ok(
      Math.abs(
        next.round.countdownMsRemaining - (COUNTDOWN_STEP_MS - FIXED_STEP_MS)
      ) < 1e-9
    );
  });

  it('a step short of the boundary changes only the clock, not the count', () => {
    const next = stepRound(createWorld(1), 59);
    assert.equal(next.round.countdownStep, 3);
    assert.equal(next.round.phase, 'countdown');
  });
});

describe('the countdown reads 3, 2, 1 and adds the step back (not reassigns)', () => {
  it('at 60 steps the number becomes 2, and the clock is refilled to one step', () => {
    const next = stepRound(createWorld(1), 60);
    assert.equal(next.round.countdownStep, 2);
    // Refilled by adding COUNTDOWN_STEP_MS back, so the residue is only float noise.
    assert.ok(
      Math.abs(next.round.countdownMsRemaining - COUNTDOWN_STEP_MS) < 1e-6
    );
  });

  it('at 120 steps the number becomes 1', () => {
    assert.equal(stepRound(createWorld(1), 120).round.countdownStep, 1);
  });

  it('each number lasts exactly 60 fixed steps: 119 steps read 2, 120 read 1', () => {
    assert.equal(stepRound(createWorld(1), 119).round.countdownStep, 2);
    assert.equal(stepRound(createWorld(1), 120).round.countdownStep, 1);
  });

  it('the number does not reach zero before 180 steps (the launch is step 180)', () => {
    assert.equal(stepRound(createWorld(1), 179).round.countdownStep, 1);
  });
});

describe('a countdownTick event is appended as each number begins (C6)', () => {
  it('appends one tick carrying 2 when the number becomes 2', () => {
    const next = stepRound(createWorld(1), 60);
    assert.deepEqual(next.events.entries, [
      { kind: 'countdownTick', atMs: NOW_MS, step: 2 },
    ]);
  });

  it('appends a second tick carrying 1 when the number becomes 1', () => {
    const next = stepRound(createWorld(1), 120);
    assert.equal(next.events.entries.length, 2);
    assert.equal(next.events.entries[1].kind, 'countdownTick');
    assert.equal(next.events.entries[1].step, 1);
  });

  it('appends nothing on a step where the number does not change', () => {
    const next = stepRound(createWorld(1), 59);
    assert.deepEqual(next.events.entries, []);
  });

  it('carries atMs from the time the system was given', () => {
    let world = createWorld(1);
    for (let i = 0; i < 60; i += 1) {
      world = roundSystem(world, NO_INPUT, 4242);
    }
    assert.equal(world.events.entries[0].atMs, 4242);
  });
});

describe('the countdown leaves the dog alone (AC3.1.4)', () => {
  it('returns the dog tables by reference, so movement is not blocked', () => {
    const world = createWorld(1);
    const next = roundSystem(world, NO_INPUT, NOW_MS);
    assert.equal(next.position, world.position);
    assert.equal(next.velocity, world.velocity);
  });
});
