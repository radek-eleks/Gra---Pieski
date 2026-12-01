# Practices Discovery — Evidence

> Lead integration (Step 5). Collaborators are off for this run, so no support
> agent inspected anything and no contribution files exist under
> `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/practices-discovery/contributions/`.
> Everything recorded here was inspected or inferred by the lead
> (`aidlc-pipeline-deploy-agent`), then resolved against the owner's answers in
> `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/practices-discovery/practices-discovery-questions.md`,
> where all seven `[Answer]:` tags are filled.

## Upstream inputs

This stage declares six `consumes` artifacts, every one of them
`required: false` and `conditional_on: brownfield`. **This workspace is
Greenfield** (`aidlc-state.md` → `**Project Type**: Greenfield`, source:
workspace scan), and `reverse-engineering` is marked `SKIP` in the execution
plan for exactly that reason. None of the six artifacts exists, and their
absence is correct rather than missing coverage:

| Upstream artifact | Would have lived at | Status |
| --- | --- | --- |
| `code-structure` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/code-structure.md` | Absent — greenfield, stage skipped |
| `technology-stack` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/technology-stack.md` | Absent — greenfield, stage skipped |
| `dependencies` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/dependencies.md` | Absent — greenfield, stage skipped |
| `code-quality-assessment` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/code-quality-assessment.md` | Absent — greenfield, stage skipped |
| `architecture` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/architecture.md` | Absent — greenfield, stage skipped |
| `business-overview` | `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/reverse-engineering/business-overview.md` | Absent — greenfield, stage skipped |

The stage's own declared input,
`aidlc/spaces/default/intents/261128-pieski-fetch-game/aidlc-state.md`, was
read and is the source of the project type, scope, depth, test strategy and
ceremony switches used throughout.

## Sources

Each source below was read directly; nothing in this section is inferred.

- `[desc]` Initial description: the verbatim project request, read from
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/aidlc-state.md`
  (`**Project**`) with
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/project-description.json`
  named as its source. Supplies the original rules in `discovered-rules.md`:
  static site, no backend, no accounts, no paid services, desktop
  Chrome/Edge/Firefox only, keyboard and mouse only, the v1 exclusion list,
  tests committed to the repository, and the instruction to ask rather than
  assume.
- `[Q1]`–`[Q7]` The completed interview,
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/practices-discovery/practices-discovery-questions.md`.
  Human answers; they outrank every default below wherever the two differ.
  Recorded decision by decision under "Interview decisions".
- `[scope]` Workflow-selected scope: `classic`, from `aidlc-state.md`
  (`**Scope**`) and `.claude/scopes/aidlc-classic.md`. That scope file declares
  `skeleton: off` — overridden for this project by the owner's `[Q6]` answer —
  and `classic` is one of the scopes that `org.md` gives no extra new-test
  floor. Depth `Standard`, Test Strategy `Standard`, Collaborators `off`,
  Learnings `on`, Sensors `on` all come from the same state file.
- `[memory:M1]` `aidlc/spaces/default/memory/org.md` — read for the five
  matching sections (`## Way of Working`, `## Walking Skeleton`,
  `## Testing Posture`, `## Deployment`, `## Code Style`). Treated as suggested
  defaults, not established team facts. Supplied: integration branch `main`,
  trunk-based development with squash merges, the unaffirmed testing default
  (`test-after`, implement-then-test ordering, since replaced by `[Q4]`), the
  deploy-on-merge / manual-production-gate default, and the
  defer-to-project-config code-style default.
- `[memory:M2]` `aidlc/spaces/default/memory/team.md` — read and found empty
  under all nine headings. There was no affirmed baseline for this team, so
  nothing here is a re-run default; `team-practices.md` is the first affirmed
  content this project has.
- `[memory:M3]` `aidlc/spaces/default/memory/project.md` — read and found
  empty under all headings, including `## Tech Stack`. Confirms the stack is
  genuinely undecided rather than recorded elsewhere.
