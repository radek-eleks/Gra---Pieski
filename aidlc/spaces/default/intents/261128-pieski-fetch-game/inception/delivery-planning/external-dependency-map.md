# Pieski — External Dependency Map

Things outside the team that a **Bolt** depends on — a Bolt being one build pass
over a piece of the work — with who owns each, how long it takes, which Bolt it
blocks, and what happens if it slips.

This map is short, and that is the point. Pieski has no backend, no accounts, no
third-party service, no partner API, no data feed and no other team. Nothing in
it needs an approval from outside the project or a hand-off from anyone. Four
items qualify at all, and only one of them can block a Bolt.

## The map

| # | Item | Owner | Lead time | Blocks | If it slips |
|---|---|---|---|---|---|
| D1 | **GitHub Actions** — the CI that runs lint and tests on every pull request and push to `main` | GitHub; the repository owner's account | Minutes to configure, none thereafter | **B1** | B1's Definition of Done requires a green check and a deliberately-red one, so a failure here stops B1. Fallback: run `npm run lint` and `npm test` locally and say so in the pull request, then add CI as its own change. The owner affirmed CI as a real blocking gate, so this is a fallback, not a substitute. |
| D2 | **The npm registry** — for the ESLint and Prettier development dependencies | npm, Inc. | Minutes | **B1** | Nothing else needs it: the game itself installs nothing (NFR4) and the test runner is built into Node. A registry outage delays formatting and linting setup and nothing else; the game still runs. |
| D3 | **Three desktop browsers** — current Chrome, Edge and Firefox for the hand-checks | The owner's machine | None; already installed | **B2 onwards**, at every Bolt that changes what is drawn | This is the only check on rendering at all, because the v1 exclusion of browser-driving tests leaves nothing automated. If a browser is unavailable, the Bolt still merges but the pull request says which browsers were checked and which were not. |
| D4 | **The soundtrack decision** — which chiptune track the game actually plays | The repository owner | A conversation | **Nothing** | Deliberately taken off the critical path: the owner chose at this stage that B5 ships a placeholder loop and the real track lands as a separate change afterwards. Had they chosen otherwise, this row would have blocked B5. |

## What is explicitly *not* a dependency

Named here because each one is a thing a project like this usually waits on, and
none of them applies:

- **Hosting.** There is nothing to deploy. The game runs by opening its entry
  page in a browser or by serving the folder with one local command. GitHub
  Pages is kept *possible* by the constraint that the stack stays plain static
  files, but publishing is out of scope for v1 and no Bolt depends on it. The
  owner has already accepted the consequence attached to it — Pages is free only
  for a public repository — and deferred the decision.
- **Paid services of any kind.** The affirmed rule is that a dependency
  requiring a paid plan is not an option, so no Bolt can acquire one.
- **Art and audio assets.** Constraint C5 forbids image and audio files
  entirely: sprites are colour-index arrays in code and sound is synthesised
  through the Web Audio API. There is no asset pipeline, no licensing question
  and no illustrator to wait for. This is also what makes NFR5 — no network
  request after load — true.
- **Accounts, authentication, a database.** All forbidden by the project rules,
  so none can appear as a dependency later.
- **Another team's hand-off, an external API, a data availability window, an
  approval lead time.** None exist.

## The real schedule constraint is internal

Worth stating here because this document is where a reader looks for "what will
hold us up", and the honest answer is not on the table above: the project is
serialised on the repository owner. Five Bolts, each needing their approval,
with no two able to run at once, plus a stop after B2 that waits on them playing
the game. `team-allocation.md` sets that out. It is their own chosen way of
working and the plan does not route around it — but it, not any external item,
is what determines how fast this moves.

## Sources

- `aidlc/spaces/default/memory/project.md` — the mandated CI rule, the
  free-tooling rule, the static-site rule, and the prohibitions on a backend,
  accounts and paid dependencies.
- `aidlc/spaces/default/memory/team.md` — the deployment stance (there is no
  environment to deploy to in v1), the deferred GitHub Pages decision, and the
  v1 exclusion of browser-driving tests.
- `../requirements-analysis/requirements.md` — NFR4, NFR5, constraint C5.
- `../units-generation/unit-of-work.md` — what U1 builds, which is where D1 and
  D2 land.
- `bolt-plan.md` and `team-allocation.md` — the Bolts these items attach to and
  the serialisation that actually governs the schedule.
- The owner's answer at this stage: a placeholder soundtrack, replaced later,
  which is what makes D4 non-blocking.
