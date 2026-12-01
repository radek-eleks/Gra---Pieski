# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

- The first playable slice is: the countdown runs, the thrower machine launches the stick, the player steers the dog with the keyboard, carries it home, and the visible score increases by exactly 1 — with no hazards, no timer, no menu, no sound and the plainest pixels. This replaces the earlier recorded slice in which the player threw the stick with the mouse, which described the game before it was re-framed so that a machine throws and the player is the dog. (learned 2026-11-29) <!-- cid:261128-pieski-fetch-game:user-stories:6fc6dafc1c81f2b5595d14c93f7940d88c526489a85b86f85d04eb714f56480d -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER push directly to `main`, and never force-push or delete it. (affirmed 2026-11-28)

- NEVER squash-merge a Construction branch into `main` without an approved pull request. (affirmed 2026-11-28)

- NEVER add a backend, server-side component or database to Pieski. (affirmed 2026-11-28)

- NEVER add user accounts, sign-in or any form of authentication. (affirmed 2026-11-28)

- NEVER build for mobile devices or touch input in v1. (affirmed 2026-11-28)

- NEVER include multiplayer, online leaderboards, multiple levels, saved progress or sound polish in v1. (affirmed 2026-11-28)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS land every change on `main` through a pull request that the repository owner has approved, including every AI-DLC Construction branch. (affirmed 2026-11-28)

- ALWAYS run lint and the test suite in CI on every pull request and on every push to `main`, and treat a failing check as blocking the merge. (affirmed 2026-11-28)

- ALWAYS write the test for a behaviour before the code that implements it. (affirmed 2026-11-28)

- ALWAYS keep the stack publishable as plain static files, so the game can be served by GitHub Pages later without rewriting it. (affirmed 2026-11-28)

- ALWAYS ship Pieski as a static site that runs either by opening its entry page directly in a desktop browser or by serving the project folder with one local command, with no build or hosting step that requires a server. (affirmed 2026-11-28)

- ALWAYS keep the game playable in current desktop Chrome, Edge and Firefox. (affirmed 2026-11-28)

- ALWAYS drive every gameplay action with keyboard and mouse input only. (affirmed 2026-11-28)

- ALWAYS use tooling, libraries and hosting that cost nothing; a dependency that requires a paid plan is not an option. (affirmed 2026-11-28)

- ALWAYS commit the game code and its tests to this repository. (affirmed 2026-11-28)

- ALWAYS ask the person before assuming an answer to anything unclear in the requirements. (affirmed 2026-11-28)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- Never settle a number that shapes the product — a resolution, a window or field size, a timing or a cadence — as a silent assumption. Put it to the person as a choice, with the constraint that actually drives it stated, and record their answer. Assumptions remain fine for mechanical details with no meaningful alternative. (learned 2026-11-29) <!-- cid:261128-pieski-fetch-game:refined-mockups:cc091c1f4aaea026de92586626ac5c44f8f8f8554aa3fd2535365ebcfa849f16 -->
