# U2 First fetch — Functional Specification

The walking skeleton: a countdown, a machine that throws, a dog you steer, a
pickup, a carry home, and a score that goes up by exactly one. This is the Unit
the owner plays and approves before anything else is built.

U2 is a `ui` Unit, so this file is **self-contained and authoritative** for the
workflows and state transitions below. There is no `entities.md` and no
`rules.md`; the world's shape is contract C2 in
`../../../inception/contract-design/contract-summary.md`, and this document
specifies the behaviour over it.

**Stories**: US3.1, US3.2, US4.1, US5.1, US5.2, US7.1, US9.1.

## The numbers

Everything below follows from two answers the owner gave at this stage —
**brisk, about ten fetches a round** and **generous** pickup — plus the
640x320 field and the one-second countdown steps the mockups already settled.

| Constant | Value | Where it comes from |
|---|---|---|
| `DOG_SPEED_PX_PER_S` | 120 | The rhythm answer. Crosses the 640px field in 5.3s; 2 px per fixed step |
| `THROW_DISTANCE_MIN_PX` | 280 | Straight-line from home |
| `THROW_DISTANCE_MAX_PX` | 420 | Measured mean 349 — see the simulation below |
| `COUNTDOWN_STEP_MS` | 1000 | `mockups.md`, three steps: 3, 2, 1 |
| `STICK_FLIGHT_MS` | 600 | Visual only; the resting place is chosen at launch |
| `PICKUP_RADIUS_PX` | 20 | Generous — see below |
| `HOME_RADIUS_PX` | 24 | Generous, and home is a marked spot rather than an object |
| `FIELD_MARGIN_PX` | 24 | Keeps the stick clear of the edges |
| `HOME_X`, `HOME_Y` | 80, 260 | Bottom row, from the approved mockup layout |
| `THROWER_X`, `THROWER_Y` | 80, 60 | Top row, same |
| `THROW_RETRY_LIMIT` | 64 | Bounds the sampling below |

**Why 20 px is "generous".** Not because it exceeds the 14 px at which dog and
stick touch — that would be only 6 px of slack. The real argument is the
**capture diameter**: a 20 px radius means the dog is picked up anywhere within
a 40 px-wide window, against a dog 16 px across. The dog moves 2 px per fixed
step, so it cannot pass through that window between steps either.

These eleven values are contract C5's property: every one lives in `Constants`
and nowhere else. **C5's `established_in_u2` list must gain the five it does not
yet name** — the two throw distances, the field margin, the home and thrower
positions, and the retry limit. That is an additive amendment U2 makes to its
own contract.

## The field

Field-local coordinates, 640 wide by 320 tall, origin at the field's top-left
with y increasing downward. The renderer offsets everything by the 40-pixel
status bar; nothing in the simulation knows about that.

The dog's clamp is on its **centre**, inset by half its width, so the sprite
never crosses the field edge.

## Where the stick lands

**This replaces an earlier rule that did not work.** The first draft said: pick
a uniform bearing and a distance in the band, then clamp the point into the
field. The review simulated it at 200,000 samples and this document's author
reproduced the result exactly:

| Measure | Clamp rule | What was claimed |
|---|---|---|
| Throws clamped | **86.2%** | — |
| Mean distance | **200 px** | 350 px |
| Under the stated 280 px minimum | **72.4%** | 0% |
| Landing on the bottom row | **46.5%** | — |
| Shortest possible throw | **36 px** | 280 px |
| Resulting round | **~14 fetches** | ~10 fetches |

Home sits at (80, 260) with only 36 px of inset field beneath it, so most
bearings point out of bounds and clamping drags them to the edge. The rule
would have silently delivered the **"Fast" option the owner rejected**, and it
also contradicted `components.md`, which says a bad launch is *re-targeted*,
not clamped.

**The rule, corrected.** `RoundSystem`, at launch:

1. Draw a point uniformly from the field inset by `FIELD_MARGIN_PX` — x in
   [24, 616], y in [24, 296].
2. Accept it if its straight-line distance from home lies in
   [`THROW_DISTANCE_MIN_PX`, `THROW_DISTANCE_MAX_PX`].
3. Otherwise re-draw, up to `THROW_RETRY_LIMIT` times. This is the
   "re-targeted until it satisfies this" of FR3.3.
4. If every attempt fails, use the deterministic fallback: the point at
   `THROW_DISTANCE_MAX_PX` from home along the direction of the furthest inset
   corner — (464, 91) for this layout.

