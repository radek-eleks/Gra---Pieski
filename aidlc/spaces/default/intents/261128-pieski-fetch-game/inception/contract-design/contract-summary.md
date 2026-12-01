# Pieski — Contract Summary

Twelve contracts across the four Unit edges. None of them is a network
contract, and none is written as OpenAPI or AsyncAPI, because Pieski has no
network boundary to describe: no backend, no API over a wire, no message
broker, no second process. Every Unit lands in the same repository, loads into
the same page and operates on the same `World` object.

What crosses the Unit boundaries instead is **shape**. U2 establishes the world
snapshot, the system signature and the event list; U3 and U4 extend them; U5
reads them. If U4 changes `Round` carelessly, U2's tests break. Those shapes
are the contracts, and they are written here as shared-schema specs.

## What this is cut from

- **The Units and their edges**: `../units-generation/unit-of-work.md` and
  `../units-generation/unit-of-work-dependency.md`, whose four-seam integration
  table named four of these boundaries before this stage formalised them.
- **The shapes themselves**: `../domain-design/components.md` — its entity
  ownership table, its step contract, and ADR-002 (immutable world), ADR-005
  (no draw list), ADR-006 (seeded RNG), ADR-007 (the events resource) and
  ADR-008 (spawn-time geometry copy) in `../domain-design/decisions.md`.
- **The constraints the contracts must respect**:
  `../requirements-analysis/requirements.md` — NFR4, NFR5, NFR6 (tests run in
  plain Node), NFR9 (a new hazard is a catalogue record and a sprite), FR7.5,
  FR9.2 (separately editable art), FR9.5, FR11, the FR12-class maintainer
  stories, and constraints C4 (vanilla JS, no build step) and C5 (no image or
  audio files) — C4 being why none of these shapes can be enforced by a
  compiler.
- **The scaling table and the canvas split**:
  `../refined-mockups/mockups.md` — 640x360 logical, a 640x40 status bar over a
  640x320 field, and the viewport-to-scale table C10 implements.

---

## The contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 Foundations | U2, U3, U4, U5 · External: the maintainer | Repository conventions (shared schema) | U1 |
| C2 | U2 First fetch | U3, U4, U5 | Shared model — the world snapshot | U2 |
| C3 | U2 First fetch | U3, U4 | Shared model — the system signature and the ordered pass | U2 |
| C4 | U2 First fetch | U3, U4 | Shared model — the input frame | U2 |
| C5 | U2 First fetch | U3, U4, U5 · External: the maintainer | Shared model — the constants module | U2 |
| C6 | U2 First fetch | U5 (U4 also appends) | Shared model — the event outbox | U2 |
| C7 | U2 First fetch | U3, U4, U5 | Registry — the renderer's screen branches | U2 |
| C8 | U2 First fetch | U5 · External: the maintainer | Shared model — the sprite registry and palette | U2, handed to U5 |
| C9 | U4 Hazards and scoring | U5 · External: the maintainer | Shared model — the hazard catalogue record | U4 |
| C10 | U1 Foundations | U2, U3, U5 | Shared model — the view metrics | U1 |
| C11 | U2 First fetch | U3, U4, U5 | Shared model — the driver call and the world builder | U2 |
| C12 | U2 First fetch | U4 | Shared model — the geometry function signatures | U2 |

**"External" here means the maintainer, not a network consumer.** The five
`interface` rows in `../units-generation/unit-of-work-story-map.md` — US12.1,
US12.2, US12.3, US12.4, US12.5 — are reached from a terminal or an editor
rather than through the game. They are the closest thing this project has to a
public API, and four contracts carry one: C1 the two documented commands
(US12.2, US12.5), C5 the tunables in one place (US12.4), C8 the art a
maintainer can change without reading the rules (US12.1), C9 adding a hazard
without rewriting the game (US12.3). Those four are therefore the contracts
whose *names and ergonomics* matter, not only their shapes.

---

### C1 — Repository conventions

U1 builds no game. What it provides to every later Unit is a repository that
already checks itself, and four commands that must not move afterwards.

