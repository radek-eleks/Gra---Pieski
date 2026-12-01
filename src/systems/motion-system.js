// MotionSystem (C3 step 4). Owns the dog's movement, the pickup of a resting
// stick, the carry, the completion of a fetch, and the dog's Sprite.variant.
//
// Its internal order is a rule, not a detail (functional spec, Workflow 1 step 6):
//   1. move the dog
//   2. pickup: if the dog is not carrying, a stick is at rest, and it is in range
//   3. completion: if the dog is carrying and is at home
// Reversing pickup and completion loses the fetch when a stick rests on home.
//
// This file holds the movement. Pickup and completion are added after it.

import {
  DOG_ENTITY_ID,
  DOG_HEIGHT_PX,
  DOG_MOUTH_DX_PX,
  DOG_MOUTH_DY_PX,
  DOG_SPEED_PX_PER_S,
  DOG_WIDTH_PX,
  EVENT_KINDS,
  FIELD_HEIGHT_PX,
  FIELD_WIDTH_PX,
  FIXED_STEP_MS,
  HOME_RADIUS_PX,
  HOME_X,
  HOME_Y,
  MS_PER_SECOND,
  PICKUP_RADIUS_PX,
  STICK_ENTITY_ID,
} from '../constants.js';
import { clampToField, withinRadius } from '../geometry.js';
import { appendEvent, withChanges } from '../world.js';

const FIELD_BOUNDS = {
  left: 0,
  top: 0,
  right: FIELD_WIDTH_PX,
  bottom: FIELD_HEIGHT_PX,
};

// Turns the held logical keys into a velocity in pixels per second. Each axis
// sums its two directions, so opposite keys cancel. A diagonal is normalised so
// its vector has the single-axis speed, not its components. A held set is a set:
// up held twice is still one input.
export function steeringVelocity(heldKeys) {
  const has = (key) => heldKeys.includes(key);
  const ax = (has('right') ? 1 : 0) - (has('left') ? 1 : 0);
  const ay = (has('down') ? 1 : 0) - (has('up') ? 1 : 0);
  const scale = ax !== 0 && ay !== 0 ? Math.SQRT1_2 : 1;
  return {
    dx: ax * DOG_SPEED_PX_PER_S * scale,
    dy: ay * DOG_SPEED_PX_PER_S * scale,
  };
}

function moveDog(world, input) {
  const id = DOG_ENTITY_ID;
  const velocity = steeringVelocity(input.heldKeys);
  const stepSeconds = FIXED_STEP_MS / MS_PER_SECOND;
  const from = world.position[id];
  const clamped = clampToField(
    from.x + velocity.dx * stepSeconds,
    from.y + velocity.dy * stepSeconds,
    DOG_WIDTH_PX,
    DOG_HEIGHT_PX,
    FIELD_BOUNDS
  );
  return withChanges(world, {
    velocity: {
      ...world.velocity,
      [id]: { entityId: id, dx: velocity.dx, dy: velocity.dy },
    },
    position: {
      ...world.position,
      [id]: { entityId: id, x: clamped.x, y: clamped.y },
    },
  });
}

// Pickup: an empty carry, a stick at rest, and the dog within the pickup radius.
// No pickup while the completion flag is still set, so a fetch cannot be picked
// up again in the step after it completed (RoundSystem removes the stick then).
function pickupStick(world) {
  const id = DOG_ENTITY_ID;
  const stick = world.stick[STICK_ENTITY_ID];
  const dog = world.position[id];
  const stickPos = world.position[STICK_ENTITY_ID];
  if (
    world.carry[id] ||
    world.round.fetchJustCompleted ||
    !stick ||
    stick.state !== 'rest' ||
    !withinRadius(dog.x, dog.y, stickPos.x, stickPos.y, PICKUP_RADIUS_PX)
  ) {
    return world;
  }
  return withChanges(world, {
    carry: {
      [id]: { entityId: id, carriedEntityId: STICK_ENTITY_ID },
    },
    sprite: {
      ...world.sprite,
      [id]: { ...world.sprite[id], variant: 'carrying' },
    },
    round: { ...world.round, phase: 'carrying' },
  });
}

// While carried, the stick is drawn at the dog's mouth. Only its place changes;
// the entity persists.
function carriedStickFollows(world) {
  const id = DOG_ENTITY_ID;
  if (!world.carry[id]) {
    return world;
  }
  const dog = world.position[id];
  return withChanges(world, {
    position: {
      ...world.position,
      [STICK_ENTITY_ID]: {
        entityId: STICK_ENTITY_ID,
        x: dog.x + DOG_MOUTH_DX_PX,
        y: dog.y + DOG_MOUTH_DY_PX,
      },
    },
  });
}

// Completion: carrying and within the home radius. Clearing Carry is what stops
// this firing again on the next step. The phase follows Carry back to chasing.
function completeFetch(world, nowMs) {
  const id = DOG_ENTITY_ID;
  const dog = world.position[id];
  if (
    !world.carry[id] ||
    !withinRadius(dog.x, dog.y, HOME_X, HOME_Y, HOME_RADIUS_PX)
  ) {
    return world;
  }
  const carry = { ...world.carry };
  delete carry[id];
  return withChanges(world, {
    carry,
    sprite: {
      ...world.sprite,
      [id]: { ...world.sprite[id], variant: 'idle' },
    },
    round: {
      ...world.round,
      phase: 'chasing',
      fetchJustCompleted: true,
    },
    events: appendEvent(world.events, {
      kind: EVENT_KINDS.FETCH_COMPLETED,
      atMs: nowMs,
    }),
  });
}

// The internal order is the rule: move, then pickup, then completion. Reversing
// pickup and completion would lose a fetch whose stick rests on home.
export function motionSystem(world, input, nowMs) {
  const moved = moveDog(world, input);
  const picked = pickupStick(moved);
  const following = carriedStickFollows(picked);
  return completeFetch(following, nowMs);
}
