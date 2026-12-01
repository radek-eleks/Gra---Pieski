# Pieski — Unit / Story Map

One row per story from `../user-stories/stories.md`. Every story names the
Unit that implements it; every Unit named on a row traces all of that row's
acceptance criteria in its Functional Design.

## The map

| Story | Unit | Directory | Reached through |
|---|---|---|---|
| US1.1 Start a round from the menu | U3 | u3-round-and-screens | the start menu |
| US1.2 Learn how to play | U3 | u3-round-and-screens | the how-to-play screen |
| US1.3 Drive every menu from the keyboard | U3 | u3-round-and-screens | every menu screen |
| US2.1 Play against a clock | U3 | u3-round-and-screens | the playing screen |
| US2.2 See how the round ended | U3 | u3-round-and-screens | the game-over screen |
| US2.3 Start again without reloading | U3 | u3-round-and-screens | the game-over screen |
| US2.4 Walk away from a round | U3 | u3-round-and-screens | the playing screen |
| US3.1 Get a stick thrown for me | U2 | u2-first-fetch | the playing screen |
| US3.2 Get the next stick automatically | U2 | u2-first-fetch | the playing screen |
| US4.1 Steer the dog | U2 | u2-first-fetch | the playing screen |
| US4.2 Not fight the controls | U3 | u3-round-and-screens | the playing screen |
| US5.1 Pick the stick up by reaching it | U2 | u2-first-fetch | the playing screen |
| US5.2 Bring it home | U2 | u2-first-fetch | the playing screen |
| US6.1 Navigate around things in the way | U4 | u4-hazards-and-scoring | the playing screen |
| US6.2 Resist something pulling the dog off course | U4 | u4-hazards-and-scoring | the playing screen |
| US6.3 Start each round on a fair field | U4 | u4-hazards-and-scoring | the playing screen |
| US7.1 Score a point for each fetch | U2 | u2-first-fetch | the status bar |
| US7.2 Be rewarded for a clean run | U4 | u4-hazards-and-scoring | the status bar |
| US7.3 Get a clean slate each fetch | U4 | u4-hazards-and-scoring | the status bar |
| US7.4 Not lose a fetch to a tie | U4 | u4-hazards-and-scoring | the status bar |
| US8.1 Face a field that fills up | U4 | u4-hazards-and-scoring | the playing screen |
| US8.2 Never be given an impossible field | U4 | u4-hazards-and-scoring | the playing screen |
| US9.1 See the game | U2 | u2-first-fetch | the playing screen |
| US9.2 Look like a pixel game | U5 | u5-art-and-audio | every screen |
| US10.1 Hear the game | U5 | u5-art-and-audio | the playing screen |
| US10.2 Turn the sound off | U5 | u5-art-and-audio | the `M` key, on any screen |
| US11.1 Not lose a round to a distraction off-screen | U3 | u3-round-and-screens | the paused screen |
| US11.2 Come back to a dog that is standing still | U3 | u3-round-and-screens | the playing screen |
| US12.1 Change the art without reading the rules | U5 | u5-art-and-audio | `interface` |
| US12.2 Test the rules without a browser | U1 | u1-foundations | `interface` |
| US12.3 Add a new hazard without rewriting the game | U4 | u4-hazards-and-scoring | `interface` |
| US12.4 Find the numbers in one place | U4 | u4-hazards-and-scoring | `interface` |
| US12.5 Run the game with one command | U1 | u1-foundations | `interface` |

33 rows, 33 stories, every one assigned to exactly one Unit.

## Stories that span units

None. Every story is implemented by a single Unit.

That is a consequence of the cut: Units were drawn by playable increment (Q2),
and the stories were already written so that each describes one thing a player
or the maintainer can do. Where a story's *component* is touched by more than
one Unit — `Renderer` and `MotionSystem` both grow across U2, U3, U4 and U5 —
the story itself still belongs to the Unit that makes its acceptance criteria
pass. `unit-of-work-dependency.md` names those seams.

