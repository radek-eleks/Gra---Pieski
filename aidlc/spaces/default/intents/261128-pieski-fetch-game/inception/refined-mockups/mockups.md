# Pieski — Refined Mockups

Mid-fidelity screen layouts for every state of the game. Rough Mockups is
skipped by the `classic` plan, so these are designed directly from
`../user-stories/stories.md` and `../requirements-analysis/requirements.md`;
nothing here invents content for the missing wireframes.

Everything is drawn on one `<canvas>`. There is no HTML UI, so every screen
below is a canvas composition, not a DOM layout.

## Changes to approved requirements

Three approved values change here, because the person challenged the number
they rested on (Q1, Q3, Q6) and because checking the result exposed a second
mistake of the same kind.

| Requirement | Was | Now | Why |
|---|---|---|---|
| **FR9.5** | 320x240 logical resolution | **640x360** | 320x240 is 4:3 and letterboxes on a 16:9 laptop; at 4x it reaches only 1280x960. 640x360 is 16:9 and fills a laptop edge to edge. It was an assumption (A12), not the person's choice. `[Q6]` |
| **FR9.6**, **A12** | 640x480 minimum window, never below 2x scale | **640x360 minimum viewport in physical pixels, 1x scale permitted** | The first draft set a 1280x720 floor by checking *screen* sizes. What matters is the **viewport**: a maximised browser on a 1366x768 laptop has roughly 1366x650 of usable height after the tab strip, address bar and taskbar, so a 1280x720 floor would open that laptop straight onto the too-small screen. Permitting 1x makes the floor 640x360, which every target machine clears. |
| **AC9.3** (old AC9.2.2, AC9.2.3, AC9.2.4 numbers) | scale 4 at 1280x960; message below 640x480 | see the scaling table below | Consequences of the two rows above |

Nothing else about FR9 changes: sprites are still pixel grids in code, scaling
is still whole-number only, and smoothing is still off.

### Downstream values this supersedes

`mockups.md` is the authoritative source for resolution, scale and the minimum
viewport from here on. These approved statements elsewhere now carry stale
numbers. They are listed rather than silently edited, because both documents
are approved records of what was decided when:

| Where | Stale text | Replace with |
|---|---|---|
| `requirements.md` FR9.5 | "fixed logical resolution of 320x240" | 640x360 |
| `requirements.md` FR9.6 | "minimum supported window is 640x480 CSS pixels, which is the 2x scale" | minimum supported viewport is 640x360 **physical** pixels, which is the 1x scale |
| `requirements.md` AC9.3 (first half) | "Given a window of 1280x960 ... drawn at exactly 4x" | Given a viewport of 1920x1080 physical pixels, drawn at exactly 3x |
| `requirements.md` AC9.3 (second half) | "a message names the 640x480 minimum and the field is not drawn below 2x" | a message names the 640x360 minimum and the field is not drawn below 1x |
| `requirements.md` A12 | "320x240 logical, 640x480 minimum" | 640x360 logical, 640x360 minimum viewport in physical pixels |
| `requirements.md` out of scope | "responsive layout below 640x480" | below 640x360 physical pixels |
| `stories.md` AC9.2.2 | "Given a window of 1280x960 ... scale factor is exactly 4" | Given a viewport of 1920x1080 physical pixels, the scale factor is exactly 3 |
| `stories.md` AC9.2.3 | "Given a window of 500x400 at load ... scale factor is never below 2" | Given a viewport of 500x300 physical pixels at load, the message is shown and the scale factor is never below 1 |
| `stories.md` AC9.2.4 | "When the window is resized below 640x480" | resized below 640x360 physical pixels |

**One unit, everywhere.** Every width and height in this document is in
**physical (device) pixels** unless it says CSS. The two differ whenever the
display is scaled or the browser is zoomed, and stating the floor in CSS
pixels in one place and physical pixels in another would give opposite answers
at 200% zoom — which an earlier draft of this table did.

**Who updates them**: nobody retro-edits the approved files. Domain Design,
Functional Design and Code Generation read this table as the current values,
and Build and Test writes the acceptance criteria from the right-hand column.
If the person would rather the two upstream documents be corrected in place,
that is a jump back to Requirements Analysis and User Stories, which they can
ask for at this stage's gate.

## The canvas

```
                 640 logical pixels wide
  +--------------------------------------------------+
  |              STATUS BAR  (640 x 40)              |
  +--------------------------------------------------+
  |                                                  |
  |                                                  |
  |            PLAYING FIELD  (640 x 320)            |
  |                                                  |
  |                                                  |
  +--------------------------------------------------+
                      360 logical pixels tall
```

