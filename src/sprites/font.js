// The pixel font (C8, FR7.5). U2 ships the digits only, because the score and the
// countdown are numbers. U3 adds the letters for the menu. Each glyph is 3 by 5.
// This module imports nothing (C8).

import { makeGrid } from './grid.js';

const DIGIT_ROWS = [
  ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  ['.x.', 'xx.', '.x.', '.x.', 'xxx'],
  ['xxx', '..x', 'xxx', 'x..', 'xxx'],
  ['xxx', '..x', 'xxx', '..x', 'xxx'],
  ['x.x', 'x.x', 'xxx', '..x', '..x'],
  ['xxx', 'x..', 'xxx', '..x', 'xxx'],
  ['xxx', 'x..', 'xxx', 'x.x', 'xxx'],
  ['xxx', '..x', '..x', '..x', '..x'],
  ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
  ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
];

// DIGIT_GLYPHS[n] draws the digit n. Its spriteId is digitN.
export const DIGIT_GLYPHS = Object.freeze(
  DIGIT_ROWS.map((rows, digit) => makeGrid(`digit${digit}`, rows))
);
