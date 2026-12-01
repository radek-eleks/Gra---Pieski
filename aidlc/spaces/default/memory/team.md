# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- We work trunk-based: one long-lived branch, `main`, with short-lived topic
  branches cut from it. No `develop` branch, no release branches.
- Every change reaches `main` through a pull request that the repository owner
  approves. `main` is protected — no direct pushes, no force pushes, no
  deleting it. (Source: `CONTRIBUTING.md`, and the one merged pull request in
  the git history.)
- **AI-DLC Construction work follows the same rule.** AI-DLC opens a pull
  request for each Construction branch and the repository owner approves it,
  exactly like any other change. No Construction branch is squash-merged
  straight into `main` by the framework. This settles the contradiction between
  `CONTRIBUTING.md` and the `org.md` worktree default: the repository's own
  rule wins, and `main` stays protected.
- Branch names follow `<type>/<short-description>`, with the types `feat`,
  `fix`, `docs`, `refactor`, `chore`. (Source: `CONTRIBUTING.md`.)
- Pull requests are squash-merged into `main` — one commit per merged branch —
  and the source branch is deleted after the merge. The squash happens at the
  pull request, not instead of it.
- One concern per pull request. Each pull request states what changed, why, and
  how it was tested. (Source: `.github/pull_request_template.md`.)
- The repository owner is the sole reviewer and approver. (Source:
  `.github/CODEOWNERS` assigns every path to one owner.)

## Walking Skeleton

- We build the thin end-to-end slice first and **stop for the owner's approval
  before anything else is built**. For Pieski that slice is: a page that opens
  in a browser, accepts one throw from keyboard and mouse, moves a dog to the
  stick and back, and increments a visible score. Menus, difficulty model, art,
  extra dogs and cats come after.
- **Pass criterion for the slice**: opening the entry page in a desktop browser
  and completing one throw-fetch cycle increases the displayed score by exactly
  1, and leaves the game in a state where a second throw can be made.
- The active scope is `classic`, which declares `skeleton: off` and would
  otherwise run no walking-skeleton ceremony. The owner asked for this stop
  anyway, so the practice is the owner's affirmed choice overriding the scope
  default, not the framework's ceremony switching itself on.

## Testing Posture

- **Methodology**: tdd
- **Ordering**: For each behaviour, write a failing test first and then the code
  that makes it pass, working layer by layer — game state and scoring first,
  then input and throw handling, then the render and game-loop wiring — so no
  production code in a layer is written before a test that fails without it.
- **Methodology evidence**: Test-first is the owner's affirmed choice at the
  practices interview, not a carried-forward default. `org.md`'s unaffirmed
  default is `test-after` and the lead's draft proposed it; the owner chose TDD
  instead, so test-after no longer holds for this project. The choice also suits
  the work: the game's rules — scoring model, difficulty, end condition — are
  still being chosen, and writing the test first is how each rule gets pinned
  down before the code that implements it exists.
- **No line-coverage floor is affirmed.** No coverage percentage applies to this
  project. Test volume and types follow the active Test Strategy, **Standard**,
  and the suite must stay green. Scope `classic` adds no extra new-test floor
  and sets no percentage either; scope floors are additive and never reduce the
  selected strategy.
- Target of the suite — the deterministic parts, asserted on values rather than
  on appearance: scoring, the game-over or end condition, throw-to-landing
  computation, fetch-completion detection, and restart returning state to its
  initial values.
- Exclusion for v1: no automated browser-driving or visual regression tests.
  Rendering and feel are checked by hand in Chrome, Edge and Firefox, and the
  result is written into the pull request's "How tested" section, which
  `.github/pull_request_template.md` already asks for.
- Tests are committed to this repository alongside the code.
- The test runner is conditional on the stack choice. Whatever is chosen must be
  free and runnable with one local command, and must support a test-first loop
  (a fast watch or re-run mode); for a JavaScript or TypeScript browser game
  that is a runner such as Vitest or the Node built-in test runner.
- Per `org.md`, an affirmed quality target is not weakened to make a step pass.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- There is no environment to deploy to in v1. Pieski is a static site with no
  backend and no accounts, so "running it" means opening the entry page in a
  desktop browser, or serving the project folder with one local command — which
  is how the owner defined done.
- **The stack must stay publishable as plain static files**, so GitHub Pages
  remains an option later. Publishing is out of scope for v1; this is a
  constraint on the stack choice, not a step to perform. The owner accepted the
  consequence that goes with it: GitHub Pages is free only for a public
  repository, so publishing that way would make this repository's contents
  public. That decision is deferred; keeping the door open is not.
- This departs from the `org.md` default of "deploy on merge to staging,
  production behind a separate manual approval", which describes a
  multi-environment service. This project has no staging environment, no
  production environment and no deployment approval gate, and inventing them
  would be ceremony with nothing behind it. The only promotion event is a merge
  into `main`.
- Definition of done for a change: it is merged into `main` through an approved
  pull request with CI green, and the game still runs end to end from a fresh
  clone, either by opening the entry page in a browser or by running the
  documented local command.
- Release marking for v1: none. No version tags, no changelog, no release notes.

## Code Style

- **Prettier and ESLint, both configured at the repository root**, each runnable
  as one local command. This is the affirmed tooling choice; the exact
  configuration files follow the stack choice a later Inception stage makes.
- **Lint and tests run in CI on every pull request and on pushes to `main`**, as
  a GitHub Actions workflow. A failing check blocks the pull request. This is a
  real quality gate matching the `org.md` default, not a local-only convention:
  the repository had no CI, and the owner affirmed adding it.
- Local runs still come first — format and lint before pushing — but CI, not
  discipline, is what enforces that they passed.
- Naming follows the language's own idiom — camelCase for JavaScript and
  TypeScript identifiers, PascalCase for classes and types. No project-wide
  rename rules.
- A framework code-style suggestion fires only where the project's own linter
  configuration does not already cover the same point.
- File organisation, once the stack is chosen, keeps the pure game logic —
  scoring, state transitions, throw and fetch computation — in modules that
  touch no DOM and no canvas, so they can be driven test-first without a
  browser; rendering, input binding and the animation loop live in separate
  modules at the edge. This is what makes the TDD ordering above achievable.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
