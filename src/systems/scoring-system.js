// ScoringSystem (C3 step 5). Runs after MotionSystem in the same step, so it
// sees the fetchJustCompleted flag that MotionSystem sets in that step.
//
// It takes only the world: it reads no input and no time. A system that needs
// neither may omit those arguments, and lint would otherwise flag them unused.

import { FETCH_POINTS } from '../constants.js';
import { withChanges } from '../world.js';

export function scoringSystem(world) {
  if (world.screen.screen !== 'playing' || world.round.phase === 'over') {
    return world;
  }
  if (!world.round.fetchJustCompleted) {
    return world;
  }
  return withChanges(world, {
    score: { points: world.score.points + FETCH_POINTS },
  });
}
