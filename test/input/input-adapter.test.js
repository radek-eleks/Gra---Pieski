import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { InputAdapter } from '../../src/shell/input-adapter.js';

// The one stub in U2: a plain object with addEventListener, which records the
// handlers so a test can fire them. It exists because the alternative is a DOM.
function fakeEventSource() {
  const handlers = new Map();
  return {
    addEventListener(type, handler) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(handler);
    },
    removeEventListener(type, handler) {
      const list = handlers.get(type) ?? [];
      handlers.set(
        type,
        list.filter((h) => h !== handler)
      );
    },
    fire(type, event) {
      for (const handler of handlers.get(type) ?? []) handler(event);
    },
    count(type) {
      return (handlers.get(type) ?? []).length;
    },
  };
}

// A keyboard event as the adapter reads it: key and code, and a way to see
// whether preventDefault was called.
function keyEvent(key, code = key, repeat = false) {
  return {
    key,
    code,
    repeat,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
  };
}

function setup(onFatal) {
  const source = fakeEventSource();
  const adapter = new InputAdapter(source, { onFatal });
  return { source, adapter };
}

describe('logical key names, never KeyboardEvent.code (C4, A-C1)', () => {
  it('ArrowLeft and A both become left', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowLeft', 'ArrowLeft'));
    assert.deepEqual(adapter.frame([], []).heldKeys, ['left']);
    source.fire('keyup', keyEvent('ArrowLeft', 'ArrowLeft'));
    source.fire('keydown', keyEvent('a', 'KeyA'));
    assert.deepEqual(adapter.frame([], []).heldKeys, ['left']);
  });

  it('W and ArrowUp are one logical name, up', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('w', 'KeyW'));
    source.fire('keydown', keyEvent('ArrowUp', 'ArrowUp'));
    assert.deepEqual(adapter.frame([], []).heldKeys, ['up']);
  });

  it('a key is read from key, so a physical code alone maps to nothing', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('z', 'KeyW'));
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });
});

describe('the held set follows presses and releases (AC4.1.1)', () => {
  it('a key is held from keydown until keyup', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowDown', 'ArrowDown'));
    assert.deepEqual(adapter.frame([], []).heldKeys, ['down']);
    source.fire('keyup', keyEvent('ArrowDown', 'ArrowDown'));
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });
});

describe('drainPresses empties its own buffer (NFR3.1)', () => {
  it('returns the presses since the last call, then nothing', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowRight', 'ArrowRight'));
    assert.deepEqual(adapter.drainPresses(), ['right']);
    assert.deepEqual(adapter.drainPresses(), []);
  });

  it('a key auto-repeat does not count as a second press', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowRight', 'ArrowRight'));
    source.fire('keydown', keyEvent('ArrowRight', 'ArrowRight', true));
    assert.deepEqual(adapter.drainPresses(), ['right']);
  });
});

describe('a tap is latched until a step consumes it (performance design, AC4.1.5)', () => {
  it('a press and release between two samples still reaches heldKeys', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowLeft', 'ArrowLeft'));
    source.fire('keyup', keyEvent('ArrowLeft', 'ArrowLeft'));
    const taps = adapter.drainTaps();
    assert.deepEqual(taps, ['left']);
    assert.deepEqual(adapter.frame([], taps).heldKeys, ['left']);
  });

  it('a tap that was not carried is not in heldKeys', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowLeft', 'ArrowLeft'));
    source.fire('keyup', keyEvent('ArrowLeft', 'ArrowLeft'));
    adapter.drainTaps();
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });
});

describe('frame builds the InputFrame the simulation reads (C4)', () => {
  it('pressedKeys are the carried edges, as given', () => {
    const { adapter } = setup();
    assert.deepEqual(adapter.frame(['confirm'], []).pressedKeys, ['confirm']);
  });

  it('frameId increases by one on each frame', () => {
    const { adapter } = setup();
    const first = adapter.frame([], []).frameId;
    const second = adapter.frame([], []).frameId;
    assert.equal(second, first + 1);
  });
});

describe('preventDefault is called on the arrows and Space, and nothing else (FR4.5)', () => {
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']) {
    it(`prevents the default for ${JSON.stringify(key)}`, () => {
      const { source } = setup();
      const event = keyEvent(key, key);
      source.fire('keydown', event);
      assert.equal(event.defaultPrevented, true);
    });
  }

  for (const key of ['w', 'a', 's', 'd', 'F11', 'Tab']) {
    it(`leaves the default alone for ${JSON.stringify(key)}`, () => {
      const { source } = setup();
      const event = keyEvent(key, key);
      source.fire('keydown', event);
      assert.equal(event.defaultPrevented, false);
    });
  }
});

describe('listeners route a failure to onFatal, not to the console alone', () => {
  it('an exception in a key handler is passed to onFatal', () => {
    const errors = [];
    const { source } = setup((err) => errors.push(err));
    const broken = keyEvent('ArrowUp', 'ArrowUp');
    broken.preventDefault = () => {
      throw new Error('boom');
    };
    source.fire('keydown', broken);
    assert.equal(errors.length, 1);
    assert.equal(errors[0].message, 'boom');
  });
});

describe('dispose detaches the listeners', () => {
  it('after dispose, key events are ignored and both listeners are gone', () => {
    const { source, adapter } = setup();
    adapter.dispose();
    source.fire('keydown', keyEvent('ArrowUp', 'ArrowUp'));
    assert.equal(source.count('keydown'), 0);
    assert.equal(source.count('keyup'), 0);
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });
});

// Found by code review: `event.key` reports the character, so Shift or Caps
// Lock changing mid-press makes the keydown and the keyup disagree. Storing
// the raw value left the key held forever and the dog ran into the wall.
describe('a letter key releases even when Shift or Caps Lock changed mid-press', () => {
  it('held w, then W auto-repeat, then keyup w — releases', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('w'));
    source.fire('keydown', keyEvent('W', 'KeyW', true));
    source.fire('keyup', keyEvent('w'));
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });

  it('pressed W with Shift, released as w — releases', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('W'));
    source.fire('keyup', keyEvent('w'));
    assert.deepEqual(adapter.frame([], []).heldKeys, []);
  });

  it('releasing ArrowUp does not release a separately held W', () => {
    const { source, adapter } = setup();
    source.fire('keydown', keyEvent('ArrowUp'));
    source.fire('keydown', keyEvent('W'));
    source.fire('keyup', keyEvent('ArrowUp'));
    assert.deepEqual(adapter.frame([], []).heldKeys, ['up']);
  });

  it('every WASD letter releases across a case change', () => {
    for (const [lower, upper, name] of [
      ['w', 'W', 'up'],
      ['a', 'A', 'left'],
      ['s', 'S', 'down'],
      ['d', 'D', 'right'],
    ]) {
      const { source, adapter } = setup();
      source.fire('keydown', keyEvent(upper));
      assert.deepEqual(adapter.frame([], []).heldKeys, [name]);
      source.fire('keyup', keyEvent(lower));
      assert.deepEqual(adapter.frame([], []).heldKeys, []);
    }
  });
});
