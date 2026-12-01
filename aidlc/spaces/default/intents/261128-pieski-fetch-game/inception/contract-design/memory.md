<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

## Observations

- The stage condition fires on "more than one unit that must integrate", and
  Pieski has five Units with four edges — so the stage runs. But its default
  output shape (OpenAPI, AsyncAPI, SLAs, retries, timeouts) assumes a network.
  There is none here. Writing an OpenAPI block for a function call would have
  been ceremony with nothing behind it, so the contracts are written as
  shared-model specs and the stage text's own "any other contract format
  appropriate to the integration mechanism" escape is what licenses it.
- The four seams were already named in `unit-of-work-dependency.md`. This stage
  added five more (repository conventions, the input frame, the constants
  module, the sprite registry, the hazard record) and gave all nine a shape.
- Two answers interacted in a way neither alone implied. "Additive only" plus
  the five-system ordered pass forces U2 to declare all five slots up front,
  three of them as no-ops, and to carry `Screen.screen` from the first frame —
  because inserting `ScreenSystem` ahead of `RoundSystem` later would be a
  reorder. That consequence was derived here rather than asked about, since it
  follows mechanically from a choice the person already made.
- "By tests alone" made the per-contract `pinned_by` line load-bearing rather
  than decorative. Two contracts could not name a test: C5 is held by a lint
  rule, C7 by nothing at all. Both were named plainly instead of being papered
  over, because the v1 exclusion of browser-driving tests is the person's own
  affirmed choice and the gap it leaves is real.
- Three open questions were left open deliberately. All three block U4 or U5
  only, so none of them blocks the walking skeleton, and each is better settled
  with that Unit's Functional Design in front of it than guessed at now.

## After the review

The advisory pass returned NOT-READY with seven MAJOR findings. Four were
factual errors against upstream documents I had read: the third hazard
behaviour is `wander`, not `drift`; the palette lives in `Sprites`, not
`Constants`; scale is `Shell`'s, and `components.md` says in so many words that
the renderer knows nothing about it; and U2's `ScoringSystem` is partial, not a
no-op, so "three no-ops" was a miscount. Each of those was checkable in one
grep, and I had asserted all four from memory of documents I summarised rather
than from the documents.

Two findings were structural and better than anything in the draft:

- **Additive-only had no mechanism.** "By tests alone" enforces behaviour.
  Nothing in a behaviour test notices a renamed field that only the renderer
  reads — and the renderer is the one component with no test at all. The
  policy was decoration until the draft gained a per-Unit shape-conformance
  test. Choosing a policy and naming its enforcement are two separate acts, and
  I had done only the first.
- **Five boundaries had no spec.** `ViewMetrics` (the real U1→U2 shape),
  the driver call as distinct from the system signature, the world builder,
  the `Rng` draw order, and the geometry signatures. Nine contracts became
  twelve. The `Rng` one is the subtle one: U4's hazard draws shift every later
  throw for a given seed, so U2's seeded tests break with no shape having
  changed. Splitting the stream in U4 is additive and fixes it.

One finding corrected an assumption that was not one: I had written that
`nowMs` does not advance while paused "because" the design said so. It did not.
A clock running through a pause would expire U4's absolute flash and spawn
times, and `nowMs`'s meaning is established in U2 where additive-only can never
retype it. That became a specified rule in C11 rather than an assumption.

The draft also left a question open that additive-only made impossible to leave
open — whether `spriteId` or `variant` carries the dog's animation frame, with
both fields established in U2. Settled in C8.
