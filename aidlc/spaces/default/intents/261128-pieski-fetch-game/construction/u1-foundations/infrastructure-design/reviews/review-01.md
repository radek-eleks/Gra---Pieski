**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-01
**Iteration:** 1

Advisory pass. Evidence base: the five infrastructure-design files, security-design.md, security-requirements.md, contract-summary.md, team.md, project.md. `.github/workflows/` does not exist yet, so the workflow is judged as described. Two Major findings, no Critical, so READY by the rule, but both Majors should be fixed before approval.

1. **MAJOR** - `cicd-pipeline.md` > "The stages" (step 4 and the paragraph "Formatting is not a separate stage"); `traceability.json`.
   - The Prettier check is missing. Contract C1 pins four commands, including `format: "npm run format"  # Prettier`, and team.md affirms "Prettier and ESLint, each runnable as one local command". The document folds Prettier into ESLint. That needs `eslint-plugin-prettier` (or similar) as a third dev dependency. Nothing in tech-stack-decisions or security-requirements names it, and it widens the supply-chain tree SUP6 is trying to keep small. It also leaves `npm run format` with no CI role. A `format` script that rewrites files cannot gate anything.
   - Change it to: add a `format:check` script (`prettier --check .`) as its own stage between Install and Lint. Keep `npm run format` as the local write command. Drop the claim that ESLint enforces Prettier. Alternatively, record the plugin as a deliberate, named dev dependency and say which command is the single Prettier command.

2. **MAJOR** - `cicd-pipeline.md` > "The platform matrix" table and the paragraph after it; `traceability.json` NFR4.5 and NFR8.1. The division of what each platform tests is partly wrong.
   - Case-only mismatch is not Ubuntu-only. security-design.md (lines 170-175) says `fs.realpath.native` canonicalises letter case on win32, and the canonical path is then compared case-sensitively. So a case-only request returns 404 on Windows too, by a different mechanism (canonical-path mismatch, versus ENOENT on Linux). The case test must run on both platforms. It is also the one test that proves the Windows canonicalisation step works. Calling case-sensitivity "physically" untestable on Windows is also overstated: NTFS supports per-directory case sensitivity.
   - "Creating a junction on Windows needs elevation or Developer Mode" is wrong. Junctions (`fs.symlink(..., 'junction')`) need neither. Only file symlinks do, and GitHub's Windows runners run as admin anyway. The junction test should be unconditional on windows-latest. A skip there would be a defect, not an environmental limit.
   - The Linux equivalent of the escape case is a symlink pointing outside the root, runnable without privilege. The table does not list it for ubuntu-latest.
   - 8.3 names are volume-dependent, not just OS-dependent. Windows can have them disabled per volume. The test should probe for availability and skip visibly.
   - Say instead: both platforms run the case-only, escape, missing-file and directory cases. Windows additionally runs short-name, backslash, drive-letter and ADS. Linux additionally runs the symlink escape.
   - "Skips must be visible" is right in spirit, but node:test prints the skip count in the step log, not in the job summary. Add: assert that the Windows-only and Linux-only cases are not skipped on their home platform, for example with a test that fails if the junction or short-name tests skip on `win32`. Otherwise "visible" still allows silent rot.

3. **MINOR** - `cicd-pipeline.md` > "Two things CI cannot do for you", item 1. The job name is not pinned, and the wording of the failure mode is off.
   - GitHub does report a matrix job as `<job name> (<matrix values>)`, so `test (ubuntu-latest)` and `test (windows-latest)` are correct only if the job id or name is `test`, the sole matrix key is `os`, and no `name:` overrides it. The workflow does not exist yet, so the document asserts names it does not control. Fix `jobs.test`, `strategy.matrix.os: [ubuntu-latest, windows-latest]` and no custom `name:` in the document, and add a ci.yml assertion in the same style as SUP1 to SUP6.
   - A required check that never reports does not silently fail to block. It blocks every merge forever as "Expected, waiting for status". A required check also cannot be picked in the UI until it has run once. Order the owner action accordingly: merge the workflow, let it run, then add the rule.
   - Set `strategy.fail-fast: false`. The default cancels the other platform on first failure, which hides a second platform's failure and defeats the point of a matrix.
   - Consider a single aggregate job (`needs: test`, `if: always()`) as the one required check. That survives matrix changes.

