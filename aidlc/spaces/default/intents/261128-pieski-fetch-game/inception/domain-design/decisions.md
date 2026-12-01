# Pieski — Architecture Decision Records

Six decisions were made at Domain Design. Five were put to the owner as
choices (Q1 to Q5 of `domain-design-questions.md`); the sixth follows from
them and is recorded as the architect's call.

| ADR | Title | Status | Date |
|---|---|---|---|
| 001 | Entity-component-system over a layered decomposition | Accepted | 2026-11-30 |
| 002 | An immutable world advanced by a pure step function | Accepted | 2026-11-30 |
| 003 | A fixed simulation time step with an accumulator | Accepted | 2026-11-30 |
| 004 | Hazard types as a data registry with three named behaviours | Accepted | 2026-11-30 |
| 005 | The renderer reads the world directly; there is no draw list | Accepted | 2026-11-30 |
| 006 | All randomness comes from a seeded generator carried in the world | Accepted | 2026-11-30 |
| 007 | Systems raise events into a world resource cleared each step | Accepted | 2026-11-30 |
| 008 | A hazard copies its geometry from its type at spawn | Accepted | 2026-11-30 |
| 009 | Screen state lives in the world, owned by a system of its own | Accepted | 2026-11-30 |

---

## ADR-001: Entity-component-system over a layered decomposition

### Status
Accepted

### Date
2026-11-30

### Context

The pure game logic has to be cut up somehow. The affirmed Code Style rule
already separates rules from rendering and input, but says nothing about the
rules' own shape.

Three forces: the owner has named the cats as the next thing he wants after v1
(NFR9, US12.3), so the structure has to absorb a new kind of thing cheaply;
TDD is affirmed, so whatever is chosen has to be testable without a browser;
and the game is small — one dog, one stick, at most eight hazards — so the
usual performance argument for an ECS does not apply here at all.

### Decision

We will use an entity-component-system. `World` holds entities and component
tables; five systems — `ScreenSystem`, `RoundSystem`, `HazardSystem`,
`MotionSystem`, `ScoringSystem` — are pure functions over a world;
`Simulation` runs them in a fixed order. `Geometry` holds the predicates more
than one of them needs.

The owner chose this at Q1 over the two alternatives below.

### Consequences

**Positive**
- Adding a kind of thing is adding data and, at most, one behaviour function.
  The cats land as a `HazardCatalog` record and a sprite.
- Each system is a pure function with one job, so each gets its own test file
  with no setup beyond a world literal.
- The data and the behaviour are separated by construction, which is what
  makes the hazard registry of ADR-004 natural rather than bolted on.

**Negative**
- More indirection than this game needs. A reader looking for "what happens
  when the dog hits a tree" finds it in `MotionSystem`, not in a `Dog` object,
  and has to know the pattern first.
- Fifteen components and five systems for a game one person plays. The
  structure is sized for where it is going, not for where it is.
- The word "component" now means two things. The catalogue says so explicitly
  and calls ECS components **component tables**, but the collision is real and
  will recur in conversation.

**Neutral**
- Nothing about the ECS implies a library. It is a plain object and some pure
  functions; no dependency is added (NFR7).
- System order becomes load-bearing and is therefore fixed and stated in
  `Simulation` rather than left to import order.

### Alternatives Rejected

**One `GameRules` component.** `GameRules`, `Renderer`, `Input`, `Audio`,
`GameLoop`, `Constants`. Simplest to read cold, and six files is the right
size for v1. Rejected because `GameRules` becomes where everything lives: it
would own movement, collision, scoring, timing and hazards, and the cats would
be a change inside the largest file rather than a new row of data.

**By concern, with the rules split into four.** The same four rule areas as
separate components, but each operating on its own shaped state rather than a
shared entity store. Very close to what was chosen, and more conventional.
Rejected because each component would define its own view of the dog and the
hazards, so a new kind of thing has to be threaded through all four — exactly
the restructuring NFR9 says adding a hazard type must not require.

---

