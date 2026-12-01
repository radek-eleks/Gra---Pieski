# User Stories — Story Plan and Questions

**Mode:** guided

## The plan

**Persona development approach.** Personas are drawn from the requirements and
from how this project is actually used: one person plays it, and the same
person comes back to extend it. Each story names the persona it serves, and no
story exists without one.

**Story format.** Standard form — "As a [persona], I want [goal], so that
[benefit]" — against INVEST: Independent, Negotiable, Valuable, Estimable,
Small, Testable. Every story carries a stable `US{group}.{seq}` ID and every
acceptance criterion an `AC{group}.{seq}.{n}` ID, written Given/When/Then so
each one is the failing test that TDD starts from.

**Story prioritisation.** MoSCoW — Must Have / Should Have / Could Have /
Won't Have — assigned from the requirements. The MVP boundary itself is settled
later, at Delivery Planning; these priorities inform it.

**Breakdown approach.** By system area, mirroring the requirement groups (Q1).
Ordering is separate: the walking-skeleton slice (Q3) cuts across groups and is
named explicitly in `stories.md`.

**Traceability.** Every `FR` and `NFR` ID from
`../requirements-analysis/requirements.md` is accounted for: covered by named
stories, deferred to a named later stage, or justified as not applicable.

---

## Q1. [product manager] How should the stories be cut?

The requirements are organised by system area — menu, round, machine, dog,
fetch, hazards, scoring, difficulty, rendering, audio, interruptions. Stories
can follow that, or re-cut the same material. This decides what a "done" story
means and therefore what you get to play, and when.

A. By playable increment — each story is a thread through every layer that
   leaves the game more playable than before: first a stick that can be fetched
   at all, then scoring, then hazards, then difficulty, then menus, then audio.
   Matches the walking-skeleton practice you affirmed, and each story ends with
   something you can actually try.
B. By system area — one story group per requirement group, mirroring the
   requirements. Easiest to trace, but a finished story may leave nothing
   playable: "rendering is done" is not a thing you can play.
C. By workflow step — stories follow the fetch loop in order: countdown,
   throw, chase, pickup, carry, home, score. Reads naturally, but cross-cutting
   concerns like audio, menus and pausing do not belong to any step.
X. Other (please specify)

[Answer]: B

> Note: grouping the stories by system area decides how they are *organised*,
> not what order they are built in. The walking-skeleton slice settled in Q3
> cuts across several groups, so `stories.md` names the exact stories that make
> up that first slice; Delivery Planning sequences them.

## Q2. [product manager] Who are the personas?

Every story names the persona it serves. This game has one player, but the
question is whether the person maintaining and extending the code is a persona
too — several requirements (FR9.2 layer separation, NFR9 extendability, NFR6
testability) exist only to serve them.

A. Two personas — the Player at the keyboard, and the Maintainer who comes back
   to add cats or change the art. The structural requirements get stories with
   a real beneficiary instead of being orphaned.
B. One persona, the Player — and the structural requirements become constraints
   on other stories rather than stories of their own. Fewer stories, but
   FR9.2 and NFR9 have nobody wanting them.
C. Two personas, the Player and the Observer — someone watching over your
   shoulder who should be able to tell what is happening without being told.
   Puts the readability of the score, the timer and the countdown on someone's
   behalf.
X. Other (please specify)

[Answer]: A

## Q3. [product manager] The affirmed first slice describes the old game — what should it be now?

When you affirmed the practices, the walking-skeleton slice was recorded as:
"a page that opens in a browser, accepts one throw from keyboard and mouse,
moves a dog to the stick and back, and increments a visible score." You then
re-framed the game: a machine throws, and you steer the dog. The recorded slice
no longer matches, and it is the thing you asked to approve before anything
else is built — so it needs restating.

A. Machine throws, you fetch, score goes up — the countdown runs, the machine
   launches, you steer the dog to the stick with the keyboard, carry it home,
   and the visible score increases by exactly 1. No hazards, no timer, no
   menu, no art beyond plain pixels, no sound.
B. The same, plus the round timer — as above, but the 90-second clock runs and
   the round ends. Proves the whole session shape, not just one fetch, at the
   cost of more in the first slice.
C. The same as A, plus one obstacle — proves the collision and avoidance path
   too, since scoring depends on it. More of the real game, more to get wrong
   at once.
X. Other (please specify)

[Answer]: A

> This restates the affirmed walking-skeleton slice, which still described the
> pre-re-frame game. `stories.md` names the stories that make it up.

## Q4. [product manager] Where do the pixel art and the audio live in the story set?

FR9 (pixel grids in code, separable field/obstacle/dog modules) and FR10 (the
chiptune loop and three cues) can each be their own story, or ride along with
the features they decorate.

A. Their own stories, late — the game is built with the plainest possible
   pixels and no sound, and art and audio come as separate stories near the
   end. Keeps early stories small; means the game looks and sounds unfinished
   for most of the build.
B. Art rides along, audio is its own story — each feature story draws its own
   thing in the agreed pixel style as it is built, and audio arrives once as a
   single story. The game looks right throughout.
C. Both ride along — every feature story includes its art and its sound cue.
   Nothing is left to the end; each story is bigger and harder to finish.
X. Other (please specify)

[Answer]: A
