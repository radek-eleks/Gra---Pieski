import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { carryEdges } from '../../src/input/edge-buffer.js';

// The carry rule (NFR3.1, performance design): a pending edge set is held across
// frames and cleared only once a step has consumed it. The rule is one function,
// and it is pure, so NFR3.1 is three calls and three assertions.

describe('carryEdges unions arrivals when no step ran', () => {
  it('a zero-step frame keeps what was pending and adds what arrived', () => {
    assert.deepEqual(carryEdges(['up'], ['confirm']), ['up', 'confirm']);
  });

  it('the default stepsRun of zero behaves exactly like an explicit zero', () => {
    assert.deepEqual(
      carryEdges(['up'], ['confirm']),
      carryEdges(['up'], ['confirm'], 0)
    );
  });

  it('a repeated key is held once, since the set is a set', () => {
    assert.deepEqual(carryEdges(['confirm'], ['confirm']), ['confirm']);
  });
});

describe('carryEdges clears when a step ran', () => {
  it('a step that ran takes the arrivals and drops what was pending', () => {
    assert.deepEqual(carryEdges(['up'], ['confirm'], 1), ['confirm']);
  });

  it('after a step consumed the pending set, nothing is left', () => {
    assert.deepEqual(carryEdges(['confirm'], [], 2), []);
  });
});

describe('a press survives zero-step frames and is delivered exactly once (NFR3.1)', () => {
  it('a press through three zero-step frames reaches the next step once', () => {
    let pending = [];
    const deliveries = [];

    // Frames 1 to 3 run no step; frame 4 runs one. Each frame: arrive, step, carry.
    const frames = [
      { arriving: ['confirm'], stepsRun: 0 },
      { arriving: [], stepsRun: 0 },
      { arriving: [], stepsRun: 0 },
      { arriving: [], stepsRun: 1 },
    ];
    for (const frame of frames) {
      pending = carryEdges(pending, frame.arriving);
      if (frame.stepsRun > 0) {
        deliveries.push(pending);
      }
      pending = carryEdges(pending, [], frame.stepsRun);
    }

    assert.deepEqual(deliveries, [['confirm']]);
    assert.deepEqual(pending, []);
  });
});

describe('a tap latched in a zero-step frame is not lost (performance design)', () => {
  it('a tap carried across a zero-step frame reaches the next step', () => {
    let taps = carryEdges([], ['right']);
    taps = carryEdges(taps, [], 0);
    taps = carryEdges(taps, []);
    assert.deepEqual(taps, ['right']);
    taps = carryEdges(taps, [], 1);
    assert.deepEqual(taps, []);
  });
});

describe('carryEdges is pure', () => {
  it('does not mutate the arrays it is given', () => {
    const pending = ['up'];
    const arriving = ['confirm'];
    carryEdges(pending, arriving);
    carryEdges(pending, arriving, 1);
    assert.deepEqual(pending, ['up']);
    assert.deepEqual(arriving, ['confirm']);
  });
});
