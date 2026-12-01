# U2 First fetch — Performance Design

How the targets in `../nfr-requirements/performance-requirements.md` are built.
A design, not an implementation: snippets are illustrative shapes.

Two of these are genuine design work — the zero-step frame and what a step
actually copies. The rest is small.

## The frame, end to end

```js
// illustrative shape, in Shell
function frame(nowMs) {
  const frameMs = Math.min(nowMs - lastMs, FRAME_TIME_CAP_MS);   // NFR2.3
  lastMs = nowMs;
  pendingEdges = union(pendingEdges, inputAdapter.takePresses());
  const inputFrame = inputAdapter.frame(pendingEdges);
  const out = simulation.run(world, inputFrame, frameMs, accumulator);
  if (out.stepsRun > 0) pendingEdges = EMPTY;                     // NFR3.1
  world = out.world; accumulator = out.accumulatorMs;
  renderer.draw(ctx, world, viewMetrics);
}
```

The cap is applied to `frameMs` **before** it reaches the accumulator, so the
accumulator can never hold more than `FRAME_TIME_CAP_MS` of debt. 250 ms over a
1000/60 ms step is 15 steps, which is the number NFR2.3's test asserts.

## The zero-step frame

The requirement that needed designing rather than restating. On a 144 Hz
display a frame is about 6.9 ms against a 16.7 ms step, so roughly two frames
in three run **no** step at all.

**`Shell` owns the pending edge set; `InputAdapter` does not.** Presses
accumulate into it every frame and it is cleared only when
`out.stepsRun > 0` — that is, only once a step has actually seen them. A press
arriving during a zero-step frame therefore survives to the next frame that
steps, and is delivered exactly once.

Three properties this gets right, and each is a test:

| Property | Why it matters |
|---|---|
| A press in a zero-step frame is **not lost** | NFR3's "no input is dropped" |
| It is **not delivered twice** | Holding the edge until consumed, then clearing once, rather than clearing per frame |
| It is delivered to the **first** step of the frame that runs, not all of them | Contract C4. Three steps in one frame must not activate a menu item three times |

Held keys need none of this. They are level input, re-read from the live key
state every frame, so a zero-step frame simply reads them again next time.

**Contract C4 needs amending** to match: it currently says edge inputs are
delivered to the first step of *a frame*, and it should say the first step that
*runs*. Additive in effect — it tightens a statement rather than changing a
shape — but it must be written down, because U3's menu depends on the same
behaviour.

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
tables — expressed as a design rather than a hope. It has no automated check;
the review is a reading of the step code.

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

The design is an ESLint override scoped to the simulation modules —
`src/systems/`, `src/world.js`, `src/geometry.js` — adding `Date`,
`performance` and `crypto` to `no-restricted-globals` and `Math.random` to
`no-restricted-properties`. `src/shell/` and `src/rng.js` are **not** in that
scope: `Shell` must read the clock, and `rng.js` is the one module allowed its
own arithmetic.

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

- **A-PD1** — `pendingEdges` is a `Set` of logical key names held in `Shell`'s
  closure rather than in the world. It is host state, not game state: it exists
  because frames and steps do not line up, which is a property of the browser
  rather than of the game.
- **A-PD2** — The ESLint override is scoped by path. If the simulation modules
  move, the override must move with them, and nothing enforces that. A test
  asserting the override's paths still exist would catch it; it is not proposed
  here, because at three directories the cure looks worse than the disease.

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
