# U2 First fetch — Logical Components

This document bridges NFR Design to Infrastructure Design. For Pieski that
bridge is short, because there is no infrastructure: nothing is deployed, no
service runs, and the whole game executes inside one browser tab.

So the useful content is not a topology. It is **failure domains**: what breaks
when a module throws, how far the damage spreads, and whether the player sees a
stuck game or a broken one. Nothing upstream has specified that, and U2 is the
first Unit where it can happen.

## Components and their failure domains

| Component | Runs | If it throws |
|---|---|---|
| `Shell` | Every frame | **Fatal.** The animation loop stops. The canvas freezes on the last drawn frame; no input is read, nothing advances |
| `InputAdapter` | Every frame | **Fatal in practice** — it throws inside `Shell`'s frame, so the loop dies the same way |
| `Simulation` | Every frame with a step | **Fatal.** Same reason |
| The five systems | Inside `Simulation` | **Fatal.** A system's exception propagates through `Simulation` to `Shell` |
| `Renderer` | Every frame | **Fatal**, and the worst to diagnose: the simulation was fine, so the game is live but invisible |
| `Sprites` | Read by `Renderer` | Cannot throw — module-level constant data |
| `Geometry` | Called by systems | **Fatal** via its caller |
| `rng.js` | Called by `RoundSystem` | **Fatal** via its caller |

**Everything in U2 is one failure domain.** That is the honest summary, and
worth stating because it looks like a gap and is not: a single-player game in
one tab has nowhere to degrade *to*. There is no second process to take over,
no cached state to fall back on, no server still serving. A thrown exception
means the loop stops and the player reloads.

## Blast radius

| Failure | Blast radius | Recovery |
|---|---|---|
| Any exception in the frame | The tab. Nothing outside it is affected — no stored data, no server, no other user | Reload the page. Nothing is lost, because nothing is saved |
| An infinite loop in a system | The tab becomes unresponsive | Close the tab |
| The canvas 2D context unavailable | No game at all | U1's fallback content in `index.html` explains it |
| A browser that refuses the ES module | No game at all | NFR4 requires serving over HTTP, not `file://`, precisely to avoid this |

Nothing here reaches another player, another machine, or any persistent state.
**There is no state to corrupt**, because NFR5 forbids storage entirely. That
single rule is what reduces this whole table to "reload".

## Isolation: what actually separates the components

Not processes, not containers. Two boundaries, both enforced by tests:

| Boundary | Enforced by |
|---|---|
| **The simulation touches no host API** — no DOM, no clock, no entropy | The ESLint override designed in `performance-design.md`, over `src/systems/`, `src/world.js`, `src/geometry.js` |
| **The renderer writes nothing** | ADR-005, and the fact that `draw` returns nothing. Not executed in any test, by the owner's hand-check-only decision |

The first is real isolation: a system genuinely cannot reach the browser, so
every rule in the game is testable in plain Node. That is NFR6, and it is the
most valuable structural property U2 establishes.

The second is a design guarantee rather than an enforced one, and now that the
renderer carries no test at all, it rests on code review.

## Shared resources

One, and it is shared by everything: **the `World`**.

| Property | How it is kept safe |
|---|---|
| Every system reads it; five write parts of it | Contract C2 assigns each field exactly one writer, with three named handshake exceptions |
| It is replaced, never mutated | ADR-002. A system returns a new world; it does not edit the one it was given |
| Two systems could disagree about a field | They cannot, within a step: the pass is ordered (C3), so later systems see earlier ones' output and never race |

There is no concurrency anywhere in Pieski. One thread, one ordered pass, one
world. That removes an entire class of failure that this section exists to
examine in a distributed system — and it is a reason to be glad the game is
small rather than a gap in the analysis.

## What Infrastructure Design will find

Stated here so the next stage is not searching for something that is not
there:

- **No compute, network, storage, database, cache, queue or CDN.** U1's
  `infrastructure-specification.md` established this with a reason on every
  row, and U2 changes none of those reasons.
- **No monitoring, alerting, SLI or SLO.** Same.
- **No shared infrastructure between Units**, because there is no
  infrastructure. What the Units share is source-level: contracts C1 to C12.
- **One CI workflow**, which U1 built and U2 inherits unchanged.

The only thing U2 adds that Infrastructure Design should care about is that the
CI matrix now runs a **game loop** rather than a path resolver — so the
benchmark in `performance-design.md` will run on both platforms, and its
absolute assertion has to survive the slower of the two. That is why NFR2.1's
absolute figure is a coarse net and the ratio is the real guard.

## Assumptions & Open Questions

- **A-LC1** — No error boundary is designed. A thrown exception stops the game
  and the player reloads. Wrapping the frame in a `try/catch` that logged and
  continued would produce a game running on a half-updated world, which is
  worse than a stopped one and much harder to diagnose. Stopping is the correct
  behaviour, not an omission.
- **A-LC2** — `Audio` failing must not reach the simulation (contract C6), but
  `Audio` does not exist until U5, so nothing in U2 implements that isolation.
  It is U5's to build.

No open questions.

## Sources

- `../nfr-requirements/performance-requirements.md` and
  `security-requirements.md` — the requirements these boundaries serve.
- `performance-design.md` — the ESLint override that enforces the first
  isolation boundary.
- `../functional-design/frontend-components.md` — the module call graph and
  what each may touch.
- `../../u1-foundations/infrastructure-design/infrastructure-specification.md`
  and `monitoring-design.md` — the "there is none" position this Unit inherits.
- `../../../inception/contract-design/contract-summary.md` — C2, C3, C6, C7.
- `../../../inception/domain-design/decisions.md` — ADR-002, ADR-005.
