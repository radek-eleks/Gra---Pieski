# U2 First fetch — Frontend Components

Pieski has no component framework. There is no React, no Vue, no component
tree, no props, no virtual DOM and no form. The whole game is one `<canvas>`
element drawn by one function, sixty times a second.

So this document describes what the stage's section headings actually mean
here: which modules exist at the front end, what each may touch, how input
reaches the simulation, and what gets drawn. Mapping "component hierarchy" onto
a canvas game by inventing pseudo-components would be worse than useless — it
would describe a structure the code does not have.

## Module hierarchy

Not a render tree. A call graph, rooted at the one module that touches the
browser.

```
Shell (src/main.js)                    the only module that touches the DOM
├── read-viewport.js        (U1)       measures the viewport, makes ViewMetrics
├── InputAdapter                       DOM key events  ->  logical InputFrame
├── Simulation                         (world, inputFrame, nowMs) -> world
│   ├── ScreenSystem                   no-op in U2; screen is fixed to "playing"
│   ├── RoundSystem                    countdown, throw, next cycle
│   ├── HazardSystem                   no-op in U2
│   ├── MotionSystem                   steering, pickup, completion
│   └── ScoringSystem                  the fetch point
└── Renderer                           reads the world, draws, writes nothing
    └── Sprites                        placeholder pixel grids
```

**U2 adds no new edge module.** `read-viewport.js` and the canvas sizing came
with U1. What U2 adds is everything between the input frame and the pixels.

## What each may touch

This is the part that matters, because it is what keeps the game testable
without a browser (NFR6).

| Module | May touch the DOM | May write the world | Tested |
|---|---|---|---|
| `Shell` | **Yes** — the canvas, `requestAnimationFrame`, event listeners | No, only threads it | No. Hand-checked |
| `InputAdapter` | **Yes** — key events only | No. Returns an `InputFrame` | Yes, from frame literals |
| `Simulation` | No | Returns a new world | Yes |
| The five systems | No | Each writes only its own fields (C2) | Yes |
| `Renderer` | **The 2D context only** | **Never** (ADR-005) | No. Hand-checked |
| `Sprites` | No | No. Pure data | Yes, shape only |

Two rows carry the whole testing posture: `Shell` and `Renderer` are the only
untested modules in U2, and they are untested because they are the only ones
that cannot run without a browser. Everything that decides anything is in the
tested rows.

## State, and where it is not

There is no component state, no local state and no store. There is **one
immutable `World`**, threaded through the frame and replaced each step
(ADR-002). The renderer receives it as an argument and keeps nothing between
frames.

What the renderer reads from it, each frame:

| Drawn | Read from |
|---|---|
| The field | `Constants` — bounds and the status bar height |
| The dog | its `Position`, `Facing`, `Sprite.variant` |
| The stick | its `Position` and `Stick.state`, if a stick entity exists |
| Home | `Constants` — the home position |
| The countdown | `Round.countdownStep`, while `phase` is `countdown` |
| The score | `Score.points` |
| The carry marker | `Carry` on the dog, and the home highlight ring |

That list is exactly AC9.1.1's five things plus the two that depend on phase.
Note that home and the field bounds come from `Constants`, **not** the world —
which is why AC9.1.1 cannot be tested by asserting on world state alone, and is
tested through a recording stub context instead (see `functional-spec.md`).

### The stick has three drawn states

| `Stick.state` / `Carry` | Drawn as |
|---|---|
| `"flight"` | At the interpolated position between thrower and resting place |
| `"rest"` | At `(restX, restY)`, on the ground |
| Carried (`Carry` set on the dog) | At the dog's mouth anchor, following it |

No stick entity exists during the countdown, so nothing is drawn for it then.

### Draw order

Back to front, so nothing important is hidden:

1. The field background
2. Home, including its highlight ring when the dog is carrying
3. The thrower machine
4. The stick, when it is in flight or at rest
5. The dog — and the carried stick at its mouth anchor, so both move together
6. The status bar over everything

