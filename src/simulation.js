// Simulation (C3 and C11): the ordered pass of the five systems, and the driver
// that turns a frame's real time into whole fixed steps.
//
// The systems are the only code here. Nothing in this module reads the clock, the
// DOM or the entropy source: the time a step sees arrives as an argument, which
// is what lets every rule run in plain Node (NFR6).

import {
  FIXED_STEP_MS,
  FRAME_TIME_CAP_MS,
  TIME_EPSILON_MS,
} from './constants.js';
import { screenSystem } from './systems/screen-system.js';
import { roundSystem } from './systems/round-system.js';
import { hazardSystem } from './systems/hazard-system.js';
import { motionSystem } from './systems/motion-system.js';
import { scoringSystem } from './systems/scoring-system.js';
import { withChanges } from './world.js';

const isPlaying = (world) => world.screen.screen === 'playing';
const isPlayingUnfinished = (world) =>
  world.screen.screen === 'playing' && world.round.phase !== 'over';

// The C3 order. Each entry names its run condition. The order is part of the
// contract: the scoring system reads a flag that motion sets in the same step,
// and the round system reads the flag only on the step after.
const SYSTEMS = [
  { name: 'screenSystem', run: screenSystem, runsWhen: () => true },
  { name: 'roundSystem', run: roundSystem, runsWhen: isPlaying },
  { name: 'hazardSystem', run: hazardSystem, runsWhen: isPlayingUnfinished },
  { name: 'motionSystem', run: motionSystem, runsWhen: isPlayingUnfinished },
  { name: 'scoringSystem', run: scoringSystem, runsWhen: isPlayingUnfinished },
];

export const SYSTEM_ORDER = SYSTEMS.map((system) => system.name);

// One fixed step. The events list is cleared first, so it holds only what this
// step appends (C6). The driver collects it after the step returns.
export function step(world, inputFrame, nowMs) {
  let next = withChanges(world, { events: { entries: [] } });
  for (const system of SYSTEMS) {
    if (system.runsWhen(next)) {
      next = system.run(next, inputFrame, nowMs);
    }
  }
  return next;
}

// Edge presses (pressedKeys) reach the first step of a frame only; level input
// (heldKeys) reaches every step (C4). Returns the input one step should see.
export function inputForStep(inputFrame, stepIndex) {
  if (stepIndex === 0) {
    return inputFrame;
  }
  return { ...inputFrame, pressedKeys: [] };
}

// Runs whole fixed steps from the accumulator. The frame's time is capped before
// it enters the accumulator, so the accumulator can never hold more than the cap
// (NFR2.3). The loop is repeated subtraction: 250 ms drains in exactly 15 steps,
// whereas Math.floor(250 / (1000 / 60)) gives 14 and must not be used.
//
// clockMs is the simulation clock. It advances by one fixed step on each step
// that runs while the screen is playing, and holds otherwise, so a pause does not
// age the absolute times that later Units record (C11).
export function run(
  world,
  inputFrame,
  frameTimeMs,
  accumulatorMs,
  clockMs = 0
) {
  let accumulator = accumulatorMs + Math.min(frameTimeMs, FRAME_TIME_CAP_MS);
  let current = world;
  let clock = clockMs;
  let stepsRun = 0;
  const events = [];

  while (accumulator + TIME_EPSILON_MS >= FIXED_STEP_MS) {
    const playing = isPlaying(current);
    current = step(current, inputForStep(inputFrame, stepsRun), clock);
    events.push(...current.events.entries);
    current = withChanges(current, { events: { entries: [] } });
    if (playing) {
      clock += FIXED_STEP_MS;
    }
    accumulator -= FIXED_STEP_MS;
    stepsRun += 1;
  }

  return {
    world: stepsRun === 0 ? world : current,
    // The tolerance can leave a residue of about -1e-13 ms; it is not debt.
    accumulatorMs: Math.max(accumulator, 0),
    events,
    stepsRun,
    clockMs: clock,
  };
}
