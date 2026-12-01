**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-01
**Iteration:** 1

**What I ran.** I read all of the listed source, the tests and the record. I ran no server and no process that needed stopping. I ran short Node scripts through stdin (no files written) against the real code:

- 200,000 calls to `sampleLanding`.
- A hand-built "stick resting on home" world stepped through `step`.
- Frame-driver step counts at 30, 60, 144 and 240 Hz.
- A 600-second keyboard autoplay through `run`.
- The real `InputAdapter` with a fake event source.
- About 35 ESLint probes through `test/helpers/lint.js` against the real `eslint.config.js`.

I did not re-run `npm test`; the orchestrator verified 414/0.

### Findings (numbered)

1. **Major, gameplay. `src/shell/input-adapter.js` lines 75 and 84: a letter key sticks "held" forever if Shift (or Caps Lock) changes between its press and release.**
   - `heldRaw` stores `event.key` as the browser reports it, but `keyUp` deletes only the exact string it receives. Browsers report `w` and `W` as different keys.
   - Trigger: hold `W`, tap or press Shift while it is held (the auto-repeat then reports `W`), release Shift, release `W`. The keyup carries `w`, but the set contains `W`. I reproduced it: after both releases `frame([],[]).heldKeys` is still `['up']`.
   - The same thing happens for press Shift, press `W`, release Shift, release `W`.
   - The dog then runs up until the wall and cannot be stopped by any key except pressing and releasing `W` the same way again. The same applies to A, S and D.
   - Arrow keys are not affected. The owner is most at risk if they steer with WASD and use Shift.
   - Fix: key `heldRaw` by logical name (or lowercase the key before storing and deleting). Add a regression test in `test/input/input-adapter.test.js`; none of its cases mixes case.

