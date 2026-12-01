# U2 First fetch — Performance Requirements

U1 produced no performance requirements: a `packaging` Unit has nothing that
runs in a loop. U2 does, and it is where the game's two timing promises —
NFR2's frame rate and NFR3's input latency — first become real.

One of them can be met here. The other cannot be *measured* here, and this
document says so rather than inventing a number.

## What U2 can and cannot prove

**NFR2 asks for at least 50 frames per second with the maximum of eight
hazards on the field**, on a 2020-or-later four-core laptop with integrated
graphics at 1920x1080, over a full ninety-second round. U2 has no hazards, no
round clock and no ninety-second anything. The stated target is **not
measurable in this Unit** and is closed in U4.

What U2 *can* do is establish the headroom. If the loop cannot hold its budget
with one dog and one stick, eight hazards will not rescue it. So U2 carries a
**baseline** requirement derived from NFR2 rather than a restatement of it.

**NFR3 is different: it is entirely U2's.** Input latency is decided by where
`InputAdapter` sits relative to the simulation, and that is settled in this
Unit or not at all.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.2 | The game draws, animates and responds to the keyboard in current desktop Chrome, Edge and Firefox. U2 is the first Unit to use a 2D context, `requestAnimationFrame` and `keydown` at all. | By hand in all three, recorded in the pull request's "How tested" section, which `team.md` already requires. There is no automated alternative. |
| NFR2.1 | A simulation step's **mean cost stays under 0.05 ms** for a ten-entity world, and the cost of a ten-entity step is **under 3x** that of a two-entity step in the same process. | A plain-Node benchmark: warm up, then time 20,000 steps at two and at ten entities. The ratio is the real guard; the absolute figure is a coarse regression net. |
| NFR2.2 | The simulation allocates no new array or object **per entity per step** beyond the world's own replaced tables. Garbage pressure, not raw arithmetic, is what makes a 60 Hz loop stutter. | Reviewed by hand against the step code; no automated check, and that is stated rather than implied. |
| NFR2.3 | A frame that falls behind runs at most `FRAME_TIME_CAP_MS` worth of fixed steps — **250 ms, so 15 steps** — never an unbounded catch-up. | A test driving the driver with a 60-second frame time and asserting the step count is **15**, the literal. Not `Math.floor(250 / (1000/60))`: that evaluates to **14**, because the division yields 14.999999999999998. The accumulator's repeated subtraction reaches exactly 15 with a zero remainder, and the literal is what the test must assert. |
| NFR2.4 | No system reads the clock or an entropy source. Time enters only as `nowMs`; randomness only through `Rng`. | ESLint `no-restricted-globals` and `no-restricted-properties` over the simulation modules, barring `Date`, `performance`, `Math.random` and `crypto`. A **U2 deliverable** — U1 configured no such rule. |
| NFR3.1 | A key press is acted on in the **first fixed step that runs after it arrives**, even when the frame it arrived in ran no steps at all. | A test: one frame short enough to run zero steps with a press in it, then a frame that runs one — assert the press acted exactly once, not zero times and not twice. |
| NFR3.2 | The dog's direction change is **immediate**: no acceleration ramp, no smoothing, no input buffering beyond NFR3.1's carry-over. Releasing every key sets velocity to zero in the next step. | Covered by the steering tests in `../functional-design/functional-spec.md` Workflow 2. |
| NFR3.3 | The rendered frame shows the position produced by the **last** fixed step of that frame, not an interpolated or stale one. | **By hand**, and structurally. The owner chose hand-check only for the renderer, so nothing executes it. The structural half is that `Shell` calls `renderer.draw` after `simulation.run` returns and passes the returned world — a one-line ordering visible in code review. |

## The zero-step frame

**This is the finding that matters most in this document.** The fixed step is
1/60 s. On a 120 Hz or 144 Hz display — which the owner may well be using —
most frames are shorter than one step, so `Simulation` runs **zero** steps and
contract C11 returns the world unchanged.

Contract C4 says edge presses go to the **first step of a frame only**. In a
frame that runs no steps there is no first step, so a press arriving in that
frame is **silently dropped**. That directly contradicts NFR3's "no input is
dropped or queued", and it would be invisible in testing on a 60 Hz machine.

The rule, stated so it cannot be missed: **`Shell` holds the pending edge set
and clears it only once a step has consumed it.** A press therefore survives
any number of zero-step frames and is delivered exactly once, to the next step
that runs. Held keys need no such treatment — they are level, not edge, and are
re-read every frame.

