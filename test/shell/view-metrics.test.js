import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { viewMetrics } from '../../src/shell/view-metrics.js';

// Every row of the viewport-to-scale table in inception/refined-mockups/mockups.md.
// Viewport values are physical pixels, as that table states them. The DPR is
// passed through unchanged, so 1 is used here; scale does not depend on it.
const SCALE_TABLE = [
  // [viewport width, viewport height, scale, canvas origin X, canvas origin Y]
  [1366, 650, 1, 363, 145], // 1366x768 laptop, maximised
  [1366, 768, 2, 43, 24], // 1366x768 laptop, fullscreen
  [1920, 950, 2, 320, 115], // 1920x1080, maximised
  [1920, 1080, 3, 0, 0], // 1920x1080, fullscreen
  [2560, 1310, 3, 320, 115], // 2560x1440, maximised
  [2560, 1440, 4, 0, 0], // 2560x1440, fullscreen
];

describe('viewMetrics matches every row of the mockups scale table', () => {
  for (const [width, height, scale, originX, originY] of SCALE_TABLE) {
    it(`${width}x${height} gives scale ${scale} centred at (${originX}, ${originY})`, () => {
      const metrics = viewMetrics(width, height, 1);
      assert.equal(metrics.scale, scale);
      assert.equal(metrics.canvasOriginX, originX);
      assert.equal(metrics.canvasOriginY, originY);
      assert.equal(metrics.belowFloor, false);
    });
  }
});

describe('viewMetrics below the 640x360 floor', () => {
  it('a viewport smaller than the floor is belowFloor and never below scale 1', () => {
    const metrics = viewMetrics(500, 300, 1);
    assert.equal(metrics.belowFloor, true);
    assert.equal(metrics.scale, 1);
  });

  it('a viewport one pixel short of the floor height is belowFloor', () => {
    assert.equal(viewMetrics(640, 359, 1).belowFloor, true);
  });

  it('a viewport exactly at the floor is not belowFloor, at scale 1', () => {
    const metrics = viewMetrics(640, 360, 1);
    assert.equal(metrics.belowFloor, false);
    assert.equal(metrics.scale, 1);
    assert.equal(metrics.canvasOriginX, 0);
    assert.equal(metrics.canvasOriginY, 0);
  });
});

describe('viewMetrics returns the C10 shape minus sessionId', () => {
  it('echoes the viewport and devicePixelRatio it was given', () => {
    assert.deepEqual(viewMetrics(1920, 1080, 1.5), {
      viewportWidthPx: 1920,
      viewportHeightPx: 1080,
      devicePixelRatio: 1.5,
      scale: 3,
      canvasOriginX: 0,
      canvasOriginY: 0,
      belowFloor: false,
    });
  });
});