- `[memory:M4]` `aidlc/spaces/default/memory/phases/inception.md` — the phase
  guardrails applied while writing: verifiable criteria, no ambiguous language
  without a measurable threshold, and surfacing rather than carrying forward
  contradictions.
- `CONTRIBUTING.md` (repository root) — the strongest evidence in the
  workspace, and human-authored. States that `main` is protected, that nothing
  is committed to it directly, that every change arrives through a pull
  request the owner approves and merges, that branches are named
  `<type>/<short-description>` with the types `feat`, `fix`, `docs`,
  `refactor`, `chore`, that squash merge is preferred, that the branch is
  deleted after merge, that pull requests carry one concern each, and that
  every pull request states what changed, why, and how it was tested.
  Confirmed as binding on AI-DLC's own Construction work by `[Q1]`.
- `.github/pull_request_template.md` — confirms the same flow and adds the
  required "How tested" section, which the manual-browser-check practice
  relies on.
- `.github/CODEOWNERS` — every path assigned to a single owner, so review is
  one person, not a rota or a quorum.
- `README.md` — one paragraph; confirms the project is an in-browser game
  built with this framework and points at `CONTRIBUTING.md`. No technical
  detail.
- Repository root listing and git history — `.claude/`, `.github/`, `aidlc/`,
  `.gitignore`, `.mcp.json`, `CONTRIBUTING.md`, `README.md` and nothing else.
  Three commits on `main`, the most recent a merge of pull request #1. Commit
  at integration time: `5a07a99ddd4bf0e3566b34160854f993bb5b44fd`.

## Inferences (not observed facts)

- **No CI platform existed at discovery time.** Inferred from the absence of
  `.github/workflows/`, and of any other pipeline configuration, in the
  repository listing. `[Q2]` resolves this forward: a GitHub Actions workflow
  running lint and tests is now an affirmed practice and a mandated rule, so
  the draft's local-only departure from `org.md` no longer stands.
- **No language or build system is in use.** Inferred from the absence of any
  package manifest, lockfile, formatter config or linter config, and
  corroborated by `aidlc-state.md` recording `**Languages**: Unknown`,
  `**Frameworks**: Unknown`, `**Build System**: Unknown`. Tooling detail in the
  Code Style and Testing Posture sections is therefore written as conditional
  on the stack choice, even though the tools themselves (Prettier, ESLint) are
  affirmed.
- **Solo delivery.** Inferred from the single CODEOWNERS entry, the stated
  purpose ("personal use and learning") and the single-contributor history.
  This is why there is no multi-reviewer ceremony, no release process and no
  environment tiers.
- **JavaScript or TypeScript is the likely stack.** Inferred from the
  constraints alone — a static site, no backend, runs by opening a file in a
  desktop browser, and now also "stays publishable as plain static files"
  (`[Q3]`) — which only a browser-native language satisfies without a
  compile-and-host step. Still an inference: the actual stack decision belongs
  to a later Inception stage with its own trade-off analysis, not to practices
  discovery.

## Interview decisions

All seven questions are answered and every practice area is settled.

1. **Way of Working — `[Q1]` answer A, "Pull request per piece of work".**
   DECIDED. AI-DLC opens a pull request for each Construction branch and the
   repository owner approves it, exactly like any other change. No Construction
   branch is squash-merged straight into `main`. Recorded in `team-practices.md`
   → `## Way of Working`, and as a mandated and a forbidden rule in
   `discovered-rules.md`.
2. **Code Style / CI — `[Q2]` answer A, "Yes, add CI".** DECIDED. A GitHub
   Actions workflow runs lint and tests on every pull request and on pushes to
   `main`. The quality gate is real, so the draft's "weakened org default"
   framing is withdrawn. Recorded in `team-practices.md` → `## Code Style` and
   as a mandated rule.
3. **Deployment — `[Q3]` answer B, "Local now, keep GitHub Pages possible".**
   DECIDED. The stack must stay publishable as plain static files. Publishing
   is out of scope for v1. The owner accepted the stated consequence: GitHub
   Pages is free only for a public repository, so publishing that way would
   make this repository public. Recorded in `team-practices.md` →
   `## Deployment` and as a mandated rule.
