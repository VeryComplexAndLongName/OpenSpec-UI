import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, verify } from 'node:crypto';
import test from 'node:test';
import { assetIdentity, reconcileAsset, zipEntries, mergeManifests, tagAt, alreadyPrepared, mergeReleaseHistory, scheduledPreparation } from './mirror-tested-release.mjs';
import { mirrorGit, bytes, githubToken, json } from './publication-transport.mjs';
import { signReceipt, signRuntime, RUNTIME_FILES } from './publication-receipt.mjs';

const commit = 'a'.repeat(40);
const checked = { id: 1, head_sha: commit, head_branch: 'main', event: 'push', path: 'quality.yml@refs/heads/main',
  status: 'completed', conclusion: 'success' };
const release = { ...checked, id: 2, event: 'workflow_run', path: 'release.yml@refs/heads/main' };
const timer = { ...release, id: 3, event: 'schedule', status: 'in_progress', conclusion: null };

function history(runs, conclusion = 'success') {
  return async (route) => {
    if (route === '/branches/main') return { commit: { id: commit } };
    if (route === `/actions/runs?head_sha=${commit}&limit=50`) return { workflow_runs: [timer, ...runs] };
    assert.equal(route, '/actions/runs/2/jobs');
    return { jobs: [{ name: 'prepare', conclusion }] };
  };
}

test('only missed checks for the exact successful main push reach scheduled preparation', async () => {
  const check = (runs, result) => scheduledPreparation(commit, '3', history(runs, result));
  assert.equal(await check([checked]), true);
  assert.equal(await check([checked, { ...release, head_sha: 'b'.repeat(40) }]), true);
  assert.equal(await check([checked, release], 'skipped'), true);
  assert.equal(await check([checked, { ...release, event: 'schedule' }], 'skipped'), true);
  for (const change of [{ event: 'pull_request' }, { event: 'workflow_dispatch' }, { conclusion: 'failure' },
    { status: 'in_progress' }, { head_branch: 'feature' }]) {
    assert.equal(await check([{ ...checked, ...change }]), false);
  }
  for (const status of ['queued', 'waiting', 'in_progress']) {
    assert.equal(await check([checked, { ...release, status }]), false);
  }
  for (const result of ['success', 'failure', 'cancelled']) {
    assert.equal(await check([checked, release], result), false);
  }
  assert.equal(await check([checked, { ...release, event: 'schedule' }]), false);
});

test('scheduled preparation stops on a stale commit, incomplete history or API failure', async () => {
  assert.equal(await scheduledPreparation('b'.repeat(40), '3', history([checked])), false);
  await assert.rejects(scheduledPreparation(commit, '3', history(Array(49).fill(checked))), /Incomplete/);
  await assert.rejects(scheduledPreparation(commit, '3', async () => { throw new Error('Unavailable'); }), /Unavailable/);
  await assert.rejects(scheduledPreparation(commit, '', history([checked])), /identity/);
});

test('release identities fix package, stable version, source and public destination', () => {
  const item = assetIdentity('npm', '1.2.3', 'a'.repeat(40));
  assert.equal(item.filename, 'openspec-ui-cli-1.2.3.tgz');
  assert.equal(item.artifact_url, 'https://github.com/VeryComplexAndLongName/OpenSpec-UI/releases/download/openspec-ui-cli@1.2.3/openspec-ui-cli-1.2.3.tgz');
  for (const args of [['evil', '1.2.3', item.commit], ['npm', '1.2.3-beta', item.commit], ['npm', '1.2.3', 'main']]) assert.throws(() => assetIdentity(...args));
});

test('successful token revocation accepts an empty HTTP 204 response', async (context) => {
  context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.github.com/installation/token');
    assert.equal(options.method, 'DELETE');
    return new Response(null, { status: 204 });
  });
  assert.deepEqual(await json('https://api.github.com/installation/token', { token: 'fixture', method: 'DELETE' }), {});
});

