// The seeded generator (ADR-006, C2, NFR5.5). mulberry32, written as a pure
// function of (seed, drawCount) rather than as a closure with a hidden cursor.
//
// A stream is a plain object { seed, drawCount }. draw(stream) returns the value
// for that position and the NEXT stream. Nothing here reads entropy, the clock
// or the DOM: the same seed gives the same sequence on every run, which is what
// lets a round be reproduced and a throw be asserted on an exact value.
//
// This file has its own no-magic-numbers relaxation (eslint.config.js): the
// mulberry32 constants are hex values with no nameable meaning. Its entropy and
// clock restrictions still apply.

// mulberry32 steps its 32-bit state by this odd constant on every draw.
const GOLDEN_STEP = 0x6d2b79f5;
const TWO_POW_32 = 0x100000000;

// The state the n-th draw (0-based) reads: the seed advanced by n+1 steps.
function stateAt(seed, drawCount) {
  return (seed + Math.imul(drawCount + 1, GOLDEN_STEP)) >>> 0;
}

function mix(state) {
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

export function draw(stream) {
  const value = mix(stateAt(stream.seed, stream.drawCount)) / TWO_POW_32;
  return {
    value,
    next: { seed: stream.seed, drawCount: stream.drawCount + 1 },
  };
}
