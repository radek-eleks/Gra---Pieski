# Discovered Rules — Draft

> Hard constraints only, taken from what you stated in the project request.
> Suggestions, defaults and anything still open live in `team-practices.md`,
> not here. On affirmation these are stamped into
> `aidlc/spaces/default/memory/project.md`, so the list is kept deliberately
> short.

## Mandated

- ALWAYS ship Pieski as a static site that runs either by opening its entry
  page directly in a desktop browser or by serving the project folder with one
  local command, with no build or hosting step that requires a server.
- ALWAYS keep the game playable in current desktop Chrome, Edge and Firefox.
- ALWAYS drive every gameplay action with keyboard and mouse input only.
- ALWAYS use tooling, libraries and hosting that cost nothing; a dependency
  that requires a paid plan is not an option.
- ALWAYS commit the game code and its tests to this repository.
- ALWAYS ask the person before assuming an answer to anything unclear in the
  requirements.

## Forbidden

- NEVER add a backend, server-side component or database to Pieski.
- NEVER add user accounts, sign-in or any form of authentication.
- NEVER build for mobile devices or touch input in v1.
- NEVER include multiplayer, online leaderboards, multiple levels, saved
  progress or sound polish in v1.