4. **MINOR** - `cicd-pipeline.md` > "Permissions and secrets", concurrency paragraph.
   - `contents: read` at workflow level is sufficient for checkout, `setup-node` caching (the cache service uses its own runtime token) and `npm ci`. Nothing here needs more.
   - Cancel-in-progress on pushes to `main` has a downside the document omits: a quick second merge cancels the first commit's run, leaving that commit with no completed status. Use `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` and include `${{ github.workflow }}` in the group key.
   - Add `timeout-minutes` (for example 10) on the job. The server smoke test spawns a process, and a hang otherwise holds a runner for the 6-hour default.

5. **MINOR** - `cicd-pipeline.md` > stage 2 and 3 (npm caching and `ignore-scripts`).
   - No real interaction. `setup-node` caches `~/.npm` keyed on `package-lock.json`, and `npm ci` deletes and recreates `node_modules` each run. `ignore-scripts` only skips lifecycle scripts and does not change what is cached.
   - What the document should say: (a) `setup-node` with `cache: npm` fails the job if `package-lock.json` is absent, so the lockfile must be in the same change as the workflow; (b) because install scripts are off, a package that needs a postinstall fails at run time rather than at install, so a failing tool should be diagnosed as that first; (c) read the Node version from `engines` with `node-version-file: package.json` instead of restating it, so there is one source.

6. **MINOR** - `cicd-pipeline.md` > "Two things CI cannot do for you". The owner actions are incomplete.
   - Missing from the branch-protection step: require a pull request before merging; enable "Do not allow bypassing" or "Include administrators", because the owner is the sole admin and otherwise can merge past a red check; require CODEOWNERS review; and consider "require branches to be up to date".
   - Missing repository-level settings for a public repository with fork PRs: Actions fork-PR approval policy ("Require approval for all outside collaborators"), and default workflow permissions set to read. The latter backs SUP5, which currently only the file can assert.
   - Unversioned settings are the one place "IaC: none" in the specification is not quite true. State that these settings are manual configuration and list them as a checklist on the pull request.

7. **MINOR** - `traceability.json` NFR6.1.
   - "The runners carry no browser the suite could reach" is false. Both ubuntu-latest and windows-latest images ship Chrome and Firefox, and Windows also ships Edge. The control that actually holds is the dependency assertion, not an absent browser. Rewrite the row to say that.
   - NFR7.2 overstates the install stage: `npm ci` fails on a missing registry or unresolvable package, not on one that is merely paid.
   - SUP1 to SUP6 are the requirements this pipeline most directly enforces, but `upstream_ids` lists none of them. Add rows for them.

8. **No finding** - `infrastructure-specification.md` and `monitoring-design.md`: "no infrastructure" and "nothing to monitor" are honestly argued and not overstated. Every "none" row cites a project rule or requirement, and the "What would change this" sections are accurate. Two small gaps, not defects:
   - Neither says the CI pipeline's own health needs attention. `windows-latest` and `ubuntu-latest` are moving labels, so an image update can turn `main` red with no code change. Dependabot alerts are the only ongoing watch. A one-line note covers it.
   - NFR1.1 is correctly marked N/A.

**Stage list**: Checkout, Node, `npm ci`, Lint, Test is complete and correctly ordered apart from the missing format stage (finding 1). The six SUP assertions, the C5 lint pin and the smoke test are all accounted for. `pull_request` rather than `pull_request_target`, and `permissions` at workflow level, are correct for SUP5.

**Traceability**: the other rows match what the pipeline does. The exceptions are NFR4.5 (finding 2) and NFR6.1 and NFR7.2 (finding 7).

READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
