# Pieski — Requirements

## Intent Analysis

Pieski is a small browser game built for one person's enjoyment and learning.
The goal is not a product: it is a playable game that runs from this
repository, and a codebase its author can keep extending — more obstacles, the
cats, better art — without rewriting what is already there.

What the player is actually doing, after the Q1 and Q9 clarification: **the
player is the dog.** A thrower machine launches a stick after a countdown from
3. The player steers the dog to the stick, picks it up, and brings it home to
the handler, past static obstacles and distractions that try to pull the dog
off course. Points come from completed fetches and from hazards avoided
cleanly. A fixed timer ends the round; the field gets busier as the clock runs
down.

Three goals shape every requirement below:

- **It plays, end to end.** One complete fetch — countdown, throw, chase,
  pickup, return, score — is the thing that must work before anything else.
- **It stays extendable.** Field, obstacles and dog are separately workable
  layers (Q6), because the author intends to work on them independently.
- **It stays testable without a browser.** The rules of the game live in
  modules that touch no canvas and no DOM, so they can be driven test-first
  (team practice: `Methodology: tdd`).

### Sources

Every requirement below traces to one of these:

- `[desc]` — the initial description recorded at
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/project-description.json`.
- `[Q<n>]` — an answer in
  `requirements-analysis-questions.md` (12 questions, all answered).
- `[practices]` — the affirmed team practices in
  `inception/practices-discovery/team-practices.md`, promoted to
  `aidlc/spaces/default/memory/team.md` and `project.md`.
- `[assumption]` — settled here rather than stated by the person, with a
  reason, and correctable by the reader. A requirement tagged `[assumption]` is
  one nobody was asked about; the numbered **Assumptions** table below tracks
  the ones whose value is worth revisiting (a number, a scope boundary, a
  behaviour with a cheaper alternative), while an inline tag with no table row
  marks a mechanical detail with no real alternative.

### Changes to the initial request

Four of the decisions below deliberately override `[desc]`. Each is recorded
here rather than silently absorbed:

| What `[desc]` said | What was decided | Where |
|---|---|---|
| "the player throws a stick with keyboard and mouse controls, the dog runs to fetch it" | A machine throws after a countdown from 3; the player is the dog | `[Q1]`, `[Q9]` |
| "keyboard and mouse only" for gameplay | Keyboard only during play; the mouse is used in menus only | `[Q7]` |
| "Out of scope for v1: ... sound polish" | A looping chiptune track plus short cues for fetch, collision and countdown are in v1 | `[Q12]` |
| The Q7 option chosen reads "space for the action" | Space performs no gameplay action; it is a menu key only. Scoring rewards avoidance rather than a timed move (`[Q10]`), so a dash or focus has nothing to score. The action is deferred, not replaced | `[Q7]`, `[Q10]` |

---

## Functional Requirements

### FR1 — Start menu

The game opens on a menu, not straight into play. `[desc]`

- **FR1.1** The menu offers two destinations — **Play** and **How to play** —
  plus a mute toggle shown alongside them as a persistent control rather than a
  third destination. `[desc]` `[Q12]`
- **FR1.2** Choosing **Play** starts a new round at full time with a score of
  0. `[desc]`
- **FR1.3** **How to play** shows the controls, the scoring rules and the end
  condition on one screen, with a way back to the menu. It is a static screen,
  not an interactive tutorial. `[desc]` `[assumption]`
- **FR1.4** Every menu is operable with the keyboard and with the mouse. The
  mouse is used in menus only and has no function during play. `[Q7]` `[NFR10]`
- **FR1.5** The menu keys are: up arrow or `W` and down arrow or `S` to move
  the selection, `Enter` to choose, `M` to toggle mute, and `Escape` to go back
  one screen. `M` toggles mute from any screen, including during a round.
  `[Q7]` `[assumption]`

**AC1.1** Given the page has loaded, When nothing has been clicked or pressed,
Then the start menu is visible with **Play**, **How to play** and the mute
state, and no round is running.
**AC1.2** Given the start menu is visible, When the player presses `Enter` with
**Play** selected, Then a round begins with score 0 and the full round time
remaining.
**AC1.3** Given the start menu is visible and the mouse has not been touched,
When the player presses down arrow then `Enter`, Then **How to play** opens —
no part of starting, playing or restarting a round requires the mouse.
**AC1.4** Given the **How to play** screen is visible, When the player presses
`Escape`, Then the start menu is visible again and no round has started.

### FR2 — Round lifecycle

A round is a fixed-length session that can be restarted without reloading the
page. `[desc]` `[Q3]`

- **FR2.1** A round lasts a fixed length of time, counted down and displayed to
  the player. The length is 90 seconds. `[Q3]` `[assumption]`
- **FR2.2** The round ends when the timer reaches zero. The score at that
  moment is final. `[Q3]`
- **FR2.3** When the round ends, the game shows a game-over screen with the
  final score, a **Play again** action and a **Back to menu** action, both
  reachable with the FR1.5 keys. `[desc]`
- **FR2.4** **Play again** starts a fresh round with score 0, full time, and
  the field reset to its starting state — without reloading the page. `[desc]`
- **FR2.5** A fetch still in progress when the timer reaches zero does not
  score. FR7.8 governs the single-frame tie. `[assumption]`
- **FR2.6** The timer advances only while a round is actually running: it does
  not advance on the menu, on the how-to-play screen, on the game-over screen,
  or while the round is paused under FR11. `[assumption]`
- **FR2.7** Pressing `Escape` during a round abandons it and returns to the
  start menu. The score is discarded and no game-over screen is shown.
  `[assumption]`

**AC2.1** Given a round is running with 1 second left, When 1 second passes,
Then the timer reads 0, play stops, and the game-over screen shows the final
score.
**AC2.2** Given the game-over screen shows a score of 7, When the player
chooses **Play again**, Then a round starts with score 0 and 90 seconds
remaining, and no state from the previous round persists.
**AC2.3** Given the dog is carrying the stick and is 40 pixels from the home
position, When the timer reaches zero, Then the round ends and that fetch adds
nothing to the score.
**AC2.4** Given a round is running with a score of 4, When the player presses
`Escape`, Then the start menu is shown, no game-over screen appears, and
starting a new round begins at score 0.

### FR3 — The thrower machine

The stick is launched by a machine, not by the player. `[Q1]` `[Q9]`

- **FR3.1** Each fetch begins with a visible countdown from 3 to 1. `[Q1]`
- **FR3.2** When the countdown reaches zero, the machine launches the stick
  along a trajectory the machine chose. The player has no input into direction
  or power. `[Q1]` `[Q9]`
- **FR3.3** The stick always comes to rest inside the field, at a position the
  dog can reach: not inside an obstacle, and with at least one obstacle-free
  path between the home position and the resting position. A launch that would
  land otherwise is re-targeted until it satisfies this. `[assumption]`
- **FR3.4** The dog can move during the countdown, so the player can position
  for the throw. `[assumption]`
- **FR3.5** The next countdown begins once the previous stick has been returned
  home. Exactly one stick is in play at any moment, and because FR3.3 and FR8.2
  together guarantee a reachable stick, there is no abandoned-stick case.
  `[assumption]`

**AC3.1** Given a round has just started, When the countdown runs from 3 to 1,
Then the stick has not yet left the machine and the dog can already move.
**AC3.2** Given the countdown reaches zero, When the machine launches, Then
exactly one stick is in play and it comes to rest at a position inside the
field that is not inside an obstacle and has a clear path from home.
**AC3.3** Given a stick has just been returned home, When the return is
registered, Then a new countdown from 3 begins and no second stick exists.

### FR4 — Controlling the dog

The player steers the dog with the keyboard. `[Q7]` `[Q9]`

- **FR4.1** The arrow keys and WASD both move the dog in four directions.
  Pressing two perpendicular keys moves the dog diagonally without exceeding
  its maximum speed. `[Q7]` `[assumption]`
- **FR4.2** The dog cannot leave the field; it stops at the field edge. `[assumption]`
- **FR4.3** The dog moves at a constant maximum speed while a movement key is
  held and stops when no movement key is held. There is no stamina or tiring
  model in v1 — difficulty comes from the field, not from the dog. `[Q2]`
- **FR4.4** Keys pressed while the game is on the menu, the how-to-play screen
  or the game-over screen do not move the dog. `[assumption]`
- **FR4.5** `Space` performs no action during play in v1. It is a menu key
  only. `[Q7]` `[Q10]`
- **FR4.6** Two keys requesting opposite directions cancel each other on that
  axis, leaving the dog stationary on it. An arrow key and the WASD key for the
  same direction are one input, not two: holding both moves the dog at the same
  speed as holding either. `[assumption]`

**AC4.1** Given a round is running, When the player holds the right arrow and
the up arrow together, Then the dog moves diagonally up-right at the same speed
as it moves along a single axis.
**AC4.2** Given the dog is at the right-hand edge of the field, When the player
holds the right arrow, Then the dog stays inside the field and does not
disappear.
**AC4.3** Given the game-over screen is showing, When the player holds any
movement key, Then nothing on the field moves.
**AC4.4** Given a round is running, When the player holds the left arrow and
the right arrow together, Then the dog does not move horizontally.
**AC4.5** Given a round is running, When the player holds both `D` and the
right arrow, Then the dog moves right at its normal maximum speed, not faster.

### FR5 — Fetching and returning home

The fetch is the core loop: reach the stick, carry it, bring it home. `[Q1]`

- **FR5.1** The dog picks the stick up automatically when it reaches it, and
  only once the stick has come to rest; no key press is needed. A stick still
  in flight cannot be picked up and passes over the dog. `[assumption]`
- **FR5.2** While carrying the stick, the dog's appearance shows it is carrying
  something, and the home position is marked on the field. `[assumption]`
- **FR5.3** A fetch completes when the dog carrying the stick reaches the home
  position, where the handler stands. `[Q1]` `[Q9]`
- **FR5.4** A fetch that cannot complete — because the timer ran out or the
  round was abandoned — is not scored and is not retried. `[assumption]`
- **FR5.5** The dog cannot pick up a stick it is already carrying, and cannot
  carry more than one stick. `[assumption]`
- **FR5.6** A stick that comes to rest on the home position is picked up and
  completed in the ordinary way: the dog must still reach it, and the fetch
  completes on the same contact. It scores a normal fetch point plus any
  hazards avoided. `[assumption]`

**AC5.1** Given the stick is at rest and the dog is not carrying anything, When
the dog reaches the stick, Then the dog is carrying the stick and the stick is
no longer on the ground.
**AC5.2** Given the dog is carrying the stick, When the dog reaches home, Then
the fetch is recorded as complete, the score increases, and a new countdown
begins.
**AC5.3** Given the dog is carrying the stick, When the dog passes back over
the spot where it picked the stick up, Then nothing is picked up and the dog is
still carrying exactly one stick.
**AC5.4** Given the stick is in flight and its path crosses the dog, When they
overlap, Then the dog does not pick it up and the stick continues to its
resting position.

### FR6 — Obstacles and distractions

The field holds static obstacles and moving distractions. `[Q5]`

- **FR6.1** The field holds static obstacles the dog must go around: the dog
  cannot pass through one. `[Q5]`
- **FR6.2** The field holds moving distractions. While the dog is within a
  distraction's range, part of the dog's movement is diverted toward that
  distraction. `[Q5]` `[Q10]`
- **FR6.3** Colliding with a static obstacle stops the dog's movement in the
  blocked direction and marks that obstacle as **not avoided** for the current
  fetch. `[Q10]`
- **FR6.4** A distraction is marked **not avoided** for the current fetch
  whenever the dog and that distraction's range overlap, whichever of the two
  moved. A distraction that drifts onto a stationary dog counts the same as a
  dog that runs into one: the distraction moves slowly enough (OQ2) that
  stepping clear is the player's job. `[Q10]` `[assumption]`
- **FR6.5** Neither an obstacle nor a distraction makes the dog drop the stick
  or ends the round. They cost points, not progress. `[assumption]`
- **FR6.6** A distraction is a generic entity, not a cat. Cats are the same
  kind of entity with different art and are explicitly out of scope for v1.
  `[Q5]` `[desc]`
- **FR6.7** At the start of a round the field holds the dog at the home
  position, the machine at a fixed position on the opposite side, 2 static
  obstacles and 1 distraction, none of which overlaps the dog, the home
  position or the machine, and none of which places the dog inside a
  distraction's range. `[Q5]` `[assumption]`

**AC6.1** Given a static obstacle lies directly between the dog and the stick,
When the player steers straight at it, Then the dog stops against it and does
not pass through.
**AC6.2** Given the dog enters a distraction's range, When the player keeps
holding a movement key, Then the dog's path bends toward the distraction while
it remains in range, and straightens once it leaves.
**AC6.3** Given the dog collided with an obstacle during a fetch, When the
fetch completes, Then that obstacle scores nothing for that fetch while every
obstacle avoided still scores.
**AC6.4** Given the dog is stationary and outside every distraction's range,
When a distraction moves so that its range covers the dog, Then that
distraction is marked not avoided for the current fetch.
**AC6.5** Given a round has just started, When the field is inspected, Then the
dog is at home, outside every distraction's range, and no hazard overlaps the
dog, home or the machine.

### FR7 — Scoring

Two kinds of point: the fetch, and the clean handling. `[Q1]` `[Q10]`

- **FR7.1** A completed fetch scores 1 point. `[Q1]`
- **FR7.2** Each hazard — obstacle or distraction — that was on the field for
  the whole of a fetch scores 1 further point if it was avoided for the whole
  of that fetch: not collided with, and not overlapped by range. `[Q1]` `[Q10]`
- **FR7.3** Avoidance is judged per fetch and resets at the start of each
  countdown. A hazard hit during one fetch can be avoided and scored in the
  next. `[Q10]` `[assumption]`
- **FR7.4** Points are awarded when the fetch completes, not progressively
  during it. `[assumption]`
- **FR7.5** The current score is shown on screen throughout a round, and the
  final score is shown on the game-over screen. `[desc]`
- **FR7.6** The score never decreases. There is no penalty score. `[assumption]`
- **FR7.7** A hazard that appears part-way through a fetch (FR8) scores nothing
  for that fetch, whether or not it was touched: a hazard that was not there
  when the fetch began could not have been planned around. It becomes eligible
  at the next countdown. `[assumption]`
- **FR7.8** If a fetch completes in the same simulation frame as the timer
  reaching zero, the fetch is scored first and the round then ends. Completion
  is evaluated before the clock. `[assumption]`

**AC7.1** Given a field with 3 obstacles and 1 distraction, all present since
the countdown, When the dog completes a fetch having touched none of them, Then
the score increases by 5 (1 fetch + 4 avoided).
**AC7.2** Given the same field, When the dog completes a fetch having collided
with 1 obstacle, Then the score increases by 4.
**AC7.3** Given the dog collided with an obstacle in the previous fetch, When
the next countdown begins, Then every hazard is eligible to be scored again.
**AC7.4** Given a fetch is in progress on a field of 3 hazards, When a fourth
hazard appears and the dog then completes the fetch untouched, Then the score
increases by 4, not 5.
**AC7.5** Given the dog reaches home in the same frame the timer reaches zero,
When that frame is processed, Then the fetch scores and the round then ends
with that score as final.

### FR8 — Difficulty progression

The field gets busier as the round goes on. `[Q2]`

- **FR8.1** The field starts with 3 hazards (FR6.7) and gains one further
  hazard every 15 seconds of elapsed round time — at 15, 30, 45, 60 and 75
  seconds — reaching the maximum of 8 hazards at 75 seconds of a 90-second
  round. The maximum counts the 3 the round started with. `[Q2]` `[assumption]`
- **FR8.2** A new hazard never appears on top of the dog, the stick, the home
  position or the machine, never inside an existing hazard, and never leaves
  the stick or the home position without an obstacle-free path between them.
  `[assumption]`
- **FR8.3** Because avoidance scores per hazard (FR7.2), a busier field raises
  both the risk and the maximum score available per fetch. `[Q1]` `[Q2]`
- **FR8.4** Hazards added during a round persist until the round ends. `[assumption]`
- **FR8.5** Each added hazard is a static obstacle, except every third one,
  which is a distraction. Over the five additions in a round that gives 6
  obstacles and 2 distractions at the maximum. `[Q5]` `[assumption]`

**AC8.1** Given a round has just started, When the player looks at the field,
Then exactly 2 static obstacles and 1 distraction are present.
**AC8.2** Given a round has been running for 15 seconds, When the next hazard
appears, Then it is placed clear of the dog, the stick, home and the machine,
and a clear path from home to the stick still exists.
**AC8.3** Given a round has been running for 75 seconds, When the field is
inspected, Then it holds exactly 8 hazards — 6 obstacles and 2 distractions —
and When a further 15 seconds pass, Then no ninth hazard appears.
**AC8.4** Given the round clock is advanced to 45 seconds through the injected
clock the tests use, When the field is inspected, Then the third added hazard
is a distraction.

### FR9 — Rendering and art

Pixel art, drawn in code, in separately workable layers. `[Q6]` `[Q11]`

- **FR9.1** Every sprite is defined as a pixel grid in code — an array of
  colour indexes — and drawn to the canvas pixel by pixel. The game loads no
  image files. `[Q11]`
- **FR9.2** Field, obstacles and dog are separate modules that can each be
  edited without touching the other two or the game rules. `[Q6]`
- **FR9.3** Rendering reads game state and never changes it. All drawing lives
  behind one interface, so the rules can run with no canvas at all. `[practices]`
- **FR9.4** The art style is pixel art: a palette of at most 16 colours,
  integer pixel scaling, and no smoothing or anti-aliasing on scale-up. `[Q6]`
- **FR9.5** The canvas has a fixed logical resolution of 320x240 and is scaled
  to fit the window by whole-number factors only, so pixels stay square and
  sharp. `[Q6]` `[assumption]`
- **FR9.6** The minimum supported window is 640x480 CSS pixels, which is the
  2x scale. Below it the game shows a message naming the minimum rather than
  scaling below 2x or clipping the field. `[assumption]`

**AC9.1** Given the game is running, When the network requests are inspected,
Then no image file and no audio file has been requested.
**AC9.2** Given the dog's sprite module is edited, When the game is run, Then
the dog looks different and nothing about the field, obstacles, scoring or
timing changes.
**AC9.3** Given the window is 1280x960, When the canvas rescales, Then it is
drawn at exactly 4x with square, unsmoothed pixels.
**AC9.4** Given the window is 500x400, When the game is displayed, Then a
message names the 640x480 minimum and the field is not drawn below 2x.

### FR10 — Audio

A chiptune loop and three short cues. `[Q12]`

- **FR10.1** A looping background track plays during a round. It is at least 20
  seconds long and uses only square, triangle and noise waveforms on at most 4
  simultaneous voices — the mechanical constraints that make it a chiptune.
  "In the style of early Game Boy music" is the intent, not a pass/fail
  criterion. `[Q12]`
- **FR10.2** Short cues play on a completed fetch, on a collision with an
  obstacle or distraction, and on each countdown step. `[Q12]`
- **FR10.3** Mute is toggled with `M` from any screen, including during a
  round, and its state persists for the session. `[Q12]` `[FR1.5]` `[assumption]`
- **FR10.4** Audio is generated at runtime with the Web Audio API, not loaded
  from audio files, so that the repository carries no binary assets and audio
  stays diffable and editable in the same way as the sprites. `[Q11]` `[Q12]`
  `[assumption]`
- **FR10.5** Audio starts only after the player's first interaction (choosing
  **Play**), because browsers block audio before one. The game is fully
  playable with audio blocked or muted. `[assumption]`
- **FR10.6** The exact music is not specified here. The track is a placeholder
  to be replaced after discussion (OQ1). `[Q12]`

**AC10.1** Given the player chooses **Play**, When the round begins, Then the
background loop is playing, and When it reaches its loop point, Then the next
iteration begins within 20 milliseconds of the previous one ending.
**AC10.2** Given audio is muted, When the dog completes a fetch and collides
with an obstacle, Then no sound plays and the score and play are unaffected.
**AC10.3** Given the browser blocks audio entirely, When a round is played
start to finish, Then no error reaches the player and the game plays normally.

### FR11 — Interruptions and timing safety

What happens when the player's attention, or the browser's, goes elsewhere.
`[assumption]`

- **FR11.1** When the tab or window loses focus or becomes hidden during a
  round, the round pauses: the timer stops, nothing on the field moves, and a
  paused indicator is shown.
- **FR11.2** A paused round resumes only on an explicit key press, and the
  timer resumes from the value it stopped at. Regaining focus alone does not
  resume play, so the player is never thrown back into a running round.
- **FR11.3** All held-key state is cleared on focus loss and on every change of
  screen, so the dog never keeps moving on its own after the player returns.
- **FR11.4** The simulation time step is capped at 50 milliseconds per frame. A
  longer gap between frames is processed as 50 milliseconds, so movement and
  collisions are never skipped over; the round clock advances by the same
  capped amount.

**AC11.1** Given a round is running with 60 seconds left, When the tab is
hidden for 10 seconds and then shown again, Then the timer still reads 60
seconds and the round is paused.
**AC11.2** Given a round is paused after focus loss, When focus returns and no
key is pressed, Then nothing moves and the timer does not advance; When a key
is then pressed, Then play resumes.
**AC11.3** Given the player holds the right arrow and the window loses focus,
When focus returns, Then the dog is stationary until a movement key is pressed
again.
**AC11.4** Given 400 milliseconds elapse between two frames, When the later
frame is processed, Then the simulation advances by 50 milliseconds and no
collision between the two positions is missed.

---

## Non-Functional Requirements

- **NFR1 — Browsers.** The game runs correctly in the current release versions
  of desktop Chrome, Edge and Firefox. Mobile browsers and touch input are not
  supported. `[desc]` `[practices]`
- **NFR2 — Frame rate.** The game sustains at least 50 frames per second with
  the maximum of 8 hazards on the field (FR8.1, reached at 75 seconds), on a
  reference machine of a 4-core x86 laptop CPU of 2020 or later with integrated
  graphics at 1920x1080, measured over a full 90-second round. `[assumption]`
- **NFR3 — Input latency.** A movement key press changes the dog's direction
  within one rendered frame, so no input is dropped or queued. `[assumption]`
- **NFR4 — How it runs.** The game is served from the project folder by one
  local command — `node server.js`, a dependency-free static file server
  committed to this repository — and opened at the printed address. There is no
  build step, no bundler and no package install. Opening `index.html` directly
  from the filesystem is **not** supported: Chrome, Edge and Firefox all block
  ES module scripts loaded over `file://`, so a multi-module game will not
  start that way. The affirmed project rule allows either route; this names the
  one that works. `[desc]` `[practices]` `[Q8]`
