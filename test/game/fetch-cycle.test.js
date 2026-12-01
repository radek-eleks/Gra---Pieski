import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../../src/world.js';
import { run } from '../../src/simulation.js';
import { DOG_ENTITY_ID, HOME_X, HOME_Y } from '../../src/constants.js';

// The walking skeleton's pass criterion, driven through the real driver.
//
// Every other test in this Unit builds a hand-made world and calls one system.
// That is the right shape for pinning a rule, but it leaves the thing the owner
// actually approves — one complete throw-fetch cycle — resting on a smoke
// check. A code review found this gap. These tests close it: nothing is
// hand-placed except the keys held, and the assertions are the owner's own
// criterion, score rising by exactly 1 and a second throw being possible.

const FRAME_MS = 1000 / 60;

// Steer the dog toward a point by holding the keys a player would hold.
function keysToward(world, tx, ty) {
  const p = world.position[DOG_ENTITY_ID];
  const held = [];
  if (tx - p.x > 1) held.push('right');
  if (p.x - tx > 1) held.push('left');
  if (ty - p.y > 1) held.push('down');
  if (p.y - ty > 1) held.push('up');
  return held;
}

// Play until `done` or the frame budget runs out. Returns the final state.
//
// On success it runs one extra frame to let the state settle. That is not a
// convenience: `ScoringSystem` adds the point in the same step the fetch
// completes, but `RoundSystem` increments `fetchCount` and starts the next
// countdown on the step AFTER, because it runs before `MotionSystem` in the
// pass and so cannot see the flag until the next one. Stopping the moment the
// score moves catches the world mid-handshake.
function play(world, done, maxFrames = 4000) {
  let w = world;
  let acc = 0;
  let clock = 0;
  for (let i = 0; i < maxFrames; i++) {
    if (done(w)) {
      const settle = run(
        w,
        { frameId: i, heldKeys: [], pressedKeys: [] },
        FRAME_MS,
        acc,
        clock
      );
      return { world: settle.world, frames: i, finished: true };
    }
    // Chase the stick when there is one to chase, otherwise wait at home.
    const stick = w.stick?.[Object.keys(w.stick ?? {})[0]];
    const target =
      w.carry?.[DOG_ENTITY_ID] !== undefined
        ? { x: HOME_X, y: HOME_Y }
        : stick && stick.state === 'rest'
          ? w.position[Object.keys(w.stick)[0]]
          : { x: HOME_X, y: HOME_Y };
    const out = run(
      w,
      {
        frameId: i,
        heldKeys: keysToward(w, target.x, target.y),
        pressedKeys: [],
      },
      FRAME_MS,
      acc,
      clock
    );
    w = out.world;
    acc = out.accumulatorMs;
    clock = out.clockMs ?? clock;
  }
  return { world: w, frames: maxFrames, finished: done(w) };
}

describe('one complete fetch cycle, through the real driver', () => {
  it('scores exactly 1, and leaves a state where a second throw can be made', () => {
    const start = createWorld(7);
    assert.equal(start.score.points, 0, 'a new world starts at zero');

    const first = play(start, (w) => w.score.points >= 1);
    assert.ok(first.finished, `no fetch completed in ${first.frames} frames`);

    // The owner's criterion: exactly one, not two.
    assert.equal(first.world.score.points, 1);
    assert.equal(first.world.round.fetchCount, 1);

    // And the loop is ready to go again: nothing carried, a countdown running.
    assert.equal(first.world.carry?.[DOG_ENTITY_ID], undefined);
    assert.equal(first.world.round.fetchJustCompleted, false);
  });

  it('a second fetch scores exactly one more', () => {
    const first = play(createWorld(7), (w) => w.score.points >= 1);
    const second = play(first.world, (w) => w.score.points >= 2);
    assert.ok(second.finished, 'a second fetch never completed');
    assert.equal(second.world.score.points, 2);
    assert.equal(second.world.round.fetchCount, 2);
  });

  it('the score never moves without a fetch completing', () => {
    // Stand still at home for 600 steps. A stick is thrown and never fetched.
    let w = createWorld(11);
    let acc = 0;
    for (let i = 0; i < 600; i++) {
      const out = run(
        w,
        { frameId: i, heldKeys: [], pressedKeys: [] },
        FRAME_MS,
        acc,
        0
      );
      w = out.world;
      acc = out.accumulatorMs;
    }
    assert.equal(w.score.points, 0, 'standing still scored a point');
  });

  it('ten fetches take roughly the rhythm the owner chose', () => {
    // Brisk was about ten fetches in a ninety-second round. This asserts the
    // order of magnitude, not a precise figure: it is a guard against the
    // throw rule regressing to something that lands everything next to home.
    const out = play(createWorld(3), (w) => w.score.points >= 10, 20000);
    assert.ok(out.finished, 'ten fetches never completed');
    const seconds = (out.frames * FRAME_MS) / 1000;
    assert.ok(
      seconds > 40 && seconds < 160,
      `ten fetches took ${seconds.toFixed(1)}s, outside the plausible range`
    );
  });
});
