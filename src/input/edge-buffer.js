// The carry rule for edge presses and tapped keys (NFR3.1, performance design).
//
// A pending set is held across frames and cleared only once a step has consumed
// it. A frame that runs no whole step leaves the set pending; a frame that runs at
// least one step delivers it to that step and clears it. Held keys are not carried
// here: they are level input, re-read every frame.
//
// This module is pure. It touches no DOM and no clock, so the rule is tested in
// plain Node and stays outside the shell relaxation in eslint.config.js.

// carryEdges(pending, arriving, stepsRun) -> the next pending set.
//   stepsRun > 0: the steps consumed what was pending; the next set is what arrived.
//   stepsRun = 0: nothing was consumed; pending and arriving are unioned.
// Omitting stepsRun is the same as passing zero, so the pre-step call leaves it off.
export function carryEdges(pending, arriving, stepsRun = 0) {
  if (stepsRun > 0) {
    return [...arriving];
  }
  return [...new Set([...pending, ...arriving])];
}