- **NFR5 — No network and no storage.** Beyond loading its own files, the game
  makes no network request and writes nothing to disk or browser storage. There
  is no backend, no account and no saved progress. `[desc]` `[practices]`
- **NFR6 — Testability.** All game rules — scoring, avoidance, timing,
  movement, collision, hazard placement — live in modules that import no DOM
  and no canvas API, and are covered by tests runnable with one local command
  in a plain Node process. Time enters those modules as an injected value, so
  the timer, the countdown and the hazard cadence are testable without waiting.
  `[practices]`
- **NFR7 — Cost.** Every dependency, tool and hosting option used is free. No
  paid service, no account beyond the existing GitHub one. `[desc]` `[practices]`
- **NFR8 — Publishable.** The deliverable is plain static files that could be
  served by GitHub Pages without being rewritten. Publishing is not part of v1.
  `[practices]`
- **NFR9 — Extendability.** Adding a new hazard type (a cat, say) means adding
  a sprite module and a behaviour entry, with no change to scoring, timing or
  the game loop. `[Q5]` `[Q6]`
- **NFR10 — Keyboard sufficiency.** Every action needed to play a full round —
  start, play, pause, resume, abandon, restart, mute — is reachable from the
  keyboard alone, and no status is conveyed by colour alone. `[Q7]` `[assumption]`

