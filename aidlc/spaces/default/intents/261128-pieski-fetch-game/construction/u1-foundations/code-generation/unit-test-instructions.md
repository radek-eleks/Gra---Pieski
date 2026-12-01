# U1 Foundations — Unit Test Instructions

## The command

Run from the workspace root:

```
node --test "test/server/*.test.js" "test/shell/*.test.js" "test/repo/*.test.js"
```

This is U1's scoped command. It names the three directories this Unit owns, so
later Units adding `test/game/` or similar do not get pulled into it. The
project-wide command `npm test` also exists — contract C1 pins it — and runs
everything; it is **not** this Unit's command.

**Globs, not bare directories.** An earlier draft of this file recorded
`node --test test/server/ test/shell/ test/repo/`. That does not work on Node
24: a directory argument is treated as a module path, so the run fails with
`Cannot find module ...\test\server` before any test executes. The glob form
above was verified at 123 passing, 0 failing, 0 skipped. The quotes matter —
they stop the shell expanding the pattern so Node does it itself, which keeps
the command identical on PowerShell and on a POSIX shell.

The command runs as written from the workspace root. It must be runnable before
the first Red step, which is why Step 2 of the plan creates the three
directories and verifies the runner before any test is written.

## Framework and configuration

Node's built-in test runner, `node --test`. There is no configuration file and
no test framework package — that is the point of choosing it. `node:test` and
`node:assert/strict` are imports from the standard library, so NFR4.3 (no
install needed) and SUP4 (zero runtime dependencies) both hold.

For the test-first loop, `node --test --watch test/server/ test/shell/ test/repo/`
re-runs on change. The affirmed practice asks for a fast re-run mode and this is
it.

## What each file covers

| File | Component | Tests | Notes |
|---|---|---|---|
| `test/server/is-inside.test.js` | `server/is-inside.js` | ~7 | Includes the sibling-directory case (`Pieski-evil`) and the legitimate `..foo.js` |
| `test/server/request-path.test.js` | `server/request-path.js` | ~14 | Table-driven. Above the 5–8 guidance because the requirement enumerates the cases |
| `test/server/resolve-file.test.js` | `server/resolve-file.js` | ~8 | Needs a temporary directory. Platform-specific cases here |
| `test/server/method-guard.test.js` | `server/method-guard.js` | ~5 | |
| `test/server/host-guard.test.js` | `server/host-guard.js` | ~6 | Includes the missing-`Host` case |
| `test/server/mime.test.js` | `server/mime.js` | ~4 | |
| `test/server/server.test.js` | `server.js`, `server/respond.js` | ~9 | Integration: spawns the real process with `PORT=0` |
| `test/shell/view-metrics.test.js` | `src/shell/view-metrics.js` | ~8 | One per row of the mockups' viewport-to-scale table, plus origins |
| `test/repo/config.test.js` | `package.json`, `.npmrc`, lockfile | ~6 | |
| `test/repo/workflow.test.js` | `.github/workflows/ci.yml`, `dependabot.yml` | ~9 | Includes the job-name and matrix-key assertions the required checks depend on |
| `test/repo/served-files.test.js` | `index.html`, `src/` | ~5 | The NFR5 walkers |
| `test/repo/skip-guard.test.js` | the suite itself | ~1 | Asserts the running platform's own platform-specific tests did not skip |

About 80 tests. The Standard strategy asks for 5–8 per component with
integration tests at key boundaries; `request-path` and `workflow` exceed that
because their requirements are enumerations, and `skip-guard` is below it
because it is one assertion about the suite.

## Expected coverage targets

**No line-coverage floor applies to this project.** `team.md` affirms this
explicitly: test volume and types follow the Standard strategy, and the suite
must stay green. Scope `classic` adds no percentage either.

So there is no coverage threshold to configure, none to measure, and none that
could fail this Unit's run. Build and Test verifies the suite is green on the
assembled project rather than checking a percentage.

One target is genuinely unmeasurable here and is stated rather than papered
over: **rendering has no automated coverage at all.** `index.html`,
`read-viewport.js` and the canvas sizing are checked by hand in Chrome, Edge and
Firefox, by the affirmed v1 exclusion of browser-driving and visual-regression
tests, and the result goes in the pull request.

## Mocking and stubbing

Almost none, deliberately.

- **The pure modules take nothing but values.** `is-inside`, `request-path`,
  `mime`, `method-guard`, `host-guard` and `view-metrics` are all called with
  plain arguments and asserted on their return. Nothing to mock.
- **`resolve-file` uses a real temporary directory**, created with
  `fs.mkdtemp` in `os.tmpdir()` and removed afterwards. The filesystem
  behaviour under test — `realpath.native`, case handling, junctions — is
  exactly what a mock would hide, so mocking it would defeat the test.
- **`server.test.js` spawns the real process** with `child_process.spawn` and
  `PORT=0`, reads the printed address, and uses `fetch` against it. No HTTP
  mocking: the point is that the real server behaves.
- **`read-viewport.js` has no test.** It touches `window`, and testing it would
  need a DOM shim, which NFR6.1 forbids. It is kept trivial so there is as
  little as possible in it to be wrong.

## Test data management

No fixtures directory and no test database.

- Path cases are **literals in a table** inside the test file, so the input and
  the expected status are visible on one line.
- `resolve-file` builds its tree in the temporary directory per test and tears
  it down in an `after` hook.
- `server.test.js` serves the real repository, so its expectations reference
  files that actually exist (`index.html`, a real module under `src/`).
- Repository assertions read the real `package.json`, `ci.yml` and `.npmrc`.
  They are the files under test; there is nothing to fabricate.

## Platform-specific tests

Several cases apply on one platform only, and the rule is that a skip must be
deliberate and visible:

| Case | Where it runs | Where it skips |
|---|---|---|
| Directory junction escape | Windows — **must not skip**, junctions need no elevation | Linux, where the symlink equivalent runs instead |
| Symlink escape | Linux | Windows, where file symlinks need elevation |
| 8.3 short-name canonicalisation | Windows, when the volume has `8dot3name` enabled | Linux, and Windows volumes with it disabled — probe, then skip with the reason |
| Case-only match returns 404 | **Both** — Linux by the filesystem, Windows through `realpath.native` | Neither |

`node --test` prints skip counts into the step log rather than anywhere
prominent, so `test/repo/skip-guard.test.js` asserts that the tests belonging to
the platform now running did not skip. Without it, a junction test that quietly
stops running on Windows is indistinguishable from a passing build.