## ADR-002: An immutable world advanced by a pure step function

### Status
Accepted

### Date
2026-11-30

### Context

TDD is affirmed as this project's methodology, which makes "what does a test
look like" an architectural question rather than a style preference. The
alternative shapes differ in how much ceremony a test needs and in how easy it
is to lose track of who changed what.

### Decision

We will make the world immutable. Every system takes a world and returns a new
one: `nextWorld = system(world, …)`. No code mutates a world in place, and
`World` exposes only read helpers and a with-changes helper.

The owner chose this at Q2.

### Consequences

**Positive**
- A test is one call and one comparison, with no setup and no teardown.
- A whole round is reproducible from its seed and its input sequence, which
  makes a timing bug reportable rather than anecdotal.
- Accidental coupling between systems becomes impossible to express: a system
  that wants to affect another's data has to return it.

**Negative**
- An allocation per changed table per step. At this scale it is nothing, but
  it is a real cost and would matter in a bigger game.
- JavaScript does not enforce it. `Object.freeze` in development catches most
  slips; the rest is discipline, and discipline is the weakest kind of
  guarantee.
- Writing a system is wordier than mutating a field.

**Neutral**
- Pairs with ADR-003: determinism is only useful if the step size is also
  fixed, and only reachable if randomness is seeded (ADR-006).

### Alternatives Rejected

**Mutable state with methods.** `game.update(input, dt)` mutating in place —
the conventional game-loop shape, less garbage per frame, and familiar.
Rejected because every test would need setup and after-the-fact assertions,
and shared references between systems would be invisible until something went
wrong.

**Mutable with snapshots for tests.** Mutable internally, with a `snapshot()`
returning a frozen copy. Rejected because it buys the test ergonomics at the
cost of two ways to read state, and the snapshot is then a thing that can
drift from the real state.

---

## ADR-003: A fixed simulation time step with an accumulator

### Status
Accepted

### Date
2026-11-30

### Context

FR11.4 already caps a frame at 50 ms so a backgrounded tab cannot skip
collisions. That cap says nothing about what happens inside a frame. A
variable step makes results depend on frame rate; a fixed step does not.

Scoring depends on timing — hazards appear on a cadence, the round ends on a
clock, and a fetch completing in the same step as expiry still scores (FR7.8).
Those rules are only exactly testable if the step is exact.

### Decision

We will advance the simulation in fixed slices of 1/60 second, accumulating
real elapsed time and running as many whole slices as the accumulator holds,
carrying the remainder to the next frame. Real elapsed time is capped at 50 ms
before it enters the accumulator.

The owner chose this at Q3.

### Consequences

**Positive**
- The same inputs always produce the same result, so every timing assertion is
  exact rather than tolerant.
- A replay becomes possible later from a seed and an input log, with no change
  to the simulation.
- A machine that renders at 30 fps and one at 144 fps play the same game.

**Negative**
- Expiry has to be acted on one step late for FR7.8 to hold, because the round
  clock runs first in the ordered pass. The step contract in `components.md`
  states the rule: reaching zero sets `Round.expired` and leaves the phase
  alone, so motion and scoring still run in that step, and the next step moves
  to game over. It is correct, and it is the kind of subtlety that has to be
  written down or it will be "simplified" away by someone reading the code
  later.
- The loop carries an accumulator, and the renderer draws a world that is up
  to one slice behind. At 1/60 s that is imperceptible, but it is real, and
  interpolating it away would be more code than this game warrants.
- A frame that takes longer than 50 ms runs fewer slices than real time, so
  the round clock loses a little under heavy stall. This is deliberate: the
  alternative is skipping collisions.

**Neutral**
- The slice length is a `Constants` value, so it can be tuned.

### Alternatives Rejected

**Variable time step.** Advance by however long the last frame took, capped at
50 ms. Less code and perfectly smooth. Rejected because every timing test
would need a tolerance, and two machines could score differently on identical
play — which, in a game whose whole point is comparing your score to your last
one, is a correctness problem rather than a polish one.