---

## Constraints

- **C1** Static site: no backend, no server-side component, no database. The
  local file server of NFR4 serves files and does nothing else. `[desc]`
  `[practices]`
- **C2** No accounts, sign-in or authentication of any kind. `[desc]` `[practices]`
- **C3** Desktop browsers only; the keyboard drives play and the mouse is used
  in menus only; no touch. `[desc]` `[Q7]` `[practices]`
- **C4** Plain HTML, CSS and vanilla JavaScript ES modules on a `<canvas>`,
  with the Node built-in test runner. No bundler, no framework, no game library.
  `[Q8]`
- **C5** No image files and no audio files: sprites are pixel grids in code,
  audio is synthesised at runtime. `[Q11]` `[Q12]`
- **C6** Tests are written before the code they cover, and both are committed
  to this repository. `[practices]`
- **C7** Every change reaches `main` through an approved pull request, with
  lint and tests green in CI. `[practices]`
- **C8** Prettier and ESLint are configured at the repository root and run both
  locally and in CI. `[practices]`

---

## Assumptions

These are the assumptions worth tracking: a number to tune, a scope boundary,
or a behaviour with a real alternative. Each is settled so the work can
proceed, and each is correctable. Requirements tagged `[assumption]` without a
row here are mechanical details with no meaningful alternative.

