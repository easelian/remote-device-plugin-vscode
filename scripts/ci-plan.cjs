const { execFileSync } = require('node:child_process');
const { appendFileSync } = require('node:fs');
const { isDeepStrictEqual } = require('node:util');

const all = ['ubuntu-latest', 'macos-latest', 'windows-latest'];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const manifest = (ref, path) => JSON.parse(git('show', ref + ':' + path));

function versionOnly(path, before, after) {
  function normalized(value) {
    const copy = structuredClone(value);
    delete copy.version;
    if (path === 'package-lock.json') {
      delete copy.packages[''].version;
    }
    return copy;
  }
  return isDeepStrictEqual(normalized(before), normalized(after));
}

function platforms(base, revision, repo) {
  if (!base) {
    return all;
  }
  const files = repo.diff(base, revision);
  for (const path of files) {
    if (/^(README|CONTRIBUTING|CHANGELOG)\.md$|^(docs|skills)\/.+\.md$/.test(path)) {
      continue;
    }
    if (
      ['package.json', 'package-lock.json', 'plugin.json'].includes(path) &&
      versionOnly(path, repo.manifest(base, path), repo.manifest(revision, path))
    ) {
      continue;
    }
    console.log('Full platform checks required by', path);
    return all;
  }
  return ['ubuntu-latest'];
}

function diff(base, revision) {
  return git('diff', '--name-only', '-z', '--no-renames', base, revision, '--')
    .split('\0')
    .filter(Boolean);
}

function releases() {
  const tags = execFileSync(
    'gh',
    [
      'api',
      '--paginate',
      'repos/' + process.env.GITHUB_REPOSITORY + '/releases?per_page=100',
      '--jq',
      '.[] | select(.draft == false) | .tag_name',
    ],
    { encoding: 'utf8' },
  );
  return tags.split(/\r?\n/).filter((tag) => /^v\d+\.\d+\.\d+$/.test(tag));
}

function resolve(ref) {
  return git('rev-parse', '--verify', '--quiet', ref + '^{commit}');
}

const repository = {
  diff,
  manifest,
  releases,
  resolve,
  hasTag: (name) => Boolean(git('tag', '--list', name)),
  checkAncestor: (base, revision) => git('merge-base', '--is-ancestor', base, revision),
};

function plan({ event, ref, before, head, created }, repo = repository) {
  const version = repo.manifest(head, 'package.json').version;
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error('Expected a numeric extension version');
  }
  let base;
  if (!created && before && !/^0+$/.test(before)) {
    try {
      base = repo.resolve(before);
    } catch {
      console.log('Push baseline unavailable. Running all checks without automatic publication.');
    }
  }
  const manual = event === 'workflow_dispatch';
  const bumped =
    event === 'push' && base && repo.manifest(base, 'package.json').version !== version;
  let revision = head;
  let mode = 'none';
  if (ref === 'refs/heads/main' && (manual || bumped)) {
    const tag = 'v' + version;
    const published = repo.releases();
    const existing = published.includes(tag);
    if (manual || !existing) {
      mode = existing ? 'download' : 'build';
      if (existing || repo.hasTag(tag)) {
        revision = repo.resolve('refs/tags/' + tag);
        if (repo.manifest(revision, 'package.json').version !== version) {
          throw new Error('Release tag and extension version disagree');
        }
      }
      // A version-only push may follow runtime changes in earlier pushes.
      const previous = published.find((name) => name !== tag);
      base = undefined;
      if (previous) {
        try {
          const commit = repo.resolve('refs/tags/' + previous);
          repo.checkAncestor(commit, revision);
          base = commit;
        } catch {
          console.log('No usable previous release. Running all platform checks.');
        }
      }
    }
  }
  return { version, revision, mode, os: platforms(base, revision, repo) };
}

if (require.main === module) {
  const result = plan({
    event: process.env.GITHUB_EVENT_NAME,
    ref: process.env.GITHUB_REF,
    before: process.env.BEFORE,
    head: process.env.GITHUB_SHA,
    created: process.env.CREATED === 'true',
  });
  console.log(result);
  for (const [key, value] of Object.entries(result)) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      key + '=' + (Array.isArray(value) ? JSON.stringify(value) : value) + '\n',
    );
  }
}

module.exports = { plan };