<!-- Text fallback: the 640x360 canvas is split into a 640x40 status bar across
the top and a 640x320 playing field beneath it. -->

**Scaling, in physical pixels.** Two corrections make this right, and both were
wrong in earlier drafts:

- **Viewport, not screen.** What the page gets after the browser's own chrome,
  not the size of the monitor.
- **Physical pixels, not CSS pixels.** On a display at 125% or 150% scaling, or
  under browser zoom, one CSS pixel is not one physical pixel. Scaling a pixel
  grid by a whole number of *CSS* pixels still lands sprites on fractional
  *physical* pixels, which is exactly the blurring FR9.4 forbids.

So:

```
physicalWidth  = viewportCssWidth  * devicePixelRatio
physicalHeight = viewportCssHeight * devicePixelRatio
scale          = max(1, floor(min(physicalWidth / 640, physicalHeight / 360)))
```

The canvas's backing store is set to `640 * scale` by `360 * scale` **device**
pixels, and its CSS size to `640 * scale / devicePixelRatio` by
`360 * scale / devicePixelRatio`. The CSS size is fractional whenever
`devicePixelRatio` is not a whole number — that is intended, and it is what
makes the backing store land one pixel per physical pixel.

**To verify in a browser, not to assume**: that a fractional CSS size really
does composite 1:1 at 125% and 150% display scaling in Chrome, Edge and
Firefox. If any of them blurs it, the fallback is to shrink the CSS size to
the nearest whole CSS pixel below and letterbox the remainder, which keeps the
grid sharp at the cost of a few unused pixels. The accessibility checklist
lists this as a per-release manual check.

| Machine and window | Physical viewport (approx.) | Scale | Drawn size |
|---|---|---|---|
| 1366x768 laptop, maximised | 1366x650 | 1x | 640x360, centred |
| 1366x768 laptop, fullscreen | 1366x768 | 2x | 1280x720 |
| 1366x768 at 125% scaling, maximised | 1366x650 | 1x | same as above — display scaling does not change physical pixels |
| 1920x1080, maximised | 1920x950 | 2x | 1280x720 |
| 1920x1080, fullscreen | 1920x1080 | 3x | 1920x1080 (exact) |
| 2560x1440, maximised | 2560x1310 | 3x | 1920x1080 |
| 2560x1440, fullscreen | 2560x1440 | 4x | 2560x1440 (exact) |
| anything below 640x360 physical | — | — | the too-small screen |

**Fullscreen is a hint, not a menu item.** FR1.1 gives the menu two
destinations, and nothing the person chose asks for a third; adding one would
have changed an approved requirement to work around a layout problem. The hint
is a design decision of this stage — it traces to the viewport correction
above, not to a requirement or a Q&A answer, and it deliberately adds no menu
row, no key binding and no new behaviour. Instead:

- When the computed scale is 1, and only then, the menu's hint line reads
  `F11 for a bigger picture`. On a 1366x768 laptop that is the difference
  between 1x and 2x, so it appears exactly where it helps.
- `F11` is the browser's own fullscreen, not a game binding. The game adds no
  Fullscreen API call and no menu row.
- **`Escape` in fullscreen**: a browser in fullscreen may take `Escape` to
  leave fullscreen before the page sees it. This is believed to apply to
  Fullscreen-API fullscreen and may not apply to `F11`, which is why no
  behaviour is designed around it — **it is a per-browser check**, listed in
  the accessibility checklist. If a browser does swallow it, quitting a round
  in fullscreen takes two presses: one to leave fullscreen, one to abandon.

The field is the whole playable area (Q1): the machine, home, the dog, the
stick and every hazard are always on screen. No camera, no scrolling.

---

## Screen 1 — Start menu

Shown on load and after `Escape` from a round or **Back to menu**.

```
  +--------------------------------------------------+
  |                                        SOUND ON  |
  +--------------------------------------------------+
  |                                                  |
  |                   P I E S K I                    |
  |                                                  |
  |                 >  P L A Y                       |
  |                    H O W   T O   P L A Y         |
  |                                                  |
  |          W/S or arrows to move     Enter to pick |
  |          M mute                                  |
  |          F11 for a bigger picture                |
  +--------------------------------------------------+
```

<!-- Text fallback: the status bar shows only the sound state. The field area
holds the title, a vertical list of two items with a caret marking the selected
one, and hint lines naming the keys. The third hint line appears only when the
game is running at 1x. -->

