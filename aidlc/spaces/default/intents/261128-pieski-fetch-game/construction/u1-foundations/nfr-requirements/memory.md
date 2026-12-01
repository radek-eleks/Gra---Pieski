<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-01 — The stage's five NFR categories mostly do not exist for this
  project, let alone this Unit. Rather than produce five thin documents, the
  engine's `produces_kinds` already narrowed a `packaging` Unit to security and
  tech stack, and the security document opens by saying what the attack surface
  is NOT and why, instead of listing controls for threats that cannot occur.
  A checklist of dismissed threats is more honest than a checklist of applied
  ones when the honest answer is "none of this applies".
- 2026-12-01 — Found that the inception requirement set contains **no security
  NFR at all**. Defensible — the game has no security surface — but it means
  the dependency surface was never written down anywhere. The five SUP
  requirements therefore have no NFR to inherit from, and are recorded with
  their origin stated rather than being forced under an ill-fitting parent.
  SUP4 (zero runtime dependencies, permanently) is the load-bearing one: it is
  what makes NFR5 checkable by reading `package.json`.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-12-01 — Only two questions were asked. Authentication, authorization,
  data protection, compliance and secrets are all forbidden by project rule, so
  there was nothing to ask about; the server's loopback binding had no stated
  alternative and became an assumption. The two that remained were both about
  code pulled in from elsewhere, which is the project's only real surface.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-12-01 — Dependabot adds a recurring review cost under a one-reviewer
  practice: every advisory arrives as a pull request needing the owner's
  attention. The owner chose it over manual tracking knowing that. Recorded in
  the artifact as an accepted trade-off rather than presented as a pure win,
  because the cost is real and will show up as unsolicited work.
- 2026-12-01 — Tag-pinned Actions mean what runs in CI can change without this
  repository changing. Mitigated rather than removed, by a read-only workflow
  token (SUP5) and by the repository already being public, so a compromised
  action has little to take and no write path to `main`.
- 2026-12-01 — Node's built-in test runner over Vitest. This stage made the
  call, because `team.md` deliberately left the runner conditional on the
  stack. Vitest has the better watch experience; the built-in runner is the
  only option that adds no dependency, which NFR4 and SUP4 both push toward.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
