# Pieski — User Stories

Stories are grouped by system area, mirroring the requirement groups in
`../requirements-analysis/requirements.md` (Q1). Grouping is not ordering: the
first playable slice cuts across groups and is named below.

Personas are defined in `personas.md`: **P1 Radek, the Player** and
**P2 Radek, the Maintainer**.

Acceptance criteria are written Given/When/Then because TDD is the affirmed
methodology — each criterion is a failing test waiting to be written before its
code. A criterion that can only be judged by eye is marked
**(hand-checked)** and is not counted as an automated test; every such
criterion is paired with an automated assertion on the state behind it.

## The first playable slice

The owner restated the walking-skeleton slice at Q3: the countdown runs, the
machine launches the stick, the player steers the dog to it with the keyboard,
carries it home, and a visible score increases by exactly 1. No hazards, no
timer, no menu, no sound, plainest pixels.

That slice is exactly these nine stories, and nothing else is built until it is
approved:

**US12.2, US12.5, US3.1, US3.2, US4.1, US5.1, US5.2, US7.1, US9.1.**

Three of those need saying out loud, because they are not in the owner's
sentence and are in the set anyway:

- **US12.2 (tests run in plain Node)** is first, not last. TDD is the affirmed
  methodology, so there is no way to write the slice's first failing test
  without it.
- **US12.5 (run it with one command)** is in the set because the slice's pass
  criterion is a person completing a fetch in a browser. Without a way to serve
  the game, there is nothing to pass.
- **US3.2 (the next stick)** is in the set because without it the game stops
  dead after one fetch. It is two rules — register the return, start the next
  countdown — and it is the difference between a demo and a loop.

**Entry state in the slice.** US1.1 (the menu) is outside the slice, so there
is no menu to start from. In the slice build the page starts a round as soon as
it loads and the first countdown begins immediately. Every criterion below that
reads "Given a round is running" is satisfied by that entry in the slice, and
by US1.1 once the menu exists.

**What the slice deliberately does not do.** No hazards (US6), no clock
(US2.1), no menu or game-over screen (US1, US2.2, US2.3), no pixel-art pass
(US9.2), no sound (US10), no pausing (US11). A round in the slice has no end
condition: it keeps offering sticks until the page is closed.

### The affirmed practice this restates

The restated slice above is recorded under `## Walking Skeleton` in
`aidlc/spaces/default/memory/project.md`, which the rule chain loads after
`team.md`, so it is what later stages read.

`aidlc/spaces/default/memory/team.md` still holds the earlier text under the
same heading, describing the game before the Q1 and Q9 re-frame — a throw from
keyboard and mouse, with a second throw required. That file is written only by
the practices gate, so this document cannot change it and does not claim to.
It is named here so that nobody reading `team.md` in a later stage mistakes it
for current.

## Priorities

MoSCoW, assigned from the requirements. The MVP boundary itself is settled at
Delivery Planning; these priorities inform it.

| Priority | Meaning here |
|---|---|
| **Must Have** | v1 is not the game the owner described without it |
| **Should Have** | v1 works without it but is noticeably poorer |
| **Could Have** | Genuinely optional for v1 |
| **Won't Have** | Named to keep it out |

---

## US1 — Start menu *(covers FR1)*

### US1.1 — Start a round from the menu
**As** the Player, **I want** the game to open on a menu with a clear way to
start, **so that** I choose when a round begins instead of being dropped into
one. — *Must Have*

- **AC1.1.1** Given the page has finished loading, When I have pressed nothing,
  Then the application state is `menu`, the draw list contains **Play**,
  **How to play** and the mute state, and no round is running.
- **AC1.1.2** Given the state is `menu` with **Play** selected, When I press
  `Enter`, Then a round begins with a score of 0 and the full 90 seconds
  remaining.
- **AC1.1.3** Given the state is `menu`, When I press the down arrow and then
  `Enter` on **How to play**, Then the state is `howToPlay` and no round has
  started.

*Covers: FR1.1, FR1.2. Depends on: nothing. INVEST: independent of every other
group; testable through the state machine without a canvas.*

### US1.2 — Learn how to play without being told
**As** the Player, **I want** one screen that states the controls, the scoring
and how a round ends, **so that** I can work the game out on my own.
— *Must Have*

- **AC1.2.1** Given the how-to-play content, When its key list is read as data,
  Then it names every key that does something — the movement keys, `Enter`,
  `M` and `Escape` — and nothing that does not.
