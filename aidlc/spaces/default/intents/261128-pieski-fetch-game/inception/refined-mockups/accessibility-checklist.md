# Pieski — Accessibility Checklist

WCAG 2.1 AA is the baseline this stage designs against. This game cannot meet
all of it, and saying so plainly is more useful than a checklist of ticks that
hides the gap.

**The structural fact**: every pixel is drawn on a single `<canvas>` (`[Q8]`,
`[Q11]`). A canvas has no DOM, so there is no markup for a screen reader to
read, no focusable elements, no headings and no labels. That is not a detail to
fix later — it follows from the pixel-art-in-code choice, and it is what the
gaps below have in common.

---

## 1. Perceivable

| Requirement | Status | How |
|---|---|---|
| Text alternatives for non-text content | **Not met** | A canvas exposes nothing. The `<canvas>` element carries fallback text naming the game and the controls, which is what a screen reader will read instead — better than silence, not equivalent to the game |
| Text contrast 4.5:1 | **Met, measured** | `uiText` on `uiBg` is 14.8:1; `uiText` on `ink` 15.1:1; `uiTextDim` on `ink` 7.1:1. Every ratio is computed in `design-system-mapping.md`. Text is never drawn straight onto grass, where `uiText` would be 2.8:1 — that is why every overlay sits on an `ink` panel |
| UI component contrast 3:1 | **Met, measured** | Every ring is two pixels, `ink` and `uiText` adjacent: `ink` is 5.4:1 on `grassMid`, `uiText` is 5.3:1 on `grassDark`, so one edge always clears 3:1 whichever grass is behind it. `ink` alone on `grassDark` is 2.9:1, which is why no ring is a single dark line. Every sprite carries an `ink` outline and meets `grassMid`, since `grassDark` is only ever speckled texture. A bare `distract` ring would have been 1.3:1 |
| Colour is never the only signal | **Met** | Carrying is an added shape at the dog's mouth, pulled is a different drawn frame, hit is a brightness flash, selected is a caret plus brightness, paused is the word `PAUSED` in two places plus a dimmed field, muted is the words `SOUND ON` / `SOUND OFF` (NFR10) |
| Captions and transcripts | **N/A** | No speech and no narrative audio. The three cues (fetch, collision, countdown) each duplicate something already visible |
| No flashing above 3 per second | **Met** | No two collision flashes begin less than 400 ms apart, so at most three fall in any one-second window — the criterion's limit, not past it. Without the cooldown, bumping every 200 ms would have given five |
| **1.4.4 Resize text** | **Not met** | The game does not reflow or resize text independently: every glyph is a fixed pixel grid. Browser zoom raises `devicePixelRatio` rather than shrinking the physical viewport, so at 200% zoom on a 1920x1080 screen the physical viewport is still about 1920x950 and the game still draws at 2x — it stays playable and sharp. But the text does not grow with the zoom the way the criterion means, because the glyphs are part of the picture |

## 2. Operable

| Requirement | Status | How |
|---|---|---|
| All functionality by keyboard | **Met** | Start, play, pause, resume, abandon, restart, mute, back — all keyboard (NFR10, AC1.3.2). The mouse is an alternative in menus, never a requirement |
| Visible focus indicator | **Met in kind** | Menus show the selection with a caret and a brightness step. There is no browser focus ring because there are no focusable elements |
| Logical focus order | **Met in kind** | One vertical list per screen, top to bottom |
| No keyboard trap | **Met** | `Escape` leaves every screen. A paused round resumes on any key or quits on `Escape` (AC11.1.4) |
| Skip-to-content link | **N/A** | One screen, no repeated navigation to skip past |
| No time limits (2.2.1) | **Essential-activity exception** | 2.2.1 exempts a time limit that is "an essential part of the activity". The 90-second round is the game (FR2.1), not an interface timeout: remove it and there is no score to compare. The exception is claimed, not waved away — and the round still pauses whenever attention leaves (FR11.1), which is more than the criterion asks |
| **2.1.4 Character key shortcuts** | **Not met** | `M` is a single-character shortcut with no modifier, and it cannot be remapped or turned off. Low impact here — there is no text input to collide with — but it is a real failure, not a pass |
| Auto-updating content can be paused | **Met** | Focus loss pauses the round; any key resumes (FR11.1, FR11.2) |
| Pointer target size | **N/A on mobile; met in menus** | Menu rows are 16 logical pixels tall, which is 32 or 48 real pixels at 2x or 3x. Touch is out of scope (`[desc]`) |
| Motion actuation | **N/A** | No device motion input |

## 3. Understandable

| Requirement | Status | How |
|---|---|---|
| Page language declared | **Met** | `<html lang="en">` on the host page |
| Consistent navigation | **Met** | The same keys do the same things on every screen: `W`/`S`/arrows move, `Enter` picks, `Escape` goes back, `M` mutes (FR1.5) |
| Consistent identification | **Met** | One sprite per kind of thing, everywhere it appears — including the how-to-play diagram, which uses the real sprites at 1:1 |
| Predictable: no context change on focus | **Met** | Moving the menu selection never activates anything |
| Instructions before they are needed | **Met** | The menu names its own keys at the bottom; the how-to-play screen is one `Enter` away and labels every object on the field |
| Error identification in text | **Met** | The only error state is a too-small window, and its message names the required size, the current size and what to do (`mockups.md`, Screen 5) |

