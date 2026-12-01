**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-01
**Iteration:** 1

Advisory single pass. The core of the cycle (the same-step score and next-step countdown) is sound. The numbers are not, and the spec leaves several things unplaced that a developer would have to invent. Five MAJOR findings exceed the two allowed.

**What I checked and found sound**

- The same-step score and next-step countdown claim is correct. MotionSystem (4th) sets `fetchJustCompleted` and clears `Carry`, and ScoringSystem (5th) scores it in the same step. RoundSystem (2nd) can only see the flag at step N+1. That matches the step contract in `components.md`. RoundSystem clears the flag before ScoringSystem runs in N+1, so there is no double score.
- Every write in Workflow 1 belongs to a system the contract allows, with two exceptions. Step 7 has MotionSystem remove the stick (finding 3). The spec never says who writes `Sprite.variant` (finding 3).
- Dog speed 120 px/s at the 1/60 s step is 2 px per step against a 20 px pickup radius. The dog cannot pass the stick between steps without entering the radius, so there is no tunnelling.
- The home-edge case scores exactly once in the happy path. This holds only if the ordering in finding 4 is pinned.

**Findings**

1. MAJOR. `functional-spec.md` > "The numbers" table, "The arithmetic the rhythm answer rests on", Workflow 1 step 4, A-F3. The throw geometry does not produce the numbers the spec claims.
   - Home is (80,260). The field inset by 24 is x in [24,616], y in [24,296]. That leaves only 36 px below home. A uniform bearing over the full circle, then clamped, is therefore wrong for about 86% of throws.
   - I ran a 200,000-sample simulation of exactly the spec's rule: distance uniform 280..420, uniform bearing, clamp to the inset field, distance measured from home.
     - 86% of throws are clamped.
     - 47% land on the bottom-edge row y=296.
     - 72% end up closer than the 280 px minimum.
     - 33% end up closer than 100 px.
     - The minimum distance is 36 px.
     - The mean distance is about 199 px, not the stated 350.
   - Cycle time is therefore about 3 + 2×199/120 = 6.3 s, which is about 14 fetches a round, not about 10. That is the owner's rejected option C ("Fast"), not the chosen option B ("Brisk").
   - The stick also bunches along the bottom edge, so the throws are not "medium" at all.
   - A-F3 calls the skew "acceptable", but it breaks the owner's answer.
   - The spec also departs from `components.md`, which says the throw is "re-targeted until it rests inside the field", not clamped.
   - Required: replace the clamp with re-targeting. Choose bearing and distance, reject any target outside the inset field, and redraw. Give a retry bound and a deterministic fallback so the loop cannot spin.
   - The feasible region is the up-right arc only, so the stick will always land up-right of home. State that, or change the machine and home layout through the mockup.
   - Fix the draw order, for example distance first then bearing, and the number of draws per throw, so seeded tests are reproducible.
   - Then recompute the table from the real distribution, not from "mean 350".
   - Corollary: with a minimum of 280 px the stick can never rest on home, because the nearest clamped landing was 36 px away. AC5.2.3 is therefore unreachable through gameplay. Say so, and have its test use a world literal.