- The caret `>` marks the selection. The selected row is drawn in `uiText`, the
  unselected rows in `uiTextDim`. Selection is never shown by colour alone
  (NFR10): the caret alone is sufficient.
- Every text block in the field area sits on an `ink` panel inset 4 pixels
  around it, so text contrast never depends on what is behind it.
- The status bar carries only `SOUND ON` / `SOUND OFF` here — there is no score
  or time yet.

**Mouse.** Each item has a bounding box; hovering moves the selection to it and
clicking activates it (AC1.3.4). The mouse is never required.

---

## Screen 2 — How to play

A labelled diagram above the text (Q5).

```
  +--------------------------------------------------+
  |  < BACK                                SOUND ON  |
  +--------------------------------------------------+
  |   THROWER         OBSTACLE         DISTRACTION   |
  |      |                |                 |        |
  |     [M]              [#]               (o)       |
  |                                                  |
  |     [H]              ---               (d)       |
  |      |                |                 |        |
  |     HOME            STICK              DOG       |
  |                                                  |
  |  MOVE   arrows or WASD     CHOOSE  Enter         |
  |  FETCH  walk into it       MUTE    M             |
  |  QUIT   Escape             PAUSE   auto; any key |
  |  SCORE  1 per fetch, 1 per hazard you avoid      |
  |  ROUND  90 seconds, then it ends                 |
  +--------------------------------------------------+
```

<!-- Text fallback: a still diagram across the upper half names the six things
on the field - the thrower machine, an obstacle and a distraction on the top
row, and home, the stick and the dog on the bottom row - each with a leader
line to its own label. Beneath it, eight labelled lines: MOVE gives the
movement keys, CHOOSE gives Enter, FETCH gives the pickup rule, MUTE gives M,
QUIT gives Escape, PAUSE gives the automatic pause and how to resume, SCORE
gives the scoring rule, and ROUND gives the round length. -->

- Each sprite has its own leader line to its own label; no label points at two
  things.
- The legend glyphs are the real sprites at 1:1, so what is named here is
  exactly what appears in play. `[M]` thrower, `[H]` home, `[#]` obstacle,
  `(o)` distraction, `---` stick, `(d)` dog — the same glyphs used in Screen 3.
- The key list names every key that does something, `Enter` and the pause rule
  included (AC1.2.1). Each label names one thing: `CHOOSE` is the menu key,
  `FETCH` is the pickup rule — no label is reused for two meanings.
- `< BACK` is a MenuList item like any other: it is in the selection order, it
  activates on `Enter` or a click, and `Escape` does the same thing (AC1.2.3).

---

## Screen 3 — Playing

The main screen, in five sub-states. All five are the story state `playing`
except 3e, which is `paused`.

### 3a — Countdown

```
  +--------------------------------------------------+
  |  SCORE 004            3               TIME 1:12  |
  +--------------------------------------------------+
  |                                                  |
  |   [M]                                            |
  |                      [#]                         |
  |                                  (o)             |
  |            [#]                                   |
  |                                                  |
  |                             (d)                  |
  |   [H]                                            |
  +--------------------------------------------------+
```

The countdown digit sits in the status bar's centre slot, between score and
time (Q3 option A): `3`, then `2`, then `1`, one second each, each with its cue
(AC10.1.3). The field is never covered.

### 3b — Chasing

```
  +--------------------------------------------------+
  |  SCORE 004                            TIME 1:08  |
  +--------------------------------------------------+
  |                                                  |
  |   [M]                                            |
  |                      [#]                         |
  |                                  (o)             |
  |            [#]          ---                      |
  |                       (d>                        |
  |                                                  |
  |   [H]                                            |
  +--------------------------------------------------+
```

The stick is at rest and the dog is loose. The dog sprite faces its direction
of travel — `(d>` is the right-facing frame. The countdown slot is empty.

### 3c — Carrying

```
  +--------------------------------------------------+
  |  SCORE 004                            TIME 1:04  |
  +--------------------------------------------------+
  |                                                  |
  |   [M]                                            |
  |                      [#]                         |
  |                                  (o)             |
  |            [#]                                   |
  |                      (d=                         |
  |                                                  |
  |   [H*]                                           |
  +--------------------------------------------------+
```

<!-- Text fallback: the dog is drawn carrying the stick, shown as the stick
shape attached to the dog's mouth; home is drawn with a highlight ring to show
it is the current target. -->

