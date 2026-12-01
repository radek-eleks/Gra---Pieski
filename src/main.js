// Entry module. This Unit sizes the canvas and draws nothing: the game arrives in
// U2. The canvas backing store is 640x360 times the integer scale (C10), and its
// CSS size divides out the devicePixelRatio so the grid lands on physical pixels.

import { readViewport } from './shell/read-viewport.js';
import { LOGICAL_WIDTH, LOGICAL_HEIGHT } from './shell/view-metrics.js';

const canvas = document.getElementById('game');
if (!canvas) {
  throw new Error('Pieski: the #game canvas is missing from index.html');
}

function sizeCanvas() {
  const metrics = readViewport();
  canvas.width = LOGICAL_WIDTH * metrics.scale;
  canvas.height = LOGICAL_HEIGHT * metrics.scale;
  canvas.style.width = `${canvas.width / metrics.devicePixelRatio}px`;
  canvas.style.height = `${canvas.height / metrics.devicePixelRatio}px`;
}

sizeCanvas();
window.addEventListener('resize', sizeCanvas);
