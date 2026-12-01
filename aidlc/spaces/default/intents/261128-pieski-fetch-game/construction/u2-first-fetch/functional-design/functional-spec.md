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
| `DOG_SPEED_PX_PER_S` | 120 | The rhythm answer. Crosses the 640px field in 5.3s |
| `THROW_DISTANCE_MIN_PX` | 280 | From home, measured straight-line |
| `THROW_DISTANCE_MAX_PX` | 420 | Mean 350, so out and back is about 5.8s |
| `COUNTDOWN_STEP_MS` | 1000 | `mockups.md`, three steps: 3, 2, 1 |
| `STICK_FLIGHT_MS` | 600 | Visual only; the resting place is chosen at launch |
| `PICKUP_RADIUS_PX` | 20 | Generous: the dog is 16 wide, the stick 12, so contact is about 14 |
| `HOME_RADIUS_PX` | 24 | Generous, and home is a marked spot rather than an object |
| `FIELD_MARGIN_PX` | 24 | Keeps the stick clear of the edges |

**The arithmetic the rhythm answer rests on**: three seconds of countdown, plus
350 pixels out and 350 back at 120 px/s, is about 8.8 seconds a cycle. Ninety
seconds holds about ten of those. If play shows the feel is wrong, this table
is the one place to change — which is contract C5's whole purpose.

## The field

Field-local coordinates, 640 wide by 320 tall. The renderer offsets everything
by the 40-pixel status bar; nothing in the simulation knows about that.

| Thing | Position | Note |
|---|---|---|
| Thrower machine | (80, 60) | Top row, left — the approved mockup layout |
| Home | (80, 260) | Bottom row, left |
| Dog at round start | (80, 260) | Standing at home |

## Workflow 1 — the fetch cycle

The loop U2 exists to deliver. Steps are ordered; the system that performs each
is named, because the order across systems is contract C3.

1. **Countdown begins.** `RoundSystem` sets `phase = "countdown"`,
   `countdownStep = 3`, and the step clock to `COUNTDOWN_STEP_MS`. No stick
   exists. *(AC3.1.1)*
2. **The player may steer throughout.** `MotionSystem` runs during the
   countdown exactly as it does during play, so the dog can be positioned
   before the throw. *(AC3.1.4, FR3.4)*
3. **Each second, the step decrements.** 3, then 2, then 1. The renderer draws
   the current step. *(AC3.1.1)*
4. **At zero, the machine launches.** `RoundSystem` draws from `Rng` to choose a
   resting position: a straight-line distance between `THROW_DISTANCE_MIN_PX`
   and `THROW_DISTANCE_MAX_PX` from home, at a random bearing, clamped to lie
   within the field inset by `FIELD_MARGIN_PX`. It creates **exactly one** stick
   entity at the machine's position and sets `phase = "chasing"`. *(AC3.1.2,
   AC3.2.2)*
   - The resting position is chosen **at launch, not on landing**, so the
     landing point is deterministic from the seed and the flight is pure
     presentation.
   - In U2 the only constraint is the field bounds. FR3.3's obstacle-free-path
     requirement needs obstacles to exist, so AC3.1.3 is vacuously true here
     and becomes real in U4.
5. **The stick flies.** For `STICK_FLIGHT_MS`, `RoundSystem` interpolates the
   stick's position from the machine to its resting place. **It cannot be
   picked up while in flight.** *(AC5.1.2)*
6. **The stick comes to rest.** Its position stops changing. It is now
   collectable.
7. **The dog reaches the stick.** `MotionSystem`, testing **after** the dog has
   moved this step, finds the centre-to-centre distance within
   `PICKUP_RADIUS_PX`. It sets `Carry` on the dog, removes the stick from the
   ground, and `RoundSystem` sets `phase = "carrying"`. *(AC5.1.1)*
8. **The dog carries it home.** The stick is drawn at the dog's mouth anchor.
   Crossing the pickup point again changes nothing — the dog already carries
   exactly one stick and no second one exists. *(AC5.1.3)*
