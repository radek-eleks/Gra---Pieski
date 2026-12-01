import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { SYSTEM_ORDER, inputForStep, run, step } from '../../src/simulation.js';
import {
  DOG_SPEED_PX_PER_S,
  FIXED_STEP_MS,
  FRAME_TIME_CAP_MS,
  DOG_ENTITY_ID,
} from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const HELD_RIGHT = Object.freeze({
  frameId: 1,
  heldKeys: ['right'],
  pressedKeys: [],
});
const PRESS_CONFIRM = Object.freeze({
  frameId: 2,
  heldKeys: [],
  pressedKeys: ['confirm'],
});

describe('the five systems run in the C3 order (C3)', () => {
  it('the declared order is screen, round, hazard, motion, scoring', () => {
    assert.deepEqual(SYSTEM_ORDER, [
      'screenSystem',
      'roundSystem',
      'hazardSystem',
      'motionSystem',
      'scoringSystem',
    ]);
  });
});

describe('the run conditions gate the systems (C3)', () => {
  it('while the screen is not playing, the countdown does not advance', () => {
    const base = createWorld(1);
    const onMenu = withChanges(base, { screen: { screen: 'menu' } });
    const next = step(onMenu, NO_INPUT, 0);
    assert.equal(
      next.round.countdownMsRemaining,
      base.round.countdownMsRemaining
    );
  });

  it('while the screen is playing, the countdown advances', () => {
    const next = step(createWorld(1), NO_INPUT, 0);
    assert.ok(
      next.round.countdownMsRemaining <
        createWorld(1).round.countdownMsRemaining
    );
  });

  it('while the screen is not playing, the dog does not move', () => {
    const base = createWorld(1);
    const onMenu = withChanges(base, { screen: { screen: 'menu' } });
    const next = step(onMenu, HELD_RIGHT, 0);
    assert.equal(
      next.position[DOG_ENTITY_ID].x,
      base.position[DOG_ENTITY_ID].x
    );
  });
});

describe('the events list is empty at the top of every step (C6, ADR-007)', () => {
  it('leftover entries are cleared before the systems run', () => {
    const base = createWorld(1);
    const dirty = withChanges(base, {
      events: { entries: [{ kind: 'leftover', atMs: 0 }] },
    });
    const next = step(dirty, NO_INPUT, 0);
    assert.ok(!next.events.entries.some((e) => e.kind === 'leftover'));
  });
});

describe('the frame driver runs whole steps from the accumulator (NFR2.3, C11)', () => {
  it('one 50 ms frame runs three whole steps and leaves the remainder', () => {
    const out = run(createWorld(1), NO_INPUT, 50, 0);
    assert.equal(out.stepsRun, 3);
    assert.ok(out.accumulatorMs >= 0 && out.accumulatorMs < FIXED_STEP_MS);
  });

  it('a 60-second frame is capped to 250 ms and runs exactly 15 steps', () => {
    const out = run(createWorld(1), NO_INPUT, 60000, 0);
    assert.equal(out.stepsRun, 15);
  });

  it('the cap is the frame-time cap from C5', () => {
    assert.equal(FRAME_TIME_CAP_MS, 250);
  });

  it('a frame shorter than one step runs zero steps and returns the world by reference', () => {
    const world = createWorld(1);
    const out = run(world, NO_INPUT, 10, 0);
    assert.equal(out.stepsRun, 0);
    assert.equal(out.world, world);
    assert.deepEqual(out.events, []);
  });

  it('a zero-step frame keeps the time it was given as debt for the next frame', () => {
    const out = run(createWorld(1), NO_INPUT, 10, 0);
    assert.ok(Math.abs(out.accumulatorMs - 10) < 1e-9);
  });

  it('the accumulator carries across frames, so 10 ms and 10 ms make one step', () => {
    const first = run(createWorld(1), NO_INPUT, 10, 0);
    const second = run(first.world, NO_INPUT, 10, first.accumulatorMs);
    assert.equal(second.stepsRun, 1);
  });
});

describe('the step clock advances only on playing steps (C11)', () => {
  it('three playing steps advance the clock by three fixed steps', () => {
    const out = run(createWorld(1), NO_INPUT, 50, 0, 1000);
    assert.ok(Math.abs(out.clockMs - (1000 + 3 * FIXED_STEP_MS)) < 1e-9);
  });

  it('a paused world holds the clock', () => {
    const paused = withChanges(createWorld(1), { screen: { screen: 'menu' } });
    const out = run(paused, NO_INPUT, 50, 0, 1000);
    assert.equal(out.clockMs, 1000);
  });
});

describe('a step sees input as the contract says (C4)', () => {
  it('edge presses reach the first step of a frame only', () => {
    assert.deepEqual(inputForStep(PRESS_CONFIRM, 0).pressedKeys, ['confirm']);
    assert.deepEqual(inputForStep(PRESS_CONFIRM, 1).pressedKeys, []);
    assert.deepEqual(inputForStep(PRESS_CONFIRM, 2).pressedKeys, []);
  });

  it('level input reaches every step of the frame', () => {
    assert.deepEqual(inputForStep(HELD_RIGHT, 0).heldKeys, ['right']);
    assert.deepEqual(inputForStep(HELD_RIGHT, 2).heldKeys, ['right']);
  });
});

describe('a held key moves the dog through the driver (AC4.1.5)', () => {
  it('a frame of one whole step holding right moves the dog 2 px', () => {
    const out = run(createWorld(1), HELD_RIGHT, FIXED_STEP_MS, 0);
    const moved =
      out.world.position[DOG_ENTITY_ID].x -
      createWorld(1).position[DOG_ENTITY_ID].x;
    assert.ok(Math.abs(moved - DOG_SPEED_PX_PER_S / 60) < 1e-9);
  });
});
