# Requirements Analysis — Questions

These settle the parts of Pieski that your request deliberately left open —
how scoring and difficulty work, how a round ends, how the throw is aimed,
how many dogs, how much room v1 leaves for the cats, how it looks, and which
stack to build on.

**Mode:** guided

---

## Q1. [product manager] What earns points?

You asked for options here. Each one changes what the game is actually about:
how much skill it rewards, and what the player is optimising.

A. One point per completed fetch — simple and predictable. The score counts
   successful retrievals and nothing else. Skill shows up only in how many
   fetches you fit into the round.
B. Points scale with throw distance — a longer throw is worth more, so the
   player trades a slower round trip for a bigger score. Rewards judging how
   far the dog can realistically run.
C. Accuracy bonus — a base point per fetch, plus a bonus when the stick lands
   inside a marked target zone. Rewards aim over raw power.
D. Combo chain — a base point per fetch, with a multiplier that grows while
   you keep fetches going without a miss or a long idle gap, and resets when
   you break the chain. Rewards rhythm and keeps pressure on.
X. Other (please specify)

[Answer]: X. Other — "I want to clarify game mechanics before I answer. I want the
stick to be thrown by a machine (sth like tennis balls throw machine) after a
countdown from 3. The goal of the game is to retrieve the stick and bring it
back home (player) with obstacles and distractions on the way. Having said
this, I want a point for a fetch and a point for good handling of
obstacles/distractions."

> This answer re-frames the core loop: the player no longer throws the stick.
> Q9, Q10 and the rewritten Q5 and Q7 below follow from it.

## Q2. [product manager] How does the game get harder as it goes?

Without this, a round is the same at second 10 as at second 90 and there is no
reason to keep playing. This is the pressure that makes the score mean
something.

A. Time pressure — the round is on a clock and the clock is the only
   difficulty. Score as much as you can before it runs out; nothing else
   changes.
B. The dog gets slower or less willing — the dog tires as the round goes on,
   so each fetch takes longer and the same effort yields fewer points over
   time.
C. The field gets busier — obstacles or moving hazards appear over time, so
   throws need more care to land somewhere the dog can reach. (This is also
   the seam the cats would later slot into.)
D. No difficulty ramp in v1 — the round is flat; the only limit is the end
   condition in the next question.
X. Other (please specify)

[Answer]: C

## Q3. [product manager] What ends a round?

You asked for a game-over or end condition. This decides whether the game is a
score attack, a survival test, or a short fixed session.

A. Fixed timer — the round lasts a set length (for example 90 seconds) and
   ends when the clock runs out. Final score is whatever you reached.
B. Limited misses — you keep playing until a set number of throws fail (the
   stick lands somewhere unreachable, or the dog gives up); the third failure
   ends it.
C. Fixed number of throws — the round is a set number of sticks (for example
   20) and ends once they are all thrown, win or lose.
X. Other (please specify)

[Answer]: A

## Q4. [product manager] How many dogs in v1?

Your request says "dog(s)", so this needs settling. More dogs is more fun and
more code — they have to not collide, not both chase the same stick, or
deliberately race for it.

A. One dog — the whole v1 loop is one dog, one stick at a time. Smallest
   thing that is actually a game.
B. Two dogs that race — both chase the same stick; whichever reaches it first
   brings it back. More lively, and the losing dog's behaviour has to be
   defined.
C. Two dogs, player picks who fetches — you aim the throw and choose which dog
   goes, so there is a tactical layer about which dog is closer or fresher.
X. Other (please specify)

[Answer]: A

## Q5. [product manager] What is on the field in v1?

> Rewritten after the Q1 clarification. Obstacles and distractions are now part
> of the core loop and of scoring, not a later addition, so the question is no
> longer whether to leave room for them but which ones v1 actually has.

Your Q2 answer says the field gets busier over time, and Q1 says good handling
of obstacles and distractions earns points. So v1 needs at least one of each.
You said the cats come later; this asks whether that still holds.

