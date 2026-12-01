# Functional Design — U2 First fetch — Questions

**Mode:** guided

U2 is the walking skeleton: the countdown, the machine's throw, steering the
dog, the pickup, the carry home, and a score that goes up by exactly one. It is
the Unit you play and approve before anything else is built.

Most of its behaviour is already settled and is not asked again:

- **The countdown is 3, 2, 1, one second each** — `mockups.md`, approved.
- **The field layout** — the thrower machine on the top row, home on the bottom
  row, from the approved labelled diagram in `mockups.md`.
- **Steering**: arrow keys and WADS, four directions, diagonals at the same
  maximum speed, opposite keys cancel, the dog stops at the field edge, no
  stamina model (FR4.1 to FR4.6).
- **The throw**: the machine chooses the trajectory with no player input, the
  stick always lands reachable, and exactly one stick is in play (FR3.2,
  FR3.3, FR3.5).
- **The dog may move during the countdown** (FR3.4).

What is not settled anywhere is **how fast any of it happens**. The
requirements name dog speed, throw distance, pickup radius and home radius as
tunables but give no values, and these are the numbers that decide whether the
game feels good. They are asked rather than assumed.

---

## Q1. [architect] How long should one fetch take?

This is the game's rhythm, and it is really one question rather than several:
dog speed and throw distance together decide how long a fetch takes, and the
90-second round then decides how many fetches a good run gets. Pick the feel
and the numbers follow.

The field is 640x320 logical pixels. A fetch is out to the stick and back, so
roughly twice the throw distance.

A. **Leisurely — about 6 fetches in a round, roughly 15 seconds each.** Long
   throws across most of the field, a dog that takes its time. Every fetch
   feels like a journey, and a mistake costs a lot. With hazards in U4 there is
   plenty of room to place them between you and the stick.
B. **Brisk — about 10 fetches in a round, roughly 9 seconds each.** Medium
   throws, a quick dog. Enough time to think about a route, not enough to
   relax. The score lands in double figures, which reads well on the status
   bar.
C. **Fast — about 15 fetches in a round, roughly 6 seconds each.** Short
   throws, a very quick dog. Twitchy and arcade-like; the field fills with
   hazards faster relative to your fetch rate, so U4 will bite harder.
X. Other (please specify)

[Answer]:

## Q2. [architect] How forgiving should picking up and dropping off be?

The dog picks the stick up by reaching it, and completes the fetch by reaching
home. Both are proximity tests, and the radius decides whether that feels
generous or precise. The dog is roughly 16 pixels across on a 640x320 field.

A. **Generous — you brush past and it works.** A radius comfortably larger than
   the dog, so steering near the stick is enough. Keeps the challenge in the
   route rather than in the final pixel, which matters once U4 puts things in
   the way.
B. **Precise — you have to actually arrive.** A radius close to the dog's own
   size. More satisfying when you nail it, and more frustrating when a
   distraction nudges you off at the last moment.
X. Other (please specify)

[Answer]:
