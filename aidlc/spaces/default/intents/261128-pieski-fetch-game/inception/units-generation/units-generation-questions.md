# Units Generation — Questions

**Mode:** guided

A Unit here is a buildable chunk of work, not a deployable thing. Pieski ships
as one static site with no services, so every Unit lands in the same folder and
the same page; what a Unit boundary really decides is **how often you get
something you can try, and how big each pull request is**.

Two things are already settled and are not asked again:

- **Unit 1 is the first playable slice.** Your affirmed practice in
  `aidlc/spaces/default/memory/project.md` names it, and you asked to approve
  it before anything else is built: the countdown runs, the machine launches,
  you steer the dog, carry it home, the score goes up by one. That is the nine
  stories US12.2, US12.5, US3.1, US3.2, US4.1, US5.1, US5.2, US7.1 and US9.1.
- **Art and audio come late, as work of their own.** You chose that at Q4 of
  User Stories, so they fall into their own Units near the end rather than
  riding along with each feature.

---

## Q1. [architect] How finely should the work after the first slice be cut?

There are 24 stories left after the slice. This decides how many times you get
a finished, playable thing between now and the end.

A. Coarse — about 3 more Units, roughly eight stories each. Fewest pull
   requests and the least ceremony; each one is a big change to review and a
   long gap between things you can play.
B. Medium — about 5 more Units, four or five stories each. Each is a coherent
   capability you can see working, each pull request is reviewable in one
   sitting.
C. Fine — about 7 more Units, three or four stories each. Something new to try
   very often, and the most process per unit of actual game.
X. Other (please specify)

[Answer]: A

## Q2. [architect] What should a later Unit be a Unit *of*?

Three ways to cut the same 24 stories.

A. By playable increment — each Unit makes the game more playable than the
   last: hazards you must avoid, then scoring that rewards it, then the round
   and its clock, then the menus, then art, then audio. Every Unit ends with
   something you can sit down and play.
B. By system area — each Unit is one area of the design: the hazard system,
   the scoring system, the round system, the screens, the sprites, the audio.
   Maps one-to-one onto the components, so each Unit is self-contained and
   easy to review; several of them produce nothing playable on their own.
C. Mixed — playable increments for the gameplay, then system-shaped Units for
   art and audio, which decorate everything rather than belonging to any one
   increment. Follows how the work actually divides, at the cost of a rule
   that takes a sentence to explain.
X. Other (please specify)

[Answer]: A

## Q3. [architect] Where do the repository tooling and CI go?

Prettier, ESLint and the GitHub Actions workflow are affirmed practice, and
none of them is a story. They have to be built somewhere.

A. Inside Unit 1 — the first slice sets up the repository properly: test
   runner, formatter, linter, CI workflow, and the game. Everything after it
   lands in a repository that already checks itself. Makes the first Unit
   bigger than its nine stories suggest.
B. A Unit 0 before the slice — tooling and CI on their own, approved first,
   with nothing of the game in it. Keeps the slice purely about the game, and
   gives you a first pull request that is quick to review; it also means the
   first thing you approve is not playable.
C. A late Unit — build the game first and add the tooling near the end. Gets
   you to something playable fastest; every pull request until then goes in
   unlinted and unchecked, which contradicts the CI practice you affirmed.
X. Other (please specify)

[Answer]: B

## Q4. [architect] Should Units be shaped so two could be built at once?

The dependency map says what *can* follow what. Shaping Units deliberately for
independence costs something — it means drawing boundaries where the work does
not naturally split — and pays off only if two things are ever actually built
in parallel.

A. No — follow the real dependencies and let the shape fall out. With one
   person building one at a time, independence buys nothing and the boundaries
   stay where the code wants them.
B. Yes — deliberately keep some Units independent of each other, so the map
   offers more than one valid order and Delivery Planning has room to choose.
   Costs some artificial boundaries.
X. Other (please specify)

[Answer]: A

> Note on Q3 and the affirmed slice: a Unit 0 of tooling only comes *before*
> the slice, so the first thing approved is a repository that checks itself
> rather than a playable game. The walking-skeleton practice says the first
> playable slice is approved before anything else is **built**; Unit 0 builds
> no game, so the two do not conflict. The slice Unit is still the first thing
> you play and still gets its own approval.
