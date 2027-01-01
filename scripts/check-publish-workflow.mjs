// Keep application CI, artifact preparation and registry executors separate.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PUBLISH_WORKFLOW = '.circleci/config.yml';
const executable = (source) => source.split(/\r?\n/u).filter((line) => !line.trim().startsWith('#')).join('\n');

export function checkPublishWorkflow(source) {
  const problems = [];
  let workflow;
  try { workflow = parse(source); } catch { return ['invalid publisher YAML']; }
  if (Object.keys(workflow.jobs ?? {}).join(',') !== 'npm-publication') problems.push('CircleCI runs only the npm publication worker');
  const run = workflow.workflows?.['npm-publication'];
  if (run?.when !== 'pipeline.git.branch == "main"' || run?.jobs?.length !== 1
      || run.jobs[0]?.['npm-publication']?.context !== 'npm-publication') problems.push('Exact main and approved context are required');
  if (run?.jobs?.[0]?.['npm-publication']?.['serial-group'] !== '<< pipeline.project.slug >>/npm-publication') problems.push('Serialize the npm channel across push and scheduled pipelines');
  const job = workflow.jobs?.['npm-publication'];
  if (!job?.docker?.[0]?.image?.startsWith('node:24.21.0-bookworm@sha256:') || job.resource_class !== 'small') problems.push('Pin the hosted runtime and bounded executor');
  const commands = (job?.steps ?? []).filter((one) => one.run).map((one) => one.run.command ?? one.run).join('\n');
  if (!commands.includes('npm@12.1.0') || !commands.includes('timeout 300 node scripts/publication-worker.mjs npm')) problems.push('Use the pinned client and Homepage queue worker');
  if (!commands.includes("export PUBLICATION_PROBE='<< pipeline.parameters.publication-probe >>'")) problems.push('Export the probe parameter as a canonical shell string');
  if (/npm ci|npm run build|vsce |npm publish|changeset publish|--provenance=true/u.test(commands)) problems.push('Publisher must not rebuild or bypass the queue');
  if (/VSCE_PAT|NPM_TOKEN|NODE_AUTH_TOKEN|GITHUB_TOKEN|GITHUB_APP_PRIVATE_KEY|MAINTENANCE_TOKEN/u.test(executable(source))) problems.push('No persistent registry or mirror credentials in CircleCI');
  return problems;
}

export function checkReleaseTrigger(source) {
  const workflow = parse(source);
  const trigger = workflow.on;
  const event = trigger?.workflow_run;
  const problems = [];
  if (Object.keys(trigger ?? {}).sort().join() !== 'schedule,workflow_dispatch,workflow_run'
      || event?.workflows?.join() !== 'Quality' || event.types?.join() !== 'completed'
      || event.branches?.join() !== 'main' || trigger.schedule?.length !== 1
      || trigger.schedule[0].cron !== '0 */2 * * *') {
    problems.push('Release preparation requires completed main Quality, two-hour recovery and manual dispatch');
  }
  const { reconcile, prepare } = workflow.jobs ?? {};
  const history = reconcile?.steps?.find((step) => step.id === 'history');
  if (reconcile?.if !== "github.ref == 'refs/heads/main' && github.event_name == 'schedule'"
      || reconcile['runs-on'] !== 'ci-short' || reconcile.permissions?.contents !== 'read'
      || reconcile.permissions?.actions !== 'read' || reconcile.outputs?.prepare !== '${{ steps.history.outputs.prepare }}'
      || history?.run !== 'timeout 90 node scripts/mirror-tested-release.mjs --check-schedule'
      || history.env?.SCHEDULE_SHA !== '${{ github.sha }}' || history.env?.SCHEDULE_RUN !== '${{ github.run_id }}'
      || /MIRROR_APP_PRIVATE_KEY|RELEASE_SIGNING_PRIVATE_KEY/u.test(JSON.stringify(reconcile))) {
    problems.push('Scheduled reconciliation requires a read-only history check without producer secrets');
  }
  const guard = "always() && github.ref == 'refs/heads/main' && (github.event_name == 'workflow_dispatch' || "
    + "(github.event_name == 'workflow_run' && github.event.workflow_run.event == 'push' && github.event.workflow_run.conclusion == 'success') || "
    + "(github.event_name == 'schedule' && needs.reconcile.result == 'success' && needs.reconcile.outputs.prepare == 'true'))";
  if (prepare?.needs !== 'reconcile' || prepare.if !== guard || prepare['runs-on'] !== 'openspec-ci') {
    problems.push('Only manual dispatch, successful push Quality or an eligible scheduled check may prepare releases');
  }
  if (workflow.concurrency?.group !== 'checked-release-producer' || workflow.concurrency['cancel-in-progress'] !== false) {
    problems.push('Serialize release preparation without interrupting an active producer');
  }
  return problems;
}

export async function checkOtherWorkflows(directory = root) {
  const problems = [];
  let legacy = [];
  try { legacy = await readdir(path.join(directory, '.github/workflows')); } catch { /* Retired. */ }
  for (const file of legacy.filter((one) => /\.ya?ml$/u.test(one))) problems.push(`GitHub Actions must be retired: ${file}`);
  const workflows = path.join(directory, '.gitea/workflows');
  for (const file of await readdir(workflows)) {
    if (!/\.ya?ml$/u.test(file)) continue;
    const source = executable(await readFile(path.join(workflows, file), 'utf8'));
    if (file === 'release.yml') problems.push(...checkReleaseTrigger(source));
    if (/VSCE_PAT|NPM_TOKEN|NODE_AUTH_TOKEN|npm publish|vsce publish|changeset publish/u.test(source)) problems.push(`${file}: Gitea prepares artifacts, never registry writes`);
    if (file !== 'release.yml' && /MIRROR_APP_PRIVATE_KEY|RELEASE_SIGNING_PRIVATE_KEY/u.test(source)) problems.push(`${file}: production producer keys belong only to checked release preparation`);
    if (!['version.yml', 'dependencies.yml'].includes(file) && /MAINTENANCE_TOKEN/u.test(source)) problems.push(`${file}: maintenance credentials belong only to reviewed proposal jobs`);
    if (file === 'release.yml' && /^\s*(?:GITHUB_APP_PRIVATE_KEY|RELEASE_SIGNING_PRIVATE_KEY):/mu.test(source)) problems.push('Use single-line encoded producer keys; multiline environment logging can disclose PEM');
  }
  const service = await readFile(path.join(directory, 'deploy/publication/marketplace.service'), 'utf8');
  for (const boundary of ['User=openspec-publisher', 'ProtectSystem=strict', 'NoNewPrivileges=yes',
    'OPENSPEC_MARKETPLACE_CERTIFICATE=/etc/openspec-publisher/marketplace-publisher.pem', 'publication-worker.mjs marketplace']) {
    if (!service.includes(boundary)) problems.push(`Marketplace worker lacks ${boundary}`);
  }
  return problems;
}

export async function checkAll(directory = root) {
  try {
    return [...checkPublishWorkflow(await readFile(path.join(directory, PUBLISH_WORKFLOW), 'utf8')), ...await checkOtherWorkflows(directory)];
  } catch (error) { return [`Publication configuration is missing or unreadable: ${error.code || error.name}`]; }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = await checkAll();
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
  else console.log('Independent publication policy passed.');
}