---

## ADR-004: Hazard types as a data registry with three named behaviours

### Status
Accepted

### Date
2026-11-30

### Context

US12.3 and NFR9 promise that adding the cats later is a sprite and a row
rather than a restructure. That promise needs a mechanism, and the mechanism
has to be decided now, because it shapes how `HazardSystem` is written.

### Decision

We will define hazard types as records in `HazardCatalog`: a name, a sprite
id, a size, a collision kind, a range radius, and the name of one of three
behaviour functions — `static`, `patrol`, `wander` — exported from the same
module. `HazardSystem` reads the record and calls the named behaviour; it
knows nothing about any specific type.

The owner chose this at Q4.

### Consequences

**Positive**
- Adding the cats is appending one record and one sprite. No system changes.
- The three behaviours are the whole vocabulary of hazard movement, so there
  is one place to look and one place to extend.
- Hazard types become inspectable data, which makes the fairness rules of
  FR8.2 testable against every declared type rather than against two
  hand-written ones.

**Negative**
- A hazard that needs movement outside the three behaviours needs a fourth
  function — a code change, in a named place, but still a code change. The
  registry is not a plugin system and should not be mistaken for one.
- Behaviour-as-a-string is a layer of indirection a reader has to follow.

**Neutral**
- The two v1 types, obstacle and distraction, are the first two records. They
  get no special treatment anywhere.

### Alternatives Rejected

**One module per hazard type.** `obstacle.js`, `distraction.js`, later
`cat.js`, behind a common interface. More room per type. Rejected because it
gives every type a place to accumulate special cases, and because keeping
several modules consistent is exactly the restructuring risk NFR9 is trying to
avoid.

**Both a registry and modules.** A registry for simple types with an escape to
a module for complex ones. Rejected as the only option with two ways to do the
same thing: the question "where does this type live" would need answering
every time, and the answer would drift.

---

## ADR-005: The renderer reads the world directly; there is no draw list

### Status
Accepted

### Date
2026-11-30

### Context

`../refined-mockups/mockups.md` and several acceptance criteria in
`../user-stories/stories.md` are written as though an inspectable draw list
exists — "the draw list contains one entry each for the field, the dog, the
stick, the home position and the score" (AC9.1.1), and similarly AC5.2.2 and
AC11.1.3. Those were written before this stage, as a way of making visual
criteria testable.

Producing a draw list would make those criteria real automated tests in plain
Node. Not producing one keeps the renderer simple and removes a layer.

### Decision

The renderer reads the world directly and draws from it. No intermediate draw
list is produced.

The owner chose this at Q5, with the consequence stated in the option.

### Consequences

**Positive**
- One fewer layer between state and pixels, and nothing to keep in sync.
- The renderer stays a single, obvious module: read a world, paint it.

**Negative — and this one has a downstream cost that must not be lost**
- **Seven acceptance criteria assert on a draw list that will not exist.** All
  seven become **(hand-checked)**. Three were already marked that way in
  `stories.md`; the other four were not, so the hand-checked total there goes
  from **four to eight** (the fourth existing one, AC12.1.1, is unrelated to
  rendering).

  Each is paired with an automated assertion on the world state behind it.
  Thanks to ADR-009 putting screen state in the world, most of them now have a
  real automated half rather than nothing:

  | Criterion | Automated half | Hand-checked half |
  |---|---|---|
  | AC1.1.1 | `Screen.screen === "menu"`, `Screen.selectedIndex === 0`, `Settings.muted` readable | Play, How to play and the sound state are all visible |
  | AC1.3.5 | — none; a colour-versus-shape judgement has no state behind it | Mute and paused each carry a text or shape cue, not colour alone |
  | AC2.2.1 | `Screen.screen === "gameOver"` and `Score.points === 7` | Play again and Back to menu are both visible |
  | AC5.2.2 | `Carry.carriedEntityId` is set and home is the current target | The carrying dog reads as carrying something |
  | AC7.1.2 | `Score.points` holds the current score | The score is on screen and legible |
  | AC9.1.1 | The world holds a dog entity, a stick entity, a home entity and a `Score` resource | The five read as distinct on screen |
  | AC11.1.3 | `Screen.screen === "paused"` | The screen reads as paused |

