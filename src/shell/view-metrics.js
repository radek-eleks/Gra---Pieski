// Scale arithmetic for the canvas (contract C10, NFR6.2, FR9.4 to FR9.6).
// Pure: takes numbers, returns numbers, and never touches the DOM. The viewport
// values are physical pixels (CSS viewport times devicePixelRatio), because the
// viewport-to-scale table in mockups.md is defined in physical pixels.

export const LOGICAL_WIDTH = 640;
export const LOGICAL_HEIGHT = 360;

const DEFAULT_FLOOR = { width: LOGICAL_WIDTH, height: LOGICAL_HEIGHT };

// Returns the C10 ViewMetrics shape without sessionId, which read-viewport.js adds.
// scale is a whole number, never below 1. The origins are the whole-pixel centring
// offsets of the drawn field. They are negative only when belowFloor is true, and
// then the field is not drawn.
export function viewMetrics(
  viewportWidthPx,
  viewportHeightPx,
  devicePixelRatio,
  floor = DEFAULT_FLOOR
) {
  const fit = Math.min(
    viewportWidthPx / LOGICAL_WIDTH,
    viewportHeightPx / LOGICAL_HEIGHT
  );
  const scale = Math.max(1, Math.floor(fit));
  const drawnWidth = LOGICAL_WIDTH * scale;
  const drawnHeight = LOGICAL_HEIGHT * scale;
  return {
    viewportWidthPx,
    viewportHeightPx,
    devicePixelRatio,
    scale,
    canvasOriginX: Math.floor((viewportWidthPx - drawnWidth) / 2),
    canvasOriginY: Math.floor((viewportHeightPx - drawnHeight) / 2),
    belowFloor:
      viewportWidthPx < floor.width || viewportHeightPx < floor.height,
  };
}