9. **The dog reaches home.** `MotionSystem`, again after moving, finds the
   distance to home within `HOME_RADIUS_PX`. In one step it **clears `Carry`**,
   sets `Round.fetchJustCompleted`, and appends a `fetchCompleted` event.
   *(AC5.2.1)*
   - Clearing `Carry` is what stops completion firing again on the next step.
     Without it the same fetch scores every step until the dog walks away.
10. **The fetch scores.** `ScoringSystem`, later in the **same** step, reads
    `fetchJustCompleted` and adds exactly one point. *(AC7.1.1)*
11. **The next countdown begins.** `RoundSystem`, at the top of the **next**
    step, removes the returned stick, starts a new countdown from 3, and clears
    `fetchJustCompleted`. *(AC3.2.1)*

**Why steps 10 and 11 are in different steps.** `ScoringSystem` runs after
`MotionSystem` in the pass, so it sees the flag in the same step. `RoundSystem`
runs *before* `MotionSystem`, so it cannot — it reads the flag next step. That
is contract C3's ordering, and it is why completion crosses the boundary as
state rather than as an event.

## Workflow 2 — steering

Performed by `MotionSystem` every step while `phase` is not `over`.

1. `InputAdapter` has already mapped the held keys to the logical set `up`,
   `down`, `left`, `right`. Arrow keys and WASD map to the **same** logical
   name, so holding `W` and `↑` together is one input. *(AC4.1.4)*
2. Each axis sums its two directions: `right` minus `left`, `down` minus `up`.
   Opposite keys therefore cancel to zero on that axis. *(FR4.6)*
3. If both axes are non-zero, the vector is normalised, so a diagonal moves at
   `DOG_SPEED_PX_PER_S` and not at its product. *(AC4.1.2)*
4. The dog's position advances by velocity times the fixed step. With no key
   held, velocity is zero and the dog stops immediately — no deceleration.
   *(AC4.1.1)*
5. The new position is clamped to the field bounds, so the dog stops at the
   edge rather than passing it. *(AC4.1.3)*
6. **Input reaches the dog in the step it arrives.** `InputAdapter` runs before
   `Simulation`, and held keys are delivered to every step of the frame, so no
   press waits a second step. *(AC4.1.5)*

## State machine

`Round.phase` in U2. U3 adds `over`; U2 never reaches it, because the slice has
no clock.

```mermaid
stateDiagram-v2
    [*] --> countdown: round starts, dog at home
    countdown --> chasing: countdown reaches zero, machine launches
    chasing --> carrying: dog within PICKUP_RADIUS_PX of the resting stick
    carrying --> countdown: dog within HOME_RADIUS_PX, Carry cleared, point scored
```

Text equivalent: the round opens in `countdown`; at zero it moves to `chasing`;
reaching the resting stick moves it to `carrying`; reaching home scores and
returns it to `countdown`. There is no path back from `carrying` to `chasing` —
once carried, the stick is not droppable in v1.

## Edge cases

Each is specified because leaving it to implementation taste is how the domain
design review found four bugs in a row.

| Case | Behaviour | Source |
|---|---|---|
| The stick's path crosses the dog **while in flight** | Nothing happens. Pickup tests only a stick at rest. | AC5.1.2 |
| The stick comes to rest **on the home position** | The dog picks it up and completes the fetch **on the same contact**, in one step: `Carry` is set and immediately cleared, `fetchJustCompleted` is raised, and one point is scored. | AC5.2.3 |
| The dog re-crosses the pickup point while carrying | Nothing. It carries exactly one stick, and no second stick exists. | AC5.1.3 |
| Opposite keys held | They cancel on that axis; the dog is stationary on it. | FR4.6 |
| `W` and `↑` held together | One input. Normal speed, not double. | AC4.1.4 |
| Diagonal | Normalised to the single-axis maximum. | AC4.1.2 |
| The dog against an edge | Clamped; position stays within bounds. | AC4.1.3 |
| No key held | Velocity zero immediately. | AC4.1.1 |
| Movement during the countdown | Allowed and expected. | AC3.1.4 |
| `Space` during play | Does nothing in v1. | FR4.5 |