- **AC1.2.2** Given the how-to-play content, When it is read as data, Then it
  states both ways points are earned and the 90-second end condition.
- **AC1.2.3** Given the state is `howToPlay`, When I press `Escape`, Then the
  state is `menu` and no round has started.

*Covers: FR1.3. Depends on: US1.1. INVEST: small; its content is asserted as
data rather than as pixels.*

### US1.3 — Drive every menu from the keyboard
**As** the Player, **I want** menus that work entirely from the keyboard,
**so that** I never have to reach for the mouse mid-session. — *Must Have*

- **AC1.3.1** Given any menu screen, When I press up arrow or `W` and down
  arrow or `S`, Then the selected index moves, and `Enter` activates the
  selected item.
- **AC1.3.2** Given no mouse event has occurred since load, When I start a
  round, abandon it, restart it and toggle mute, Then every one of those
  actions succeeded.
- **AC1.3.3** Given a round is running, When a mouse move or click is
  delivered, Then no field state changes.
- **AC1.3.4** Given the state is `menu`, When a click is delivered at the
  bounding box of **How to play**, Then that item activates — the mouse works
  in menus.
- **AC1.3.5** Given the mute state and the paused state, When each is
  rendered, Then each carries a text or shape cue in the draw list and is not
  distinguished by colour alone.

*Covers: FR1.4, FR1.5, NFR10. Depends on: US1.1.*

---

## US2 — Round lifecycle *(covers FR2)*

### US2.1 — Play against a clock
**As** the Player, **I want** a round that lasts a fixed 90 seconds with the
remaining time on screen, **so that** my score means something comparable
between rounds. — *Must Have*

- **AC2.1.1** Given a round has just started, When the remaining time is read,
  Then it is 90 seconds and it decreases as the injected clock advances.
- **AC2.1.2** Given a round is running with 1 second left, When 1 second
  passes, Then the remaining time is 0 and the state is no longer `playing`.
- **AC2.1.3** Given the state is `menu`, `howToPlay`, `gameOver` or `paused`,
  When 5 seconds pass on the injected clock, Then no round time has been
  consumed.

*Covers: FR2.1, FR2.2, FR2.6. Depends on: US1.1.*

### US2.2 — See how the round ended
**As** the Player, **I want** a game-over screen with my final score and a way
on, **so that** the round closes properly instead of just stopping.
— *Must Have*

- **AC2.2.1** Given the timer reaches 0 with a score of 7, When the round ends,
  Then the state is `gameOver`, the final score is 7, and the draw list
  contains **Play again** and **Back to menu**.
- **AC2.2.2** Given a fetch is in progress with the dog 40 pixels from home,
  When the timer reaches 0, Then the round ends and the score is unchanged.
- **AC2.2.3** Given `Enter` was already held when the round ended, When the
  `gameOver` state is entered, Then nothing activates until `Enter` is
  released and pressed again — a held or auto-repeating key cannot skip the
  screen.

*Covers: FR2.3, FR2.5, FR5.4. Depends on: US2.1.*

### US2.3 — Start again without reloading
**As** the Player, **I want** to replay immediately from the game-over screen,
**so that** a two-minute session can be three rounds instead of one.
— *Must Have*

- **AC2.3.1** Given the state is `gameOver` with a score of 7, When I choose
  **Play again**, Then a round starts at score 0 with 90 seconds and the field
  holds its starting layout.
- **AC2.3.2** Given I have just restarted, When the new round's state is
  inspected, Then no value from the previous round survives — not the score,
  not hazards added during it, not per-fetch avoidance state.
- **AC2.3.3** Given I restart, When the new round begins, Then no page load has
  occurred.

*Covers: FR2.4. Depends on: US2.2.*

### US2.4 — Walk away from a round
**As** the Player, **I want** to abandon a round in progress, **so that** a bad
start does not cost me 90 seconds. — *Should Have*

- **AC2.4.1** Given a round is running with a score of 4, When I press
  `Escape`, Then the state is `menu` and the state was never `gameOver`.
- **AC2.4.2** Given I abandoned a round, When I start a new one, Then it begins
  at score 0 with the field reset.
- **AC2.4.3** Given the dog is carrying the stick, When I abandon the round,
  Then that fetch adds nothing to any score.

*Covers: FR2.7, FR5.4. Depends on: US2.1, US1.1.*

