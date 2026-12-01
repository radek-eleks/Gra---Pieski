# U2 First fetch — Performance Design

How the targets in `../nfr-requirements/performance-requirements.md` are built.
A design, not an implementation: snippets are illustrative shapes.

Two of these are genuine design work — the zero-step frame and what a step
actually copies. The rest is small.

## The frame, end to end

```js
// illustrative shape, in Shell (src/main.js)
function frame(nowMs) {
  const frameMs = Math.min(nowMs - lastMs, FRAME_TIME_CAP_MS);   // NFR2.3
  lastMs = nowMs;
  pending = carryEdges(pending, inputAdapter.drainPresses());    // pure, tested
  const inputFrame = inputAdapter.frame(pending);
  const out = simulation.run(world, inputFrame, frameMs, accumulator);
  pending = carryEdges(pending, [], out.stepsRun);               // NFR3.1
  world = out.world; accumulator = out.accumulatorMs;
  renderer.draw(ctx, world, viewMetrics);
}
```

The cap is applied to `frameMs` **before** it reaches the accumulator, so the
accumulator can never hold more than `FRAME_TIME_CAP_MS` of debt.

**That is 15 steps, and the arithmetic has a trap in it.** The accumulator
drains by repeated subtraction — `while (acc >= STEP) { step(); acc -= STEP; }`
— and 250 ms drains to exactly zero in 15 iterations. But
`Math.floor(250 / (1000/60))` is **14**, because the division yields
14.999999999999998 in floating point. A test written against the closed form
would fail against correct code. NFR2.3 asserts the literal 15, and the
implementation must use the loop form rather than computing a count.

## The zero-step frame

On a 144 Hz display a frame is about 6.9 ms against a 16.7 ms step, so roughly
two frames in three run **no** step at all. Contract C4 delivers edge presses
to "the first step of a frame"; with no step, a press is lost.

**The rule.** A pending edge set is held across frames and cleared only once a
step has consumed it. A press therefore survives any number of zero-step frames
and reaches the next step that runs, exactly once.

### Two contract amendments this needs

Both must be written down, because the design is unimplementable without them:

- **C11 must return `stepsRun`.** It currently returns
  `{ world, accumulatorMs, events }`. The caller cannot otherwise tell a
  zero-step frame from a stepping one, and the whole rule hinges on that.
  Adding a field to a returned object is additive.
- **C4 must say "the first step that *runs*"**, not "the first step of a
  frame". It reads as a tightening rather than a shape change, but as written
  it specifies the bug.

### Where the logic lives, so it can be tested

`Shell` is `src/main.js` and is **untested** — it touches the DOM and the
animation loop. Putting the carry logic there would make NFR3.1 unassertable,
which the first draft of this document missed.

So the rule lives in `src/input/edge-buffer.js`, a pure function:

```js
// carryEdges(pending, arriving, stepsRun = 0) -> next pending set
//   next = (stepsRun > 0) ? arriving : pending ∪ arriving
```

That is the whole contract, and it is **one** function rather than two merged
ones: omitting `stepsRun` and passing `0` behave identically, which is why the
default is `0` and why the pre-step call simply leaves it off. An earlier draft
described the two calls as though they were different modes; they are not.

`Shell` calls it twice a frame and holds the result. It has no DOM, no clock
and no state of its own, so NFR3.1's test is three calls and three assertions.

**What that test does not cover is the `Shell` wiring** — that the two calls
happen in the right order, around `simulation.run`. That lives in
`src/main.js`, which is untested, so the wiring is held by code review. Worth
naming rather than letting "NFR3.1 is tested" imply more than it does.

`InputAdapter.drainPresses()` is specified too, since the first draft left it
undefined: it returns the presses observed since the last call and **empties
its own buffer**. A press is therefore counted once no matter how many frames
pass before a step consumes it.

### What this is and is not for, in U2

**U2 has no action driven by an edge press.** Movement is held-key input,
`Space` does nothing (FR4.5), and there is no menu until U3. So in U2 the carry
is unexercised in play: it is built and tested here because U3's menu confirms
depend on it, and because discovering it then would mean discovering it in
code that already assumed the broken rule.

Held keys need none of this. They are level input, re-read every frame, so a
zero-step frame simply reads them again next time — and a dog that does not
move during a frame where no time passed is correct.