4. **Testing Posture / methodology — `[Q4]` answer B, "Test-first (TDD)".**
   DECIDED, overriding the drafted `test-after`. `- **Methodology**: tdd` with
   a test-first ordering sentence in `team-practices.md` → `## Testing
   Posture`, and "write the test before the code" as a mandated rule. The
   draft's argument for test-after — that the game's rules are still being
   chosen — did not survive the owner's answer and has been removed rather
   than left standing.
5. **Testing Posture / coverage — `[Q5]` answer A, "No floor".** DECIDED. No
   line-coverage percentage is affirmed for this project. The Standard test
   strategy still governs test volume and types, and the suite must stay green.
   No number was invented.
6. **Walking Skeleton — `[Q6]` answer A, "Yes, stop for approval".** DECIDED.
   The thin end-to-end slice is built first and work stops for the owner's
   approval before anything else is built. Pass criterion as accepted: one
   completed throw-fetch cycle raises the displayed score by exactly 1 and
   leaves the game ready for a second throw. Scope `classic` declares
   `skeleton: off`; this stop is the owner's affirmed choice overriding that
   scope default.
7. **Code Style / tooling — `[Q7]` answer A, "Prettier + ESLint".** DECIDED.
   Both at the repository root, each runnable as one local command, and — with
   `[Q2]` — both run in CI on every pull request.

## Resolved contradictions

- **Protected `main` versus direct Bolt squash-merge — RESOLVED by `[Q1]`.**
  The draft flagged that `CONTRIBUTING.md` ("nothing is committed to `main`
  directly; every change arrives through an approved pull request") and the
  `org.md` Way of Working default (each Construction Bolt branch squash-merged
  into `main` by the framework) could not both hold. The owner chose the pull
  request per piece of work, so `CONTRIBUTING.md` governs and the framework
  default is overridden for this project. Nothing is carried forward
  unresolved, as the inception phase guardrails require.
- **Candidate hard rule, now promoted.** "NEVER push directly to `main`; never
  force-push it" was held back in the draft because the owner stated it in
  `CONTRIBUTING.md` rather than in the project request. `[Q1]` confirms it as
  binding on this project's work, so it is now a rule in
  `discovered-rules.md` → `## Forbidden` and will be stamped into
  `aidlc/spaces/default/memory/project.md` on promotion.

## Assumptions & Open Questions

- **The stack itself is still undecided, and deliberately so.** No language,
  runtime, package manager, test runner or rendering approach has been chosen.
  That decision belongs to a later Inception stage, which owes it the
  trade-off analysis the inception guardrails require (at least two
  alternatives, consequences, alternatives rejected). Three affirmed practices
  constrain it rather than decide it: the stack must stay publishable as plain
  static files (`[Q3]`), it must support Prettier and ESLint at the repository
  root (`[Q7]`), and its test runner must be free, runnable as one local
  command, and fast enough for a test-first loop (`[Q4]`).
- **"Simple local command" is not yet defined.** The done criterion names it,
  but which command it is depends on the undecided stack. Left open rather than
  guessed at.
- **Scoring and difficulty model is undecided by design.** The request asks for
  options (throw accuracy, distance, speed, multiple dogs) and reserves the
  choice. This is a requirements decision, not a practice; it belongs to
  `requirements-analysis`. Under the affirmed TDD ordering each scoring rule is
  pinned by a failing test before it is implemented, so the decision must land
  in requirements before the scoring code is written.
- **Cats as distractors are explicitly later, not v1.** Noted so a later stage
  does not read the request's "I later want to add" as a v1 requirement. Not
  written as a `NEVER` rule because it is a deferral, not a prohibition.
- **No evidence of any security, compliance or supply-chain requirement.** No
  secrets, no backend, no user data, no network calls are in scope, so no
  scanning or secret-management practice is set. If the stack introduces npm
  dependencies, dependency scanning becomes worth a one-line practice and the
  now-affirmed CI workflow is where it would run; that is a follow-up once the
  stack is known, not an assumption to act on now.
