import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clampToField, withinRadius, distance } from '../../src/geometry.js';

// Every bound is an argument, so these literals are the whole specification.
const FIELD = { left: 0, top: 0, right: 640, bottom: 320 };

describe('clampToField keeps a box inside the field by its centre (AC4.1.3)', () => {
  it('leaves a centre that is already inside unchanged', () => {
    assert.deepEqual(clampToField(300, 150, 16, 16, FIELD), { x: 300, y: 150 });
  });

  it('insets the left edge by half the width', () => {
    assert.deepEqual(clampToField(-50, 150, 16, 16, FIELD), { x: 8, y: 150 });
  });

  it('insets the right edge by half the width', () => {
    assert.deepEqual(clampToField(900, 150, 16, 16, FIELD), { x: 632, y: 150 });
  });

  it('insets the top and bottom edges by half the height', () => {
    assert.deepEqual(clampToField(300, -10, 16, 16, FIELD), { x: 300, y: 8 });
    assert.deepEqual(clampToField(300, 999, 16, 16, FIELD), { x: 300, y: 312 });
  });

  it('clamps both axes at a corner', () => {
    assert.deepEqual(clampToField(-1, 999, 16, 16, FIELD), { x: 8, y: 312 });
  });

  it('allows the centre to reach exactly the inset limit', () => {
    assert.deepEqual(clampToField(8, 8, 16, 16, FIELD), { x: 8, y: 8 });
  });
});

describe('withinRadius is an inclusive circle test (pickup and home)', () => {
  it('is true at exactly the radius', () => {
    assert.equal(withinRadius(0, 0, 20, 0, 20), true);
  });

  it('is false just beyond the radius', () => {
    assert.equal(withinRadius(0, 0, 20.01, 0, 20), false);
  });

  it('is symmetric in its two points', () => {
    assert.equal(withinRadius(3, 4, 0, 0, 5), withinRadius(0, 0, 3, 4, 5));
  });
});

describe('distance is straight-line', () => {
  it('gives 5 for the 3-4-5 triangle', () => {
    assert.equal(distance(0, 0, 3, 4), 5);
  });

  it('gives 0 for coincident points', () => {
    assert.equal(distance(7, 9, 7, 9), 0);
  });
});

describe('Geometry imports nothing, so every bound is an argument (C12)', () => {
  it('has no import statements', () => {
    const source = fs.readFileSync(
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        '..',
        '..',
        'src',
        'geometry.js'
      ),
      'utf8'
    );
    assert.doesNotMatch(source, /^\s*import\b/m);
  });
});