- **AC1.3.5 is the one with no automated half at all.** Whether a state is
  distinguishable without colour cannot be asserted from state, by
  construction. It is checked with the colour-blindness simulator the
  accessibility checklist already schedules.

- Rendering correctness is therefore checked by eye in Chrome, Edge and
  Firefox, and recorded in the pull request's "How tested" section — which is
  what the affirmed Testing Posture already says for rendering.

**Neutral**
- Build and Test should write all seven as hand-checked from the start rather
  than discovering the gap when the tests are written.

### Alternatives Rejected

**State to draw list to canvas.** A pure function producing an ordered list of
`{sprite, x, y, variant}` records, with a thin routine walking it. Would have
made the three criteria real automated tests and shrunk the untested surface
to almost nothing. Rejected by the owner in favour of the simpler structure;
the cost is recorded above rather than absorbed.

---

## ADR-006: All randomness comes from a seeded generator carried in the world

### Status
Accepted

### Date
2026-11-30

### Context

Two things in the game are random: where the machine throws, and where a new
hazard appears. ADR-002 and ADR-003 together make the simulation
deterministic — but only if randomness is too. `Math.random()` would
reintroduce exactly the non-reproducibility those decisions removed, and would
make FR8.2's fairness rules untestable, since a failing placement could not be
reproduced.

This decision was not put to the owner: with determinism already chosen, there
is no viable alternative, which is the bar this project sets for an assumption
rather than a question.

### Decision

The world carries an `Rng` resource — a seed and a draw count — and every
random value is drawn through a pure function of that resource, which returns
the value and the next resource. No module calls `Math.random()`. The seed
comes from `Shell` at round start and is the only non-determinism in the game.

### Consequences

**Positive**
- Any round can be replayed exactly from its seed, so a bad hazard placement
  is reproducible instead of anecdotal.
- FR8.2 and FR3.3 become testable across many seeds in a loop, which is the
  only honest way to test a rejection-sampling placement rule.

**Negative**
- Every call site that needs a random number has to thread the generator
  through and return it, which is wordier than calling a global.
- A system that forgets to return the advanced generator silently repeats the
  same value. A test that draws twice and asserts the values differ catches
  it, and should exist.

**Neutral**
- The generator is a few lines of arithmetic, not a dependency (NFR7).

### Alternatives Rejected

**`Math.random()` directly.** Simplest, and no threading. Rejected because it
breaks the determinism ADR-002 and ADR-003 exist to provide and makes the
placement rules untestable.

**Injecting a random function as a parameter.** A `rng()` callback passed into
each system. Rejected because the generator's state then lives outside the
world, so a world snapshot would no longer capture everything — which is the
one property ADR-002 is buying.

### Where the seed comes from

`Shell` supplies the seed exactly once, when it creates the initial world —
the only time it writes to a world at all (ADR-009). A restart does **not**
reseed: the generator keeps advancing from wherever it was, so two rounds in
one session differ, and a session replayed from its one seed and its input log
reproduces both. This replaces an earlier wording that said `Shell` seeds "at
round start", which contradicted `Shell` being write-only-at-creation.

---

## ADR-007: Systems raise events into a world resource cleared each step

### Status
Accepted

### Date
2026-11-30

### Context

Three things have to reach the outside world from inside a step: the cue for a
completed fetch, the cue for a collision, and the cue for each countdown step
(FR10.2). The systems are pure functions that return a world (ADR-002), so
they cannot call `Audio` — and `Audio` must not be reachable from them anyway,
or the rule modules stop being testable in plain Node (NFR6).

`Shell` cannot infer the cues by comparing worlds either. A single animation
frame can run several fixed steps (ADR-003), so two fetches, or a collision
followed by its repair, could both happen between the worlds `Shell` sees.