```yaml
contract: repository-conventions
provider: u1-foundations
consumers: [u2-first-fetch, u3-round-and-screens, u4-hazards-and-scoring, u5-art-and-audio, maintainer]
mechanism: shared-schema
commands:
  test:   "npm test"          # Node built-in test runner, plain Node process (NFR6, US12.2)
  serve:  "node server.js"    # dependency-free static server, prints its address (NFR4, US12.5)
  lint:   "npm run lint"      # ESLint
  format: "npm run format"    # Prettier
layout:
  entry_page: index.html      # loads one ES module; carries lang, title, canvas fallback
  source_root: src/
  test_root:   test/          # *.test.js, discovered by the test command
ci:
  workflow: .github/workflows/ci.yml
  runs: [lint, test]
  on: [pull_request, "push:main"]
  blocking: true
guarantees:
  - Running the game needs no package install; only lint and format are dev dependencies.
  - No bundler and no build step, so src/ is what the browser loads (constraint C4).
pinned_by:
  - CI runs lint and test on every pull request, so those two commands are pinned.
  - A plain-Node test spawns server.js, reads the address it prints, fetches index.html
    and asserts a 200 with the canvas element in the body. That pins serve and the entry
    page without a browser (NFR6).
unpinned: the format command, and source_root / test_root beyond what the test command
  happens to discover. A CI workflow edited in the same pull request as package.json can
  move a command without any check noticing.
```

### C2 — The world snapshot

The single object every system reads and every system returns a new copy of
(ADR-002). Tables are keyed by entity id, or by a fixed name for the singletons.

```yaml
contract: world-snapshot
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring, u5-art-and-audio]
mechanism: shared-model
established_in_u2:
  entities:  { id, kind }
  position:  { entityId, x, y }
  velocity:  { entityId, dx, dy }
  facing:    { entityId, direction, runDistance, leaning }
  sprite:    { entityId, spriteId, variant }
  carry:     { entityId, carriedEntityId }
  round:     { phase, countdownStep, fetchCount, fetchJustCompleted }
  score:     { points }
  screen:    { screen }                 # fixed to "playing" in U2; see C7
  rng:       { seed, drawCount }        # the round stream: RoundSystem's draws only
  events:    { entries }                # see C6
added_by_u3:
  round:     [elapsedMs, remainingMs, expired, roundJustStarted]
  screen:    [selectedIndex, enterLatched, roundResetRequested]
  settings:  { muted, audioRunning }    # new table
added_by_u4:
  sprite:    [flashUntilMs, flashCooldownUntilMs]
  rng:       [hazardSeed, hazardDrawCount]    # the hazard stream; see below
  hazard:    { entityId, typeName, width, height, collisionKind, rangeRadius,
               behaviour, behaviourParams, spawnX, spawnY, spawnedAtMs }   # new table
  avoidance: { entityId, avoidedThisFetch, eligibleThisFetch }             # new table
added_by_u5: []
ownership: per field and per entity, exactly as ../domain-design/components.md states.
```

**One random stream per drawing system.** `../domain-design/components.md` gives
`Rng` a single `seed` and `drawCount` with two writers, and argues a fixed
within-step order keeps a round reproducible. That holds inside one codebase,
but not across Units under tests-alone: the moment U4's `HazardSystem` starts
drawing, every throw after the first gets a different value for the same seed,
and U2's seeded tests break without any shape having changed. Giving
`HazardSystem` its own stream in U4 is purely additive and removes the problem
entirely. U2's round stream is then untouched by everything that follows.

**Established fields are pinned by a shape-conformance test, one per Unit.**
"By tests alone" does not enforce additive-only on its own — nothing in a
behaviour test notices a field that was renamed, retyped or removed, and the
fields read only by the renderer (`Facing.direction`, `leaning`, `runDistance`,
`Sprite.variant`, `Settings.audioRunning`, `Screen.selectedIndex`) are read by
no test at all, because C7 is untested. So each Unit ships one test that asserts
the full `established_in_*` field set, with its types, on a freshly built world
and on a stepped world. A later Unit inherits the earlier tests unchanged and
adds its own. That test is the only thing standing between additive-only and
wishful thinking, and it has to exist in U2 before there is anything to break.

**A system reads a missing field as its documented default.** A world literal
written in a U2 test does not carry the fields U3 and U4 add, and editing those
literals later would be exactly the rewriting of earlier Units that
additive-only exists to prevent. So `Round.expired` absent reads as `false`,
`Settings.muted` absent reads as `false`, an absent `hazard` table reads as
empty. Every field added after U2 therefore needs a default that means "as it
was before this Unit existed", and C11's world builder is where the real
defaults live.

