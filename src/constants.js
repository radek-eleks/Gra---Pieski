// Every tunable number a shipped module reads (contract C5). Each value carries
// its unit in its name: MS, PX, PX_PER_S. Nothing outside this module restates
// one of these numbers, and the no-magic-numbers rule keeps it that way.
//
// This module imports nothing. It is read by the simulation and by the renderer
// alike, and neither may pull in a DOM, a clock or a sprite (C8).

// The field: 640 by 320, under a 40 px status bar (mockups.md).
export const FIELD_WIDTH_PX = 640;
export const FIELD_HEIGHT_PX = 320;
export const STATUS_BAR_HEIGHT_PX = 40;

// The fixed simulation step, and the cap on the time a frame may feed in, so a
// backgrounded tab cannot run hundreds of steps on return (NFR2.3).
export const MS_PER_SECOND = 1000;
const STEPS_PER_SECOND = 60;
export const FIXED_STEP_MS = MS_PER_SECOND / STEPS_PER_SECOND;
// Floating-point tolerance for the step arithmetic. Repeated subtraction of the
// fixed step leaves a residue of about 1e-13 where the exact value is zero, so a
// boundary test without a tolerance lands one step late: a countdown number would
// last 61 steps, and a 50 ms frame would run two steps instead of three. Every
// boundary comparison in the step arithmetic uses this, and nothing else does.
export const TIME_EPSILON_MS = 1e-6;
export const FRAME_TIME_CAP_MS = 250;

// The dog. 16 px square, so the centre inset is half the width on both axes.
export const DOG_WIDTH_PX = 16;
export const DOG_HEIGHT_PX = 16;
export const DOG_SPEED_PX_PER_S = 120;
// Where a carried stick is drawn, relative to the dog's centre.
export const DOG_MOUTH_DX_PX = 6;
export const DOG_MOUTH_DY_PX = 0;

// Entity ids. Only one dog and at most one stick exist, so both are fixed.
export const DOG_ENTITY_ID = 1;
export const STICK_ENTITY_ID = 2;

// The machine and home, in field-local coordinates (origin top-left, y down).
export const THROWER_X = 80;
export const THROWER_Y = 60;
export const HOME_X = 80;
export const HOME_Y = 260;

// Pickup and home are generous: a 40 px capture window and a 48 px home window.
export const PICKUP_RADIUS_PX = 20;
export const HOME_RADIUS_PX = 24;

// The throw. A landing point is drawn uniformly from the field inset by
// FIELD_MARGIN_PX and accepted when its distance from home is in the band. It is
// re-drawn up to THROW_RETRY_LIMIT times; if every draw fails, the deterministic
// fallback below is used. Clamping was measured and rejected (functional spec).
export const FIELD_MARGIN_PX = 24;
export const THROW_DISTANCE_MIN_PX = 280;
export const THROW_DISTANCE_MAX_PX = 420;
export const THROW_RETRY_LIMIT = 64;
export const THROW_FALLBACK_X = 464;
export const THROW_FALLBACK_Y = 91;

// The countdown, and the stick's visual flight time.
export const COUNTDOWN_START_STEP = 3;
export const COUNTDOWN_STEP_MS = 1000;
export const STICK_FLIGHT_MS = 600;

// Points for one completed fetch.
export const FETCH_POINTS = 1;

// The status bar. Digits are drawn at DIGIT_PIXEL_PX logical pixels per glyph
// pixel, so a 3 by 5 glyph reads at 9 by 15 in the 40 px bar.
export const SCORE_LEFT_PX = 8;
export const DIGIT_PIXEL_PX = 3;
export const DIGIT_GAP_PX = 3;

// The home marker's ring, drawn at HOME_RADIUS_PX with this stroke width.
export const HOME_RING_WIDTH_PX = 2;

// The event kinds the outbox may carry (C6). Kinds are read from here, never
// written as literals at the append site.
export const EVENT_KINDS = Object.freeze({
  COUNTDOWN_TICK: 'countdownTick',
  FETCH_COMPLETED: 'fetchCompleted',
});
