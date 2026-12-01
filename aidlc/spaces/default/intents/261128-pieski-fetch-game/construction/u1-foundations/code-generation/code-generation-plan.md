# U1 Foundations — Code Generation Plan

## Summary

- Builds: the repository's tooling, CI, entry page, and a hardened loopback static server — no game
- Touches: `package.json`, `.npmrc`, `eslint.config.js`, `.prettierrc`, `index.html`, `server.js`, `server/`, `src/shell/`, `test/`, `.github/`
- Tests: about 80 unit and integration tests across 12 files, written test-first

## Why there is no `Adds:` line

U1 has no data model. It creates no object, entity, table, field or column, so
nothing is added that no requirement asks for, and this plan therefore has no
`## Assumptions` section.

## How this plan is ordered

The Testing Contract resolves to **TDD** from the team layer, with the
Standard test strategy and **no line-coverage floor**. Every behavioural layer
is Red (a failing test, with its failing output recorded), then Green (the
least code that passes), then Refactor while green.

The affirmed layer order — "game state and scoring first, then input and throw
handling, then the render and game-loop wiring" — is written for the game. U1
has none of those. The equivalent ordering for this Unit is **pure logic first,
filesystem next, HTTP edge last**, which preserves the contract's intent: no
production code in a layer before a test that fails without it, and the parts
that can be tested without a process come before the parts that cannot.

Three of the contract's five named layers do not exist here. There is no data
model, no repository or data-access layer, and no frontend behaviour beyond one
DOM reader. Those are omitted rather than faked; the layers below are this
Unit's real ones.

---

## Step 1 — Project skeleton and production configuration

- [x] `package.json` with `name`, `private: true`, `type: "module"`, `engines.node`, empty `dependencies`, and the scripts `test`, `serve`, `lint`, `format`, `format:check`
- [x] `.npmrc` containing `ignore-scripts=true`
- [x] `eslint.config.js` — flat config, including `no-magic-numbers` with sprite modules and trivial divisors exempted, plus `no-restricted-globals` and `no-restricted-properties` for the network and storage identifiers
- [x] `.prettierrc` and `.prettierignore`
- [x] `.gitignore` additions for `node_modules`
- [ ] `npm install --save-dev eslint prettier`, then commit the resulting `package-lock.json`

Serves NFR4.3, NFR7.1, SUP1, SUP6, and contract C1's command list. The lockfile
must land in this step because `setup-node`'s cache fails the job without it.

## Step 2 — Test runner and the unit-scoped command

- [x] Verify `node --test` runs and reports with zero test files present
- [x] Create `test/server/`, `test/shell/`, `test/repo/`
- [ ] Record the exact command in `unit-test-instructions.md` and confirm it runs from the workspace root

Serves US12.2. The contract requires a runnable command before the first Red
step, and this is it. Nothing is implemented here.

## Step 3 — `is-inside` — Red

- [x] `test/server/is-inside.test.js`: a path inside the root is inside; the root itself is inside; `..` is outside; `../x` is outside; an absolute path is outside; **a sibling directory such as `Pieski-evil` is outside**; **a legitimate file named `..foo.js` is inside**
- [x] Record the failing output

Serves NFR4.5. The last two cases are the ones the reviewer found wrong in the
design draft, so they are written first and by name.

## Step 4 — `is-inside` — Green

- [x] `server/is-inside.js` using `path.relative`, never `startsWith(root)`, with the `'..' + path.sep` form

## Step 5 — `request-path` — Red

