# Pieski — Interaction Specification

Component-level specifications for everything the player interacts with or
reads, in the format of
`.claude/knowledge/aidlc-design-agent/component-spec-template.md`, adapted for
a canvas game: there are no DOM props, so **Inputs** are the state fields each
component reads.

Screens and their layouts are in `mockups.md`. This file says how each piece
behaves.

---

## Menu list

| Field | Value |
|---|---|
| Component | MenuList |
| Description | The vertical list of choices on the start menu and the game-over screen |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | One item selected, caret beside it, that item one shade brighter | screen entered |
| hovered | Pointer inside an item's box; that item becomes the selection | mouse move |
| activating | The chosen item's action runs | `Enter` or click |
| key-held | An input was already held on entry; nothing activates | screen entered with a key down |

### Inputs

| Field | Type | Description |
|---|---|---|
| items | array | Label plus action for each row |
| selectedIndex | number | Which row the caret is on |
| enterLatched | boolean | True until `Enter` has been seen released once |

The rows on each screen: the start menu has **Play** and **How to play**; the
how-to-play screen has the single row **&lt; BACK**; the game-over screen has
**Play again** and **Back to menu**. `&lt; BACK` is an ordinary row —
selectable, activated by `Enter` or a click — and `Escape` does the same thing.
There is no Fullscreen row: `F11` is the browser's, and the menu only hints at
it when the game is running at 1x.

### Behaviour

- Up arrow or `W` moves the selection up; down arrow or `S` moves it down.
  The selection does not wrap: at the ends it stays put, so holding a key never
  cycles the list unexpectedly.
- `Enter` activates the selected row (AC1.3.1).
- `enterLatched` starts true whenever a screen is entered while `Enter` is
  down, and clears on the first `keyup`. Nothing activates while it is true —
  this is what stops a held `Enter` at the end of a round from instantly
  restarting it (AC2.2.3).
- A mouse move inside a row's bounding box sets the selection to that row; a
  click activates it (AC1.3.4). The pointer is never required for anything.
- `M` toggles mute from this and every other screen (FR1.5).

### Accessibility

| Requirement | Implementation |
|---|---|
| Keyboard interaction | Up/down or `W`/`S` to move, `Enter` to activate, `Escape` to go back |
| Selection indicator | A caret glyph, plus `uiText` for the selected row against `uiTextDim` for the rest. The caret alone carries it; the brightness is reinforcement, and neither is colour |
| Screen reader | Not available: the game is drawn on a canvas with no DOM text. See `accessibility-checklist.md` |
| Contrast | Selected and unselected rows both meet 4.5:1 against the background |

---

## Status bar

| Field | Value |
|---|---|
| Component | StatusBar |
| Description | The fixed 640x40 strip holding score, time, countdown and sound state |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| menu | Sound state only | menu or how-to-play screen |
| playing | Score left, time right, countdown slot centre | round running |
| counting | The countdown digit occupies the centre slot | countdown running |
| paused | Time frozen, the word `PAUSED` to its right | round paused |
| gameOver | Final score left, `0:00` right | round ended |

### Inputs

| Field | Type | Description |
|---|---|---|
| score | number | Current score, drawn zero-padded to three digits |
| remainingMs | number | Time left, drawn as `M:SS` |
| countdownStep | number or null | 3, 2, 1 or null |
| muted | boolean | Drives `SOUND ON` / `SOUND OFF` |
| paused | boolean | Drives the `PAUSED` word, in the same centre slot the countdown uses |
| audioRunning | boolean | Whether the audio context is actually running |

`SOUND ON` is drawn only when `muted` is false **and** `audioRunning` is true.
A browser that blocks audio leaves the label reading `SOUND OFF`, so it always
describes what the player can hear rather than what the mute flag says.

### Behaviour

- The score is zero-padded (`004`) so its width never changes and the field
  beneath never shifts.
- Time is `M:SS`, counting down. It freezes exactly when `paused` is true.
- The countdown digit replaces nothing: it has its own centre slot, so score
  and time never move to make room.
- The bar is drawn every frame from state. It holds no state of its own.

---

## Field

| Field | Value |
|---|---|
| Component | Field |
| Description | The 640x320 playing area and everything on it |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| countdown | Dog movable, stick still in the machine | fetch begins |
| chasing | Stick at rest, dog not carrying | countdown ends |
| carrying | Dog has the stick, home highlighted | dog reaches stick |
| paused | Whole field dimmed one shade, nothing moves | focus lost or window too small |
| cleared | Empty: no dog, stick or hazards | round over |

