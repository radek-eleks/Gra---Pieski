# U1 Foundations — Code Summary

**126 tests, 126 passing, 0 failing, 0 skipped.** Lint clean, format check
clean. Verified independently of the build agent's report, by running the suite,
`npm run lint` and `npm run format:check` after it finished.

The build produced 123 passing tests. Three more were added, and three defects
fixed, after the code review — see **Fixed after review** below.

No game was built. U1 is the repository's tooling, CI, entry page and a
hardened loopback development server.

## Files created

| Area | Files |
|---|---|
| Root config | `package.json`, `package-lock.json`, `.npmrc`, `eslint.config.js`, `.prettierrc`, `.prettierignore` |
| Entry | `index.html`, `src/main.js` |
| Server | `server.js`, and in `server/`: `is-inside.js`, `request-path.js`, `allowlist.js`, `resolve-file.js`, `method-guard.js`, `host-guard.js`, `mime.js`, `respond.js` |
| Shell | `src/shell/view-metrics.js`, `src/shell/read-viewport.js` |
| CI | `.github/workflows/ci.yml`, `.github/dependabot.yml` |
| Modified | `.gitignore` — one appended `node_modules/` line |

## Tests

| File | Tests |
|---|---|
| `test/server/is-inside.test.js` | 7 |
| `test/server/request-path.test.js` | 25 |
| `test/server/resolve-file.test.js` | 10 |
| `test/server/method-guard.test.js` | 5 |
| `test/server/host-guard.test.js` | 7 |
| `test/server/mime.test.js` | 6 |
| `test/server/server.test.js` | 11 |
| `test/shell/view-metrics.test.js` | 10 |
| `test/repo/config.test.js` | 8 |
| `test/repo/workflow.test.js` | 17 |
| `test/repo/served-files.test.js` | 17 |
| `test/repo/skip-guard.test.js` | 3 |

123 against the plan's estimate of about 80. The difference is per-row table
tests in `request-path` and `served-files`.

TDD was followed: each module's tests were written first and failed with
`ERR_MODULE_NOT_FOUND` (or, for `workflow.test.js`, a missing `ci.yml`) before
the implementation existed, with the failing output recorded.

## Key implementation decisions

- **`server/allowlist.js` was extracted** as the shared predicate used by both
  the lexical and the filesystem checks. Plan Step 7 asked for exactly this, so
  it is a planned refactor rather than an addition, though it is not in the
  module layout the security design drew.
- **`resolve-file.js` exports `ROOT`**, derived from `import.meta.url`, so
  nothing recomputes it.
- **The missing-`Host` test sends a raw HTTP/1.0 request.** Node's own HTTP
  parser rejects an HTTP/1.1 request with no `Host` with a 400 before any
  handler runs, so the guard could not otherwise be reached. It returns 403 as
  specified. No file is read on either path.
- **`.prettierignore` excludes the owner's files** — `.mcp.json`, `README.md`,
  `CONTRIBUTING.md`, `.github/pull_request_template.md`. Without it
  `format:check` fails on files this work is not allowed to edit.

## Deviations from the plan

| # | Deviation | Why |
|---|---|---|
| 1 | The lockfile is not committed | Nothing is committed; the repository rule is to commit only when asked. Step 1's last box stays open. |
| 2 | `package.json` has no `"dependencies": {}` key | `npm install` removed the empty object. NFR4.3 and its test both accept an absent key. |
| 3 | `.gitignore` was appended with a shell command | The content is right, the method was not — file tools were required. The file's line endings are now LF and git warns about it. It is also one of the owner's pre-existing files; the change is one line adding `node_modules/`, which the build could not proceed without. |
| 4 | Step 14 (Refactor) ticked with no edits | The pipeline and decision shapes were reviewed and nothing warranted changing. |
| 5 | Step 18's `config` and `served-files` tests passed on first run | The plan puts Step 17 (entry page) before Step 18, so the files they assert on already existed. Only `workflow.test.js` was genuinely Red. A plan-ordering flaw, not a build shortcut. |
| 6 | Step 12's entry-page server assertions went green at Step 17 | Same cause: they depend on `index.html` and `src/main.js`, which Step 17 creates. |
| 7 | `skip-guard.test.js` deletes `NODE_TEST_CONTEXT` before its child run | Without it the nested `node --test` reports in an internal format instead of TAP. |

## Fixed after review

The code review found one real defect and confirmed two known gaps. Three fixes
were applied and the suite re-run.

**The platform-skip guard could not fail.** This is the serious one, and the
irony is sharp: `test/repo/skip-guard.test.js` exists precisely to stop a
Windows-only test silently ceasing to run, and it was itself silently passing.
It searched the nested TAP output for the first line containing the test name —
which is `# Subtest: <name>`, printed *before* the result line, and which can
never carry `# SKIP`. The real result, `ok 2 - <name> # SKIP`, was never
examined. It now matches the TAP result line with
`/^\s*(not )?ok \d+ - /`.

