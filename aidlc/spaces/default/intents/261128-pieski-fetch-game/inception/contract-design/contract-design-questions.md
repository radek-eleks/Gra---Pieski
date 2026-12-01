# Contract Design — Questions

**Mode:** guided

Pieski has no network boundary: no backend, no API, no events between
processes, no external consumer. Every Unit lands in the same repository and
the same page, so there is no REST or AsyncAPI contract to write and none is
invented here.

What there *is* is a set of **shared shapes** that one Unit establishes and a
later Unit extends or reads: the `World` snapshot, the system signature, the
input frame, the event kinds, the constants, the hazard-type record and the
sprite registry. Those are real contracts — if U3 changes the shape of `Round`
carelessly, U2's tests break — and this stage pins them down. Two questions
decide how firmly.

---

## Q1. [architect] How are these shapes enforced?

The stack is vanilla JavaScript with no build step (C4), so there is no
compiler to check that `Round` still has the field `MotionSystem` reads. The
options are what JavaScript actually offers.

A. By tests alone — the shapes live in documentation and in the tests that
   exercise them. A wrong shape fails a test, which is the affirmed safety net
   anyway (TDD). Nothing extra to build, nothing extra to keep current; a
   misspelled field reads as `undefined` and the failure can be some distance
   from the cause.
B. JSDoc type annotations with `// @ts-check` — shapes written as JSDoc
   `@typedef` blocks, checked by the editor and by `tsc --noEmit` in CI. Real
   type checking with no TypeScript, no build step and no change to how the
   code runs: the annotations are comments. Costs a `tsconfig.json`, a dev
   dependency on `typescript`, and the discipline of keeping the typedefs
   current.
C. Runtime assertions in development — a `assertWorld()` that validates the
   shape, called at the top of each system and compiled out in production. Any
   violation fails loudly at its source. Costs code that exists only to check
   other code, and a per-step cost in the hot path.
X. Other (please specify)

[Answer]: A. By tests alone

## Q2. [architect] How does a later Unit change a shape an earlier one set?

U3 adds `Screen` and `Settings` to the world; U4 adds `Hazard` and
`Avoidance`. Both also need to change things U2 established — U3 adds `expired`
and `roundJustStarted` to `Round`, U4 adds fields to `Avoidance`. This decides
what is allowed.

A. Additive only — a later Unit may add fields and tables, never rename or
   remove one. If something must change shape, the new shape is added
   alongside and the old one is left. Safest, and it means earlier Units'
   tests never need touching; the world accumulates fields nothing reads.
B. Change both sides in one pull request — a later Unit may change any shape,
   provided the same pull request updates every reader and its tests, and CI
   is green. One repository, one person, one branch at a time, so there is no
   coordination cost; it means an earlier Unit's code and tests can be edited
   by a later Unit's work.
C. Frozen after approval — once a Unit is approved, its shapes may not change
   at all; a later Unit that needs a different shape goes back and revises the
   earlier Unit. The strictest, and the most friction.
X. Other (please specify)

[Answer]: A. Additive only
