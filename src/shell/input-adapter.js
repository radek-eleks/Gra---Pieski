// InputAdapter: DOM key events in, a logical InputFrame out (C4). It is the only
// module besides Shell that touches the DOM for input, and it reads no world.
//
// Keys are named from event.key, never event.code, so a layout's letters and the
// arrow keys reach the simulation under the same logical names. W and the up arrow
// are both "up"; the simulation never sees a DOM event.
//
// Three things are kept, each for a different consumer:
//   held     the keys down now (level input, every step of the frame)
//   presses  the keys pressed since the last drainPresses (edge input)
//   taps     the keys pressed since the last drainTaps; carried by Shell until a
//            step consumes them, so a press and release between two frame samples
//            still reaches the simulation (performance design, AC4.1.5)
//
// Every handler runs inside a guard. A failure is passed to onFatal, which stops
// the loop and shows the message (logical components, the error boundary).

const LOGICAL_NAMES = new Map([
  ['ArrowUp', 'up'],
  ['w', 'up'],
  ['W', 'up'],
  ['ArrowDown', 'down'],
  ['s', 'down'],
  ['S', 'down'],
  ['ArrowLeft', 'left'],
  ['a', 'left'],
  ['A', 'left'],
  ['ArrowRight', 'right'],
  ['d', 'right'],
  ['D', 'right'],
  [' ', 'space'],
]);

// `event.key` reports the CHARACTER, so a letter arrives as `w` or `W`
// depending on Shift and Caps Lock — and those can change between the keydown
// and the keyup. Storing the raw value then leaves `W` held forever once the
// keyup reports `w`, and the dog runs into the wall until the key is pressed
// and released the same way again. Normalising single-character keys to lower
// case fixes it while still tracking each physical key separately, so
// releasing `ArrowUp` does not also release a held `W`.
function normaliseKey(key) {
  return key.length === 1 ? key.toLowerCase() : key;
}

// The keys the game consumes, so the browser does not scroll or act on them.
// WASD and the other keys are left alone, as the spec says.
const PREVENT_DEFAULT = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ' ',
]);

export class InputAdapter {
  constructor(source, { onFatal = () => {} } = {}) {
    this.source = source;
    this.onFatal = onFatal;
    this.heldRaw = new Set();
    this.presses = [];
    this.taps = new Set();
    this.frameId = 0;

    this.onKeyDown = (event) => this.guard(() => this.keyDown(event));
    this.onKeyUp = (event) => this.guard(() => this.keyUp(event));
    source.addEventListener('keydown', this.onKeyDown);
    source.addEventListener('keyup', this.onKeyUp);
  }

  guard(action) {
    try {
      action();
    } catch (error) {
      this.onFatal(error);
    }
  }

  keyDown(event) {
    const name = LOGICAL_NAMES.get(event.key);
    if (name === undefined) {
      return;
    }
    if (PREVENT_DEFAULT.has(event.key)) {
      event.preventDefault();
    }
    this.heldRaw.add(normaliseKey(event.key));
    // An auto-repeat keeps the key held but is not a new press.
    if (!event.repeat) {
      this.presses.push(name);
      this.taps.add(name);
    }
  }

  keyUp(event) {
    this.heldRaw.delete(normaliseKey(event.key));
  }

  // The edge presses since the last call. The buffer is emptied, so a press is
  // counted once however many frames pass before a step consumes it.
  drainPresses() {
    const out = this.presses;
    this.presses = [];
    return out;
  }

  // The keys pressed since the last call, for Shell to carry until a step runs.
  drainTaps() {
    const out = [...this.taps];
    this.taps.clear();
    return out;
  }

  // Builds this frame's InputFrame. heldKeys is the keys down now plus the taps
  // Shell is still carrying. pressedKeys is the carried edge set.
  frame(carriedEdges, carriedTaps) {
    this.frameId += 1;
    const names = new Set();
    for (const raw of this.heldRaw) {
      names.add(LOGICAL_NAMES.get(raw));
    }
    for (const tap of carriedTaps) {
      names.add(tap);
    }
    return {
      frameId: this.frameId,
      heldKeys: [...names],
      pressedKeys: [...carriedEdges],
    };
  }

  dispose() {
    this.source.removeEventListener('keydown', this.onKeyDown);
    this.source.removeEventListener('keyup', this.onKeyUp);
  }
}
