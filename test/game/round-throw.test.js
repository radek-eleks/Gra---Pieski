import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/world.js';
import { roundSystem, sampleLanding } from '../../src/systems/round-system.js';
import {
  FIELD_HEIGHT_PX,
  FIELD_MARGIN_PX,
  FIELD_WIDTH_PX,
  FIXED_STEP_MS,
  HOME_X,
  HOME_Y,
  STICK_ENTITY_ID,
  STICK_FLIGHT_MS,
  THROWER_X,
  THROWER_Y,
  THROW_DISTANCE_MAX_PX,
  THROW_DISTANCE_MIN_PX,
  THROW_FALLBACK_X,
  THROW_FALLBACK_Y,
  THROW_RETRY_LIMIT,
} from '../../src/constants.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const NOW_MS = 0;

// Seeds are literals named for what they produce.
const SEED_THROW_NEAR_HOME = 0x0a11ce01;
const SEED_THROW_STATISTICAL = 0x7e57f00d;

// Runs the round system n times, from a world that is already counting.
function stepRound(world, n) {
  let current = world;
  for (let i = 0; i < n; i += 1) {
    current = roundSystem(current, NO_INPUT, NOW_MS);
  }
  return current;
}

// The first frame at which the machine has launched: 180 fixed steps.
function launchedWorld(seed) {
  return stepRound(createWorld(seed), 180);
}

const distanceFromHome = (x, y) => Math.hypot(x - HOME_X, y - HOME_Y);

function inInsetField(x, y) {
  return (
    x >= FIELD_MARGIN_PX &&
    x < FIELD_WIDTH_PX - FIELD_MARGIN_PX &&
    y >= FIELD_MARGIN_PX &&
    y < FIELD_HEIGHT_PX - FIELD_MARGIN_PX
  );
}

describe('the launch creates exactly one stick at the thrower (AC3.1.2, AC3.2.2)', () => {
  const world = launchedWorld(SEED_THROW_NEAR_HOME);

  it('creates one stick entity, of kind stick, in the entity table', () => {
    assert.equal(world.entities[STICK_ENTITY_ID].kind, 'stick');
    assert.equal(Object.keys(world.stick).length, 1);
  });

  it('places the stick at the thrower position', () => {
    assert.equal(world.position[STICK_ENTITY_ID].x, THROWER_X);
    assert.equal(world.position[STICK_ENTITY_ID].y, THROWER_Y);
  });

  it('starts the stick in flight with the full flight time', () => {
    const stick = world.stick[STICK_ENTITY_ID];
    assert.equal(stick.state, 'flight');
    assert.ok(Math.abs(stick.flightMsRemaining - STICK_FLIGHT_MS) < 1e-9);
  });

  it('sets the phase to chasing and the countdown step to zero', () => {
    assert.equal(world.round.phase, 'chasing');
    assert.equal(world.round.countdownStep, 0);
  });

  it('gives the stick a sprite id the renderer can resolve', () => {
    assert.equal(world.sprite[STICK_ENTITY_ID].spriteId, 'stick');
  });
});

describe('the resting place is chosen by rejection sampling (AC3.2.2)', () => {
  it('a landing lies inside the inset field and in the throw band', () => {
    const { x, y } = sampleLanding({
      seed: SEED_THROW_NEAR_HOME,
      drawCount: 0,
    });
    assert.ok(inInsetField(x, y), `(${x}, ${y}) is outside the inset field`);
    const d = distanceFromHome(x, y);
    assert.ok(
      d >= THROW_DISTANCE_MIN_PX && d <= THROW_DISTANCE_MAX_PX,
      `d=${d}`
    );
  });

  it('is deterministic: the same seed lands in the same place', () => {
    const a = sampleLanding({ seed: SEED_THROW_NEAR_HOME, drawCount: 0 });
    const b = sampleLanding({ seed: SEED_THROW_NEAR_HOME, drawCount: 0 });
    assert.deepEqual(a, b);
  });

  it('consumes two draws per attempt and returns the advanced stream', () => {
    const out = sampleLanding({ seed: SEED_THROW_NEAR_HOME, drawCount: 0 });
    assert.equal(out.stream.drawCount % 2, 0);
    assert.ok(out.stream.drawCount >= 2);
  });

  it('falls back deterministically to (464, 91) when every attempt is refused', () => {
    const out = sampleLanding({ seed: SEED_THROW_NEAR_HOME, drawCount: 0 }, 0);
    assert.equal(out.x, THROW_FALLBACK_X);
    assert.equal(out.y, THROW_FALLBACK_Y);
    assert.equal(
      out.stream.drawCount,
      0,
      'no draws are consumed when no attempt is made'
    );
  });

  it('the retry limit is the one the spec names', () => {
    assert.equal(THROW_RETRY_LIMIT, 64);
  });
});

describe('a statistical run of 1,000 throws stays inside the field and the band', () => {
  it('every one of 1,000 seeded throws lands in the inset field and in the band', () => {
    let stream = { seed: SEED_THROW_STATISTICAL, drawCount: 0 };
    let outside = 0;
    let beyondBand = 0;
    for (let i = 0; i < 1000; i += 1) {
      const out = sampleLanding(stream);
      stream = out.stream;
      if (!inInsetField(out.x, out.y)) outside += 1;
      const d = distanceFromHome(out.x, out.y);
      if (d < THROW_DISTANCE_MIN_PX || d > THROW_DISTANCE_MAX_PX)
        beyondBand += 1;
    }
    assert.equal(outside, 0, 'throws landed outside the inset field');
    assert.equal(beyondBand, 0, 'throws landed outside the distance band');
  });
});

describe('the stick flies to its resting place, then comes to rest (AC3.2.2)', () => {
  it('halfway through the flight the stick is between thrower and resting place', () => {
    let world = launchedWorld(SEED_THROW_NEAR_HOME);
    const rest = world.stick[STICK_ENTITY_ID];
    const halfSteps = Math.round(STICK_FLIGHT_MS / FIXED_STEP_MS / 2);
    world = stepRound(world, halfSteps);
    const p = world.position[STICK_ENTITY_ID];
    assert.equal(world.stick[STICK_ENTITY_ID].state, 'flight');
    assert.ok(
      (p.x > THROWER_X && p.x < rest.restX) ||
        (p.x < THROWER_X && p.x > rest.restX) ||
        p.x === THROWER_X
    );
  });

  it('after the flight time the state is rest and the position is the resting place', () => {
    let world = launchedWorld(SEED_THROW_NEAR_HOME);
    const { restX, restY } = world.stick[STICK_ENTITY_ID];
    world = stepRound(world, 40);
    assert.equal(world.stick[STICK_ENTITY_ID].state, 'rest');
    assert.equal(world.position[STICK_ENTITY_ID].x, restX);
    assert.equal(world.position[STICK_ENTITY_ID].y, restY);
  });

  it('after the launch no more draws are taken and no second stick appears', () => {
    const world = launchedWorld(SEED_THROW_NEAR_HOME);
    const later = stepRound(world, 100);
    assert.equal(later.rng.drawCount, world.rng.drawCount);
    assert.equal(Object.keys(later.stick).length, 1);
  });
});
