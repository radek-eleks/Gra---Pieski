# U2 First fetch — Infrastructure Specification

**U2 adds no infrastructure.** Not a row, not a service, not a resource.

`../../u1-foundations/infrastructure-design/infrastructure-specification.md`
established the position with a reason on every row: no compute model, no
networking topology, no storage, no environments, no database, cache, queue,
search, CDN, DNS or load balancer. U2 changes none of those reasons, so this
document does not restate the tables — it records what U2 was checked against
and found not to need.

## Why a game Unit still adds nothing

U2 is the first Unit with actual gameplay, which is the point at which a
project of this shape usually acquires something: a score server, a session
store, an analytics endpoint. U2 acquires none, and each absence traces to a
rule rather than to an oversight:

| What a fetch game might have wanted | Why U2 does not have it |
|---|---|
| Somewhere to store the score | NFR5 forbids storage of any kind. The score lives in the world and dies with the tab |
| A leaderboard | On the `Won't Have` list, and it would need a backend, which a project rule forbids |
| Telemetry on how players do | NFR5 forbids any network request after load. `ViewMetrics.sessionId` exists but never leaves the browser |
| A CDN for sprites or audio | Constraint C5 forbids image and audio files entirely — sprites are arrays in code, sound is synthesised |
| A random-number service | ADR-006's seeded generator is eight lines in `src/rng.js` |

## The one new thing, and it is not infrastructure

U2 introduces a **benchmark** — the first check whose result depends on the
machine running it. That is a CI concern and is specified in
`cicd-pipeline.md`; it provisions nothing, needs no runner beyond the two the
matrix already uses, and leaves nothing behind when the job ends.

## Deployment

Unchanged: there is none. No environment exists, `team.md` records that running
the game means opening its entry page or serving the folder with one local
command, and the only promotion event in the project is a merge into `main`.

U2 does make the thing being not-deployed more interesting — it is now a
playable game rather than a blank canvas — but that changes nothing about the
mechanics. The static files that would be served are the same two entries,
`index.html` and `src/`, that U1's allowlist already defined.

## Shared Infrastructure

Still not applicable. There is no infrastructure to share. What the Units share
is source-level — contracts C1 to C12 — and U2's amendments to C2, C4, C5 and
C11 are recorded in its own design documents, not here.

## What would change this

Unchanged from U1: publishing to GitHub Pages would add a hosting row, and any
of online leaderboards, saved progress or accounts would bring most of this
document to life. All are forbidden by project rule or on the `Won't Have`
list, and U2 introduces nothing that moves toward them.

## Sources

- `../../u1-foundations/infrastructure-design/infrastructure-specification.md`
  — the position this Unit inherits, with its reasons.
- `../nfr-requirements/security-requirements.md` — NFR5.3 to NFR5.6, the
  preservation requirements that keep it true.
- `../functional-design/functional-spec.md` — what U2 actually builds.
- `aidlc/spaces/default/memory/project.md` — the prohibitions on a backend,
  accounts, storage and paid dependencies.
- `../../../inception/user-stories/stories.md` — the `Won't Have` list.