---

## US3 — The thrower machine *(covers FR3)*

### US3.1 — Get a stick thrown for me — **first slice**
**As** the Player, **I want** a machine to count down from 3 and launch the
stick, **so that** each fetch starts the same way and I can be ready for it.
— *Must Have*

- **AC3.1.1** Given a fetch is about to begin, When the countdown runs, Then it
  reads 3, then 2, then 1, and the stick has not left the machine.
- **AC3.1.2** Given the countdown reaches zero, When the machine launches, Then
  exactly one stick is in play and it comes to rest inside the field.
- **AC3.1.3** Given obstacles are on the field, When the stick comes to rest,
  Then it is not inside an obstacle and an obstacle-free path exists between
  home and it. *(Exercised only once US6.1 lands: the slice has no obstacles,
  so until then this criterion is vacuously true.)*
- **AC3.1.4** Given the countdown is running, When I press a movement key, Then
  the dog moves — I can position myself before the throw.

*Covers: FR3.1, FR3.2, FR3.3, FR3.4. Depends on: US12.2. INVEST: the machine is
a pure function of state plus a seeded random source, so it is testable without
a canvas.*

### US3.2 — Get the next stick automatically — **first slice**
**As** the Player, **I want** the next countdown to start as soon as I bring
one stick home, **so that** the round keeps moving without me doing anything.
— *Must Have*

- **AC3.2.1** Given I have just returned a stick home, When the fetch is
  registered, Then a new countdown from 3 begins.
- **AC3.2.2** Given a round is running, When any moment is inspected, Then at
  most one stick exists.

*Covers: FR3.5. Depends on: US3.1, US5.2.*

---

## US4 — Controlling the dog *(covers FR4)*

### US4.1 — Steer the dog — **first slice**
**As** the Player, **I want** to move the dog with the arrow keys or WASD,
**so that** I am the one doing the fetching. — *Must Have*

- **AC4.1.1** Given a round is running, When I hold the right arrow, Then the
  dog's position increases on the x axis at its maximum speed, and When I
  release it, Then the dog's velocity is zero.
- **AC4.1.2** Given a round is running, When I hold the right arrow and the up
  arrow together, Then the dog's speed equals its single-axis maximum speed,
  not its product.
- **AC4.1.3** Given the dog is against the right edge of the field, When I hold
  the right arrow, Then its position stays within the field bounds.
- **AC4.1.4** Given `W` and the up arrow are both held, When the dog moves,
  Then its speed equals the normal maximum, not double.
- **AC4.1.5** Given a key press is delivered, When the next frame is simulated,
  Then that press has already changed the dog's direction — no input waits a
  second frame.

*Covers: FR4.1, FR4.2, FR4.3, NFR3. Depends on: US12.2. INVEST: movement is a
pure function of held keys, position and elapsed time.*

### US4.2 — Not fight the controls
**As** the Player, **I want** contradictory and duplicate key presses to behave
predictably, **so that** the dog never does something I did not ask for.
— *Should Have*

- **AC4.2.1** Given a round is running, When I hold the left arrow and the
  right arrow together, Then the dog's x velocity is zero.
- **AC4.2.2** Given the state is `gameOver`, When I hold any movement key, Then
  no field position changes.
- **AC4.2.3** Given a round is running, When I press `Space`, Then no state
  changes.

*Covers: FR4.4, FR4.5, FR4.6. Depends on: US4.1.*

---

## US5 — Fetching and returning home *(covers FR5)*

### US5.1 — Pick the stick up by reaching it — **first slice**
**As** the Player, **I want** the dog to pick the stick up on contact,
**so that** fetching is about steering, not about pressing a key at the right
moment. — *Must Have*

- **AC5.1.1** Given the stick is at rest and the dog is carrying nothing, When
  the dog reaches it, Then `dog.carrying` is true and the stick is no longer on
  the ground.
- **AC5.1.2** Given the stick is still in flight, When its path crosses the
  dog, Then `dog.carrying` is false and the stick continues to its resting
  position.
- **AC5.1.3** Given `dog.carrying` is true, When the dog passes back over the
  pickup point, Then it is still carrying exactly one stick.

*Covers: FR5.1, FR5.5. Depends on: US3.1, US4.1.*

### US5.2 — Bring it home — **first slice**
**As** the Player, **I want** the fetch to complete when I bring the stick back
to where I stand, **so that** the loop closes where it started. — *Must Have*