2. MAJOR. `functional-spec.md` > Workflow 1 steps 1, 4, 5, 6, and the "Field" table. Required state is not in C2, and the first frame is unspecified.
   - The spec relies on a countdown step clock ("step clock to `COUNTDOWN_STEP_MS`"), a flight timer, a resting target chosen at launch, and an at-rest flag.
   - C2's `established_in_u2` round is only `{phase, countdownStep, fetchCount, fetchJustCompleted}`. `elapsedMs` and the other clock fields arrive in U3.
   - Position is the only stick field, and it is being interpolated. Nothing holds the target, and MotionSystem cannot tell flight from rest. The pickup guard in AC5.1.2 has nothing to test.
   - There is also no first-frame behaviour. U2 has no reset branch (`roundResetRequested` is U3's), so the spec never says who puts the world into `countdown` at step 3.
   - Required: add the missing fields to C2, either on Round or on a stick component. Examples are `stepRemainingMs`, `launchedAtStep` or `flightRemainingMs`, `restX` and `restY`, and `atRest`. Name the writer of each.
   - Specify `createWorld(seed)` for U2, including phase, countdownStep, the step clock, dog at home, score 0, and whether the first countdown starts before step 1.
   - The C2 shape-conformance test pins this set. Without these fields it pins a world that cannot run the cycle.
   - Say how the 1000/60 ms step is counted so the countdown lasts exactly 60 steps per second, or state the tolerance.

3. MAJOR. `functional-spec.md` > Workflow 1 step 7, step 8, step 11, "AC5.2.2" restatement. Stick lifetime and sprite writes contradict the contract.
   - Step 7 has MotionSystem set `Carry` and "remove the stick from the ground". `components.md` gives stick creation and removal to RoundSystem alone, and MotionSystem only sets `Carry`.
   - Step 11 has RoundSystem remove "the returned stick". So the entity must still exist while carried, because `Carry.carriedEntityId` points at it. "Removed from the ground" therefore has no stated meaning.
   - The spec never says how the renderer tells a loose stick from a carried one, or that the pickup test requires "dog has no Carry".
   - After completion the stick's Position still lies at its resting place. Only the `Carry` guard and the removal in N+1 prevent a re-pickup.
   - AC5.2.2 is restated as "the dog's `Sprite.variant` is the carrying variant". Nothing in `components.md` gives any system the write of `Sprite.variant`. MotionSystem owns `Sprite.flash*` only.
   - Required: state that MotionSystem sets `Carry` and nothing else about the stick. Define "on the ground" as "stick exists, at rest, and not referenced by any `Carry`".
   - Give RoundSystem the sole lifetime. Name the writer of `Sprite.variant`. The simplest option is for the renderer to derive the variant from `Carry`, in which case the AC5.2.2 assertion changes (see finding 5).

4. MAJOR. `functional-spec.md` > Workflow 1 steps 7, 9, 11; "State machine"; the edge-case row for the home position. Two orderings are not pinned.
   - The home-edge case works only if MotionSystem tests pickup before completion within one step, and if RoundSystem tests `fetchJustCompleted` before it derives the phase from the previous step's `Carry`.
   - Walk it with the stick on home. In step N, MotionSystem sets `Carry`, then clears it and raises the flag. ScoringSystem scores +1. The phase is still `chasing`, because RoundSystem derives `carrying` only from the previous step's `Carry`. In step N+1, RoundSystem sees the flag, removes the stick, starts the countdown and clears the flag. That gives one point.
   - If completion is tested before pickup in the same pass, the dog picks up, finishes nothing, and completes in N+1. If RoundSystem derives phase from `Carry` first in N+1, it will read "no Carry, so chasing" in the normal case too.
   - The spec also says "RoundSystem sets phase = carrying" in step 7 as though same-step. It is one step late.
   - The state diagram has no `chasing` to `countdown` edge, although the home-edge case takes it. The text "no path back from carrying to chasing" is false in the one step after completion unless flag precedence is stated.
   - Required: state the intra-system order (pickup, then completion). State RoundSystem's branch order (the flag handling takes precedence over the phase derivation). Add the `chasing` to `countdown` edge. Correct the "same step" wording of the carrying transition.
   - Also list the `fetchCount` increment, which `components.md` assigns to RoundSystem and the spec omits.

5. MAJOR. `functional-spec.md` > "Two acceptance criteria that need restating" (the section covers three: AC9.1.1, AC5.2.2, AC7.1.2), and the "No open questions" line. The restatements weaken the criteria and are not faithful.
   - "The world holds the five things" does not mean "the frame draws them". The renderer is the only thing that could fail them, and the restated assertions test none of it.
   - AC7.1.2 reduces to "`Score.points` exists", which is true of any world.
   - AC9.1.1 says the world holds the field bounds and the home position, but the spec's own table puts both in `Constants`, not the world.
   - AC9.1.1 says the world holds the stick entity. During the countdown no stick exists, and while carried it is not "on the ground". The restatement is false for most of the cycle.
   - No automated test covers this. `components.md` and C7 treat the Renderer as untested. The owner's affirmed exclusion, in `team.md`, is browser-driving and visual-regression tests. A plain-Node test of the Renderer with a recording stub 2D context (an object that logs calls) is neither of those, and it does not break ADR-005, because the stub only receives calls.
   - Required: either add that stub-context test as the faithful reading of "draw list" for the five items, the score, and the carrying variant plus home marker. Or, if the owner wants no Renderer tests, record AC5.2.2, AC7.1.2 and AC9.1.1 as hand-checked in Chrome, Edge and Firefox, listed as such in the PR.
   - Do not call them "state-asserted". Because these are upstream acceptance criteria whose wording the spec says it cannot satisfy, raise it as an open question for the owner. "No open questions" is wrong.

6. MINOR. `functional-spec.md` > the constants table, "The field", and `contract-summary.md` C5. C5's `established_in_u2` list names logical size, status bar, bounds, step, cap, dog speed, pickup and home radius, countdown step, flight time, fetch point and event kinds. It does not list the new throw min and max, the field margin, the home position, the thrower position, or the dog start. Amend C5 so that the constants lint and the shape test cover them. Also state whether Position is a centre or a top-left, and whether the dog is clamped by centre to the full field (as AC4.1.3 implies) or inset by half its width.

7. MINOR. `functional-spec.md` > Workflow 1 steps 1 to 4. C6 lists `countdownTick` as appended by RoundSystem in U2. The spec never says when it is appended (once per step change, including at 3?). Add this.

8. MINOR. `functional-spec.md` > "The numbers", the `PICKUP_RADIUS_PX` row. "Generous" is justified as "contact is about 14", but 20 against a contact of 14 is only 6 px of slack. The better argument is the 40 px capture diameter against a 16 px dog. State that. Also note that the dog ends each fetch up to 24 px short of home, so the "about 8.8 s" cycle is optimistic by roughly 0.4 s even with correct geometry.

9. MINOR. `frontend-components.md` > "Interaction flows", "The frame". The no-hierarchy argument is right, and the module graph, the touch-table and the frame order are good. What the stage genuinely needs and lacks:
   - arrow keys and Space scroll the page. The key listener must `preventDefault` for the game's keys, and the doc should say where it is bound, because the doc says "Space does nothing";
   - the stick's three draw states (flight, rest, carried) and the draw order;
   - where the countdown and score sit in the 640x40 status bar, from `mockups.md`.

**Tool results**

- No validation tools were listed for this stage.
- I ran one Monte Carlo simulation of the spec's throw rule to test the geometry claims (finding 1). It was run once, with 200,000 samples.
- I did not read `traceability.json` closely. AC3.1.3 is marked N/A with a reason, and that treatment is fine.

NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
