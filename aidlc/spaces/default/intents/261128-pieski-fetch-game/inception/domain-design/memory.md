<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
- 2026-11-30T09:10:00Z — the owner chose an entity-component-system for a game with one dog, one stick and at most eight hazards. Took the choice at face value and sized the catalogue for where the game is going (the cats) rather than arguing the pattern down to what v1 needs. ADR-001 records the cost honestly rather than presenting the choice as free.
- 2026-11-30T09:10:00Z — "component" now means two things: an AI-DLC building block and an ECS data table. Named the collision explicitly at the top of `components.md` and called the ECS kind "component tables" throughout, rather than hoping context would carry it.

<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
- 2026-11-30T09:30:00Z — the first step contract I wrote used the event list to carry a completed fetch from one step to the next, and the event list is cleared every step. It would have failed to start a second countdown and double-scored every fetch, because nothing cleared `Carry` either. Replaced events-as-state with a `Round.fetchJustCompleted` flag and made `Simulation`, not a system, own the event list's lifetime. Recorded the mistake inside ADR-007 and ADR-008 rather than only fixing the text, because the next person to touch this will be tempted the same way.

<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
- 2026-11-30T09:10:00Z — the Q5 answer (renderer reads the world directly) contradicts three acceptance criteria written at User Stories that assert on a draw list. Recorded it as ADR-005 with a table mapping each criterion to its automated and hand-checked halves, rather than quietly letting Build and Test discover the gap. The hand-checked count in `stories.md` goes from four to seven.
- 2026-11-30T09:10:00Z — added ADR-006 (seeded RNG in the world) without asking. The project rule says to ask about numbers that shape the product, but this is not a number and has no viable alternative once determinism is chosen: `Math.random()` would undo ADR-002 and ADR-003. Recorded the reasoning in the ADR so the bar for not asking is visible.

<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
- 2026-11-30T09:45:00Z — three revision rounds on this stage, each fixing a real bug in the step contract and each introducing one: events-as-state, then unstated expiry precedence, then an expiry rule that made restart impossible. The structure around it (components, graph, ownership, traceability) was stable from the first round. The pattern is that a five-system state machine checked by reading prose keeps producing edge-case errors; the branch order is now written as an ordered list with the reason for each position, which is the form that resists it. The affirmed TDD ordering is the real backstop: the first tests exercise exactly these transitions.

<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
