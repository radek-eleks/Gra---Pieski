# U1 Foundations — Infrastructure Specification

Pieski has no infrastructure. This document says so precisely, because "none"
is a design decision that has to survive contact with a later reader who
assumes something must be missing.

The project is a static site with no backend, no accounts and no storage.
`team.md` records that there is no environment to deploy to in v1: running the
game means opening its entry page in a desktop browser, or serving the project
folder with one local command. The only promotion event in the whole project is
a merge into `main`.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | **None.** The game runs in the player's own browser. | No backend, no server-side execution. A project rule, not an omission. |
| Local run | A dependency-free Node static server, `node server.js`, on `127.0.0.1` | NFR4. It is a development convenience, not a runtime requirement — the same files could be served by anything. |
| Networking topology | **None.** No ingress, no egress, no VPC, no subnets. | NFR5: beyond loading its own files the game makes no network request. |
| Storage strategy | **None.** No disk, no browser storage, no saved progress. | NFR5 and a project rule. The game is stateless between loads by design. |
| Environments | **One, and it is the player's browser.** No dev, staging or production. | `team.md`. Inventing environments would be ceremony with nothing behind it. |
| IaC approach | **None.** There is no infrastructure to describe. | Nothing to provision means nothing to codify. |
| Resource sizing | **N/A** | Nothing is allocated. |
| Hosting (deferred) | Kept possible, not configured | NFR8: the stack stays plain static files so GitHub Pages remains an option. Publishing is out of scope for v1 and no Unit depends on it. |

**The only infrastructure U1 creates is a GitHub Actions workflow**, and that is
`cicd-pipeline.md`'s subject rather than this document's.

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| — | database | **None** | Forbidden by project rule. No persistence of any kind exists. |
| — | cache | **None** | Nothing to cache. The game loads a handful of small files once. |
| — | queue | **None** | No asynchronous work, no second process. |
| — | search | **None** | No corpus. |
| — | CDN | **None** | NFR5 forbids contacting any external origin, which rules out a CDN even for libraries. There are no libraries. |
| — | DNS | **None** | No hosted name. The local server is reached at `127.0.0.1`. |
| — | load balancer | **None** | One player, one browser, no server. |

Every row is "none", and each has a reason that is a project rule or a stated
requirement rather than a deferral. None of these becomes applicable in a later
Unit either: U2 through U5 add game behaviour to the same static page.

## Shared Infrastructure

Not applicable. The section is conditional on multiple Units sharing
infrastructure resources, and there are no infrastructure resources to share.

What the five Units *do* share is source-level: the `World` shape, the system
pass, the event outbox and the other shared shapes. Those are contracts C1 to
C12 in `../../../inception/contract-design/contract-summary.md`, not
infrastructure, and they are already specified there.

## What would change this

Stated so a later reader can tell whether this document is still true:

- **Publishing to GitHub Pages** would add a hosting row and a deployment
  trigger. It is deliberately out of scope for v1 and the stack is kept
  publishable so that choice stays open.
- **Online leaderboards, saved progress or accounts** would each require a
  backend and bring most of this document to life. All three are on the
  `Won't Have` list and forbidden by project rule.

Neither is planned. If either arrives, this document is where the gap shows.

## Sources

- `aidlc/spaces/default/memory/team.md` — the deployment stance: no environment
  to deploy to in v1, one promotion event, no release marking.
- `aidlc/spaces/default/memory/project.md` — the prohibitions on a backend,
  accounts and paid dependencies, and the static-files rule.
- `../nfr-requirements/security-requirements.md` — NFR4 (how it runs), NFR5 (no
  network, no storage), NFR8 (publishable).
- `../nfr-design/security-design.md` — the local server's design, which is the
  only server-shaped thing in the project.
- `../../../inception/contract-design/contract-summary.md` — the shared shapes
  that are source contracts rather than shared infrastructure.