- `(d=` is the dog carrying: the ordinary dog frame with the stick sprite drawn
  at that frame's mouth anchor — an added shape, not a colour (Q4, NFR10), and
  not a separate frame set.
- `[H*]` is home with its highlight ring, drawn whenever the dog is carrying,
  so the target is obvious without text.

### 3d — Pulled by a distraction

```
  +--------------------------------------------------+
  |  SCORE 004                            TIME 0:58  |
  +--------------------------------------------------+
  |                                                  |
  |   [M]                                            |
  |                      [#]                         |
  |                             . . . . .            |
  |            [#]            .    (o)    .          |
  |                           .  (d/      .          |
  |                             . . . . .            |
  |   [H]                                            |
  +--------------------------------------------------+
```

<!-- Text fallback: the distraction is surrounded by a dashed ring marking its
range. The dog, drawn inside that ring, uses its leaning frame, tilted toward
the distraction, and its path bends that way. -->

- `(d/` is the leaning frame — an authored sprite, not a rotation, so the pixel
  grid never shears.
- The dashed ring is the distraction's range, drawn so the player can see the
  edge to stay outside rather than discovering it by being caught.
- On a collision with an obstacle the dog flashes to the palette's lightest
  shade for 100 ms, then cannot flash again until 400 ms after that flash
  began — so a dog held against an obstacle flashes at most 2.5 times a
  second, against WCAG's limit of three.

### 3e — Paused

```
  +--------------------------------------------------+
  |  SCORE 004            PAUSED          TIME 1:04  |
  +--------------------------------------------------+
  |                                                  |
  |      (the field stays visible, drawn from the    |
  |       pre-computed dim palette)                  |
  |                                                  |
  |                  P A U S E D                     |
  |           press any key to carry on              |
  |           Escape to quit    M to mute            |
  |                                                  |
  +--------------------------------------------------+
```

<!-- Text fallback: the field stays visible but drawn from a pre-computed
darkened palette, with a centred PAUSED label and two lines of instruction on
an ink panel over it. The status bar shows the word PAUSED in the countdown
slot beside the frozen time. -->

- Entered on focus loss, tab hidden, or a resize below 640x360 (FR11.1,
  AC9.2.4).
- Dimming draws from a **second, pre-computed palette** rather than remapping
  tokens onto each other: each colour is blended 55% toward `ink`, and the
  resulting hex values are tabulated in `design-system-mapping.md` under
  **Dim palette**. Remapping token-to-token would have collapsed distinct
  things onto the same colour — the stick onto the grass, obstacles onto
  distractions — and "its darker neighbour" was not implementable at all,
  because the palette is not ordered as a ramp.
- The word `PAUSED` appears in two places and the whole field darkens — three
  signals, none of them colour alone.

---

## Screen 4 — Game over

```
  +--------------------------------------------------+
  |  SCORE 017                            TIME 0:00  |
  +--------------------------------------------------+
  |                                                  |
  |             R O U N D   O V E R                  |
  |                                                  |
  |                1 7   P O I N T S                 |
  |                                                  |
  |             >  P L A Y   A G A I N               |
  |                B A C K   T O   M E N U           |
  |                                                  |
  +--------------------------------------------------+
```

<!-- Text fallback: the status bar keeps the final score and a zeroed clock.
The field area holds the heading, the final score in large digits, and two
selectable items with a caret on the first. -->

- The field is cleared: no dog, no stick, no hazards. The round is over and
  nothing on it is still live.
- **A score of zero** reads `0 POINTS`, not an empty space, and the heading is
  unchanged. There is no "you failed" wording: a zero is a short round, not an
  error.
- A held or auto-repeating `Enter` does not activate anything until it has been
  released and pressed again (AC2.2.3).

---

## Screen 5 — Viewport too small

Shown when the viewport is below 640x360, at load or during a round.

```
  +--------------------------------------------------+
  |                                                  |
  |          W I N D O W   T O O   S M A L L         |
  |                                                  |
  |      Pieski needs 640 x 360 pixels.              |
  |      Yours is 520 x 300.                         |
  |                                                  |
  |      Make the window bigger, or press F11.       |
  |      Play carries on where it stopped.           |
  |                                                  |
  +--------------------------------------------------+
```

<!-- Text fallback: a centred message naming the required viewport, the current
viewport, and the two ways to fix it. -->

Both numbers are **physical pixels**, the same unit as the floor and the
scaling table.

- **Where and at what scale.** This screen is drawn at 1x into whatever
  viewport exists, clipped if need be, centred on an `ink` background. It is
  the one thing that renders below the game's own floor, because a message the
  player cannot read is worse than a letterboxed one.