A. Static obstacles plus one kind of distraction — things the dog must go
   around (a tree, a pond, a bench) and one moving thing that tries to pull
   the dog off course. The cats are the same kind of thing with a different
   sprite, added later.
B. Static obstacles only in v1 — things to go around, nothing that actively
   tempts the dog. "Good handling" means a clean path; distractions, cats
   included, come later.
C. Obstacles plus cats now — skip the generic distraction and build the cats
   in v1 as the distraction, since they are the ones you actually want.
X. Other (please specify)

[Answer]: A

## Q6. [designer] How should it look in v1?

You put sound polish out of scope but said nothing about visuals. This is
probably the largest single swing in how long v1 takes.

A. Plain shapes — coloured circles and rectangles on a flat field, a label
   over each thing. Reads clearly, takes almost no time, looks like a
   prototype.
B. Simple drawn sprites — a recognisable dog, stick and grass, drawn as code
   (no image files), with basic animation like legs or a tail. Looks like a
   game; costs real time.
C. Shapes now, sprites behind a seam — build with plain shapes but keep
   drawing in one swappable layer, so art can be upgraded later without
   touching game logic.
X. Other (please specify)

[Answer]: X. Other — "I want to have a soundtrack added. we can discuss later
about the specific music but i want something simple like in early Gameboy
games. As regards visual, I want to go for pixel art esthetics. For later
expansion I want to be able to work separately on field, obstacles, and dog.
Therefore the choice needs to ttake this into consideration."

> Pixel art with field, obstacles and dog as separately workable layers — the
> seam in option C, but with pixel art rather than plain shapes in v1. Q11
> settles where the art comes from. The soundtrack contradicts the original
> request's "Out of scope for v1: ... sound polish"; Q12 settles it.

## Q7. [designer] What do the keyboard and the mouse each do?

> Rewritten after the Q1 clarification. The original question asked how the
> player aims and powers the throw; a machine throws now, so the controls are
> about steering the dog instead.

You said keyboard and mouse, no touch. These schemes feel completely different
to play.

A. Keyboard steers, mouse does the special move — arrow keys or WASD move the
   dog, and a mouse click triggers one timed action (a dash, or a "focus" that
   resists a distraction). Classic, and it gives the mouse a real job.
B. Mouse steers, keyboard does the special move — the dog runs toward the
   cursor, and a key (space) triggers the timed action. Easier to aim through
   a crowded field, less precise at speed.
C. Keyboard only, mouse used only in the menus — arrows or WASD to move, space
   for the action. Simplest to build and to test; the mouse does nothing
   during play, which slightly contradicts "keyboard and mouse controls".
X. Other (please specify)

[Answer]: C

## Q8. [architect] Which stack should we build on?

You asked for a simple option with the trade-offs explained. All three are
free, need no account, and produce plain static files that keep the GitHub
Pages door open as you asked. The real trade-off is build tooling versus
directness.

A. Plain HTML, CSS and vanilla JavaScript (ES modules) on a `<canvas>`, with
   the Node built-in test runner.
   For: nothing to build — opening `index.html` runs the game, which is
   literally your definition of done. Fewest moving parts, nothing to keep
   updated, deploys to Pages by copying files.
   Against: no type checking, so refactors are riskier as the game grows; the
   test runner needs a DOM shim for anything touching canvas, which is why the
   pure logic has to stay separate (your practices already require that).
B. TypeScript + Vite + Vitest, building to static files.
   For: types catch whole classes of bugs in physics and state maths; Vitest
   has a fast watch mode, which suits the test-first loop you chose; still
   outputs plain static files for Pages.
   Against: a build step sits between you and the game — `npm run dev` or
   `npm run build` rather than opening a file; `node_modules` and a toolchain
   to keep current; slightly more to learn if the point is learning the
   browser itself.
