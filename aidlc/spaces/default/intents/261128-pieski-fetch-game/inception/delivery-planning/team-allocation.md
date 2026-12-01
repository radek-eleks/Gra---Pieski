# Pieski — Team Allocation

Who builds each **Bolt** — a Bolt being one build pass over a piece of the work
that ends in something that runs and in one pull request.

## The team

There is one, and it has two members.

| Member | Role |
|---|---|
| The repository owner | Sets direction, answers questions, reviews and approves every pull request, plays the game and decides whether it is good |
| `aidlc-developer-agent` | Writes the code and the tests for every Bolt |

No Team Formation stage ran. The `classic` scope skips it, which is correct
here: team formation exists to compose several people with complementary
skills across a body of work, and there is one person. Where that stage has
run, this document would reference the teams it produced; instead every Bolt is
planned for the AI developer agent, which is the documented behaviour for
scopes that skip it.

A **mob** — several people building one thing together at one keyboard — is the
unit this stage normally allocates. It does not apply. There is no second
builder to pair or mob with, so each Bolt is built by the developer agent and
reviewed by the owner, which is the project's ordinary pull-request flow and not
a special arrangement for AI-written code.

**No Program Board.** That artifact lines several teams up against a shared
timeline so their dependencies can be seen. With one team and a strictly serial
chain of five Bolts, the Bolt plan already *is* the board.

## Assignment

| Bolt | Unit | Built by | Reviewed and approved by |
|---|---|---|---|
| B1 | U1 Foundations | `aidlc-developer-agent` | the repository owner |
| B2 | U2 First fetch | `aidlc-developer-agent` | the repository owner |
| B3 | U3 Round and screens | `aidlc-developer-agent` | the repository owner |
| B4 | U4 Hazards and scoring | `aidlc-developer-agent` | the repository owner |
| B5 | U5 Art and audio | `aidlc-developer-agent` | the repository owner |

One assignment, five times. The interesting column is the second one, and it is
the same for all five because the dependency chain allows nothing else.

## What the owner is on the hook for

This is the part of the allocation that actually constrains the schedule,
because the owner is the only human in it and several things wait on them.

- **Approving every pull request.** `.github/CODEOWNERS` assigns every path to
  one owner, and `main` is protected: no direct pushes, no force pushes. Five
  Bolts means five approvals, and no Bolt starts before the previous one is
  merged. This is the project's affirmed way of working, and AI-DLC
  Construction branches follow it exactly like any other change — no
  Construction branch is squash-merged into `main` by the framework.
- **Playing B2 and deciding.** The walking-skeleton stop is a judgement nobody
  else can make: whether steering the dog feels right. The pass criterion is
  written down — one throw–fetch cycle raising the score by exactly 1, leaving a
  state where a second throw can be made — but "is it fun" is not in it, and
  that is the question the stop exists for.
- **Hand-checking in three browsers.** Chrome, Edge and Firefox, at every Bolt
  that changes what is drawn, with the result written into the pull request's
  "How tested" section. Nothing automated covers rendering: the affirmed v1
  exclusion of browser-driving and visual-regression tests makes this the only
  check there is.
- **Answering the three open contract questions**, each inside the Bolt that
  needs it: sprite grid dimensions in B2, `behaviourParams`' shape in B4, the
  collision event's payload in B5.
- **Choosing the soundtrack**, after B5 ships with a placeholder. This is the
  one item deliberately taken off the critical path.

## The constraint worth naming

Every one of those five is serialised on one person, and the Bolts cannot
overlap. The practical consequence: the project moves at the rate the owner
reviews, not the rate the agent writes. That is the owner's own chosen way of
working — one concern per pull request, one approver, `main` protected — and the
plan does not try to work around it. It is recorded here so that if the project
stalls, the reason is visible in the plan rather than surprising.

## Sources

- `aidlc/spaces/default/memory/team.md` — the pull-request flow, the sole
  reviewer, the protected `main`, the walking-skeleton pass criterion, and the
  v1 exclusion of browser-driving tests.
- `aidlc/spaces/default/memory/project.md` — the mandated rule that every
  change, AI-DLC Construction branches included, lands through an approved pull
  request.
- `../units-generation/unit-of-work.md` and `unit-of-work-dependency.md` — the
  five Units and the chain that makes the schedule serial.
- `../contract-design/contract-summary.md` — the three open questions the owner
  must answer.
- `bolt-plan.md` — the Bolts these assignments attach to.
