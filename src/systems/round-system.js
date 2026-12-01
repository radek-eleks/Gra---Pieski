// RoundSystem (C3 step 2). Owns the countdown, the throw, the stick's flight and
// the stick entity's lifetime. MotionSystem never creates or removes the stick.
//
// The branches are taken in a fixed order: the fetch-completed reset first, then
// the countdown, then the flight. Checking the flag first means a stale phase
// cannot steer the branch (functional spec, Workflow 1 step 8).

import {
  COUNTDOWN_START_STEP,
  COUNTDOWN_STEP_MS,
  EVENT_KINDS,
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
  TIME_EPSILON_MS,
} from '../constants.js';
import { draw } from '../rng.js';
import { distance } from '../geometry.js';
import { appendEvent, removeEntity, withChanges } from '../world.js';

// Samples the resting place by rejection (functional spec, "Where the stick
// lands"). A uniform point in the field inset by FIELD_MARGIN_PX is accepted
// when its distance from home is in the band. Otherwise it is re-drawn, up to
// retryLimit attempts, and then the deterministic fallback is used. Clamping was
// measured and rejected: it re-targets nothing and delivers a 200 px mean.
//
// Each attempt takes two draws, one for x and one for y. The returned stream is
// the advanced one, so the caller stores it and the round stays reproducible.
export function sampleLanding(stream, retryLimit = THROW_RETRY_LIMIT) {
  const span = {
    x: FIELD_WIDTH_PX - 2 * FIELD_MARGIN_PX,
    y: FIELD_HEIGHT_PX - 2 * FIELD_MARGIN_PX,
  };
  let current = stream;
  for (let attempt = 0; attempt < retryLimit; attempt += 1) {
    const u = draw(current);
    const v = draw(u.next);
    current = v.next;
    const x = FIELD_MARGIN_PX + u.value * span.x;
    const y = FIELD_MARGIN_PX + v.value * span.y;
    const d = distance(x, y, HOME_X, HOME_Y);
    if (d >= THROW_DISTANCE_MIN_PX && d <= THROW_DISTANCE_MAX_PX) {
      return { x, y, stream: current };
    }
  }
  return { x: THROW_FALLBACK_X, y: THROW_FALLBACK_Y, stream: current };
}

// The machine throws: one stick entity, in flight, from the thrower to a place
// chosen now. The phase moves to chasing.
function launchStick(world) {
  const landing = sampleLanding(world.rng);
  const id = STICK_ENTITY_ID;
  return withChanges(world, {
    entities: { ...world.entities, [id]: { id, kind: 'stick' } },
    position: {
      ...world.position,
      [id]: { entityId: id, x: THROWER_X, y: THROWER_Y },
    },
    sprite: {
      ...world.sprite,
      [id]: { entityId: id, spriteId: 'stick', variant: 'plain' },
    },
    stick: {
      ...world.stick,
      [id]: {
        entityId: id,
        state: 'flight',
        restX: landing.x,
        restY: landing.y,
        flightMsRemaining: STICK_FLIGHT_MS,
      },
    },
    rng: landing.stream,
    round: { ...world.round, phase: 'chasing', countdownStep: 0 },
  });
}

// Counts the step clock down by one fixed step. When it reaches zero, the number
// drops and COUNTDOWN_STEP_MS is ADDED back, so no remainder is lost and each
// number lasts exactly 60 steps. The tolerance keeps the boundary on step 60.
// Reaching zero is the launch: the machine throws on that same step.
function advanceCountdown(world, nowMs) {
  const round = world.round;
  const remaining = round.countdownMsRemaining - FIXED_STEP_MS;

  if (remaining > TIME_EPSILON_MS) {
    return withChanges(world, {
      round: { ...round, countdownMsRemaining: remaining },
    });
  }

  const countdownStep = round.countdownStep - 1;
  const refilled = remaining + COUNTDOWN_STEP_MS;

  if (countdownStep === 0) {
    return launchStick(
      withChanges(world, {
        round: { ...round, countdownStep, countdownMsRemaining: refilled },
      })
    );
  }

  // A tick is appended when a number begins.
  const events = appendEvent(world.events, {
    kind: EVENT_KINDS.COUNTDOWN_TICK,
    atMs: nowMs,
    step: countdownStep,
  });

  return withChanges(world, {
    round: { ...round, countdownStep, countdownMsRemaining: refilled },
    events,
  });
}

// Moves the flying stick along the straight line from the thrower to its
// resting place, and lands it when the flight time is spent.
function advanceFlight(world) {
  const id = STICK_ENTITY_ID;
  const stick = world.stick[id];
  if (!stick || stick.state !== 'flight') {
    return world;
  }

  const remaining = stick.flightMsRemaining - FIXED_STEP_MS;
  if (remaining > TIME_EPSILON_MS) {
    const progress = 1 - remaining / STICK_FLIGHT_MS;
    return withChanges(world, {
      stick: {
        ...world.stick,
        [id]: { ...stick, flightMsRemaining: remaining },
      },
      position: {
        ...world.position,
        [id]: {
          entityId: id,
          x: THROWER_X + (stick.restX - THROWER_X) * progress,
          y: THROWER_Y + (stick.restY - THROWER_Y) * progress,
        },
      },
    });
  }

  return withChanges(world, {
    stick: {
      ...world.stick,
      [id]: { ...stick, state: 'rest', flightMsRemaining: 0 },
    },
    position: {
      ...world.position,
      [id]: { entityId: id, x: stick.restX, y: stick.restY },
    },
  });
}

// The next cycle, after a fetch completed on the previous step. The stick
// entity's lifetime ends here, because RoundSystem owns it. The clock is set to
// a full step, not decremented, and the number begins at three, which is a tick.
function startNextCycle(world, nowMs) {
  const stripped = removeEntity(world, STICK_ENTITY_ID);
  return withChanges(stripped, {
    round: {
      ...world.round,
      phase: 'countdown',
      countdownStep: COUNTDOWN_START_STEP,
      countdownMsRemaining: COUNTDOWN_STEP_MS,
      fetchCount: world.round.fetchCount + 1,
      fetchJustCompleted: false,
    },
    events: appendEvent(world.events, {
      kind: EVENT_KINDS.COUNTDOWN_TICK,
      atMs: nowMs,
      step: COUNTDOWN_START_STEP,
    }),
  });
}

// The branch order is fixed. The completion flag is read BEFORE the phase, so a
// stale phase cannot steer the branch (functional spec, Workflow 1 step 8).
export function roundSystem(world, input, nowMs) {
  if (world.round.fetchJustCompleted) {
    return startNextCycle(world, nowMs);
  }
  if (world.round.phase === 'countdown') {
    return advanceCountdown(world, nowMs);
  }
  return advanceFlight(world);
}
