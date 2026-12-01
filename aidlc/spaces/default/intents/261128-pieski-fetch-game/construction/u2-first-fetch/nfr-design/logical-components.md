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
| `Renderer` | Every frame | **Fatal via `Shell`, but a separate domain.** It writes nothing (ADR-005), so the world is intact and the simulation was correct. A renderer fault stops the loop without having corrupted anything |
| `Sprites` | Read by `Renderer` | Cannot throw — module-level constant data |
| `Geometry` | Called by systems | **Fatal** via its caller |
| `rng.js` | Called by `RoundSystem` | **Fatal** via its caller |

**Everything in U2 shares one fate, but not one domain.** Any exception stops
the animation loop, so the outcome is identical from the player's side. The
distinction that matters is what is left behind:

- **A simulation fault** leaves the last good world, because `Shell` assigns
  `world` only after `simulation.run` returns. Nothing is half-updated.
- **A renderer fault** leaves the world entirely intact, because ADR-005 gives
  the renderer no write path.

So there is never a corrupted state to recover from — only a stopped loop. That
is worth stating because it looks like a gap and is not: a single-player game
in one tab has nowhere to degrade *to*. There is no second process to take
over, no cached state to fall back on, no server still serving.

### Stopping is right, but silence is not

The loop should stop. A deterministic step that threw once will throw again on
identical input, so continuing means an exception every frame forever — noise,
not resilience. That, rather than any risk of a half-updated world, is the
reason.

But a frozen canvas is indistinguishable from a hung tab, and the player has no
way to tell. So `Shell` **stops the loop and shows a visible message**, then
logs the error to the console. One catch, one message, no retry. The failure
stays fatal; it just stops being mute.

Three details, because "wrap it in try/catch" is not a specification:

- **`requestAnimationFrame` is not re-armed.** The loop ends by simply not
  scheduling the next frame. There is no flag to check and no way to resume.
- **The message is not drawn on the canvas.** If the renderer or the 2D context
  is what threw, drawing on that same context is likely to throw again, and the
  second exception would be the one the player never sees. The message goes
  into a DOM element beside the canvas instead — plain text, no context
  needed.
- **Every listener and the start-up path need the same guard.** The frame's
  catch covers only what `frame()` calls. Three things today sit outside it:
  `InputAdapter`'s `keydown` and `keyup` handlers, the `resize` handler
  `src/main.js` already registers, and start-up itself — which currently
  throws a bare `Error` when the canvas element is missing. Each routes to the
  same stop-and-show path rather than escaping to the console alone.
- **The message element is declared in `index.html`**, a hidden element beside
  the canvas, so showing it needs no DOM construction at the moment things are
  already going wrong.
- **The stop path is idempotent and detaches listeners.** Otherwise a `resize`
  handler firing after the stop would show the message again, or a dozen
  times. `InputAdapter` reaches it through an `onFatal` callback `Shell` passes
  in at construction, so the adapter needs no reference to `Shell` itself.
- **The stop path must not itself throw.** If the message element is missing,
  it falls back to writing into `document.body` and, failing that, to
  `console.error`. A boundary that throws while reporting a throw is worse
  than none.

**Two routes still escape the boundary, named rather than left to be
discovered.** A failure during module evaluation or import — a syntax error, a
missing file — happens before any handler exists, so the page shows a blank
canvas and the console carries the real message. A `window` `error` and
`unhandledrejection` pair would cover most of it and is worth adding if that
blank-canvas case ever bites; it is not designed here because start-up failures
are a development-time problem that the browser already reports loudly, and the
player never sees a half-built version.

The failure-domain table above says each component throws "inside `Shell`'s
frame". That is true of everything the frame calls, and not of the listeners or
start-up — which is exactly why these points exist.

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
| **The simulation touches no host API** — no DOM, no clock, no entropy | The ESLint override in `performance-design.md`: all of `src/**` restricted, relaxed only for `src/main.js` and `src/shell/**`, with `window` and `document` among the restricted globals |
| **The renderer writes nothing** | ADR-005, and `draw` returning nothing. Not executed in any test, by the owner's hand-check-only decision |

The first is real isolation **only because the override restricts `window` and
`document` as well as the named APIs**. An earlier draft restricted neither and
still claimed the simulation could not reach the DOM; it could, through
`window.document`, and through `window.performance` and `window.crypto` for the
clock and entropy too. With those closed, a system genuinely cannot reach the
browser, and every rule in the game is testable in plain Node. That is NFR6,
and it is the most valuable structural property U2 establishes.

Nothing stops a simulation module from *importing* a shell module, which would
reach the DOM indirectly. The gap-1 import selectors see only the specifier,
not where it points. Named rather than closed: it would need a path-resolving
rule, and the people who could write that line are the people who know not to.

The second boundary is a design guarantee rather than an enforced one, and now
that the renderer carries no test at all, it rests on code review.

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

- **A-LC1** — The error boundary stops the loop and shows a message; it never
  retries. An earlier draft justified having no boundary at all by claiming a
  continuing frame would run on a half-updated world. That was wrong — `Shell`
  assigns `world` only after `simulation.run` returns, so a fault leaves the
  last good world. The real reason not to retry is determinism: the same input
  would throw again every frame.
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