C. Vanilla JavaScript plus a small game library such as Kaplay or Phaser.
   For: sprites, animation, collision and the game loop come for free, so the
   game looks and feels finished much sooner.
   Against: you learn the library rather than the fundamentals; it is a
   dependency to keep current; and it pulls the pure-logic-separate structure
   your testing posture depends on out of shape.
X. Other (please specify)

[Answer]: A

## Q9. [product manager] Who does the player control, and what does the machine decide?

Follow-up to your Q1 clarification, and the one thing everything else rests
on. Your original request had the player throwing the stick; now a machine
throws it after a countdown from 3.

A. The player is the dog — you steer the dog for the whole round. The machine
   picks where the stick goes and you have no say in the throw; the countdown
   is your cue to be ready. "Home" is the spot where the human handler stands.
B. The player is the dog, but aims the machine first — between fetches you set
   the machine's direction or power, then the countdown runs and you steer the
   dog after it. Two phases per fetch; more to build and more to learn.
C. The player is the handler, and the dog is automatic — you place or aim the
   machine, call the dog, and manage distractions from the sidelines; the dog
   runs by itself. Very different game; the dog's own behaviour becomes the
   hard part.
X. Other (please specify)

[Answer]: A

## Q10. [product manager] What counts as "good handling" of an obstacle or distraction?

Follow-up to your Q1 clarification. You want a point for a fetch and a point
for good handling — this says what the second point is actually measuring, and
it has to be something the game can judge without ambiguity.

A. Avoided it — a point for each obstacle or distraction the dog passes
   without colliding with it or being pulled off course. Easiest to judge and
   to test; rewards a clean run.
B. Resisted it deliberately — a point only when the dog was actually tempted
   or endangered and the player used the special action (the dash or focus
   from Q7) at the right moment. Rewards skill, not luck; needs a defined
   window where the action counts.
C. A clean run bonus — no per-obstacle points; one bonus at the end of each
   fetch if the whole return trip was clean. Simplest scoreboard, coarsest
   feedback.
X. Other (please specify)

[Answer]: A

## Q11. [designer] Where does the pixel art come from?

Follow-up to your Q6 answer. Pixel art in v1 is a real commitment, and this
decides who makes it and how the field, obstacles and dog stay separately
workable.

A. PNG sprite sheets, one file per layer — `field`, `obstacles` and `dog` each
   get their own image file loaded at runtime, with a small manifest naming
   frames. You can redraw any one of them in Aseprite or Piskel without
   touching code or the other two. Loading image files still needs no build
   step, but opening `index.html` straight off the filesystem may block them,
   so the local-command route becomes the normal way to run it.
B. Pixel grids drawn in code — each sprite is a small array of colour indexes
   drawn pixel by pixel onto the canvas, one module per layer. No image files
   at all, so opening `index.html` directly always works and the art is
   diffable in git; editing it means editing arrays, not drawing.
C. Placeholder pixel art now, real art later — I generate simple pixel sprites
   in whichever form you pick above so v1 is playable, and you replace them
   when you want. The layer split is built either way.
X. Other (please specify)

[Answer]: B

## Q12. [product manager] The soundtrack is new scope — what exactly is in v1?

Follow-up to your Q6 answer. Your original request listed "sound polish" as
out of scope for v1; you have now asked for a soundtrack. That is your call to
make, but it should be recorded as a deliberate change rather than quietly
widened, because it adds an audio layer, asset handling and a mute control.

A. One looping background track only — a simple chiptune loop in the style of
   early Game Boy games, with a mute toggle. No sound effects. "Sound polish"
   stays out of scope; this one track is in.
B. Background track plus a few effects — the loop, plus short cues for a
   successful fetch, a collision and the countdown. More atmosphere, more to
   build and to get right.
C. Keep music out of v1 after all — stay with the original scope line and give
   the soundtrack its own piece of work once the game plays well.
X. Other (please specify)

[Answer]: B
