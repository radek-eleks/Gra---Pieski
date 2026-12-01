# U2 First fetch — CI/CD Pipeline

U1 built the pipeline. U2 does not rebuild it: the triggers, the two-platform
matrix, the permissions, the concurrency rule and the timeout are all unchanged
and are specified in
`../../u1-foundations/infrastructure-design/cicd-pipeline.md`.

What changes is **what the test stage now runs**, and one of the additions
behaves unlike anything U1 put in it.

## What U2 adds to the existing stages

| Stage | U2's addition |
|---|---|
| Format check | Nothing. More files, same command |
| Lint | **The config itself gains rules** — the inverted `src/**` restriction, the import selectors, the aliasing selectors. Lint now fails on a simulation module that reads the clock, not just on style |
| Test | The game-rule suite, the edge-buffer tests, the ESLint fixture tests, and **a benchmark** |

The suite grows from 126 tests to roughly 200. None of that needs a pipeline
change — `node --test` discovers them, and the workflow's 10-minute timeout has
ample room.

One discovery caveat worth stating before someone trips on it: on Node 24 the
runner treats **any `.js` file under `test/`** as a test file. A fixture or a
shared helper placed there will be executed as a test, which for a helper that
exports functions means a file that runs and asserts nothing. Helpers belong in
a `test/helpers/` directory named so the glob excludes them, or beside the code
they support.

## The benchmark is different from everything else in the suite

NFR2.1 asserts a ratio and a coarse absolute figure for simulation step cost.
It is the first thing in this project whose result depends on **the machine it
runs on**, and CI runners are shared, noisy and variable.

Three decisions follow, and they are the substance of this document:

**It runs on both platforms, and the absolute assertion must survive the
slower.** The ratio — a ten-entity step under 3x a two-entity step, measured in
the same process — is unaffected by machine speed, because both halves slow
down together. That is why the ratio is the real guard and the absolute figure
is a coarse net set at roughly 75x the measured cost.

**The ratio is the fragile one, not the absolute figure.** An earlier draft had
this backwards. The margins are not comparable: 1.37x measured against a 3x
bound is about **2.2x** of headroom, while the absolute bound has about 75x. And
"both halves slow down together" holds only for a *steady* slowdown such as a
slower CPU — it fails for bursty contention, a GC pause, or a noisy neighbour
landing in one half and not the other. `node --test` runs files as parallel
processes, so on a small runner the benchmark competes with the server tests,
which spawn real processes and bind sockets.

So the measurement is made robust rather than merely bounded:

- **Interleave the batches** — two entities, ten, two, ten — and compare
  **medians**, not single runs. A burst then lands in both halves or in
  neither.
- **Give the benchmark its own file** so `node --test`'s parallelism does not
  run it beside the server tests.

**On a flake, the response depends on which assertion failed.** The absolute
bound: widen it. The ratio: **do not loosen it** — add batches and compare
minima instead, because a ratio that has drifted toward 3x is the thing the
test exists to detect. Never retry the job, and never mark the test as allowed
to fail; a benchmark that teaches people to re-run CI destroys every other
check in that job.

**Locally it will be noisier than in CI.** The affirmed test-first loop runs
`node --test --watch` on a laptop doing other things, and a timing assertion
will occasionally fail there. That is expected and is not a reason to weaken
it: the benchmark file is excluded from the watch command, and CI is where it
counts.

**Warm-up is part of the test, not an optimisation.** A cold step measured ten
times the warm figure. Without the warm-up the benchmark measures the JIT, and
on a cold runner it would measure it differently every time.

## The ESLint fixture tests

New in U2 and worth naming separately, because they are tests *of the build
configuration* rather than of the game.

They load the **real** `eslint.config.js` through ESLint's `Linter` and assert,
per scope, which rules report and which do not — the table in
`../nfr-design/performance-design.md`. They exist because flat config replaces
rather than merges a rule key, so a later block can silently disable an earlier
restriction, and a comment saying "order matters" cannot fail CI.

They run in the ordinary test stage. ESLint is already a devDependency, so
nothing new is installed. Two loading details decide whether they work:

- **Pass `cwd` or `basePath` explicitly and use forward-slash virtual
  filenames.** The config's `files` globs resolve against the Linter's working
  directory, and on Windows a backslash path matches nothing.
- **Every scope needs a positive control.** A "must be allowed" row passes
  vacuously if no config block matched the virtual filename at all — the rule
  was never active, so of course it did not report. Each scope therefore also
  asserts something it *must* report, which proves a block matched. The
  `test/**` and shell rows need this most, because they are the permissive
  ones.

### The hole lint alone leaves

Once `FORBIDDEN_APIS` leaves the walker's JavaScript pass, **ESLint is the only
guard** for network and storage APIs under `src/`. And ESLint has an escape
hatch the walker did not: a single

```js
/* eslint-disable no-restricted-globals */
```

at the top of a game module silences NFR5.4, NFR2.4 and NFR5.5 for that whole
file, and CI stays green. The fixture tests cannot see it, because they lint
fixture strings rather than real files.

So the config sets **`noInlineConfig: true` for `src/**`**, which makes a
disable comment inert there, and `reportUnusedDisableDirectives` so a stale one
is reported rather than ignored. The shell and `test/` keep their directives —
the restriction exists for the simulation, not for the places that legitimately
touch the host.

Without this, moving the API checks into ESLint would have traded a check with
no escape hatch for one with a one-line bypass.

## What has not changed

- **No deployment, promotion, rollback or artifact.** The repository is still
  the artifact; `main` is still the only promotion event.
- **No new permission.** `contents: read` at workflow level still covers
  everything.
- **No new secret.** There are still none.
- **The required-check names are still** `test (ubuntu-latest)` and
  `test (windows-latest)`, which matters for the branch-protection rule that is
  still an owner action.

## One thing U1 learned that U2 inherits

U1's first merge turned `main` red: `format:check` failed on every file on
Windows, because the runner checks out CRLF and Prettier defaults to LF. The
`.gitattributes` fix landed separately and `main` is green on both platforms.

It is recorded here because it is the only evidence so far that the Windows job
can pass at all, and because it is what the two-platform matrix was for.

U2 gives the matrix a second reason, though a narrower one than an earlier
draft claimed. **Floating-point arithmetic does not differ between the
platforms** — IEEE 754 is IEEE 754, and the step costs will agree. What differs
is **timer granularity and process scheduling**, which is exactly what the
benchmark measures, so the two runners can disagree about a timing assertion
while agreeing about every computed value. That is a reason to keep both, not a
reason to expect divergence.

## Assumptions & Open Questions

- **A-CI1** — The benchmark runs in the same job as the tests rather than its
  own. A separate job would double the runner time for one assertion, and
  would add a third required-check name to the branch-protection rule.

No open questions.

## Sources

- `../../u1-foundations/infrastructure-design/cicd-pipeline.md` — the pipeline
  this Unit inherits unchanged, and the owner actions still outstanding.
- `../nfr-design/performance-design.md` — the benchmark design, the warm-up
  requirement, and the per-scope assertion table the fixture tests implement.
- `../nfr-requirements/performance-requirements.md` — NFR2.1 and its measured
  figures.
- `aidlc/spaces/default/memory/team.md` — the affirmed CI practice.
