# U1 Foundations — Tech Stack Decisions

The stack was chosen at Requirements Analysis, where the owner picked vanilla
JavaScript on a canvas from four options. This document records what that means
concretely for U1, what each piece was chosen over, and the one decision this
stage adds.

Nothing here reopens a settled choice. Where a decision was the owner's, it says
so; where it follows mechanically, it says that instead.

## The selections

| Layer | Choice | Decided |
|---|---|---|
| Language | JavaScript, ES modules, no TypeScript | Owner, Requirements Q8 |
| Rendering | `<canvas>` 2D context | Owner, Requirements Q8 |
| Framework | None | Owner, Requirements Q8 |
| Build | None — no bundler, no transpiler, no step of any kind | Follows from C4 |
| Test runner | Node built-in (`node --test`) | This stage |
| Linter | ESLint | Owner, practices Q7 |
| Formatter | Prettier | Owner, practices Q7 |
| CI | GitHub Actions | Owner, practices Q2 |
| Dependency updates | Dependabot, npm and github-actions | Owner, this stage Q1 |
| Local server | Hand-written, Node standard library only | Follows from NFR4 |
| Runtime dependencies | None, permanently | SUP4 |

## Why each, and what it was chosen over

### JavaScript with no TypeScript

The owner chose vanilla JS at Requirements. The consequence reaches further than
it first appears and is worth restating here, because this stage is where a
reader would look for it: **there is no compiler, so nothing checks the shape of
anything.** Contract Design put that choice to the owner again as its own
question and they confirmed it — enforcement is by tests alone, with no JSDoc
type checking and no runtime assertions.

*Rejected: TypeScript.* It would catch the field-shape errors that contract C2's
conformance test now has to catch instead. It was rejected because it requires a
build step, and a build step contradicts C4 and NFR4 — the game must be what is
committed, loaded directly by the browser.

*Rejected: JSDoc with `// @ts-check`.* This would have given real type checking
with no build step and no change to how the code runs. The owner declined it at
Contract Design.

### Node's built-in test runner

Chosen over Vitest and Jest. NFR6 requires tests to run in a plain Node process
with one local command; the built-in runner is the only option that adds zero
dependencies to do it. `team.md` left the runner conditional on the stack and
asked only that it be free, runnable with one command, and support a fast
re-run loop for test-first work — `node --test --watch` satisfies all three.

*Rejected: Vitest.* Better ergonomics and a genuinely nicer watch mode, but it
is a dependency tree, and it exists primarily to test code that goes through a
bundler, which this project does not have.

*Rejected: Jest.* Heavier again, and its ES module support would be friction
rather than help here.

This is the one selection this stage makes rather than inherits. It is recorded
as a decision because `team.md` deliberately left it open.

### No bundler, no transpiler

Not a preference — a constraint. C4 and NFR4 require that `src/` is what the
browser loads. This is also why NFR4 names `node server.js` as the way to run
the game and rules out opening `index.html` from the filesystem: all three
target browsers refuse ES modules over `file://`, so a multi-module game simply
will not start that way.

### A hand-written static server

NFR4 requires that running the game needs no package install, which rules out
`serve`, `http-server` and every other package. So the server uses only Node's
standard library and is committed to this repository.

It is the largest single piece of code in U1, and not by a little. A server that
maps URLs onto files is twenty lines; one that satisfies NFR4.5's nine-step path
algorithm, NFR4.7's `Host` validation and NFR4.8's content types is several
times that, plus a table-driven refusal test with roughly fifteen cases. That is
the right trade — the alternative is a server that hands `.git` and the whole
`aidlc/` record to any page that reaches it — but it should not be mistaken for
a trivial file.

### ESLint and Prettier

The owner's affirmed tooling. Both run as one local command and block the merge
through CI.

One configuration note belongs here rather than in the code: ESLint's
`no-magic-numbers` rule is what pins contract C5 — the promise that every
tunable number lives in `Constants` and nowhere else. It needs sprite modules
and the trivial divisors exempted, or it will flood on the colour-index arrays
that C8 mandates as numbers in code.

### GitHub Actions

The owner affirmed CI as a real blocking gate. Free on a public repository, and
already where the repository lives. Actions are pinned by major version tag and
the workflow token is read-only, both recorded in `security-requirements.md`.

### Dependabot

Added at this stage by the owner's answer. The alternative was tracking
advisories by hand, which in practice means not tracking them. The cost — a
stream of pull requests that each need review — is recorded as an accepted
trade-off rather than glossed.

## What this stack does not give you

Three things, stated because a stack document that only lists wins is not much
use:

- **No type safety.** A misspelled field reads as `undefined` and the failure
  surfaces somewhere else entirely. Contract C2's shape-conformance test is the
  compensating control, and it exists only because this stack has no compiler.
- **No automated rendering check.** Nothing in this stack can assert that the
  game draws correctly. That is a deliberate v1 exclusion, not a gap in the
  tooling, but it means contract C7 has no test behind it and hand-checking in
  three browsers is the only coverage.
- **No dependency on anything that could be upgraded for you.** Zero runtime
  dependencies means no framework fixes a bug for you either. Everything the
  game does, this project writes.

## Assumptions & Open Questions

- **A-T1** — Node's minimum version is whatever ships `node --test` as stable
  with the `--watch` flag; U1 records it in `package.json`'s `engines` field.
  `engines` only warns unless `engine-strict` is set, so the real enforcement is
  CI pinning the same major version in `actions/setup-node`. The development
  machine currently runs Node 24 on Windows.

No open questions.

## Sources

- `../../../inception/requirements-analysis/requirements.md` — NFR4, NFR5,
  NFR6, NFR7, NFR8 and constraint C4.
- `../../../inception/contract-design/contract-summary.md` — C1, C2, C5, C7,
  C10, and the enforcement decision this stage restates.
- `aidlc/spaces/default/memory/team.md` — the affirmed Prettier and ESLint
  choice, the CI gate, and the conditions left open for the test runner.
- The owner's answers: vanilla JS and canvas (Requirements Q8); Prettier and
  ESLint, and CI (practices Q7, Q2); enforcement by tests alone (Contract Design
  Q1); a lockfile plus Dependabot (this stage, Q1).
