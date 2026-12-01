# U1 Foundations — Monitoring Design

There is nothing to monitor, and this document is the record of why rather than
a set of empty tables.

Monitoring exists to tell an operator that a running service is misbehaving
before its users do. Pieski has no running service and no operator. The game
executes entirely in the player's browser; it makes no network request after
load, writes nothing anywhere, and has no backend that could be up or down. The
only person who ever observes it is the person playing it, and the feedback
loop is immediate: a broken game does not work, visibly, in front of them.

NFR Design produced no `observability-design.md` for this Unit — the engine
does not generate one for a `packaging` Unit — so there is no observability
strategy for this document to implement. That is correct rather than a missing
input.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| — | — | — | **None.** No process runs long enough to have a metric, and nothing is in a position to collect one. |

The one quantified target in the whole project is NFR2 — at least 50 frames per
second with eight hazards on the field. It is a **test**, not a metric: it is
measured deliberately in U4 on a reference machine, not sampled continuously
from a running system. It does not belong here and has no bearing on U1, which
has no game loop.

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| — | — | — | **None.** There is no on-call, no escalation path and no incident to raise. |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| — | — | **None.** A service-level objective describes a service offered to someone. Nothing here is offered to anyone. |

`org.md`'s operation-phase rules require SLOs to be quantified with specific
percentages and time windows. They apply to a service in operation; this
project never enters that phase, and inventing a number to fill the table would
be worse than leaving it empty.

## Logs & Tracing

**No log aggregation, no distributed tracing, no correlation IDs, no
dashboards.** There is one process to trace across and it runs on the
developer's own machine.

Two things in U1 print, and neither is a logging strategy:

| What prints | Where | Purpose |
|---|---|---|
| The server's listening address | `server.js`, once at startup | NFR4.1 requires it; the developer needs to know where to point the browser |
| A refusal's status and reason | `respond.js`, per refused request | Diagnosing the path resolver's twenty-odd refusal cases by hand, on a public repository where nothing is secret |

Both go to the terminal the developer is already looking at. Neither is
captured, shipped, retained or alerted on.

`ViewMetrics` carries a `sessionId` (contract C10). It is **not** telemetry: it
is generated at startup, never leaves the browser, and exists so a later Unit
can correlate values within one run. Nothing reads it in U1.

## What would change this

- **A backend of any kind** — the first thing that runs somewhere other than
  the player's machine makes this document real.
- **Publishing to GitHub Pages** would add exactly one thing worth watching:
  whether the deploy succeeded. Pages reports that itself, through the
  repository's own deployments view, and would need no design here.

Neither is planned.

## Sources

- `../nfr-requirements/security-requirements.md` — NFR5 (no network request
  after load, no storage), which is what removes the possibility of telemetry.
- `../nfr-design/security-design.md` — the two things that print, and the
  decision that a refusal carries a plain-text reason.
- `../../../inception/requirements-analysis/requirements.md` — NFR2, which is a
  test rather than a monitored metric.
- `../../../inception/contract-design/contract-summary.md` — contract C10's
  `sessionId`, named here so it is not later mistaken for telemetry.
- `aidlc/spaces/default/memory/org.md` — the operation-phase observability
  rules this project never reaches.