| # | Assumption | Why |
|---|---|---|
| A1 | The round is 90 seconds. | `[Q3]` chose a fixed timer but no length. Long enough for several fetches across five escalations, short enough to replay freely. |
| A2 | The field starts with 3 hazards and adds one every 15 seconds to a maximum of 8, counting the first 3. | `[Q2]` chose "the field gets busier" without numbers. 15 seconds gives five escalations inside a 90-second round and makes the cap of 8 reachable at 75 seconds. |
| A3 | Every third added hazard is a distraction; the rest are obstacles. | `[Q5]` asked for both kinds without a ratio. This ends a full round at 6 obstacles and 2 distractions. |
| A4 | Pickup is automatic on contact with a resting stick; there is no pickup key. | `[Q7]` chose keyboard-only movement with no special action, so a pickup key would be the only other binding. |
| A5 | `Space` stays unbound during play. | `[Q10]` scores avoidance rather than a timed action, so the dash or focus move has no scoring role in v1. Reserved for later. |
| A6 | Hazards cost points but never end the round or make the dog drop the stick. | `[Q3]` makes the timer the only end condition; a drop or a loss would add a second one that was not chosen. |
| A7 | A hazard appearing mid-fetch scores nothing for that fetch. | The player could not have planned around something that was not there; scoring it either way would reward or punish luck. |
| A8 | A fetch completing in the same frame as the timer expiring is scored. | A deterministic tie-break is needed either way; this one favours the player and is simple to test. |
| A9 | A distraction counts as entered whichever of the two moved. | The alternative — only the dog's own movement counts — needs velocity bookkeeping and lets a player park inside a distraction's path for free. |
| A10 | Audio is synthesised with the Web Audio API rather than shipped as files. | Keeps the repository free of binary assets, matching the pixel-grids-in-code choice at `[Q11]`. |
| A11 | A round pauses on focus loss and resumes only on a key press. | The alternative — a wall-clock timer that runs while the tab is hidden — silently eats the player's round. |
| A12 | The canvas is 320x240 logical pixels, scaled by whole numbers, with a 640x480 minimum window. | Pixel art looks wrong at fractional scale; a stated minimum is testable where "it should fit" is not. |
| A13 | The mute state lasts for the session only and is not saved. | NFR5 forbids browser storage; `[desc]` puts saved progress out of scope. |
| A14 | `Escape` abandons a round without a confirmation. | Nothing is lost but an in-progress score in a game with no saved progress; a confirmation step would cost more than it protects. |

