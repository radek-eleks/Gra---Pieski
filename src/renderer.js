// Renderer (C7, ADR-005). Reads the world and draws it. It writes nothing: it
// takes the world as an argument, returns nothing, and keeps nothing between
// frames. Coordinates are logical (640 by 360); Shell applies the integer scale
// to the context before calling in (C10).
//
// No automated test, by the owner's decision: this module is checked by hand in
// Chrome, Edge and Firefox and recorded in the pull request.
//
// Draw order, back to front (frontend-components.md): the field, home, the
// thrower, the stick, the dog, then the status bar over everything.

import {
  DIGIT_GAP_PX,
  DIGIT_PIXEL_PX,
  DOG_ENTITY_ID,
  FIELD_HEIGHT_PX,
  FIELD_WIDTH_PX,
  HOME_RADIUS_PX,
  HOME_RING_WIDTH_PX,
  HOME_X,
  HOME_Y,
  SCORE_LEFT_PX,
  STATUS_BAR_HEIGHT_PX,
  STICK_ENTITY_ID,
  THROWER_X,
  THROWER_Y,
} from './constants.js';
import { DIGIT_GLYPHS, INDEX, PALETTE, getSprite } from './sprites/index.js';

// The fill colour of a palette index, set on the context only when it changes.
function paintPixels(ctx, grid, left, top) {
  let lastIndex = -1;
  for (let row = 0; row < grid.height; row += 1) {
    for (let col = 0; col < grid.width; col += 1) {
      const index = grid.pixels[row * grid.width + col];
      if (index === INDEX.TRANSPARENT) {
        continue;
      }
      if (index !== lastIndex) {
        ctx.fillStyle = PALETTE[index].hex;
        lastIndex = index;
      }
      ctx.fillRect(left + col, top + row, 1, 1);
    }
  }
}

// Draws a grid centred on (x, y), rounded to whole logical pixels.
function paintCentred(ctx, grid, x, y) {
  paintPixels(
    ctx,
    grid,
    Math.round(x - grid.width / 2),
    Math.round(y - grid.height / 2)
  );
}

function drawField(ctx) {
  const field = getSprite('field');
  ctx.fillStyle = PALETTE[field.pixels[0]].hex;
  ctx.fillRect(0, STATUS_BAR_HEIGHT_PX, FIELD_WIDTH_PX, FIELD_HEIGHT_PX);
}

// Home is always marked, and its ring is brighter while the dog carries a stick.
function drawHome(ctx, carrying) {
  ctx.beginPath();
  ctx.arc(
    HOME_X,
    STATUS_BAR_HEIGHT_PX + HOME_Y,
    HOME_RADIUS_PX,
    0,
    Math.PI * 2
  );
  ctx.lineWidth = HOME_RING_WIDTH_PX;
  ctx.strokeStyle = carrying
    ? PALETTE[INDEX.HOME_RING].hex
    : PALETTE[INDEX.THROWER_DARK].hex;
  ctx.stroke();
}

function drawThrower(ctx) {
  paintCentred(
    ctx,
    getSprite('thrower'),
    THROWER_X,
    STATUS_BAR_HEIGHT_PX + THROWER_Y
  );
}

// The stick is drawn wherever its position row says: on the ground, in flight,
// or at the dog's mouth. Nothing is drawn while the stick does not exist.
function drawStick(ctx, world) {
  const position = world.position[STICK_ENTITY_ID];
  if (!world.stick[STICK_ENTITY_ID] || !position) {
    return;
  }
  paintCentred(
    ctx,
    getSprite('stick'),
    position.x,
    STATUS_BAR_HEIGHT_PX + position.y
  );
}

function drawDog(ctx, world) {
  const position = world.position[DOG_ENTITY_ID];
  paintCentred(
    ctx,
    getSprite('dog'),
    position.x,
    STATUS_BAR_HEIGHT_PX + position.y
  );
}

// Draws a run of digits left to right, starting at x, vertically centred in the
// bar. Returns the x just past the last digit.
function drawDigits(ctx, text, x) {
  const glyphHeight = DIGIT_GLYPHS[0].height * DIGIT_PIXEL_PX;
  const top = Math.floor((STATUS_BAR_HEIGHT_PX - glyphHeight) / 2);
  let left = x;
  for (const ch of text) {
    const glyph = DIGIT_GLYPHS[Number(ch)];
    if (!glyph) {
      continue;
    }
    for (let row = 0; row < glyph.height; row += 1) {
      for (let col = 0; col < glyph.width; col += 1) {
        if (glyph.pixels[row * glyph.width + col] === INDEX.TRANSPARENT) {
          continue;
        }
        ctx.fillStyle = PALETTE[INDEX.TEXT].hex;
        ctx.fillRect(
          left + col * DIGIT_PIXEL_PX,
          top + row * DIGIT_PIXEL_PX,
          DIGIT_PIXEL_PX,
          DIGIT_PIXEL_PX
        );
      }
    }
    left += glyph.width * DIGIT_PIXEL_PX + DIGIT_GAP_PX;
  }
  return left;
}

// The status bar: the score on the left, and the countdown digit centred while
// the round is counting down. Drawn last, over everything.
function drawStatusBar(ctx, world) {
  ctx.fillStyle = PALETTE[INDEX.STATUS_BAR].hex;
  ctx.fillRect(0, 0, FIELD_WIDTH_PX, STATUS_BAR_HEIGHT_PX);

  drawDigits(ctx, String(world.score.points), SCORE_LEFT_PX);

  if (world.round.phase === 'countdown') {
    const glyph = DIGIT_GLYPHS[world.round.countdownStep];
    if (glyph) {
      const width = glyph.width * DIGIT_PIXEL_PX;
      drawDigits(
        ctx,
        String(world.round.countdownStep),
        Math.floor((FIELD_WIDTH_PX - width) / 2)
      );
    }
  }
}

// The playing branch. The only branch in U2; C7 says an unknown screen draws
// nothing, and the dispatch below does that for every screen not listed.
const BRANCHES = {
  playing(ctx, world) {
    drawField(ctx);
    drawHome(ctx, world.carry[DOG_ENTITY_ID] !== undefined);
    drawThrower(ctx);
    drawStick(ctx, world);
    drawDog(ctx, world);
    drawStatusBar(ctx, world);
  },
};

export function draw(ctx, world) {
  const name = world.screen.screen;
  if (Object.hasOwn(BRANCHES, name)) {
    BRANCHES[name](ctx, world);
  }
}