- **AC5.2.1** Given `dog.carrying` is true, When the dog reaches the home
  position, Then the fetch is recorded as complete.
- **AC5.2.2** Given `dog.carrying` is true, When the frame is drawn, Then the
  draw list contains the carrying variant of the dog sprite and a marker at the
  home position. **(hand-checked)** that the carrying dog reads as carrying
  something.
- **AC5.2.3** Given the stick comes to rest on the home position, When the dog
  reaches it, Then it is picked up and the fetch completes on that same
  contact.

*Covers: FR5.2, FR5.3, FR5.6. Depends on: US5.1.*

---

## US6 — Obstacles and distractions *(covers FR6)*

### US6.1 — Navigate around things in the way
**As** the Player, **I want** obstacles I have to steer around, **so that** the
route home is a decision rather than a straight line. — *Must Have*

- **AC6.1.1** Given an obstacle lies between the dog and the stick, When I
  steer straight into it, Then the dog's position stops at the obstacle
  boundary and never enters it.
- **AC6.1.2** Given the dog collided with an obstacle during this fetch, When
  the fetch completes, Then that obstacle's avoided flag for the fetch is
  false.

*Covers: FR6.1, FR6.3. Depends on: US4.1.*

### US6.2 — Resist something trying to pull the dog off course
**As** the Player, **I want** a distraction that tugs the dog toward it,
**so that** there is something to actively avoid and not just steer around.
— *Must Have*

- **AC6.2.1** Given the dog is inside a distraction's range and I hold a key
  perpendicular to the distraction, When the frame is simulated, Then the dog's
  velocity has a component toward the distraction equal to the
  `distractionPull` constant, and When the dog leaves the range, Then that
  component is zero.
- **AC6.2.2** Given the dog is stationary and outside every distraction's
  range, When a distraction moves so its range covers the dog, Then that
  distraction's avoided flag for the fetch is false.
- **AC6.2.3** Given `dog.carrying` is true, When it collides with an obstacle
  or enters a distraction's range, Then `dog.carrying` is still true and the
  round state is unchanged.

*Covers: FR6.2, FR6.4, FR6.5. Depends on: US4.1, US6.1.*

### US6.3 — Start each round on a fair field
**As** the Player, **I want** the round to begin with the dog clear of
everything, **so that** I never lose a point to a layout I was given.
— *Must Have*

- **AC6.3.1** Given a round has just started, When the field is inspected, Then
  it holds 2 obstacles and 1 distraction, the dog is at home, and no hazard
  overlaps the dog, home or the machine.
- **AC6.3.2** Given a round has just started, When the dog's position is
  checked, Then it is outside every distraction's range.

*Covers: FR6.7. Depends on: US6.1, US6.2.*

---

## US7 — Scoring *(covers FR7)*

### US7.1 — Score a point for each fetch — **first slice**
**As** the Player, **I want** the score to go up by 1 when I bring a stick
home, **so that** the thing I am doing visibly counts. — *Must Have*

- **AC7.1.1** Given the score is 0 and no hazards are on the field, When I
  complete a fetch, Then the score is exactly 1.
- **AC7.1.2** Given a round is running, When the frame is drawn, Then the draw
  list contains the current score.
- **AC7.1.3** Given any sequence of play, When the score changes, Then the new
  value is never lower than the old one.

*Covers: FR7.1, FR7.5, FR7.6. Depends on: US5.2.*

### US7.2 — Be rewarded for a clean run
**As** the Player, **I want** a point for every hazard I got past untouched,
**so that** steering well is worth more than steering straight. — *Must Have*

- **AC7.2.1** Given a field of 3 obstacles and 1 distraction, all present since
  the countdown, When I complete a fetch having touched none of them, Then the
  score increases by 5.
- **AC7.2.2** Given the same field, When I complete a fetch having collided
  with one obstacle, Then the score increases by 4.
- **AC7.2.3** Given a fetch is in progress, When I collide with an obstacle,
  Then the score is unchanged — points land on completion.

*Covers: FR7.2, FR7.4. Depends on: US7.1, US6.1, US6.2.*

### US7.3 — Get a clean slate each fetch
**As** the Player, **I want** a hazard I hit once to be worth points again next
time, **so that** one mistake does not write off the rest of the round.
— *Must Have*

