# U1 Foundations — CI/CD Pipeline

The one piece of real infrastructure in this project. There is no CD: nothing
is deployed, promoted or released. What exists is a quality gate that runs on
every pull request and every push to `main`, which is the practice the owner
affirmed.

## What triggers it

| Trigger | Why |
|---|---|
| `pull_request` targeting `main` | The affirmed gate: a failing check blocks the merge |
| `push` to `main` | Catches anything that reached the trunk another way, and keeps the default branch's status honest |

**`pull_request`, never `pull_request_target`** (SUP5). On a public repository
that accepts fork pull requests, `pull_request_target` runs with a writable
token in the base repository's context while checking out untrusted code. It is
the standard way CI on a public repository is compromised.

## The stages

Sequential, and each fails the job rather than warning:

1. **Checkout** — `actions/checkout@v4`, pinned by major version tag (SUP3).
2. **Set up Node** — `actions/setup-node@v4`, with `node-version-file`
   pointing at `package.json` so the Node major has **one** source of truth —
   the `engines` field — rather than a number duplicated in the workflow. npm
   caching keyed on the committed lockfile.
3. **Install** — `npm ci`, never `npm install` (SUP1). `ignore-scripts=true`
   from the committed `.npmrc` (SUP6) applies here.
4. **Format check** — `npm run format:check`, which is `prettier --check .`.
5. **Lint** — `npm run lint`.
6. **Test** — `npm test`.

**Formatting is its own stage, and it is not `npm run format`.** `format`
rewrites files, so it can never gate anything: a job that reformats the
checkout and then exits zero tells you nothing. `format:check` reports without
writing, which is what a gate needs.

An earlier draft of this document folded formatting into the lint stage. That
was wrong twice over: it would require `eslint-plugin-prettier` or an
equivalent, which no NFR or tech-stack document declares and which widens
exactly the dependency tree SUP6 exists to keep small; and it would leave
contract C1's affirmed "Prettier and ESLint, each runnable as one local
command" unsatisfied in CI. **U1 therefore adds `format:check` to C1's command
list**, alongside the four already there. Additive, and recorded here because
C1 is a contract.

| Stage | Gates | On failure |
|---|---|---|
| Checkout, Set up Node, Install | Prerequisites | Job fails; the pull request is blocked |
| Format check | Prettier's rules, without writing | Job fails; the pull request is blocked |
| Lint | Code style, and the `no-magic-numbers` rule that pins contract C5 | Job fails; the pull request is blocked |
| Test | Every assertion in the suite, including the path resolver's refusal table and the six supply-chain file assertions | Job fails; the pull request is blocked |

## The platform matrix

The owner chose to run on **both Ubuntu and Windows**. The reason is narrower
and more specific than "cross-platform safety": the path resolver in
`../nfr-design/security-design.md` reaches the same answer by different
mechanisms on each, and only running both proves both mechanisms work.

