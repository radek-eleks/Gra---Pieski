# U1 Foundations — Security Design

How the requirements in `../nfr-requirements/security-requirements.md` are
actually built. This is a design, not an implementation: the snippets below are
illustrative shapes, and the working code is Code Generation's job.

No questions were put to the owner at this stage. The requirements settled what
must be true, and the *how* follows from the affirmed code style — pure logic in
modules that can be driven test-first, with thin edges around them.

## The shape of it

One decision carries most of the design: **the rules are functions, and the
HTTP layer only wires them together.** The server reads a request, asks a
sequence of deciders whether it is allowed, and either sends a file or sends a
refusal. Nothing that decides anything touches the network.

Most of those deciders are pure. Two of them cannot be, because canonicalising
a path and discovering whether it is a directory both require the filesystem.
That boundary is drawn explicitly below rather than glossed, because an earlier
draft of this design claimed more purity than it had and miscounted which test
cases live where.

What this buys is that the path rules — roughly fifteen refusal cases, several
of them Windows-specific — are mostly a table of strings in and statuses out,
rather than fifteen live HTTP round trips in which the awkward cases get
quietly skipped.

## Module layout

```
server.js                   edge   entry point; HTTP, process, printing
server/method-guard.js      pure   (method) -> ok | 405 + Allow
server/host-guard.js        pure   (hostHeader, port) -> ok | 403
server/request-path.js      pure   (rawTarget) -> { ok, rel } | { ok: false, status }
server/resolve-file.js      fs     (rel) -> { ok, absPath } | { ok: false, status }
server/is-inside.js         pure   (root, target) -> boolean   shared by both checks
server/mime.js              pure   (ext) -> content type
server/respond.js           edge   the single response writer
src/shell/view-metrics.js   pure   (viewportW, viewportH, dpr, floor) -> ViewMetrics
src/shell/read-viewport.js  edge   DOM reader; the only file here touching window
```

**Server code lives in `server/`, not `src/`.** The allowlist serves `src/`, so
server modules living there would be fetchable by the browser. Harmless on a
public repository, but it would mean the served set is no longer "the game".

This adds a directory to contract C1's layout, which names only `index.html`,
`src/` and `test/`. Adding one is additive and therefore allowed, and **U1
should record `server/` in C1's layout block** as part of this Unit's work, so
a later reader of the contract is not surprised by a directory it does not
mention.

`src/shell/view-metrics.js` is in `src/` because the game uses it at runtime —
it is contract C10's scale arithmetic, which U2's renderer and input adapter
both depend on.

## The request pipeline

Order is load-bearing, and **the filesystem is not touched until the request
has passed the method and host checks**:

```js
// illustrative shape, not the implementation
function handle(req, res) {
  const m = methodGuard(req.method);           if (!m.ok) return respond(res, m);
  const h = hostGuard(req.headers.host, PORT); if (!h.ok) return respond(res, h);
  const p = requestPath(req.url);              if (!p.ok) return respond(res, p);
  const f = resolveFile(p.rel);                if (!f.ok) return respond(res, f);
  return respond(res, { ok: true, file: f.absPath, head: req.method === 'HEAD' });
}
```

Host validation must come before `resolveFile`; it does not have to be second,
and nothing depends on it being so. Putting it after would mean a rebound
request causes a `realpath` on an attacker-chosen path before being refused —
still refused, but NFR4.7 says "without reading any file", and this ordering is
what makes that literally true.

**One writer handles every response.** Refusals and successes both go through
`respond.js`, which is what guarantees `X-Content-Type-Options: nosniff` is on
*every* reply rather than only on the ones that carry a file. A separate
`refuse()` path would drift, and the drift would be invisible.

**Every decider returns a decision object**, never a bare path or a boolean. On
failure it carries the status and a short reason; on success it carries the
value the next stage needs. There is no code path where a rejected request
leaves a usable path behind. This is the design's answer to the commonest way a
path check gets defeated: not a flawed check, but a correct check whose result
is then ignored.

## The path resolver, split in two

The nine steps of NFR4.5 divide along one line: **which of them need the
filesystem.**

