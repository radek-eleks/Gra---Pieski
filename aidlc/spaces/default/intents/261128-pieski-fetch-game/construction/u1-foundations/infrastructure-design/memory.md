<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-01 — Two of the three artifacts are "there is none" documents. Wrote
  them as tables where every row is `None` with a *reason* — a project rule or
  a stated requirement — rather than deleting the tables or padding them. The
  point of the reason column is that a later reader can tell the difference
  between "nobody thought about a database" and "a database is forbidden", and
  can see which of the two would have to change for the row to become real.
  Both documents close with a "what would change this" section naming the one
  or two events that would make them live.
- 2026-12-01 — `monitoring-design.md` had no `observability-design.md` to
  implement, because the engine does not produce one for a `packaging` Unit.
  Said so explicitly instead of treating the missing input as a gap, and was
  careful to keep NFR2 (50 fps) out of the metrics table: it is a test run
  deliberately on a reference machine in U4, not a metric sampled from a
  running system. Also named contract C10's `sessionId` as not telemetry,
  since a later reader could easily mistake it for some.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-01 — Asked one question where the stage lists six focus areas.
  Deployment, compute, storage, networking, monitoring, secrets and scaling all
  have exactly one possible answer for this project, and each is recorded as
  settled with its reason in the artifacts. The CI matrix was the only real
  fork, and it only became one because of what the previous stage designed.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

- 2026-12-01 — The CI matrix question was worth the owner's time precisely
  because NFR Design had just made the path resolver platform-dependent on
  purpose: a case-only match is a 404 so that local behaviour equals GitHub
  Pages, while the junction, short-name and drive-letter cases are only real on
  Windows. Running one platform would have left half the refusal table either
  vacuous or unexercised, and which half depends on which platform. The owner
  chose both.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-01 — **A workflow reports a status; it does not block a merge.** The
  affirmed practice is that a failing check blocks the merge, but that needs a
  branch protection rule on `main` listing the checks as required, and nothing
  in the repository can create or assert one. Worse, with a matrix the checks
  report under per-matrix names such as `test (ubuntu-latest)`, so requiring a
  check named `test` silently matches nothing. Querying the branch-protection
  API returned 404, which means either no rule exists or the account being used
  cannot see it — the read-only token cannot tell those apart. Recorded as an
  owner action in `cicd-pipeline.md` and in `traceability.json`, and it needs
  saying out loud at U1's pull request rather than being left in a document.