| Case | ubuntu-latest | windows-latest |
|---|---|---|
| Case-only match returns 404 | By the filesystem being case-sensitive | By `realpath.native` canonicalising the case, then a case-sensitive comparison — **a different code path**, and the one that actually needs proving |
| Escape through a link | Symlink escape | Directory junction escape |
| 8.3 short-name canonicalisation | Not applicable | The real test, where `RADOSL~1` exists |
| `\` separators, drive letters, alternate data streams | Refused lexically, so the test is real but not platform-specific | Refused lexically, and the platform where they would otherwise mean something |

Two corrections to an earlier draft of this table, both of which would have
weakened the suite:

- **The case-only test must run on both platforms, not just Ubuntu.** The first
  draft treated it as Linux-only. But `security-design.md` makes Windows return
  404 for a case-only match too, via `realpath.native` — and that is the
  harder, more fragile mechanism. Running it only on Ubuntu would exercise the
  easy path and skip the one that could break.
- **Creating a directory junction on Windows needs no elevation.** Only *file*
  symlinks require `SeCreateSymbolicLinkPrivilege` or Developer Mode;
  `mklink /J` does not, and the hosted Windows runner is administrator anyway.
  So **the junction test must not skip on Windows**, and a draft that allowed
  it to "skip with a stated reason if that also fails" was inviting exactly the
  silent rot the next paragraph exists to prevent.

"Physically cannot" is also too strong for the case row: NTFS supports
per-directory case sensitivity, so a Windows checkout *could* in principle
behave case-sensitively. The default does not, which is what the test assumes.

**A skip must be a failure on its home platform.** Several cases legitimately
do not apply on one side — 8.3 short names do not exist on Linux, and depend on
the volume even on Windows, since `8dot3name` can be disabled. Those probe and
skip visibly. But `node:test` prints skip counts into the **step log**, not the
job summary, where nobody reads them. So the suite carries an explicit
assertion that **the platform-specific tests for the platform it is running on
did not skip**. Without it, a junction test that silently stops running on
Windows looks exactly like a passing build.

One Node major across both platforms, read from `engines`. The code uses no
version-sensitive API beyond the built-in test runner, so a Node matrix would
multiply jobs without multiplying coverage.

`fail-fast: false`, so a failure on one platform does not cancel the other.
The default would hide the second platform's result precisely when both are
interesting.

## Permissions, concurrency and timeouts

| Setting | Value | Why |
|---|---|---|
| `permissions` | `contents: read`, declared at **workflow** level | SUP5. Sufficient for checkout, the `setup-node` cache and `npm ci`; nothing in the pipeline needs more. At workflow level a job added later inherits the restriction instead of the repository default. |
| Secrets used | **None.** No repository secret exists. | `GITHUB_TOKEN` exists and is constrained by the line above. |
| Dependabot runs | Read-only token, no access to secrets | GitHub's own behaviour; worth stating since Dependabot will open pull requests that run this workflow. |
| `concurrency` | Grouped by workflow name and ref, with `cancel-in-progress` **only off `main`** | Cancelling a superseded pull-request run is free. Cancelling a `main` run is not: it can leave a commit on the trunk with no completed status at all. Express it as `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`. |
| `timeout-minutes` | Set explicitly, a few minutes | The default is six hours. The server smoke test spawns a process and waits for it to print an address; if it ever fails to, the job would otherwise hang for the rest of the day. |

## npm caching

`setup-node`'s `cache: npm` caches `~/.npm`, not `node_modules`, and `npm ci`
rebuilds `node_modules` from the lockfile every run. There is no interaction
with `ignore-scripts=true`: the cache holds tarballs, and scripts were never
going to run from it.

Two things to know rather than discover:

- **`cache: npm` fails the job if no lockfile is present.** The lockfile must
  be committed in the same change as the workflow, not afterwards.
- **With scripts disabled, a package that genuinely needs a postinstall step
  fails at run time, not at install time.** Neither ESLint nor Prettier does.
  If a future tool does, the symptom will be a confusing runtime error rather
  than a clear install failure, and `.npmrc` is the first place to look.

## Deployment, promotion and rollback

There is none of the first two. Stated explicitly because their absence is a
decision:

- **No deployment stage.** Nothing is built, packaged, published or shipped.
  The repository is the artifact.
- **No environment promotion.** There is no staging and no production. The only
  promotion event in the project is a merge into `main`.
- **No blue-green, canary or rolling strategy, and no feature flags.** All
  describe moving traffic between versions of a running service.
- **No artifact management.** `npm ci` produces `node_modules` for the job and
  nothing survives it.

**Rollback** has exactly one meaning here: reverting the merge commit on `main`
through another pull request. `main` is protected, so that is the only route,
and it is the same route as any other change.

## What CI cannot do for you

Everything below needs the owner, in GitHub's web interface, and **none of it
lives in this repository**. That is worth saying plainly against
`infrastructure-specification.md`'s "IaC approach: none" — true of
infrastructure provisioning, but these repository settings are real
configuration that is nonetheless unversioned, unreviewable and invisible to
every check in this pipeline.

### Branch protection on `main`

A workflow reports a status; **it does not block a merge.** For the affirmed
practice to hold, a protection rule must exist and must:

- **Require the status checks**, listed by their per-matrix names. With
  `jobs.test` and `os` as the sole matrix key, those are `test (ubuntu-latest)`
  and `test (windows-latest)`. These names hold only if the job is actually
  named `test`, `os` is the only matrix dimension, and the job sets no custom
  `name:` — so the workflow pins all three, and a test asserts them, exactly as
  it does for SUP1 to SUP6.
  **The order matters**: a check cannot be selected as required until it has
  reported at least once, so the workflow must be merged first and the rule
  added afterwards.
  Getting the name wrong does **not** fail silently. A required check that
  never reports sits as "Expected — waiting for status" and blocks *every*
  merge, permanently. That is loud, but it looks like a broken repository
  rather than a typo.
  An alternative worth considering: one small aggregate job that depends on
  both matrix jobs, used as the single required check. The required-check
  configuration then stops changing every time the matrix does.
- **Require a pull request before merging**, which is the affirmed practice and
  is not implied by requiring checks.
- **Apply to administrators.** The owner is the sole admin, so without this the
  rule is advisory against the only person it governs.
- **Require review from Code Owners**, since `.github/CODEOWNERS` assigns every
  path and the practice names the owner as sole reviewer.

### Repository settings

- **Dependabot security updates and vulnerability alerts**, under Settings →
  Code security. The committed `dependabot.yml` configures *version* updates
  only; the security half is a switch, and nothing in the repository can assert
  it.
- **Fork pull-request workflow approval**, so a first-time contributor's
  workflow run needs approval before it executes. The repository is public and
  takes fork pull requests.
- **Default workflow permissions set to read**, so a workflow that omits a
  `permissions:` block does not inherit write. This pipeline declares its own;
  the setting protects the next one.

### One thing nobody can configure away

**The `*-latest` runner labels move.** When GitHub updates the image, `main`
can turn red with no change to this repository. There is no pinning that avoids
this without taking on image maintenance instead, and it is worth recognising
when a build fails for no apparent reason.

I could not determine whether any protection rule already exists: the
branch-protection API returned 404 when queried, and with a read-only token
that is indistinguishable between "no rule" and "cannot see it".

## Sources

- `aidlc/spaces/default/memory/team.md` — the affirmed CI practice, the
  Prettier-and-ESLint tooling choice, and the trunk-based, protected-`main` way
  of working.
- `aidlc/spaces/default/memory/project.md` — the mandated CI rule.
- `../nfr-requirements/security-requirements.md` — SUP1, SUP3, SUP5, SUP6 and
  the Dependabot owner action.
- `../nfr-design/security-design.md` — the refusal table and file assertions
  the test stage runs, and the two mechanisms by which a case-only match
  becomes a 404.
- `../../../inception/contract-design/contract-summary.md` — contract C1, whose
  command list this Unit extends with `format:check`, and C5, whose
  `no-magic-numbers` pin runs in the lint stage.
- The owner's answer at this stage: run the tests on both Ubuntu and Windows.
- `[review]` The architecture reviewer's advisory pass on this document's first
  draft, which found the missing Prettier check, that a case-only match is
  refused on both platforms rather than Ubuntu alone, that directory junctions
  need no elevation so that test must not skip, that `node:test` skip counts do
  not reach the job summary, that a mis-named required check blocks rather than
  silently permits, and that the owner-action list was incomplete.
