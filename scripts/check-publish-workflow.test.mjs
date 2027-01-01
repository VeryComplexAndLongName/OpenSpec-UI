import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm, cp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { parse, stringify } from 'yaml';
import { checkPublishWorkflow, checkOtherWorkflows, checkReleaseTrigger } from './check-publish-workflow.mjs';

const GOOD = await readFile(new URL('../.circleci/config.yml', import.meta.url), 'utf8');
test('publication-only CircleCI configuration passes', () => assert.deepEqual(checkPublishWorkflow(GOOD), []));
test('the actual Circle command exports canonical probe values before starting Node', () => {
  const command = parse(GOOD).jobs['npm-publication'].steps[2].run.command;
  for (const value of ['true', 'false']) {
    const script = 'timeout() { shift; "$@"; }\nnode() { printf "%s" "$PUBLICATION_PROBE"; }\n'
      + command.replaceAll('<< pipeline.parameters.publication-probe >>', value);
    assert.equal(execFileSync(process.env.OPENSPEC_TEST_BASH || 'bash', ['-c', script],
      { encoding: 'utf8', env: { ...process.env, PUBLICATION_PROBE: value === 'true' ? '1' : '0' }, timeout: 5000 }), value);
  }
});
for (const [name, mutate] of [
  ['non-main context', (w) => { w.workflows['npm-publication'].when = 'true'; }],
  ['foreign context', (w) => { w.workflows['npm-publication'].jobs[0]['npm-publication'].context = 'other'; }],
  ['concurrent channel writers', (w) => { delete w.workflows['npm-publication'].jobs[0]['npm-publication']['serial-group']; }],
  ['extra publisher', (w) => { w.jobs.extra = w.jobs['npm-publication']; }],
  ['missing explicit probe mode', (w) => { w.jobs['npm-publication'].steps[2].run.command = w.jobs['npm-publication'].steps[2].run.command.replace("export PUBLICATION_PROBE='<< pipeline.parameters.publication-probe >>'", ''); }],
  ['rebuild', (w) => { w.jobs['npm-publication'].steps.push({ run: 'npm ci && npm run build' }); }],
  ['direct publication', (w) => { w.jobs['npm-publication'].steps.push({ run: 'npm publish' }); }],
  ['permanent credential', (w) => { w.jobs['npm-publication'].environment = { NPM_TOKEN: 'placeholder' }; }],
]) test(`refuses ${name}`, () => { const data = parse(GOOD); mutate(data); assert.ok(checkPublishWorkflow(stringify(data)).length); });

test('checked preparation follows successful main Quality and reconciles every two hours', async () => {
  const source = await readFile(new URL('../.gitea/workflows/release.yml', import.meta.url), 'utf8');
  assert.deepEqual(checkReleaseTrigger(source), []);
  for (const change of [
    (w) => { w.on.schedule[0].cron = '*/15 * * * *'; },
    (w) => { w.on.schedule[0].cron = '0 * * * *'; },
    (w) => { delete w.jobs.prepare.needs; },
    (w) => { w.jobs.prepare.if = w.jobs.prepare.if.replace("needs.reconcile.outputs.prepare == 'true'", 'true'); },
    (w) => { w.jobs.reconcile.permissions.contents = 'write'; },
    (w) => { w.jobs.reconcile.steps.at(-1).run = 'node scripts/mirror-tested-release.mjs'; },
    (w) => { w.jobs.reconcile.steps.at(-1).env.RELEASE_SIGNING_PRIVATE_KEY = 'fixture'; },
    (w) => { w.on.workflow_run.branches = ['main', 'feature']; },
    (w) => { w.on.workflow_run.workflows = ['Other']; },
    (w) => { w.on.workflow_run.types = ['requested']; },
    (w) => { delete w.on.workflow_dispatch; },
    (w) => { w.jobs.prepare.if = w.jobs.prepare.if.replace("== 'push'", "== 'pull_request'"); },
    (w) => { w.jobs.prepare.if = w.jobs.prepare.if.replace("== 'success'", "== 'failure'"); },
    (w) => { w.concurrency['cancel-in-progress'] = true; },
  ]) {
    const workflow = parse(source);
    change(workflow);
    assert.ok(checkReleaseTrigger(stringify(workflow)).length);
  }
});

test('retired GitHub jobs and a second Gitea registry writer are refused', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'publication-policy-'));
  try {
    await mkdir(path.join(directory, '.github/workflows'), { recursive: true });
    await mkdir(path.join(directory, '.gitea/workflows'), { recursive: true });
    await mkdir(path.join(directory, 'deploy/publication'), { recursive: true });
    await cp(new URL('../deploy/publication/marketplace.service', import.meta.url), path.join(directory, 'deploy/publication/marketplace.service'));
    assert.deepEqual(await checkOtherWorkflows(directory), []);
    await writeFile(path.join(directory, '.github/workflows/publish.yml'), 'on: workflow_dispatch');
    await writeFile(path.join(directory, '.gitea/workflows/bypass.yml'), 'run: npm publish');
    assert.equal((await checkOtherWorkflows(directory)).length, 2);
    const release = await readFile(new URL('../.gitea/workflows/release.yml', import.meta.url), 'utf8');
    await writeFile(path.join(directory, '.gitea/workflows/release.yml'), release + '\nenv:\n  GITHUB_APP_PRIVATE_KEY: fixture\n');
    assert.equal((await checkOtherWorkflows(directory)).length, 3);
  } finally { await rm(directory, { recursive: true }); }
});