- **AC7.3.1** Given I collided with an obstacle during the last fetch, When the
  next countdown begins, Then every hazard's avoided flag is true.
- **AC7.3.2** Given a hazard appeared part-way through the current fetch, When
  that fetch completes untouched, Then the score increases by 1 plus the number
  of hazards present at the countdown, excluding the new one.
- **AC7.3.3** Given a hazard appeared mid-fetch, When the next fetch begins,
  Then it is eligible to score like any other.

*Covers: FR7.3, FR7.7. Depends on: US7.2, US8.1.*

### US7.4 — Not lose a fetch to a tie
**As** the Player, **I want** a fetch that lands exactly as the clock expires
to count, **so that** the last second feels worth playing. — *Should Have*

- **AC7.4.1** Given the dog reaches home in the same simulation frame the timer
  reaches 0, When that frame is processed, Then the fetch scores and the state
  then becomes `gameOver` with that score as final.

*Covers: FR7.8. Depends on: US7.1, US2.2.*

---

## US8 — Difficulty *(covers FR8)*

### US8.1 — Face a field that fills up
**As** the Player, **I want** more hazards to appear as the round goes on,
**so that** late in a round is harder and worth more than the start.
— *Must Have*

- **AC8.1.1** Given the injected clock reaches 15 seconds of round time, When
  the next hazard appears, Then the field holds 4 hazards.
- **AC8.1.2** Given the injected clock reaches 75 seconds, When the field is
  inspected, Then it holds exactly 8 hazards — 6 obstacles and 2 distractions.
- **AC8.1.3** Given the field holds 8 hazards, When a further 15 seconds pass,
  Then it still holds 8.
- **AC8.1.4** Given the injected clock is advanced to 45 seconds, When the
  third added hazard is inspected, Then its type is distraction.

*Covers: FR8.1, FR8.4, FR8.5. Depends on: US6.1, US6.2, US2.1.*

### US8.2 — Never be given an impossible field
**As** the Player, **I want** new hazards placed where they cannot trap me,
**so that** difficulty comes from pressure and not from bad luck.
— *Must Have*

- **AC8.2.1** Given a new hazard is about to appear, When it is placed, Then it
  does not overlap the dog, the stick, the home position, the machine or an
  existing hazard.
- **AC8.2.2** Given a new hazard has appeared, When the field is checked, Then
  an obstacle-free path still exists between home and the stick.

*Covers: FR8.2, FR8.3. Depends on: US8.1.*

---

## US9 — Rendering and art *(covers FR9)*

### US9.1 — See the game — **first slice**
**As** the Player, **I want** the field, the dog, the stick and the score drawn
on screen, **so that** I can tell what is happening. — *Must Have*

- **AC9.1.1** Given a round is running, When the frame is drawn, Then the draw
  list contains one entry each for the field, the dog, the stick, the home
  position and the score. **(hand-checked)** that the five read as distinct on
  screen.
- **AC9.1.2** Given the game has loaded and a round has been played, When the
  network requests are inspected, Then the only requests are for the game's own
  HTML, CSS and JavaScript — no image file, no audio file, and no other host.
- **AC9.1.3** Given a round is running, When the drawing code runs twice on the
  same state, Then the state is identical afterwards — drawing changes nothing.
- **AC9.1.4** Given a round has been played and ended, When browser storage is
  inspected, Then nothing was written to `localStorage`, `sessionStorage`,
  IndexedDB or cookies.

*Covers: FR9.1, FR9.3, NFR5. Depends on: US4.1, US5.1. The slice needs only the
plainest pixels; US9.2 is the pixel-art pass.*

### US9.2 — Look like a pixel game
**As** the Player, **I want** the game drawn as pixel art at a crisp integer
scale, **so that** it looks like the thing I had in mind. — *Should Have*

- **AC9.2.1** Given every sprite's palette, When the distinct colours are
  counted, Then there are at most 16 and image smoothing is disabled on the
  canvas context.
- **AC9.2.2** Given a window of 1280x960, When the canvas scales, Then the
  scale factor is exactly 4 and is an integer.
- **AC9.2.3** Given a window of 500x400 at load, When the game is displayed,
  Then the minimum-size message is shown and the scale factor is never below 2.
- **AC9.2.4** Given a round is running, When the window is resized below
  640x480, Then the round pauses on the same rules as focus loss (US11.1) and
  the minimum-size message is shown; When it is resized back, Then a key press
  resumes play.

