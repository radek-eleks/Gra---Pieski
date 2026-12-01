# U2 First fetch — Tech Stack Decisions

**U2 adds nothing to the stack.** No package, no tool, no configuration file,
no build step. That is the headline, and it is a requirement rather than an
observation: NFR7.3 in this Unit's security requirements makes it checkable.

This document records the decisions U2 makes *within* the stack U1 established
— the ones a developer would otherwise reach for a library to settle.

## The stack, unchanged

| Layer | Choice | Decided |
|---|---|---|
| Language | JavaScript, ES modules, no TypeScript | Owner, Requirements Q8 |
| Rendering | `<canvas>` 2D context | Owner, Requirements Q8 |
| Framework | None | Owner, Requirements Q8 |
| Build | None | Constraint C4 |
| Test runner | Node built-in | U1 |
| Linter, formatter | ESLint, Prettier | Owner, practices Q7 |
| Runtime dependencies | **Zero, permanently** | SUP4 |

## Four things U2 writes rather than installs

Each is something a game project normally pulls a package for. Each is a few
lines here, and each has a reason beyond "no dependencies".

### The game loop

`requestAnimationFrame` with a fixed-step accumulator, in `Shell` and
`Simulation` (contract C11). Roughly twenty lines.

*Rejected: a game-loop library.* Every one of them owns the loop and calls
your code, which inverts the control that makes `Simulation` a pure function of
`(world, inputFrame, nowMs)`. The purity is what lets every rule be tested in
plain Node (NFR6), so a library that takes the loop would cost the testing
posture the owner affirmed.

### The entity model

Plain objects and arrays keyed by entity id, as contract C2 specifies. No ECS
library.

*Rejected: an ECS library.* ADR-001 chose entity-component-system as a
**shape**, not as a dependency. At two entity types in U2 and perhaps six by
U4, a library's archetype storage and query planner would be solving a problem
this game does not have — and it would own the world object that C2 defines.

### The seeded random generator

A small integer generator — mulberry32 — as ADR-006 requires: a pure function
of `(seed, drawCount)` returning a value and the next state.

**It lives in its own file, `src/rng.js`, with an ESLint override.**
mulberry32 is roughly eight lines of hex constants and bit shifts, and
`no-magic-numbers` applies to all of `src/` except the sprite modules — so
without an override, lint rejects the generator, and without a file of its own
the override would have to exempt whatever module it was buried in. Naming the
constants would not help: `0x6D2B79F5` has no meaning to name.

*Rejected: `Math.random`.* Not seedable, so a round could never be reproduced,
and the throw-geometry work in `../functional-design/functional-spec.md` would
not have been checkable.
*Rejected: a PRNG package.* Eight lines against a dependency, for a game whose
randomness requirement is "different each round, same from the same seed".

### The vector maths

`Math.hypot`, a normalise and a clamp, in `Geometry`. Four functions.

*Rejected: a vector library.* The whole requirement is distance, normalise and
clamp. `Geometry` also deliberately imports nothing — not even `Constants` —
so every bound is an argument and the module is testable from literals.

## What U2 adds to Constants

Contract C5 requires every tunable to live in `Constants` and nowhere else.
U2 establishes eleven, listed with their values in
`../functional-design/functional-spec.md`: dog speed, the two throw distances,
the countdown step, the stick flight time, the two proximity radii, the field
margin, home, the thrower, and the throw retry limit.

Five of those are **not yet named in C5's own list** — the two throw distances,
the field margin, the home and thrower positions, and the retry limit. C5 must
gain them. That is an additive amendment to a contract U2 owns.

## What this Unit does not give you

- **No type safety**, still. The world grows from one table to several in U2,
  and a misspelled field in a system reads as `undefined` and quietly does
  nothing. Contract C2's shape-conformance test is the only guard, and U2 is
  the Unit that must actually write it — U1 had no world to assert on.
- **No automated evidence that the game is playable.** Every rule is tested;
  nothing tests that the result is a game. The walking-skeleton stop exists for
  exactly that reason.
- **No rendering coverage** beyond what a recording stub context can assert,
  and whether even that is written is the open question still with the owner.

## Assumptions & Open Questions

- **A-T1** — mulberry32 is the specific generator, chosen for being short,
  well-behaved on 32-bit integers, and easy to re-implement identically if the
  game is ever ported. Nothing upstream names a generator; any seedable one
  would satisfy ADR-006.

- **A-T2** — The renderer is **hand-checked only**, by the owner's decision: a
  recording stub context was offered and declined. The stack therefore gains no
  test double and no fake canvas, which keeps it dependency-free in the testing
  layer as well as the runtime one — and leaves the renderer uncovered.

No open questions.

## Sources

- `../../../inception/requirements-analysis/requirements.md` — NFR6, NFR7,
  constraint C4.
- `../u1-foundations/nfr-requirements/tech-stack-decisions.md` — the stack
  this Unit inherits unchanged.
- `../../../inception/domain-design/decisions.md` — ADR-001 (ECS as a shape),
  ADR-003 (fixed step), ADR-006 (seeded generator).
- `../../../inception/contract-design/contract-summary.md` — C2, C5, C11, C12.
- `../functional-design/functional-spec.md` — the eleven constants and the
  amendments C5 needs.
