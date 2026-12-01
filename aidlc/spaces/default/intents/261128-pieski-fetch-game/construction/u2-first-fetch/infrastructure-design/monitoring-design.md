# U2 First fetch — Monitoring Design

**Still nothing to monitor**, for the reasons
`../../u1-foundations/infrastructure-design/monitoring-design.md` set out: no
running service, no operator, no process that outlives a browser tab.

U2 is where that could have changed, so this document records the two things
that look like monitoring and are not.

## NFR2 is a test, not a metric

U2 adds the project's first **performance measurement** — the benchmark
asserting simulation step cost. It is easy to mistake that for the beginning of
observability. It is not:

| Monitoring | What the benchmark is |
|---|---|
| Samples a running system continuously | Runs once per CI job, on a fixed synthetic world |
| Alerts someone when a threshold is crossed | Fails a build |
| Measures what players experience | Measures what a Node process does with no browser present |

The number it produces is never collected, never stored, never compared across
runs, and nobody is paged when it moves. It belongs in `cicd-pipeline.md`.

**NFR2's real target — 50 fps with eight hazards over a 90-second round — is
also still a test**, deferred to U4 where hazards exist. When it lands it will
be measured deliberately on a reference machine, not sampled from play.

## `sessionId` is not telemetry

Contract C10's `ViewMetrics` carries a `sessionId`, and U2 is the first Unit
where a session means something — a round is being played. It is still not
telemetry: generated at startup, never transmitted, never persisted, and read
by nothing in U2. It exists so a later Unit can correlate values *within* one
run.

Naming it twice across two Units is deliberate. A field called `sessionId` in a
game is exactly the kind of thing that acquires an analytics call later because
someone assumed that was its purpose.

## Metrics, alerts, SLIs, logs, tracing

All still **none**, for the reasons U1 recorded. The project never enters an
operation phase, so `org.md`'s requirement that SLOs be quantified with
percentages and time windows has nothing to apply to.

What prints in U2 is unchanged in character from U1 — the server's address, a
refusal's status — plus one addition from this Unit's error boundary: when the
game stops on an exception it writes the error to the console and shows a
message beside the canvas. That is a **failure report to the one person
present**, not a log to be shipped or retained.

## What would change this

A backend of any kind. Publishing to Pages would add exactly one watchable
thing — whether the deploy succeeded — which Pages reports itself.

Neither is planned.

## Sources

- `../../u1-foundations/infrastructure-design/monitoring-design.md` — the
  position this Unit inherits.
- `../nfr-requirements/performance-requirements.md` — NFR2.1, the benchmark,
  and the note that NFR2's real target is deferred to U4.
- `../nfr-design/logical-components.md` — the error boundary and what it
  reports.
- `../../../inception/contract-design/contract-summary.md` — C10's
  `sessionId`.
- `aidlc/spaces/default/memory/org.md` — the operation-phase observability
  rules this project never reaches.
