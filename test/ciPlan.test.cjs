const { test } = require('node:test');
const assert = require('node:assert/strict');
const { plan } = require('../scripts/ci-plan.cjs');

const push = { event: 'push', ref: 'refs/heads/main', before: 'before', head: 'head' };
const linux = ['ubuntu-latest'];
const full = [...linux, 'macos-latest', 'windows-latest'];

function fixture(files, overrides = {}) {
  return {
    diff: () => files,
    manifest: () => ({ version: '0.1.7' }),
    resolve: (ref) => ref,
    releases: () => assert.fail('ordinary CI should not access releases'),
    ...overrides,
  };
}

function bump(overrides = {}) {
  return fixture(['package.json', 'plugin.json', 'package-lock.json', 'CHANGELOG.md'], {
    manifest: (ref, path) => {
      const version = ref === 'head' ? '0.1.8' : '0.1.7';
      return path === 'package-lock.json'
        ? { version, packages: { '': { version } } }
        : { version };
    },
    releases: () => ['v0.1.7'],
    hasTag: () => false,
    checkAncestor: () => {},
    ...overrides,
  });
}

test('only known documentation and skill files take the Linux path', () => {
  const docs = [
    'README.md',
    'CONTRIBUTING.md',
    'CHANGELOG.md',
    'docs/guide.md',
    'skills/rdh/references/files.md',
  ];
  assert.deepEqual(plan(push, fixture(docs)).os, linux);
  for (const file of [
    'src/auth.ts',
    'scripts/bundle.cjs',
    '.github/workflows/ci.yml',
    'skills/rdh/code.js',
    'test/lock.cjs',
    'unknown',
  ]) {
    assert.deepEqual(plan(push, fixture([...docs, file])).os, full);
  }
});

test('release checks cover the whole version even when the last push only bumped versions', () => {
  assert.deepEqual(plan(push, bump()), {
    version: '0.1.8',
    revision: 'head',
    mode: 'build',
    os: linux,
  });
  const repo = bump({
    diff: (base, revision) => {
      assert.equal(base, 'refs/tags/v0.1.7');
      assert.equal(revision, 'head');
      return ['src/auth.ts', 'package.json'];
    },
  });
  assert.deepEqual(plan(push, repo).os, full);
});

test('manifest changes outside the root version fields require all platforms', () => {
  for (const file of ['package.json', 'plugin.json', 'package-lock.json']) {
    const repo = bump();
    const original = repo.manifest;
    repo.manifest = (ref, path) => {
      const data = original(ref, path);
      if (path === file && ref === 'head') {
        if (path === 'package-lock.json') {
          data.packages['node_modules/example'] = { version: '2.0.0' };
        } else {
          data.dependencies = { example: '2.0.0' };
        }
      }
      return data;
    };
    assert.deepEqual(plan(push, repo).os, full);
  }
});

test('only a version change on main or an explicit main dispatch can release', () => {
  assert.equal(plan(push, fixture(['package.json'])).mode, 'none');
  for (const change of [
    { event: 'pull_request' },
    { ref: 'refs/heads/topic' },
    { event: 'workflow_dispatch', ref: 'refs/heads/topic' },
    { created: true },
    { before: '0'.repeat(40) },
  ]) {
    assert.equal(plan({ ...push, ...change }, bump()).mode, 'none');
  }
  const published = bump({ releases: () => ['v0.1.8', 'v0.1.7'] });
  assert.equal(plan(push, published).mode, 'none');
});

test('manual retries test the tag, even if main advanced', () => {
  const manual = { ...push, event: 'workflow_dispatch', before: undefined };
  const repo = bump({
    manifest: (ref) => ({ version: ref === 'refs/tags/v0.1.7' ? '0.1.7' : '0.1.8' }),
    hasTag: () => true,
    diff: (base, revision) => {
      assert.equal(base, 'refs/tags/v0.1.7');
      assert.equal(revision, 'refs/tags/v0.1.8');
      return ['README.md'];
    },
  });
  assert.equal(plan(manual, repo).mode, 'build');
  repo.releases = () => ['v0.1.8', 'v0.1.7'];
  assert.equal(plan(manual, repo).mode, 'download');
  repo.manifest = (ref) => ({ version: ref === 'head' ? '0.1.8' : '0.1.7' });
  assert.throws(() => plan(manual, repo), /disagree/);
});

test('no baseline falls back to all platforms and release lookup failures stop the plan', () => {
  assert.deepEqual(plan({ ...push, created: true }, bump()).os, full);
  assert.deepEqual(plan(push, bump({ releases: () => [] })).os, full);
  assert.deepEqual(
    plan(
      push,
      bump({
        checkAncestor: () => {
          throw new Error('unrelated');
        },
      }),
    ).os,
    full,
  );
  assert.throws(
    () =>
      plan(
        push,
        bump({
          releases: () => {
            throw new Error('API unavailable');
          },
        }),
      ),
    /API unavailable/,
  );
});
