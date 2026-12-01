import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getSprite, DIGIT_GLYPHS, PALETTE } from '../../src/sprites/index.js';
import {
  DOG_HEIGHT_PX,
  DOG_MOUTH_DX_PX,
  DOG_MOUTH_DY_PX,
  DOG_WIDTH_PX,
} from '../../src/constants.js';

// Every spriteId the renderer asks for. Renderer.js is the only consumer, so the
// list is the set of ids its draw calls name.
const RENDERER_SPRITE_IDS = ['field', 'thrower', 'dog', 'stick'];

function assertGridShape(grid) {
  assert.equal(typeof grid.spriteId, 'string');
  assert.equal(
    grid.pixels.length,
    grid.width * grid.height,
    `${grid.spriteId}: ${grid.pixels.length} pixels for ${grid.width}x${grid.height}`
  );
  for (const index of grid.pixels) {
    assert.ok(
      Number.isInteger(index) && index >= 0 && index < PALETTE.length,
      `${grid.spriteId}: colour index ${index} is outside the palette`
    );
  }
}

describe('every spriteId the renderer asks for resolves to a grid (C8)', () => {
  for (const id of RENDERER_SPRITE_IDS) {
    it(`${id} resolves`, () => {
      const grid = getSprite(id);
      assert.ok(grid, `no grid for ${id}`);
      assert.equal(grid.spriteId, id);
    });
  }

  it('an unknown id resolves to nothing rather than throwing', () => {
    assert.equal(getSprite('no-such-sprite'), undefined);
  });
});

describe('every grid has pixel count equal to width times height (C8)', () => {
  for (const id of RENDERER_SPRITE_IDS) {
    it(`${id} is well-formed`, () => {
      assertGridShape(getSprite(id));
    });
  }

  for (const [index, glyph] of DIGIT_GLYPHS.entries()) {
    it(`the digit ${index} glyph is well-formed`, () => {
      assertGridShape({ spriteId: `digit${index}`, ...glyph });
    });
  }
});

describe('the dog sprite is the size and anchor the constants state (C8)', () => {
  const dog = getSprite('dog');

  it('is the same size as the dog in Constants', () => {
    assert.equal(dog.width, DOG_WIDTH_PX);
    assert.equal(dog.height, DOG_HEIGHT_PX);
  });

  it('places its mouth where the carried stick is drawn', () => {
    // Constants carries the offset from the dog's centre; the sprite carries the
    // same point from its top-left corner. The two must agree.
    assert.equal(dog.mouthAnchor.x, DOG_WIDTH_PX / 2 + DOG_MOUTH_DX_PX);
    assert.equal(dog.mouthAnchor.y, DOG_HEIGHT_PX / 2 + DOG_MOUTH_DY_PX);
  });
});

describe('the digit glyphs cover 0 to 9 for the countdown and score (FR7.5)', () => {
  it('there are ten glyphs', () => {
    assert.equal(DIGIT_GLYPHS.length, 10);
  });

  it('every glyph is three pixels wide and five tall', () => {
    for (const glyph of DIGIT_GLYPHS) {
      assert.equal(glyph.width, 3);
      assert.equal(glyph.height, 5);
    }
  });
});

describe('the placeholder palette is well-formed', () => {
  it('index 0 is transparent, so an empty pixel draws nothing', () => {
    assert.equal(PALETTE[0].hex, null);
  });

  it('every visible entry has a token and a hex colour', () => {
    for (const entry of PALETTE.slice(1)) {
      assert.equal(typeof entry.token, 'string');
      assert.match(entry.hex, /^#[0-9a-f]{6}$/i);
    }
  });
});
