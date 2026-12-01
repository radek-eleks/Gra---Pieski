# Pieski — Unit Dependency Map

Topology only. This says what *can* follow what; it does not pick a build order
or a critical path — Delivery Planning makes those choices using this map.

## The edges

```yaml
units:
  - name: u1-foundations
    kind: packaging
    depends_on: []
  - name: u2-first-fetch
    kind: ui
    depends_on: [u1-foundations]
  - name: u3-round-and-screens
    kind: ui
    depends_on: [u2-first-fetch]
  - name: u4-hazards-and-scoring
    kind: ui
    depends_on: [u3-round-and-screens]
  - name: u5-art-and-audio
    kind: ui
    depends_on: [u4-hazards-and-scoring]
```

Five units, four edges, no cycles. Each name is declared exactly once, every
name in a `depends_on` list is a declared unit, and no unit depends on itself.

```mermaid
graph LR
  u1["U1 u1-foundations"] --> u2["U2 u2-first-fetch"]
  u2 --> u3["U3 u3-round-and-screens"]
  u3 --> u4["U4 u4-hazards-and-scoring"]
  u4 --> u5["U5 u5-art-and-audio"]
```

<!-- Text fallback: a straight chain of five units. u1-foundations has no
dependencies; u2-first-fetch depends on it; u3-round-and-screens depends on
u2-first-fetch; u4-hazards-and-scoring depends on u3-round-and-screens; and
u5-art-and-audio depends on u4-hazards-and-scoring. -->

## Why each edge exists

Each is a real build-or-test dependency, not a preference. The owner asked
(Q4) that boundaries follow the dependencies rather than be shaped for
independence, so there are no edges here that exist only to impose an order.

| Edge | Why the later Unit cannot build or pass without the earlier one |
|---|---|
| `u1-foundations` → `u2-first-fetch` | U2 is built test-first, so it needs the test runner U1 wires up, and its pass criterion is a person completing a fetch in a browser, which needs U1's server and entry page. |
| `u2-first-fetch` → `u3-round-and-screens` | U3's menu starts a round, its game-over screen ends one, and its restart resets one. All three act on the `Round` resource and the playing screen that U2 creates. Its pause must leave a fetch in progress untouched, which needs a fetch to exist. |
| `u3-round-and-screens` → `u4-hazards-and-scoring` | The hazard cadence is defined in round time — one hazard every 15 seconds to a cap at 75 (FR8.1) — so it needs U3's clock. US7.4, the tie when a fetch lands as the clock expires, needs both the clock and expiry. US6.3's fair opening layout runs at round start, which U3 defines. |
| `u4-hazards-and-scoring` → `u5-art-and-audio` | US10.1's collision cue fires on the collision U4 introduces, and US9.2 draws the obstacles, distractions and range rings U4 adds. Art and audio dress a finished game; there is nothing to dress until it is finished. |

## Integration points

The Units share one repository, one page and one `World`, so they integrate by
extending the same modules rather than by calling each other across a wire.
The four seams worth naming:

| Seam | Earlier Unit provides | Later Unit adds |
|---|---|---|
| `World` component tables | U2: entities, `Position`, `Carry`, `Round`, `Score`, `Rng`, `Events` | U3: `Screen`, `Settings`; U4: `Hazard`, `Avoidance` |
| The system order in `Simulation` | U2: Round, Motion, Scoring | U3: `ScreenSystem` inserted first; U4: `HazardSystem` inserted third |
| `Renderer`'s screen branches | U2: the playing screen | U3: menu, how-to-play, paused, game over, too small; U5: the dim palette and integer scaling |
| The `Events` outbox | U2: `fetchCompleted`, countdown steps | U4: `collision`; U5: the only reader, through `Shell` to `Audio` |

Each seam is additive: a later Unit inserts a system or a branch without
rewriting what came before. That is what the entity-component-system choice
(ADR-001) was for, and it is the property that makes this chain tolerable.

## Parallel development opportunities

**There are none, and that is deliberate.** The map is a straight chain, so
exactly one topological ordering exists: U1, U2, U3, U4, U5.

The owner chose at Q4 to follow the real dependencies rather than carve out
independence, and the dependencies really are sequential: tooling before
test-first work, a loop before a session, a session before difficulty that is
measured in session time, and a finished game before it is dressed.

A Unit shaped for independence could have been extracted — the pixel font, or
the sprite module split — but each would have been a boundary drawn to create
parallelism rather than because the code divides there, which is what Q4 asked
to avoid. With one person building one Unit at a time, that parallelism would
buy nothing.

## The first Unit in the resolved order

The walking-skeleton practice is affirmed for this project, and names
`u2-first-fetch` as the slice: countdown, launch, steer, carry home, score
increases by exactly one. It is the first Unit that **runs**, and it gets the
owner's approval before anything beyond it is built.

`u1-foundations` resolves before it in the DAG but is not the integrated
slice: it is `packaging`, builds no game, and produces nothing playable. The
owner chose that ordering explicitly (Q3). Delivery Planning confirms the demo
and the real integrated check for U2.