### `request-path.js` — lexical, pure

Steps 1 to 7, plus a lexical form of step 9. Given a raw target it strips query
and fragment; rejects absolute-form and `//` targets; percent-decodes exactly
once inside a `try`; rejects NUL, `\` and `:`; **rewrites `/` to
`index.html`**; normalises; and applies the containment and allowlist checks
*lexically*.

Three things here were wrong in the first draft and are fixed:

- **`/` must resolve to `index.html`.** `path.relative(root, root)` is `''`, so
  a rule requiring a non-empty relative path rejects the one request every
  browser makes first — and NFR4.1's own test fetches `/`. The rewrite is named
  and tested rather than left implicit.
- **The module takes no root, and needs none.** It works entirely in
  repository-relative terms using `path.posix` for a single, platform-independent
  path flavour, so its results do not depend on `process.cwd()` or on which
  drive is current. `resolve-file.js` recomputes the absolute path from the
  relative one. A "notional root" would have made the pure module's behaviour
  depend on the machine it ran on.
- **The allowlist is applied here too, lexically**: the relative path must be
  `index.html` or begin `src/`, and must end in `.html` or `.js`. Checking it
  twice is not redundant — it means an obviously forbidden path such as
  `/.git/config` is refused before `realpath` ever runs on it, which is what
  the ordering claim above needs.

### `resolve-file.js` — filesystem

Steps 8 and 9 on real paths. It resolves the relative path against `ROOT`,
calls `fs.realpath.native` on both, re-runs containment against the canonical
forms, re-checks the allowlist, and then stats the result: a directory or a
missing file is **404**, a regular file is served.

**404 was missing from the first draft entirely.** `/src/` and `/src/shell`
pass the allowlist and are directories; `/src/nope.js` passes and does not
exist. Both now have a defined answer and a test row.

### Where the test cases actually live

The first draft claimed the pure module held fifteen cases and the filesystem
module three. That was wrong, and the correction matters for whoever writes the
tests:

| Module | Cases |
|---|---|
| `request-path.js` | `..`, `%2e%2e`, `%5c`, `%00`, `C:`, `//host/share`, absolute-form, malformed `%`, `.git`, `aidlc/`, `package.json`, `server.js`, wrong extension, `/` rewrite |
| `resolve-file.js` | `%252e%252e` (decodes to a literal `%2e%2e` name, so only a real lookup settles it), the junction escape, case-only match, directory, missing file |

Roughly fourteen and five. `%252e%252e/package.json` in particular is *not* a
lexical case: decoded once it is a directory literally named `%2e%2e`, which is
a perfectly legal name, and only the lexical allowlist refuses it.

## Containment, case and canonicalisation

One shared `is-inside.js` is used by both checks, so they cannot diverge:

```js
export function isInside(root, target) {
  const rel = path.relative(root, target);
  if (rel === '') return true;                      // the root itself
  if (path.isAbsolute(rel)) return false;
  return rel !== '..' && !rel.startsWith('..' + path.sep);
}
```

The `'..' + path.sep` test matters: a bare `startsWith('..')` rejects a
legitimate file named `..foo.js`.

**`fs.realpath.native`, not `fs.realpath`.** The JavaScript implementation does
not canonicalise letter case or 8.3 short names on Windows — and this
developer's own home directory appears as `RADOSL~1`, so the short-name case is
not hypothetical. Only the native binding returns the true on-disk form.

**Case policy: a path that matches only by case is a 404.** On win32
`path.relative` is already case-insensitive, so a separate case-insensitive
comparison there is redundant on Windows and wrong on posix. Instead, the
canonical path from `realpath.native` is compared **case-sensitively** against
what was requested. `/SRC/MAIN.JS` therefore fails locally exactly as it would
on GitHub Pages, which is case-sensitive. The alternative — accepting it
locally — would let a casing bug ship and only surface after publishing.

`respond.js` opens the canonical path returned by `resolve-file.js`, never the
requested one, so nothing re-derives a path after it has been checked.

## Content types and headers

`mime.js` maps `.html` to `text/html; charset=utf-8` and `.js` to
`text/javascript; charset=utf-8`.

