import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import {
  closeChangelog,
  giveVersion,
  moveLateLines,
  nextVersion,
} from '../../scripts/next-version.ts';

const log = (unreleased: string) => `# Changelog

## [Unreleased]
${unreleased}
## [1.4.2] - 2026-01-01

### Fixed

- An old fault.

[1.4.2]: https://example.com/compare/v1.4.1...v1.4.2
`;

test('something new counts up the middle number, a repair the last one', () => {
  expect(nextVersion('0.9.3', '### Added\n\n- A clock.')).toBe('0.10.0');
  expect(nextVersion('0.9.9', '### Fixed\n\n- A fault.')).toBe('0.9.10');
  expect(nextVersion('0.9.3', '')).toBe('0.9.4');
});

test('what was unreleased moves under the new version, and the links follow', () => {
  const { to, changelog } = closeChangelog(
    log('\n### Fixed\n\n- A new fault.\n'),
    '1.4.2',
    '2026-02-03',
  );
  expect(to).toBe('1.4.3');
  expect(changelog).toContain(
    '## [Unreleased]\n\n## [1.4.3] - 2026-02-03\n\n### Fixed\n\n- A new fault.\n\n## [1.4.2] - 2026-01-01\n',
  );
  expect(changelog).toContain(`
[1.4.3]: https://example.com/compare/v1.4.2...v1.4.3
[1.4.2]: https://example.com/compare/v1.4.1...v1.4.2
`);
});

test('a version without a line in the changelog still says something', () => {
  expect(closeChangelog(log(''), '1.4.2', '2026-02-03').changelog).toContain(
    '## [1.4.3] - 2026-02-03\n\n### Changed\n\n- Small changes inside.',
  );
});

test('a changelog without the heading for unreleased changes gets it back', () => {
  const without = log('').replace('## [Unreleased]\n\n', '').replace('## [Unreleased]\n', '');
  expect(closeChangelog(without, '1.4.2', '2026-02-03').changelog).toContain(
    '## [Unreleased]\n\n## [1.4.3] - 2026-02-03\n',
  );
});

test('lines that a merge put into a version that is out already go into the next one', () => {
  const merged = log('\n### Fixed\n\n- A new fault.\n').replace(
    '### Fixed\n\n- An old fault.\n',
    '### Added\n\n- A clock.\n\n### Fixed\n\n- An old fault.\n- A late fault.\n',
  );
  expect(moveLateLines(merged, log(''), '1.4.2')).toBe(
    log('\n### Fixed\n\n- A late fault.\n- A new fault.\n\n### Added\n\n- A clock.\n'),
  );
  expect(moveLateLines(log(''), log(''), '1.4.2')).toBe(log(''));
});

// This fails as soon as one of the files names the version in another way, before a release would.
test('the files of this repository can get their next version, twice in a row', () => {
  const root = mkdtempSync(join(tmpdir(), 'version-'));
  const here = join(import.meta.dirname, '../..');
  for (const file of [
    'CHANGELOG.md',
    'package.json',
    'package-lock.json',
    'compose.yaml',
    '.env.example',
    'docs/DEPLOY.md',
  ]) {
    cpSync(join(here, file), join(root, dirname(file), file.split('/').at(-1) as string), {
      recursive: true,
    });
  }
  const first = giveVersion(root, '2026-02-03');
  const second = giveVersion(root, '2026-02-04');
  const read = (file: string) => readFileSync(join(root, file), 'utf8');
  expect(JSON.parse(read('package.json')).version).toBe(second);
  expect(JSON.parse(read('package-lock.json')).packages[''].version).toBe(second);
  expect(read('CHANGELOG.md')).toContain(`## [Unreleased]\n\n## [${second}] - 2026-02-04\n`);
  expect(read('CHANGELOG.md')).toContain(`/compare/v${first}...v${second}\n`);
});
