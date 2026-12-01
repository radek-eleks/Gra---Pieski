<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-29T11:51:50Z — the person's Q1 answer re-framed the core loop mid-interview: a machine throws the stick and the player is the dog, where the initial description had the player throwing and the dog fetching. Treated it as authoritative and recorded it as a deliberate override in `requirements.md`, rather than reconciling it silently with the description.
- 2026-11-29T11:51:50Z — Q5 and Q7 were rewritten in place after that re-frame, because both had been written on the old premise and neither had been presented yet. Numbering was left untouched and the rewrite is noted in the file above each one; the follow-ups Q9-Q12 took the next unused numbers.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-29T11:51:50Z — the soundtrack request contradicts the initial description's "Out of scope for v1: ... sound polish". Asked Q12 rather than either refusing it or absorbing it, so the widening is on record as the person's deliberate decision with a stated boundary (one loop plus three cues; polish still out).
- 2026-11-29T11:51:50Z — chose to settle the unanswered numbers (round length, hazard counts and cadence, pickup on contact) as stated assumptions in `requirements.md` rather than asking four more questions. The corner-checklist rule is to ask only what the agent cannot know; these are tunable values a playtest settles better than an interview.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-29T11:51:50Z — the review raised that ES modules loaded from `file://` are blocked by Chrome and Edge, which puts NFR4's "opening the entry page directly in a browser" in tension with the affirmed vanilla ES-module stack. This is the one finding that touches a promoted project rule, so it needs settling before Domain Design fixes the module layout.
- 2026-11-29T11:51:50Z — the hazard cadence in A2 peaks at 7 within a 90-second round while FR8.1 and NFR2 both name 8. Whichever number changes, the round length, the cadence and the frame-rate target have to be set together.
