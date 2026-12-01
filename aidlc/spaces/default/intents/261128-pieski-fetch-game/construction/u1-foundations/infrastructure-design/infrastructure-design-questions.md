# Infrastructure Design — U1 Foundations — Questions

**Mode:** guided

Most of this stage does not apply to Pieski, and the artifacts say so rather
than inventing content. Settled without asking:

- **No deployment architecture.** There is no compute model, no networking
  topology, no environments. `team.md` records it plainly: there is nothing to
  deploy to in v1, and the only promotion event is a merge into `main`.
- **No infrastructure services.** No database, cache, queue, search, CDN, DNS
  or load balancer. All are forbidden by project rule or simply absent.
- **No monitoring, alerting, SLIs or SLOs.** There is no running service to
  observe. A game that fails on the player's own machine tells them by not
  working.
- **No secrets management.** No secret exists in this project. `GITHUB_TOKEN`
  exists in CI and is constrained to read-only by SUP5.
- **No scaling policy.** Nothing scales.

What is real is the CI pipeline, which U1 actually builds, and it has one
decision that genuinely changes what gets caught.

---

## Q1. [aws-platform] Which platforms does CI run the tests on?

This matters more here than it normally would, because of what U1 is building.
The path resolver in `../nfr-design/security-design.md` behaves differently on
Windows and Linux, deliberately:

- On **Windows**, the filesystem is case-insensitive and has 8.3 short names,
  `\` separators, drive letters and alternate data streams. That is where you
  develop, and where the junction-escape and short-name cases are real.
- On **Linux**, the filesystem is case-sensitive — which is also what GitHub
  Pages is, and the design deliberately makes a case-only match a 404 so local
  behaviour matches published behaviour.

Each platform tests something the other cannot.

A. **Ubuntu only.** Fastest, and it matches the platform the game would be
   published on. The Windows-specific refusal cases — junction escape, 8.3
   short names, `\` separators, drive letters — are skipped or vacuous, on the
   one platform where you actually run the server.
B. **Windows only.** Matches your machine, so every path case runs where it
   means something. The case-sensitivity behaviour that Pages will exhibit
   never gets exercised.
C. **Both, as a matrix.** Every case runs where it is meaningful and is skipped
   with a stated reason where it is not. GitHub Actions minutes are free on a
   public repository, so the cost is wall-clock time on each pull request —
   roughly double, on a suite that will be seconds either way.
X. Other (please specify)

[Answer]: C. Both, as a matrix
