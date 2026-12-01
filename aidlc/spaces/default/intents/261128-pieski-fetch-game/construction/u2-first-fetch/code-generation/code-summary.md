# U2 First fetch — Code Summary

**422 tests pass, 0 fail, 0 skipped**, across the whole project — U1's 126 plus
U2's. Lint and format clean. Verified independently of the build agent's
report by running `npm test`, `npm run lint` and `npm run format:check` after
it finished.

The build produced 414 passing. Eight more were added and **one real gameplay
bug fixed** after the code review — see **Fixed after review** below.

## Fixed after review

### A stuck WASD key, which the owner would have hit within seconds

`event.key` reports the **character**, so a letter arrives as `w` or `W`
depending on Shift and Caps Lock — and those can change between the keydown and
the keyup. `InputAdapter` stored the raw value and deleted the raw value, so
`W` stayed held forever once the keyup reported `w`, and **the dog ran into the
wall until the same key was pressed and released identically again.**

Two sequences trigger it, both ordinary: hold `W`, tap Shift, release; or press
Shift, press `W`, release Shift, release `W`. Arrow keys are unaffected, so it
would have looked like WASD was broken and the arrows were fine.

Fixed by normalising single-character keys to lower case on both add and
delete — which still tracks each physical key separately, so releasing
`ArrowUp` does not also release a held `W`.

**Proven, not assumed.** Four regression tests were added, then the fix was
reverted: **3 of them failed**. With the fix restored, 27 pass.

### Nothing tested a complete fetch

Every other test builds a hand-made world and calls one system. That is right
for pinning a rule, but it left **the owner's own pass criterion** — one
throw–fetch cycle, score rising by exactly 1, a second throw possible — resting
on a smoke check.

`test/game/fetch-cycle.test.js` now drives the real `run` loop with held keys,
steering the dog as a player would: one fetch scores exactly 1 with
`fetchCount` 1 and nothing carried; a second scores exactly one more; standing
still for 600 steps scores nothing; and ten fetches land inside a plausible
time range, which guards the throw rule against regressing to something that
drops the stick next to home.

Writing it surfaced a detail worth recording: the helper first stopped the
moment the score moved and caught the world **mid-handshake** —
`ScoringSystem` adds the point in the step the fetch completes, but
`RoundSystem` increments `fetchCount` on the step after, because it runs
earlier in the pass and cannot see the flag until then. The test now runs one
settling frame, and says why.

The scoped runs: the unit suite is **227 passing**; the benchmark passes with a
measured ratio of **1.04** against a limit of 3, and 0.00126 ms per step at ten
entities against a 0.05 ms bound.

**The walking skeleton exists.** 19 of 20 plan steps are complete. Step 20 —
the hand-check in Chrome, Edge and Firefox — needs a person and is the owner's
stop.

## Files created

