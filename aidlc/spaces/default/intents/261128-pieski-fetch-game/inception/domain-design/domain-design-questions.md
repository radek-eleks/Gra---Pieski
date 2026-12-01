# Domain Design — Questions

**Mode:** guided

These are the structural decisions. Everything they rest on is settled: vanilla
JavaScript ES modules on a canvas, no framework, no build step; pure game logic
in modules that import no DOM and no canvas (NFR6); tests first (TDD); field,
obstacles and dog as separately workable sprite modules (FR9.2); every tunable
number in one place (US12.4).

What is still open is how the code is cut up, and these five choices decide
how it feels to write and to test.

---

## Q1. [architect] How should the code be divided into components?

The affirmed Code Style rule already separates pure logic from rendering and
input. This asks how to cut the pure logic itself.

A. By concern — `GameRules` (every rule: movement, collision, scoring, timing,
   hazards), `Renderer`, `Input`, `Audio`, `GameLoop`, `Constants`. Six
   components, one of them large. Simplest to navigate; `GameRules` ends up
   owning most of the game and grows as the cats and later features land.
B. By concern, with the rules split — as above but `GameRules` becomes four:
   `Round` (timer, countdown, state machine), `Motion` (dog movement,
   collision, the distraction pull), `Hazards` (placement, cadence, types) and
   `Scoring` (fetch points, avoidance, the clean slate). Nine components. Each
   is small and separately testable; more files and more wiring between them.
C. Entity-component-system — a generic entity store with systems that act on
   it. The orthodox game-engine answer. Most flexible for adding the cats and
   anything else later; also the most machinery for a game with one dog, one
   stick and eight hazards, and the least obvious to read cold.
X. Other (please specify)

[Answer]: C

## Q2. [architect] How does game state change?

TDD is affirmed, so how state mutates decides what a test looks like.

A. Immutable state, pure step function — `nextState = step(state, input, dt)`.
   State is a plain object nobody mutates; each step returns a new one. A test
   is one call and one comparison, with no setup and no teardown, and the whole
   round is reproducible from a seed. Costs some object allocation each frame
   and a discipline the language does not enforce.
B. Mutable state object, methods that change it — `game.update(input, dt)`
   mutates in place. Familiar, less garbage per frame, and the obvious shape
   for a game loop. Tests need setup and have to assert on the object after the
   fact; accidental shared references are harder to spot.
C. Mutable state, but snapshots for tests — B, plus a `snapshot()` that returns
   a frozen copy. A middle path that costs a second way of reading state.
X. Other (please specify)

[Answer]: A

## Q3. [architect] Fixed or variable time step?

FR11.4 already caps a frame at 50 ms. This asks what happens inside that cap.

A. Fixed time step with an accumulator — the simulation always advances in
   equal slices (say 1/60 s), however long the frame took; leftover time
   carries to the next frame. The same inputs always give the same result,
   which makes every timing test exact and makes a replay possible later.
   Slightly more loop code, and rendering interpolates between slices or
   accepts up to one slice of lag.
B. Variable time step — the simulation advances by however long the last frame
   actually took, capped at 50 ms. Less code and perfectly smooth. Results
   depend on frame rate, so a timing test has to allow tolerance and two
   machines can score differently on identical play.
X. Other (please specify)

[Answer]: A

## Q4. [architect] How are hazard types defined?

US12.3 promises that adding the cats later is a sprite and a row, not a
restructure. This is the mechanism behind that promise.

A. Data-driven registry — each hazard type is a plain record: a name, a sprite
   reference, a size, and a behaviour function picked from a small set
   (`static`, `patrol`, `wander`). Adding the cats is appending a record.
   Behaviours beyond that set need a new behaviour function, which is a code
   change in one named place.
B. One module per hazard type, behind a common interface — `obstacle.js`,
   `distraction.js`, later `cat.js`, each exporting the same functions. Adding
   a type is adding a file and one import. More room per type; more places to
   keep consistent.
C. Both — a registry of records for the simple cases, with an escape to a
   dedicated module for a type that needs real behaviour. The most flexible
   and the only one with two ways to do the same thing.
X. Other (please specify)

[Answer]: A

## Q5. [architect] How does the renderer learn what to draw?

The mockups assert on a "draw list" in several acceptance criteria (AC9.1.1,
AC5.2.2, AC11.1.3). This decides whether that list is a real thing.

A. The renderer reads state directly — it takes the state object and draws
   from it. Simplest, and nothing stands between the two. The draw-list
   criteria then have to be checked by eye, because there is no list to
   inspect.
B. State is turned into a draw list, then the list is drawn — a pure function
   produces an ordered list of `{sprite, x, y, variant}` records, and a thin
   drawing routine walks it. The acceptance criteria that talk about a draw
   list become real automated tests in plain Node, and the drawing routine
   shrinks to something barely worth testing. One more layer to hold in mind.
X. Other (please specify)

[Answer]: A

> Consequence recorded in `decisions.md` (ADR-005): AC9.1.1, AC5.2.2 and
> AC11.1.3 assert on a draw list that will not exist. They become
> **(hand-checked)** criteria paired with assertions on the world state behind
> them.
