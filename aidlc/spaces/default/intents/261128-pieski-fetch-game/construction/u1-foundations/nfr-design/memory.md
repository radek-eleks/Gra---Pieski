<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-01 — The stage's focus areas (circuit breakers, bulkheads, caching
  tiers, sharding, tracing) describe a distributed service. U1 is a loopback
  development server with no users and no data. Rather than produce empty
  sections, the design covers what this Unit actually has — a request pipeline,
  a path resolver and two configuration files — and names the omitted patterns
  explicitly under "What this design deliberately does not do", so the absence
  reads as a decision rather than a gap.
- 2026-12-01 — No questions were asked. The requirements stage had already
  settled what must be true, and the module structure follows directly from the
  affirmed code style (pure logic in test-first modules, thin edges). Inventing
  a question to satisfy the stage's Step 2 would have cost the owner time for
  nothing.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-01 — Put the server's modules in a new top-level `server/` directory
  rather than in `src/`. Contract C1's layout names only `index.html`, `src/`
  and `test/`; adding a directory is additive and therefore allowed. The reason
  is the allowlist: NFR4.5 step 9 serves `src/`, so server code living there
  would be fetchable by the browser.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-01 — Noticed while writing the module table: `request-path.js` is
  listed with signature `(rawTarget)` but steps 6 and 7 of the algorithm resolve
  against a root and check containment relative to it, which needs the root as
  an argument. Pure means no side effects, not no parameters, so the split still
  works — but the stated signature is wrong and there may be a gap between the
  `path.relative` check in the pure module and the case-insensitive comparison
  in the filesystem module. Put to the reviewer rather than patched immediately,
  since a half-fix to a containment check is worse than none.
