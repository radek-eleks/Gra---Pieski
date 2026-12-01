# Pieski — Component Catalogue

The logical building blocks of the game: the code that gets written. Derived
from `../requirements-analysis/requirements.md`,
`../user-stories/stories.md` and `../refined-mockups/`, with the structural
choices settled at Q1 to Q5 of `domain-design-questions.md`.

Deployment topology is not decided here (Units Generation's job), nor the tech
stack, which is already fixed by `[Q8]` of Requirements Analysis: vanilla
JavaScript ES modules on a canvas, no framework, no build step.

## A word about the word "component"

Two meanings collide in this document, and keeping them apart matters:

- An **AI-DLC component** is a logical building block — one of the 15 rows in
  the catalogue below.
- An **ECS component** is a bag of data attached to an entity — `Position`,
  `Velocity`, `Hazard`. The entity-component-system pattern the owner chose at
  Q1 is built from these.

Throughout this file, ECS components are called **component tables** and are
listed as entities owned by `World`. "Component" alone always means the AI-DLC
sense.

## The step contract

Five systems run in a fixed order inside every simulation step. The order and
the ownership rules below are load-bearing: a previous draft of this contract
tried to carry a completed fetch across a step boundary in the event list, and
would have failed to start a second countdown and double-scored every fetch.

### Who writes what

| # | System | Runs when | Writes |
|---|---|---|---|
| 1 | `ScreenSystem` | always | `Screen.screen`, `.selectedIndex`, `.enterLatched`; raises `Screen.roundResetRequested`; `Settings` |
| 2 | `RoundSystem` | `screen === "playing"` | `Round` (it only ever *clears* `fetchJustCompleted`); creates and removes the stick entity and writes its `Position`; **removes every hazard entity on a round reset**; draws from `Rng` to aim a throw; sets both `Avoidance` flags at a countdown start; clears `Screen.roundResetRequested` |
| 3 | `HazardSystem` | `screen === "playing"` and `phase !== "over"` | creates hazard entities and writes their `Position`; draws from `Rng` to place them; sets both `Avoidance` flags for a hazard it creates |
| 4 | `MotionSystem` | `screen === "playing"` and `phase !== "over"` | the dog's `Position`, `Velocity`, `Facing`, `Sprite.flash*`; `Carry`; sets `Avoidance.avoidedThisFetch` false; sets `Round.fetchJustCompleted` |
| 5 | `ScoringSystem` | `screen === "playing"` and `phase !== "over"` | `Score`; clears `Round.roundJustStarted` |

The `phase !== "over"` condition on the last three is what stops a fetch
scoring in the step *after* the clock ran out. In the expiry step itself the
phase is still `chasing` or `carrying`, so they do run — which is exactly what
FR7.8 needs.

**Ownership is per field and per entity, not per table**, and four places need
saying plainly rather than being covered by a blanket claim:

- **`Position` is owned per entity, not per table.** The dog's is
  `MotionSystem`'s, each hazard's is `HazardSystem`'s, the stick's is
  `RoundSystem`'s. No system ever moves an entity another system owns.
- **Entity lifetime is owned separately from entity movement.** `HazardSystem`
  creates hazards and moves them during a round; `RoundSystem` removes all of
  them when a round resets, because a reset is a round-level event and
  `HazardSystem` has no notion of one. The same split applies to the stick,
  which `RoundSystem` both creates and removes.
- **`Rng` has two writers.** `RoundSystem` draws from it to aim a throw;
  `HazardSystem` draws from it to place a hazard. Both use the same pure
  draw-and-advance helper, and the order within a step is fixed, so a seed
  still reproduces a round exactly.
- **`Avoidance` has three writers at disjoint moments.** `RoundSystem` sets
  both flags for every existing hazard at a countdown start; `HazardSystem`
  sets both for a hazard at the moment it creates one, and for no other;
  `MotionSystem` only ever sets `avoidedThisFetch` false, and only on contact.
  Nothing ever sets a flag true for a hazard that already existed mid-fetch,
  so the three can never fight.
- **Three handshake flags cross a resource boundary**, and they are the only
  cross-resource writes in the design: `MotionSystem` sets
  `Round.fetchJustCompleted` (only it knows the post-move position);
  `RoundSystem` clears `Screen.roundResetRequested`; `ScoringSystem` clears
  `Round.roundJustStarted`. Each is raised by one system and lowered by a
  different one, and nobody else touches it — which is what lets a signal
  cross a system boundary without either system reaching into the other's
  state.
- **`Events` is append-only for systems.** Two systems append to it:
  `RoundSystem` for each countdown step, `MotionSystem` for a collision and
  for a completed fetch. Only `Simulation` reads and clears it, at the end of
  each step, after collecting (ADR-007). No system ever reads it.

### Six rules

- **Pickup and completion are `MotionSystem`'s.** Both are proximity tests on
  the dog's position *after* it has moved this step. On arrival home it does
  three things in one move: clears `Carry`, sets
  `Round.fetchJustCompleted = true`, and appends a `fetchCompleted` event for
  the cue. **Clearing `Carry` is what stops completion firing again on the
  next step** — without it the same fetch scores every step until the dog
  walks away.
- **Completion crosses the step boundary as state, never as an event.**
  `ScoringSystem` reads `Round.fetchJustCompleted` later in the *same* step
  and scores. `RoundSystem` reads it at the top of the *next* step, starts the
  countdown, resets avoidance, and clears the flag. Events cannot do this job:
  they are cleared at the end of every step by design.
- **Expiry is acted on one step late, deliberately (FR7.8).** When
  `RoundSystem` decrements `remainingMs` to zero it sets `Round.expired` and
  leaves the phase alone, so `MotionSystem` and `ScoringSystem` still run in
  that step. The next step's `RoundSystem` sets `Round.phase = "over"`, and the
  step after that `ScreenSystem` moves the screen to `gameOver`. A fetch
  completing in the step the clock runs out therefore scores.
- **Eligibility, not timestamps, decides FR7.7.** At each countdown start
  `RoundSystem` sets every hazard's `avoidedThisFetch` and `eligibleThisFetch`
  both true. A hazard `HazardSystem` spawns gets `avoidedThisFetch = true` and
  `eligibleThisFetch = (Round.phase === "countdown")` — eligible if the fetch
  has not started, not eligible if it appeared part-way through.
  `ScoringSystem` scores a hazard only when both flags are still true. No clock
  comparison is involved, so the paused-aware clock cannot get it wrong.
- **`RoundSystem` takes exactly one of three branches each step, in this
  order**, and the order is the rule:

  1. **Reset requested** — `Screen.roundResetRequested` is true. Reset `Round`
     entirely (including `expired`, `fetchJustCompleted` and `remainingMs`),
     remove every hazard and the stick, set `phase = "countdown"` and
     `fetchCount = 0`, raise `roundJustStarted`, clear the request. **Nothing
     else happens this step.**
  2. **Expired** — `Round.expired` is true. Set `phase = "over"`, clear
     `fetchJustCompleted`, and do nothing else: no countdown, no `fetchCount`
     increment, no throw.
  3. **Otherwise** — the ordinary round logic below.

  **The reset branch comes first, and that is load-bearing.** `expired` stays
  true from the moment the clock runs out until a reset clears it, so if the
  expiry branch were checked first, `RoundSystem` would never see a restart
  request, `phase` would stay `over`, and **Play again could never start a
  second round**. Checking the reset first is what makes US2.3 possible at all.
  Expiry still beats branch 3, which is what stops a stick launching after time
  is up.
- **Pausing changes the screen, not the round.** `ScreenSystem` sets
  `Screen.screen = "paused"`; `Round.phase` is untouched, so resuming
  continues in exactly the phase it left. There is no "remembered phase" field
  to keep in step, because nothing moved.

### The three transitions, step by step

A signal that travels **forwards** through the ordered pass — from an earlier
system to a later one — arrives in the same step. One that travels
**backwards** waits for the next step. That is the whole rule, and it is why
the three transitions take different numbers of steps:

| Transition | Step N | Step N+1 | Step N+2 |
|---|---|---|---|
| Starting or restarting a round | **All in one step.** `ScreenSystem` (1st) sets `screen = "playing"` and raises `roundResetRequested`; `RoundSystem` (2nd) takes the reset branch — clears `expired`, resets `Round`, removes every hazard and the stick, sets `phase = "countdown"`, `fetchCount = 0`, raises `roundJustStarted`, clears the request; `HazardSystem` (3rd) lays out the opening field; `ScoringSystem` (5th) sees `roundJustStarted`, resets `Score` to 0 and clears it | — | — |
| The clock running out | `RoundSystem` (2nd) sets `expired`; the phase is still `chasing` or `carrying`, so `MotionSystem` and `ScoringSystem` run and a fetch landing now scores | `RoundSystem` takes the expiry branch and sets `phase = "over"`; the three systems after it see `phase === "over"` and skip, so nothing moves or scores | `ScreenSystem` (1st, so it could not have seen the phase last step) sets `screen = "gameOver"` |
| Completing a fetch | `MotionSystem` (4th) clears `Carry`, sets `fetchJustCompleted`; `ScoringSystem` (5th) scores it in the same step | `RoundSystem` (2nd) removes the returned stick, starts the next countdown, resets both avoidance flags, clears the flag — **unless `expired`, in which case the round ends instead** | — |

The round-start row runs entirely inside one step because every system that
reacts comes *after* `ScreenSystem` in the pass. The other two cost a step
each because the reacting system runs *before* the one that signalled.

## Part A — the catalogue

```yaml
components:
  - name: Constants
    summary: Every tunable number in the game, in one module, with its unit named.
    behaviour: >
      Exports a frozen object of named values: field bounds, dog speed,
      distraction range and pull strength, distraction speed, countdown step
      length, stick flight time, round length, hazard cadence and cap, the
      fixed simulation step, the frame-time cap, the collision-flash duration
      and cooldown, the viewport floor, the logical canvas size, the status bar
      height, the menu row rectangles per screen, and the frozen list of valid
      event kinds. Every value carries its unit in its name or an adjacent
      comment. Nothing here is computed from anything else, and nothing else in
      the game holds a magic number.
    responsibilities:
      - The single place any gameplay number is changed
      - Naming the unit of every value
      - The menu row rectangles the pointer is hit-tested against
      - The frozen list of valid event kinds
    depends_on: []
    dependents:
      - component: Simulation
        interaction: the fixed step, the frame-time cap, the valid event kinds
      - component: ScreenSystem
        interaction: the viewport floor and the menu row rectangles
      - component: RoundSystem
        interaction: round length, countdown step, flight time
      - component: HazardSystem
        interaction: cadence, cap, placement margins
      - component: MotionSystem
        interaction: dog speed, field bounds, pull strength, flash timings
      - component: ScoringSystem
        interaction: points per fetch and per hazard avoided
      - component: HazardCatalog
        interaction: default sizes, ranges and speeds
      - component: Renderer
        interaction: logical canvas size and status bar height
      - component: Audio
        interaction: cue lengths and the loop length
      - component: Shell
        interaction: logical canvas size and the viewport floor
    entities:
      - name: Tunables
        identifier: name
        attributes: [name, value, unit]

  - name: World
    summary: The immutable snapshot of everything the simulation knows at one instant, plus the pure helpers for reading it and the seeded generator.
    behaviour: >
      A plain frozen object holding the entity list, the component tables keyed
      by entity id, and the singleton resources keyed by name. Exposes pure
      helpers to read a world and to derive a new one with changes applied —
      never to mutate one. Also owns the seeded generator's arithmetic: a pure
      draw function taking the Rng resource and returning a value and the next
      Rng, which is the only source of randomness in the game (ADR-006). Holds
      no game rules, and imports nothing but itself.
    responsibilities:
      - Owning the shape of game state
      - The add, remove, read and with-changes helpers every system uses
      - The seeded random draw and its advance
      - Guaranteeing that no caller can mutate a world in place
    depends_on: []
    dependents:
      - component: Simulation
        interaction: threads a world through the systems and clears Events after each step
      - component: ScreenSystem
        interaction: reads and writes Screen and Settings
      - component: RoundSystem
        interaction: reads and writes Round, the stick entity and Avoidance
      - component: HazardSystem
        interaction: adds hazard entities, writes Avoidance, draws from Rng
      - component: MotionSystem
        interaction: reads positions and hazard geometry, writes movement, carry, sprite and avoidance
      - component: ScoringSystem
        interaction: reads Round and Avoidance, writes Score
      - component: Renderer
        interaction: reads the world to draw it
      - component: Shell
        interaction: creates the initial world from a seed
    entities:
      - name: Entity
        identifier: id
        attributes: [id, kind]
      - name: Position
        identifier: entityId
        attributes: [entityId, x, y]
      - name: Velocity
        identifier: entityId
        attributes: [entityId, dx, dy]
      - name: Facing
        identifier: entityId
        attributes: [entityId, direction, runDistance, leaning]
      - name: Sprite
        identifier: entityId
        attributes: [entityId, spriteId, variant, flashUntilMs, flashCooldownUntilMs]
      - name: Carry
        identifier: entityId
        attributes: [entityId, carriedEntityId]
      - name: Hazard
        identifier: entityId
        attributes: [entityId, typeName, width, height, collisionKind, rangeRadius, behaviour, behaviourParams, spawnX, spawnY, spawnedAtMs]
        references:
          - entity: HazardType
            owned_by: HazardCatalog
            relationship: each Hazard copies its geometry and behaviour parameters from one HazardType at spawn and never consults it again
      - name: Avoidance
        identifier: entityId
        attributes: [entityId, avoidedThisFetch, eligibleThisFetch]
      - name: Round
        identifier: name
        attributes: [name, phase, elapsedMs, remainingMs, expired, countdownStep, fetchCount, fetchJustCompleted, roundJustStarted]
      - name: Score
        identifier: name
        attributes: [name, points]
      - name: Screen
        identifier: name
        attributes: [name, screen, selectedIndex, enterLatched, roundResetRequested]
      - name: Settings
        identifier: name
        attributes: [name, muted, audioRunning]
      - name: Rng
        identifier: name
        attributes: [name, seed, drawCount]
      - name: Events
        identifier: name
        attributes: [name, entries]

  - name: Geometry
    summary: The pure geometric predicates three systems share.
    behaviour: >
      Rectangle overlap, circle containment, a swept-segment test that reports
      whether a moving point crosses a rectangle between two positions, a
      clamp-to-bounds, and a reachability test that answers whether an
      obstacle-free path exists between two points given a set of blocking
      rectangles. Every function takes plain numbers and rectangles and returns
      a value; it reads no world, no constants and no clock. It exists so that
      the collision sweep, the hazard placement check and the throw re-target
      are the same code rather than three implementations that drift.
    responsibilities:
      - Overlap, containment and swept-collision tests
      - The shared reachability test used by hazard placement and the throw
    depends_on: []
    dependents:
      - component: MotionSystem
        interaction: swept collision and clamping
      - component: HazardSystem
        interaction: clearance and reachability checks on placement
      - component: RoundSystem
        interaction: reachability check when re-targeting the throw
    entities: []

  - name: HazardCatalog
    summary: The data-driven registry of hazard types and the small set of behaviours they pick from.
    behaviour: >
      Exports a list of hazard-type records, each naming the type, the sprite
      id, its size, its collision kind (solid or range), its range radius where
      it has one, which behaviour it uses from a fixed set of three — static,
      patrol and wander — and that behaviour's parameters, such as a patrol
      leg length or a wander radius. Also exports the three behaviour
      functions, each a pure function from a hazard's current position, its
      spawn position, its parameters and the elapsed time to a new position.
      Adding the cats later is appending a record. A genuinely new movement
      pattern is a fourth behaviour function here, and nowhere else.
    responsibilities:
      - Declaring every hazard type as data, parameters included
      - Owning the fixed set of hazard behaviours
      - Being the only file that changes when a hazard type is added
    depends_on:
      - component: Constants
        interaction: default sizes, ranges and speeds
        style: sync
    dependents:
      - component: HazardSystem
        interaction: resolves a type to geometry, behaviour and parameters at spawn
      - component: Renderer
        interaction: looks up a type's sprite id
    entities:
      - name: HazardType
        identifier: name
        attributes: [name, spriteId, width, height, collisionKind, rangeRadius, behaviour, behaviourParams]

  - name: ScreenSystem
    summary: Owns which screen is showing, the menu selection, mute, and every transition between screens.
    behaviour: >
      First in every step, and the only system that always runs. Resolves the
      input frame against the current screen: moves the menu selection with the
      arrow or WASD keys, hit-tests the pointer against the menu row rectangles
      from Constants, activates on Enter or a click unless the latch is still
      set from a key held across the transition, goes back on Escape, toggles
      mute on M from any screen. Starts and restarts a round by setting the
      screen to playing and raising roundResetRequested — it never writes Round
      or Score itself. Sees Round.phase of over and moves to the game-over
      screen. Turns the input frame's focus-lost, tab-hidden and
      viewport-below-floor facts into the paused and too-small screens, and
      requires an explicit key press to leave paused, with Escape abandoning
      and M muting instead. Copies the frame's audio-running fact into
      Settings so the status bar can read SOUND OFF while a browser blocks
      audio. Writes only Screen and Settings.
    responsibilities:
      - The screen value, the menu selection and the Enter latch
      - Mute, and recording whether audio is really running
      - Pause entry and exit, and the too-small screen
      - Requesting a round reset without writing round state
    depends_on:
      - component: World
        interaction: reads the input-derived facts and Round.phase, writes Screen and Settings
        style: sync
      - component: Constants
        interaction: the viewport floor and the menu row rectangles
        style: sync
    dependents:
      - component: Simulation
        interaction: first in the ordered pass
    entities: []

  - name: RoundSystem
    summary: Owns the round's phases, its clock, the countdown and the throw.
    behaviour: >
      Second in every step, and only while the screen is playing. Takes exactly
      one of three branches, in this order. **Reset first**: on seeing
      Screen.roundResetRequested it clears expired and fetchJustCompleted,
      resets the clock, removes every hazard and the stick, sets phase to
      countdown and fetchCount to zero, raises roundJustStarted, clears the
      request, and does nothing else that step — checking this before expiry is
      what makes a second round possible at all, because expired stays true
      until a reset clears it. **Then expiry**: on seeing Round.expired it sets
      phase to over, clears fetchJustCompleted, and does nothing else — no
      countdown, no fetchCount increment, no throw. **Otherwise** the ordinary
      round logic: drives the phase machine —
      countdown, chasing, carrying, over — deriving carrying from the previous
      step's Carry, since MotionSystem sets Carry after this system has run.
      Steps the countdown a second at a time, appending a countdown event for
      each step's cue, then launches the stick on a trajectory drawn from the
      world's generator and re-targeted until it rests inside the field, clear
      of obstacles and reachable from home. Decrements the clock only while a
      round is running; when it reaches zero it sets expired and leaves the
      phase alone, so motion and scoring still run that step. On seeing
      Round.fetchJustCompleted from the previous step, removes the returned
      stick entity, increments fetchCount, starts the next countdown, sets
      every hazard's avoidedThisFetch and eligibleThisFetch true, and clears
      the flag. Pausing is not its business: the screen changes and it simply
      does not run, so the phase it left is the phase it resumes in.
    responsibilities:
      - The three-branch order: reset, then expiry, then the round
      - The round phase machine, its clock and the expiry rule
      - The countdown, its cue and the machine's throw
      - The stick's whole lifetime, and removing every hazard on a reset
      - Starting each fetch and resetting both avoidance flags
    depends_on:
      - component: World
        interaction: reads Screen and Round; writes Round, the stick entity, Avoidance and Rng; removes hazards on a reset
        style: sync
      - component: Constants
        interaction: round length, countdown step, flight time
        style: sync
      - component: Geometry
        interaction: the reachability check when re-targeting a throw
        style: sync
    dependents:
      - component: Simulation
        interaction: second in the ordered pass
    entities: []

  - name: HazardSystem
    summary: Places the starting hazards and adds one on the cadence, never unfairly.
    behaviour: >
      Third in every step, while the screen is playing and the round is not
      over. Lays out the opening field when it sees a round with no hazards and
      fetchCount zero —
      two obstacles and one distraction, clear of the dog, home, the machine
      and each other, with the dog outside every range. Adds one hazard on each
      cadence boundary until the cap, choosing the type by the stated rule and
      the position by rejection sampling against the same clearances and a
      reachability check between home and the stick. Resolves the chosen type
      from the catalogue once and copies its geometry, behaviour and behaviour
      parameters onto the Hazard row, along with the spawn position those
      behaviours need, so no other system consults the catalogue. Gives a new
      hazard avoidedThisFetch true and eligibleThisFetch true only when the
      round is still in countdown. Moves every hazard by its declared
      behaviour. Draws every random number from the world's generator, never
      from the host.
    responsibilities:
      - Opening layout and timed hazard addition
      - Fairness constraints on every placement
      - Resolving a type to geometry, behaviour and parameters at spawn
      - Setting a new hazard's two avoidance flags
      - Moving hazards by their declared behaviour
    depends_on:
      - component: World
        interaction: reads Round and hazards, adds hazard entities, writes Avoidance, advances Rng
        style: sync
      - component: Constants
        interaction: cadence, cap, clearance margins
        style: sync
      - component: HazardCatalog
        interaction: resolves a type name to geometry, behaviour and parameters
        style: sync
      - component: Geometry
        interaction: clearance and reachability checks
        style: sync
    dependents:
      - component: Simulation
        interaction: third in the ordered pass
    entities: []

  - name: MotionSystem
    summary: Moves the dog, resolves collisions, picks the stick up and detects arrival home.
    behaviour: >
      Fourth in every step, while the screen is playing and the round is not
      over — including during the countdown, because FR3.4 lets the player
      position the dog before the throw. Resolves the held-key set into a direction with
      opposite keys cancelling and duplicate bindings counting once; caps
      diagonal speed to the single-axis maximum; adds the distraction pull for
      every distraction whose range contains the dog; sweeps the dog's path so
      a capped step can never tunnel through an obstacle; clamps to the field.
      Sets facing, the lean frame and the accumulated run distance. On a
      collision, sets the flash and its cooldown, appends a collision event,
      and sets that obstacle's avoidedThisFetch false. Sets a distraction's
      avoidedThisFetch false whenever its range and the dog overlap, whichever
      moved. Then, on the position it has just computed: sets Carry when the
      dog reaches a resting stick, and on a carrying dog reaching home clears
      Carry, sets Round.fetchJustCompleted and appends a fetchCompleted event.
      Clearing Carry in that same move is what stops the next step detecting
      the same completion again.
    responsibilities:
      - Dog movement, collision response and the distraction pull
      - The collision flash, its cooldown and its cue
      - Setting avoidedThisFetch false as it happens
      - Pickup, and completion detection with its carry clear and its flag
    depends_on:
      - component: World
        interaction: reads Screen, positions and hazard geometry, writes movement, carry, sprite, avoidance and the completion flag
        style: sync
      - component: Constants
        interaction: dog speed, field bounds, pull strength, flash timings
        style: sync
      - component: Geometry
        interaction: the swept collision test and the clamp
        style: sync
    dependents:
      - component: Simulation
        interaction: fourth in the ordered pass
    entities: []

  - name: ScoringSystem
    summary: Awards the fetch point and the avoidance points, and resets the score on a new round.
    behaviour: >
      Last in every step, while the screen is playing and the round is not
      over — so a fetch cannot score in the step after the clock ran out,
      though one completing in the expiry step itself still does. Resets Score to
      zero on seeing Round.roundJustStarted, and clears that flag — so the
      reset happens exactly once per round rather than on every step of the
      first countdown. On seeing
      Round.fetchJustCompleted — set by MotionSystem earlier in this same step
      — adds one point plus one for each hazard whose avoidedThisFetch and
      eligibleThisFetch are both still true, so a hazard that appeared
      part-way through scores nothing and one that was touched scores nothing,
      with no clock comparison involved. Never decreases the score. Because it
      runs after motion in the same step, and because expiry is only acted on
      at the start of the following step, a fetch completing in the step the
      clock runs out still scores (FR7.8).
    responsibilities:
      - Both kinds of point
      - The eligibility rule that implements FR7.7
      - Resetting the score exactly once at the start of a round
    depends_on:
      - component: World
        interaction: reads Screen, Round and Avoidance, writes Score and clears Round.roundJustStarted
        style: sync
      - component: Constants
        interaction: points per fetch and per hazard
        style: sync
    dependents:
      - component: Simulation
        interaction: last in the ordered pass
    entities: []

  - name: Simulation
    summary: The fixed-step driver that threads one world through the systems in order and collects the events they raise.
    behaviour: >
      Holds the accumulator. Given a world, an input frame and the real elapsed
      time, it caps that time at the frame-time cap, adds it to the
      accumulator, and runs one ordered pass of the five systems for each whole
      fixed step the accumulator holds, carrying the remainder forward. The
      order is ScreenSystem, RoundSystem, HazardSystem, MotionSystem,
      ScoringSystem and it is fixed; the step contract above says why. Edge
      inputs — the keys pressed this frame and any pointer click — are
      delivered to the first step only, so a frame that runs three steps cannot
      activate a menu item three times; held keys are delivered to every step.
      After each step it takes the entries from Events, appends them to the
      frame's list, and clears Events on the world it carries forward — so the
      list is empty at the top of every step and no system has to clear it.
      Returns the new world, the new accumulator and the frame's events. A
      frame that runs no whole step returns the world unchanged and an empty
      list. Touches no DOM, no canvas and no clock of its own.
    responsibilities:
      - The fixed-step accumulator and the system order
      - Delivering edge inputs to the first step only
      - Collecting and clearing the event list each step
    depends_on:
      - component: World
        interaction: threads the world between systems and clears Events after each step
        style: sync
      - component: ScreenSystem
        interaction: first in the pass
        style: sync
      - component: RoundSystem
        interaction: second in the pass
        style: sync
      - component: HazardSystem
        interaction: third in the pass
        style: sync
      - component: MotionSystem
        interaction: fourth in the pass
        style: sync
      - component: ScoringSystem
        interaction: last in the pass
        style: sync
      - component: Constants
        interaction: the fixed step, the frame-time cap, the valid event kinds
        style: sync
    dependents:
      - component: Shell
        interaction: called once per animation frame; returns the world and the frame's events
    entities: []

  - name: Sprites
    summary: Every pixel grid in the game, plus the palette and the dim palette.
    behaviour: >
      Exports the palette, the dim palette, the pixel-font glyph sets, and the
      sprite grids themselves, keyed by sprite id. Each grid is an array of
      colour indexes into the palette. Dog frames carry their mouth anchor.
      Internally split into field, hazards, dog, stick and font modules so each
      can be edited without touching the others; none of them imports a rule
      module, and no rule module imports any of them.
    responsibilities:
      - Owning every colour and every pixel
      - Keeping field, hazards, dog, stick and font separately editable
    depends_on: []
    dependents:
      - component: Renderer
        interaction: resolves a sprite id to a grid and a palette token to a colour
    entities:
      - name: SpriteGrid
        identifier: spriteId
        attributes: [spriteId, width, height, pixels, mouthAnchor]
      - name: PaletteEntry
        identifier: token
        attributes: [token, hex, dimHex]

  - name: Renderer
    summary: Draws a world onto a 2D context, and changes nothing.
    behaviour: >
      Reads the world directly and paints it. Branches on Screen.screen: the
      menu, the how-to-play diagram, the playing field, the paused overlay, the
      game-over screen, or the too-small message. While playing it paints the
      status bar — score, countdown slot, time, and SOUND ON only when Settings
      says both unmuted and audio actually running — then the field background,
      home, the machine, obstacles, distractions with their two-pixel range
      rings, a loose stick, the dog, a carried stick at the dog's mouth anchor,
      and the flash overlay. Uses the dim palette while paused. Draws at the
      logical 640x360 and knows nothing about scale: the canvas backing store
      is Shell's business. Writes nothing back: running it twice on one world
      leaves that world identical.
    responsibilities:
      - Every pixel put on the canvas, for every screen
      - Draw order and palette selection
      - Being the only module that touches a 2D context
    depends_on:
      - component: World
        interaction: reads everything it draws, including Screen and Settings
        style: sync
      - component: Sprites
        interaction: sprite grids, palettes and glyphs
        style: sync
      - component: HazardCatalog
        interaction: a hazard type's sprite id
        style: sync
      - component: Constants
        interaction: logical canvas size, status bar height
        style: sync
    external_dependencies:
      - name: Canvas 2D context
        kind: other
        purpose: the only drawing surface; supplied by Shell, never created here
    dependents:
      - component: Shell
        interaction: called once per animation frame after the simulation
    entities: []

  - name: InputAdapter
    summary: Turns browser events and host facts into a plain input frame, in logical coordinates.
    behaviour: >
      Keeps the set of currently held keys. Adds on keydown, removes on keyup,
      and clears the whole set on blur, on the tab becoming hidden, and on
      every change of screen. Converts the pointer's client position into
      logical 640x360 coordinates using the scale and canvas origin Shell gives
      it, so no other module does arithmetic on device pixels. Produces an
      immutable input frame carrying the held set, the keys pressed this frame,
      the logical pointer position and click, and the host facts the simulation
      needs but cannot observe: focus lost, tab hidden, viewport below the
      floor, and whether the audio context is running. A key pressed between
      frames is in the very next frame, never the one after. Binds no gameplay
      meaning to any key: it reports what was pressed, not what it means.
    responsibilities:
      - The held-key set and its clearing rules
      - Converting pointer coordinates to logical space
      - One input frame per animation frame, including the host facts
    external_dependencies:
      - name: DOM keyboard and pointer events
        kind: other
        purpose: the source of every input; the only place the game listens to them
    depends_on: []
    dependents:
      - component: Shell
        interaction: given the scale and origin; asked for this frame's input
    entities:
      - name: InputFrame
        identifier: frameId
        attributes: [frameId, heldKeys, pressedKeys, pointerX, pointerY, pointerDown, focusLost, hidden, viewportBelowFloor, audioRunning]

  - name: Audio
    summary: Synthesises the loop and the three cues on demand.
    behaviour: >
      Builds every sound at runtime through the Web Audio API with square,
      triangle and noise oscillators only, at most four voices at once: a
      background loop of at least 20 seconds and three cues for a completed
      fetch, a collision and each countdown step. Starts only after the
      player's first interaction, and reports whether its context is actually
      running so the input frame can carry that fact into the world. Plays what
      Shell asks it to play from the frame's event list, and nothing else. Owns
      no mute flag of its own: mute lives in the world, because the renderer
      has to draw it. Everything here is fire-and-forget — the simulation never
      waits on it and never reads it.
    responsibilities:
      - Synthesising the loop and the cues
      - Reporting whether the audio context is really running
    external_dependencies:
      - name: Web Audio API
        kind: other
        purpose: runtime synthesis, so the repository carries no audio files
    depends_on:
      - component: Constants
        interaction: cue and loop lengths
        style: sync
    dependents:
      - component: Shell
        interaction: told which cues to play; asked whether its context is running
    entities: []

  - name: Shell
    summary: The page: canvas sizing, the animation loop, host facts, and the wiring between everything else.
    behaviour: >
      Creates the initial world from a seed — the one and only time it writes
      to a world — and the canvas to draw it on, and sizes that canvas:
      backing store at the logical size times the integer scale in device
      pixels, CSS size divided by the device pixel ratio, recomputed on resize.
      Gives InputAdapter the current scale and canvas origin so pointer
      positions arrive in logical coordinates. Runs requestAnimationFrame:
      collect the input frame, advance the simulation by the real elapsed time,
      draw the world it gets back, and hand the frame's events to Audio.
      Listens for blur, visibility change and resize and folds each into the
      input frame as a host fact rather than reaching into the world. Shows the
      fullscreen hint when the scale is 1. This is the only module that knows
      the game runs in a browser.
    responsibilities:
      - Canvas creation, sizing and integer scaling
      - The animation loop and its real clock
      - Turning host events into input-frame facts
      - Wiring the other components together
    external_dependencies:
      - name: DOM and requestAnimationFrame
        kind: other
        purpose: the host environment; quarantined here so every other module stays testable in plain Node
    depends_on:
      - component: World
        interaction: creates the initial world from a seed
        style: sync
      - component: Simulation
        interaction: advances the world each frame and receives its events
        style: sync
      - component: Renderer
        interaction: draws the world each frame
        style: sync
      - component: InputAdapter
        interaction: supplies the scale and origin; collects the frame's input
        style: sync
      - component: Audio
        interaction: plays the frame's cues; reads whether its context runs
        style: sync
      - component: Constants
        interaction: logical canvas size and the viewport floor
        style: sync
    dependents: []
    entities:
      - name: ViewMetrics
        identifier: sessionId
        attributes: [sessionId, viewportWidthPx, viewportHeightPx, devicePixelRatio, scale, canvasOriginX, canvasOriginY, belowFloor]
```

## Part B — the human view

### Component diagram

```mermaid
graph TD
  Shell --> World
  Shell --> Simulation
  Shell --> Renderer
  Shell --> InputAdapter
  Shell --> Audio
  Shell --> Constants
  Simulation --> World
  Simulation --> ScreenSystem
  Simulation --> RoundSystem
  Simulation --> HazardSystem
  Simulation --> MotionSystem
  Simulation --> ScoringSystem
  Simulation --> Constants
  ScreenSystem --> World
  ScreenSystem --> Constants
  RoundSystem --> World
  RoundSystem --> Constants
  RoundSystem --> Geometry
  HazardSystem --> World
  HazardSystem --> Constants
  HazardSystem --> HazardCatalog
  HazardSystem --> Geometry
  MotionSystem --> World
  MotionSystem --> Constants
  MotionSystem --> Geometry
  ScoringSystem --> World
  ScoringSystem --> Constants
  Renderer --> World
  Renderer --> Sprites
  Renderer --> HazardCatalog
  Renderer --> Constants
  HazardCatalog --> Constants
  Audio --> Constants
```

<!-- Text fallback: Shell calls World, Simulation, Renderer, InputAdapter,
Audio and Constants. Simulation calls World, Constants and the five systems —
Screen, Round, Hazard, Motion and Scoring. Every system calls World and
Constants; Round, Hazard and Motion also call Geometry, and Hazard also calls
HazardCatalog. Renderer calls World, Sprites, HazardCatalog and Constants.
HazardCatalog and Audio call Constants. World, Geometry, Sprites, InputAdapter
and Constants call nothing. -->

### Component summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| Constants | Every tunable number, the menu rectangles, the event kinds | — | 10 components | Tunables |
| World | The immutable state snapshot, its helpers and the seeded generator | — | Simulation, 5 systems, Renderer, Shell | Entity, Position, Velocity, Facing, Sprite, Carry, Hazard, Avoidance, Round, Score, Screen, Settings, Rng, Events |
| Geometry | Shared overlap, sweep and reachability tests | — | MotionSystem, HazardSystem, RoundSystem | — |
| HazardCatalog | Hazard types as data, plus three behaviours | Constants | HazardSystem, Renderer | HazardType |
| ScreenSystem | Screens, menu selection, mute, pause | World, Constants | Simulation | — |
| RoundSystem | Phases, clock, countdown, the throw, avoidance reset | World, Constants, Geometry | Simulation | — |
| HazardSystem | Placement, cadence, hazard movement | World, Constants, HazardCatalog, Geometry | Simulation | — |
| MotionSystem | Movement, collision, pickup, completion | World, Constants, Geometry | Simulation | — |
| ScoringSystem | Both kinds of point, the score reset | World, Constants | Simulation | — |
| Simulation | Fixed-step driver, system order, event collection | World, 5 systems, Constants | Shell | — |
| Sprites | Every pixel grid, the palettes, the font | — | Renderer | SpriteGrid, PaletteEntry |
| Renderer | Draws a world; changes nothing | World, Sprites, HazardCatalog, Constants | Shell | — |
| InputAdapter | Browser events and host facts to a logical input frame | — | Shell | InputFrame |
| Audio | Synthesised loop and cues | Constants | Shell | — |
| Shell | Canvas, loop, host facts, wiring | World, Simulation, Renderer, InputAdapter, Audio, Constants | — | ViewMetrics |

### Entity ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Tunables | Constants | name | name, value, unit | — |
| Entity | World | id | id, kind | — |
| Position | World | entityId | entityId, x, y | — |
| Velocity | World | entityId | entityId, dx, dy | — |
| Facing | World | entityId | entityId, direction, runDistance, leaning | — |
| Sprite | World | entityId | entityId, spriteId, variant, flashUntilMs, flashCooldownUntilMs | — |
| Carry | World | entityId | entityId, carriedEntityId | — |
| Hazard | World | entityId | entityId, typeName, width, height, collisionKind, rangeRadius, behaviour, behaviourParams, spawnX, spawnY, spawnedAtMs | HazardType (HazardCatalog) |
| Avoidance | World | entityId | entityId, avoidedThisFetch, eligibleThisFetch | — |
| Round | World | name | name, phase, elapsedMs, remainingMs, expired, countdownStep, fetchCount, fetchJustCompleted, roundJustStarted | — |
| Score | World | name | name, points | — |
| Screen | World | name | name, screen, selectedIndex, enterLatched, roundResetRequested | — |
| Settings | World | name | name, muted, audioRunning | — |
| Rng | World | name | name, seed, drawCount | — |
| Events | World | name | name, entries | — |
| HazardType | HazardCatalog | name | name, spriteId, width, height, collisionKind, rangeRadius, behaviour, behaviourParams | — |
| SpriteGrid | Sprites | spriteId | spriteId, width, height, pixels, mouthAnchor | — |
| PaletteEntry | Sprites | token | token, hex, dimHex | — |
| InputFrame | InputAdapter | frameId | frameId, heldKeys, pressedKeys, pointerX, pointerY, pointerDown, focusLost, hidden, viewportBelowFloor, audioRunning | — |
| ViewMetrics | Shell | sessionId | sessionId, viewportWidthPx, viewportHeightPx, devicePixelRatio, scale, canvasOriginX, canvasOriginY, belowFloor | — |

**Singleton resources.** `Round`, `Score`, `Screen`, `Settings`, `Rng` and
`Events` are one-per-world resources, not per-entity tables. Their identifier
is their own literal `name` — `"round"`, `"score"`, and so on — which is the
key they are stored under. Entity ids belong to entities; these are not
entities.

**Avoidance field names.** Exactly two, used by these names everywhere:
`avoidedThisFetch` (false once the dog has touched it this fetch) and
`eligibleThisFetch` (false for a hazard that appeared after the fetch began).
A hazard scores only when both are true.

Attribute shapes only, per this stage's depth. Types, ranges and validation
belong to Functional Design.

### External dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| Renderer | Canvas 2D context | other | The only drawing surface; supplied by Shell, never created here |
| InputAdapter | DOM keyboard and pointer events | other | The source of every input |
| Audio | Web Audio API | other | Runtime synthesis, so the repository carries no audio files |
| Shell | DOM and requestAnimationFrame | other | The host environment, quarantined to one module |

There is no database, no cache, no queue and no third-party service. Four
browser APIs, each used by exactly one component — which is what makes the
other eleven testable in plain Node (NFR6).

### Rationale

| Component | Why it is a separate building block |
|---|---|
| Constants | Distinct change rate: these values change on every playtest while nothing else does. US12.4 asks for exactly this. |
| World | Distinct concern: the shape of state and the arithmetic for deriving it, with no rules in it. Every system depends on it and it depends on nothing, so it can never be the thing that breaks. |
| Geometry | Distinct concern, and a duplication a review found: the collision sweep, the hazard clearance check and the throw re-target are the same predicates. One module means they cannot drift apart. |
| HazardCatalog | Distinct change rate and the seam NFR9 promises: adding the cats touches this file and no other. |
| ScreenSystem | Distinct lifecycle: screens and menus change on input, not on the clock, and they exist when no round is running at all. It is also the only system that runs on every screen. |
| RoundSystem | Distinct lifecycle: it owns the phase machine and the clock that every other system reads but none writes. |
| HazardSystem | Distinct concern: where hazards go and when, which is fairness logic rather than movement logic. |
| MotionSystem | Distinct concern and the most-changed rule set: everything that happens to the dog's position in one step, including the two proximity tests that depend on it. |
| ScoringSystem | Distinct concern with its own edge cases (FR7.7, FR7.8) and its own tests, none of which involve geometry. |
| Simulation | Distinct concern: the accumulator, the system order and the event collection are timing and plumbing, not rules. |
| Sprites | Distinct concern and FR9.2's requirement: the art changes constantly and the rules never follow. |
| Renderer | Distinct concern, and the only module allowed a 2D context. Drawing is also the one part with no automated tests, so its boundary is a test boundary. |
| InputAdapter | Distinct concern: browser event plumbing, the logical-coordinate conversion, and the host facts the simulation needs but cannot observe. |
| Audio | Distinct lifecycle: it starts late, may be blocked, and nothing waits on it. Failure here must not reach the simulation. |
| Shell | Distinct concern: everything about running in a browser, in one place, so the other fourteen stay portable and testable. |

**Alternatives rejected.** Two other decompositions were put to the owner at Q1:
a single `GameRules` component with the other five, and the same split into
nine components by concern. Both were rejected in favour of the
entity-component-system; ADR-001 records why, and what it costs.

## Verification

The catalogue is well-formed on the rules this stage sets:

- 15 components, every name unique.
- Every `component:` and `owned_by` named anywhere is a declared component.
- No component depends on itself.
- `depends_on` and `dependents` are symmetric throughout.
- 20 entities, each owned by exactly one component, each with an identifier.
  Six are singleton resources keyed by their own literal name.
- The one cross-component reference — `Hazard` to `HazardType` — names a
  declared entity under its declared owner. It is a spawn-time copy, not a
  runtime lookup.
- The dependency graph is acyclic: `Shell` → `Simulation` → systems →
  `World`, `Geometry` and `Constants`, with `World`, `Geometry`, `Sprites`,
  `InputAdapter` and `Constants` as leaves.
- Infrastructure appears only under `external_dependencies`.
- Every write is attributed. Ownership is **per field and per entity**, not per
  table: the step contract's "Who writes what" section names every place a
  table or resource has more than one writer — `Position` (owned per entity),
  entity lifetime (created and moved by one system, removed on a reset by
  another), `Rng` (two systems, fixed order), `Avoidance` (three writers at
  disjoint moments), the three handshake flags, and `Events` (append-only for
  two systems, cleared only by `Simulation`) — and states why each is safe.
  The three handshake flags are the only cross-resource writes in the design.
- Every system states the condition under which it runs. `ScreenSystem` runs
  on every screen; `RoundSystem` while the screen is playing; the other three
  while the screen is playing and the round is not over.
- `RoundSystem`'s three branches are ordered and the order is stated, with the
  reason the reset branch must come first (otherwise no second round can ever
  start) and the reason expiry must beat the ordinary logic (otherwise a stick
  launches after time is up).
- Every signal that crosses a system boundary has a stated direction and
  therefore a stated cost: forwards through the pass is same-step, backwards
  is next-step. The three transitions are traced in full, and expiry's
  precedence over starting a new fetch is stated rather than left to
  implementation order.
