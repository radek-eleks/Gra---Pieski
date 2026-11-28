# Practices Discovery — Questions

These questions settle the five practice areas for Pieski: how work lands,
whether to build a thin end-to-end slice first, how we test, what "deployed"
means, and code style. The draft answers come from
`team-practices.md`; your answers replace them.

**Mode:** (recorded below once chosen)

---

## Q1. [release engineer] How should Construction work land on `main`?

Your `CONTRIBUTING.md` protects `main`: no direct pushes, every change through
an approved pull request. AI-DLC's own default for the branches it creates
during Construction is to squash-merge each piece of work straight into `main`.
Both cannot hold at once, and this changes how every piece of the game lands,
so it needs settling before any code is written.

A. Pull request per piece of work — AI-DLC opens a PR for each Construction
   branch and you approve it, exactly like any other change. Keeps the rule you
   wrote; costs you one approval per piece.
B. Direct squash-merge into `main` — AI-DLC merges each Construction branch
   itself, no PR. Faster for a solo personal project; relaxes `CONTRIBUTING.md`
   for this work.
C. Work directly on `main`, no branches — simplest possible for a solo
   learning project; no PR history, no review step.
X. Other (please specify)

[Answer]:

## Q2. [release engineer] Should we add a CI workflow that runs lint and tests on every pull request?

No CI is configured in this repository. GitHub Actions is free at this usage.
Without it, lint and tests are a local step you run before pushing, and nothing
enforces that they passed.

A. Yes — add a GitHub Actions workflow running lint and tests on every PR and
   on pushes to `main`.
B. No — keep every check local for v1; I run them before pushing.
X. Other (please specify)

[Answer]:

## Q3. [release engineer] What does "released" mean for this game?

You defined done as the game running by opening it in a browser or via a simple
local command. The question is whether to keep the door open for publishing it
on the web later, because that affects the stack choice coming up.

A. Local only — opening the entry page or running one local command is the
   whole story. Nothing is published.
B. Local now, but keep GitHub Pages possible later — the stack must stay
   publishable as plain static files. Note: GitHub Pages is free only for a
   public repository, so publishing that way would make this repository public.
X. Other (please specify)

[Answer]:

## Q4. [quality engineer] How should we write tests relative to the code?

The game's rules — scoring, difficulty, the end condition — are still being
chosen, which is the main argument for writing the code first. Writing the
tests first pins the behaviour down before the code exists.

A. Test-after — build each layer (game state and scoring, then input and throw
   handling, then rendering and the game loop), then write and run that layer's
   tests before moving on. (Drafted default.)
B. Test-first (TDD) — write a failing test for each behaviour, then the code
   that makes it pass.
C. Behaviour-first (BDD) — write Given/When/Then scenarios for the game rules
   first, with lower-level unit tests after the implementation.
X. Other (please specify)

[Answer]:

## Q5. [quality engineer] Should we set a line-coverage floor, and where?

Scope `classic` sets no coverage percentage; it only requires the suite to stay
green. A floor is a number a step is not allowed to fall below once affirmed.

A. No floor — write the tests the Standard test strategy calls for and judge
   them on what they cover, not on a percentage.
B. Floor on the pure logic only — require 80% line coverage of the modules that
   touch no DOM and no canvas (scoring, state, throw and fetch computation);
   rendering and input binding are exempt.
C. Floor across the whole codebase — 80% line coverage everywhere.
X. Other (please specify)

[Answer]:

## Q6. [developer] Should I stop for your approval after the first thin end-to-end slice runs?

A walking skeleton is a minimal version that runs the whole way through, built
first to prove the pieces connect before the real features go in. For Pieski
that slice is: a page that opens in a browser, takes one throw from keyboard
and mouse, moves a dog to the stick and back, and increments a visible score.
Scope `classic` leaves the formal stop switched off; you can turn it on.

A. Yes — build that slice first and stop for my approval before anything else
   is built. Pass criterion: one completed throw-fetch cycle raises the
   displayed score by exactly 1 and leaves the game ready for a second throw.
B. Build the slice first, but don't stop — carry on through the normal stage
   approvals.
C. No special first slice — build in whatever order the plan comes out as.
X. Other (please specify)

[Answer]:

## Q7. [developer] What formatting and linting setup do you want?

Nothing is configured yet and the stack is undecided. These are the free,
no-service options for a browser game.

A. Prettier + ESLint at the repository root, each runnable as one local
   command. (Drafted default for a JavaScript or TypeScript stack.)
B. Formatter only (Prettier) — format consistently, skip the linter for v1.
C. Neither for v1 — no formatter, no linter; keep the setup as small as
   possible.
X. Other (please specify)

[Answer]:
