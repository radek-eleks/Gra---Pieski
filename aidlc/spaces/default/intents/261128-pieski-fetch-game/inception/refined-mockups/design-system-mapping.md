# Pieski — Design System Mapping

There is no existing design system and no component library: the project is
greenfield, the stack is vanilla JavaScript with no framework, and every pixel
is drawn on a canvas (`[Q8]`, `[Q11]`). So this file *is* the design system —
the small set of tokens and rules every sprite and screen is built from.

It exists to serve the Maintainer persona: field, obstacles and dog are
separately workable modules (FR9.2), and that only holds if they share a
palette, a grid and a type treatment rather than each inventing their own.

## Palette

Game Boy Color style (Q2): the chunky shapes and proportions of the original
hardware, with a small colour palette so things can be told apart by hue as
well as by shape. **16 colours maximum** (FR9.4); this uses 15, leaving one
free for the cats later.

| Token | Hex | Used for |
|---|---|---|
| `ink` | `#0b1a16` | Outlines, text, the darkest shade |
| `shadow` | `#22443a` | Sprite shading, the dimmed field when paused |
| `grassDark` | `#3a6b43` | Grass texture — speckles and tufts only, never a flat area a sprite sits on |
| `grassMid` | `#5a9c52` | Field background, main |
| `grassLight` | `#86c06c` | Field background, highlights and tufts |
| `dirt` | `#9c7b52` | The worn path around home and the machine |
| `dogBody` | `#d9a066` | The dog |
| `dogDark` | `#8f5f36` | The dog's ears, muzzle and shading |
| `stick` | `#6b4a2f` | The stick, carried or at rest |
| `obstacle` | `#4a6b8a` | Obstacles (pond, bench) |
| `obstacleDark` | `#2e4760` | Obstacle shading and outline |
| `distract` | `#c05a5a` | Distractions and their range ring |
| `uiBg` | `#101c18` | The status bar background, and the panel behind any text drawn over the field |
| `uiText` | `#e8f0c8` | Status bar text, the selected menu row, the lightest shade |
| `uiTextDim` | `#9aa884` | Unselected menu rows |

**Count**: 15 tokens of the 16 FR9.4 allows. **One slot is left free** for the
cats, so adding them is a sprite and a row (NFR9) rather than a palette rework.
If a second is wanted later, `ink` and `uiBg` are close enough to merge.

**Contrast, measured.** Ratios computed from the WCAG relative-luminance
formula on the hex values above:

| Pair | Ratio | Needs | Verdict |
|---|---|---|---|
| `uiText` on `uiBg` (status bar) | **14.8:1** | 4.5:1 | passes |
| `uiText` on `ink` (text panels over the field) | **15.1:1** | 4.5:1 | passes |
| `uiTextDim` on `ink` (unselected menu rows) | **7.1:1** | 4.5:1 | passes |
| `ink` on `grassMid` (sprite outlines, rings) | **5.4:1** | 3:1 | passes |
| `uiText` on `grassDark` | **5.3:1** | 4.5:1 | passes — the second half of every ring |
| `ink` on `grassDark` | 2.9:1 | 3:1 | **just fails**, which is why no ring is `ink` alone |
| `uiText` on `grassMid` — **not used** | 2.8:1 | 4.5:1 | fails, which is why no text is ever drawn straight onto grass |
| `distract` on `grassMid` — **not used alone** | 1.3:1 | 3:1 | fails, which is why the range ring carries an `ink` edge |

Two rules follow from the two failing rows, and they are the reason the table
is here rather than a claim that everything passes:

- **No text is ever drawn directly on the field.** Every string outside the
  status bar sits on an `ink` panel inset 4 pixels around it. `uiText` on grass
  is 2.8:1 and would fail.
- **Every ring is two pixels, one dark and one light.** `ink` alone would be
  5.4:1 on `grassMid` but only 2.9:1 on `grassDark` — just under the bar. So
  every ring pairs an `ink` pixel with a `uiText` pixel: whichever shade of
  grass is behind it, one of the two clears 3:1 (5.4:1 and 5.3:1 respectively).
  The distraction's range ring is `ink` outside, `uiText` inside, dashed, with
  `distract` filling the dash gaps for identity rather than for contrast. The
  home highlight ring is the same pair. A one-pixel `distract` line would have
  been 1.3:1 and invisible to a good many people — and that ring is the
  boundary the whole avoidance score depends on.
- **`grassDark` is texture, never a field.** It appears only as speckles and
  tufts a few pixels across, never as a flat area large enough for a sprite to
  sit on. Sprites therefore meet `grassMid`, where their `ink` outline is
  5.4:1.

Every sprite carries an `ink` outline, so no sprite depends on its fill
contrasting with the grass behind it.

## Dim palette

What the paused screen's "dim" actually is: a **second, pre-computed palette**,
each colour blended 55% toward `ink`. It is a derived table, not 12 more
palette slots — the two palettes are never on screen together, so FR9.4's
16-colour cap is untouched.

Mapping token-to-token was tried and rejected: every sensible assignment
collapsed two distinct things onto one colour — the stick onto the field,
obstacles onto distractions — which is exactly what a player must still be able
to tell apart while paused.

| Token | Normal | Dimmed |
|---|---|---|
| `ink` | `#0b1a16` | `#0b1a16` |
| `shadow` | `#22443a` | `#152d26` |
| `grassDark` | `#3a6b43` | `#203e2a` |
| `grassMid` | `#5a9c52` | `#2f5531` |
| `grassLight` | `#86c06c` | `#42653d` |
| `dirt` | `#9c7b52` | `#4c4631` |
| `dogBody` | `#d9a066` | `#68563a` |
| `dogDark` | `#8f5f36` | `#463924` |
| `stick` | `#6b4a2f` | `#363021` |
| `obstacle` | `#4a6b8a` | `#273e4a` |
| `obstacleDark` | `#2e4760` | `#1b2e37` |
| `distract` | `#c05a5a` | `#5c3735` |

