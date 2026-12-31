import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

export function requireResults(results, { event, head = '' }) {
  const version = event === 'pull_request' && head === 'changeset-release/main';
  const expected = ['dependency-audit', version ? 'version-pr' : 'quality'];
  if (!version) expected.push('extension-integration', 'browser-e2e');
  if (event === 'pull_request') {
    expected.push('dependency-review', 'changeset');
    if (!version) expected.push('openspec-validate');
  }
  for (const job of expected) {
    if (results[job] !== 'success') throw new Error(`Required Gitea job ${job}: ${results[job] ?? 'missing'}`);
  }
}

export function checkWorkflow(source) {
  const YAML = createRequire(import.meta.url)('yaml');
  const workflow = YAML.parse(source);
  const jobs = workflow.jobs ?? {};
  const required = ['quality', 'dependency-audit', 'dependency-review', 'changeset',
    'openspec-validate', 'extension-integration', 'browser-e2e', 'version-pr'];
  const runners = {
    'dependency-audit': 'ci-short',
    changeset: 'ci-short',
    quality: 'openspec-checks',
    'dependency-review': 'openspec-checks',
    'extension-integration': 'openspec-checks',
    'browser-e2e': 'openspec-checks',
    'openspec-validate': 'openspec-checks',
    'ci-ready': 'openspec-checks',
  };
  for (const id of [...required, 'ci-ready']) {
    const runner = runners[id] ?? 'openspec-ci';
    if (!jobs[id]) throw new Error(`Missing internal quality job ${id}`);
    if (jobs[id]['runs-on'] !== runner) throw new Error(`Internal quality job ${id} must use ${runner}`);
    if (id !== 'ci-ready' && !jobs['ci-ready']?.needs?.includes(id)) throw new Error(`Aggregate gate omits ${id}`);
  }
  for (const [id, memory] of [['browser-e2e', '4g'], ['extension-integration', '5g']]) {
    const { image, options } = jobs[id].container ?? {};
    if (image !== 'mcr.microsoft.com/playwright:v1.65.1-noble'
        || options !== `--ipc=host --cpus=2 --memory=${memory} --memory-swap=${memory}`) {
      throw new Error(`Internal quality job ${id} requires the provisioned Playwright image and resource limits`);
    }
  }
  if (jobs['ci-ready'].if !== '${{ always() }}') throw new Error('Aggregate gate must always run');
  for (const [id, memory] of [['openspec-validate', '3g'], ['ci-ready', '1g']]) {
    const { image, options } = jobs[id].container ?? {};
    if (image !== jobs.quality.container?.image || !image
        || options !== `--cpus=1 --memory=${memory} --memory-swap=${memory}`) {
      throw new Error(`Internal quality job ${id} requires the shared image and resource limits`);
    }
  }
  if (jobs['dependency-audit'].if) throw new Error('Independent audit must also run on main');
  if (/secrets\./u.test(source)) throw new Error('Quality may not receive production secrets');
  if (workflow.env?.NODE_VERSION !== '24.21.0' || workflow.env?.NPM_VERSION !== '10.9.0') {
    throw new Error('Pinned runtime required');
  }
}

export function checkRunner(source) {
  const config = createRequire(import.meta.url)('yaml').parse(source);
  const labels = config.runner?.labels ?? [];
  const dedicated = labels.find((label) => label.startsWith('openspec-ci:docker://'));
  if (!dedicated || !labels.includes(dedicated.replace('openspec-ci:', 'openspec-checks:'))) {
    throw new Error('Both Workbench labels must use the same runner image');
  }
  if (config.runner?.capacity !== 1 || config.runner?.insecure !== false
      || config.container?.privileged !== false || config.container?.docker_host !== '-'
      || !Array.isArray(config.container?.valid_volumes) || config.container.valid_volumes.length
      || !config.container.options?.includes('--memory=6g')
      || !config.container.options?.includes('--cgroup-parent=user.slice')
      || !config.container.options?.includes('--cpus=2')) {
    throw new Error('OpenSpec CI runner must bound jobs without privileged host mounts');
  }
  if (config.cache?.enabled !== true || config.cache.host !== '192.168.137.34'
      || config.cache.port !== 8095 || config.cache.dir !== '/data/cache/artifacts') {
    throw new Error('Cache must use the private authenticated runner endpoint');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === 'results') {
      const results = Object.fromEntries(Object.entries(JSON.parse(process.env.CI_RESULTS)).map(([id, job]) => [id, job.result]));
      requireResults(results, { event: process.env.CI_EVENT, head: process.env.CI_HEAD });
    } else {
      checkWorkflow(readFileSync('.gitea/workflows/quality.yml', 'utf8'));
      checkRunner(readFileSync('.gitea/runner/config.yaml', 'utf8'));
    }
    console.log('Gitea quality policy passed.');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