The first draft said an unmapped extension is a 500, reasoning that the
allowlist admits only those two. **That premise was false**: the allowlist
admitted by *path*, so `/src/notes.md`, a dotfile or an extensionless name
reached `mime.js` and produced a 500 any client could trigger. The extension
check now lives in the allowlist itself, in both modules, returning 404. With
that in place an unmapped extension really is an invariant violation, and 500
is the right answer for one.

`HEAD` runs the same pipeline as `GET` and writes the same headers with no
body — a flag on `respond`, not a second branch, because two branches drift.

A refusal returns its status and a plain-text reason. Nothing here is secret on
a public repository, and a silent refusal would make the twenty-odd test cases
much harder to diagnose.

## The entry page

Two rules that follow from NFR8.1 rather than from security, and both need to
be true from U1 or they are painful to retrofit:

- **Every URL in `index.html` is relative** — `./src/main.js`, never
  `/src/main.js`. A GitHub Pages project site serves under `/<repo>/`, so a
  root-absolute path resolves to the wrong place and the game does not load. A
  test asserts no served file contains a root-absolute reference.
- **The favicon is inlined as a `data:` URI link.** Browsers request
  `/favicon.ico` unprompted; without this the allowlist refuses it on every
  page load. A `data:` URI is not an external origin, so NFR5.1 still holds.

## CI and install

Four of the supply-chain requirements are configuration, and each is asserted
by a plain-Node test that parses the file — which is what turns them from
intentions into checked facts.

- **SUP1** — the workflow installs with `npm ci`, never `npm install`, so the
  committed lockfile is authoritative. The test greps the workflow for both.
- **SUP2** — `.github/dependabot.yml` declares the `npm` and `github-actions`
  ecosystems. The test parses it and asserts both are present.
- **SUP3** — every `uses:` line in the workflow carries an `@` ref. The test
  asserts no bare action reference exists.
- **SUP4** — no module outside `test/` imports anything that is not a `node:`
  builtin or a relative path, and `package.json` has no `dependencies`. Two
  assertions, because either alone is insufficient: the package check catches a
  declared dependency, the import check catches vendored or URL-imported code.
- **SUP5** — `permissions: contents: read` at workflow top level, not per job,
  so a job added later inherits the restriction rather than the repository
  default. Triggered on `pull_request`, never `pull_request_target`.
- **SUP6** — `ignore-scripts=true` in a committed `.npmrc`.

**One item is an owner action and cannot be designed.** Dependabot *security*
updates and vulnerability alerts are repository settings in GitHub's UI;
`dependabot.yml` configures version updates only. Committing the file does not
turn the security half on. This belongs on U1's pull request as a checklist
item, because nothing in the repository can assert it.

## How each requirement is met