### The status bar

640x40 above the field. The countdown digit is centred; the score sits on the
left, reading `SCORE n`. Both are drawn from the pixel font, which U1 shipped
digits for and U3 completes with letters — so in U2 the score label is digits
only until U3 lands.

## The frame

One pass, in this order, driven by `requestAnimationFrame`:

1. `Shell` computes the elapsed time since the last frame and caps it at the
   frame-time cap, so a backgrounded tab cannot run hundreds of steps on
   return.
2. `InputAdapter` produces this frame's `InputFrame` — held keys as logical
   names, edge presses first-step-only (C4).
3. `Simulation` runs whole fixed steps from the accumulator, threading the
   world through the five systems each time, and returns the new world, the
   remaining accumulator and the frame's events.
4. `Renderer` draws the returned world.
5. Events go to `Audio` — which does not exist until U5, so in U2 the frame's
   event list is produced and discarded. It is still produced, because the
   outbox is contract C6 and U4 and U5 depend on its shape.

## Interaction flows

Only one, and it is the entire game in U2.

| The player does | What happens |
|---|---|
| Holds a movement key | `InputAdapter` adds its logical name to `heldKeys`; `MotionSystem` moves the dog that same step (AC4.1.5) |
| Releases every movement key | Velocity is zero on the next step; the dog stops dead |
| Holds two perpendicular keys | The dog moves diagonally at the single-axis maximum (AC4.1.2) |
| Holds two opposite keys | They cancel; no movement on that axis |
| Steers into the stick at rest | Pickup, and the carry begins |
| Steers home while carrying | The fetch completes and the score rises by one |
| Presses `Space` | Nothing. It is a menu key, and U2 has no menu |
| Presses any other key | Nothing |

There is no click target, no focusable element, no tab order and no hover
state in U2. The canvas is not interactive in the DOM sense; it is a surface
that gets drawn on.

**`InputAdapter` must call `preventDefault` on the keys it consumes.** The
arrow keys scroll the page and `Space` scrolls it a screenful; without this the
window jumps while the player steers, which looks like the game is broken. It
applies to the four arrow keys and `Space`, and to nothing else — `F11`, the
browser's own shortcuts and anything unmapped are left alone.

## Form validation

None. There is no form, no text input and no user-supplied data of any kind in
this Unit, or in the game. The only input is which keys are held.

## API integration points

None. NFR5 requires the running game to make no network request beyond loading
its own files, and U1's `served-files` test already enforces that no module
under `src/` contains `fetch`, `XMLHttpRequest`, `WebSocket` or
`sendBeacon`. U2 adds no exception.

## Accessibility in this Unit

Partial by design, and worth stating rather than leaving to the final
accessibility pass:

- **Keyboard-only play works** from the first frame. There is no pointer-only
  action in U2 (NFR10).
- **Nothing is conveyed by colour alone** — the dog, the stick and home differ
  in shape and position, not just hue.
- **The canvas carries fallback content** (U1) for the case where no 2D context
  is available.
- **Not addressed here**: the canvas is opaque to a screen reader. The
  accessibility checklist from Refined Mockups names this and the four other
  WCAG criteria this project does not meet, and U2 does not change that
  position.

## Sources

- `../../../inception/domain-design/components.md` — the fifteen components and
  which may touch what. `decisions.md` — ADR-002 (immutable world) and ADR-005
  (the renderer writes nothing).
- `../../../inception/contract-design/contract-summary.md` — C2, C3, C4, C6,
  C7 and C11, which together define the frame described above.
- `../../../inception/refined-mockups/mockups.md` and
  `accessibility-checklist.md` — the screen composition and the known WCAG
  position.
- `../../../inception/requirements-analysis/requirements.md` — NFR5, NFR6,
  NFR10, FR4.5, FR9.1.
- `functional-spec.md` — the workflows these modules carry out.
