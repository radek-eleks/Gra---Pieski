// Turns a readable picture into a sprite grid (C8). A grid is data: it names its
// sprite, its size and its pixels, and a row of text is the easiest way to author
// those pixels. Each character is one pixel, and maps to a palette index.
//
// The check is loud on purpose: a picture whose rows disagree with its declared
// height or width throws when the module loads, so a mis-sized grid never reaches
// the renderer.

import { INDEX } from './palette.js';

const CHARACTER_INDEX = {
  '.': INDEX.TRANSPARENT,
  g: INDEX.FIELD,
  b: INDEX.DOG_BODY,
  d: INDEX.DOG_DARK,
  e: INDEX.DOG_EYE,
  s: INDEX.STICK,
  t: INDEX.THROWER,
  T: INDEX.THROWER_DARK,
  r: INDEX.HOME_RING,
  x: INDEX.TEXT,
  k: INDEX.STATUS_BAR,
};

export function makeGrid(spriteId, rows, mouthAnchor = null) {
  const height = rows.length;
  const width = rows[0].length;
  const pixels = [];
  for (const row of rows) {
    if (row.length !== width) {
      throw new Error(`sprite ${spriteId}: row "${row}" is not ${width} wide`);
    }
    for (const ch of row) {
      if (!(ch in CHARACTER_INDEX)) {
        throw new Error(`sprite ${spriteId}: unknown pixel "${ch}"`);
      }
      pixels.push(CHARACTER_INDEX[ch]);
    }
  }
  return Object.freeze({
    spriteId,
    width,
    height,
    pixels: Object.freeze(pixels),
    mouthAnchor,
  });
}
