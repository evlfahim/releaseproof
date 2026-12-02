import { describe, it, expect } from 'vitest';
import { buildShipNote, renderMarkdown } from './shipnote.ts';
import type { ProofInput } from './types.ts';

const base: ProofInput = {
  repo: 'example/repo',
  since: 'v0.1.0',
  commits: [{ sha: 'abc', shortSha: 'abc', message: 'feat: x', author: 'Ada', date: '2026-11-28T10:00:00Z', files: ['a.ts'] }],
  pullRequests: [{ number: 1, title: 'Add x', state: 'merged', commits: ['abc'] }],
  testRuns: [{ suite: 'unit', status: 'passed', total: 10, passed: 10, failed: 0, skipped: 0, flaky: 0, results: [] }],
  screenshots: [],
  lastKnownGood: 'v0.1.0',
  lastTag: 'v0.1.0',
};

describe('buildShipNote', () => {
  it('builds a ship note with decision and whyShip', () => {
    const note = buildShipNote(base);
    expect(note.decision).toBe('ship');
    expect(note.whyShip.length).toBeGreaterThan(0);
    expect(note.summary).toContain('1 commit');
  });
});

describe('renderMarkdown', () => {
  it('renders all sections', () => {
    const md = renderMarkdown(buildShipNote(base));
    expect(md).toContain('# Ship Note');
    expect(md).toContain('## Summary');
    expect(md).toContain('## Why ship');
    expect(md).toContain('## Risk register');
    expect(md).toContain('## Rollback plan');
    expect(md).toContain('## Evidence');
    expect(md).toContain('## Unknowns');
  });
});

describe('risk threshold', () => {
  it('filters risks below threshold', () => {
    const note = buildShipNote({ repo: 'r', commits: [], pullRequests: [], testRuns: [], screenshots: [] }, 'v', { riskThreshold: 50 });
    expect(note.risks.every(r => r.score >= 50)).toBe(true);
  });
});
