# Team Practices — Draft

> **Draft status.** This is the lead's opening proposal, written before the
> practices interview. `aidlc/spaces/default/memory/team.md` is empty under
> every heading, so nothing below is an affirmed team fact yet. Lines drawn
> from `aidlc/spaces/default/memory/org.md` are framework suggestions; lines
> drawn from this repository's own `CONTRIBUTING.md`, `.github/` files and git
> history are observed facts and are marked as such. Every area closes with an
> **Open for the interview** bullet naming what still needs your answer.
>
> Where this draft departs from the `org.md` default, the departure is stated
> in the section rather than left silent.

## Way of Working

- **Integration branch**: main
- We work trunk-based: one long-lived branch, `main`, with short-lived topic
  branches cut from it. No `develop` branch, no release branches. (Matches the
  `org.md` default and the repository's current single-branch history.)
- Every change reaches `main` through a pull request. `main` is protected —
  no direct pushes, no force pushes, no deleting it. (Observed:
  `CONTRIBUTING.md`, and the one merged pull request in the git history.)
- This is the one place where the repository is stricter than `org.md`, whose
  default lets a requested commit land on whichever branch you are already on.
  The repository's own rule wins, and the draft follows the repository.
- Branch names follow `<type>/<short-description>`, with the types `feat`,
  `fix`, `docs`, `refactor`, `chore`. (Observed: `CONTRIBUTING.md`.)
- Pull requests are squash-merged into `main` — one commit per merged
  branch — and the source branch is deleted after the merge. (Observed:
  `CONTRIBUTING.md` prefers squash merge; this also matches the AI-DLC
  worktree default of squash-merging each Bolt branch into `main`.)
- One concern per pull request. Each pull request states what changed, why,
  and how it was tested. (Observed: `.github/pull_request_template.md`.)
- The repository owner is the sole reviewer and approver. (Observed:
  `.github/CODEOWNERS` assigns every path to one owner.)
- **Open for the interview**: whether AI-DLC's Construction worktrees may
  squash-merge a Bolt branch straight into `main`, or must open a pull request
  for each Bolt like any other change. These two cannot both hold — `main` is
  protected, so a direct squash-merge would bypass the rule you wrote in
  `CONTRIBUTING.md`. Your answer changes how every Construction Bolt lands, so
  it needs settling before Construction starts.

## Walking Skeleton

- The active scope is `classic`, which declares `skeleton: off`. By the
  `org.md` rule that means no walking-skeleton ceremony: no bootstrap
  checkpoint and no separate skeleton approval gate. The draft keeps that
  default.
- Suggested anyway, as ordinary engineering sequencing rather than framework
  ceremony: build the thin end-to-end slice first. A walking skeleton is a
  minimal version that runs the whole way through, built first to prove the
  pieces connect before the real features go in. For Pieski that slice is: a
  page that opens in a browser, accepts one throw from keyboard and mouse,
  moves a dog to the stick and back, and increments a visible score. Menus,
  difficulty model, art, extra dogs and cats come after.
- Suggested pass/fail criterion for that slice, so it is verifiable rather
  than a matter of opinion: opening the entry page in Chrome and completing
  one throw-fetch cycle increases the displayed score by exactly 1, and leaves
  the game in a state where a second throw can be made.
- **Open for the interview**: whether you want an explicit stop for your
  approval after that first slice runs (the formal skeleton checkpoint), even
  though scope `classic` leaves it switched off.

## Testing Posture

- **Methodology**: test-after
- **Ordering**: Implement each testable layer — game state and scoring, then
  input and throw handling, then the render and game-loop wiring — and write
  and run that layer's tests immediately after implementing it, before
  starting the next layer.
- **Methodology evidence**: No posture has been affirmed —
  `aidlc/spaces/default/memory/team.md` is empty under `## Testing Posture` —
  so this is the `org.md` unaffirmed default carried forward unchanged. It
  also fits what this project is: the rules of the game (scoring model,
  difficulty, end condition) are explicitly still being chosen, and TDD, BDD
  and ATDD each pay off most when the expected behaviour is pinned down before
  the code is written. You stated no testing preference in the request, so the
  interview decides this rather than the draft.
- Test volume and types follow the active Test Strategy: **Standard**. Scope
  `classic` adds no extra new-test floor and sets no coverage percentage; it
  requires the existing suite to stay green. Scope floors are additive and
  never reduce the selected strategy.
- Suggested target of the suite — the deterministic parts, asserted on values
  rather than on appearance: scoring, the game-over or end condition,
  throw-to-landing computation, fetch-completion detection, and restart
  returning state to its initial values.
- Suggested exclusion for v1: no automated browser-driving or visual
  regression tests. Rendering and feel are checked by hand in Chrome, Edge and
  Firefox, and the result is written into the pull request's "How tested"
  section (`.github/pull_request_template.md` already asks for it).
- Tooling is undecided because the stack is undecided. Whatever is chosen must
  be free and runnable with one local command; for a JavaScript or TypeScript
  browser game that is a runner such as Vitest or the Node built-in test
  runner.
- Holds regardless of the interview outcome, because you stated it: tests are
  committed to this repository alongside the code. And per `org.md`, a
  coverage or quality target, once affirmed, is not weakened to make a step
  pass.
- **Open for the interview**: the methodology (`test-after` as drafted, or
  `tdd`, `bdd`, `atdd`, `custom`); whether to set a line-coverage floor at all;
  and if so, whether it applies only to the pure logic modules.

## Deployment

- There is no environment to deploy to. Pieski is a static site with no
  backend and no accounts, so "running it" means opening the entry page in a
  desktop browser, or serving the project folder with one local command — which
  is exactly how you defined done.
- **Departure from `org.md`, stated plainly**: the org default is "deploy on
  merge to staging, production behind a separate manual approval". That
  describes a multi-environment service. This project has no staging
  environment, no production environment, no deployment pipeline and no
  deployment approval gate, and inventing them here would be ceremony with
  nothing behind it. The only promotion event is a merge into `main`.
- Suggested definition of done for a change: it is merged into `main`, and the
  game still runs end to end from a fresh clone, either by opening the entry
  page in a browser or by running the documented local command.
- Suggested release marking for v1: none. No version tags, no changelog, no
  release notes while you are the only player.
- **Open for the interview**: whether to publish the game later via GitHub
  Pages. Trade-offs — it is free and needs no account beyond the GitHub
  account this repository already uses, and it serves a static site straight
  from `main` or a `docs/` folder; against that, Pages is free only for a
  public repository, so publishing that way makes this repository's contents
  public, and it adds a build or copy step this project does not have today.
  It is out of scope for v1 either way; the question is whether to keep the
  door open when choosing the stack.

## Code Style

- Nothing is configured yet. The repository holds documentation and the AI-DLC
  workspace only — no language, no package manifest, no formatter, no linter,
  no CI workflow — and the stack is explicitly undecided. Everything in this
  section is conditional on the stack choice made later in Inception.
- Per `org.md` we defer to project-level configuration rather than inventing
  rules. Suggested, if the stack is JavaScript or TypeScript (the obvious fit
  for a no-backend browser game): Prettier for formatting with its defaults,
  ESLint for linting, both configured at the repository root, each runnable as
  one local command.
- Naming follows the language's own idiom — camelCase for JavaScript and
  TypeScript identifiers, PascalCase for classes and types. No project-wide
  rename rules.
- **Departure from `org.md`, stated plainly**: the org default has the linter
  run in CI before merge, with failure blocking the pull request. No CI
  platform is configured in this repository and none has been chosen. Until
  one is, formatting and linting are a local step run before pushing, and the
  pull request records that they were run. This weakens the org default, so it
  is called out rather than quietly dropped.
- A framework code-style suggestion fires only where the project's own linter
  configuration does not already cover the same point.
- Suggested file organisation once the stack is chosen, because it is what
  makes the testing posture above achievable: keep the pure game logic —
  scoring, state transitions, throw and fetch computation — in modules that
  touch no DOM and no canvas, so they can be tested without a browser; keep
  rendering, input binding and the animation loop in separate modules at the
  edge.
- **Open for the interview**: whether to add a CI workflow (GitHub Actions is
  free at this repository's usage) that runs lint and tests on every pull
  request — which would restore the `org.md` behaviour and make the quality
  gate real — or to keep all checks local for v1.