## 4. Robust

| Requirement | Status | How |
|---|---|---|
| Valid, well-structured markup | **Met for what exists** | The host page is a handful of elements: `<html lang>`, a `<title>`, a `<canvas>` with fallback content, and a module script |
| Unique IDs | **Met** | One `id`, on the canvas |
| Name, role, value for UI components | **Not met** | A canvas game has no exposed components. This is the same gap as the first row of Perceivable |
| Status messages announced | **Not met** | Score changes, the countdown and the pause are visual only. An `aria-live` region mirroring them is listed below as the one improvement worth making |

---

## The honest summary

Pieski is **not** WCAG 2.1 AA conformant, and cannot be while it is a canvas
game. **Five criteria fail**:

| Criterion | Why |
|---|---|
| 1.1.1 Non-text content | A canvas exposes nothing to read |
| 4.1.2 Name, role, value | No components exist to name |
| 4.1.3 Status messages | Score, countdown and pause are visual only |
| 1.4.4 Resize text | Glyphs are fixed pixel grids; nothing reflows |
| 2.1.4 Character key shortcuts | `M` is unmodified and cannot be remapped |

The first three share one cause — there is no DOM — and the fourth follows
from pixel-grid text. The fifth is the one that could be fixed cheaply today.
The 90-second round is **not** on this list: 2.2.1 exempts a time limit that is
essential to the activity, and this one is the game itself.

What it *does* get right is the part that is a design choice rather than a
technology constraint: **everything is playable from the keyboard, and no
status is ever told by colour alone.** Those two are where most games fail and
where this one does not, and they are the ones the affirmed NFR10 commits to.

## Improvements worth making, in order

1. **An `aria-live="polite"` region beside the canvas** mirroring score changes,
   the countdown and the pause state. One small element, and it turns the whole
   of "status messages" from failing to passing. Not in v1 scope, and the
   cheapest thing on this list.
2. **Richer fallback content inside the `<canvas>` element** — the controls,
   the scoring rule and the end condition as real text, so a screen reader user
   learns what the game is even if they cannot play it.
3. **A modifier or a remap for `M`.** The cheapest fix on this list: require
   `Ctrl+M`, or make mute reachable only from the menu, and 2.1.4 passes.
4. **A real fullscreen control.** Today the menu only hints at `F11` when the
   game is running at 1x, because a Fullscreen menu row would contradict the
   two-destination menu in FR1.1. A proper control — a Fullscreen API call from
   a dedicated key or an on-canvas button, agreed as a requirement rather than
   smuggled in — would make 2x reachable on a 1366x768 laptop without the
   player knowing about `F11`. It would also need an answer for `Escape`, which
   the browser takes to leave fullscreen before the game sees it.
5. **A DOM-based menu layered over the canvas.** Would make the menus genuinely
   accessible — real buttons, real focus, real labels — while play stays on the
   canvas. The largest change here, and the one that would move the most rows
   from "met in kind" to "met".
6. **A configurable round length.** Would remove the need to claim the 2.2.1
   exception at all. It is a game-design change, not an accessibility patch, so
   it belongs in a conversation about the game rather than on this list.

None of these is in v1. They are written down so that the gap is a known,
sized thing rather than an oversight.

## Testing approach for v1

| Test | How | When |
|---|---|---|
| Keyboard-only run | Unplug the mouse, play a full round start to finish: menu, how-to-play, round, pause, abandon, restart, mute | Every pull request touching input or menus |
| Colour-blind check | Play with a protanopia and a deuteranopia simulator; confirm every state is still readable | Once the pixel-art pass (US9.2) lands |
| Contrast check | Measure each palette pair in `design-system-mapping.md` against its background | Once, when the palette is implemented; again on any palette change |
| Zoom and scale | Play at viewports of 1366x650 (1x), 1366x768 fullscreen (2x), 1920x950 (2x) and 1920x1080 fullscreen (3x); confirm whole-number scaling, the fullscreen route, and the too-small screen below 640x360. Measure the **viewport**, not the screen | Every pull request touching rendering |
| Browser zoom | At 100%, 150% and 200% on a 1920x1080 screen, confirm the game stays playable and the scale follows the shrinking viewport | Every pull request touching rendering |
| Display scaling | At Windows display scaling of 100%, 125% and 150%, confirm the scale is still a whole number of **physical** pixels and nothing is blurred. The scale is computed from `viewport x devicePixelRatio`; this is the check that a fractional CSS canvas size really does composite 1:1. If any browser blurs it, apply the letterbox fallback in `mockups.md` | Every pull request touching rendering |
| `Escape` in fullscreen | In each of Chrome, Edge and Firefox, enter fullscreen with `F11` during a round and press `Escape`. Record whether the game sees it or the browser takes it. The design assumes nothing either way | Once, before Construction |
| Flash rate | Confirm the collision flash cannot repeat faster than 3 per second even with the dog held against an obstacle | Once, when collision lands |

Automated accessibility scanners (axe, Lighthouse) are near useless here —
they will report a clean page with one canvas on it, which says nothing about
whether the game is usable. The manual checks above are what actually tests
this game.
