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

**The design: ESLint, not a walker.** An earlier draft proposed a hand-written
scanner that stripped comments and string literals before matching. That was
wrong in a way worth recording, because it is the sort of error that looks like
diligence: **an import specifier *is* a string literal**, so blanking strings
erases exactly what this check has to read. The stripper would have made the
check always pass.

It was also unnecessary. **ESLint is already a devDependency**, so the project
already has a JavaScript parser and the "a parser would cost a dependency"
objection was simply false. Use it:

- `no-restricted-syntax` with selectors on `ImportDeclaration`,
  `ImportExpression` (dynamic `import()`), `ExportNamedDeclaration` and
  `ExportAllDeclaration`, matching any `source.value` that is neither relative
  (`./`, `../`) nor `node:`-prefixed:

  ```
  ImportDeclaration[source.value!=/^(\.\.?\/|node:)/]
  ExportAllDeclaration[source][source.value!=/^(\.\.?\/|node:)/]
  ExportNamedDeclaration[source][source.value!=/^(\.\.?\/|node:)/]
  ImportExpression
  ```

  **The `[source]` guard on the two export forms is required.** Without it the
  selector matches every `export const a = 1` and `export { a }`, because those
  have no `source` node and the `!=` comparison then vacuously holds. This was
  confirmed by running the selectors against ESLint's bundled esquery rather
  than reasoned about.
- Tested with fixtures through ESLint's `Linter` API, loading the **real**
  `eslint.config.js` rather than a copy of the rules, so the test fails if the
  config stops carrying them.

Parsing removes the whole class of problem by construction: comments, strings
and template literals are already distinguished by the parser, so no
normalisation is needed and none can be fooled.

Three scoping details:

- **`node:` is allowed outside `src/` only.** A `node:` import in a served file
  fails in the browser, so under `src/` the rule is relative imports and
  nothing else.
- **Exclude `node_modules/`, `aidlc/`, `.claude/` and `Claude outputs/`.** The
  first two are large and not ours; the rule is about this project's own code.
- **`server/` is included**, even though it is not served: the zero-dependency
  rule applies to the whole repository outside `test/`.
- **`test/` is exempt**, as its own config block. Tests import `eslint` for
  the fixture runs and `node:test` for everything else, and both are correct
  there.
- **`ImportExpression` is flagged unconditionally**, so even `import('./x.js')`
  is rejected. That is deliberate rather than an oversight: nothing in this
  project needs a dynamic import — there is no code-splitting, no lazy route
  and no build step to make one meaningful — and a dynamic specifier is the one
  form the static selectors above cannot inspect.

What this still does not catch is a relative import that resolves *outside*
`src/` — `../../node_modules/x`. Named rather than fixed: it is a strange thing
to write by accident, and catching it means resolving paths, which belongs in a
later Unit if it ever matters.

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

**The design: move the JavaScript check into ESLint too (NFR5.6).** For the
same reason as gap 1 — the parser already knows what is a comment, a string and
a template literal, so `// the fetch (AC5.1)` cannot possibly trip a rule that
matches a `CallExpression`.

The division of labour becomes:

| Check | Owner | Why |
|---|---|---|
| `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, storage, cookies **in JavaScript** | ESLint `no-restricted-globals` / `no-restricted-properties`, already configured by U1 | AST-based, no false positives |
| **External origins and root-absolute URLs — in `.js` *and* `index.html`** | `served-files.test.js`, keeping its URL patterns on both | Still the only check for a URL that never reaches `fetch` |
| URL imports | The gap-1 selectors above | Same parser, same pass |

**Only the API patterns leave the walker, not the URL patterns.** An earlier
revision of this document narrowed `served-files.test.js` to `index.html`
alone, which was an over-correction: just one pattern — `\bfetch\s*\(` — caused
the false positive, and dropping `.js` from the walk would have silently lost
NFR5.1 and NFR8.1 coverage for every JavaScript file.

That loss would have been real, not theoretical. An external URL does not need
`fetch` to leave the machine:

```js
img.src = 'https://tracker.example/p.gif';   // no fetch anywhere
new Audio('https://cdn.example/x.mp3');
location.href = '//evil.example/';
```

None of those is on U1's restricted-global list, and `new Image()`, `Audio` and
`Worker` are not either. The URL patterns in the walker are what catch them,
and they stay.

Two test cases still pin the behaviour:

| Input | Expected |
|---|---|
| `// completes the fetch (AC5.1)` in a module | **passes** — ESLint sees a comment |
| `const r = fetch("/x")` in a module | **fails**, naming the file and line |

A regex-based normaliser would have had worse failure modes than the one the
earlier draft admitted. A regex literal such as `/["']/` opens a phantom string
and hides the real code after it — a **false negative**, which is the direction
a security check must never fail in. Sequential comment-then-string passes
mangle `"http://x"`. Template interpolation hides `${fetch(x)}`. None of these
exist once a parser does the work.

## The new mechanism — the seeded generator

U2 introduces `Rng` (ADR-006, contract C2). The design is three lines of intent
and one constraint:

- `src/rng.js` exports a pure `draw(rng) -> { value, next }`. mulberry32: a
  32-bit state, a handful of shifts and multiplies.
- It has **its own file and an ESLint override for `no-magic-numbers` only**.
  The constants are hex values with no nameable meaning, and `no-magic-numbers`
  covers all of `src/` except the sprite modules.
- It reads **nothing**: not `Math.random`, not `Date`, not `crypto`. It is
  **inside** the entropy restriction, not outside it — an earlier draft of
  `performance-design.md` excluded `rng.js` from the override while this
  document said the ban applied, which was a contradiction that would have left
  the one module whose entire purpose is determinism as the only one free to
  read real entropy.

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
| `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` | ESLint |
| `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie` | ESLint |
| `https://…`, `//host/…` or a root-absolute path, **in `.js` or `index.html`** | `served-files.test.js`, which keeps its URL patterns on both |
| a URL import, or any non-relative import under `src/` | ESLint, **once NFR7.4's selectors land** |
| `Math.random`, `Date`, `performance`, `crypto`, `window`, `document` in a non-shell module | ESLint, **once NFR2.4's override lands** |
| `window.crypto`, or `const { random } = Math` | ESLint, via the restricted globals and the destructuring selector |
| a new package in `dependencies` | `config.test.js` |
| a build script or bundler | `config.test.js` |

Three rows are work this Unit has to do. The rest already hold.

The shift from the earlier draft is that **ESLint owns the API checks in
JavaScript, while the walker keeps its URL patterns on `.js` and
`index.html`.** That is not a reorganisation for tidiness: it removes the false
positive, closes the aliasing routes, and makes the import rule possible at
all — without giving up the URL coverage that catches a network call never
written as `fetch`.

**The concrete edit to `served-files.test.js`** is one thing and no more:
remove `FORBIDDEN_APIS` from the `.js` pass. The URL patterns, the HTML pass
and everything else stay. Until that edit lands, the "comment passes" test case
above is not yet true — the walker would still fail on
`// completes the fetch (AC5.1)` — so the test and the edit go in together.

## Assumptions & Open Questions

- **A-SD1** — Both gaps are closed with ESLint rather than hand-written
  scanning. SUP4 bars adding a dependency; ESLint is already one, so using its
  parser costs nothing. An earlier draft argued the opposite and designed a
  normaliser that would have broken gap 1 outright, since an import specifier
  is itself a string literal.
- **A-SD2** — `src/rng.js` sits at `src/` root purely so its
  `no-magic-numbers` relaxation can be expressed by path. Flat-config overrides
  on different rules compose, so that relaxation does not disturb the entropy
  restrictions that still apply to it.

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
