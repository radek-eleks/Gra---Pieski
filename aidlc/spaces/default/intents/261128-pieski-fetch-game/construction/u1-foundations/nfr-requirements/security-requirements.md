# U1 Foundations — Security Requirements

## What the attack surface actually is

Almost nothing, and it is worth being precise about why rather than producing a
checklist of controls for threats that do not exist.

Pieski has no backend, no accounts, no authentication, no authorization, no
sessions, no database, no cookies, no personal data, no payments and no
repository secrets. NFR5 requires that the running game makes no network
request beyond loading its own files and writes nothing to disk or browser
storage. There is no hosted service to attack, no data to exfiltrate and no
identity to impersonate. Every one of those is a project rule, not an accident,
so none can appear later without a rule being changed.

Two real surfaces remain.

**Code this project pulls in from elsewhere.** The shipped game has zero
dependencies, but U1 installs ESLint and Prettier for development and runs
third-party GitHub Actions in CI. Both execute with access to the developer's
machine or the repository. The repository is public, which does not make it a
more attractive target but does mean its workflow configuration is visible.

**The local static server U1 writes.** It reads files from disk and returns
them over HTTP. Two things make this more than a formality. First, it serves
the *project folder*, which contains `.git`, `.github` and the whole `aidlc/`
record — so "serve the folder" means serving the repository's history and
configuration, not just the game. Second, **binding to `127.0.0.1` does not
make it unreachable from the internet**: a page the developer visits can use
DNS rebinding to point a hostname at `127.0.0.1` and read whatever the server
returns. Loopback is not an authorization boundary, and the requirements below
treat it as one of several controls rather than the control.

The developer's platform is Windows (`win32`), which decides several of the
path rules below: `\` is a path separator, drive letters and UNC prefixes
exist, the filesystem is case-insensitive, and alternate data streams are real.

## Requirements

Each inherits its inception NFR ID with a sub-number.

### NFR1 — Browsers

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.1 | The entry page and its ES module loader work in current desktop Chrome, Edge and Firefox. | By hand, in all three, recorded in the pull request. |

### NFR4 — How it runs

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.1 | `node server.js` serves the game and prints the literal address it is listening on, in the form `http://127.0.0.1:<port>` — never `localhost`, which can resolve elsewhere. | A plain-Node test spawns it, parses the printed address and fetches `/`. |
| NFR4.2 | There is no build step and no bundler. What the browser loads from `src/` is what is committed. | A test asserts `package.json` has no `build` script and no bundler, transpiler or test-browser package (`webpack`, `vite`, `rollup`, `esbuild`, `babel`, `typescript`, `jsdom`, `puppeteer`, `playwright`) in either dependency map. |
| NFR4.3 | Running the game needs no package install. `dependencies` is empty; ESLint and Prettier are `devDependencies`. | A test asserts `dependencies` is absent or `{}`. |
| NFR4.4 | The server binds to `127.0.0.1` only. The port is 8080 by default, overridable by the `PORT` environment variable; on `EADDRINUSE` it exits non-zero with a message naming the port rather than silently moving. | The test runs it with `PORT=0` for an ephemeral port, and asserts the listening address family and host are `127.0.0.1`. A second test occupies a port and asserts the non-zero exit and the message. |
| NFR4.5 | Path resolution refuses everything outside the allowlist. The algorithm is specified below and is not left to implementation taste. | A table-driven test over the refusal cases listed below, each asserting the stated status and that no file content is returned. |
| NFR4.6 | Only `GET` and `HEAD` are served. `HEAD` returns the same headers as `GET` with no body. Any other method returns 405 with an `Allow: GET, HEAD` header. | Asserted per method in the server test. |
| NFR4.7 | The `Host` header must be `127.0.0.1:<port>` or `localhost:<port>` for the port in use. Anything else returns 403 without reading any file. This is what stops DNS rebinding. | A test sends `Host: evil.example.com` and asserts 403 and no body. |
| NFR4.8 | `.html` is served as `text/html; charset=utf-8` and `.js` as `text/javascript; charset=utf-8`. Every response carries `X-Content-Type-Options: nosniff`. No other extension is servable, because the allowlist admits none. | A test fetches a `src/` module and asserts the exact header. |

