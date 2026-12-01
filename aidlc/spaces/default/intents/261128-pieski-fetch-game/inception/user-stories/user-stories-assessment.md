# User Stories — Assessment

## Decision

**Execute.**

## Rationale

Pieski is entirely user-facing: every requirement in
`../requirements-analysis/requirements.md` describes something a player sees,
presses or scores. There is no infrastructure layer, no API and no data
pipeline — the whole product is an interaction. Stories are the natural unit
for that, and they are what Units Generation and Delivery Planning will group
into buildable pieces.

The requirements are detailed but they are organised by *system area* (menu,
round lifecycle, machine, dog, fetch, hazards, scoring, difficulty, rendering,
audio, interruptions). That organisation does not say what a playable increment
is. Stories re-cut the same material by what the player can do, which is what
the affirmed walking-skeleton practice needs: a first slice that runs the whole
way through.

## Factors considered

| Factor | Finding |
|---|---|
| Project type | Greenfield browser game, built from scratch |
| User-facing scope | Total: 11 functional requirement groups, all player-visible |
| Personas | Few, but not one — the player at the keyboard is the primary, and the author returning to extend the game is a real second reader of the same code |
| Complexity signals | Scoring has per-fetch avoidance state; difficulty escalates on a clock; interruptions (focus loss) change the simulation; audio and rendering are separable layers |
| Cross-team coordination | None — one person builds this |
| Testability posture | TDD is affirmed, so acceptance criteria written as Given/When/Then become the failing tests that come first |

## Where stories will add the most value

- **Cutting the first playable slice.** The requirements describe the finished
  game. Stories make explicit which single thread — countdown, throw, chase,
  pickup, return, score — is the walking skeleton the owner asked to approve
  before anything else is built.
- **Separating scoring from hazards.** FR6, FR7 and FR8 interlock through
  per-fetch avoidance state. Stories force the order in which that state can be
  built and tested.
- **Keeping the layer seams visible.** FR9 and FR10 exist so field, obstacles,
  dog and audio stay separately workable. Stories that cut vertically through
  those layers, rather than building a layer at a time, are what proves the
  seams hold.
- **Giving TDD something to bite on.** Each acceptance criterion is a failing
  test waiting to be written.

## Alternative coverage if skipped

Not applicable — the stage is executing.