## Reading the "Reached through" column

Five rows read `interface`. All five serve the **Maintainer** persona rather
than the Player, and their caller is a developer at a terminal or an editor
rather than someone looking at the game:

- **US12.2** — reached by running the documented test command.
- **US12.5** — reached by running the documented server command and opening
  the printed address.
- **US12.1** — reached by editing a sprite module and re-running the game.
- **US12.3** — reached by adding a record to `HazardCatalog`.
- **US12.4** — reached by editing one constant in `Constants`.

None of them needs a screen, and none is reached through the game. The other
28 rows name the screen or control the Player reaches the story through, and
every one of those screens is built by a Unit named in the screen table below.

## Screens, controls and commands

Every screen in `../refined-mockups/mockups.md` belongs to a Unit whose
responsibilities in `unit-of-work.md` say it builds it:

| Screen | Unit |
|---|---|
| Screen 1 — Start menu | U3 |
| Screen 2 — How to play | U3 |
| Screen 3a — Countdown | U2 |
| Screen 3b — Chasing | U2 |
| Screen 3c — Carrying | U2 |
| Screen 3d — Pulled by a distraction | U4 |
| Screen 3e — Paused | U3 |
| Screen 4 — Game over | U3 |
| Screen 5 — Viewport too small | U3 |
| Screen 6 — First paint, and the canvas fallback | U1 |
| Screen 6 — `SOUND OFF` while audio is blocked | U3 builds the indicator, U5 makes it mean something |

| Control or command | Unit |
|---|---|
| Arrow keys and WASD — move the dog | U2 |
| `Enter` — choose a menu item | U3 |
| `Escape` — go back, abandon a round | U3 |
| `M` — toggle mute | U3 builds the toggle, U5 makes it silence something |
| Mouse hover and click in menus | U3 |
| `F11` hint at 1x scale | U3 |
| The documented test command | U1 |
| The documented server command | U1 |

Two rows name two Units, and in both cases the split is deliberate and stated:
U3 builds the control and the indicator as part of the screens it owns, and U5
connects it to sound that does not exist until then. Each Unit traces only the
acceptance criteria it makes pass — U3 traces AC10.2.1's state change, U5
traces the silence.

## Implementation order within each unit

Test-first throughout, in the layer order the affirmed Testing Posture names:
game state and scoring, then input and throw handling, then render and
game-loop wiring.

- **U1** — the test runner first, because nothing else in the project can be
  built test-first until it exists; then Prettier and ESLint; then the server
  and entry page; then the CI workflow that runs all of it.
- **U2** — `World` and `Constants`; then `Simulation`'s accumulator; then
  `RoundSystem`'s countdown and throw; then `MotionSystem`'s movement, pickup
  and completion; then `ScoringSystem`'s fetch point; then `InputAdapter`;
  then `Renderer` and the `Shell` loop last, because they are the only parts
  that cannot be driven from a test.
- **U3** — `RoundSystem`'s clock and expiry; then `ScreenSystem`'s phase
  machine and menu navigation; then `InputAdapter`'s host facts and held-key
  clearing; then the five new `Renderer` branches.
- **U4** — `HazardCatalog` as data; then `Geometry`'s clearance and
  reachability; then `HazardSystem`'s placement and cadence; then
  `MotionSystem`'s collision and pull; then `ScoringSystem`'s avoidance
  points; then `Constants` consolidated last, once every number has been met.
- **U5** — the palette and dim palette; then the sprite modules, one layer at
  a time; then `Renderer`'s dim and scaling branches; then `Audio`.

## Coverage verification

- **Every story assigned**: 33 of 33, each to exactly one Unit.
- **Every Unit has rows**: U1 has 2, U2 has 7, U3 has 10, U4 has 10, U5 has 4.
- **Every screen assigned**: all eleven rows of the screen table name a Unit.
- **Every control assigned**: all eight rows of the control table name a Unit.
- **No story deferred**: no row carries `none`, so no row needs a `Deferred`
  entry in `traceability.json`.