Every dimmed value is distinct, so nothing merges into anything else while
paused.

**The three UI tokens are not dimmed.** `uiBg`, `uiText` and `uiTextDim` keep
their normal values: the status bar stays readable so the player can see what
they are returning to, and the text over the dimmed field sits on an undimmed
`ink` panel, so the 15.1:1 ratio holds while paused.

**Colour is never the only signal.** The palette distinguishes *kinds* of
thing. State — carrying, pulled, hit, selected, paused, muted — is always shape,
position, motion or text (NFR10). Someone who cannot tell `obstacle` blue from
`distract` red still sees a solid silhouette versus a moving thing with a
dashed ring.

## Grid and scale

| Token | Value | Note |
|---|---|---|
| `logicalWidth` | 640 | FR9.5, revised at Q6 |
| `logicalHeight` | 360 | 16:9 |
| `statusBarHeight` | 40 | Leaves a 640x320 field |
| `tile` | 16 | The placement grid for hazards and fixed objects |
| `unit` | 4 | The sizing grid. Every sprite dimension is a multiple of 4 |
| `minViewport` | 640x360 | The 1x floor; FR9.6, revised after the viewport correction |
| `scale` | integer only, minimum 1 | `max(1, floor(min(vw / 640, vh / 360)))` |

The field is 40 tiles wide and 20 tall. **Hazards and fixed objects are placed
on the 16-pixel tile grid; sprite sizes are multiples of the 4-pixel unit, not
of a whole tile.** The dog is 24 wide, which is one and a half tiles — stating
it as "whole tiles" would have been false, and the 4-pixel unit is the rule
that is actually kept.

Positions are floating point for smooth movement but rounded to whole pixels at
draw time, so the pixel grid never shears. **No sprite is ever rotated or
scaled non-integrally at draw time** — the leaning dog is an authored frame,
not a rotation, and the stick's four orientations are four authored frames.

## Sprite sizes

| Sprite | Size | Array | Note |
|---|---|---|---|
| Dog | 24x24 | 576 entries | **16 frames**: four facings x (one idle + two run), plus one leaning frame per facing. **Carrying adds no frames** |
| Stick | 16x8 | 128 entries | Four authored orientations; nothing is rotated at draw time |
| Obstacle | 32x32 | 1024 entries | Two kinds |
| Distraction | 20x20 | 400 entries | Plus its dashed range ring, drawn not stored |
| Thrower machine | 32x40 | 1280 entries | Static |
| Home marker | 32x32 | 1024 entries | Plus the highlight ring, drawn not stored |

**Carrying is an overlay, not a frame set.** Every dog frame declares a mouth
anchor — one `{x, y}` per frame — and the carried stick is the ordinary stick
sprite drawn at that anchor, **after** the dog, so it is never hidden behind
it. So carrying composes with idling, running and leaning without multiplying
the frames: 16 frames and 16 anchors, rather than 32.

These are the numbers behind the resolution choice: a 24x24 dog is 576 colour
indexes, which is a file a person can open and edit. The same dog at 1:1 on a
1920x1080 canvas would be about 72x72, or 5184 entries, and nobody hand-edits
that.

## Type

There is no font file (no binary assets, `[C5]`). Text is drawn from a pixel
font defined the same way as the sprites.

| Token | Size | Used for |
|---|---|---|
| `fontSmall` | 5x7 per glyph | Status bar, menu items, how-to-play body |
| `fontLarge` | 10x14 per glyph | The title, the countdown digit, the final score |

Glyph set: `A-Z`, `0-9`, and `: . , ! ? > < - / x` — enough for every string in
`mockups.md` and nothing more. Lower case is not drawn; every label is upper
case, which is both era-correct and half the glyphs to author.

## Spacing

A 4-pixel scale, because 4 is a quarter tile and everything lands on it:
`4, 8, 16, 24, 32`.

| Use | Value |
|---|---|
| Status bar padding | 8 |
| Menu row height | 16 |
| Menu caret offset | 8 left of the label |
| Screen margin | 32 |
| Gap between diagram and text, how-to-play | 24 |

## Module ownership

The seam the Maintainer persona needs (FR9.2), stated as who owns which tokens:

| Module | Owns | Must not touch |
|---|---|---|
| `palette` | Every token above | — |
| `sprites/field` | Grass, dirt, home, machine sprites | Dog, hazards, rules |
| `sprites/hazards` | Obstacle and distraction sprites | Dog, field, rules |
| `sprites/dog` | The 16 dog frames and their mouth anchors | Field, hazards, rules |
| `sprites/stick` | The four stick orientations, on the ground and carried | Dog, field, hazards, rules |
| `sprites/font` | Both glyph sets | Everything else |
| `render` | Draw order, scaling, the status bar layout | Game rules |
| game rules | Positions, scores, timing | Every module above |

Each sprite module imports only `palette`. None imports another sprite module,
the renderer, or any rule module (AC12.1.2). The renderer imports all of them
and the rules import none of them.

## What this is not

- **Not a component library.** There are no reusable UI widgets because there
  is no DOM. MenuList and StatusBar in `interaction-spec.md` are drawing
  routines, not components.
- **Not responsive.** One logical size, whole-number scaling. Breakpoints would
  break the pixel grid, and the too-small screen is the whole of the
  small-window response.
- **Not themeable.** One palette. A second would double the art without serving
  anybody named in `personas.md`.