*Covers: FR9.4, FR9.5, FR9.6. Depends on: US9.1, US11.1. Q4: art is its own
story, late.*

---

## US10 — Audio *(covers FR10)*

### US10.1 — Hear the game
**As** the Player, **I want** a chiptune loop and short cues for the things
that matter, **so that** the game has some life to it. — *Should Have*

- **AC10.1.1** Given the background track, When its definition is inspected,
  Then it is at least 20 seconds long, uses only square, triangle and noise
  waveforms, and never sounds more than 4 voices at once.
- **AC10.1.2** Given the loop is playing, When it reaches its loop point, Then
  the next iteration begins within 20 milliseconds of the previous one ending.
- **AC10.1.3** Given a round is running, When I complete a fetch, collide with
  a hazard, or the countdown steps, Then the matching cue is triggered.
- **AC10.1.4** Given the game is running, When the audio source is inspected,
  Then every sound is generated through the Web Audio API and no audio file was
  loaded.

*Covers: FR10.1, FR10.2, FR10.4, FR10.6. Depends on: US7.1, US6.1, US3.1.
Q4: audio is its own story, late. The track itself is a placeholder (OQ1).*

### US10.2 — Turn the sound off
**As** the Player, **I want** to mute from anywhere with one key, **so that**
I can play without disturbing anyone. — *Should Have*

- **AC10.2.1** Given any state including `playing` and `paused`, When I press
  `M`, Then audio output stops and the mute flag is true.
- **AC10.2.2** Given mute is on, When I move between the menu, a round and the
  game-over screen, Then the mute flag is still true — it persists for the
  session.
- **AC10.2.3** Given mute is on, When I complete a fetch and collide with a
  hazard, Then no sound is emitted and neither the score nor the round state is
  affected.
- **AC10.2.4** Given the page has loaded and nothing has been pressed, When the
  audio context is inspected, Then it has not started; When I first choose
  **Play**, Then it starts.
- **AC10.2.5** Given the browser refuses to start audio, When I play a round
  start to finish, Then no error surfaces and every other behaviour is
  unchanged.

*Covers: FR10.3, FR10.5. Depends on: US10.1.*

---

## US11 — Interruptions *(covers FR11)*

### US11.1 — Not lose a round to a distraction off-screen
**As** the Player, **I want** the round to pause when I switch away,
**so that** the clock does not burn down while I am reading an email.
— *Must Have*

- **AC11.1.1** Given a round is running with 60 seconds left, When the tab is
  hidden for 10 seconds and shown again, Then the remaining time is still 60
  seconds and the state is `paused`.
- **AC11.1.2** Given the state is `paused`, When focus returns and nothing is
  pressed, Then no position changes and no time is consumed; When any key is
  pressed, Then the state returns to `playing`.
- **AC11.1.3** Given the state is `paused`, When the frame is drawn, Then the
  draw list contains the paused indicator. **(hand-checked)** that it reads as
  paused.
- **AC11.1.4** Given the state is `paused`, When I press `Escape`, Then the
  round is abandoned exactly as US2.4 describes; When I press `M`, Then mute
  toggles and the state stays `paused` — neither resumes play.

*Covers: FR11.1, FR11.2. Depends on: US2.1.*

### US11.2 — Come back to a dog that is standing still
**As** the Player, **I want** held keys forgotten when I leave and when the
screen changes, **so that** the dog is never running on its own when I return.
— *Must Have*

- **AC11.2.1** Given the right arrow is held, When the window loses focus and
  regains it, Then the set of held keys is empty and the dog's velocity is
  zero.
- **AC11.2.2** Given a movement key is held on the menu, When a round starts,
  Then the set of held keys is empty.
- **AC11.2.3** Given 400 milliseconds pass between two frames, When the later
  frame is simulated, Then the simulation advances by 50 milliseconds and the
  swept path between the two positions is tested for collision.

*Covers: FR11.3, FR11.4. Depends on: US4.1, US11.1.*

---

## US12 — Structure, tooling and extendability *(the Maintainer's requirements)*

### US12.2 — Test the rules without a browser — **first slice**
**As** the Maintainer, **I want** every rule of the game testable in plain
Node, **so that** the suite actually gets run — and so that TDD is possible at
all. — *Must Have*

- **AC12.2.1** Given the game-rule modules, When their imports are inspected,
  Then none imports a DOM or canvas API.