**A press and release between two frames** is the case to get right, and an
earlier draft of this document got the threshold wrong. It said a tap shorter
than a sixtieth of a second moves the dog zero pixels, which sounds reasonable
and is not what happens: **held keys are sampled once per rendered *frame*, not
per step.** So a tap is lost whenever both the press and the release land
between two frame samples — at 30 fps that is a 33 ms window, and a 25 ms tap,
longer than a whole fixed step, would vanish. That does not meet AC4.1.5 or
NFR3's "no input is dropped".

**The fix is to latch the tap and carry it the same way edges are carried.** A
key pressed since the last sample joins the held set, and — this is the part an
earlier revision of this document got wrong — **it stays latched until a step
consumes it**, cleared by the same `stepsRun > 0` rule as `carryEdges`.

Latching into one *frame* was not enough. At 144 Hz two frames in three run no
step, so a tap latched into a zero-step frame would move the dog nowhere and be
gone by the next sample. That is the identical trap the carry-over rule exists
to solve for edges, walked into again one paragraph later. "Held keys need none
of this" is true of a key actually being held; it is **not** true of a latched
tap.

So a step sees `held ∪ latched`, and the latch clears with the same rule
everything else clears by.

**The guarantee is "at least one step, and up to every step of that frame"** —
exactly what a held key gets. Not "one step": the frame builds one
`inputFrame` and hands it to `run`, and the latch is cleared only after `run`
returns, so a tap landing in a frame that runs three steps moves the dog three
steps, and in a capped 250 ms frame it would move fifteen. That is benign and
identical to holding the key for that frame, but the wording matters: a
developer reading "one step" would deliver the latch to the first step only,
which needs per-step input that contract C11 does not provide and nothing here
asks for.

A key **held** across many frames does not re-latch; it settles into ordinary
held-key behaviour. Even if key auto-repeat did re-latch it, `held ∪ latched`
is a set union and cannot double-count. Press-release-press inside one frame
interval merges into the same single latch entry.

**When a tap opposes a held key**, FR4.6 governs and nothing special happens:
if `left` is held and a `right` tap is latched, the axis cancels to zero for
that one step, then resumes leftward. The latch does not win and does not lose;
it is simply another input on that axis for that step.

The remaining asymmetry is deliberate: steering reads `held ∪ latched`, menu
confirms read carried edges. The case does not arise in U3 for that reason.

**Clearing pending edges on focus loss is U3's**, with the rest of FR11. U2 has
nothing to clear.

## What a step copies

This is the whole of the performance story, and the measurement says so:
0.00048 ms at two entities, 0.00065 ms at ten — a 1.37x growth for a fivefold
entity increase, because **the fixed cost of rebuilding the world object
dominates the per-entity arithmetic**.

The design that keeps it there:

- **A system that changes nothing returns the world it was given**, by
  reference. In U2, `ScreenSystem` and `HazardSystem` are no-ops and must cost
  one comparison each, not a world copy.
- **A system replaces only the tables it writes.** `MotionSystem` returns
  `{...world, position: nextPositions, velocity: nextVelocities}` — not a deep
  clone. `Round`, `Score` and `Rng` are untouched references.
- **A table replaces only the entities it changes.** The dog's position is a
  new object; a hazard that did not move keeps its existing one.
- **`Events` is the exception**: it is rebuilt empty every step by design
  (ADR-007), which is one small allocation and is the point.

That is NFR2.2 — no new array or object per entity per step beyond the replaced
tables — expressed as a design rather than a hope.

**Two parts of it are mechanically checkable after all**, which the first draft
gave up on too quickly:

- `assert.equal(screenSystem(w, f, t), w)` — a no-op system returns its input
  **by identity**, not a copy.
- `assert.equal(motionSystem(w, f, t).score, w.score)` — and the same for
  `round` and `rng`. A system that spread the world too deeply would fail this.

Returning the same object by reference is safe under ADR-002 precisely because
nothing mutates a world; immutability is what makes identity-sharing correct
rather than dangerous.

What stays unchecked is the per-entity half — that a table replaces only the
entities that changed. That is a reading of the step code.

## The benchmark

NFR2.1 is two assertions in one plain-Node test, both in a single process so
they share a JIT state and a machine:

1. **Ratio**: build a ten-entity world and a two-entity world, warm each with
   5,000 steps, time 20,000, assert `ten / two < 3`. This is the real guard —
   it catches a change that makes cost scale with entities, which is the
   failure mode that would actually hurt U4.