This is a structural consequence of the immutable choice. It needs a mechanism,
not a workaround.

### Decision

The world carries an `Events` resource: an ordered list of entries, each a kind
and the simulation time it happened at. Any system may append to it; no system
reads it or clears it. `Simulation` owns it entirely: after each step it takes the entries, appends
them to the frame's list, and clears the list on the world it carries forward,
so every step begins with an empty one. It returns the frame's events alongside
the new world, and `Shell` hands them to `Audio`.

**No system reads `Events`.** That is the rule, and it exists because a draft
of this design broke it: `RoundSystem` was to learn of a completed fetch by
reading the event `MotionSystem` raised in the previous step. It cannot —
the list is cleared at every step boundary by design. State that has to cross a
step boundary lives on `Round`, not here. `Events` is an outbox, one step deep,
and nothing more.

### Consequences

**Positive**
- Cues leave a pure step without any system knowing that audio exists.
- Nothing is lost when one frame runs several steps, which was the failure
  mode that made world-diffing unworkable.
- The event list is ordinary state, so a test asserts on it like anything else:
  "stepping this world produces a `fetchCompleted` entry" is one comparison.
- The same channel serves anything else that needs to escape a step later —
  a screen shake, a particle, a log line — without a second mechanism.

**Negative**
- The world now holds something that is not state in the usual sense: it is a
  transient per-step outbox, and reading it from a world that is more than one
  step old is meaningless. It is an inviting place to put cross-step state, and
  the first draft of the step contract did exactly that and would not have
  worked. The rule — no system reads `Events` — is the guard, and it has to be
  kept by discipline rather than by shape.
- Event kinds are strings, so a typo is a silent no-sound rather than an error.
  A frozen list of the three valid kinds in `Constants` is the cheap guard.

**Neutral**
- `Simulation`'s return widens from two values to three. Its callers are one
  module, so the cost is contained.

### Alternatives Rejected

**Let `Shell` diff consecutive worlds.** No new state, no new return value.
Rejected because a frame can run several steps, so two of the same event — or
an event and its undo — collapse into no observable difference. The cue would
be dropped exactly when the game is stuttering, which is when the player most
needs the feedback.

**Give the systems an `emit` callback.** Conventional, and no world change.
Rejected because it makes every system impure, which undoes ADR-002 and means
a test has to supply a spy instead of comparing two values.

---

## ADR-008: A hazard copies its geometry from its type at spawn

### Status
Accepted

### Date
2026-11-30

### Context

`MotionSystem` sweeps the dog's path against obstacles and tests distraction
ranges; `RoundSystem` re-targets the throw until the stick is clear of
obstacles. Both need every hazard's width, height, collision kind and range
radius. Those fields are declared on `HazardType` in `HazardCatalog`
(ADR-004), and the first draft of this catalogue gave neither system a route
to reach them — a gap the architecture review found.

Two ways to close it: let both systems depend on `HazardCatalog`, or put the
geometry where the systems already look.

### Decision

`HazardSystem` resolves a hazard's type once, at spawn, and copies onto the
`Hazard` component table everything any system will need: the geometry (width,
height, collision kind, range radius), the behaviour name, **the behaviour's
parameters** — a patrol leg length, a wander radius — and **the spawn
position** the patrol and wander functions measure from. `MotionSystem` and
`RoundSystem` read only the world. Only `HazardSystem` and `Renderer` depend on
`HazardCatalog`.

### Consequences

**Positive**
- The two systems that run every step read one flat table instead of
  dereferencing a type name through another module each time.
- The dependency graph stays narrow: two edges into `HazardCatalog` rather
  than four.
- It is idiomatic for the pattern the owner chose — in an ECS, a component
  table carries the data a system needs, rather than a key into somewhere
  else.

**Negative**
- The geometry is duplicated: once in the catalogue, once per live hazard.
  Editing a type's size in `HazardCatalog` does not change hazards already on
  the field. Within a round that is invisible, because a round never outlives a
  reload, but it is a real staleness and it would bite if hazards were ever
  made editable at runtime.
