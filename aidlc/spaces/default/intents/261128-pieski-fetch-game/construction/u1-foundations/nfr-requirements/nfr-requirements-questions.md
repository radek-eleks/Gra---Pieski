# NFR Requirements — U1 Foundations — Questions

**Mode:** guided

U1 is a `packaging` Unit, so this stage produces only `security-requirements.md`
and `tech-stack-decisions.md`. Performance, scalability, reliability and
observability documents are not produced for a Unit that builds no service, and
nothing is invented to fill them.

Most of the security surface a framework asks about does not exist here, and
these are settled rather than asked:

- **No authentication, no authorization, no accounts, no sessions.** Forbidden
  by project rule, so there is no identity model to design.
- **No data protection, no encryption at rest or in transit, no PII.** NFR5
  says the game writes nothing to disk or browser storage and makes no network
  request beyond its own files. There is nothing to protect.
- **No compliance regime.** No personal data, no payments, no regulated domain.
- **No secrets anywhere.** Nothing in this project needs an API key, a token or
  a credential, so there is no secrets-management question and nothing for CI
  to hold.
- **The server binds to `127.0.0.1` only.** Mobile and touch are out of scope
  and nothing asks for access from another device, so there is no reason to
  listen on every interface and expose the project folder to the local network.
  Recorded as an assumption rather than a question because the alternative has
  no stated use.

What is left is the one real attack surface this project has: **the code it
pulls in from elsewhere.** The game itself has no dependencies, but U1 installs
ESLint and Prettier, and the CI workflow runs third-party actions. This
repository is public, which makes both worth deciding deliberately.

---

## Q1. [architect] How are the npm development dependencies pinned?

ESLint and Prettier are the only packages this project installs, and only for
development — the game runs with no install at all (NFR4). They still bring in
a large transitive tree that executes on your machine and in CI.

A. **Lockfile, exact versions, manual updates.** `package-lock.json` committed,
   every direct dependency pinned to an exact version with no caret. The build
   is reproducible and nothing changes until someone changes it. The cost: a
   published security fix sits unapplied until you notice it.
B. **Lockfile, caret ranges, manual updates.** npm's default. The lockfile still
   pins the resolved tree, so installs are reproducible, but a fresh
   `npm install` after deleting the lockfile can pick up newer minors.
C. **Lockfile plus Dependabot.** Either pinning style, with GitHub's Dependabot
   opening a pull request when a dependency has a known vulnerability or a new
   version. Free on a public repository. The cost: pull requests you did not
   ask for, each needing your approval under the one-reviewer rule.
X. Other (please specify)

[Answer]: C. Lockfile plus Dependabot

## Q2. [architect] How are the GitHub Actions pinned in the CI workflow?

The workflow runs third-party actions — at minimum `actions/checkout` and
`actions/setup-node`. Whatever they reference executes with access to the
repository.

A. **By major version tag** — `actions/checkout@v4`. Readable, and patch and
   minor fixes arrive automatically. A tag is a moving pointer, so what runs can
   change without the workflow file changing. This is what most repositories do.
B. **By full commit SHA** — `actions/checkout@8f4b7f8...`, with the version in a
   trailing comment. Immutable: exactly the reviewed code runs, and a
   compromised or retagged release cannot reach you. The cost is manual bumps,
   which Dependabot can automate if Q1 chose C.
X. Other (please specify)

[Answer]: A. By major version tag