2. **Absolute**: assert the ten-entity mean is under 0.05 ms. About 75x the
   measured 0.00065 ms, so a shared CI runner's variability cannot flap it
   while a genuine order-of-magnitude regression still fails.

Warm-up before timing is not optional: a cold step measured 0.006 ms, ten times
the warm figure, so an unwarmed benchmark would measure the JIT rather than the
code.

## Keeping the clock out

NFR2.4 barred the clock and entropy from the simulation, and U1's ESLint config
does not cover them — it restricts network and storage APIs only, and actually
declares `crypto` an allowed global under `src/`.

The design is an ESLint override, and three details decide whether it works.

**Invert the scope.** The first draft enumerated `src/systems/`,
`src/world.js`, `src/geometry.js` — which omitted `Simulation`, and would
silently stop covering any file that moved. Instead:

- Restrict **all of `src/**`**.
- Relax for `src/main.js` and `src/shell/**`, which must read the clock and the
  DOM.
- Relax `no-magic-numbers` only — not the entropy rules — for `src/rng.js` and
  `src/sprites/**`.

A new simulation module is then covered by default, and the failure mode of
forgetting is a false alarm rather than a silent hole.

**`InputAdapter` lives at `src/shell/input-adapter.js`.** It calls
`addEventListener`, so it needs `window` and `document` and must sit inside the
relaxation. Naming its path matters: if the design left it to be discovered,
the implementer would hit a lint error in CI and widen the override to silence
it, which defeats the inversion entirely. `src/input/edge-buffer.js` is
**not** relaxed and needs no relaxation — it is pure, which is the whole reason
the carry logic was extracted there.

**Spread shared lists; never let a later block set a rule key alone.** In flat
config a later entry for a rule key **replaces** the earlier one. That applies
to `no-restricted-globals` — an override naming only `Date`, `performance` and
`crypto` would *re-allow* `fetch` and `localStorage`, turning a hardening
change into a regression — and equally to **`no-restricted-syntax`**, which
under this design carries three separate jobs: the import selectors repo-wide,
the `Math`-aliasing selector under the simulation scope, and whatever the shell
relaxation sets.

So the config defines one shared array constant per concern and every block
that sets a key spreads the ones it needs:

| Constant | Feeds |
|---|---|
| `IMPORT_SELECTORS_SRC`, `IMPORT_SELECTORS_NODE`, `ALIAS_SELECTORS` | `no-restricted-syntax` |
| `NETWORK_GLOBALS`, `STORAGE_GLOBALS`, `CLOCK_GLOBALS`, `DOM_GLOBALS` | `no-restricted-globals` |
| `RESTRICTED_PROPERTIES` | `no-restricted-properties` |

**Two import variants, not one.** `node:` builtins are legitimate in `server/`
and `test/` and are a browser error under `src/`, so the selectors differ by
scope: `IMPORT_SELECTORS_SRC` permits relative paths only,
`IMPORT_SELECTORS_NODE` permits relative or `node:`.

**`window` and `document` are their own constant.** They are not members of the
network or storage lists — the shell relaxation does not "remove them from"
those, it simply omits `DOM_GLOBALS` while still spreading the others. The
shell keeps `globalThis`, `process` and the timers restricted: it needs the
DOM and the clock, not an arbitrary escape hatch.

**`no-restricted-properties` is the third key with this hazard, and an earlier
revision missed it.** The real `eslint.config.js` already sets it under
`src/**` with `document.cookie`, `navigator.sendBeacon` and `window.fetch`. The
aliasing table adds `Math.random` to that key — and a block setting it with
`Math.random` alone would **replace** U1's entries and drop all three. So
`RESTRICTED_PROPERTIES` is U1's list plus `Math.random`, spread wherever the
key is set.

The shell relaxation restates the network and storage lists **with `window` and
`document` removed**, rather than omitting the key.

**Block order is not left to a comment.** A comment cannot fail CI, and
getting this wrong looks like a hardening change while being a regression — so
the config's behaviour is asserted by tests that load the **real**
`eslint.config.js` through ESLint's `Linter` and check, per scope:

| In | Must still report | Must be allowed |
|---|---|---|
| `src/systems/**` | `fetch(`, `localStorage`, `document.cookie`, `import 'lodash'`, `import('./x')`, `Date.now()`, `performance.now()`, `window`, `Math.random()` | — |
| `src/shell/**` | `fetch(`, `localStorage`, `import 'lodash'` | `Date.now()`, `performance.now()`, `window`, `document` |
| `src/main.js` | the same as the shell | the same as the shell |
| `server/**` | `fetch(`, `import 'lodash'` | `import 'node:path'` |
| `test/**` | — | `import 'node:test'`, `import 'eslint'` |