- **AC12.2.2** Given a clean checkout, When I run the one documented test
  command, Then the whole suite runs in a plain Node process and reports pass
  or fail.
- **AC12.2.3** Given a test of the timer, the countdown or the hazard cadence,
  When it runs, Then it completes without waiting in real time, because the
  clock is supplied to the rules rather than read by them.

*Covers: NFR6. Depends on: nothing — it comes first, because the affirmed TDD
ordering cannot start without it. Beneficiary change: every future change,
checked in one command.*

### US12.5 — Run the game with one command — **first slice**
**As** the Player, **I want** one command that serves the game and prints the
address, **so that** I can actually play it. — *Must Have*

- **AC12.5.1** Given a clean checkout, When I run the one documented command,
  Then a static file server starts, prints its address, and serves the entry
  page.
- **AC12.5.2** Given the server is running, When I open the printed address in
  Chrome, Edge or Firefox, Then the game loads and its ES modules resolve.
- **AC12.5.3** Given the server's source, When its dependencies are inspected,
  Then it uses only the Node standard library — no package install is needed to
  run the game.

*Covers: NFR4. Depends on: nothing. In the slice because the slice's pass
criterion is a person completing a fetch in a browser; with no way to serve the
game there is nothing to pass. Opening `index.html` from the filesystem is not
the route: browsers block ES modules over `file://`.*

### US12.1 — Change the art without reading the rules
**As** the Maintainer, **I want** field, obstacles and dog drawn by separate
modules, **so that** I can redraw the dog without touching scoring or
collision. — *Must Have*

- **AC12.1.1** Given only the dog's sprite module is edited, When the suite
  runs, Then every test still passes — no rule depended on the art.
  **(hand-checked)** that the dog looks different and nothing else does.
- **AC12.1.2** Given the sprite modules, When their imports are inspected, Then
  none imports the scoring, timing or collision code.

*Covers: FR9.2. Depends on: US9.1. Beneficiary change: redrawing the dog, which
the owner named at Q6 as the reason for the layer split.*

### US12.3 — Add a new hazard without rewriting the game
**As** the Maintainer, **I want** hazards described as data plus one behaviour
entry, **so that** adding the cats later is adding a sprite and a row rather
than restructuring. — *Should Have*

- **AC12.3.1** Given a new hazard type is added as data, When the diff is
  inspected, Then no file under scoring, timing or the game loop changed.
- **AC12.3.2** Given a new hazard type is added, When a round is simulated,
  Then it is placed, collided with and scored by the same rules as the existing
  hazards.

*Covers: FR6.6, NFR9. Depends on: US6.1, US6.2, US8.1. Beneficiary change: the
cats, which the owner named in the original request as the next thing he
wants.*

### US12.4 — Find the numbers in one place
**As** the Maintainer, **I want** every tunable number in one module,
**so that** changing how hard the distraction pulls is one edit, not a hunt.
— *Should Have*

- **AC12.4.1** Given the tunable constants — field size, dog speed,
  `distractionRange`, `distractionPull`, distraction speed, countdown step
  length, stick flight time, round length, hazard cadence and hazard cap —
  When they are looked for, Then all are exported from one module with their
  units named.
- **AC12.4.2** Given the dog's speed constant is changed, When a round is
  simulated, Then the dog's speed matches the new value and no other behaviour
  differs.

*Covers: OQ2 from the requirements. Depends on: US4.1. Beneficiary change:
playtesting, which is how OQ2 says these numbers get settled.*

---

## Won't Have (this time)

Named so they stay out, each from the requirements' own out-of-scope list:

- **The cats, or any named distractor.** US12.3 makes adding them cheap; v1
  ships generic distractions. `[Q5]`
- **A second dog, or choosing which dog fetches.** `[Q4]`
- **Any player input into the throw.** `[Q9]`
- **A dash or focus action, and dog stamina.** `[Q2]` `[Q7]` `[Q10]`
- **Mouse control during play.** The mouse works in menus only. `[Q7]`
- **Saved progress, leaderboards, multiplayer, multiple levels.** `[desc]`
- **Publishing to GitHub Pages.** `[practices]`
- **Automated browser-driving and visual regression tests.** The
  **(hand-checked)** criteria above are checked by eye in Chrome, Edge and
  Firefox and recorded in the pull request. `[practices]`

---

## Dependency map

Every story appears; every edge is a dependency one of the stories states.