- [x] `test/server/request-path.test.js`, table-driven: query and fragment stripped; `/` rewrites to `index.html`; absolute-form target → 400; `//host/share` → 400; malformed `%` → 400 (not a throw); double-decode `%252e%252e` is **not** refused lexically; `%00` → 400; `\` → 400; `:` → 400 (drive letters and alternate data streams); `..` and `%2e%2e` → 403; `.git/config` → 403; `aidlc/...` → 403; `package.json` → 403; `server.js` → 403; a wrong extension → 404
- [x] Record the failing output

Serves NFR4.5 and NFR4.1 (the `/` rewrite). Roughly fourteen cases — above the
Standard strategy's 5–8 guidance, because the requirement enumerates them.

## Step 6 — `request-path` — Green

- [x] `server/request-path.js`: steps 1–7 of the algorithm plus the lexical allowlist, working in `path.posix` terms so no result depends on `process.cwd()` or the current drive

## Step 7 — Pure path layer — Refactor

- [x] Extract the shared allowlist predicate so the lexical and filesystem checks cannot diverge; tests stay green

## Step 8 — `resolve-file` — Red

- [x] `test/server/resolve-file.test.js` using a temporary directory: `index.html` resolves; a file under `src/` resolves; a directory → 404; a missing file → 404; **a case-only match → 404**; `%252e%252e/package.json` → 403 (the case lexical checking cannot catch); **a junction escaping the root → 403, and this test does not skip on Windows**; 8.3 short-name input canonicalises, probing the volume and skipping visibly if `8dot3name` is disabled
- [x] Record the failing output

Serves NFR4.5. Directory junctions need no elevation on Windows — only file
symlinks do — so a skip here is a failure, not a platform limitation.

## Step 9 — `resolve-file` — Green

- [x] `server/resolve-file.js`: resolve against `ROOT` (from `import.meta.url`), `fs.realpath.native` on both root and target, re-check containment and allowlist on the canonical forms, compare case-sensitively, `stat` for directory and existence

## Step 10 — HTTP guards and content types — Red

- [x] `test/server/method-guard.test.js`: `GET` ok; `HEAD` ok; `POST`, `PUT`, `DELETE` → 405 with `Allow: GET, HEAD`
- [x] `test/server/host-guard.test.js`: `127.0.0.1:<port>` ok; `localhost:<port>` ok; a different host → 403; a different port → 403; **a missing `Host` → 403**; mixed-case hostname ok
- [x] `test/server/mime.test.js`: `.html` and `.js` map correctly with `charset=utf-8`; an unmapped extension returns nothing
- [x] Record the failing output

Serves NFR4.6, NFR4.7, NFR4.8.

## Step 11 — HTTP guards and content types — Green

- [x] `server/method-guard.js`, `server/host-guard.js`, `server/mime.js`

## Step 12 — The server edge — Red

- [x] `test/server/server.test.js`, spawning the real process with `PORT=0`: it prints `http://127.0.0.1:<port>`; `/` serves `index.html` with `text/html`; a `src/` module serves with `text/javascript`; **every response carries `X-Content-Type-Options: nosniff`, refusals included**; `HEAD` returns headers and no body; `Host: evil.example.com` → 403; `/.git/config` → 403; it binds loopback only; a second instance on an occupied port exits non-zero naming the port
- [x] Record the failing output

Serves NFR4.1, NFR4.4, NFR4.6, NFR4.7, NFR4.8 and US12.5.

## Step 13 — The server edge — Green

- [x] `server/respond.js` — the single writer for successes and refusals, opening the canonical path, `HEAD` as a flag
- [x] `server.js` — the pipeline in order, `listen` on `127.0.0.1`, the `EADDRINUSE` handler, the printed address

## Step 14 — Server layer — Refactor

- [x] Tidy the pipeline and the decision-object shapes while green

## Step 15 — `view-metrics` — Red

- [x] `test/shell/view-metrics.test.js`: every row of the viewport-to-scale table in `../../../inception/refined-mockups/mockups.md` — 1366x650 → 1x, 1366x768 → 2x, 1920x950 → 2x, 1920x1080 → 3x, 2560x1310 → 3x, 2560x1440 → 4x, below 640x360 → `belowFloor` — plus the centring origins
- [x] Record the failing output

Serves NFR6.2 and contract C10.

## Step 16 — `view-metrics` — Green

- [x] `src/shell/view-metrics.js` — pure, taking viewport width and height in physical pixels, device pixel ratio and the floor, returning the C10 shape minus `sessionId`

## Step 17 — Entry page and viewport reader

- [x] `index.html` — `lang`, title, `<canvas>` with fallback content, a `data:` URI favicon, **relative module URL (`./src/main.js`), never root-absolute**
- [x] `src/shell/read-viewport.js` — the only file touching `window`; supplies measured values and `sessionId`
- [x] `src/main.js` — a minimal entry that sizes the canvas and draws nothing

Serves NFR1.1, NFR4.2, NFR8.1 and US9.1's first frame. No unit test: this is
the layer the affirmed v1 exclusion leaves to hand-checking in three browsers.

## Step 18 — Repository and workflow assertions — Red

