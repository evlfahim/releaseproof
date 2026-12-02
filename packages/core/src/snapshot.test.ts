import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildShipNote, renderMarkdown, renderHtml, renderProofJson } from './index.ts';
import type { ProofInput } from './types.ts';

const here = dirname(fileURLToPath(import.meta.url));
const goldenDir = join(here, '..', 'fixtures', 'golden');

const goldenInput: ProofInput = {
  repo: 'example/releaseproof',
  since: 'v0.1.0',
  commits: [
    { sha: 'abc123def456', shortSha: 'abc123d', message: 'feat: add ship note generator', author: 'Ada', date: '2026-11-28T10:00:00Z', files: ['packages/core/src/index.ts', 'packages/cli/src/cli.ts'], prNumber: 12, prUrl: 'https://example.com/pr/12' },
    { sha: 'def456abc123', shortSha: 'def456a', message: 'fix: handle empty test run', author: 'Grace', date: '2026-11-29T09:30:00Z', files: ['packages/core/src/types.ts'], prNumber: 13 },
  ],
  pullRequests: [
    { number: 12, title: 'Add ship note generator', url: 'https://example.com/pr/12', state: 'merged', author: 'Ada', mergedAt: '2026-11-28T11:00:00Z', labels: ['feature'], commits: ['abc123def456'] },
    { number: 13, title: 'Handle empty test run', state: 'merged', author: 'Grace', mergedAt: '2026-11-29T10:00:00Z', commits: ['def456abc123'] },
  ],
  testRuns: [
    { suite: 'unit', status: 'passed', startedAt: '2026-11-29T12:00:00Z', finishedAt: '2026-11-29T12:01:00Z', total: 42, passed: 40, failed: 0, skipped: 1, flaky: 1, results: [{ name: 'risk scoring', status: 'flaky', durationMs: 120, retries: 1 }, { name: 'markdown output', status: 'passed', durationMs: 80 }] },
  ],
  screenshots: [
    { id: 'home', path: 'fixtures/shots/does-not-exist.png', caption: 'Home page renders ship note', takenAt: '2026-11-29T12:05:00Z', diffStatus: 'none' },
  ],
  migrations: ['0001_init'],
  featureFlags: ['new-ship-note'],
  lastKnownGood: 'v0.1.0',
  lastTag: 'v0.1.0',
};

const FIXED_DATE = '2026-12-02T00:00:00.000Z';

function goldenNote() {
  return buildShipNote(goldenInput, 'v0.2.0', { generatedAt: FIXED_DATE });
}

describe('snapshot: golden ship note', () => {
  it('matches golden markdown', () => {
    const md = renderMarkdown(goldenNote());
    expect(md).toMatchSnapshot();
    expect(md).toBe(readFileSync(join(goldenDir, 'ship-note.md'), 'utf8'));
  });

  it('matches golden HTML', () => {
    const html = renderHtml(goldenNote());
    expect(html).toMatchSnapshot();
    expect(html).toBe(readFileSync(join(goldenDir, 'ship-note.html'), 'utf8'));
  });

  it('matches golden proof.json', () => {
    const json = renderProofJson(goldenNote());
    expect(json).toMatchSnapshot();
    expect(json).toBe(readFileSync(join(goldenDir, 'proof.json'), 'utf8'));
  });
});
