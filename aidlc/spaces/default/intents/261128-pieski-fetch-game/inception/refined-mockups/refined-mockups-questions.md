# Refined Mockups — Questions

**Mode:** guided

These are the visual and interaction decisions the requirements and stories
left open. Everything else is already settled: pixel art drawn as colour
arrays in code (Q11 of Requirements Analysis), a 320x240 logical canvas scaled
by whole numbers (FR9.5), keyboard-only play with the mouse in menus (FR1.4),
and the menu keys `W`/`S`/arrows, `Enter`, `M` and `Escape` (FR1.5).

Rough Mockups was skipped by the `classic` plan, so there are no wireframes to
refine; these mockups come straight from the stories and the requirements.

---

## Q1. [designer] Does the view follow the dog, or show the whole field at once?

A 320x240 canvas is small. The field can be exactly that size, so you always
see everything, or it can be bigger with the view following the dog. This
decides whether "steer around the obstacle" is a visible decision or a
discovery.

A. The field is the screen — the playable area is exactly 320x240 and
   everything is always visible: the machine, the dog, home, the stick and
   every hazard. No camera, no scrolling, no off-screen surprises. Simplest to
   build and the fairest to the player.
B. A larger field with the camera following the dog — the field is roughly two
   screens wide, the view scrolls to keep the dog centred, and an edge
   indicator points to the stick when it is off-screen. More room to run, more
   to build, and hazards can surprise you.
C. The field is the screen, but it grows later — build A now, with the camera
   as a named later change the layer split already allows.
X. Other (please specify)

[Answer]: A — "field is the screen but why are you limiting it to such a small
resolution? Why cant it match screen"

> The choice stands; the resolution it was framed against does not. 320x240 was
> an assumption made at Requirements Analysis (A12, FR9.5), not something the
> person chose. Q6 settles it.

## Q2. [designer] What palette?

You asked for pixel art and for music like early Game Boy games. The palette is
where that era shows most, and FR9.4 caps it at 16 colours.

A. Game Boy green — four shades of the original olive-green screen and nothing
   else. Unmistakably of that era, very fast to draw, and it forces shape and
   shading to do all the work since nothing can be told apart by hue.
B. NES-style limited colour — around 12 colours: grass, dirt, dog, stick, two
   hazard colours, and UI. Reads instantly, looks like a game rather than a
   demo, slightly more to draw.
C. Game Boy Color style — a small colour palette with the same chunky Game Boy
   shapes and proportions. A middle path: era-correct feel, colour where it
   helps tell things apart.
X. Other (please specify)

[Answer]: C

## Q3. [designer] Where do the score, the timer and the countdown live?

FR7.5 wants the score visible throughout and FR2.1 the remaining time. On a
320x240 canvas, every pixel the information takes is a pixel of field lost.

A. A status bar above the field — a fixed strip at the top holding score, time
   and the countdown. The field becomes 320x208. Nothing ever overlaps play,
   and it reads like a handheld game.
B. Corner overlay on the field — score top-left, time top-right, drawn over the
   playing area with a dark outline so they stay legible. Keeps the full
   320x240 for play; the corners become places you avoid.
C. Status bar, with the countdown big in the centre — score and time in the top
   strip, but the 3-2-1 drawn large across the middle of the field and fading,
   so the thing you must react to is where you are looking.
X. Other (please specify)

[Answer]: A — "on top, again see my point 1 - i do not know where such a small
resolutionm comes form. We are working ona game for browser (ie on laptop,
computer) not actual size of gameoy"

## Q4. [designer] How does the dog show what is happening to it?

Status may not be told by colour alone (NFR10), and three things about the dog
matter at a glance: whether it is carrying the stick, whether a distraction has
hold of it, and whether it just hit something.

A. Shape and motion — the dog's sprite changes shape when carrying (the stick
   visibly in its mouth), tilts toward a distraction that has hold of it, and
   flashes white for a moment on a collision. No text at all.
B. Shape, motion and a small icon — as above, plus a tiny icon above the dog
   when a distraction has it, so the cause is explicit rather than inferred.
C. Shape, motion and a short word — as A, plus a one-word label above the dog
   ("pulled!", "ouch!") on the two events. Clearest, least elegant, and the
   most work to keep legible at this resolution.
X. Other (please specify)

[Answer]: A

## Q5. [designer] What does the how-to-play screen look like?

FR1.3 wants the controls, the scoring and the end condition on one screen.

A. Text only — three short headed lists on a plain background. Quickest to
   build, easiest to keep correct, and readable at 320x240.
B. A labelled diagram — a small still picture of the field with the dog, the
   machine, home, an obstacle and a distraction each labelled, above the text.
   Shows what the things on the field actually are, which text cannot.
C. An animated demonstration — a looping miniature of one fetch playing behind
   the text. Most immediate, most work, and it needs the game logic running on
   a menu screen.
X. Other (please specify)

[Answer]: B

## Q6. [designer] What logical resolution should the game draw at?

Follow-up to your Q1 and Q3 answers. 320x240 came from an assumption at
Requirements Analysis (A12, FR9.5), not from you, and it has two problems you
spotted: it is 4:3, so it letterboxes on a widescreen laptop, and it is small
enough that even at 4x it reaches only 1280x960.

What the number is actually for: you chose sprites as pixel grids written in
code (Q11), which are hand-authored arrays of colour indexes. A 16x16 dog is
256 numbers somebody can edit; a 100x100 dog is 10,000 and nobody edits that.
So the logical canvas has to stay small enough that sprites are drawable by
hand — and the whole-number scale factor is what makes them fill the screen.
That is a constraint on the authored size, not a reason to imitate a Game Boy's
actual screen.

A. 480x270 — 16:9, so it fills a laptop screen edge to edge with no bars.
   Whole-number scales: 2x = 960x540, 3x = 1440x810, 4x = 1920x1080. Sprites
   stay chunky and hand-drawable (a dog about 24x24). The status bar takes the
   top 30 rows, leaving a 480x240 field.
B. 640x360 — 16:9 at twice the detail of A. 2x = 1280x720, 3x = 1920x1080.
   Finer art, a bigger field, and roughly four times as many numbers per
   sprite to write by hand.
C. 320x180 — 16:9 at the chunkiest end. 4x = 1280x720, 6x = 1920x1080. The
   least art to draw and the most unmistakably retro; the field gets cramped
   once eight hazards are on it.
D. No fixed logical size — pick one pixel scale (say 4x) and let the logical
   size follow the window, so a bigger screen shows more field. Fills any
   screen exactly; but the playable area then differs between machines, which
   makes "the field is the screen" mean something different on each one and
   makes hazard placement harder to test.
X. Other (please specify)

[Answer]: B

> This changes two approved requirements: FR9.5 (the logical resolution) and
> FR9.6 with assumption A12 (the minimum window, which followed from the 2x
> floor of a 320x240 canvas). `mockups.md` records the new values and the
> change is named at this stage's approval gate.