**Proven, not assumed.** The link-escape test was temporarily flipped to
`it.skip`, the guard was re-run and **failed** with
`link-escape test skipped: ok 2 - a link inside src/ that points outside the root is refused # SKIP`,
and the change was reverted. A guard that has never been seen to fail is not a
guard.

**The trailing slash is fixed.** `/src/main.js/` now returns 404 rather than
serving the file under a second URL. The decoded target is refused when it ends
in `/` and is not the root, before segments are split — the empty final segment
was previously dropped. Three test rows were added: a file, the entry page, and
a directory.

**A file-descriptor leak on client abort is fixed.** `stream.pipe(res)` does
not destroy the source when the destination closes, so a client that aborted
mid-response leaked the descriptor. `res.on('close', () => stream.destroy())`
now covers it.

## One behaviour still does not match the design

**A case-only mismatch returns 403, not the specified 404.** `/SRC/MAIN.JS` is
refused 403 by the lexical allowlist before the filesystem is consulted, while
`src/Main.js` — which passes the lexical check — is correctly 404 from
`resolve-file`. The status depends on which segment differs in case. The design
specifies 404 for a case-only match but gives no status for the lexical form,
so this is an under-specification rather than a contradiction. It is left as it
is rather than guessed at: only the status number differs, nothing is exposed,
and the right answer is a decision about what the design should say.

## Further deviations the review found

Recorded rather than fixed, each with why:

| Finding | Status |
|---|---|
| `resolve-file.js` has no nearest-existing-ancestor fallback for a missing target (NFR4.5 step 8) | Not fixed. Nothing is exposed; the only visible difference is that a missing file beneath an escaping junction returns 404 instead of 403. Recorded here because the summary previously did not mention it. |
| SUP4's second assertion — that no module outside `test/` imports a non-`node:`, non-relative specifier — was not written | Not fixed. The requirements document defines SUP4 as "same test as NFR4.3", which exists and passes. Current imports do comply, so this is a missing belt beside a working pair of braces. |
| `view-metrics.test.js` has no fractional-devicePixelRatio case | Not fixed. Origins are computed in physical pixels while `index.html` centres with CSS flex, so at a fractional ratio they can differ by one physical pixel. U2's input adapter depends on these origins per contract C10, so this needs settling **before U2**, not here. |
| `workflow.test.js` does not assert the absence of a job-level `permissions` block | Not fixed. The file is correct today; nothing would catch a later job overriding the read-only default, which is the exact risk SUP5 exists for. |

## What the review confirmed as sound

Worth recording, because it is the part that mattered most: **no input was
found that reaches a file it should not, and no crash an unauthenticated local
request can cause.** The reviewer probed Windows reserved device names
(`src/con.js`, `src/aux.js`, `src/nul.js` — all 404), trailing-dot and
trailing-space directories, 8.3 short names, and symlinks within `src/`. Single
decode with the `URIError` catch, the `path.posix` independence from `cwd`, the
`'..' + sep` containment form, `realpathSync.native` on both root and target,
and the single response writer were all verified against the design.

## Tests written but not executed

None. Every test written in this Unit ran, in this stage, on this machine, and
passed.

## Verification not performed

**The browser hand-check is incomplete.** The affirmed practice requires
checking in Chrome, Edge and Firefox, with the result written into the pull
request. The build agent checked only the built-in browser pane, where the
canvas measured 640x360 at scale 1 for a 1366x650 viewport and 1280x720 at
scale 2 for 1366x768 — both matching the mockups' table, with no console
errors. That is evidence the scaling works; it is **not** the affirmed
three-browser check, and NFR1.1 is not fully verified until someone runs it.

This is the one thing in U1 that no test can cover, by the owner's own v1
exclusion of browser-driving tests.

## Open items

- **Record the corrected test command** — done in `unit-test-instructions.md`.
  The directory form the plan recorded does not run on Node 24; the glob form
  does, and was verified at 123 passing.
- **Add `server/` to contract C1's layout block** in
  `../../../inception/contract-design/contract-summary.md`, which the security
  design asked U1 to do.
- **Commit everything**, including `package-lock.json`. Nothing is committed or
  pushed.
- **Five repository settings no code can assert**: branch protection on `main`
  with `test (ubuntu-latest)` and `test (windows-latest)` as required checks
  (addable only after the workflow has reported once), requiring pull requests,
  applying to administrators, Dependabot security updates, fork-PR workflow
  approval, and default workflow permissions set to read.