### C3 — The system signature and the ordered pass

```yaml
contract: system-pass
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring]
mechanism: shared-model
signature: "(world, inputFrame, nowMs) -> world"
purity: no DOM, no canvas, no clock, no randomness outside world.rng
order:
  1: { system: screenSystem,  runs_when: always }
  2: { system: roundSystem,   runs_when: 'screen is playing' }
  3: { system: hazardSystem,  runs_when: 'screen is playing and phase is not over' }
  4: { system: motionSystem,  runs_when: 'screen is playing and phase is not over' }
  5: { system: scoringSystem, runs_when: 'screen is playing and phase is not over' }
declared_in_full_by_u2: true
u2_completeness:
  screenSystem:  no-op — U3 builds it entirely
  roundSystem:   partial — countdown, throw and fetch cycle; U3 adds the clock and expiry
  hazardSystem:  no-op — U4 builds it entirely
  motionSystem:  partial — movement, pickup, completion; U4 adds collision and pull
  scoringSystem: partial — the fetch point; U4 adds the avoidance point and the tie-break
```

**All five slots exist from U2, two of them empty.** The reason is not that
inserting a system would be a "reorder" — inserting one does not change the
relative order of the others. The reason is that the order is itself part of the
contract: three of the step-boundary transitions in
`../domain-design/components.md` depend on which system runs before which, and
the only way "by tests alone" can hold that down is a U2 test asserting the
named, ordered list of five. A list that gains entries later is a list whose
test had to be rewritten. Declaring all five up front costs two near-empty files
in U2 and makes that test correct from the first commit.

**A later Unit may add a value to an enum; earlier code must already tolerate
it.** `Round.phase` gains `over` in U3 and `Screen.screen` gains five values in
U3, even though both fields are established in U2. This is additive and
permitted, with one obligation attached: every run condition and every branch
tests for the values it knows and treats anything else as its default path.
C3's conditions are already written that way — `phase is not over` rather than a
list of the phases that are allowed — and C7's branch switch draws nothing for a
screen it does not recognise.

### C4 — The input frame

Produced by `InputAdapter`, the only thing besides `nowMs` that crosses into the
simulation from the host.

```yaml
contract: input-frame
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring]
mechanism: shared-model
established_in_u2:
  frameId:     integer
  heldKeys:    string[]    # level — delivered to every step of a frame
  pressedKeys: string[]    # edge  — delivered to the FIRST step of a frame only
added_by_u3:
  pointerX:            integer    # level — logical coordinates, converted from client pixels
  pointerY:            integer    # level
  pointerClicked:      boolean    # edge  — first step only, like pressedKeys
  focusLost:           boolean
  hidden:              boolean
  viewportBelowFloor:  boolean    # from C10's belowFloor
  audioRunning:        boolean
guarantees:
  - Key names are logical (up, left, confirm, back, mute), never KeyboardEvent.code.
    The WASD-and-arrows duplication of FR4.5 is resolved inside InputAdapter.
  - A system never sees a DOM event.
  - Every edge field is first-step-only. A click in a frame that runs three steps
    activates a menu item once, exactly as a key press does.
held_key_clearing:
  Shell tells InputAdapter to drop its held-key set on focus loss, on tab hide, and
  whenever the screen it already holds changes value between frames. InputAdapter never
  reads the world (US11.2).
pinned_by: the input tests, which hand a system a frame literal, plus a U2 test that runs
  three steps in one frame and asserts an edge input acts once. That test is U2's, not
  U3's — the edge-versus-level split is established in U2 and U3 only adds fields to it.
```

### C5 — The constants module

