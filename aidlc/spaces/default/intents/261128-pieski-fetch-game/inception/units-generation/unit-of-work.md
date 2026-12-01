# Pieski — Units of Work

Five Units, cut by playable increment (Q2) at coarse granularity (Q1), with
repository tooling factored out ahead of the game (Q3) and no boundary drawn
for parallelism that the dependencies do not already require (Q4).

Pieski ships as one static site with no services, so a Unit boundary is not a
deployment boundary. What it decides is **how often there is something to try
and how big each pull request is**.

**What these Units are cut from.** The components each Unit builds come from
`../domain-design/components.md`; the behaviour each one must deliver comes
from `../requirements-analysis/requirements.md`, whose functional requirements
(FR1 to FR11) and non-functional requirements (NFR1 to NFR10) are named below
wherever a Unit's boundary or constraint follows from one. The stories each
Unit carries come from `../user-stories/stories.md` and are listed in full in
`unit-of-work-story-map.md`.

## Unit index

| Unit ID | Directory | Name | Kind | Stories | Complexity |
|---|---|---|---|---|---|
| U1 | `u1-foundations` | Foundations | `packaging` | 2 | S |
| U2 | `u2-first-fetch` | First fetch | `ui` | 7 | L |
| U3 | `u3-round-and-screens` | Round and screens | `ui` | 10 | L |
| U4 | `u4-hazards-and-scoring` | Hazards and scoring | `ui` | 10 | XL |
| U5 | `u5-art-and-audio` | Art and audio | `ui` | 4 | M |

33 stories, all assigned. Every Unit lands in the same repository and the same
page; `kind` says what the Unit *is*, which decides the design artifacts it
carries into Construction.

---

## U1 — Foundations

**Directory**: `u1-foundations` · **Kind**: `packaging` · **Complexity**: S

**What it owns.** The repository as a place work can land: the Node built-in
test runner wired to one command, Prettier and ESLint configured at the root
and each runnable as one command, the GitHub Actions workflow that runs lint
and tests on every pull request and on pushes to `main`, the dependency-free
static file server (`node server.js`) that prints its address, the HTML entry
page with its `lang`, title and `<canvas>` fallback content, and the part of
`Shell` that creates and sizes the canvas from the viewport in physical pixels.

**Stories**: US12.2 (tests run in plain Node), US12.5 (run the game with one
command).

**Screens it builds**: the `<canvas>` element's fallback content, which is what
shows when no 2D context is available (`mockups.md` Screen 6).

**Deployment model**: shared — every later Unit lands in what this one sets up.

**Why it comes first.** The owner chose a tooling Unit ahead of the slice (Q3).
It builds no game, so it does not compete with the affirmed walking-skeleton
practice: the first thing *played* and approved is still U2. What it buys is
that every pull request from U2 onwards lands in a repository that already
checks itself, which is what the affirmed CI practice asks for.

**Constraints**: NFR4 — the game is served by one local command and no package
install is needed to *run* it, so the server uses only the Node standard
library. Prettier and ESLint are development dependencies and may be installed;
the distinction is stated so the two are not confused. NFR6 requires the test
suite to run in a plain Node process, which is what the runner this Unit wires
up delivers. No bundler, no framework (C4).

---

## U2 — First fetch

**Directory**: `u2-first-fetch` · **Kind**: `ui` · **Complexity**: L

**What it owns.** The affirmed walking-skeleton slice: a countdown, a machine
that launches a stick, a dog steered with the keyboard, a pickup, a carry home,
and a visible score that goes up by exactly one. No hazards, no clock, no menu,
no sound, plainest pixels.

In component terms it builds `World` (entities, component tables, the
with-changes helpers, the seeded generator), `Simulation` (the fixed-step
accumulator and the system order), `RoundSystem` as far as the
countdown–throw–fetch cycle, `MotionSystem` as far as movement, pickup and
completion, `ScoringSystem` as far as the fetch point, `InputAdapter`,
`Renderer` for the playing screen, `Sprites` with placeholder grids, the first
entries of `Constants`, and the parts of `Geometry` that clamp and sweep.

**Stories**: US3.1 (machine throws), US3.2 (next stick), US4.1 (steer the dog),
US5.1 (pick up), US5.2 (bring it home), US7.1 (score a fetch), US9.1 (see the
game).

**Screens it builds**: `mockups.md` Screen 3a (countdown), 3b (chasing), 3c
(carrying). In this Unit the page starts a round on load, because the menu does
not exist yet; U3 replaces that stub.

**Deployment model**: embedded — it is the game, in the page U1 built.

**Why it is one Unit.** It is the owner's affirmed first slice, approved before
anything else is built, and the pass criterion is one completed throw–fetch
cycle raising the score by exactly 1.

**Constraints**: the slice has no end condition — it keeps offering sticks
until the page is closed, because FR2's clock belongs to U3. It delivers FR3
(the thrower machine), FR4.1 to FR4.3 (steering), FR5 (fetching and returning)
and FR7.1 with FR7.5 (the fetch point and its display); FR9.1 and FR9.3 hold
from the first frame, since sprites are pixel grids in code and the renderer
never writes state. Art is the plainest readable pixels; FR9.4 and FR9.5 are
the real art pass and belong to U5.

---

## U3 — Round and screens

**Directory**: `u3-round-and-screens` · **Kind**: `ui` · **Complexity**: L

**What it owns.** Turning a loop into a session: the 90-second clock and its
expiry, the game-over screen, restart without reloading, abandoning a round,
the start menu and the how-to-play screen, keyboard and mouse menu navigation,
pausing on focus loss with resume, and the held-key clearing that stops the dog
running on its own.