Measured over 200,000 samples: mean distance **349 px**, acceptance rate
**25.9%**, **3.86** draws on average, worst case **40**. The retry limit of 64
therefore fails with probability about 3 in a billion, and the fallback exists
so that "never" is specified rather than assumed.

**The resulting rhythm**: three seconds of countdown plus 349 px out and back
at 120 px/s is **8.82 seconds**, which is **10.2 fetches** in a ninety-second
round. That is the Brisk the owner chose.

A consequence worth naming: the stick **can** now come to rest on or beside
home, because every point in the band is reachable. That makes AC5.2.3's edge
case reachable in play rather than only in a test.

## World fields U2 establishes

Contract C2's `established_in_u2` list does not yet carry everything the
behaviour below needs. U2 establishes these, and C2 must gain them:

| Field | Why |
|---|---|
| `Round.countdownMsRemaining` | The step clock. Without it nothing counts 3, 2, 1 |
| `Stick.state` — `"flight"` or `"rest"` | `MotionSystem` cannot otherwise tell a flying stick from a collectable one (AC5.1.2) |
| `Stick.restX`, `Stick.restY` | The resting place, chosen at launch |
| `Stick.flightMsRemaining` | Drives the interpolation |

`Stick` is a component on the stick entity, like `Position`. Adding it is
additive and so permitted; naming it here is what stops a developer inventing
a different shape.

## The first frame

Nothing "starts" the first countdown, because U2 has no reset branch —
`Screen.roundResetRequested` and the branch that handles it arrive with U3.
Instead **the world is born mid-countdown**: `createWorld(seed)` (contract C11)
produces `screen = "playing"`, `phase = "countdown"`, `countdownStep = 3`,
`countdownMsRemaining = COUNTDOWN_STEP_MS`, `fetchCount = 0`,
`Score.points = 0`, the dog at home with zero velocity, and no stick entity.

## How the countdown is counted

The fixed step is 1000/60 ms. Each step, `RoundSystem` subtracts the step from
`countdownMsRemaining`. When it reaches zero or below, it decrements
`countdownStep` and **adds** `COUNTDOWN_STEP_MS` back rather than reassigning,
so no remainder is lost. Three steps are therefore exactly 180 fixed steps, and
`countdownStep` reaching zero is the launch trigger.

A `countdownTick` event is appended **at the moment each step begins** — so on
the step where `countdownStep` becomes 3, 2 and 1 — carrying that number. Three
events a cycle, which is what U5's cue needs.

## Ownership

Beyond contract C2's table, three things U2 pins down:

- **`RoundSystem` owns the stick entity's lifetime.** It creates the stick at
  launch and removes it at the start of the next countdown. `MotionSystem`
  never creates or removes it.
- **`MotionSystem` owns `Stick.state`, the dog's `Sprite.variant`, and the
  `chasing` / `carrying` value of `Round.phase`.** The phase one is an
  extension of the existing handshake in which `MotionSystem` already writes
  `Round.fetchJustCompleted`, and it is necessary: only `MotionSystem` knows,
  in the step it happens, that the dog has reached the stick. Leaving the
  phase to `RoundSystem` would make it one step stale.
- **`Carry` is the single source of truth for "the dog is carrying".** `phase`
  follows it; nothing reads one without the other agreeing.

## Workflow 1 — the fetch cycle

1. **Countdown.** `phase = "countdown"`, `countdownStep` counting 3, 2, 1 as
   above. No stick entity exists. *(AC3.1.1)*
2. **The player may steer throughout.** `MotionSystem` runs during the
   countdown exactly as during play. *(AC3.1.4, FR3.4)*
3. **At zero, the machine launches.** `RoundSystem` samples the resting place
   by the rule above, creates **exactly one** stick entity at the thrower's
   position with `state = "flight"`, and sets `phase = "chasing"`. *(AC3.1.2,
   AC3.2.2)*
4. **The stick flies.** `RoundSystem` interpolates its position from the
   thrower to `(restX, restY)` over `STICK_FLIGHT_MS`. While `state` is
   `"flight"` it **cannot be picked up**, even if its path crosses the dog.
   *(AC5.1.2)*
5. **It comes to rest.** `RoundSystem` sets `state = "rest"` and pins the
   position. It is now collectable — "on the ground" means exactly
   `state === "rest"`.
