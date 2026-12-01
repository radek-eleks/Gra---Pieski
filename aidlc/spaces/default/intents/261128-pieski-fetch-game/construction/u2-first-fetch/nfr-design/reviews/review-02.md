**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-01
**Iteration:** 1

Ran: read the four artifacts, `eslint.config.js`, `src/main.js`, `src/shell/*`, `index.html` and `test/repo/served-files.test.js` (`FORBIDDEN_APIS` is at line 41 and applied at line 88, as the document describes). No processes started or left running. Nothing was executed against ESLint; the config walk is by reading.

Finding 1 is a latch wording problem, 2 and 3 are stale text, 4 to 6 are loose ends. All six are Minor. None would make a developer build the wrong thing.

1. **Minor** — `performance-design.md` > "A press and release between two frames", the sentence "the guarantee is **one step of movement per tap**".
   The mechanism is sound, but the stated guarantee is not what it produces.
   - Held key across many frames: the latch is set on the press and cleared by the first frame that runs a step. Nothing re-latches it, so it settles into plain held-key behaviour. If keydown auto-repeat re-latches it, `held ∪ latched` is a set union and cannot double-count.
   - Press-release-press inside one frame interval: one latch entry, so two taps merge into one. This is fine.
   - Tap landing in a frame that runs three steps: the snippet builds `inputFrame` once and passes it to `simulation.run`. The latch is cleared only after `run` returns, so all three steps see it and the dog moves **three** steps. In a 250 ms capped frame it would move 15.
   - What actually holds is "at least one step, and up to every step of the frame the tap lands in", which is the same as a held key. That is benign and meets AC4.1.5.
   - The risk is a developer who reads "one step" and tries to deliver the latch to the first step only. That needs a per-step input change to C11, which nothing records.
   - Required action: reword the guarantee to "never fewer than one step; in a multi-step frame the latch applies to each step of that frame, as a held key does". Or state the per-step delivery and amend C11 explicitly.

2. **Minor** — `traceability.json` > coverage NFR3.2.
   It still says held keys "gain no buffering". That is now false for latched taps. `performance-design.md` also still ends the section with "steering reads held keys, menu confirms read carried edges". That sentence now describes steering as `held ∪ latched`.
   - Required action: update both. NFR3.2 should read "held keys are level input; a tap between frame samples is latched and carried by the `stepsRun` rule (NFR3.1)".

3. **Minor** — `traceability.json` > reverse ONE-FAILURE-DOMAIN.
   It says "InputAdapter wraps its own listeners". The document now says every listener, the `resize` handler and start-up route to a common idempotent stop path, owned by `Shell` and detaching listeners. The traceability text omits the resize handler, start-up and idempotence. It also leaves unsaid how `InputAdapter`'s wrapper reaches `Shell`'s stop function.
   - Required action: restate it as the document does. Name the mechanism: `InputAdapter` takes an `onFatal` callback, or `Shell` wraps the handlers it registers.

4. **Minor** — `logical-components.md` > "Stopping is right, but silence is not".
   The error boundary is nearly closed. Two things can still escape it.
   - The stop path itself can throw if the hidden message element is missing, for example the same `getElementById` failure as the canvas. The stop path should fall back to `console.error` plus `document.title` or `body` text rather than throw.
   - Module-evaluation and import failures happen before any handler exists. Examples are a syntax error or a 404 on a sub-module. A `window` `error` and `unhandledrejection` listener is the only way to cover them, and it is not mentioned. This is acceptable to leave out if named as a limit, like the other named gaps.
   - Required action: add one sentence for each, either as a design or as a named limitation.

5. **Minor** — `performance-design.md` > "Spread shared lists" and its constants table.
   The `eslint.config.js` read confirms three keys carry the replace-not-merge hazard: `no-restricted-globals`, `no-restricted-properties` and `no-restricted-syntax`. `RESTRICTED_PROPERTIES` plus the per-scope table closes finding 2 for those, as long as the Linter tests are written. Four details remain loose:
   - `IMPORT_SELECTORS` is one constant, but `security-design.md` says `node:` is allowed outside `src/` and not inside it. Two variants, or a scope-specific constant, are needed.
   - The text "restates the network and storage lists with `window` and `document` removed" implies those two sit inside the network and storage lists. In the constants table they sit in an unnamed restricted list; `CLOCK_GLOBALS` is the only candidate.
   - The shell block states nothing about whether it keeps restricting `globalThis`, `process` and `crypto`.
   - The assertion table covers `src/**` only. Neither the `test/` exemption block nor the `server/` scope is asserted.
   - Required action: name the second import constant, say which constant holds `window`, `document`, `globalThis`, `process` and `crypto` and which of them the shell keeps, and add a `server/` and a `test/` row to the assertion table.

6. **Minor** — `performance-design.md` > shell globals list.
   `requestAnimationFrame`, `performance`, `KeyboardEvent` and `HTMLElement` are the right additions. The existing shell code also reads `win.devicePixelRatio` and `win.innerWidth`, but through a `win` parameter, so no further global is needed. `cancelAnimationFrame` is not needed either, because the loop is never re-armed.
   - Required action: none beyond a note that the list is "at least", since `no-undef` will report anything missed.

**Checked and found correct**
- The `stepsRun` carry.
- The `RESTRICTED_PROPERTIES` design.
- The `ImportExpression` rationale.
- The `served-files.test.js` edit scope, "remove `FORBIDDEN_APIS` from the `.js` pass", which matches the file.
- The NFR5.6 and NFR5.3 traceability text, which agrees with the documents.
- No stale text about narrowing the walker to `index.html` remains.

READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
