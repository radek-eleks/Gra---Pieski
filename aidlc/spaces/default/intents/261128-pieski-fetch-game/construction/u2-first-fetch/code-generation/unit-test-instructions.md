# U2 First fetch — Unit Test Instructions

## The commands

Two, and the split matters. Both run from the workspace root.

**The unit suite:**

```
node --test "test/game/*.test.js" "test/input/*.test.js" "test/repo/eslint-config.test.js"
```

**The benchmark, separately:**

```
node --test "test/perf/step-benchmark.test.js"
```

The benchmark is its own command because it is the only timing-sensitive thing
in the project. Running it inside the same invocation would put it beside the
server tests, which `node --test` runs as parallel processes that spawn real
processes and bind sockets — exactly the contention that makes a timing
assertion flake.

Globs, not bare directories: `node --test test/game/` fails on Node 24, which
treats a directory argument as a module path. U1 learned that one the hard way
and its instructions record it.

For the test-first loop:

```
node --test --watch "test/game/*.test.js" "test/input/*.test.js"
```

The benchmark is **deliberately absent** from the watch command. It will fail
intermittently on a laptop doing other things, and a watch loop that goes red
for reasons unrelated to your edit is a watch loop you stop trusting.

## Framework

Node's built-in runner, `node:test` and `node:assert/strict`. No framework
package, no config file. ESLint arrives as an import only inside
`test/repo/eslint-config.test.js`, which uses its `Linter` API; it is already a
devDependency, so nothing new is installed and SUP4 holds.

## What each file covers

| File | Component | Tests |
|---|---|---|
| `test/game/constants.test.js` | `Constants` | ~6 |
| `test/game/world.test.js` | `World`, `createWorld`, **the C2 shape-conformance test** | ~12 |
| `test/game/rng.test.js` | `src/rng.js` | ~5 |
| `test/game/geometry.test.js` | `Geometry` | ~8 |
| `test/game/scoring-system.test.js` | `ScoringSystem` | ~6 |
| `test/game/round-countdown.test.js` | `RoundSystem` countdown | ~8 |
| `test/game/round-throw.test.js` | `RoundSystem` throw, incl. the 1,000-throw statistical case | ~10 |
| `test/game/round-next.test.js` | `RoundSystem` branch order | ~6 |
| `test/game/motion-movement.test.js` | `MotionSystem` steering | ~10 |
| `test/game/motion-fetch.test.js` | `MotionSystem` pickup and completion | ~12 |
| `test/game/simulation.test.js` | `Simulation`, the driver, `stepsRun` | ~10 |
| `test/game/sprites.test.js` | `Sprites` | ~4 |
| `test/input/edge-buffer.test.js` | `carryEdges` | ~8 |
| `test/input/input-adapter.test.js` | `InputAdapter` | ~8 |
| `test/repo/eslint-config.test.js` | the real `eslint.config.js` | ~10 |
| `test/perf/step-benchmark.test.js` | step cost | ~2 |

About 115 new tests. U1's 126 keep passing; `npm test` runs everything and must
stay green.

## Expected coverage targets

**No line-coverage floor applies to this project**, affirmed in `team.md`.
Test volume follows the Standard strategy — five to eight per component — and
`round-throw`, `motion-fetch` and `world` exceed it because their requirements
are enumerations rather than because more felt better.

Two things carry no automated coverage, and both are deliberate:

- **The renderer**, by the owner's hand-check-only decision. It is the only
  module in U2 with no test at all.
- **`Shell`'s wiring** in `src/main.js` — that `carryEdges` is called on both
  sides of `simulation.run` in the right order. `edge-buffer.test.js` pins the
  logic; nothing pins the plumbing.

Both are checked by hand in Chrome, Edge and Firefox and recorded in the pull
request.

## Mocking and stubbing

Still almost none, and for the same reason as U1: the things worth testing take
values and return values.

- **The systems take a world and return a world.** Tests build world literals
  and assert on the returned one. No mocks, no fakes, no test doubles.
- **Time is an argument.** `nowMs` and the fixed step are passed in, so a test
  advances a countdown by calling the system 180 times rather than waiting
  three seconds.
- **Randomness is a seed.** `Rng` is deterministic, so a throw test asserts on
  an exact landing position for a known seed, and the statistical test runs
  1,000 draws from one seed rather than sampling real randomness.
- **`InputAdapter` is tested through a fake event source** — a plain object
  with `addEventListener` that records handlers so the test can invoke them.
  That is the one stub in U2, and it exists because the alternative is a DOM.
- **The benchmark** uses the real systems on a synthetic world. Mocking there
  would measure the mock.

## Test data management

No fixtures directory, no database, no golden files.

- **World literals live in the test that uses them**, built by a small helper
  in `test/helpers/` so each test states only the fields it cares about. That
  helper is in `test/helpers/` and **not** directly under `test/`, because on
  Node 24 any `.js` under `test/` is executed as a test file.
- **The C2 shape test owns the canonical field list.** It is the one place the
  full world shape is written down, which is what makes it the guard against a
  renamed field.
- **Seeds are literals** in the tests that use them, named for what they
  produce — `SEED_THROW_NEAR_HOME` rather than `1234`.

## A note on the statistical test

`round-throw.test.js` runs 1,000 throws from a fixed seed and asserts every one
lands inside the inset field and inside the distance band. It is deterministic
despite looking statistical, because the generator is seeded — the same 1,000
throws every run.

It exists because the rule it tests was **wrong once already**: an earlier
design clamped out-of-bounds throws instead of re-targeting them, which a
200,000-sample simulation showed delivered a 200 px mean against a specified
280–420 band. A spot-check of three throws would not have caught that. This
test would.
