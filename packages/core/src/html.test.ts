import { describe, it, expect } from 'vitest';
import { buildShipNote } from './shipnote.ts';
import { renderHtml, renderProofJson } from './html.ts';
import type { ProofInput } from './types.ts';

const input: ProofInput = {
  repo: 'demo', since: 'v0.1.0',
  commits: [{ sha: 'abc123', shortSha: 'abc123', message: 'feat: x', author: 'a', date: '2026-01-01', files: ['src/a.ts'] }],
  pullRequests: [{ number: 1, title: 'Add x', state: 'merged', commits: ['abc123'] }],
  testRuns: [{ suite: 'unit', status: 'passed', total: 5, passed: 5, failed: 0, skipped: 0, flaky: 0, results: [] }],
  screenshots: [{ id: 's1', path: 's1.png', caption: 'Home page', diffStatus: 'none' }],
  lastTag: 'v0.1.0', lastKnownGood: 'v0.1.0',
};

describe('renderHtml', () => {
  it('produces a printable one-pager with all sections', () => {
    const html = renderHtml(buildShipNote(input));
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Ship Note');
    expect(html).toContain('Why ship');
    expect(html).toContain('Risk register');
    expect(html).toContain('Rollback plan');
    expect(html).toContain('Evidence');
    expect(html).toContain('Unknowns');
    expect(html).toContain('Home page');
  });
  it('escapes HTML in user content', () => {
    const html = renderHtml(buildShipNote({ ...input, commits: [{ ...input.commits[0], message: '<script>alert(1)</script>' }] }));
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});

describe('renderProofJson', () => {
  it('round-trips the ship note', () => {
    const note = buildShipNote(input);
    const parsed = JSON.parse(renderProofJson(note));
    expect(parsed.version).toBe(note.version);
    expect(parsed.decision).toBe(note.decision);
    expect(parsed.evidence.commits).toHaveLength(1);
  });
});