This is an amendment to contract C4, which currently says edge inputs are
delivered to the first step of *a frame*; it should say the first step that
*runs*. It also reaches U3, whose menu confirms are edge presses: on a 144 Hz
display, menu keys would be dropped the same way.

## The budget, and where it actually goes

At 60 Hz each frame has 16.7 ms. Measured on the development machine (Node 24,
five immutable-update systems over the world, 20,000 timed steps after warm-up):

| World | Mean step cost | Share of a 16.7 ms frame |
|---|---|---|
| 2 entities (U2) | 0.00048 ms | 0.003% |
| 10 entities (U4's eight hazards plus dog and stick) | 0.00065 ms | 0.004% |
| 50 entities | 0.0025 ms | 0.015% |

**An earlier draft of this document set the budget at 2 ms and argued that this
left "eightfold headroom" for U4.** Both halves were wrong. 2 ms is about four
thousand times the measured cost, so a benchmark asserting it would pass even
if the step became a thousand times slower — it would guard nothing. And the
headroom argument assumed cost scales with entity count; the measurement shows
that from 2 to 10 entities it grows only **1.37x**, because the fixed cost of
copying the world dominates at these sizes.

The honest conclusion is not that there is lots of headroom. It is that **the
simulation is not where the frame budget goes, and never will be at this
scale.** The renderer is, and the renderer is the one part U2 cannot measure.

| Part | Budget | Note |
|---|---|---|
| One simulation step | < 0.05 ms (NFR2.1) | A regression net, not a tight constraint |
| Rendering | effectively the whole frame | **Un-budgeted and unmeasured here** |
| Browser compositing | not ours | |

**Rendering has no number and no test.** Measuring it needs a browser, and the
affirmed v1 exclusion rules out browser-driving tests. The only evidence will
be the hand-check in Chrome, Edge and Firefox — the same gap U1 recorded for
its entry page, and the reason NFR1.2 above exists as a requirement rather than
an aspiration.

## What U2 must not do

Stated as requirements because they are easy to violate without noticing, and
expensive to unpick once U3 and U4 build on them:

| ID | Requirement |
|---|---|
| NFR2.5 | The renderer allocates no per-frame structure representing what to draw. ADR-005 removed the draw list; re-introducing one in any form, including a temporary array built each frame, is a performance regression as well as a design one. |

NFR2.4 is in the table above rather than here, because unlike NFR2.5 it now has
a mechanical check.

## Assumptions & Open Questions

- **A-P1** — `FRAME_TIME_CAP_MS` is 250, giving 15 steps of catch-up. Treated
  as mechanical rather than put to the owner: the cap has no effect in normal
  play, and becomes visible only after a stall of more than a quarter of a
  second, where its only job is to stop the game fast-forwarding. 250 ms is the
  conventional figure and nothing upstream constrains it.
- **A-P2** — NFR2.1's absolute figure of 0.05 ms is roughly 75x the measured
  cost, chosen so a shared CI runner's variability cannot flap it while a real
  regression of that order still fails. The **ratio** assertion is the
  meaningful guard; the absolute one is a net.
- **A-P3** — The reference machine for NFR2 is a 2020-or-later four-core x86
  laptop at 1920x1080. U2's benchmark runs on whatever CI provides, so its
  absolute numbers are indicative; it is a regression guard, not a
  certification.

- **A-P4** — The owner chose **hand-check only** for the renderer, declining a
  recording stub context. So NFR3.3, and the three acceptance criteria in
  `../functional-design/functional-spec.md` that assert on a draw list, are
  satisfied by the three-browser check recorded in the pull request. The
  renderer is the only module in U2 with no automated test of any kind.

No open questions.

## Sources

- `../../../inception/requirements-analysis/requirements.md` — NFR2 (frame
  rate and its reference machine), NFR3 (input latency), NFR6 (injected time).
- `../functional-design/functional-spec.md` — Workflow 2 and the fixed-step
  arithmetic these targets are measured against.
- `../../../inception/contract-design/contract-summary.md` — C3 (the ordered
  pass and the `nowMs` argument), C5 (the frame-time cap), C11 (the driver
  call and its accumulator).
- `../../../inception/domain-design/decisions.md` — ADR-003 (fixed step),
  ADR-005 (no draw list).
- `aidlc/spaces/default/memory/team.md` — the v1 exclusion of browser-driving
  tests, which is why rendering carries no number here.