| Area | Files |
|---|---|
| World and rules | `src/constants.js`, `src/world.js`, `src/rng.js`, `src/geometry.js`, `src/simulation.js` |
| Systems | `src/systems/`: `round-system.js`, `motion-system.js`, `scoring-system.js`, plus `screen-system.js` and `hazard-system.js` as no-ops |
| Input | `src/input/edge-buffer.js` (pure), `src/shell/input-adapter.js` (edge) |
| Drawing | `src/renderer.js`, `src/sprites/`: `index.js`, `palette.js`, `grid.js`, `font.js`, `field.js`, `dog.js`, `stick.js` |
| Tests | 13 files in `test/game/`, 2 in `test/input/`, `test/perf/step-benchmark.test.js`, `test/repo/eslint-config.test.js`, `test/helpers/lint.js` |
| Modified | `eslint.config.js` (rewritten), `index.html` (hidden `#fatal` element), `src/main.js` (replaces U1's), `test/repo/served-files.test.js` |

## Three findings that change what upstream said

Each was reported by the build agent and **confirmed here by running it**, not
taken on trust. The first needs the owner's decision.

### A third floating-point fact, and the one that needed a new constant

`TIME_EPSILON_MS = 1e-6` was added to `Constants` and used at every time
boundary. Reproduced independently:

| Loop | Result |
|---|---|
| One countdown number, `while (rem > 0)` | **61** steps — after 60 subtractions 8.6e-13 ms remains, so it loops once more |
| The same with the epsilon | **60** steps, as specified |
| A 50 ms frame, `while (acc >= STEP)` | **2** steps |
| The same with the epsilon | **3** steps |

The second pair is the sharp one: `3 × STEP` is **exactly** 50 in floating
point, so a 50 ms frame genuinely contains three steps — but repeated
subtraction leaves `acc` four parts in a quadrillion below `STEP`, and the
third comparison fails. Without the epsilon the countdown takes 181 steps
instead of 180, and the plan's own "a 50 ms frame runs three steps" test
would fail against correct code.

This is a **third** floating-point trap in this Unit, after `Math.floor(250 /
step)` giving 14 and the 15-step cap. Two were documented; this one was not.

**Assessment**: the fix is sound and the magnitude is right. 1e-6 ms is ten
million times smaller than the 16.67 ms step, so it cannot mask a real timing
error — it can only absorb accumulated representation error. It belongs in
`Constants` under C5, and C5's established list needs it. **Owner sign-off
noted as outstanding.**

### The ESLint selectors in the design could not parse

`security-design.md` wrote the import selectors with regex literals containing
an unescaped `/`. esquery rejects those, so the selectors as designed would not
have loaded at all. The build wrote the slash as `\x2F` and verified it by
running ESLint.

A design error found only because someone executed it, which is the argument
for the fixture tests existing in the first place.

### The simulation clock had nowhere to live

`functional-spec.md` requires the driver to advance `nowMs` only on playing
steps, but contract C2 has no field to hold it. The build added it as a fifth
driver argument with a returned `clockMs`, held by `Shell` beside the
accumulator — a C11 signature addition rather than a world field.

Defensible, and consistent with `stepsRun` already being a returned value
rather than world state. Whether the clock belongs in the world instead is a
C2 question the owner may want to settle before U3 depends on it.

## Deviations from the plan

| # | Deviation | Reason |
|---|---|---|
| 1 | `phase` returns to `"chasing"` for one step after a completion, not straight to `"countdown"` | `phase` follows `Carry`, and `RoundSystem` sets the countdown on the **next** step because it reads the completion flag first. The state diagram in `functional-spec.md` shows the two-step path as one edge |
| 2 | `MotionSystem` pickup also requires `fetchJustCompleted` unset | Redundant in the real pipeline, where `RoundSystem` removes the stick first. Without it a **unit test** in isolation shows a second pickup and completion. Defensive, not required by the spec |
| 3 | `Geometry` has `clampToField`, `withinRadius`, `distance` — not `sweep` or `overlaps` | The plan named three; contract C12 lists five as established in U2. **U4 will need the other two.** Flagged, not built |
| 4 | Sprite modules are `index`, `palette`, `grid`, `font`, `field`, `dog`, `stick` | The plan named field, dog and stick. `font` is required by C8 for the score digits and the plan omitted it; the rest are the registry and palette |
| 5 | The field is one palette colour drawn as a rectangle, not a 640x320 pixel array | A full-field pixel grid would be 204,800 entries of one value |
| 6 | `Renderer.draw(ctx, world)` — no `viewMetrics` | Contract **C7 specifies three arguments.** The renderer never uses the third, and lint flags unused parameters. The canvas transform is set in `main.js` after each resize instead |
| 7 | The benchmark and the sprite test had **no recorded red run** | The code they test already existed when the files were written. A TDD deviation, reported rather than concealed |
| 8 | `test/game/systems-identity.test.js` and `test/helpers/lint.js` added | The plan's Step 11 identity assertions and Step 1 fixture helper had no named file |
| 9 | The first cycle emits **two** `countdownTick` events, not three | The world is born already at `countdownStep: 3`, so no "begins" event fires for it. Later cycles emit three. `functional-spec.md` says three a cycle, which is wrong for the first. Matters for U5's audio |
| 10 | `Space` is named `'space'`, not a C4 logical name | C4's vocabulary is `confirm`, `back`, `mute`. `Space` does nothing in U2 (FR4.5), so it costs nothing now — but **U3 must rename or map it** when the menu arrives. Found by review, not by the build |
| 11 | `renderer.js` ignores `Sprite.variant` and `spriteId` | `drawDog` and `drawStick` hard-code their sprite, so the carrying variant has no visible effect. Acceptable for placeholder pixels, and U5 owns the art — but the carrying dog will not *read* as carrying until then, which the owner will see at the hand-check |

## Three gaps the review found that are recorded, not closed

| Gap | Why it is left |
|---|---|
| **Lint holes beyond the spec**: `eval("Date.now()")`, `new Function(...)`, `const M = Math; M.random()`, `Reflect.get(Math,'random')`, `new Intl.DateTimeFormat()`, and importing a shell module from a simulation module all pass lint | The design's own claim was already softened to "cannot reach the browser **by accident**". `no-eval` and `no-new-func` would close two of them cheaply and are worth adding; an import-direction rule is a bigger piece. None is a slip a developer makes without noticing |
| **`eslint-config.test.js` asserts less than the design implies** — `crypto`, `setTimeout`, `process` under systems, and several shell rows, are not covered | The reviewer probed all of them by hand against the real config and they **do** report, so the configuration is correct today. The regression guard is thinner than the design claims |
| **The benchmark guards little** — no system iterates entities, so the filler rows are never read and the ratio can hardly fail | It measured 1.04 against a bound of 3. It becomes a real guard in U4, where eight hazards actually get iterated |

## Tests written but not executed

None. Every test written in this Unit ran and passed on this machine.

## Verification not performed

**Step 20 — the hand-check in Chrome, Edge and Firefox — has not been done.**
It is the owner's walking-skeleton stop and the only evidence for NFR1.2,
AC9.1.1, AC5.2.2 and AC7.1.2.

The build agent did run a smoke check in the in-app browser pane with
synthetic key events: the full cycle ran — countdown, launch, rest, pickup,
carry, completion — the score went 0 to 1, and the live status-bar pixels
matched a render of score 1 exactly. That is real evidence the loop closes.
It is **not** the three-browser check, and it is not the owner playing it.

## Open items for the owner

- **Sign off the epsilon** (`TIME_EPSILON_MS`), or say the countdown should
  take 181 steps.
- **Decide where the simulation clock lives** — driver argument, as built, or a
  world field with a C2 amendment.
- **Confirm the first cycle's two ticks** are acceptable, or ask for a tick on
  the opening 3.
- **Play it.** One throw–fetch cycle in Chrome, Edge and Firefox, score rising
  by exactly 1, a second throw possible.
