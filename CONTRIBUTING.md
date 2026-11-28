# Contributing

`main` is protected. Nothing is committed to it directly; every change arrives through a pull request (PR) that the owner approves and merges.

## Workflow

1. Update: `git checkout main && git pull`
2. Branch: `git checkout -b <type>/<short-description>`
   - Types: `feat`, `fix`, `docs`, `refactor`, `chore`
   - Example: `feat/dog-movement`
3. Commit small, focused changes with clear messages.
4. Push: `git push -u origin <branch>`
5. Open a PR into `main` and fill in the template.
6. Review the diff. The owner approves and merges (squash merge preferred).
7. The branch is deleted automatically after merge.

## Rules

- One concern per PR; keep PRs small.
- No direct pushes to `main`, no force pushes, no deleting `main`.
- Every PR states what changed, why, and how it was tested.