```yaml
contract: constants
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring, u5-art-and-audio, maintainer]
mechanism: shared-model
rule: from U2 onward, every tunable number a shipped module reads is exported from here
naming: each value carries its unit in its name or an adjacent comment (MS, PX, PX_PER_S)
established_in_u2: [logical canvas size, status bar height, field bounds, the fixed
  simulation step, the frame-time cap, dog speed, pickup radius, home radius, countdown
  step duration, stick flight time, the fetch point value, the frozen list of event kinds]
added_by_u3:  [round length, the menu row rectangles per screen, the viewport floor]
added_by_u4:  [hazard cadence and cap, placement clearance margins, collision-flash
  duration and cooldown, distraction range and pull strength, distraction speed,
  the avoidance point value]
added_by_u5:  [audio cue frequencies and envelopes, the loop tempo]
not_here: the palette and the dim palette. Those live in Sprites (C8), because
  components.md puts them there and C8's rule forbids a sprite module importing a rule
  module. There is no dim factor to tune: dimHex is pre-computed per entry.
pinned_by: ESLint's no-magic-numbers over src/, configured in U1, with sprite modules
  and the trivial divisors (0, 1, 2, -1) exempted — C8 mandates sprite grids as arrays of
  numbers in code, which the rule would otherwise flood.
limits: the rule catches a number that escaped the module. It cannot catch a number that
  was put in the module with the wrong value, and it says nothing about naming or units.
```

This replaces the phrasing in `../units-generation/unit-of-work.md`, which has
U4 "consolidate every tunable number into `Constants`". U4 **completes** the
module; it does not gather numbers that were loose beforehand. If tunables could
live outside `Constants` until U4, US12.4's promise would be false for the whole
of U2 and U3, and the lint rule would have to be switched off until U4 turned it
on.

### C6 — The event outbox

The one-way channel out of the simulation. Append-only for systems, read and
cleared only by `Simulation` at the end of each step (ADR-007).

```yaml
contract: event-outbox
provider: u2-first-fetch
consumers: [u5-art-and-audio]
appenders: [u2-first-fetch, u4-hazards-and-scoring]
mechanism: shared-model
entry: { kind, atMs, ...payload }
kinds:
  countdownTick:  { step }              # appended by RoundSystem, U2
  fetchCompleted: { }                   # appended by MotionSystem, U2
  collision:      { hazardEntityId }    # appended by MotionSystem, U4 — see OQ-C1
delivery:
  - Simulation collects entries after each step, appends them to the frame's list,
    and clears world.events, so the list is empty at the top of every step.
  - Shell hands the frame's list to Audio. Nothing else reads it.
  - A frame that runs no whole step returns an empty list.
rules:
  - No system ever reads the list. A signal a system must read crosses as state
    (Round.fetchJustCompleted), never as an event.
  - Audio failure never reaches the simulation. An unknown kind is ignored.
  - Kinds are string constants from C5, never literals at the append site.
  - A payload field may be added later without breaking Audio, which reads the fields
    it knows. That is why OQ-C1 does not have to be settled before U4.
pinned_by: a test asserting world.events is empty at the top of every step, and a test
  asserting a completed fetch appends exactly one fetchCompleted.
```

### C7 — The renderer's screen branches

```yaml
contract: renderer-branches
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring, u5-art-and-audio]
mechanism: registry
signature: "(ctx, world, viewMetrics) -> void"
purity: reads the world directly and writes nothing to it (ADR-005); draws in logical
  640x360 coordinates and knows nothing about scale, which is Shell's (C10)
branches_in_u2: [playing]
branches_added_by_u3: [menu, howToPlay, paused, gameOver, tooSmall]
added_by_u4: the Screen 3d overlays inside the existing playing branch — the range ring
  and the collision flash. No new branch.
added_by_u5: no new branch. The dim palette and the real sprite grids re-dress every
  branch that already exists. Integer scaling is NOT here; it is C10's.
unknown_branch: draws nothing rather than throwing, so an enum value added later cannot
  stop the game.
pinned_by: nothing automated. This is the one contract with no test behind it, by the
  affirmed exclusion of browser-driving and visual-regression tests for v1; it is
  checked by hand in Chrome, Edge and Firefox and written into the pull request's
  "How tested" section.
```

**`Screen.screen` exists from U2 and is fixed to `"playing"`.** Not forced —
U3 could add a second table or wrap the playing branch, and either would be
additive. It is a choice, made here so the renderer's entry point is the same
shape from the first frame to the last, and so the branch registry U2's own
work establishes is the one U3 adds to. The cost is one field nothing writes
for the length of U2.

