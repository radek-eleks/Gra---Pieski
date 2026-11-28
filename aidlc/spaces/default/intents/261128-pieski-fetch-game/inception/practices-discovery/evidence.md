# Practices Discovery — Evidence (Draft)

> Lead draft (Step 2). Collaborators are off for this run, so no support
> agent inspected anything and no contribution files exist under
> `aidlc/spaces/default/intents/261128-pieski-fetch-game/inception/practices-discovery/contributions/`.
> Everything recorded here was inspected or inferred by the lead
> (`aidlc-pipeline-deploy-agent`). The interview has not run yet, so the
> "Interview decisions" section below is a list of what is still open, not a
> record of answers.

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
ceremony switches used throughout the draft.

## Sources

Each source below was read directly; nothing in this section is inferred.

- `[desc]` Initial description: the verbatim project request, read from
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/aidlc-state.md`
  (`**Project**`) with
  `aidlc/spaces/default/intents/261128-pieski-fetch-game/project-description.json`
  named as its source. Supplies every rule in `discovered-rules.md`: static
  site, no backend, no accounts, no paid services, desktop Chrome/Edge/Firefox
  only, keyboard and mouse only, the v1 exclusion list, tests committed to the
  repository, and the instruction to ask rather than assume.
- `[scope]` Workflow-selected scope: `classic`, from `aidlc-state.md`
  (`**Scope**`) and `.claude/scopes/aidlc-classic.md`. That scope file declares
  `skeleton: off`, which is why the draft runs no walking-skeleton ceremony,
  and `classic` is one of the scopes that `org.md` gives no extra new-test
  floor. Depth `Standard`, Test Strategy `Standard`, Collaborators `off`,
  Learnings `on`, Sensors `on` all come from the same state file.
- `[memory:M1]` `aidlc/spaces/default/memory/org.md` — read for the five
  matching sections (`## Way of Working`, `## Walking Skeleton`,
  `## Testing Posture`, `## Deployment`, `## Code Style`). Treated as suggested
  defaults, not established team facts. Supplies: integration branch `main`,
  trunk-based development with squash merges, the unaffirmed testing default
  (`test-after`, implement-then-test ordering), the deploy-on-merge /
  manual-production-gate default, and the defer-to-project-config code-style
  default.
- `[memory:M2]` `aidlc/spaces/default/memory/team.md` — read and found empty
  under all nine headings. There is no affirmed baseline for this team, so
  nothing in the draft is a re-run default.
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
- `.github/pull_request_template.md` — confirms the same flow and adds the
  required "How tested" section, which the draft's manual-browser-check
  practice relies on.
- `.github/CODEOWNERS` — every path assigned to a single owner, so review is
  one person, not a rota or a quorum.
- `README.md` — one paragraph; confirms the project is an in-browser game
  built with this framework and points at `CONTRIBUTING.md`. No technical
  detail.
- Repository root listing and git history — `.claude/`, `.github/`, `aidlc/`,
  `.gitignore`, `.mcp.json`, `CONTRIBUTING.md`, `README.md` and nothing else.
  Three commits on `main`, the most recent a merge of pull request #1. Commit
  at draft time: `5a07a99ddd4bf0e3566b34160854f993bb5b44fd`.

## Inferences (not observed facts)

- **No CI platform exists.** Inferred from the absence of
  `.github/workflows/`, and of any other pipeline configuration, in the
  repository listing. This is why the draft moves lint and test execution to a
  local pre-push step and flags the departure from `org.md`, which assumes CI
  blocks the pull request.
- **No language or build system is in use.** Inferred from the absence of any
  package manifest, lockfile, formatter config or linter config, and
  corroborated by `aidlc-state.md` recording `**Languages**: Unknown`,
  `**Frameworks**: Unknown`, `**Build System**: Unknown`. The code-style
  section is therefore written conditionally.
- **Solo delivery.** Inferred from the single CODEOWNERS entry, the stated
  purpose ("personal use and learning") and the single-contributor history.
  This is why the draft proposes no multi-reviewer ceremony, no release
  process and no environment tiers.
- **JavaScript or TypeScript is the likely stack.** Inferred from the
  constraints alone — a static site, no backend, runs by opening a file in a
  desktop browser — which only a browser-native language satisfies without a
  compile-and-host step. The draft marks this as conditional; the actual stack
  decision belongs to a later Inception stage with its own trade-off analysis,
  not to practices discovery.

## Interview decisions

All five areas are still open; none has been settled. What the interview must
resolve, in the order the draft raises it:

1. **Way of Working** — whether Construction Bolt branches squash-merge
   directly into `main` (the AI-DLC worktree default) or go through a pull
   request each (what `CONTRIBUTING.md` requires). See the contradiction named
   below.
2. **Walking Skeleton** — whether to switch on a formal approval stop after
   the first end-to-end slice, which scope `classic` otherwise leaves off.
3. **Testing Posture** — the methodology (`test-after` as drafted, or `tdd`,
   `bdd`, `atdd`, `custom`), and whether to set a line-coverage floor at all.
4. **Deployment** — whether GitHub Pages publishing stays a possibility worth
   designing for, accepting that the free tier requires a public repository.
5. **Code Style** — whether to add a free CI workflow running lint and tests
   on every pull request, or keep every check local for v1.

## Assumptions & Open Questions

- **Unresolved contradiction, must be settled before Construction.**
  `CONTRIBUTING.md` says nothing is committed to `main` directly and every
  change arrives through an approved pull request. The AI-DLC `org.md`
  Way of Working default has each Construction Bolt branch squash-merged into
  `main` by the framework. Both cannot hold. The draft follows the repository
  and routes everything through pull requests, but this is the lead's reading,
  not your decision, and the phase guardrails forbid carrying it forward
  unresolved.
- **Candidate hard rule, deliberately not promoted yet.** "NEVER push directly
  to `main`; NEVER force-push `main`" is a hard constraint, but you stated it
  in `CONTRIBUTING.md` rather than in this project request, so it is held here
  for the interview instead of being written into `discovered-rules.md`.
  Confirm it and it becomes a stamped rule in
  `aidlc/spaces/default/memory/project.md`.
- **Scoring and difficulty model is undecided by design.** The request asks for
  options (throw accuracy, distance, speed, multiple dogs) and reserves the
  choice. This is a requirements decision, not a practice, so the draft records
  no position on it; it belongs to `requirements-analysis`. It does affect the
  testing posture indirectly — the scoring rules are the main thing worth unit
  testing — which is a further argument for the drafted `test-after`
  methodology over a test-first one.
- **Cats as distractors are explicitly later, not v1.** Noted so a later stage
  does not read the request's "I later want to add" as a v1 requirement. It is
  not written as a `NEVER` rule because it is a deferral, not a prohibition.
- **"Simple local command" is not yet defined.** The done criterion names it,
  but which command it is depends on the undecided stack. The draft's
  deployment section keeps the phrasing open rather than guessing at
  `npx serve` or similar.
- **No evidence of any security, compliance or supply-chain requirement.** No
  secrets, no backend, no user data, no network calls are in scope, so the
  draft sets no scanning or secret-management practice. If the stack
  introduces npm dependencies, dependency scanning becomes worth a one-line
  practice; that is a follow-up once the stack is known, not an assumption to
  act on now.
