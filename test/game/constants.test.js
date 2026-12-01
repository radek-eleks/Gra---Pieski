import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../src/constants.js';

// The U2 tunables, with the values the functional spec and contract C5 name.
// Every value is asserted here, so a changed number is a deliberate edit to this
// table rather than a silent drift.
describe('the U2 tunables carry the values the functional spec names', () => {
  const EXPECTED = {
    DOG_SPEED_PX_PER_S: 120,
    THROW_DISTANCE_MIN_PX: 280,
    THROW_DISTANCE_MAX_PX: 420,
    COUNTDOWN_STEP_MS: 1000,
    STICK_FLIGHT_MS: 600,
    PICKUP_RADIUS_PX: 20,
    HOME_RADIUS_PX: 24,
    FIELD_MARGIN_PX: 24,
    HOME_X: 80,
    HOME_Y: 260,
    THROWER_X: 80,
    THROWER_Y: 60,
    THROW_RETRY_LIMIT: 64,
  };

  for (const [name, value] of Object.entries(EXPECTED)) {
    it(`${name} is ${value}`, () => {
      assert.equal(C[name], value);
    });
  }
});

describe('the throw fallback is the point the spec names', () => {
  it('falls back to (464, 91)', () => {
    assert.equal(C.THROW_FALLBACK_X, 464);
    assert.equal(C.THROW_FALLBACK_Y, 91);
  });

  it('lies inside the throw band from home', () => {
    const d = Math.hypot(
      C.THROW_FALLBACK_X - C.HOME_X,
      C.THROW_FALLBACK_Y - C.HOME_Y
    );
    assert.ok(
      d >= C.THROW_DISTANCE_MIN_PX && d <= C.THROW_DISTANCE_MAX_PX,
      `d=${d}`
    );
  });
});

describe('the fixed step and the field are the C5 values', () => {
  it('the fixed step is 1000/60 ms', () => {
    assert.equal(C.FIXED_STEP_MS, 1000 / 60);
  });

  it('the frame-time cap is 250 ms', () => {
    assert.equal(C.FRAME_TIME_CAP_MS, 250);
  });

  it('the field is 640 by 320 under a 40 px status bar', () => {
    assert.equal(C.FIELD_WIDTH_PX, 640);
    assert.equal(C.FIELD_HEIGHT_PX, 320);
    assert.equal(C.STATUS_BAR_HEIGHT_PX, 40);
  });

  it('the dog is 16 px square, so its inset is half its width on both axes', () => {
    assert.equal(C.DOG_WIDTH_PX, 16);
    assert.equal(C.DOG_HEIGHT_PX, 16);
  });
});

describe('the event kinds are frozen string constants (C6)', () => {
  it('names the two U2 kinds', () => {
    assert.equal(C.EVENT_KINDS.COUNTDOWN_TICK, 'countdownTick');
    assert.equal(C.EVENT_KINDS.FETCH_COMPLETED, 'fetchCompleted');
  });

  it('cannot be extended at run time', () => {
    assert.ok(Object.isFrozen(C.EVENT_KINDS));
  });
});
