// The sprite registry (C8): the one place the renderer looks up a grid by id.
// A lookup that finds nothing returns undefined, and the renderer draws nothing
// for it, so an unknown id never stops the game.

import { DOG } from './dog.js';
import { FIELD, THROWER } from './field.js';
import { STICK } from './stick.js';

export { DIGIT_GLYPHS } from './font.js';
export { PALETTE, INDEX } from './palette.js';

const REGISTRY = new Map([
  [FIELD.spriteId, FIELD],
  [THROWER.spriteId, THROWER],
  [DOG.spriteId, DOG],
  [STICK.spriteId, STICK],
]);

export function getSprite(spriteId) {
  return REGISTRY.get(spriteId);
}