The home-position case in row two is the sharpest: it is the only path in U2
where `Carry` is set and cleared inside a single step, and the only one where a
fetch can complete without the dog ever moving after the pickup.

## Two acceptance criteria that need restating

**AC9.1.1 and AC5.2.2 both assert on a "draw list".** There is no draw list.
ADR-005 in `../../../inception/domain-design/decisions.md` decided that the
renderer reads the world directly, precisely so that no parallel structure can
drift from the state. Taken literally, both criteria are unsatisfiable.

Their intent survives intact, and the testable form is:

- **AC9.1.1** — the world holds the five things the renderer draws from: the
  field bounds (in `Constants`), the dog entity, the stick entity, the home
  position, and `Score.points`. Asserted on state. That the five *read as
  distinct on screen* is the hand-check the criterion already marks.
- **AC5.2.2** — while `Carry` is set, the dog's `Sprite.variant` is the
  carrying variant and the home marker is drawn. Asserted on state; the visual
  reading is again the marked hand-check.
- **AC7.1.2** — same treatment: `Score.points` is in the world and the renderer
  reads it.

This is a wording conflict inherited from User Stories, not a design change.
Flagged rather than silently reinterpreted.

## Acceptance criteria coverage

| AC | Covered by |
|---|---|
| AC3.1.1, AC3.1.2, AC3.1.4 | Workflow 1 steps 1–4 |
| AC3.1.3 | Vacuously true in U2 — no obstacles exist until U4 |
| AC3.2.1, AC3.2.2 | Workflow 1 steps 4 and 11 |
| AC4.1.1 to AC4.1.5 | Workflow 2 |
| AC5.1.1, AC5.1.2, AC5.1.3 | Workflow 1 steps 5–8, and the edge-case table |
| AC5.2.1, AC5.2.3 | Workflow 1 step 9, and the edge-case table |
| AC5.2.2, AC7.1.2, AC9.1.1 | Restated above; state-asserted, with the visual part hand-checked |
| AC7.1.1, AC7.1.3 | Workflow 1 step 10. The score only ever increases: nothing in U2 subtracts |
| AC9.1.2, AC9.1.4 | Already enforced by U1's `served-files` tests — no external origin, no storage API |
| AC9.1.3 | ADR-005: the renderer writes nothing to the world |

## Assumptions & Open Questions

- **A-F1** — The thrower machine sits at (80, 60) and home at (80, 260) in
  field-local coordinates, matching the approved mockup's top-row and
  bottom-row placement. The mockup is a labelled schematic rather than a
  coordinate grid, so these are a reading of it rather than a quotation.
- **A-F2** — The stick's resting place is chosen at launch and the flight is
  pure presentation. This keeps a seeded round reproducible and means the
  flight duration can change without changing where anything lands.
- **A-F3** — The bearing is uniformly random over the full circle, then
  clamped into the field. Clamping skews the distribution towards the field
  when home is near a corner, which is acceptable: FR3.3 asks only that the
  stick is reachable, not that it is uniformly distributed.

No open questions. The two numbers that shape play were answered by the owner;
the rest follow from them or from documents already approved.

## Sources

- `../../../inception/units-generation/unit-of-work.md` — what U2 owns.
- `../../../inception/user-stories/stories.md` — the seven stories and their 24
  acceptance criteria.
- `../../../inception/requirements-analysis/requirements.md` — FR3.1 to FR3.5,
  FR4.1 to FR4.6, FR5.1 to FR5.6, FR7.1, FR7.5, FR7.6.
- `../../../inception/domain-design/components.md` — the step contract and the
  system order this specification's workflows follow. `decisions.md` — ADR-005,
  which the draw-list criteria conflict with.
- `../../../inception/contract-design/contract-summary.md` — C2 (the world's
  shape), C3 (the ordered pass), C5 (the constants table above).
- `../../../inception/refined-mockups/mockups.md` — the countdown cadence, the
  field layout, and the 640x320 field under a 640x40 status bar.
- The owner's answers at this stage: brisk, about ten fetches a round; generous
  pickup and drop-off.