Because C7 has no test, it is where a shape error is most likely to survive.
The C2 shape-conformance test is the compensating control: a field the renderer
alone reads is still asserted to exist, even though nothing asserts it is drawn
correctly.

### C8 — The sprite registry and palette

```yaml
contract: sprite-registry
provider: u2-first-fetch
consumers: [u5-art-and-audio, maintainer]
owner_after_u5: u5-art-and-audio
mechanism: shared-model
spriteGrid:   { spriteId, width, height, pixels, mouthAnchor }   # pixels: colour indexes
paletteEntry: { token, hex, dimHex }                             # 15 tokens, 12 dim entries
modules: [field, hazards, dog, stick, font]    # separately editable (FR9.2, US12.1)
established_in_u2:
  - every spriteId the playing branch draws, at its final dimensions
  - the font module's digit glyphs, because U2 must show a score (FR7.5, US9.1)
  - placeholder pixel arrays and a placeholder palette
added_by_u3:
  - the font module's letters and punctuation, for the menu and how-to-play text
added_by_u5:
  - the real pixel arrays for every grid, and the real 15-token palette with its
    pre-computed dimHex values
rules:
  - No sprite module imports a rule module, and no rule module imports any sprite module.
  - No image files and no audio files in the repository (constraint C5); pixels are
    arrays in code, sound is synthesised. This is what makes NFR5 true.
  - Replacing the CONTENTS of a grid is not a shape change and is always allowed.
    Changing a grid's width or height is a shape change — see below.
dog_frames: spriteId stays "dog"; variant carries the animation frame. Facing already
  carries direction, leaning and runDistance, so the frame is a presentation detail and
  Sprite's shape does not move when U5 adds frames.
pinned_by: a test asserting every spriteId the renderer can ask for resolves to a grid,
  and that every grid's pixel count equals width times height.
```

**U2 fixes the grid dimensions, and that is a real commitment.** Nothing
upstream specifies them: `../refined-mockups/mockups.md` gives the 640x360
canvas and the 640x40 / 640x320 split, but not sprite sizes. So U2 chooses them
when it authors the placeholders, and additive-only then freezes them — U5 may
repaint a grid but not resize it, and C9's `width` and `height` are measured
against them. If U5's art pass finds a dimension genuinely wrong, that is the
one case in this document that cannot be resolved additively, and it goes back
to the person as a contract revision rather than being absorbed quietly.

### C9 — The hazard catalogue record

The seam NFR9 promises: adding the cats later is a record here and a sprite in
C8, with no change to scoring, timing or the loop.

```yaml
contract: hazard-type
provider: u4-hazards-and-scoring
consumers: [u5-art-and-audio, maintainer]
mechanism: shared-model
record:
  name:            string
  spriteId:        string          # must resolve in C8's registry
  width:           integer
  height:          integer
  collisionKind:   solid | range
  rangeRadius:     integer or null # required when collisionKind is range
  behaviour:       static | patrol | wander
  behaviourParams: object          # patrol: leg length; wander: radius — see OQ-C2
guarantees:
  - HazardSystem and Renderer read the catalogue and never special-case a name.
  - A Hazard entity copies the record's fields at spawn time (ADR-008), so editing the
    catalogue mid-round cannot change hazards already on the field.
  - Adding a record requires no change to HazardSystem, MotionSystem or ScoringSystem.
pinned_by: a test that builds a Hazard entity from a synthetic record and asserts it
  collides, is avoided and scores. ADR-008's spawn-time copy is what makes this possible
  without injecting anything into the catalogue module: the entity already carries every
  field the systems read.
limits: that test is evidence for NFR9, not proof of it. It cannot assert that no other
  file changed, and it does not cover placement, which reads the catalogue directly.
```

The three behaviour names are `static`, `patrol` and `wander`, matching
`../domain-design/components.md` and ADR-008. A first draft of this document
wrote `drift` for the third; once a name is in a contract additive-only cannot
rename it, so it is corrected here rather than inherited.

### C10 — The view metrics

Shell's picture of the host, and the one shape that crosses the U1 to U2 edge
as data rather than as a command.