6. **`MotionSystem` runs, in this fixed internal order**, and the order is the
   rule:
   1. Move the dog (Workflow 2).
   2. **Pickup**: if `Carry` is absent, a stick exists, its `state` is
      `"rest"`, and the centre-to-centre distance is within
      `PICKUP_RADIUS_PX` — set `Carry`, set the dog's `Sprite.variant` to
      carrying, set `phase = "carrying"`. The stick entity **persists**; only
      its drawn position changes, to the dog's mouth anchor. *(AC5.1.1)*
   3. **Completion**: if `Carry` is now present and the distance to home is
      within `HOME_RADIUS_PX` — clear `Carry`, reset `Sprite.variant`, set
      `Round.fetchJustCompleted`, append a `fetchCompleted` event. *(AC5.2.1)*

   Testing pickup **before** completion in the same step is what makes
   AC5.2.3 work: a stick resting on home is picked up and the fetch completes
   on one contact. Reversing them would lose that fetch entirely.

   Clearing `Carry` is what stops completion firing again next step.
7. **Scoring.** `ScoringSystem`, later in the **same** step, reads
   `fetchJustCompleted` and adds exactly one point. *(AC7.1.1)*
8. **The next countdown.** `RoundSystem`, at the top of the **next** step,
   takes its branches **in this order**: if `fetchJustCompleted` is set, remove
   the stick entity, increment `fetchCount`, start a new countdown from 3, and
   clear the flag; otherwise run the ordinary countdown or flight logic.
   Checking the flag first is what stops the stale `phase` from steering the
   branch. *(AC3.2.1)*

**Why steps 7 and 8 are in different steps.** `ScoringSystem` runs after
`MotionSystem`, so it sees the flag the same step. `RoundSystem` runs *before*
`MotionSystem`, so it cannot — it reads the flag next step. That is contract
C3's ordering.

## Workflow 2 — steering

1. `InputAdapter` has mapped held keys to the logical set `up`, `down`, `left`,
   `right`. Arrow keys and WASD map to the **same** name, so `W` and `↑`
   together are one input. *(AC4.1.4)*
2. Each axis sums its directions; opposite keys cancel to zero. *(FR4.6)*
3. If both axes are non-zero the vector is normalised, so a diagonal moves at
   `DOG_SPEED_PX_PER_S`. *(AC4.1.2)*
4. Position advances by velocity times the fixed step — 2 px per step. With no
   key held, velocity is zero and the dog stops dead. *(AC4.1.1)*
5. The dog's **centre** is clamped to the field inset by half the dog's width.
   *(AC4.1.3)*
6. Input reaches the dog in the step it arrives: `InputAdapter` runs before
   `Simulation` and held keys go to every step of the frame. *(AC4.1.5)*

## State machine

```mermaid
stateDiagram-v2
    [*] --> countdown: world is born mid-countdown, dog at home
    countdown --> chasing: countdownStep reaches 0, machine launches
    chasing --> carrying: dog within PICKUP_RADIUS_PX of a resting stick
    carrying --> countdown: dog within HOME_RADIUS_PX; point scored, fetchCount++
    chasing --> countdown: stick at rest within HOME_RADIUS_PX of home, picked up and completed in one step
```

Text equivalent: the round opens in `countdown`; at zero it moves to `chasing`;
reaching the resting stick moves it to `carrying`; reaching home scores,
increments `fetchCount` and returns to `countdown`. The fifth edge is the
home-rest case, where `carrying` is entered and left inside a single step and
so is never observed from outside. There is no path from `carrying` back to
`chasing`: the stick is not droppable in v1.

## Edge cases

| Case | Behaviour | Source |
|---|---|---|
| The stick's path crosses the dog **in flight** | Nothing. Pickup requires `state === "rest"`. | AC5.1.2 |
| The stick rests **on home** | Picked up and completed in one step, scoring once. Reachable in play under the corrected throw rule. | AC5.2.3 |
| The dog re-crosses the pickup point while carrying | Nothing: pickup requires `Carry` absent. | AC5.1.3 |
| Opposite keys | Cancel on that axis. | FR4.6 |
| `W` and `↑` | One input, normal speed. | AC4.1.4 |
| Diagonal | Normalised to the single-axis maximum. | AC4.1.2 |
| Against an edge | Centre clamped, inset by half the dog. | AC4.1.3 |
| No key held | Velocity zero immediately. | AC4.1.1 |
| During the countdown | Movement allowed. | AC3.1.4 |
| `Space` | Nothing in v1. | FR4.5 |

