// Pure geometry (contract C12). This module imports nothing, not even Constants:
// every bound and radius is an argument, so the module is testable with literals
// and U4 can add predicates without touching these.

// Clamps the CENTRE of a w-by-h box so the whole box stays inside bounds.
// bounds is { left, top, right, bottom } in the same coordinates as x and y.
// The dog's centre is inset by half its width and half its height this way.
export function clampToField(x, y, w, h, bounds) {
  const halfW = w / 2;
  const halfH = h / 2;
  return {
    x: Math.max(bounds.left + halfW, Math.min(bounds.right - halfW, x)),
    y: Math.max(bounds.top + halfH, Math.min(bounds.bottom - halfH, y)),
  };
}

// True when the two points are within r of each other, inclusive of r.
export function withinRadius(ax, ay, bx, by, r) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy <= r * r;
}

// Straight-line distance between two points.
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
