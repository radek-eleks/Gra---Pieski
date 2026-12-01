<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-12-01 — Read the stage's six strategic questions and asked three. The
  other three had one admissible answer each: the Unit DAG is a strict chain, so
  there is no sequencing choice, no scoring model worth running and no
  parallelism available. Asking them would have been theatre. Said so in the
  questions file rather than silently dropping them.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-01 — The plan inverts U4's internal implementation order against
  `unit-of-work-story-map.md`, which has the scoring edge cases last. The three
  rules most likely to be wrong (FR7.3, FR7.7, FR7.8) are pure state and can be
  driven from hand-written world literals with no hazard placed and no geometry
  involved, so they go first. This is the one concrete thing the plan does about
  the risk the owner named, and it is recorded as a deliberate change rather
  than left to be discovered as a contradiction in Construction.
- 2026-12-01 — The walking-skeleton stop after B2 departs from the `classic`
  scope's `skeleton: off` default. Not a framework ceremony switching itself on:
  the owner asked for the stop and `team.md` records it, with a pass criterion
  written in advance.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-01 — The owner named U4's rules as the main risk and separately chose
  one Bolt per Unit, which declines the lever that would most directly reduce it
  (splitting U4 into two reviewable pieces). Both answers stand; the sequence
  cannot move U4 earlier either, since hazards need U3's round clock. So the
  response had to go inside U4 rather than into the Bolt order, and the plan
  says plainly that U4 stays XL and will be the longest pull request of the five
  rather than implying the risk was neutralised.
- 2026-12-01 — The phase check passes with four NFRs deferred to a stage two
  ahead. Recorded as an obligation on NFR Requirements with the consequence
  stated — if that stage ends without closing them, the deferral becomes a real
  gap and the boundary was crossed on an unkept promise.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
