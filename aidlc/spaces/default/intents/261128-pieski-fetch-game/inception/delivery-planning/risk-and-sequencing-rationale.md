# Pieski — Risk and Sequencing Rationale

Why the five Bolts run in the order they do — a **Bolt** being one build pass
over a piece of the work that ends in something that runs.

## The order was not chosen; it was read off

`../units-generation/unit-of-work-dependency.md` is a chain:

```
u1-foundations → u2-first-fetch → u3-round-and-screens
               → u4-hazards-and-scoring → u5-art-and-audio
```

Each Unit depends on exactly the one before it, so the dependency graph admits
**one** topological order and the Bolt plan follows it exactly. There is no
deviation to justify, because there was no alternative path to deviate from.

That is worth saying plainly, because it makes most of the usual apparatus of
this stage inapplicable:

- **No scoring model was run.** Ranking methods that score work by value and
  urgency against size — WSJF in SAFe, Reinertsen's cost of delay divided by
  duration, Cohn's value-and-risk grid — exist to choose between competing
  candidates. With one admissible order there are no candidates. Running a
  scoring model here would produce numbers that could not change anything, and
  numbers that cannot change a decision are decoration.
- **No parallelism was planned.** The chain forbids it.
  `unit-of-work-dependency.md` already says so: "Parallel development
  opportunities: There are none, and that is deliberate." One person and an AI
  agent working one branch at a time matches that anyway.
- **No Program Board.** That artifact coordinates several teams against a shared
  timeline. There is one team of one.

## What *was* chosen

Three things, all by the owner.

**One Bolt per Unit.** Five Bolts, five pull requests. The Units were already
cut as playable increments, so bundling them would have merged two increments
into one review, and splitting them would have produced pull requests that do
not run. The alternative the owner declined — splitting U4 into two Bolts —
would have made the riskiest Unit land in two smaller reviews; see the risk
response below for what is done instead.

**The walking skeleton comes first and stops.** Cockburn's walking skeleton is
the thinnest slice that runs end to end through every part the architecture
depends on; B2 is it, and nothing past it is built until the owner has played
it. This is the one deliberate departure from the framework's own defaults in
the whole plan: the `classic` scope declares `skeleton: off` and would run no
such ceremony. The owner asked for the stop anyway, and `team.md` records it as
their affirmed choice overriding the scope default, with a pass criterion
written in advance — one throw–fetch cycle raising the score by exactly 1.

Sequencing it first is also the ordinary argument for a skeleton: B2 is where
every architectural decision becomes executable at once, and the cost of being
wrong about the immutable world, the fixed step or the ordered system pass is
lowest before three more Units are stacked on them.

**A placeholder soundtrack.** The music was the only item in the plan waiting on
a decision rather than on code. Choosing a placeholder removes it from the
critical path entirely, so B5 can finish without a conversation first.

## The risk the owner named, and what the plan does about it

Asked what worried them most, the owner chose **the hazard and scoring rules
getting fiddly** — U4, the XL Unit, where placement, collision, avoidance state
and two scoring paths interlock.

The worry is well founded, and the evidence is in this project's own record.
`../domain-design/memory.md` documents a pattern from that stage: a five-system
state machine verified by *reading prose* produced a real edge-case bug four
times running — events used as cross-step state, double-scoring a completed
fetch, an expiry check that made a second round impossible, and an ownership
claim that was simply false. Three of those four fixes introduced the next bug.
The structure around them was stable from the first draft; only the transitions
kept breaking. U4 adds more of exactly that kind of rule.

**The sequence cannot answer this.** U4 cannot move earlier: hazards appear on
the round clock (FR8.1) and the tie-break rule FR7.8 is about the clock, so both
need U3's round to exist. The owner declined splitting U4 into two Bolts. So
the response is inside U4 rather than in the order of the Bolts, and it is three
things:

1. **Invert U4's internal order so the pure rules come first.**
   `../units-generation/unit-of-work-story-map.md` plans U4 as catalogue →
   geometry → placement → collision → avoidance scoring → constants, with the
   scoring edge cases near the end. That order builds the machinery before the
   rules it exists to serve. The riskiest logic — the clean slate at each
   countdown (FR7.3), the eligibility rule that denies a point for a hazard that
   appeared mid-fetch (FR7.7), and the tie-break that lets a fetch landing on
   the expiry step still score (FR7.8) — is **pure state**. Every one of those
   can be driven test-first from hand-written world literals, with no hazard
   ever placed on a field and no geometry involved. Writing them first means the
   three rules most likely to be wrong are settled before anything can hide
   them. This is a deliberate change to the order that document states, and it
   is the main concrete thing this stage does about the named risk.
2. **Name the edge cases in B4's Definition of Done as individually tested
   behaviours**, rather than letting them live inside "scoring works". They are
   written out in `bolt-plan.md` as three separate items with three separate
   tests.
3. **Lean on the affirmed test-first posture, which is the real backstop.**
   `../domain-design/memory.md` reached that conclusion already: reading the
   transitions kept missing bugs, and the first tests exercise exactly those
   transitions. B3 is where three of them first run rather than being argued
   about, which is one Bolt of early warning before B4 adds more.

What this does **not** do is reduce U4's size. It is XL, it stays XL, and it
will be the longest pull request of the five. The owner chose that when they
chose one Bolt per Unit, and it is recorded here rather than smoothed over.

## Other risks, and why they are ranked below that one

| Risk | Where it lands | Why it ranks lower |
|---|---|---|
| The game is not fun | B2, then every Bolt after | Real, and no test can detect it — but the walking-skeleton stop is already the control. The owner plays it after B2, before anything else is built, which is the earliest any plan could surface it. |
| The toolchain does not hold together | B1 | Highest *consequence* if it fails, lowest probability. Vanilla JS with no build step, a plain Node test runner and a zero-dependency server are all well-trodden. B1 exists to find out before anything depends on it. |
| Frame rate once eight hazards are on the field | B4 | Only becomes measurable in B4, which is also where the work is. A 640x360 canvas with fewer than a dozen entities is far from the limits of a 2D context. |
| Art and audio become a slog | B5 | Real, and unavoidable — hand-authored pixel grids have no shortcut. Mitigated by position: B5 is last, so the game is fully playable before any of it starts, and a placeholder soundtrack keeps it from blocking. |
| One of the three browsers behaving differently | B5, and at every manual check | Mitigated only by hand-checking in Chrome, Edge and Firefox and writing the result into the pull request. The affirmed v1 exclusion of browser-driving tests means nothing automated will catch it, and that is the owner's own accepted trade. |

## The gaps this plan does not close

Three, stated rather than glossed:

- **The renderer has no test at all.** Contract C7 in
  `../contract-design/contract-summary.md` says so. A field the renderer alone
  reads can be renamed and the suite stays green; the C2 shape-conformance test
  is the compensating control, and it only asserts the field exists, not that it
  is drawn.
- **Nothing automated proves the walking skeleton.** B2's pass criterion is a
  human opening a browser. The affirmed exclusion of browser-driving tests for
  v1 means the Construction verification command cannot demonstrate the
  integrated slice end to end, and no command in this plan claims to.
- **Three contract questions reach Construction unanswered.** Deliberately, and
  each is assigned to the Bolt that needs it. The one that matters is the sprite
  grid dimensions in B2: additive-only freezes them the moment U2 authors the
  placeholders, so getting them wrong is the single change in this plan that
  cannot be made additively later.

## Sources

- `../units-generation/unit-of-work-dependency.md` — the chain, and its own
  statement that there are no parallel opportunities.
- `../units-generation/unit-of-work-story-map.md` — the per-Unit implementation
  order this document deliberately changes for U4.
- `../domain-design/memory.md` — the four-revision record that makes the owner's
  named risk concrete.
- `../contract-design/contract-summary.md` — contracts C2, C7 and C9, and the
  three open questions.
- `../requirements-analysis/requirements.md` — FR7.3, FR7.7, FR7.8, FR8.1,
  FR8.2.
- `aidlc/spaces/default/memory/team.md` — the walking-skeleton practice, its
  pass criterion, and the v1 exclusion of browser-driving tests.
- `aidlc/spaces/default/memory/org.md` — the `skeleton: off` default this plan
  departs from, and why it is allowed to.
