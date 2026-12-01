# Personas

Two personas, chosen at Q2. Every story in `stories.md` names one of them, and
no story exists without one.

---

## P1 — Radek, the Player (primary)

**Role.** The person at the keyboard. He is also the person who asked for this
game and the only one who will play it.

**Goals.**
- Play a complete round — countdown, fetch, score, end — without anything
  getting in the way.
- Beat his own score, which means knowing why the score went up and what he
  could have done better.
- Pick it up for two minutes and put it down again.

**Pain points.**
- A game that does not tell him why he scored, so improving is guesswork.
- Controls that fight him — a dog that keeps moving after he lets go, or a
  round that burns down while he is looking at another tab.
- Having to think about how to run it before he can play it.

**Tech comfort.** High — he builds software. That does not mean he wants to
configure anything to play.

**Frequency.** Short bursts, often, between other things.

**What the requirements owe him.** FR1 to FR8, FR10, FR11, NFR1, NFR2, NFR3,
NFR4, NFR10 — everything about playing, scoring and not being interrupted.

**Priority.** Primary. Where the two personas pull against each other, the
Player wins: a structure that is elegant but makes the game worse is the wrong
structure.

---

## P2 — Radek, the Maintainer (secondary)

**Role.** The same person, weeks later, opening the repository to add the cats,
redraw the dog, or tune how fast the distraction pulls. He has forgotten the
details.

**Goals.**
- Change one thing without understanding all of it — redraw the dog without
  touching scoring, add a hazard type without touching the game loop.
- Trust that a change did not break anything, from tests that run in one
  command and do not need a browser.
- Find the number he wants to tune in one obvious place.

**Pain points.**
- Game logic tangled into drawing code, so nothing can be tested without a
  canvas and nothing can be redrawn without reading the rules.
- Constants scattered across files, so tuning the dog's speed means hunting.
- A test suite that needs a browser, which means it does not get run.

**Tech comfort.** High, but working from cold — he is reading this code, not
remembering it.

**Frequency.** Occasional, in bursts, when an idea arrives.

**What the requirements owe him.** FR9.2, FR9.3, NFR6, NFR9, and the tunable
constants of OQ2 — the structural requirements that exist for nobody else.

**Priority.** Secondary, and deliberately so. His stories are the reason the
game can grow past v1, but a seam he never uses is a cost; each of his stories
has to earn itself against a named future change.

---

## Relationship between the personas

They are the same human in two modes, and the requirements they care about
barely overlap. That is exactly why both are named: without the Maintainer,
FR9.2 ("field, obstacles and dog are separate modules"), NFR6 (testable without
a browser) and NFR9 (adding a hazard type changes nothing else) are orphans —
requirements with nobody wanting them, which the requirements guide treats as a
defect.

Naming the Maintainer also sets a bar. A structural story has to say which
future change it makes cheap. "Separate the drawing layer" is not a story;
"so I can redraw the dog without reading the scoring rules" is.
