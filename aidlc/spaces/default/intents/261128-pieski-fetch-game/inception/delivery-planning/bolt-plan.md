# Pieski — Bolt Plan

Five **Bolts** — a Bolt being one build pass over a piece of the work that ends
in something that runs and in one pull request the repository owner approves.
One Bolt per Unit of Work, which is what the owner chose; the Unit boundaries in
`../units-generation/unit-of-work.md` were already cut as playable increments,
so the mapping is one to one.

They run **strictly in order**, because
`../units-generation/unit-of-work-dependency.md` is a chain in which each Unit
depends on exactly the one before it. Nothing here can be built in parallel and
nothing can be brought forward.

| Bolt | Unit | Kind | Size | Lands |
|---|---|---|---|---|
| B1 | U1 Foundations | packaging | S | a repository that checks itself |
| B2 | U2 First fetch | ui | L | **the walking skeleton — stop for approval** |
| B3 | U3 Round and screens | ui | L | a complete round, menu to game over |
| B4 | U4 Hazards and scoring | ui | XL | the game's actual difficulty |
| B5 | U5 Art and audio | ui | M | the game looking and sounding finished |

The **walking skeleton** is Alistair Cockburn's term for the thinnest slice that
runs end to end through every part the architecture depends on. B2 is it, and
nothing past B2 is built until the owner has played it and approved. That stop
is the team's affirmed practice, chosen deliberately over the `classic` scope's
default of no skeleton ceremony.

---

## B1 — Foundations

**Unit**: U1 `u1-foundations` · **Walking skeleton**: no

**What it bundles.** The whole of U1: the Node built-in test runner wired to one
command, Prettier and ESLint at the repository root, the GitHub Actions workflow
that runs lint and tests on every pull request and on pushes to `main`, the
dependency-free `node server.js` static server, the HTML entry page with its
`lang`, title and `<canvas>` fallback, and the part of `Shell` that sizes the
canvas from the viewport in physical pixels.

**Definition of done.**

- All four commands of contract C1 run: `npm test`, `node server.js`,
  `npm run lint`, `npm run format`.
- A pull request against `main` shows CI green, and a deliberately failing test
  shows CI red — so the gate is known to be real, not merely configured.
- `node server.js` prints its address; opening it serves `index.html`.
- Running the game needs no package install; only lint and format are dev
  dependencies (NFR4).
- The scale function of contract C10 passes a test driven by every row of the
  viewport-to-scale table in `../refined-mockups/mockups.md`.
- Merged into `main` through a pull request the owner approved.

**What shipping it proves.** That the entire toolchain holds together with **no
build step** — that a plain Node test process (NFR6), a bundler-free `src/` the
browser loads directly (constraint C4), and a zero-dependency static server
(NFR4) are genuinely compatible rather than three constraints that collide once
assembled. If vanilla-JS-with-no-build is going to fail, it fails here, before
any game code is written on top of it.

**Expected demo.** `npm test` passes; `node server.js` prints an address;
that address opens the entry page; a pull request shows a green check.

---

## B2 — First fetch · walking skeleton

**Unit**: U2 `u2-first-fetch` · **Walking skeleton**: **yes**

**What it bundles.** The whole of U2: `World`, `Simulation`'s fixed-step
accumulator and the five-slot system order, `RoundSystem` as far as the
countdown–throw–fetch cycle, `MotionSystem` as far as movement, pickup and
completion, `ScoringSystem` as far as the fetch point, `InputAdapter`,
`Renderer`'s playing branch, `Sprites` with placeholder grids and digit glyphs,
the first entries of `Constants`, and `Geometry`'s clamp and sweep.

**Which parts of the architecture it proves out.** Every one that matters: the
immutable world and pure step function (ADR-002), the fixed 1/60s accumulator
(ADR-003), the ordered five-system pass, the seeded generator (ADR-006), the
event outbox (ADR-007), the renderer reading state with no draw list (ADR-005),
and the rules/edge split that lets the game be tested without a browser. After
B2 there is no architectural question left unanswered — only more rules to add.

**Definition of done.**

- The owner's recorded pass criterion: opening the entry page in a desktop
  browser and completing one throw–fetch cycle increases the displayed score by
  **exactly 1**, and leaves the game in a state where a second throw can be
  made.
- The countdown runs from 3; the thrower machine launches the stick; the dog is
  steered with the keyboard; the stick is picked up by reaching it and carried
  home.
- The contract C2 shape-conformance test exists and passes — the test that makes
  "additive only" enforceable at all, and the one thing B2 must not ship
  without.
- The contract C3 test asserting the five systems run in the named order passes.
- Every behaviour was written test-first, per the affirmed posture.
- Merged into `main` through a pull request the owner approved.

**What shipping it proves.** That the design produces a game that behaves like
one. Specifically: that a fetch scores once and not every frame (the bug the
domain-design review found twice), and that the whole loop is reachable from a
browser with no build step in the way.

**Expected demo.** The owner opens the page in Chrome, waits out the countdown,
steers the dog to the stick, carries it home, and watches the score go 0 → 1 —
then does it again.

> **This is the stop.** Nothing in B3, B4 or B5 begins until the owner has
> played this and approved it. It is their affirmed practice, and it is the only
> gate in Construction that exists because they asked for it rather than because
> the framework provides one.

---

## B3 — Round and screens

**Unit**: U3 `u3-round-and-screens` · **Walking skeleton**: no

**What it bundles.** The whole of U3: the 90-second clock and its expiry, the
game-over screen, restart without reloading, abandoning a round, the start menu
and how-to-play screen, keyboard and mouse menu navigation, pausing on focus
loss with resume, and the held-key clearing that stops the dog running on its
own.

**Definition of done.**

- A round runs from the start menu to game over and back to a second round,
  without reloading the page.