## How the three visual criteria are actually tested

AC9.1.1, AC5.2.2 and AC7.1.2 each assert that "the draw list contains" a thing.
**There is no draw list** — ADR-005 decided the renderer reads the world
directly. The first draft of this document restated them as assertions on the
world, which the review correctly called a weakening: home and the field bounds
live in `Constants` rather than the world, no stick exists during the
countdown, and the renderer was never exercised at all.

A recording stub 2D context was offered as a way to test them without a
browser. **The owner chose hand-check only**, so the renderer carries no
automated test of any kind.

What each criterion means in practice, then:

| AC | How it is satisfied |
|---|---|
| AC9.1.1 | By hand: the field, dog, stick, home and score read as five distinct things on screen, in all three browsers, recorded in the pull request |
| AC5.2.2 | By hand: the carrying dog reads as carrying something, and the home marker is visible |
| AC7.1.2 | By hand: the score is legible in the status bar and changes when a fetch completes |
| AC9.1.3 | **Structurally, not by test.** ADR-005 makes the renderer take the world and return nothing; it has no write path. Nothing executes it to prove this, so the guarantee is the design plus code review |

**What this choice costs, stated plainly.** AC9.1.3 was the one of the four
that a stub could have turned into a real assertion — render twice, assert the
world is unchanged. Without a context to render into, the renderer cannot be
called from Node at all, so that becomes a design guarantee rather than a
checked fact. The other three were always going to need eyes for the half that
matters.

The practical consequence for U2: **the renderer is the only module in this
Unit with no test**, and a field it reads can be renamed without anything
failing. Contract C2's shape-conformance test is the compensating control, and
it asserts the field exists rather than that it is drawn.

## Acceptance criteria coverage

| AC | Covered by |
|---|---|
| AC3.1.1, AC3.1.2, AC3.1.4 | Workflow 1 steps 1–3, and the countdown arithmetic |
| AC3.1.3 | Vacuously true in U2 — no obstacles until U4 |
| AC3.2.1, AC3.2.2 | Workflow 1 steps 3 and 8 |
| AC4.1.1 to AC4.1.5 | Workflow 2 |
| AC5.1.1, AC5.1.2, AC5.1.3 | Workflow 1 steps 4–6, and the edge-case table |
| AC5.2.1, AC5.2.3 | Workflow 1 step 6, with its internal ordering |
| AC5.2.2, AC7.1.2, AC9.1.1 | Hand-checked in three browsers, by the owner's decision |
| AC9.1.3 | Structural: ADR-005 gives the renderer no write path. Not executed |
| AC7.1.1, AC7.1.3 | Workflow 1 step 7. Nothing in U2 subtracts from the score |
| AC9.1.2, AC9.1.4 | Already enforced by U1's `served-files` tests |

## Assumptions & Open Questions

- **A-F1** — The thrower sits at (80, 60) and home at (80, 260), a reading of
  the approved mockup's labelled rows rather than a quotation; the mockup is a
  schematic, not a coordinate grid.
- **A-F2** — The resting place is chosen at launch and the flight is pure
  presentation, so a seeded round stays reproducible.

- **A-F3** — The three "draw list" criteria are satisfied by hand-checking,
  which the owner chose when asked. The draw list they name does not exist and
  will not: ADR-005 removed it deliberately.

No open questions.

## Sources

- `../../../inception/user-stories/stories.md` — the seven stories and 24
  acceptance criteria.
- `../../../inception/requirements-analysis/requirements.md` — FR3, FR4, FR5,
  FR7, FR9.
- `../../../inception/domain-design/components.md` — the step contract and
  system order, and FR3.3's "re-targeted". `decisions.md` — ADR-005.
- `../../../inception/contract-design/contract-summary.md` — C2 and C5, both
  of which this Unit amends additively, plus C3, C4, C6, C7 and C11.
- `../../../inception/refined-mockups/mockups.md` — the countdown cadence, the
  field layout, the 640x320 field under a 640x40 status bar.
- The owner's answers at this stage: brisk, about ten fetches a round; generous
  pickup.
- `[review]` The architecture reviewer's pass on the first draft, which
  simulated the throw rule at 200,000 samples and showed it delivered the
  rejected "Fast" rhythm, found the missing world state and undefined first
  frame, found the stick-lifetime and `Sprite.variant` ownership gaps, pinned
  the two orderings the home edge case depends on, and showed the restated
  visual criteria had been weakened.