---

## Out of Scope for v1

- Multiplayer, accounts, online leaderboards, multiple levels, saved progress.
  `[desc]`
- The cats, and any named distractor. v1 ships generic distractions; the cats
  are a later piece of work on the same seam. `[Q5]` `[desc]`
- A second dog, and any choice of which dog fetches. `[Q4]`
- Any player input into the throw — aiming or powering the machine. `[Q9]`
- A dash or focus action, and any stamina or tiring model for the dog. `[Q2]`
  `[Q7]` `[Q10]`
- Mouse control during play. The mouse works in menus only. `[Q7]`
- Opening the game by double-clicking `index.html`. The local command of NFR4
  is the supported route.
- Mobile browsers, touch, and responsive layout below 640x480. `[desc]`
- Publishing to GitHub Pages, and making this repository public. `[practices]`
- Hand-drawn or imported art assets, sprite sheets and image files. `[Q11]`
- A finished soundtrack. v1 ships a placeholder loop and three cues. `[Q12]`
- Automated browser-driving and visual regression tests; rendering and feel are
  checked by hand in Chrome, Edge and Firefox. `[practices]`

---

## Open Questions

Left for later stages, with nothing blocked on them now.

- **OQ1** The actual music. `[Q12]` deferred the specific track; FR10.6 ships a
  placeholder. To be settled before the game is called finished.
- **OQ2** Field dimensions in game units, dog speed, distraction pull strength,
  distraction range and distraction movement speed are numbers that need
  playtesting rather than a decision here. Domain Design should name them as
  tunable constants in one place.
- **OQ3** How a distraction moves — a fixed patrol, a wander, or drawn toward
  the dog. FR6.2 and FR6.4 fix only its effect and its scoring.
- **OQ4** Whether the paused indicator of FR11.1 is a full overlay or a corner
  marker. FR11 fixes the behaviour, not the presentation.
