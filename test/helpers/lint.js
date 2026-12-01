// Shared fixture for the repository guard tests: lints a source snippet against
// the REAL eslint.config.js through ESLint's Linter API, so a test fails if the
// config stops carrying a rule rather than passing against a copy of it.
//
// Virtual filenames are forward-slash paths relative to the repository root,
// and the Linter is given that root as cwd explicitly, so the result does not
// depend on where node --test was started.

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Linter } from 'eslint';

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);

export async function loadRealConfig() {
  const configUrl = pathToFileURL(path.join(REPO_ROOT, 'eslint.config.js'));
  const mod = await import(configUrl.href);
  return mod.default;
}

// Returns the ESLint messages for `code` as if it lived at `virtualPath`.
export async function lintSnippet(code, virtualPath) {
  const config = await loadRealConfig();
  const linter = new Linter({ cwd: REPO_ROOT });
  return linter.verify(code, config, { filename: virtualPath });
}

// The rule ids that fired, in the order ESLint reported them. A fatal parse
// error appears as the id `null`, which a test can then see rather than miss.
export async function ruleIdsFor(code, virtualPath) {
  const messages = await lintSnippet(code, virtualPath);
  return messages.map((m) => m.ruleId);
}