- One more reason a `Hazard` row can be wrong: a spawn that forgets to copy a
  field fails silently as a zero-size hazard, or as a patrol that never moves.
  A test that spawns one of every declared type and asserts **every** copied
  field matches the catalogue is the guard, and should exist. The first draft
  of this ADR copied the geometry and forgot the behaviour parameters and the
  spawn position, which is exactly the failure that test catches.

**Neutral**
- `typeName` stays on the row, so the renderer can still resolve the sprite and
  a debugger can still see what a hazard is.

### Alternatives Rejected

**Both systems depend on `HazardCatalog`.** No duplication, and a type edit
applies immediately. Rejected because it widens the dependency graph for data
that never changes during a round, and puts a lookup in the hottest path in
the game — the per-step collision sweep.

---

## ADR-009: Screen state lives in the world, owned by a system of its own

### Status
Accepted

### Date
2026-11-30

### Context

`../refined-mockups/mockups.md` specifies six screens — menu, how-to-play,
playing, paused, game over, too small — with a menu selection, a latch that
stops a held `Enter` carrying between screens, and a mute indicator. The first
draft of this catalogue modelled none of it: `Round.phase` covered the
in-round phases only, so the renderer had nothing to branch on and no component
owned a menu.

There is a second, related gap. The renderer has to draw `SOUND ON` only when
audio is both unmuted and actually running (`mockups.md`, Screen 6), so both
facts have to be readable from the world — but `audioRunning` is something only
the browser knows.

### Decision

The world carries a `Screen` resource (the screen, the menu selection, the
Enter latch) and a `Settings` resource (muted, audioRunning). A new
`ScreenSystem`, first in every step, owns both: it resolves menu navigation,
screen transitions, mute, pause entry and exit, and the too-small screen.

Facts only the host knows — focus lost, tab hidden, viewport below the floor,
audio context running — travel in on the input frame as ordinary fields, and
`ScreenSystem` turns them into screen state. `Shell` never writes to the world
after creating it.

### Consequences

**Positive**
- The menu's pointer behaviour becomes ordinary state too: `Constants` holds a
  row rectangle per menu item, `InputAdapter` converts the pointer into logical
  640x360 coordinates, and `ScreenSystem` hit-tests. Nothing outside those
  three does arithmetic on device pixels.
- The renderer branches on one value and reads everything else from the world,
  which is what ADR-005 assumed and the first draft did not provide.
- Menu behaviour becomes testable as data: the latch, the selection wrap rule
  and the "any key resumes except Escape and M" rule are all assertions on a
  world.
- `Shell` stays write-only-at-creation. Host facts become input, which is the
  same shape as a key press, so there is one way into the simulation rather
  than two.

**Negative**
- A fifth system, and the one with the least to do during play — it is idle in
  most steps of a running round.
- `Round.phase` and `Screen.screen` are two state machines, and they are
  deliberately allowed to disagree for exactly one step at each of the three
  transitions the step contract tabulates. That is the price of every field
  having one writer: a system signals and the owner reacts next step. The
  transitions are stated so the lag is a known 17 ms rather than a surprise.
- The three transitions are where this design is most likely to be got wrong
  later, which is why they are a table rather than a sentence.

**Neutral**
- Mute moving into the world takes it away from `Audio`, which now owns no
  entities at all. That is correct: `Audio` makes sounds, and whether to is a
  game decision the renderer also has to see.

### Alternatives Rejected

**Fold screens into `RoundSystem`.** One fewer system, and the two state
machines would be one. Rejected because menus exist when no round does, so
`RoundSystem` would own state that has nothing to do with a round and would
run for screens where it has no work.

**Keep screen state in `Shell`.** The conventional split: the host owns the
UI, the simulation owns the game. Rejected because the renderer would then
need a second source besides the world, which breaks the single-source
property ADR-002 and ADR-005 both rest on, and because menu behaviour would
stop being testable in plain Node.