test('single-line mirror credentials mint a valid JWT and only one repository grant', async () => {
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const env = { GITHUB_APP_ID: '123', GITHUB_APP_PRIVATE_KEY_BASE64:
    Buffer.from(keys.privateKey.export({ type: 'pkcs8', format: 'pem' })).toString('base64') };
  const calls = [];
  const call = async (url, options) => {
    calls.push(url);
    const [header, claims, signature] = options.token.split('.');
    assert.ok(verify('RSA-SHA256', Buffer.from(`${header}.${claims}`), keys.publicKey, Buffer.from(signature, 'base64url')));
    assert.equal(JSON.parse(Buffer.from(claims, 'base64url')).iss, '123');
    if (url.endsWith('/installation')) return { id: 456 };
    assert.deepEqual(JSON.parse(options.body), { repositories: ['OpenSpec-UI'], permissions: { contents: 'write' } });
    return { token: 'fixture-installation-token', permissions: { contents: 'write' } };
  };
  assert.equal(await githubToken('OpenSpec-UI', { env, call }), 'fixture-installation-token');
  assert.equal(calls.length, 2);
  await assert.rejects(githubToken('OpenSpec-UI', { env: { ...env, GITHUB_APP_PRIVATE_KEY_BASE64: 'invalid' }, call }));
  assert.equal(calls.length, 2);
});

test('existing immutable asset must match both filename and actual bytes', () => {
  const data = Buffer.from('approved');
  const expected = { filename: 'cli-1.2.3.tgz', sha256: createHash('sha256').update(data).digest('hex') };
  reconcileAsset({ name: expected.filename }, expected, data);
  assert.throws(() => reconcileAsset({ name: 'other.tgz' }, expected, data));
  assert.throws(() => reconcileAsset({ name: expected.filename }, expected, Buffer.from('repacked')));
});

test('existing lightweight and annotated tags must resolve to the exact approved commit', async () => {
  const commit = 'a'.repeat(40);
  for (const object of [{ type: 'commit', sha: commit }, { type: 'tag', sha: 'b'.repeat(40) }]) {
    await tagAt(async (route) => ({ object: route.includes('/git/tags/') ? { type: 'commit', sha: commit } : object }), 'tag', commit);
  }
  await assert.rejects(tagAt(async () => ({ object: { type: 'commit', sha: 'b'.repeat(40) } }), 'tag', commit), /differs/u);
  let write;
  await tagAt(async (route, options) => { if (options?.method === 'POST') write = options.body; return null; }, 'tag', commit);
  assert.deepEqual(write, { ref: 'refs/tags/tag', sha: commit });
});

test('CI archive reader refuses traversal, nested files, duplicate entries and excessive members', () => {
  assert.deepEqual(zipEntries('cli.tgz\nreleases-base.json\n'), ['cli.tgz', 'releases-base.json']);
  for (const entries of ['../file', '/tmp/file', 'nested/file', 'file\nfile', '', '..', Array(9).fill('file').map((v, i) => v + i).join('\n')]) assert.throws(() => zipEntries(entries));
});

test('mirror uses only a normal allowlisted push and never exposes credential in arguments', async () => {
  let called;
  mirrorGit('OpenSpec-UI', 'a'.repeat(40), 'fake-token', 'main', (command, args, options) => { called = { command, args, options }; });
  assert.equal(called.command, 'git');
  assert.deepEqual(called.args, ['push', 'https://github.com/VeryComplexAndLongName/OpenSpec-UI.git', `${'a'.repeat(40)}:refs/heads/main`]);
  assert.ok(!JSON.stringify(called.args).includes('fake-token'));
  assert.throws(() => mirrorGit('Foreign', 'a'.repeat(40), 'fake-token'));
  assert.throws(() => mirrorGit('OpenSpec-UI', 'a'.repeat(40), 'fake-token', 'other'));
  await assert.rejects(bytes('https://attacker.invalid/file', { token: 'fake-token' }), /destination/u);
});

