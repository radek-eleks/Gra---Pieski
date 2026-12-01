// The dog (C8). 16 by 16, placeholder pixels. U5 repaints the pixels and may not
// change the size. mouthAnchor is measured from the top-left corner: the carried
// stick is drawn there, and it matches Constants' offset from the dog's centre.
//
// This module imports nothing, as C8 requires: a sprite is data, not a rule.

import { makeGrid } from './grid.js';

const ROWS = [
  '................',
  '....ddd.........',
  '...dbbbd........',
  '...dbbbbdd......',
  '..dbbbbbbbb.....',
  '..dbeebbbbb.....',
  '..dbbbbbbbbb....',
  '...bbbbbbbbbb...',
  '...bbbbbbbbbbb..',
  '...bbbbbbbbbb...',
  '...dd....dd.....',
  '...dd....dd.....',
  '...dd....dd.....',
  '................',
  '................',
  '................',
];

export const DOG = makeGrid('dog', ROWS, { x: 14, y: 8 });
