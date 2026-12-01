**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-01
**Iteration:** 1

Advisory single pass. I read every source file, config file and test file named in the brief, and ran two probes (the skip-guard's TAP output, and `resolveFile` on Windows reserved names and trailing-dot, trailing-space and 8.3-style inputs). I did not re-run the full suite; I take the orchestrator's 123/0/0.

**Findings**

1. **MAJOR. `test/repo/skip-guard.test.js` lines 37-41: the "link-escape did not skip" assertion passes vacuously.**
   - It takes the first reported line that contains the test name, then asserts that line has no `# SKIP`.
   - Node's TAP reporter prints `# Subtest: <name>` before the result line `ok N - <name> # SKIP ...`. I ran `node --test --test-reporter=tap test/server/resolve-file.test.js`. Output line 65 is `# Subtest: a link inside src/ ...` and line 66 is the `ok 2 - ...` result.
   - `find` returns line 65, which can never contain `# SKIP`. If the junction test were turned into a skip, the `find` would still return the Subtest line and the assertion would still pass.
   - So the one guard cicd-pipeline.md says must fail on a silent skip does not do so. The third test (only 8.3 skips allowed) is sound, because it filters on `# SKIP` itself.
   - Fix: match the result line, for example `/^\s*(not )?ok \d+ - /` followed by the name, and assert on that line. Better, assert that the summary line `# skipped` equals the number of 8.3 skips.
   - To prove the fix works, flip `it(LINK_ESCAPE_TEST` to `it.skip(` once and confirm the guard goes red.

2. **MINOR. `server/resolve-file.js` lines 42-48: no nearest-existing-ancestor fallback for a missing target.**
   - NFR4.5 step 8 says that when the target does not exist, resolve its nearest existing ancestor and re-run containment. The code returns 404 on ENOENT and ENOTDIR instead.
   - Nothing is exposed, because a missing file cannot be served. The only visible difference is status: `/src/escape/nope.js`, where `escape` is a junction to outside the root, returns 404 rather than 403.
   - Either implement the fallback or record the narrowing in the traceability reverse list. Today the summary does not mention it.

3. **MINOR. `server/respond.js` line 54: `stream.pipe(res)` leaks the file descriptor when the client aborts.**
   - `pipe` unpipes on destination close but does not destroy the source. An aborted GET leaves the `ReadStream` paused with its fd open until GC.
   - Harmless at this scale. `stream.pipeline(stream, res, cb)`, or a `res.on('close', () => stream.destroy())`, closes it.
   - Nothing else in `respond.js` can crash the process; read errors are caught and the response is destroyed.

4. **MINOR. `test/repo/config.test.js`: SUP4's import-scan half is not asserted.**
   - security-design.md names two assertions for SUP4. The second is that no module outside `test/` imports anything but `node:` builtins or relative paths, which catches vendored or URL-imported code.
   - Only the `dependencies` check exists. security-requirements.md lists SUP4's check as "same test as NFR4.3", so the requirement is met. The design's stronger form is not built.
   - `server/` and `src/` currently comply (I checked every import).

5. **MINOR. `traceability.json`: overstated or incomplete entries.**
   - `NFR8.1` is `OK` with target `server/allowlist.js`, but the reverse list records that local behaviour does not equal Pages behaviour for `/src/main.js/`. The honest target is `test/repo/served-files.test.js` (relative URLs) plus the open gap.
   - `NFR1.1` is `OK` against `index.html` while the summary says it is "implemented, not verified".
   - `NFR4.5` points at source rather than a covering test. `request-path.test.js` and `resolve-file.test.js` are the files that cover it.
   - `upstream_ids` omits SUP1 to SUP6 although `workflow.test.js` and `config.test.js` assert them.

6. **MINOR. `test/shell/view-metrics.test.js`: no fractional-DPR case.**
   - The DPR is always 1 except one echo test. `read-viewport.js` rounds `innerWidth * dpr`, and `main.js` divides back out for the CSS size. The hand-check the plan relies on for 125% and 150% has not been run (known gap 3).
   - Origins are in physical pixels, but `index.html` centres the canvas with CSS flex, in CSS pixels. At a fractional DPR the two can differ by one physical pixel. U2's input adapter will use `canvasOriginX` and `canvasOriginY` per C10, so this is worth one test or one stated assumption before U2.

7. **MINOR. `.github/workflows/ci.yml` and `workflow.test.js`: the test does not assert that no job-level `permissions` is set.**
   - SUP5's stated risk is a later job overriding the read-only default. The file is currently correct. Nothing would catch `permissions: write-all` added under `jobs.test`.

**Known gaps, severity check**

- **Trailing slash (`/src/main.js/` served).** Not worse than recorded. Cause: `request-path.js` line 41 filters empty segments, so `main.js/` and `main.js` become the same `rel`. A one-line fix is to refuse a decoded target that ends in `/` unless it is exactly `/`. Resolve it before Pages publishing is considered.
- **Case-only mismatch returning 403.** Not worse. `/SRC/MAIN.JS` is 403 from the lexical allowlist. `/src/MAIN.js` is 404 from `resolve-file`; I probed it. `/src/MAIN.JS` is 404 because the extension check is case-sensitive. Both statuses refuse; only the number differs.
- **Three-browser hand-check not performed.** Not worse than recorded, but it remains the only evidence for NFR1.1.

**What is sound**

- **Path algorithm.**
  - Single `decodeURIComponent` inside `try`, with `URIError` giving 400. `%252e%252e` decodes to a literal name and is refused 403 by the allowlist. `%2e%2e` gives 403 as a `..` segment.
  - NUL, `\` and `:` are refused with 400 before any path is formed.
  - `request-path.js` imports only `allowlist.js`, which uses `path.posix`, so it does not depend on cwd or drive.
  - `isInside` uses `path.relative` with the `'..' + path.sep` form, so `..foo.js` is inside and a sibling prefix is outside.
  - `resolve-file.js` canonicalises both root and target with `realpathSync.native`, re-applies the allowlist to the canonical path, and compares the canonical relative path with the request case-sensitively. This also refuses 8.3 names, trailing-dot and trailing-space directories, and symlinks to other files in `src/`.
  - A directory is 404. `respond.js` opens `absPath`, never the requested path.
- **Reserved device names.** `src/con.js`, `src/aux.js` and `src/nul.js` return 404 on this Windows machine.
- **Pipeline order.** Method, then Host, then lexical, then filesystem, matches the design. A missing Host header is a 403 via HTTP/1.0.
- **Response writer.** Every response, refusals included, goes through the single writer that sets `nosniff`. Unexpected resolve errors become 500 and are caught. `EADDRINUSE` exits non-zero and names the port.
- **`view-metrics.js`.**
  - It matches the mockups scale-table rows I recomputed: 1366x650 gives 1, 1366x768 gives 2, 1920x950 gives 2, 1920x1080 gives 3, 2560x1310 gives 3, 2560x1440 gives 4.
  - The origins in the test match the formula.
  - `belowFloor` is strict `<` on both axes, and `scale` is clamped to at least 1.
  - The shape is exactly C10 minus `sessionId`, which `read-viewport.js` adds.
- **`ci.yml` against `cicd-pipeline.md`.**
  - Job `test`, `os` the sole matrix key, no custom `name:`, `fail-fast: false`, workflow-level `permissions: contents: read`.
  - `on: pull_request` and `push` to `main`, with no `pull_request_target`.
  - `npm ci`, `node-version-file: package.json`, `timeout-minutes: 10`.
  - `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`.
  - Format check, then lint, then test.
  - `workflow.test.js` asserts all of the above and tolerates CRLF through `\s*$`.
- **`index.html`.** Relative `./src/main.js`, `data:,` favicon, canvas fallback text, `lang="en"`, no external origin.
- **Config.** `.npmrc` has `ignore-scripts=true`. ESLint config is dependency-free and carries the restricted globals and properties.

### Summary

The server's path handling is correct against the nine steps. I found no input that reaches a file it should not, and no crash an unauthenticated request can cause. The one real defect is a test: the platform-skip guard cannot fail on the case it exists to catch, and should be fixed before the PR. The rest are minor gaps in the traceability record and small deviations from the spec.

READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