That table is the actual guarantee. Everything above it is how the guarantee is
produced.

**The shell relaxation must also declare the globals the shell legitimately
needs.** U1 declares only `window`, `document` and `crypto` under `src/**`, and
`no-undef` is on, so `requestAnimationFrame`, `performance`, `KeyboardEvent`
and `HTMLElement` have to be declared in the shell block. Without that, the
shell fails lint, and the likely reaction is to widen the relaxation until the
error goes away — which would undo the inversion.

**Close the aliasing routes.** Named-global restrictions do not catch much on
their own. Verified against the installed ESLint rather than assumed:

| Route | Closed by |
|---|---|
| `window.performance`, `window.crypto`, `window.document` | restricting `window` and `document` as globals |
| `globalThis.performance.now()`, `globalThis.Math` | restricting **`globalThis`** — `self` and `navigator` are already stopped by `no-undef`, but `globalThis` is not |
| `process.hrtime()` | restricting **`process`**, which U1 declares as an allowed global under `src/**` |
| `setTimeout`, `setInterval` as clocks | restricting the timers in the simulation scope |
| `const { random } = Math` | a `no-restricted-syntax` selector on the destructuring declarator |
| `({ random } = Math)` | the same selector widened to the assignment pattern, which is a different node |
| `const M = Math; M.random()` | **not closed.** Aliasing through a plain identifier is beyond a syntactic rule |
| `Math.random` directly | listed explicitly in `no-restricted-properties` |

Because of the last row, the honest claim is that the simulation **cannot
reach the browser by accident** — not that it cannot reach it at all. Someone
determined to alias their way out can. The rule exists to stop the slip, not
the intent.

**`src/rng.js` is not exempt from the entropy rules.** The first draft of this
document excluded it from the override while `security-design.md` said the ban
applied to it — a contradiction, and the traceability entry claiming NFR5.5 was
enforced was false. `rng.js` is the module that must *most* obviously not read
entropy: its whole job is to be deterministic. Its only relaxation is
`no-magic-numbers`.

This is what turns NFR5.5's determinism rule and NFR6's injected-time rule from
by-hand review into a check that fails in CI.

## Rendering, which has no design here

The renderer gets no performance design because it gets no measurement. What
it gets instead is a constraint that keeps it cheap by construction:

- It reads the world and draws. It builds no intermediate structure (NFR2.5,
  ADR-005).
- It allocates nothing per entity per frame — no arrays of draw commands, no
  sorted lists. The draw order in `../functional-design/frontend-components.md`
  is a fixed sequence of calls, not a sort.
- Sprite grids are module-level constants, read and never copied.

If the frame is slow, it will be the canvas calls themselves, and the only
instrument for that is a person watching it in three browsers.

## Assumptions & Open Questions

- **A-PD1** — The pending edge set is a `Set` of logical key names held in
  `Shell`'s closure rather than in the world. It is host state, not game state:
  it exists because frames and steps do not line up, which is a property of the
  browser rather than of the game. The *logic* over it is pure and lives in
  `src/input/edge-buffer.js`, so the untestable part is only the holding.
- **A-PD2** — The override restricts `src/**` and relaxes by exception, so a
  simulation module that moves stays covered. The earlier draft enumerated the
  covered paths instead and admitted a moved file would drop out silently; that
  failure mode is gone rather than accepted.

- **A-PD3** — The renderer is hand-checked only, by the owner's decision. So
  NFR3.3's "the frame shows the last step's position" is held by the ordering
  in the frame snippet above — `renderer.draw` after `simulation.run`, passing
  the returned world — and by code review, not by a test.

No open questions.

## Sources

- `../nfr-requirements/performance-requirements.md` — NFR1.2, NFR2.1 to
  NFR2.5, NFR3.1 to NFR3.3, and the measurements behind them.
- `../functional-design/functional-spec.md` — the fixed-step arithmetic and the
  constants table. `frontend-components.md` — the frame and the draw order.
- `../../../inception/contract-design/contract-summary.md` — C3, C4 (which this
  design amends), C5, C11.
- `../../../inception/domain-design/decisions.md` — ADR-002, ADR-003, ADR-005,
  ADR-007.