In component terms it builds `ScreenSystem` entirely, the clock and expiry
branches of `RoundSystem`, the host-fact and pointer-conversion parts of
`InputAdapter`, the menu, how-to-play, paused, game-over and too-small branches
of `Renderer`, and the pixel font in `Sprites`.

**Stories**: US1.1 (start a round), US1.2 (how to play), US1.3 (keyboard
menus), US2.1 (the clock), US2.2 (game over), US2.3 (restart), US2.4
(abandon), US4.2 (predictable keys), US11.1 (pause on focus loss), US11.2
(forget held keys).

**Screens it builds**: `mockups.md` Screen 1 (start menu), Screen 2 (how to
play), Screen 3e (paused), Screen 4 (game over), Screen 5 (viewport too small),
and the `SOUND OFF`-while-blocked rule of Screen 6. It also replaces U2's
start-on-load stub with a real menu entry.

**Deployment model**: embedded.

**Why it comes before hazards.** Difficulty is defined as hazards appearing on
the round clock (FR8.1), and the tie-break FR7.8 is about the clock. Both need
the round to exist first.

**Constraints**: it delivers FR1 (the start menu), FR2 (the round lifecycle),
FR4.4 to FR4.6 (keys outside play, opposite and duplicate keys), FR11
(interruptions) and FR9.6 (the minimum-viewport message), and it is where
NFR10's keyboard sufficiency becomes checkable, because every action a round
needs now exists. The status bar's `SOUND ON` / `SOUND OFF` indicator is built
here and reads `Settings`, but nothing makes a sound until U5.

---

## U4 — Hazards and scoring

**Directory**: `u4-hazards-and-scoring` · **Kind**: `ui` · **Complexity**: XL

**What it owns.** The game's actual difficulty: static obstacles the dog must
go around, moving distractions that pull it off course, the per-fetch avoidance
flags, the second kind of point, the clean slate at each countdown, the hazard
cadence that fills the field over a round, and the fairness rules that stop a
placement trapping the player.

In component terms it builds `HazardSystem` and `HazardCatalog` entirely, the
clearance and reachability parts of `Geometry`, the collision, pull, flash and
avoidance parts of `MotionSystem`, the avoidance-points and tie-break parts of
`ScoringSystem`, and consolidates every tunable number into `Constants`.

**Stories**: US6.1 (obstacles), US6.2 (distractions), US6.3 (fair start), US7.2
(clean-run points), US7.3 (clean slate), US7.4 (tie at zero), US8.1 (field
fills up), US8.2 (fair placement), US12.3 (new hazard types), US12.4 (tunables
in one place).

**Screens it builds**: `mockups.md` Screen 3d (pulled by a distraction),
including the two-pixel range ring and the collision flash.

**Deployment model**: embedded.

**Why it is the largest.** It carries the most interlocking rules — placement,
collision, avoidance state and two scoring paths — and the step-contract edge
cases from `../domain-design/components.md` that the review of that stage left
open. It is where the affirmed test-first ordering earns the most.

**Constraints**: it delivers FR6 (obstacles and distractions), FR7.2 to FR7.4
and FR7.6 to FR7.8 (the avoidance points, the per-fetch reset and both edge
rules) and FR8 (the difficulty cadence and its fairness rules). NFR9's promise
is the measure of success here — adding the cats later must be a
`HazardCatalog` record and a sprite, with no change to scoring, timing or the
loop. NFR2's frame-rate target first becomes measurable in this Unit, because
only now can eight hazards be on the field at once.

---

## U5 — Art and audio

**Directory**: `u5-art-and-audio` · **Kind**: `ui` · **Complexity**: M

**What it owns.** The pixel-art pass and the sound: the Game Boy Color palette
and its pre-computed dim palette, sprite grids for the field, hazards, dog and
stick split into separately editable modules, integer scaling with no
smoothing, the minimum-viewport message, the chiptune loop and the three cues,
and mute.

In component terms it finishes `Sprites` (palette, dim palette, the four sprite
modules, mouth anchors), builds `Audio` entirely, and adds the dim-palette and
scaling branches of `Renderer`.

**Stories**: US9.2 (look like a pixel game), US10.1 (hear the game), US10.2
(turn the sound off), US12.1 (change the art without reading the rules).

**Screens it builds**: no new screen — it re-dresses every screen U2 and U3
built, and adds the paused dim.

**Deployment model**: embedded.

**Why it is last.** The owner chose at Q4 of User Stories that art and audio
are work of their own, late. The audio cues also depend on the events the
earlier Units raise: the fetch cue needs U2, the collision cue needs U4, the
countdown cue needs U2.

**Constraints**: it delivers FR9.2, FR9.4 and FR9.5 (the separable sprite
modules, the palette and integer scaling) and FR10 (the loop, the three cues,
mute and the first-interaction rule). C5 holds throughout — no image files and
no audio files: sprites are colour-index arrays in code, sound is synthesised
through the Web Audio API, and NFR5's "no network request after load" is only
true because of it. The track is a placeholder to be replaced after discussion
(OQ1).

---

## What no Unit builds

Nothing. Every one of the 33 stories is assigned, and every screen, control and
command in `mockups.md` belongs to a Unit whose responsibilities name it.

The `Won't Have` list in `../user-stories/stories.md` — the cats, a second dog,
player input into the throw, mouse control during play, saved progress,
publishing, automated browser tests — is excluded by that document and needs no
Unit here.