NFR4.8 is not only a security requirement. All three target browsers refuse an
ES module served with a non-JavaScript MIME type, so getting it wrong does not
weaken the game — it stops the game loading at all.

#### NFR4.5 — the path algorithm

A naive server that joins the request path onto a root directory serves the
developer's entire disk to anything that can reach the loopback interface. The
following steps are the requirement; a test case exists for each refusal.

1. Strip the query and fragment. Reject an absolute-form target
   (`http://…`) or one beginning `//` with **400**. These are UNC and
   absolute-URL vectors.
2. Percent-decode **exactly once**, inside a `try`. A `URIError` from malformed
   encoding returns **400** rather than crashing the process. Decoding twice
   re-admits `%252e%252e`.
3. Reject a decoded path containing a NUL byte with **400**. `fs` throws on
   these.
4. Reject a decoded path containing `\` with **400**. On Windows `path.join`
   treats it as a separator, so `%5c..%5c` escapes a check written for `/`.
5. Reject a decoded path containing `:` with **400**. This removes drive
   letters (`C:`) and alternate data streams (`index.html::$DATA`) in one rule.
6. Resolve with `path.resolve(root, '.' + decoded)`, never string
   concatenation.
7. Check containment with `path.relative(root, target)`: it must be non-empty,
   must not start with `..`, and must not be absolute. **`startsWith(root)` is
   explicitly forbidden** — it accepts a sibling directory such as
   `Pieski-evil`.
8. Call `fs.realpath` on the root and on the target. When the target does not
   exist, resolve its nearest existing ancestor instead. Re-run step 7 against
   the real paths, comparing case-insensitively because the filesystem is. This
   is what catches a symlink or junction that points outside.
9. **Allowlist.** The real target must be `index.html` or lie inside `src/`.
   Anything else returns **403**, including `.git`, `.github`, `aidlc/`,
   `node_modules`, `package.json` and the server's own source.

Step 9 is the one that matters most, and it inverts the usual framing: the
server does not serve the project folder minus some exclusions, it serves two
things and refuses everything else. Without it, `/.git/config` and the entire
`aidlc/` record are a fetch away for any page that gets past NFR4.7. There is
nothing else the game needs — constraint C5 forbids image and audio files, so
`index.html` and `src/` is the whole of it.

**Refusal cases the test must cover**: `/../package.json`,
`/%2e%2e/package.json`, `/%252e%252e/package.json`, `/..%5cpackage.json`,
`/%00index.html`, `/C:/Windows/win.ini`, `//attacker/share`,
`http://127.0.0.1/index.html` as an absolute-form target, `/index.html::$DATA`,
`/.git/config`, `/aidlc/spaces/default/memory/project.md`, `/package.json`,
`/server.js`, `/%` (malformed encoding), and a request whose path resolves
inside `src/` only by case difference.

A symlink escaping the root is the one case that **cannot** be tested
unconditionally: creating a symlink on Windows needs elevation or Developer
Mode. The test creates a directory junction instead, and skips with a stated
reason if that also fails. It must not silently pass.

### NFR5 — No network and no storage

| ID | Requirement | How it is checked |
|---|---|---|
| NFR5.1 | No file served to the browser — `index.html` or anything in `src/` — references an external origin. No CDN script, no Google Fonts, no analytics, no remotely fetched favicon, and no `import` from a URL. | A test greps every served file for `http://`, `https://` and `//` in an import specifier, and fails on any match. |
| NFR5.2 | No file served to the browser uses `fetch`, `XMLHttpRequest`, `WebSocket`, `navigator.sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB` or `document.cookie`. | The same test greps for those identifiers. An ESLint `no-restricted-globals` rule enforces it at lint time too. |

