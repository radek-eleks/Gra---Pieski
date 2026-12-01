import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The workflow is YAML, and Node has no YAML parser built in. These checks read
// the indentation structure line by line, which is enough for the shapes the
// pipeline document fixes. They are assertions on the real file, not a model of it.
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const read = (relative) =>
  fs.readFileSync(path.join(REPO_ROOT, relative), 'utf8');

const workflowText = read('.github/workflows/ci.yml');
const lines = workflowText.split('\n');
const dependabotText = read('.github/dependabot.yml');

const indentOf = (line) => line.length - line.trimStart().length;

// The lines under a header that matches headerRe: everything indented deeper
// than the header, up to the next line at the header's indentation or shallower.
function section(sectionLines, headerRe) {
  const i = sectionLines.findIndex((l) => headerRe.test(l));
  if (i === -1) return null;
  const base = indentOf(sectionLines[i]);
  const body = [];
  for (let j = i + 1; j < sectionLines.length; j++) {
    const l = sectionLines[j];
    if (l.trim() !== '' && indentOf(l) <= base) break;
    body.push(l);
  }
  return body;
}

const onBlock = section(lines, /^on:\s*$/);
const permissions = section(lines, /^permissions:\s*$/);
const concurrency = section(lines, /^concurrency:\s*$/);
const jobs = section(lines, /^jobs:\s*$/);
const testJob = jobs && section(jobs, /^ {2}test:\s*$/);
const strategy = testJob && section(testJob, /^ {4}strategy:\s*$/);
const matrix = strategy && section(strategy, /^ {6}matrix:\s*$/);

describe('the CI workflow is triggered on pull requests and pushes to main (C1, SUP5)', () => {
  it('runs on pull_request, never pull_request_target', () => {
    assert.ok(onBlock, 'no top-level on: block');
    assert.ok(onBlock.some((l) => /^ {2}pull_request:\s*$/.test(l)));
    assert.doesNotMatch(workflowText, /pull_request_target/);
  });

  it('runs on push to main', () => {
    assert.ok(onBlock.some((l) => /^ {2}push:\s*$/.test(l)));
    assert.match(workflowText, /branches:\s*\[\s*main\s*\]/);
  });
});

describe('the workflow grants only read access (SUP5)', () => {
  it('declares contents: read at workflow level and nothing else', () => {
    assert.ok(permissions, 'no top-level permissions: block');
    assert.deepEqual(
      permissions.map((l) => l.trim()).filter((l) => l !== ''),
      ['contents: read']
    );
  });
});

describe('the install step is reproducible (SUP1, SUP3)', () => {
  it('installs with npm ci and never npm install', () => {
    assert.match(workflowText, /run:\s*npm ci\b/);
    assert.doesNotMatch(workflowText, /\bnpm install\b/);
  });

  it('every uses: reference carries an @ ref', () => {
    const uses = lines.filter((l) => /^\s*-?\s*uses:/.test(l));
    assert.ok(uses.length > 0, 'no uses: lines found');
    for (const line of uses) {
      assert.match(
        line,
        /uses:\s*\S+@\S+/,
        `bare action reference: ${line.trim()}`
      );
    }
  });

  it('reads the Node major from package.json', () => {
    assert.match(workflowText, /node-version-file:\s*package\.json/);
  });
});

describe('the required-check job names are stable (CI pipeline)', () => {
  it('has exactly one job, named test', () => {
    const jobKeys = (jobs ?? []).filter((l) =>
      /^ {2}[A-Za-z0-9_-]+:\s*$/.test(l)
    );
    assert.deepEqual(
      jobKeys.map((l) => l.trim().replace(/:$/, '')),
      ['test']
    );
  });

  it('the test job sets no custom name, so checks are named test (os)', () => {
    assert.ok(testJob, 'no test job');
    assert.equal(
      testJob.some((l) => /^ {4}name:/.test(l)),
      false
    );
  });

  it('os is the sole matrix key, with Ubuntu and Windows', () => {
    assert.ok(matrix, 'no strategy.matrix block');
    const keys = matrix.filter((l) => /^ {8}[A-Za-z_-]+:/.test(l));
    assert.deepEqual(
      keys.map((l) => l.trim().replace(/:.*$/, '')),
      ['os']
    );
    assert.ok(
      matrix.some((l) =>
        /^ {8}os:\s*\[\s*ubuntu-latest\s*,\s*windows-latest\s*\]\s*$/.test(l)
      ),
      'matrix os is not [ubuntu-latest, windows-latest]'
    );
  });

  it('runs on the matrix os value', () => {
    assert.ok(
      testJob.some((l) => /runs-on:\s*\$\{\{\s*matrix\.os\s*\}\}/.test(l))
    );
  });
});

describe('the matrix does not cancel a platform when the other fails', () => {
  it('sets fail-fast: false', () => {
    assert.ok(strategy, 'no strategy block');
    assert.ok(strategy.some((l) => /^ {6}fail-fast:\s*false\s*$/.test(l)));
  });
});

describe('the job cannot hang for the default six hours', () => {
  it('sets timeout-minutes on the test job', () => {
    assert.ok(testJob.some((l) => /^ {4}timeout-minutes:\s*\d+\s*$/.test(l)));
  });
});

describe('concurrency cancels superseded runs but never on main', () => {
  it('cancels in progress only when the ref is not main', () => {
    assert.ok(concurrency, 'no top-level concurrency block');
    assert.ok(
      concurrency.some((l) =>
        /cancel-in-progress:\s*\$\{\{\s*github\.ref\s*!=\s*'refs\/heads\/main'\s*\}\}/.test(
          l
        )
      )
    );
  });
});

describe('the gate runs the format check, lint and tests in that order', () => {
  it('runs format:check, lint and test as steps', () => {
    const runs = lines
      .filter((l) => /^\s*-?\s*run:/.test(l))
      .map((l) => l.replace(/^.*run:\s*/, '').trim());
    const indexOf = (command) => runs.findIndex((r) => r === command);
    const format = indexOf('npm run format:check');
    const lint = indexOf('npm run lint');
    const test = indexOf('npm test');
    assert.ok(
      format !== -1 && lint !== -1 && test !== -1,
      `runs: ${runs.join(' | ')}`
    );
    assert.ok(format < lint && lint < test);
  });
});

describe('Dependabot covers both ecosystems weekly (SUP2)', () => {
  it('declares the npm ecosystem', () => {
    assert.match(dependabotText, /package-ecosystem:\s*["']?npm["']?/);
  });

  it('declares the github-actions ecosystem', () => {
    assert.match(
      dependabotText,
      /package-ecosystem:\s*["']?github-actions["']?/
    );
  });

  it('checks weekly', () => {
    assert.match(dependabotText, /interval:\s*["']?weekly["']?/);
  });
});