- At load, it replaces the menu until the viewport is large enough.
- During a round the round pauses first (AC9.2.4) and this message replaces the
  paused screen. Resizing back returns to the paused screen, and a key press
  resumes play — the round is never lost to a resize.
- The current viewport is named, because "too small" without a number is not
  actionable.

---

## Screen 6 — First paint and the things that can fail

Between the page loading and the first frame there is nothing to fetch — no
images, no audio files, no network (NFR5). The canvas is painted with the
background shade and the title on the first frame.

**There is no loading state and no empty state**: there is no data to be
waiting for or missing. The wireframing guide's five states map here as:

| State | Where it is |
|---|---|
| Populated | Screens 1-4: menu, how-to-play, playing, game over |
| Partial | Screen 3e (paused) and the early round, where the field holds only the 3 starting hazards and fills up over 75 seconds (US8.1) |
| Error | Screen 5 (viewport too small) and the two silent failures below |
| Loading | Does not exist — nothing is fetched |
| Empty | Does not exist as a data state. The nearest cases are a zero-score game over (Screen 4) and the round's first seconds, both designed above |

**Two failures that are real and silent:**

- **Audio blocked by the browser** (AC10.2.5). The game plays normally. The
  status bar must not read `SOUND ON` while nothing is audible: it reads
  `SOUND OFF` whenever the audio context is not running, whatever the mute
  flag says, so the label always describes what the player can actually hear.
- **No 2D canvas context** — an ancient or hardened browser. Nothing can be
  drawn at all, so the `<canvas>` element's fallback content is what shows: the
  game's name, the controls, the scoring rule and the end condition as plain
  HTML text. This is also what a screen reader reads
  (`accessibility-checklist.md`).

---

## State map

```mermaid
stateDiagram-v2
    [*] --> Menu
    Menu --> HowToPlay: Enter on How to play
    HowToPlay --> Menu: Escape or Back
    Menu --> Playing: Enter on Play
    state Playing {
        [*] --> Countdown
        Countdown --> Chasing: countdown reaches 0
        Chasing --> Carrying: dog reaches stick
        Carrying --> Countdown: dog reaches home, score rises
    }
    Playing --> Paused: focus lost, tab hidden, or viewport below floor
    Paused --> Playing: any key, resuming the sub-state it left
    Paused --> Menu: Escape
    Playing --> GameOver: timer reaches 0
    Playing --> Menu: Escape
    GameOver --> Playing: Play again
    GameOver --> Menu: Back to menu
    Menu --> TooSmall: viewport below floor
    HowToPlay --> TooSmall: viewport below floor
    GameOver --> TooSmall: viewport below floor
    Paused --> TooSmall: viewport below floor
    TooSmall --> Menu: resized, from Menu or HowToPlay
    TooSmall --> GameOver: resized, from GameOver
    TooSmall --> Paused: resized, from a round
```

<!-- Text fallback: the game starts at the menu. The menu leads to how-to-play
and back, or into a round. Playing is a composite state cycling countdown to
chasing to carrying and back to countdown, and it is the story state "playing".
Losing focus, hiding the tab or shrinking the viewport pauses the round; any
key resumes it into the exact sub-state it left, and Escape quits to the menu.
The timer ending goes to game over, which leads to a new round or the menu.
Escape leaves a round at any point. A viewport below the floor shows the
too-small screen from any state, and resizing back returns to the state it
interrupted - the menu, how-to-play, game over, or the paused round. -->

**Two things the diagram asserts that the code must honour:**

- `Paused` remembers which sub-state it left, so a pause while carrying resumes
  while carrying. Resuming into Chasing would silently drop the stick.
- `TooSmall` is an interruption, not a destination: it returns to whatever it
  interrupted. A mid-round resize never discards the round.

---

## What is deliberately not here

- **No mobile or small-screen layout.** Out of scope (`[desc]`); Screen 5 is
  the whole of the response.
- **No modals, no dialogs, no forms.** There is nothing to confirm and nothing
  to type. Abandoning a round loses only an in-progress score in a game with no
  saved progress (A14), so it needs no confirmation.
- **No responsive breakpoints.** One logical resolution, scaled by whole
  numbers. Breakpoints would break the pixel grid.
- **No HTML UI.** Every pixel is drawn on the canvas, so there is no DOM to
  style or to make accessible by markup. `accessibility-checklist.md` says what
  that costs and what is done instead.
