// The only file in the game that touches window (NFR6.1). It reads the measured
// values, adds the session id, and hands the numbers to view-metrics.js, which
// does the arithmetic. It is kept trivial on purpose: it has no automated test,
// because testing it would need a DOM shim (which NFR6.1 forbids), and it is
// checked by hand in Chrome, Edge and Firefox.

import { viewMetrics } from './view-metrics.js';

// Generated once at start-up and opaque (design assumption A-D3). Nothing in U1
// reads it; later Units use it to correlate a run.
const SESSION_ID = crypto.randomUUID();

export function readViewport(win = window) {
  const devicePixelRatio = win.devicePixelRatio;
  // CSS viewport times devicePixelRatio: the physical pixels the table is defined in.
  const viewportWidthPx = Math.round(win.innerWidth * devicePixelRatio);
  const viewportHeightPx = Math.round(win.innerHeight * devicePixelRatio);
  return {
    sessionId: SESSION_ID,
    ...viewMetrics(viewportWidthPx, viewportHeightPx, devicePixelRatio),
  };
}