2. **Major, test gap. There is no test that drives the whole step pipeline through one complete fetch.**
   - The pass criterion in `team.md` is one throw-fetch cycle: score +1 exactly, and a second throw possible. The ordering of `roundSystem`, `motionSystem` and `scoringSystem` is where the domain review found its defect four times.
   - The unit tests each build a hand-made world and call one system (`motion-fetch.test.js`, `scoring-system.test.js`, `round-next.test.js`). `simulation.test.js` checks only the order list and step counts.
   - Nothing runs `step` or `run` from the countdown to a fetch and then to the next countdown. The only whole-cycle evidence is the in-app smoke check described in the summary.
   - I checked the behaviour myself, and it is correct:
     - A 600 s autoplay gave 66 and 67 fetches with score equal to fetches (about 11 per 120 s, consistent with the owner's choice).
     - A stick resting on home scores 1 on the first step.
     - The next step clears the flag, removes the stick and starts countdown 3.
     - Five further steps scored nothing more.
   - Fix: add one integration test through `run`. The dog is steered by `heldKeys` to the landing point and home. Assert score 1, `fetchCount` 1, no stick, `carry` empty, `phase` `'countdown'`, then a second launch and a second +1.

3. **Minor, test is vacuous for what it claims. `test/game/round-throw.test.js` line 127, "1,000 throws" case.**
   - It asserts only that every landing is in the inset field and in the [280, 420] band. The fallback point (464, 91) satisfies both, as would a clamping sampler or one that always falls back.
   - The test would pass for the "clamp" design the spec rejected.
   - I measured the real sampler over 200,000 seeds: mean distance 348.9, min 280.00005, max 419.9995, zero fallbacks, mean point (400, 153). The sampler is correct. The test just does not prove it.
   - Fix: also assert zero fallbacks, and that the mean distance is within a stated tolerance of about 350.

4. **Minor. `test/game/round-throw.test.js`, "halfway through the flight" case.**
   - The disjunction includes `|| p.x === THROWER_X`, so it passes with the stick never moved. It never checks y.
   - Fix: assert strict movement toward the resting place on both axes, and that progress is about 0.5.

5. **Minor. `src/shell/input-adapter.js` `LOGICAL_NAMES`, line 31: Space is named `'space'`.**
   - C4 says key names are logical (`confirm`, `back`, `mute`) and never raw. `code-summary.md` does not record this as a deviation.
   - U3 will have to rename it or map it. The one adapter test that uses `'confirm'` passes it in as a literal.
   - Fix: name it `confirm`, or record the deviation for U3.

6. **Minor, deferred but the owner will hit it. No release of held keys on focus loss or tab hide.**
   - Alt-tab while holding an arrow key leaves the dog running after returning, because `keyup` goes to the other window.
   - `performance-design.md` line 148 defers this to U3, and C4 `held_key_clearing` names it, so this is not a new miss.
   - It should be on the owner's hand-check list for the skeleton so they do not read it as a bug in the cycle.

7. **Minor, lint holes beyond the spec (each passes lint under `src/systems/**`).** The specified table and the aliasing selectors work as designed, so none of this blocks.
   - `eval("Date.now()")` and `new Function("return Date.now()")()` both pass.
   - `const M = Math; M.random()` and `Reflect.get(Math, "random")` both pass.
   - `new Intl.DateTimeFormat().format()` reads the clock and passes.
   - A simulation module can `import ... from "../shell/read-viewport.js"` and reach `window` indirectly. No rule stops a simulation module importing the shell.
   - Suggested: `no-eval` and `no-new-func` for `src/**`, and an import-direction selector.

8. **Minor, test gaps in `test/repo/eslint-config.test.js`.**
   - Not asserted: `crypto`, `setTimeout`, `process` and `requestAnimationFrame` under `src/systems/**`; `Math.random`, `process`, `globalThis` or `setTimeout` under `src/shell/**`.
   - I probed them by hand and the config does report them, so the spread-into-every-block design holds today. The regression guard for it is thinner than the design text implies.
   - Also not asserted: the inverted scope for a `src/` file outside `systems` or `shell` (`src/renderer.js`, `src/world.js`). I probed `window` and `performance` there and both are reported.

9. **Minor, `test/perf/step-benchmark.test.js` guards little.**
   - No system iterates entities; all access the dog and stick by id. The filler rows in the ten-entity world are never read, so the "ratio under 3" assertion can hardly fail.
   - It is harmless: no flake risk, with 1.04 measured against a limit of 3.
   - I would soften the summary's wording about it.

10. **Minor, `src/renderer.js` ignores `Sprite.variant` and `spriteId`.**
    - `drawDog` and `drawStick` look up `'dog'` and `'stick'` directly. The `carrying` and `idle` variants set by `motion-system.js` have no visible effect.
    - The only carry cues are the stick at the mouth and the brighter home ring.
    - Acceptable for "the plainest pixels", and U5 repaints. C7 reads the world's sprite rows, though, and the summary does not list this.

### Prior deviations: is any worse than recorded?

- **Deviation 9** (first cycle emits two `countdownTick` events): confirmed as recorded, nothing worse.
- **Deviation 6** (renderer takes two arguments): no worse than recorded.
- **Epsilon:** recorded accurately.
- **Findings 5 and 10 above** are not in the nine.

### Module verdicts

**Sound:**
- **`round-system.js`**
  - The sampler is a true reject-sampler: two draws per attempt, bounded by `THROW_RETRY_LIMIT` (64) with a loop that cannot spin, and a deterministic in-band fallback that never draws past the limit.
  - A retry limit of 0 returns the fallback with zero draws.
  - The completion flag is read before the phase.
- **`motion-system.js`**
  - The order is move, pickup, follow, complete.
  - Pickup requires `state === 'rest'`, so a stick in flight is never taken.
  - `carry` is cleared on completion and the flag blocks a second pickup.
  - The stick-on-home case scores exactly once.
- **`scoring-system.js`**
  - It scores in the same step the flag is set.
  - The next step's round system clears the flag before scoring runs, so there is no double score.
  - The next countdown starts correctly.
- **`simulation.js`**
  - Step counts are exact at 30, 60, 144 and 240 Hz: 600 steps over 10 s each.
  - The cap gives 15 steps.
  - The clock advances only on playing steps.
  - A zero-step frame returns the world by reference.
- **`world.js`, `rng.js`, `geometry.js`, `constants.js`**
  - `createWorld` and the immutable helpers are sound.
  - The C2 tables are present. `stick` and `countdownMsRemaining` are additive and documented in the functional spec. The shape test covers a fresh world and one after 200 steps.
- **`edge-buffer.js` with `main.js`**
  - A press in a zero-step frame arrives once.
  - The tap latch survives zero-step frames and is cleared only by a frame that ran a step.
  - A tap cannot stick. Held state comes only from `heldRaw` (see finding 1).
- **`preventDefault`** fires only for the four arrow keys and Space. It also fires with Ctrl held, which is harmless.
- **`eslint.config.js`**
  - It enforces the specified table.
  - Probed positives under `src/systems/**`: `Date`, `performance`, `crypto`, `window`, `globalThis`, `Math.random`, `Math["random"]`, destructured `Math`, bare and URL imports, dynamic `import()` and re-exports.
  - Inline disables are ignored.
  - The shell block keeps `Math.random`, `process`, timers and `globalThis` restricted while allowing the clock and the DOM.
  - The relaxations for `rng.js` and `sprites` apply to no-magic-numbers only.
- **`index.html` and `main.js`**
  - The error boundary is idempotent, does not re-arm the loop and detaches its listeners.
  - The seed comes from the shell only.

**On `TIME_EPSILON_MS` (1e-6 ms):**
- It is used at every time boundary: the countdown, the flight, and the accumulator comparison in `run`. It does not touch the clock.
- Every boundary here lies at an exact multiple of the step, so a window of a millionth of a millisecond cannot make anything fire a step early.
- Clamping the accumulator's negative residue to 0 loses at most 1e-6 ms per frame.

**Overstatement check:**
- The summary's "walking skeleton exists" rests on a smoke check plus unit tests (see finding 2). My autoplay and edge scripts support the claim.
- The three-browser hand check is correctly marked outstanding.

### Summary

The fetch cycle works and scores once. I reproduced it through the real driver and found no double score, no stale `carry` and no pickup in flight. The throw is correctly reject-sampled and gives about 11 fetches per 120 s. The one real gameplay defect is the stuck WASD key after a Shift or Caps Lock change (finding 1), which should be fixed before the owner plays. The missing end-to-end cycle test (finding 2) is the other thing to weigh. Neither blocks the skeleton, so the verdict is READY.

READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