- [x] `test/repo/config.test.js`: `dependencies` empty (NFR4.3, SUP4); no build script or bundler, and no `jsdom`, `puppeteer` or `playwright` (NFR4.2, NFR6.1); no module outside `test/` imports a non-`node:`, non-relative specifier (SUP4); `.npmrc` has `ignore-scripts` (SUP6); the lockfile exists (SUP1)
- [x] `test/repo/workflow.test.js`: the workflow uses `npm ci` and not `npm install` (SUP1); every `uses:` carries an `@` ref (SUP3); `permissions: contents: read` at workflow level and `on: pull_request` with no `pull_request_target` (SUP5); **the job is named `test` with `os` as the sole matrix key and no custom `name:`**, so the required-check names are `test (ubuntu-latest)` and `test (windows-latest)`; `fail-fast: false`; `timeout-minutes` set; `cancel-in-progress` conditional on the ref
- [x] `test/repo/served-files.test.js`: no served file references an external origin, a URL import, or a root-absolute path (NFR5.1, NFR8.1); none uses `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, storage or cookies (NFR5.2)
- [x] `test/repo/skip-guard.test.js`: the platform-specific tests for the platform now running did **not** skip
- [x] Record the failing output

Serves SUP1–SUP6 and the NFRs named. `skip-guard` is what stops a silently
disabled Windows test looking like a passing build.

## Step 19 — Repository and workflow files — Green

- [x] `.github/workflows/ci.yml` — triggers, the two-platform matrix, `node-version-file` pointing at `package.json`, `npm ci`, `format:check`, `lint`, `test`, with the permissions, concurrency, timeout and `fail-fast` settings the tests assert
- [x] `.github/dependabot.yml` — `npm` and `github-actions`, weekly (SUP2)

## Step 20 — Whole-suite green, format and lint

- [x] Run the full unit-scoped command and confirm every test passes
- [x] Run `npm run format` then `npm run format:check` and `npm run lint`, and fix what they report without weakening a rule
- [ ] Hand-check the entry page in Chrome, Edge and Firefox and record the result for the pull request's "How tested" section

## Traceability

| Step | Serves |
|---|---|
| 1, 2 | US12.2, NFR4.3, NFR7.1, SUP1, SUP6, C1 |
| 3–9 | NFR4.5, NFR4.1 |
| 10, 11 | NFR4.6, NFR4.7, NFR4.8 |
| 12–14 | US12.5, NFR4.1, NFR4.4, NFR4.6, NFR4.7, NFR4.8 |
| 15, 16 | NFR6.2, C10 |
| 17 | US9.1, NFR1.1, NFR4.2, NFR8.1 |
| 18, 19 | SUP1–SUP6, NFR4.2, NFR4.3, NFR5.1, NFR5.2, NFR6.1 |
| 20 | NFR1.1, and the whole suite green |

## What this plan does not build

- No game. No world, no systems, no renderer beyond sizing a blank canvas.
  That is U2, and the walking-skeleton stop sits after it.
- No browser-driving or visual-regression tests, by the affirmed v1 exclusion.
- Nothing that enables Dependabot security updates, configures branch
  protection, or sets the repository's fork-PR and default-permission settings.
  All three are owner actions in GitHub's interface; no code can assert them,
  and they belong on this Unit's pull request as a checklist.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "tdd",
  "source": "team",
  "ordering": "For each behaviour, write a failing test first and then the code that makes it pass, working layer by layer — game state and scoring first, then input and throw handling, then the render and game-loop wiring — so no production code in a layer is written before a test that fails without it.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: tdd\n- **Ordering**: For each behaviour, write a failing test first and then the code\n  that makes it pass, working layer by layer — game state and scoring first,\n  then input and throw handling, then the render and game-loop wiring — so no\n  production code in a layer is written before a test that fails without it.\n- **Methodology evidence**: Test-first is the owner's affirmed choice at the\n  practices interview, not a carried-forward default. `org.md`'s unaffirmed\n  default is `test-after` and the lead's draft proposed it; the owner chose TDD\n  instead, so test-after no longer holds for this project. The choice also suits\n  the work: the game's rules — scoring model, difficulty, end condition — are\n  still being chosen, and writing the test first is how each rule gets pinned\n  down before the code that implements it exists.\n- **No line-coverage floor is affirmed.** No coverage percentage applies to this\n  project. Test volume and types follow the active Test Strategy, **Standard**,\n  and the suite must stay green. Scope `classic` adds no extra new-test floor\n  and sets no percentage either; scope floors are additive and never reduce the\n  selected strategy.\n- Target of the suite — the deterministic parts, asserted on values rather than\n  on appearance: scoring, the game-over or end condition, throw-to-landing\n  computation, fetch-completion detection, and restart returning state to its\n  initial values.\n- Exclusion for v1: no automated browser-driving or visual regression tests.\n  Rendering and feel are checked by hand in Chrome, Edge and Firefox, and the\n  result is written into the pull request's \"How tested\" section, which\n  `.github/pull_request_template.md` already asks for.\n- Tests are committed to this repository alongside the code.\n- The test runner is conditional on the stack choice. Whatever is chosen must be\n  free and runnable with one local command, and must support a test-first loop\n  (a fast watch or re-run mode); for a JavaScript or TypeScript browser game\n  that is a runner such as Vitest or the Node built-in test runner.\n- Per `org.md`, an affirmed quality target is not weakened to make a step pass."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "tdd",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - Red: write the failing tests and record the failing command output.",
      "Data model / database behavior - Green: implement only enough behavior to pass.",
      "Data model / database behavior - Refactor: improve the implementation while tests stay green.",
      "Repository / data access - Red: write the failing tests and record the failing command output.",
      "Repository / data access - Green: implement only enough behavior to pass.",
      "Repository / data access - Refactor: improve the implementation while tests stay green.",
      "Business logic - Red: write the failing tests and record the failing command output.",
      "Business logic - Green: implement only enough behavior to pass.",
      "Business logic - Refactor: improve the implementation while tests stay green.",
      "API / endpoint - Red: write the failing tests and record the failing command output.",
      "API / endpoint - Green: implement only enough behavior to pass.",
      "API / endpoint - Refactor: improve the implementation while tests stay green.",
      "Frontend behavior - Red: write the failing tests and record the failing command output.",
      "Frontend behavior - Green: implement only enough behavior to pass.",
      "Frontend behavior - Refactor: improve the implementation while tests stay green.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:adc5636df5e768e9d10c1d48df1785779abe9232520598b22967e718bd583c3f",
  "contract_sha256": "sha256:293bbe2608f87e7a3d8a25b77f501ae94c75b5d5df564cc659b4b378799c1dac"
}
```
