# U2 First fetch — Security Design

U2 adds no attack surface. Its security requirements were almost entirely
preservation requirements, and this document is correspondingly short: it
designs the **two gaps U1 left**, and the one new mechanism U2 introduces.

The threat model is unchanged from
`../../u1-foundations/nfr-design/security-design.md` and is not restated.

## Gap 1 — the unenforced import rule

**The problem.** SUP4 says the shipped game has zero runtime dependencies, and
NFR4.3 says running it needs no install. U1's `config.test.js` asserts
`dependencies` is empty — which catches a *declared* package, but not a bare
`import x from 'lodash'` written into a module. U1's own code summary records
that the second assertion "was not written". So today, an undeclared import
would pass CI and fail only when a browser tried to resolve it.

**The design.** A new assertion in `test/repo/config.test.js` (NFR7.4): walk
every `.js` file outside `test/`, extract each `import` and `export ... from`
specifier, and assert it is one of:

- a relative path — begins `./` or `../`
- a `node:` builtin

Anything else fails, naming the file and the specifier.

Two details that decide whether this works:

- **Match `export ... from` as well as `import`.** A re-export is an import by
  another name and is the easier one to forget.
- **Strip comments and strings before matching**, for the same reason as gap 2
  below. A commented-out import must not fail the build, and a string
  containing the word `import` must not either.

`server/` is included in the walk even though it is not served: the rule it
enforces is the zero-dependency rule, which applies to the whole repository
outside `test/`.

## Gap 2 — the walker trips on this game's own vocabulary

**The problem.** U1's `served-files.test.js` catches network calls with
`\bfetch\s*\(`. U2 is where the word *fetch* becomes the project's central
noun: `fetchCount`, `fetchJustCompleted`, a `fetchCompleted` event, and prose
comments citing the fetch acceptance criteria. An identifier like
`fetchCompleted(` does not match — the pattern requires `(` straight after
`fetch` — but a comment reading `// the fetch (AC5.1)` matches exactly.

This is worth designing properly rather than patching, because the obvious
field fix is to loosen the pattern, and a loosened pattern is how a check
silently stops working.

**The design.** Normalise before matching (NFR5.6):

1. Strip block and line comments.
2. Strip string and template literals, replacing each with an empty literal so
   positions stay sane.
3. Match the restricted-API patterns against what remains.

And two test cases that pin the behaviour in both directions:

| Input | Expected |
|---|---|
| `// completes the fetch (AC5.1)` in a module | **passes** |
| `const r = fetch("/x")` in a module | **fails**, naming the file |

The second case is what stops a future "fix" from quietly weakening the first.

## The new mechanism — the seeded generator

U2 introduces `Rng` (ADR-006, contract C2). The design is three lines of intent
and one constraint:

- `src/rng.js` exports a pure `draw(rng) -> { value, next }`. mulberry32: a
  32-bit state, a handful of shifts and multiplies.
- It has **its own file and an ESLint override** for `no-magic-numbers`. The
  constants are hex values with no nameable meaning, and `no-magic-numbers`
  covers all of `src/` except the sprite modules.
- It reads **nothing**: not `Math.random`, not `Date`, not `crypto`. The ESLint
  override designed in `performance-design.md` enforces that over the
  simulation modules, and `rng.js` itself is the one place the restriction on
  arithmetic literals is lifted — not the restriction on entropy.

**This is determinism, not secrecy.** A player who predicts the next throw has
learned the game. Reaching for `crypto.getRandomValues` here would be worse
than useless: it would make a round unreproducible, and the throw-geometry
correction in `../functional-design/functional-spec.md` was only possible
because a seeded round can be simulated two hundred thousand times.

## What U2 must not do, by construction

The preservation requirements need no new design, because U1 built its checks
as walkers over whatever exists under `src/`. Listing them here is a map of
what fails the day it is written rather than a set of instructions:

| If a U2 module contains | What fails |
|---|---|
| `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` | `served-files.test.js`, and ESLint |
| `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie` | the same two |
| `https://…`, a URL import, a root-absolute path | `served-files.test.js` |
| a non-relative, non-`node:` import | `config.test.js`, **once NFR7.4 lands** |
| `Math.random`, `Date`, `performance`, `crypto` in a simulation module | ESLint, **once NFR2.4's override lands** |
| a new package in `dependencies` | `config.test.js` |
| a build script or bundler | `config.test.js` |

Three rows of that table are work this Unit has to do. The rest already hold.

## Assumptions & Open Questions

- **A-SD1** — The comment and string stripping is a small hand-written
  normaliser, not a JavaScript parser. A parser would be exact and would cost a
  dependency, which SUP4 forbids. The normaliser can in principle be fooled —
  a regex literal containing `//`, for instance — and the two pinned test cases
  are the guard against it drifting. Accepted deliberately: this is a lint-like
  check on a repository the owner controls, not a boundary against an attacker.
- **A-SD2** — `src/rng.js` sits at `src/` root rather than under `src/shell/`
  or `src/systems/`, so the ESLint overrides for both — entropy restrictions on
  one side, magic-number allowance on the other — can be expressed by path
  without overlapping.

No open questions in this document.

## Sources

- `../nfr-requirements/security-requirements.md` — NFR4.9, NFR5.3 to NFR5.6,
  NFR7.3, NFR7.4, NFR8.2, and the two gaps this document designs.
- `../../u1-foundations/nfr-design/security-design.md` — the threat model and
  the pipeline this Unit does not change.
- `../../u1-foundations/code-generation/code-summary.md` — the record that the
  import-specifier assertion was not written.
- `../../../inception/domain-design/decisions.md` — ADR-006.
- `../../../inception/contract-design/contract-summary.md` — C2's `Rng`, C5.
- `performance-design.md` — the ESLint override this document relies on.
