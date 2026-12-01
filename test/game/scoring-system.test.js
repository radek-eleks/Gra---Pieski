import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, withChanges } from '../../src/world.js';
import { scoringSystem } from '../../src/systems/scoring-system.js';

const NO_INPUT = Object.freeze({ frameId: 0, heldKeys: [], pressedKeys: [] });
const NOW_MS = 0;

// A fresh first frame with the fetch handshake flag set or not, and points as given.
function worldWith({
  justCompleted,
  points = 0,
  screen = 'playing',
  phase = 'chasing',
}) {
  const base = createWorld(1);
  return withChanges(base, {
    round: { ...base.round, fetchJustCompleted: justCompleted, phase },
    score: { points },
    screen: { screen },
  });
}

describe('ScoringSystem adds exactly one point per completed fetch (AC7.1.1)', () => {
  it('a set fetchJustCompleted flag adds exactly one point', () => {
    const next = scoringSystem(
      worldWith({ justCompleted: true, points: 0 }),
      NO_INPUT,
      NOW_MS
    );
    assert.equal(next.score.points, 1);
  });

  it('a second completed fetch takes the score from 1 to 2', () => {
    const next = scoringSystem(
      worldWith({ justCompleted: true, points: 1 }),
      NO_INPUT,
      NOW_MS
    );
    assert.equal(next.score.points, 2);
  });

  it('an unset flag adds no point and returns the world by reference', () => {
    const world = worldWith({ justCompleted: false, points: 3 });
    assert.equal(scoringSystem(world, NO_INPUT, NOW_MS), world);
  });

  it('the score never decreases', () => {
    const next = scoringSystem(
      worldWith({ justCompleted: false, points: 7 }),
      NO_INPUT,
      NOW_MS
    );
    assert.equal(next.score.points, 7);
  });

  it('touches only the score table and leaves round and rng by reference', () => {
    const world = worldWith({ justCompleted: true, points: 0 });
    const next = scoringSystem(world, NO_INPUT, NOW_MS);
    assert.equal(next.round, world.round);
    assert.equal(next.rng, world.rng);
    assert.equal(next.position, world.position);
  });
});

describe('ScoringSystem runs only on a playing, unfinished round', () => {
  it('does nothing when the screen is not playing', () => {
    const world = worldWith({ justCompleted: true, points: 0, screen: 'menu' });
    assert.equal(scoringSystem(world, NO_INPUT, NOW_MS), world);
  });

  it('does nothing when the phase is over', () => {
    const world = worldWith({ justCompleted: true, points: 0, phase: 'over' });
    assert.equal(scoringSystem(world, NO_INPUT, NOW_MS), world);
  });
});
