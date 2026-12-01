// The field and the thrower machine (C8). This module imports nothing (C8).
//
// The field is drawn as one filled rectangle, 640 by 320, in the field colour.
// Its grid is the one palette pixel that colour comes from, so there is nothing
// to tile and a 204,800-entry array is never built. U5 may repaint the pixel.
//
// The thrower is 16 by 16 and sits at THROWER_X, THROWER_Y in Constants, drawn
// centred on that point by the renderer.

import { makeGrid } from './grid.js';

export const FIELD = makeGrid('field', ['g']);

const THROWER_ROWS = [
  '................',
  '....TTTTTTTT....',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TtttttttttT..',
  '...TTTTTTTTTTT..',
  '................',
  '................',
  '................',
  '................',
];

export const THROWER = makeGrid('thrower', THROWER_ROWS);
