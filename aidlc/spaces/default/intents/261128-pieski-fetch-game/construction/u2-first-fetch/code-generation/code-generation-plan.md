# U2 First fetch — Code Generation Plan

## Summary

- Builds: the walking skeleton — countdown, machine throw, steerable dog, pickup, carry home, score
- Touches: `src/` (world, systems, input, shell, sprites), `test/game/`, `test/input/`, `test/perf/`, `eslint.config.js`, `index.html`, `test/repo/`
- Tests: about 110 new unit and integration tests across 14 files, written test-first

## Why there is no `Adds:` line

U2 adds world state — a `Stick` component, `Round.countdownMsRemaining`, a
second `Rng` stream — but none of it is the developer's own invention. Each is
specified in `../functional-design/functional-spec.md` as a named amendment to
contract C2, so nothing here is added that nothing upstream asks for, and this
plan has no `## Assumptions` section.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "team",
  "ordering": "For each behaviour, write a failing test first and then the code that makes it pass, working layer by layer — game state and scoring first, then input and throw handling, then the render and game-loop wiring — so no production code in a layer is written before a test that fails without it.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: tdd\n- **Ordering**: For each behaviour, write a failing test first and then the code\n  that makes it pass, working layer by layer — game state and scoring first,\n  then input and throw handling, then the render and game-loop wiring — so no\n  production code in a layer is written before a test that fails without it.\n- **Methodology evidence**: Test-first is the owner's affirmed choice at the\n  practices interview, not a carried-forward default. `org.md`'s unaffirmed\n  default is `test-after` and the lead's draft proposed it; the owner chose TDD\n  instead, so test-after no longer holds for this project. The choice also suits\n  the work: the game's rules — scoring model, difficulty, end condition — are\n  still being chosen, and writing the test first is how each rule gets pinned\n  down before the code that implements it exists.\n- **No line-coverage floor is affirmed.** No coverage percentage applies to this\n  project. Test volume and types follow the active Test Strategy, **Standard**,\n  and the suite must stay green. Scope `classic` adds no extra new-test floor\n  and sets no percentage either; scope floors are additive and never reduce the\n  selected strategy.\n- Target of the suite — the deterministic parts, asserted on values rather than\n  on appearance: scoring, the game-over or end condition, throw-to-landing\n  computation, fetch-completion detection, and restart returning state to its\n  initial values.\n- Exclusion for v1: no automated browser-driving or visual regression tests.\n  Rendering and feel are checked by hand in Chrome, Edge and Firefox, and the\n  result is written into the pull request's \"How tested\" section, which\n  `.github/pull_request_template.md` already asks for.\n- Tests are committed to this repository alongside the code.\n- The test runner is conditional on the stack choice. Whatever is chosen must be\n  free and runnable with one local command, and must support a test-first loop\n  (a fast watch or re-run mode); for a JavaScript or TypeScript browser game\n  that is a runner such as Vitest or the Node built-in test runner.\n- Per `org.md`, an affirmed quality target is not weakened to make a step pass."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:adc5636df5e768e9d10c1d48df1785779abe9232520598b22967e718bd583c3f",
  "contract_sha256": "sha256:293bbe2608f87e7a3d8a25b77f501ae94c75b5d5df564cc659b4b378799c1dac"
}
```

**Three of the contract's five named layers do not exist in U2.** There is no
data model, no repository or data-access layer, and no API endpoint. The
contract's generic step list is mapped onto this Unit's real layers below,
which the `ordering` field describes almost word for word.

## How this plan is ordered

The Testing Contract resolves to **TDD**, Standard strategy, no coverage floor.
The affirmed layer order is written for this Unit almost word for word: *"game
state and scoring first, then input and throw handling, then the render and
game-loop wiring"*. Steps 2 to 10 are the first clause, 11 to 13 the second,
14 to 18 the third.

Steps 1 and 19 to 20 are the repository guards and the finish.

Every behavioural step is Red — a failing test with its output recorded — then
Green, then Refactor while green.

---

## Step 1 — Repository guards, before any game code

- [x] `eslint.config.js`: shared constants `IMPORT_SELECTORS_SRC`,
      `IMPORT_SELECTORS_NODE`, `ALIAS_SELECTORS`, `NETWORK_GLOBALS`,
      `STORAGE_GLOBALS`, `CLOCK_GLOBALS`, `DOM_GLOBALS`, `RESTRICTED_PROPERTIES`
      (U1's list **plus** `Math.random`), each spread into every block that
      sets its rule key
- [x] Scope inverted: all of `src/**` restricted; relax `src/main.js` and
      `src/shell/**` (which also declare `requestAnimationFrame`, `performance`,
      `KeyboardEvent`, `HTMLElement`); relax `no-magic-numbers` only for
      `src/rng.js` and `src/sprites/**`; `test/**` exempt from the import rule
- [x] `noInlineConfig: true` and `reportUnusedDisableDirectives` for `src/**`
- [x] `test/repo/eslint-config.test.js` — Red, then Green: load the **real**
      config through ESLint's `Linter`, pass `cwd` explicitly, use
      forward-slash virtual filenames, and assert the per-scope table in
      `../nfr-design/performance-design.md` — **with a positive control per
      scope**, so a "must be allowed" row cannot pass because no block matched
- [x] `test/repo/served-files.test.js`: remove `FORBIDDEN_APIS` from the `.js`
      pass **and nothing else**; keep the URL patterns on `.js` and
      `index.html`; add the two cases — a comment containing `fetch (` passes,
      a real `fetch(` call fails
- [x] Create `test/helpers/` for shared fixtures, since any `.js` directly
      under `test/` is executed as a test

Serves NFR2.4, NFR5.4, NFR5.6, NFR7.4. These come first because every later
step is written under them.

## Step 2 — `Constants` and `World` — Red

- [x] `test/game/constants.test.js`: the eleven U2 constants exist with their
      specified values; units are named
- [x] `test/game/world.test.js`: `createWorld(seed)` returns a world born
      **mid-countdown** — `screen: "playing"`, `phase: "countdown"`,
      `countdownStep: 3`, `countdownMsRemaining: 1000`, `fetchCount: 0`,
      `points: 0`, dog at home with zero velocity, **no stick entity**
- [x] The C2 shape-conformance test: the full `established_in_u2` field set,
      with types, on a fresh world and on a stepped world
- [x] Record the failing output

Serves contract C2 and C11's `createWorld`. The shape test is the one thing
U2 must not ship without — it is what makes additive-only enforceable.

## Step 3 — `Constants` and `World` — Green

- [x] `src/constants.js`, `src/world.js` with the component tables and the
      with-changes helpers

## Step 4 — `Rng` — Red, then Green

- [x] `test/game/rng.test.js`: the same seed produces the same sequence across
      runs; `draw` returns a value and the next state and mutates nothing; the
      two streams (`seed`/`drawCount` and the U4 `hazardSeed` pair) are
      independent
- [x] `src/rng.js` — mulberry32, its own file for the `no-magic-numbers`
      relaxation, reading no entropy source

Serves NFR5.5 and ADR-006.

## Step 5 — `Geometry` — Red, then Green

- [x] `test/game/geometry.test.js`: `clampToField` with the dog's half-width
      inset; `withinRadius`; `distance`. Every bound is an **argument** —
      `Geometry` imports nothing, not even `Constants`
- [x] `src/geometry.js`

## Step 6 — `ScoringSystem` — Red, then Green

- [x] `test/game/scoring-system.test.js`: a set `fetchJustCompleted` adds
      exactly one point; an unset flag adds none; the score never decreases;
      the system runs only when `screen === "playing"` and `phase !== "over"`
- [x] `src/systems/scoring-system.js`

Serves AC7.1.1, AC7.1.3. Scoring comes before the systems that feed it,
because the affirmed order puts scoring first and because it is the simplest
reader of the handshake flag.

## Step 7 — `RoundSystem`, countdown — Red, then Green

- [x] `test/game/round-countdown.test.js`: the step clock decrements by the
      fixed step and **adds** `COUNTDOWN_STEP_MS` back rather than reassigning,
      so three steps are exactly 180 fixed steps; `countdownStep` reads 3, 2, 1;
      a `countdownTick` event is appended as each step **begins**, carrying its
      number; the dog may move throughout
- [x] `src/systems/round-system.js` — countdown branch only

Serves AC3.1.1, AC3.1.4.

## Step 8 — `RoundSystem`, the throw — Red, then Green

- [x] `test/game/round-throw.test.js`: at `countdownStep` zero exactly one
      stick entity is created at the thrower, `state: "flight"`, with a resting
      place chosen by **rejection sampling** — a uniform point in the field
      inset by `FIELD_MARGIN_PX`, accepted when its distance from home is in
      [280, 420], retried up to `THROW_RETRY_LIMIT`, with the deterministic
      fallback at (464, 91) if all fail
- [x] A statistical test over a fixed seed: 1,000 throws all land inside the
      inset field and inside the distance band
- [x] Flight interpolates to the resting place over `STICK_FLIGHT_MS`, then
      `state` becomes `"rest"`
- [x] `src/systems/round-system.js` — throw branch

Serves AC3.1.2, AC3.2.2. **Not clamping**: the clamp rule was measured to
deliver 86% clamped throws, a 200 px mean and the rejected "Fast" rhythm.

## Step 9 — `MotionSystem`, movement — Red, then Green

- [x] `test/game/motion-movement.test.js`: held right moves +x at
      `DOG_SPEED_PX_PER_S`; release sets velocity zero; diagonal is normalised
      to the single-axis maximum; `W` and `↑` together are one input; opposite
      keys cancel on that axis; the dog's **centre** clamps inset by half its
      width
- [x] `src/systems/motion-system.js` — movement only

Serves AC4.1.1 to AC4.1.4.

## Step 10 — `MotionSystem`, pickup and completion — Red, then Green

- [x] `test/game/motion-fetch.test.js`, and the **internal order is the rule**:
      move, then pickup, then completion
- [x] Pickup requires `Carry` absent **and** `Stick.state === "rest"` — a stick
      in flight crossing the dog does nothing (AC5.1.2)
- [x] Pickup sets `Carry`, sets the carrying sprite variant, sets
      `phase: "carrying"`; the stick entity **persists** (AC5.1.1)
- [x] Re-crossing the pickup point while carrying changes nothing (AC5.1.3)
- [x] Completion clears `Carry`, sets `fetchJustCompleted`, appends
      `fetchCompleted` (AC5.2.1) — and **clearing `Carry` is what stops it
      firing every step**
- [x] **A stick at rest on home is picked up and completed in one step**,
      scoring exactly once (AC5.2.3)
- [x] `src/systems/motion-system.js` — pickup and completion

## Step 11 — The systems layer — Refactor

- [x] `test/game/round-next.test.js` first: `RoundSystem`'s branch order —
      `fetchJustCompleted` is checked **before** the phase is read, so a stale
      phase cannot steer the branch; it removes the returned stick, increments
      `fetchCount`, starts the next countdown and clears the flag (AC3.2.1)
- [x] Identity assertions: a no-op system returns its input **by reference**;
      `MotionSystem`'s output keeps `score`, `round` and `rng` by reference
      (NFR2.2)
- [x] Tidy while green

## Step 12 — `Simulation` and the driver — Red, then Green

- [x] `test/game/simulation.test.js`: the five systems run in the C3 order with
      their run conditions; `Events` is empty at the top of every step; the
      driver returns `{ world, accumulatorMs, events, stepsRun }` — **the
      `stepsRun` amendment to C11**
- [x] One 50 ms frame runs three whole steps and leaves the remainder
- [x] A 60-second frame runs exactly **15** steps — the literal, by repeated
      subtraction. `Math.floor(250 / (1000/60))` is 14 and must not be used
- [x] A frame shorter than one step runs **zero** steps and returns the world
      unchanged
- [x] `src/simulation.js`

Serves NFR2.3, NFR2.5, AC9.1.3's structural half.

## Step 13 — Input: edge carry and the tap latch — Red, then Green

- [x] `test/input/edge-buffer.test.js`: `carryEdges(pending, arriving, stepsRun = 0)`
      — union when no step ran, cleared when one did; a press surviving three
      consecutive zero-step frames is delivered **once**; a tap latched and
      carried the same way, so a tap in a zero-step frame is not lost
- [x] `test/input/input-adapter.test.js`: logical key names, never
      `KeyboardEvent.code`; `drainPresses()` empties its own buffer; a key
      pressed since the last sample is latched into that frame's `heldKeys`
      even if already released; `preventDefault` on the four arrows and `Space`
- [x] `src/input/edge-buffer.js` (pure), `src/shell/input-adapter.js` (edge)

Serves NFR3.1, NFR3.2, AC4.1.5. The adapter is in `src/shell/` because it needs
`addEventListener`; the buffer is pure and stays outside the relaxation.

## Step 14 — The benchmark — Red, then Green

- [x] `test/perf/step-benchmark.test.js`, **its own file** so `node --test`'s
      parallelism does not run it beside the server tests
- [x] Warm up 5,000 steps, then **interleaved batches** — two entities, ten,
      two, ten — comparing **medians**: the ten-entity median under 3x the
      two-entity median, and under 0.05 ms absolute
- [x] Excluded from the watch command, because it will flake on a busy laptop

Serves NFR2.1.

## Step 15 — `Sprites`, placeholders — Red, then Green

- [x] `test/game/sprites.test.js`: every `spriteId` the renderer asks for
      resolves; every grid's pixel count equals width times height
- [x] `src/sprites/` — field, dog, stick modules at their **final dimensions**,
      with placeholder pixels. U5 repaints them; it may not resize them

## Step 16 — `Renderer` — Green only, no test

- [x] `src/renderer.js`: the playing branch, drawing field, home, thrower,
      stick (flight, rest or carried at the mouth anchor), dog, then the status
      bar. Reads the world; writes nothing

**No test, by the owner's hand-check-only decision.** This is the only module
in U2 with no automated coverage.

## Step 17 — `Shell`, the loop and the error boundary — Green

- [x] `src/main.js`: cap, `drainPresses`, `carryEdges`, `simulation.run`,
      `carryEdges` with `stepsRun`, `renderer.draw` — in that order
- [x] The error boundary: stops the loop, does **not** re-arm
      `requestAnimationFrame`, shows a hidden element in `index.html` rather
      than drawing on a context that may be what threw, falls back to
      `document.body` then `console.error`, is idempotent, and detaches
      listeners
- [x] `InputAdapter` and the existing `resize` handler route to it via an
      `onFatal` callback; start-up is inside it too
- [x] `index.html`: add the hidden message element

## Step 18 — Wire it up and see it run

- [x] The game runs: open the server's address and watch a countdown, a throw,
      a dog that steers, a pickup, a carry home, and a score of 1

## Step 19 — Whole suite green, lint, format

- [x] Run U2's scoped command and the benchmark; all pass
- [x] `npm run format` then `format:check` and `lint`, fixing what they report
      **without weakening a rule**
- [x] Run the **full** `npm test` — U1's 126 tests must still pass

## Step 20 — The hand-check

- [ ] Chrome, Edge and Firefox: one full throw–fetch cycle in each, the score
      rising by exactly 1, a second throw possible. Record it for the pull
      request's "How tested" section

Serves NFR1.2, AC9.1.1, AC5.2.2, AC7.1.2 — the criteria the owner chose to
leave hand-checked.

## Traceability

| Step | Serves |
|---|---|
| 1 | NFR2.4, NFR5.4, NFR5.6, NFR7.4 |
| 2–3 | C2, C11, the shape-conformance test |
| 4 | NFR5.5, ADR-006 |
| 5 | C12 |
| 6 | AC7.1.1, AC7.1.3 |
| 7 | AC3.1.1, AC3.1.4 |
| 8 | AC3.1.2, AC3.2.2 |
| 9 | AC4.1.1–AC4.1.4 |
| 10 | AC5.1.1–AC5.1.3, AC5.2.1, AC5.2.3 |
| 11 | AC3.2.1, NFR2.2 |
| 12 | NFR2.3, NFR2.5, AC9.1.3 |
| 13 | NFR3.1, NFR3.2, AC4.1.5 |
| 14 | NFR2.1 |
| 15–16 | AC9.1.1's draw set |
| 17 | NFR1.2's error path |
| 18–20 | The walking-skeleton pass criterion |

## What this plan does not build

No clock, no game-over, no menu, no restart, no pause — those are U3. No
hazards, no second point — U4. No real art and no sound — U5. The slice offers
sticks until the page is closed, which is correct: FR2's round clock belongs to
U3.