```yaml
contract: view-metrics
provider: u1-foundations
consumers: [u2-first-fetch, u3-round-and-screens, u5-art-and-audio]
mechanism: shared-model
viewMetrics:
  sessionId:          string
  viewportWidthPx:    integer    # physical pixels: CSS viewport times devicePixelRatio
  viewportHeightPx:   integer
  devicePixelRatio:   number
  scale:              integer    # the integer scale from mockups.md's table; minimum 1
  canvasOriginX:      integer    # centring offset
  canvasOriginY:      integer
  belowFloor:         boolean    # viewport below 640x360 physical (FR9.6)
built_by_u1: the whole shape. U1 computes scale, origin and belowFloor from the viewport
  in physical pixels, and sizes the canvas backing store to 640x360 times scale.
consumed_by:
  renderer:     the third argument of C7's signature
  inputAdapter: scale and origin, to convert client pixels to logical coordinates
  u3:           belowFloor reaches ScreenSystem as InputFrame.viewportBelowFloor
added_by_u5: ctx.imageSmoothingEnabled = false, and the CSS sizing that keeps the
  upscale crisp. The scale VALUE is U1's and does not move.
pinned_by: a plain-Node test over the pure scale function, driven by every row of
  mockups.md's viewport-to-scale table. The canvas sizing itself is unpinned, by the
  same v1 exclusion that leaves C7 untested.
```

`../units-generation/unit-of-work.md` gives canvas sizing to U1 and "integer
scaling with no smoothing" to U5, which reads as two Units owning the same
thing. They do not: U1 owns the arithmetic and the backing store, U5 owns the
smoothing flag and the CSS. The split is written here because it is a contract
boundary, and because `../domain-design/components.md` is explicit that the
renderer knows nothing about scale.

### C11 — The driver call and the world builder

Distinct from C3. A system takes a world and returns a world; the driver takes a
frame's worth of real time and returns three things.

```yaml
contract: simulation-driver
provider: u2-first-fetch
consumers: [u3-round-and-screens, u4-hazards-and-scoring, u5-art-and-audio]
mechanism: shared-model
driver_call: "(world, inputFrame, frameTimeMs, accumulatorMs) -> { world, accumulatorMs, events }"
driver_rules:
  - frameTimeMs is capped at the frame-time cap from C5 before it enters the accumulator,
    so a backgrounded tab cannot run hundreds of steps on return.
  - Edge inputs are delivered to the first step only; level inputs to every step (C4).
  - A frame that runs no whole step returns the world unchanged and an empty event list.
world_builder: "createWorld(seed) -> world"
  Shell calls it once. It is the only place a world is written rather than derived
  (ADR-002), and the only place the defaults of C2's "missing field" rule are real.
  Each Unit that adds a table to C2 adds its defaults here in the same pull request:
  U3 adds settings and the new round and screen fields, U4 adds the hazard and avoidance
  tables and the second rng stream.
pinned_by: an accumulator test (one frame of 50ms runs three whole steps and leaves the
  remainder), a cap test, and the C2 shape-conformance test, which is run against a
  freshly built world and so pins createWorld's output directly.
```

**`nowMs` does not advance while the game is not playing.** This document's
first draft asserted that as an assumption; it is not one, because nothing in
the design delivered it. `Simulation` steps on every screen so that
`ScreenSystem` can see the resume key, and a clock that kept advancing through a
pause would expire U4's `flashUntilMs` and `flashCooldownUntilMs` and shift
`spawnedAtMs`, which are absolute times. So the driver advances its accumulated
`nowMs` by the fixed step only on steps where `screen` is `playing`, and holds
it otherwise. This is a decision this stage makes rather than one it inherits,
and it has to be made now: the meaning of `nowMs` is established in U2 and
additive-only cannot retype it later. `../domain-design/components.md` says
`Simulation` touches "no clock of its own", meaning no wall clock; reading one
field of the world to decide whether to advance is consistent with that, and it
is what makes FR11's paused-aware behaviour true without any system knowing
about pausing.

### C12 — The geometry function signatures