| Requirement | Design element |
|---|---|
| NFR1.1 | `mime.js` serving `.js` as `text/javascript`, without which no module loads; relative URLs and an inlined favicon in the entry page |
| NFR4.1 | `server.js` prints `http://127.0.0.1:<port>` from `server.address()`; `/` rewrites to `index.html` so the printed address resolves |
| NFR4.2 | A test asserts no build script and no bundler, transpiler or browser-test package in either dependency map |
| NFR4.3 | A test asserts `dependencies` is absent or empty; `server/` imports only `node:` builtins |
| NFR4.4 | `listen({ host: '127.0.0.1', port })` with an `EADDRINUSE` handler exiting non-zero and naming the port |
| NFR4.5 | `request-path.js` (lexical) and `resolve-file.js` (filesystem), sharing `is-inside.js`; allowlist applied in both |
| NFR4.6 | `method-guard.js` first, returning `Allow: GET, HEAD` with its 405; `HEAD` as a flag on `respond` |
| NFR4.7 | `host-guard.js` before `resolveFile`; a missing `Host` is 403; hostname compared case-insensitively; with `PORT=0` the guard reads the port after `listen` resolves |
| NFR4.8 | `mime.js` plus `respond.js`, the single writer that sets `nosniff` on refusals as well as successes |
| NFR5.1 | A plain-Node test walking `index.html` and `src/` for external origins, URL imports and root-absolute references |
| NFR5.2 | The same walker for `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, storage and cookies, plus ESLint `no-restricted-globals` for the bare globals and `no-restricted-properties` for `navigator.sendBeacon` and `document.cookie`, which are properties and which `no-restricted-globals` cannot reach |
| NFR6.1 | A test asserts no `jsdom`, `puppeteer` or `playwright`; the DOM is confined to `read-viewport.js` |
| NFR6.2 | `view-metrics.js` as a pure function of viewport width, height, device pixel ratio and the floor |
| NFR7.1, NFR7.2 | No dependency is introduced by this design |
| NFR8.1 | `server/` outside the served tree, relative URLs in the entry page, and a case-sensitive match so local behaviour equals Pages behaviour |
| SUP1–SUP6 | Six parsed-file assertions, listed above |

### `view-metrics.js` against contract C10

C10's `ViewMetrics` carries `sessionId`, `viewportWidthPx`, `viewportHeightPx`,
`devicePixelRatio`, `scale`, `canvasOriginX`, `canvasOriginY` and `belowFloor`.
The pure function computes `scale`, `canvasOriginX`, `canvasOriginY` and
`belowFloor` from the four inputs; `read-viewport.js` supplies the measured
values and `sessionId`, which is generated once at startup and is a host fact
rather than a derived one. The viewport values passed in are **already physical
pixels** — CSS pixels multiplied by `devicePixelRatio` — because the mockups'
scaling table is defined in physical pixels. `scale` is
`Math.max(1, Math.floor(min(w / 640, h / 360)))` and the origins are the
centring offsets, floored to whole pixels so the upscale lands on exact device
pixels.

## What this design deliberately does not do

- **No rate limiting, request logging or TLS.** A loopback development server
  with no users and no data has nothing to rate-limit, no audit requirement and
  no transport to protect.
- **No sandboxing of the dev dependencies.** `ignore-scripts` stops install
  hooks; it does not stop ESLint from doing whatever ESLint does when you run
  it. Containerising a two-package tree is out of proportion.
- **No directory listings, ever.** A directory is a 404, not an index page.
- **No defence against running the server from the wrong directory beyond
  deriving `ROOT` from `import.meta.url`**, which removes the likeliest version
  of that mistake but not all of them.

## Assumptions & Open Questions

- **A-D1** — `ROOT` is derived from `import.meta.url`, not `process.cwd()`.
- **A-D2** — The allowlist is two literal rules — the exact path `index.html`,
  or a path under `src/` — combined with an extension check for `.html` or
  `.js`. Deriving it from the filesystem would let a new top-level directory
  become servable by accident, which is the failure the requirement exists to
  prevent.
- **A-D3** — `sessionId` in `ViewMetrics` is generated once at startup by
  `read-viewport.js` and is opaque; nothing in U1 reads it, and it exists for
  later Units to correlate a run.

No open questions.

## Sources

- `../nfr-requirements/security-requirements.md` — NFR1.1 to NFR8.1 and SUP1
  to SUP6, including the nine-step path algorithm this design implements.
- `../nfr-requirements/tech-stack-decisions.md` — the no-build-step constraint
  and the note that the server is U1's largest piece of code.
- `../../../inception/contract-design/contract-summary.md` — C1, whose layout
  this design extends with `server/`, and C10, whose `ViewMetrics` shape
  `view-metrics.js` must produce.
- `../../../inception/refined-mockups/mockups.md` — the viewport-to-scale table
  the scale arithmetic implements.
- `aidlc/spaces/default/memory/team.md` — the affirmed code style this design
  applies.
- `[review]` The architecture reviewer's advisory pass on this document's first
  draft, which found that `/` was refused outright, that directories and
  missing files had no answer, that the 500-on-unmapped-extension rested on a
  false premise, that `fs.realpath` does not canonicalise case or short names
  on Windows, that `startsWith('..')` rejects a legitimate `..foo.js`, that the
  test cases were counted into the wrong modules, and that a Pages project site
  needs relative URLs.
