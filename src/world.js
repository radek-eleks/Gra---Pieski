// The world snapshot (contract C2). One immutable object, replaced each step and
// never mutated (ADR-002). Tables are keyed by entity id, or are singletons.
//
// createWorld is the only place a world is written rather than derived, and so
// it is where C2's missing-field defaults are real (C11). Each later Unit adds
// its own defaults here.

import {
  COUNTDOWN_START_STEP,
  COUNTDOWN_STEP_MS,
  DOG_ENTITY_ID,
  HOME_X,
  HOME_Y,
} from './constants.js';

// Builds the first frame. The world is born mid-countdown, because U2 has no
// reset branch: the first countdown is already running when the page opens.
export function createWorld(seed) {
  return {
    entities: {
      [DOG_ENTITY_ID]: { id: DOG_ENTITY_ID, kind: 'dog' },
    },
    position: {
      [DOG_ENTITY_ID]: { entityId: DOG_ENTITY_ID, x: HOME_X, y: HOME_Y },
    },
    velocity: {
      [DOG_ENTITY_ID]: { entityId: DOG_ENTITY_ID, dx: 0, dy: 0 },
    },
    facing: {
      [DOG_ENTITY_ID]: {
        entityId: DOG_ENTITY_ID,
        direction: 'down',
        runDistance: 0,
        leaning: 0,
      },
    },
    sprite: {
      [DOG_ENTITY_ID]: {
        entityId: DOG_ENTITY_ID,
        spriteId: 'dog',
        variant: 'idle',
      },
    },
    carry: {},
    stick: {},
    round: {
      phase: 'countdown',
      countdownStep: COUNTDOWN_START_STEP,
      countdownMsRemaining: COUNTDOWN_STEP_MS,
      fetchCount: 0,
      fetchJustCompleted: false,
    },
    score: { points: 0 },
    screen: { screen: 'playing' },
    rng: { seed, drawCount: 0 },
    events: { entries: [] },
  };
}

// Returns a new world with the given top-level fields replaced. The untouched
// tables keep their references, which is what keeps a step cheap (NFR2.2).
export function withChanges(world, changes) {
  return { ...world, ...changes };
}

// Returns a new events table with one entry appended. Systems append; only the
// Simulation clears the list (C6, ADR-007).
export function appendEvent(events, entry) {
  return { entries: [...events.entries, entry] };
}

// Returns a world with one entity's rows removed from every entity-keyed table.
// A table that does not hold the id keeps its own reference.
const ENTITY_TABLES = [
  'entities',
  'position',
  'velocity',
  'facing',
  'sprite',
  'carry',
  'stick',
];

export function removeEntity(world, entityId) {
  const changes = {};
  for (const name of ENTITY_TABLES) {
    if (entityId in world[name]) {
      const table = { ...world[name] };
      delete table[entityId];
      changes[name] = table;
    }
  }
  return withChanges(world, changes);
}