```yaml
contract: geometry
provider: u2-first-fetch
consumers: [u4-hazards-and-scoring]
mechanism: shared-model
established_in_u2:
  clampToField:  "(x, y, w, h, bounds) -> { x, y }"
  sweep:         "(from, to, box) -> { x, y, hit }"   # swept collision, used for movement
  overlaps:      "(boxA, boxB) -> boolean"
  withinRadius:  "(ax, ay, bx, by, r) -> boolean"     # pickup and home tests
added_by_u4:
  hasClearance:  "(candidateBox, existingBoxes, margin) -> boolean"
  isReachable:   "(fromPoint, toPoint, blockingBoxes) -> boolean"
rules:
  - Geometry imports nothing, Constants included, so every bound and margin is an
    argument. This is what lets U4 add two functions without touching the four U2 wrote,
    and what makes the whole module testable with literals.
  - The collision sweep, the hazard clearance check and the throw re-target use these
    same predicates rather than three implementations that can drift apart.
pinned_by: value tests on each function. This is the easiest contract in the document to
  hold down, because nothing in it touches state.
```

---

## Contract ownership rules

**Who owns a spec.** The provider Unit owns it. A consumer Unit may add to it
under the change rule below, and may never redefine what the provider
established. C8 is the one hand-over: U2 owns it while the grids are
placeholders, and U5 owns it from the moment it fills them in — stated here so
that U5's art pass is not treated as a consumer reaching into U2's shape.

**How changes are made: additive only.** A later Unit may add a field, a table,
a sprite module, an event kind, an enum value, a renderer branch, a geometry
function or a catalogue record. It may not rename, remove, retype or reorder
what an earlier Unit established. Where a shape genuinely must differ, the new
shape is added alongside and the old one is left. The cost the owner accepted
when choosing this: the world will carry fields nothing reads.

**What additive-only does and does not govern.** It governs *shapes* — the
twelve specs above. It does not govern *behaviour* or *implementation*, and
these are the cases that would otherwise look like violations and are not:

- U3 replaces U2's start-a-round-on-load stub with a real menu entry. The
  `Screen` table's shape is untouched; what changes is who writes it.
- U5 replaces U2's placeholder pixel arrays. The grid's shape is untouched;
  what changes is its contents.
- U3 and U4 add run conditions and branches to systems U2 shipped. The signature
  and the order are untouched; what changes is when a system does work.
- U3 adds `over` to `Round.phase` and five values to `Screen.screen`. Adding an
  enum value is additive, and C3's conditions and C7's branch switch are already
  written to tolerate a value they do not know.
- U3 changes `Screen.screen`'s **initial** value from `"playing"` to `"menu"` in
  C11's world builder. An initial value is not a shape.

The single case that is **not** covered and cannot be resolved additively is a
grid dimension in C8 turning out wrong during U5's art pass. That is named in
C8 and goes back to the person.

**How changes stay safe: consumers ignore what they do not know.** A system
reads the fields it needs and never enumerates a table's keys. A renderer branch
it does not recognise draws nothing rather than throwing. `Audio` ignores an
event kind it does not know, and ignores a payload field it does not know. A
field absent from a hand-written world literal reads as its documented default.
This is what lets U2's code and U2's tests keep running unchanged once U3 and U4
have added to every shape they touch.

**How contracts are enforced: by tests alone.** There is no compiler here —
constraint C4 settled on vanilla JavaScript with no build step, so a misspelled
field reads as `undefined` rather than failing to load. The owner chose not to
add JSDoc type checking or runtime assertions, so the tests are the whole of the
enforcement, and each spec above names what pins it.

That makes three things load-bearing that would otherwise be optional:

- **Every contract names its test, and that test is written before the shape it
  pins** — which the affirmed test-first ordering already requires.
- **The shape-conformance test in C2 is what makes additive-only real.** Without
  it, "by tests alone" enforces behaviour and nothing else: a renamed field that
  only the renderer reads would pass a green suite. One test per Unit asserting
  the full established field set is the whole mechanism, and U2 must ship it.
- **Three contracts are weakly pinned or unpinned, and all three are named
  rather than glossed.** C5 is held by a lint rule, which catches a number that
  escaped the module but not a number entered wrongly. C7 has nothing automated
  at all, by the affirmed v1 exclusion of browser-driving and visual-regression
  tests. C10's canvas sizing is unpinned for the same reason, though its scale
  arithmetic is fully tested. All three are checked by hand in Chrome, Edge and
  Firefox and recorded in the pull request's "How tested" section.

## Where this stage goes beyond the domain design

Three places, each a consequence of the two answers rather than a disagreement
with `../domain-design/components.md`:

| Shape | As designed | As contracted here | Why |
|---|---|---|---|
| `Rng` | one stream, `{ seed, drawCount }`, two writers | U4 adds `hazardSeed`, `hazardDrawCount` | One stream is reproducible within a codebase but not across Units: U4's draws shift every later throw for a given seed and break U2's seeded tests, with no shape having changed. Additive. |
| `nowMs` | unstated; `Simulation` "touches no clock of its own" | advances only on steps where `screen` is `playing` | A clock that ran through a pause would expire U4's absolute flash and spawn times. The meaning of `nowMs` is established in U2 and cannot be retyped later. |
| Scale | `Shell` owns it, `Renderer` "knows nothing about scale" | C10 makes the split between U1 and U5 explicit | `unit-of-work.md` reads as though U1 and U5 both own scaling. They own different halves. |

## Assumptions & Open Questions

Two assumptions, both mechanical:

- **A-C1** — Logical key names in C4 are the game's own vocabulary (`up`,
  `left`, `confirm`, `back`, `mute`), not `KeyboardEvent.code` values, so the
  WASD-and-arrows duplication of FR4.5 is resolved inside `InputAdapter` and
  never reaches a system.
- **A-C2** — An unknown event kind, an unresolvable sprite id and an
  unrecognised renderer branch all fail quietly rather than throwing, because
  all three sit downstream of the simulation and none of them should be able to
  stop the game.

The assumption that `nowMs` does not advance while paused has been promoted out
of this list: it was not true of the design as written, so C11 now specifies it
instead. The question of whether `spriteId` or `variant` carries the dog's
animation frame has been settled in C8 rather than left open, because both
fields are established in U2 and additive-only would not let U5 decide it later.

| Contract | Question | Blocks |
|---|---|---|
| C6 | Does the `collision` event carry the hazard's `typeName` as well as its entity id, so U5 can give a hedge and a cat different cues? | U5. Adding a payload field later is additive and C6 says Audio ignores fields it does not know, so U4 can ship without this and U5 can ask for it. |
| C9 | Does `behaviourParams` have a fixed shape per `behaviour` value — `patrol` taking a leg length and an axis, `wander` taking a radius — or is it free-form and read only by the matching behaviour function? A fixed shape is checkable by the NFR9 test; free-form is more open to the cats. | U4 |
| C8, C9 | What are the grid dimensions for the dog, the stick and the first hazards? U2 must choose them to author placeholders, and additive-only freezes them from that moment. Nothing upstream specifies them. | U2 |

The third blocks U2, which is the walking skeleton — but it is a question U2's
own Functional Design has to answer before it writes a single sprite, not one
that needs settling here. The first two reach only U4 and U5.

## Sources

- `[units]` `../units-generation/unit-of-work.md` and
  `../units-generation/unit-of-work-dependency.md` — the five Units, the four
  edges, and the four-seam integration table those edges were already described
  by.
- `[domain]` `../domain-design/components.md` — the entity ownership table, the
  step contract, the system order and run conditions, the three step-boundary
  transitions, and the component summary that places scale in `Shell` and the
  palette in `Sprites`. `../domain-design/decisions.md` — ADR-002, ADR-005,
  ADR-006, ADR-007, ADR-008.
- `[mockups]` `../refined-mockups/mockups.md` — the 640x360 canvas, the
  640x40 / 640x320 split, and the viewport-to-scale table C10 implements.
- `[reqs]` `../requirements-analysis/requirements.md` — NFR4, NFR5, NFR6, NFR9,
  FR7.5, FR9.2, FR9.5, FR9.6, FR11, constraints C4 and C5.
- `[stories]` `../user-stories/stories.md` and
  `../units-generation/unit-of-work-story-map.md` — the five `interface` rows
  that make up the maintainer surface.
- `[Q1]` The person's answer at this stage: enforcement is **by tests alone**.
- `[Q2]` The person's answer at this stage: a later Unit may change an earlier
  Unit's shape **additively only**.
- `[review]` The architecture reviewer's advisory pass on this document's first
  draft, which found the `drift` / `wander` name error, the palette misplaced
  into `Constants`, the scale misattributed to the renderer, the `ScoringSystem`
  miscount, the unsupported `nowMs` assumption, and the absence of any mechanism
  pinning additive-only.