These cover `src/`, not only the entry page. That matters: an empty
`dependencies` map says nothing about a `fetch` written by hand, and NFR5 is a
statement about the running game rather than about its dependency tree.

### NFR6 — Testability

| ID | Requirement | How it is checked |
|---|---|---|
| NFR6.1 | The test command runs in a plain Node process with no browser, no headless runtime and no DOM shim. | The NFR4.2 package check covers `jsdom`, `puppeteer` and `playwright`; CI additionally runs the suite on a clean runner with no browser installed. |
| NFR6.2 | The scale arithmetic of contract C10 is a pure function of viewport, device pixel ratio and the floor, taking no DOM reference. | Driven by every row of the viewport-to-scale table in the mockups. |

### NFR7 — Cost

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.1 | Every tool is free at this project's usage: Node and its built-in test runner, ESLint, Prettier, GitHub Actions and Dependabot, all free on a public repository. | Inspection. |
| NFR7.2 | No dependency requiring a paid plan may be added, in this Unit or any later one. | Standing project rule. |

### NFR8 — Publishable

| ID | Requirement | How it is checked |
|---|---|---|
| NFR8.1 | The served tree is plain static files with no server-side execution. `node server.js` is a local convenience, not a runtime requirement, and `index.html` plus `src/` could be served by GitHub Pages unchanged. | Inspection; nothing in `src/` or `index.html` depends on the server. |

### Supply chain — no inception parent

These have no NFR to inherit from, and that is itself worth recording: **the
inception requirement set contains no security NFR at all.** A reasonable
omission — the game has no security surface — but it means the dependency
surface was never written down. These originate at this stage, from the owner's
answers to Q1 and Q2.

| ID | Requirement | Origin | How it is checked |
|---|---|---|---|
| SUP1 | `package-lock.json` is committed, and CI installs with `npm ci` so the lockfile is authoritative rather than advisory. | This stage | A test asserts the lockfile exists; `ci.yml` is asserted to use `npm ci` and not `npm install`. |
| SUP2 | Dependabot is configured for both the `npm` and `github-actions` ecosystems in `.github/dependabot.yml`. | Owner, Q1 | A test parses `dependabot.yml` and asserts both ecosystems are present. |
| SUP3 | Third-party GitHub Actions are referenced by major version tag (`actions/checkout@v4`). | Owner, Q2 | A test greps `ci.yml` for `uses:` lines and asserts each carries an `@`-ref. |
| SUP4 | The shipped game has **zero** runtime dependencies, and no later Unit may add one. Every package in this repository is a `devDependency`. | This stage | Same test as NFR4.3. |
| SUP5 | The CI workflow declares `permissions: contents: read` **at workflow level**, so a job added later cannot inherit a broader repository default. It triggers on `pull_request`, never `pull_request_target`. | This stage | A test parses `ci.yml` and asserts both. |
| SUP6 | `npm ci` runs with `ignore-scripts=true`, set in a committed `.npmrc`, so a compromised package in the ESLint or Prettier tree cannot execute code at install time. | This stage | A test asserts `.npmrc` contains the setting. |

SUP5's `pull_request_target` clause is the sharp one. On a public repository
that takes fork pull requests, `pull_request_target` runs the workflow with a
writable token in the context of the base repository while checking out
untrusted code. It is the standard way CI on a public repository gets
compromised, and the requirement is that it never appears.

SUP6 trades a small risk for a smaller one: `ignore-scripts` can break a package
that genuinely needs a postinstall step. Neither ESLint nor Prettier does. If a
future tool does, the failure is loud at install time rather than silent, and
the setting is one line to revisit.

**One item is not a requirement but an owner action.** Dependabot *security*
updates and vulnerability alerts are repository settings in GitHub's UI;
`dependabot.yml` only configures version updates. Committing the file does not
turn the security half on. The owner must enable it once, under Settings →
Code security.