- The three step-boundary transitions behave as
  `../domain-design/components.md` specifies: a round starts in **one** step;
  the clock expiring takes effect **one step late**, so a fetch landing on the
  step the clock runs out still scores (FR7.8); and **Play again** starts a
  second round, which only works because the reset branch is checked before the
  expiry branch.
- Switching tabs mid-round pauses it, and coming back resumes in the same phase
  with the dog standing still.
- Below a 640x360 physical-pixel viewport the too-small message appears and the
  field is not drawn.
- Merged into `main` through a pull request the owner approved.

**What shipping it proves.** That the step-boundary reasoning survives
execution. Those three transitions are where the domain-design review found a
real bug four separate times — double-scoring, a second round that could never
start, an expiry that beat the restart — and reading prose was what kept missing
them. B3 is the first point at which they are run rather than argued about.

**Expected demo.** A full 90-second round: menu → play → the clock running out
with a fetch landing on the last second and still counting → game over → Play
again.

---

## B4 — Hazards and scoring

**Unit**: U4 `u4-hazards-and-scoring` · **Walking skeleton**: no

**What it bundles.** The whole of U4: static obstacles, moving distractions that
pull the dog off course, the per-fetch avoidance flags, the second kind of
point, the clean slate at each countdown, the cadence that fills the field over
a round, and the fairness rules that stop a placement trapping the player.

**This is the Bolt the owner named as the main risk**, and
`risk-and-sequencing-rationale.md` says what the plan does about it. The short
version: U4's internal order is inverted so the three pure scoring rules are
written first, before any hazard can be placed on a field.

**Definition of done.**

- Obstacles must be gone around; distractions pull the dog when it comes in
  range; a collision flashes the dog and raises a cue event.
- Both kinds of point: one for the fetch, one for a clean run past everything
  that was on the field when the fetch began.
- The three edge rules hold, each with its own test: the clean slate at every
  countdown (FR7.3); a hazard that appears part-way through a fetch is **not**
  eligible for an avoidance point (FR7.7); a fetch completing on the step the
  clock expires still scores (FR7.8).
- The field fills up over the round, and no placement ever makes the stick
  unreachable (FR8.2).
- The NFR9 test passes: a synthetic hazard record places, collides, is avoided
  and scores, with nothing special-cased by name.
- Merged into `main` through a pull request the owner approved.

**What shipping it proves.** That the data-driven hazard registry is the seam
it claims to be — that adding the cats later really is a record in
`HazardCatalog` and a sprite grid, with no change to scoring, timing or the
loop. That promise is the whole reason U4 was designed the way it was, and
until B4 ships it is an assertion.

**Expected demo.** A round where the field visibly fills up; one fetch run
cleanly past everything scoring 2; one run that clips an obstacle scoring 1.

---

## B5 — Art and audio

**Unit**: U5 `u5-art-and-audio` · **Walking skeleton**: no

**What it bundles.** The whole of U5: the Game Boy Color palette and its
pre-computed dim palette, real sprite grids for field, hazards, dog and stick as
separately editable modules, integer scaling with no smoothing, the chiptune
loop and the three cues, and mute.

**Definition of done.**

- The game looks like a pixel game: 15-colour palette, integer scaling, no
  smoothing, the paused screen dimmed.
- A chiptune loop plays, with cues for the countdown, a completed fetch and a
  collision. `M` mutes. Audio blocked by the browser shows `SOUND OFF` and
  nothing waits on it.
- No image files and no audio files in the repository (constraint C5): pixels
  are arrays in code, sound is synthesised.
- Merged into `main` through a pull request the owner approved.

**What shipping it proves.** That the art-and-rules separation is real. The
test is mechanical and worth stating as the demo: `git diff --stat` for this
pull request should show **no rule module changed** — no system, no `Geometry`,
no `Simulation`. That is exactly what US12.1 promises a maintainer, and B5 is
the first and only chance to check it.

**Expected demo.** The finished-looking game with sound, played for a round —
and the diff summary showing the change confined to the sprite modules,
`Audio`, and the renderer's dim and scaling branches.

**The soundtrack is not a blocker.** The owner chose a placeholder loop in B5,
with the real track a separate change afterwards. B5 ships complete either way.

---

## What is not in any Bolt

The `Won't Have` list from `../user-stories/stories.md` — the cats, a second
dog, player input into the throw, mouse control during play, saved progress,
publishing to GitHub Pages, automated browser tests. None of it is planned,
scheduled or part of a Definition of Done.

The three open contract questions from `../contract-design/contract-summary.md`
are each settled inside the Bolt that needs them: the sprite grid dimensions in
B2, `behaviourParams`' shape in B4, the collision event's payload in B5.

## Sources

- `../units-generation/unit-of-work.md`, `unit-of-work-dependency.md` and
  `unit-of-work-story-map.md` — the five Units, the chain, the stories and the
  implementation order inside each Unit.
- `../contract-design/contract-summary.md` — the twelve contracts whose tests
  appear in the Definitions of Done above, especially C1, C2, C3, C9 and C10.
- `../domain-design/components.md` and `decisions.md` — the step contract and
  the ADRs B2 proves out.
- `../requirements-analysis/requirements.md` — FR7.3, FR7.7, FR7.8, FR8.2,
  NFR4, NFR6, NFR9, constraints C4 and C5.
- `../refined-mockups/mockups.md` — the viewport-to-scale table B1's test is
  driven by.
- `../user-stories/stories.md` — the `Won't Have` list.
- `aidlc/spaces/default/memory/team.md` — the walking-skeleton pass criterion
  and the pull-request-per-change practice.
- The owner's answers at this stage: one Bolt per Unit; the hazard and scoring
  rules are the main worry; a placeholder soundtrack, replaced later.