### Inputs

| Field | Type | Description |
|---|---|---|
| dog | object | Position, facing, `carrying`, `pulledBy`, `flashUntil`, `flashCooldownUntil`, `runDistance` |
| stick | object or null | Position, orientation, and whether it is in flight |
| hazards | array | Each with kind, position, this fetch's `avoided` flag, and `spawnedAt` |
| home, machine | object | Fixed positions |

`runDistance` (the accumulated distance the dog has travelled, which drives the
run-cycle frame) and `spawnedAt` (which drives a hazard's 300 ms fade-in) are
**state, not renderer-local variables**. The renderer reads them and writes
nothing (FR9.3): an animation phase kept inside the renderer would be state the
tests cannot see and the pause cannot freeze.

### Behaviour

- Drawing order, back to front: field background, home, machine, obstacles,
  distractions, **the stick when it is on the ground or in flight**, dog, **the
  stick when it is carried** (at the current frame's mouth anchor), dog's flash
  overlay. The carried stick draws after the dog so it is not hidden behind it;
  a loose stick draws before, so the dog running over it reads correctly.
- Home gains a highlight ring whenever `dog.carrying` is true, and loses it
  otherwise. The ring is `uiText` with an `ink` outline, so it reads against
  grass and against dirt; it is shape, not colour.
- Rendering reads state and never writes it (FR9.3, AC9.1.3).

---

## Dog

| Field | Value |
|---|---|
| Component | Dog |
| Description | The player's avatar and the game's main feedback surface |
| Category | display |

### States

| State | Sprite | Trigger |
|---|---|---|
| idle | Standing, facing last direction — its own frame, one per facing | no movement key held |
| running | Two-frame run cycle, facing travel direction | movement key held |
| carrying | The stick sprite drawn at the current frame's mouth anchor — an overlay, not a separate frame set, so it composes with running and leaning alike | `dog.carrying` |
| pulled | An **authored leaning frame** — one per facing, drawn leaning toward the pull | inside a distraction's range |
| hit | Every pixel replaced with the palette's lightest shade for 100 ms | collision with an obstacle, and `flashCooldownUntil` has passed |

### Behaviour

- Four facings: up, down, left, right. Diagonal movement uses the horizontal
  facing, because a dog seen from above reads better turned sideways than
  cornerwise.
- **The lean is a drawn frame, never a rotation.** Rotating a pixel grid at
  draw time shears it, which breaks the whole-pixel rule in
  `design-system-mapping.md`. Four leaning frames cost 4 arrays; a rotation
  costs the look of the game.
- `carrying`, `pulled` and `hit` are all shape or brightness, never hue (Q4,
  NFR10). They compose: a carrying dog can also lean and can also flash.
- The implementable rule: **no two flashes begin less than 400 ms apart.** A
  dog held against an obstacle therefore flashes 2.5 times a second on average,
  and at most **three** in any one-second window — which meets WCAG's limit of
  "no more than three", with none of the five a flash every 200 ms would give.
- The run cycle advances on `runDistance`, not on elapsed time, so the legs
  never move while the dog is still.

### Accessibility

| Requirement | Implementation |
|---|---|
| Non-colour status | Carrying is an added shape; pulled is a different drawn frame; hit is a brightness flash |
| Motion | No two flashes begin less than 400 ms apart, so at most three in any one-second window — WCAG's limit, not past it |

---

## Hazards

| Field | Value |
|---|---|
| Component | Obstacle, Distraction |
| Description | The two things on the field that cost points |
| Category | display |

### Behaviour

- **Obstacle**: static, solid, drawn as a distinct silhouette (a bush, a bench,
  a pond). The dog stops against it (AC6.1.1).
- **Distraction**: moves, and carries a visible range — a **two-pixel** dashed
  ring at its `distractionRange` radius: an `ink` pixel and a `uiText` pixel
  side by side, with `distract` filling the dash gaps for identity rather than
  for contrast. The pair is what guarantees the 3:1 minimum on either shade of
  grass — `ink` is 5.4:1 on `grassMid` but only 2.9:1 on `grassDark`, and
  `uiText` is 5.3:1 on `grassDark`. A one-pixel `distract` line would have been
  1.3:1, and this ring is the boundary the whole avoidance score depends on.
- Neither shows its own `avoided` flag during the fetch. Points land on
  completion (AC7.2.3), and showing the flag mid-fetch would imply they do not.
- A hazard that appears mid-fetch fades in over 300 ms, so it is never simply
  there without the player seeing it arrive. It still scores nothing for that
  fetch (FR7.7).

---

## Countdown

| Field | Value |
|---|---|
| Component | Countdown |
| Description | The 3-2-1 before each launch |
| Category | feedback |

### Behaviour

- One second per step, in the status bar's centre slot (Q3).
- Each step draws its digit and triggers its cue (AC10.1.3).
- The dog is movable throughout (FR3.4, AC3.1.4) — the countdown is a cue to
  get ready, not a freeze.
- At zero the digit clears and the machine launches in the same frame.

---

## Input handling

| Field | Value |
|---|---|
| Component | InputState |
| Description | The set of keys currently held, and how it is kept honest |
| Category | input |

### Behaviour

- Held keys live in a set. `keydown` adds, `keyup` removes.
- The set is **cleared** on: focus loss, tab hidden, and every change of screen
  (FR11.3, AC11.2.1, AC11.2.2). A `keyup` that arrives while the window is
  unfocused never reaches the page, so without this the dog keeps running on
  its own.
- Opposite directions cancel on their axis (AC4.2.1). An arrow and its WASD
  twin are one input, not two (AC4.2.5).
- A key pressed between frames takes effect on the very next simulated frame,
  never the one after (AC4.1.5, NFR3).
- `Space` is bound to nothing during play (FR4.5).
- Mouse events are read only on menu screens; during a round they are read and
  discarded (AC1.3.3).
- `F11` is never bound by the game: the browser handles it. In fullscreen the
  browser also takes the first `Escape` to leave fullscreen, so the game does
  not see it; a second `Escape` abandons the round as normal. A page cannot
  override this, so it is documented rather than worked around.

---

## Pause

| Field | Value |
|---|---|
| Component | Pause |
| Description | What happens when attention or the window goes away |
| Category | feedback |

### Behaviour

- Entered by: `blur`, `visibilitychange` to hidden, or a resize below the
  640x360 floor.
- On entry: the clock stops, the held-key set clears, the field dims by a
  palette remap, and `PAUSED` appears in two places. **The sub-state it
  interrupted is remembered** — countdown, chasing or carrying — and resuming
  returns to exactly that one. Resuming into chasing from a carrying pause
  would silently drop the stick.
- Exit needs an explicit key press (FR11.2). Regaining focus is not enough —
  being thrown back into a running round is worse than one extra keystroke.
- While paused, `Escape` abandons the round and `M` toggles mute; neither
  resumes play (AC11.1.4). Every other key resumes.
- The first simulated frame after resuming is capped at 50 ms like any other
  (AC11.2.3), so nothing is skipped over.

---

## Flow: one complete fetch

```
Flow: Fetch
Persona: P1 Radek, the Player
Trigger: a round begins, or the previous stick reaches home
Steps:
  1. Countdown        -> player positions the dog   -> digit steps 3, 2, 1 with a cue each
  2. Launch           -> (none)                      -> machine throws, stick flies, comes to rest
  3. Chasing          -> player steers toward stick  -> dog runs, bends near distractions, stops at obstacles
  4. Pickup           -> dog touches the resting stick -> dog sprite becomes carrying, home highlights
  5. Return           -> player steers toward home   -> same hazards, same rules
  6. Completion       -> dog reaches home            -> score rises by 1 plus each hazard avoided; cue plays
  7. Next             -> (none)                      -> step 1 again
Success outcome: the score in the status bar is higher and a new countdown has begun
Error paths:
  - timer reaches 0 mid-fetch  -> game-over screen -> that fetch scores nothing (FR2.5)
  - focus lost                 -> paused screen    -> any key resumes exactly where it stopped
  - window shrinks below min   -> paused + too-small message -> resize, then any key
  - player presses Escape      -> start menu       -> the round and its score are discarded
```

---

## Micro-interactions and timings

| Interaction | Duration | Note |
|---|---|---|
| Collision flash | 100 ms | No two flashes start within 400 ms, so at most three in any one-second window |
| Hazard fade-in | 300 ms | So a new hazard is seen arriving |
| Countdown step | 1000 ms | Three steps, one cue each |
| Home highlight | instant | Appears with the pickup, no animation |
| Field dim on pause | instant | A pause should not animate; it should already have happened |

No animation exceeds 300 ms, per the interaction-pattern guidance. There is no
`prefers-reduced-motion` handling for the game itself — a game about steering a
running dog cannot remove its motion — but the flash and the fade are the only
decorative motion, and both are under the flash-rate limit.