## The two trade-offs the owner accepted

**Dependabot means more pull requests.** Each needs review and merge under the
one-reviewer practice, and they arrive unprompted. The owner chose it over
manual tracking because a published vulnerability otherwise sits unapplied until
someone notices. The cost is real and recurring.

**Tag pinning is a moving pointer.** `actions/checkout@v4` means what runs can
change without this repository changing, and a retagged or compromised release
reaches CI automatically. Pinning by commit SHA would remove that.

What bounds the exposure is worth stating accurately rather than optimistically.
A read-only token on an already-public repository means a compromised action
cannot write to `main` and has little to read that is not already public. It can
still run arbitrary code on the runner and tamper with the npm cache within that
job — SUP6 limits what that reaches, but does not reduce it to nothing. And
because Dependabot is what proposes the new tag, the single reviewer approving
that pull request is the real control, exactly as it is for a workflow edited in
the same pull request as the code.

## Threats considered and dismissed

| Threat | Why it does not apply |
|---|---|
| Credential theft, session hijacking, privilege escalation | No accounts, no sessions, no privileges |
| SQL injection, data exfiltration from storage, data loss | No database, no persistence of any kind |
| Cross-site scripting | No user-supplied content, no server-rendered markup, nothing dynamic in the page |
| Cross-site request forgery | No state-changing request exists |
| Repository secrets leakage | No repository secrets exist. `GITHUB_TOKEN` does exist in CI, which is why SUP5 constrains it to read-only at workflow level |
| Denial of service against users | No hosted service. The local server has no availability requirement; if it stops, the developer restarts it |
| Malicious push to `main` via CI | `main` is protected and the workflow token is read-only (SUP5) |

Two threats are **not** dismissed, and are controlled instead:

- **DNS rebinding against the local server** — a page the developer visits
  rebinds a hostname to `127.0.0.1` and reads whatever the server returns.
  Controlled by NFR4.7 (`Host` validation) and bounded by NFR4.5 step 9
  (allowlist), so even a successful rebind reaches only `index.html` and `src/`,
  which are public anyway.
- **A compromised development dependency or Action** — controlled by SUP1,
  SUP5 and SUP6, reduced but not eliminated, and named in the trade-offs above.

## Assumptions & Open Questions

- **A-N1** — The server binds to `127.0.0.1` rather than every interface.
  Nothing asks for access from another device, and mobile is out of scope.
  Treated as one control among several rather than as a boundary, per NFR4.7.
- **A-N2** — `.github/dependabot.yml` covers both ecosystems on a weekly
  schedule. The cadence is a mechanical detail with no meaningful alternative at
  this scale.
- **A-N3** — The default port is 8080. Arbitrary, overridable by `PORT`, and
  the printed address is the authority either way.

No open questions. Nothing here is waiting on a decision; the one outstanding
item is the owner enabling Dependabot security updates in repository settings,
which is an action rather than a question.

## Sources

- `../../../inception/requirements-analysis/requirements.md` — NFR1, NFR2,
  NFR4, NFR5, NFR6, NFR7, NFR8, and constraints C4 and C5.
- `../../../inception/contract-design/contract-summary.md` — contract C1 (the
  four commands, the CI workflow, the layout) and C10 (the scale arithmetic).
- `../../../inception/units-generation/unit-of-work.md` — what U1 builds.
- `aidlc/spaces/default/memory/project.md` — the prohibitions on a backend,
  accounts and paid dependencies, and the mandated CI rule.
- The owner's answers at this stage: a lockfile plus Dependabot; Actions pinned
  by major version tag.
- `[review]` The architecture reviewer's advisory pass on this document's first
  draft, which found the incomplete path algorithm, the unguarded DNS-rebinding
  vector, the missing `Content-Type` requirement, the served `.git` and `aidlc/`
  trees, the SUP rows with no checks, and three overclaims.