```mermaid
graph TD
  US12_2["US12.2 Test without a browser"] --> US3_1["US3.1 Machine throws"]
  US12_2 --> US4_1["US4.1 Steer the dog"]
  US12_5["US12.5 Run with one command"]
  US3_1 --> US5_1["US5.1 Pick up"]
  US4_1 --> US5_1
  US5_1 --> US5_2["US5.2 Bring it home"]
  US3_1 --> US3_2["US3.2 Next stick"]
  US5_2 --> US3_2
  US5_2 --> US7_1["US7.1 Score a fetch"]
  US4_1 --> US9_1["US9.1 See the game"]
  US5_1 --> US9_1
  US4_1 --> US6_1["US6.1 Obstacles"]
  US4_1 --> US6_2["US6.2 Distractions"]
  US6_1 --> US6_2
  US6_1 --> US6_3["US6.3 Fair start"]
  US6_2 --> US6_3
  US7_1 --> US7_2["US7.2 Clean-run points"]
  US6_1 --> US7_2
  US6_2 --> US7_2
  US7_2 --> US7_3["US7.3 Clean slate"]
  US8_1 --> US7_3
  US7_1 --> US7_4["US7.4 Tie at zero"]
  US2_2 --> US7_4
  US1_1["US1.1 Start a round"] --> US1_2["US1.2 How to play"]
  US1_1 --> US1_3["US1.3 Keyboard menus"]
  US1_1 --> US2_1["US2.1 The clock"]
  US2_1 --> US2_2["US2.2 Game over"]
  US2_2 --> US2_3["US2.3 Restart"]
  US2_1 --> US2_4["US2.4 Abandon"]
  US1_1 --> US2_4
  US4_1 --> US4_2["US4.2 Predictable keys"]
  US2_1 --> US8_1["US8.1 Field fills up"]
  US6_1 --> US8_1
  US6_2 --> US8_1
  US8_1 --> US8_2["US8.2 Fair placement"]
  US2_1 --> US11_1["US11.1 Pause on focus loss"]
  US4_1 --> US11_2["US11.2 Forget held keys"]
  US11_1 --> US11_2
  US9_1 --> US9_2["US9.2 Pixel art"]
  US11_1 --> US9_2
  US9_1 --> US12_1["US12.1 Separate art modules"]
  US7_1 --> US10_1["US10.1 Sound"]
  US6_1 --> US10_1
  US3_1 --> US10_1
  US10_1 --> US10_2["US10.2 Mute"]
  US6_1 --> US12_3["US12.3 New hazard types"]
  US6_2 --> US12_3
  US8_1 --> US12_3
  US4_1 --> US12_4["US12.4 Tunables in one place"]
```

<!-- Text fallback: US12.2 (tests in plain Node) and US12.5 (one command to run
it) have no dependencies and come first; US12.2 feeds US3.1 and US4.1. The
first slice runs US12.2 and US12.5, then US3.1 and US4.1, which feed US5.1,
then US5.2, which feeds both US3.2 and US7.1, with US9.1 drawing it. Scoring
depth (US7.2, US7.3) needs hazards (US6.1, US6.2), which need steering (US4.1);
US7.3 also needs US8.1. The session chain is US1.1, which feeds US1.2, US1.3,
US2.1 and US2.4; US2.1 feeds US2.2, which feeds US2.3 and US7.4; US2.1 also
feeds US8.1 and US11.1. US8.1 needs the hazards too and feeds US8.2 and US12.3.
US11.1 feeds US11.2 and US9.2. Art (US9.2, US12.1) and audio (US10.1, US10.2)
come last. US12.4 hangs off US4.1. -->

## Story count and priority summary

| Priority | Stories |
|---|---|
| Must Have | US1.1, US1.2, US1.3, US2.1, US2.2, US2.3, US3.1, US3.2, US4.1, US5.1, US5.2, US6.1, US6.2, US6.3, US7.1, US7.2, US7.3, US8.1, US8.2, US9.1, US11.1, US11.2, US12.1, US12.2, US12.5 (25) |
| Should Have | US2.4, US4.2, US7.4, US9.2, US10.1, US10.2, US12.3, US12.4 (8) |
| Could Have | none |
| Won't Have | listed above, as exclusions rather than stories |

33 stories, 104 acceptance criteria, across 12 groups. Six criteria are marked
**(hand-checked)** and are paired with automated assertions on the state behind
them.
