// Shell: the entry module, and the only place that touches the animation loop,
// the canvas and the viewport together. Everything it calls is either pure or
// reads the host through one narrow door.
//
// Each frame, in this order (performance design):
//   cap the elapsed time, drain the presses, carry the edges, run the simulation,
//   carry the edges again with the steps it ran, then draw the returned world.
//
// The error boundary is here too. Any failure stops the loop, does NOT re-arm
// requestAnimationFrame, shows a message element, and logs to the console. It is
// idempotent and detaches its listeners. A deterministic step that threw once
// would throw again on the same input, so continuing would only repeat the
// exception every frame.

import { FRAME_TIME_CAP_MS } from './constants.js';
import { carryEdges } from './input/edge-buffer.js';
import { draw } from './renderer.js';
import { run } from './simulation.js';
import { InputAdapter } from './shell/input-adapter.js';
import { readViewport } from './shell/read-viewport.js';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './shell/view-metrics.js';
import { createWorld } from './world.js';

const MESSAGE =
  'Pieski stopped because something went wrong. Reload the page to play again.';

let stopped = false;
let world = null;
let ctx = null;
let inputAdapter = null;
let accumulatorMs = 0;
let clockMs = 0;
let lastMs = 0;
let pendingEdges = [];
let pendingTaps = [];

// Stops the game once. It must not throw, because a boundary that throws while
// reporting a throw is worse than none, so each part is guarded on its own.
function fatal(error) {
  if (stopped) {
    return;
  }
  stopped = true;
  try {
    if (inputAdapter) inputAdapter.dispose();
    window.removeEventListener('resize', onResize);
  } catch (detachError) {
    console.error(detachError);
  }
  try {
    const element = document.getElementById('fatal');
    if (element) {
      element.hidden = false;
    } else {
      const note = document.createElement('p');
      note.textContent = MESSAGE;
      document.body.append(note);
    }
  } catch (showError) {
    console.error(showError);
  }
  console.error(error);
}

// Sizes the canvas as U1 does, then sets the context to draw in logical 640 by
// 360 coordinates. Setting canvas.width resets the transform, so it is set here,
// after every resize (C10: the scale is Shell's, the renderer knows nothing of it).
function sizeCanvas(canvas) {
  const metrics = readViewport();
  canvas.width = LOGICAL_WIDTH * metrics.scale;
  canvas.height = LOGICAL_HEIGHT * metrics.scale;
  canvas.style.width = `${canvas.width / metrics.devicePixelRatio}px`;
  canvas.style.height = `${canvas.height / metrics.devicePixelRatio}px`;
  ctx.setTransform(metrics.scale, 0, 0, metrics.scale, 0, 0);
}

function onResize() {
  if (stopped) {
    return;
  }
  try {
    sizeCanvas(ctx.canvas);
  } catch (error) {
    fatal(error);
  }
}

function frame(nowMs) {
  if (stopped) {
    return;
  }
  try {
    const frameMs = Math.max(0, Math.min(nowMs - lastMs, FRAME_TIME_CAP_MS));
    lastMs = nowMs;

    pendingEdges = carryEdges(pendingEdges, inputAdapter.drainPresses());
    pendingTaps = carryEdges(pendingTaps, inputAdapter.drainTaps());
    const inputFrame = inputAdapter.frame(pendingEdges, pendingTaps);

    const out = run(world, inputFrame, frameMs, accumulatorMs, clockMs);

    pendingEdges = carryEdges(pendingEdges, [], out.stepsRun);
    pendingTaps = carryEdges(pendingTaps, [], out.stepsRun);
    world = out.world;
    accumulatorMs = out.accumulatorMs;
    clockMs = out.clockMs;

    draw(ctx, world);

    // Scheduled last, and only on success: a frame that threw schedules nothing.
    requestAnimationFrame(frame);
  } catch (error) {
    fatal(error);
  }
}

function start() {
  const canvas = document.getElementById('game');
  if (!canvas) {
    throw new Error('Pieski: the #game canvas is missing from index.html');
  }
  ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Pieski: this browser gives no 2D canvas context');
  }
  sizeCanvas(canvas);
  inputAdapter = new InputAdapter(window, { onFatal: fatal });
  window.addEventListener('resize', onResize);

  // The round's seed is drawn from the host once, at start-up. It is the only
  // entropy the game reads, and it never reaches the simulation's own code.
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  world = createWorld(seed);
  lastMs = performance.now();
  requestAnimationFrame(frame);
}

try {
  start();
} catch (error) {
  fatal(error);
}
