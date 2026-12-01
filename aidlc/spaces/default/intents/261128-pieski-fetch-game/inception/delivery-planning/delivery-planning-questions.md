# Delivery Planning — Questions

**Mode:** guided

This stage decides the **Bolt sequence** — a Bolt being one build pass over a
piece of the work that ends in something that runs. Units Generation drew the
dependency graph; this stage picks a path through it and says why.

For Pieski most of that path is already fixed, and three things are settled
rather than asked:

- **The order of the Units.** `../units-generation/unit-of-work-dependency.md`
  is a strict chain — U1 → U2 → U3 → U4 → U5, each Unit depending on exactly
  the one before it. There is only one order the graph allows, so there is no
  sequencing choice to make and no scoring model worth running. A formal
  ranking method (WSJF and its relatives rank work by value and urgency against
  size) exists to choose between options; here there are none.
- **Serial, not parallel.** The same chain means no two Bolts can be built at
  the same time. `unit-of-work-dependency.md` already says so in as many words:
  "Parallel development opportunities: There are none, and that is deliberate."
- **The stop after the first playable slice.** The team practices record it as
  the owner's affirmed choice, overriding the `classic` scope's default of no
  skeleton ceremony. U2 is that slice, and nothing is built past it until it has
  been seen and approved.

Three questions remain, and all three change the plan.

---

## Q1. [delivery] How big should one Bolt be?

Each Bolt ends in one pull request the repository owner approves, so this is
really a question about how often something lands and how much is in it when it
does.

A. **One Bolt per Unit — five Bolts.** The simplest mapping, and the one the
   Unit boundaries were already cut for: each Bolt is a playable increment.
   The pull requests are uneven, because U4 is XL and U1 is S.
B. **Bundle U1 and U2 into one Bolt — four Bolts.** The first thing that lands
   is a repository with its tooling *and* a playable slice, rather than a
   repository with nothing to run in it. The cost: the first pull request is the
   biggest of the whole project, and it is also the one carrying the
   walking-skeleton stop.
C. **One per Unit, but split U4 into two — six Bolts.** U4 is the XL Unit and
   carries the most interlocking rules: placement, collision, avoidance state
   and two scoring paths. Splitting it into hazards-and-collision, then
   avoidance-and-scoring, makes the hardest work land in two reviewable pieces.
X. Other (please specify)

[Answer]: A. One Bolt per Unit — five Bolts

## Q2. [delivery] What worries you most about this build?

This decides what each Bolt is asked to *prove*, and what gets pulled earlier
than the graph strictly requires. More than one may apply.

A. **That it won't be fun.** The feel of steering the dog, the pace of a round,
   whether a fetch is satisfying. Nothing in the test suite can tell us this,
   so it has to be played.
B. **That the hazard and scoring rules get fiddly.** U4 is where the
   interlocking rules live, and the domain design review found real edge-case
   bugs in that state machine four times over.
C. **That art and audio become a slog.** Hand-authored pixel grids and
   synthesised chiptune are both work with no shortcut, and U5 is where the
   game either looks finished or doesn't.
D. **That it won't run well.** Frame rate once eight hazards are on the field,
   or one of the three browsers behaving differently.
X. Other (please specify)

[Answer]: B. That the hazard and scoring rules get fiddly

## Q3. [delivery] When do we settle the soundtrack?

You said the music should be something simple in the style of an early Game Boy
game, and that we would discuss the specific track later. U5 needs an answer
before it can finish, and this is the only thing in the whole plan waiting on a
decision rather than on code.

A. **Placeholder, then replace.** U5 ships a simple loop so the game is
   complete, and the real track is a change of its own afterwards. Nothing
   blocks.
B. **Settle it when U4 is done.** A short conversation about the track before
   U5 starts, so U5 builds the real thing once.
C. **Settle it now, before any code.** Decide the track up front and treat it
   as a fixed input to U5.
X. Other (please specify)

[Answer]: A. Placeholder, then replace