test('release manifest keeps historical dates, links and unsigned old versions out of the queue', () => {
  const keys = generateKeyPairSync('ed25519');
  const product = { id: 'ci-cli', version: '1.2.3', links: {}, artifacts: [], changes: [{ kind: 'minor', summary: 'Authored note.' }] };
  const base = { schema_version: 1, products: [product] };
  const old = { ...product, version: '1.2.2', released_at: '2026-01-01', links: { release: 'historical' } };
  const previous = { schema_version: 1, products: [old] };
  const item = { ...assetIdentity('npm', '1.2.3', 'a'.repeat(40)), sha256: 'b'.repeat(64), released_at: '2026-02-01', size_bytes: 5 };
  item.receipt = signReceipt(item, { id: 12, head_sha: item.commit, event: 'push', conclusion: 'success', workflow: 'quality.yml' }, keys.privateKey.export({ type: 'pkcs8', format: 'pem' }));
  assert.deepEqual(mergeManifests(base, previous, [], []).releases.products, [old]);
  const result = mergeManifests(base, previous, [item], [], keys.publicKey);
  assert.equal(result.releases.products[0].changes[0].summary, 'Authored note.');
  assert.equal(result.releases.products[0].artifacts[0].sha256, item.sha256);
  const unchanged = mergeManifests(base, result.releases, [], [item], keys.publicKey);
  assert.deepEqual(unchanged.releases.products, result.releases.products);
  assert.equal(unchanged.publications.publications.length, 1);
  assert.throws(() => mergeManifests(base, previous, [{ ...item, sha256: 'c'.repeat(64) }], [], keys.publicKey));
});

test('a verified producer checkpoint prevents scheduled self-downloads and still refuses mirror drift', () => {
  const keys = generateKeyPairSync('ed25519');
  const commit = 'a'.repeat(40);
  const quality = { id: 12, head_sha: commit, event: 'push', conclusion: 'success', workflow: 'quality.yml' };
  const worker = signRuntime(commit, quality, Object.fromEntries(RUNTIME_FILES.map((name) => [name, 'b'.repeat(64)])), keys.privateKey.export({ type: 'pkcs8', format: 'pem' }));
  const document = { schema_version: 1, repository: 'VeryComplexAndLongName/OpenSpec-UI', producer_commit: commit, worker_source: worker, publications: [] };
  assert.equal(alreadyPrepared(document, commit, commit, keys.publicKey), true);
  assert.equal(alreadyPrepared(document, commit, 'c'.repeat(40), keys.publicKey), false);
  assert.equal(alreadyPrepared(null, commit, commit, keys.publicKey), false);
  assert.throws(() => alreadyPrepared({ ...document, worker_source: null }, commit, commit, keys.publicKey));
});


test('release history retains intermediate versions across an outage and repeated generation', () => {
  const product = (version, date = '2026-11-24T00:00:00Z') => ({ id: 'ci-cli', public: true, version, released_at: date });
  const prior = { schema_version: 1, repository: 'VeryComplexAndLongName/OpenSpec-UI', products: [product('1.0.0')] };
  const before = { products: [product('1.1.0')] };
  const now = { products: [product('1.2.0'), { ...product('9.0.0'), public: false }] };
  const history = mergeReleaseHistory(prior, before, now);
  assert.deepEqual(history.products.map((p) => p.version), ['1.0.0', '1.1.0', '1.2.0']);
  assert.deepEqual(mergeReleaseHistory(history, now, now), history);
  const refreshed = mergeReleaseHistory(history, before, { products: [product('1.0.0', '2026-11-25T00:00:00Z')] });
  assert.equal(refreshed.products[0].released_at, '2026-11-24T00:00:00Z');
  assert.throws(() => mergeReleaseHistory({ ...prior, repository: 'other' }, before, now));
});

test('candidate overflow fails before silently evicting undiscovered work', () => {
  const base = { schema_version: 1, products: [] };
  assert.throws(() => mergeManifests(base, base, [], Array(1001).fill({})), /refusing to discard/u);
});


test('discovery retains more than one hundred signed pending candidates', () => {
  const keys = generateKeyPairSync('ed25519');
  const pem = keys.privateKey.export({ type: 'pkcs8', format: 'pem' });
  const candidates = Array.from({ length: 101 }, (_, index) => {
    const item = { ...assetIdentity('npm', `1.0.${index}`, 'a'.repeat(40)), sha256: 'b'.repeat(64) };
    item.receipt = signReceipt(item, { id: 12, head_sha: item.commit, event: 'push', conclusion: 'success', workflow: 'quality.yml' }, pem);
    return item;
  });
  const base = { schema_version: 1, products: [] };
  const result = mergeManifests(base, base, [], candidates, keys.publicKey);
  assert.equal(result.publications.publications.length, 101);
  assert.deepEqual(result.publications.publications, candidates);
});
