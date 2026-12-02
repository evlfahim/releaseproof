import { describe, it, expect } from 'vitest';
import { scoreRisks, overallDecision, riskSummary } from './risk.ts';
import { buildRollbackPlan } from './rollback.ts';
import type { ProofInput } from './types.ts';

const base: ProofInput = {
  repo: '/tmp/repo',
  commits: [
    { sha: 'a'.repeat(40), shortSha: 'aaaaaaa', message: 'feat: x', author: 'dev', date: '2026-01-01T00:00:00Z', files: ['src/auth.ts', 'src/ui/button.tsx'] },
  ],
  pullRequests: [],
  testRuns: [{
    suite: 'unit', status: 'failed', total: 10, passed: 8, failed: 2, skipped: 0, flaky: 1,
    results: [{ name: 'auth.test', status: 'failed' }, { name: 'ui.test', status: 'flaky' }],
  }],
  screenshots: [{ id: 'home', path: '/tmp/home.png', caption: 'home page', diffStatus: 'changed' }],
  migrations: ['2026_01_01_add_users'],
  featureFlags: ['new-dashboard'],
  lastKnownGood: 'b'.repeat(40),
  lastTag: 'v0.1.0',
};

describe('risk scoring', () => {
  it('is deterministic and sorted by score', () => {
    const r1 = scoreRisks(base);
    const r2 = scoreRisks(base);
    expect(r1).toEqual(r2);
    for (let i = 1; i < r1.length; i++) expect(r1[i - 1].score).toBeGreaterThanOrEqual(r1[i].score);
  });

  it('flags failing tests and risky paths', () => {
    const risks = scoreRisks(base);
    expect(risks.some(r => r.id === 'tests-failures')).toBe(true);
    expect(risks.some(r => r.id === 'files-changed' && r.evidence?.includes('src/auth.ts'))).toBe(true);
    expect(risks.some(r => r.id === 'screenshots-changed')).toBe(true);
    expect(risks.some(r => r.id === 'migrations')).toBe(true);
  });

  it('flags missing test evidence', () => {
    const risks = scoreRisks({ ...base, testRuns: [] });
    expect(risks.some(r => r.id === 'tests-missing')).toBe(true);
  });

  it('flags missing rollback anchor', () => {
    const risks = scoreRisks({ ...base, lastKnownGood: undefined, lastTag: undefined });
    expect(risks.some(r => r.id === 'rollback-unknown')).toBe(true);
  });

  it('overall decision reflects severity', () => {
    expect(overallDecision(scoreRisks(base))).toMatch(/ship|needs-review/);
    expect(overallDecision([])).toBe('ship');
  });

  it('riskSummary lists counts', () => {
    expect(riskSummary(scoreRisks(base))).toMatch(/risk\(s\)/);
    expect(riskSummary([])).toBe('No risks identified.');
  });
});

describe('rollback planner', () => {
  it('builds steps from anchor, migrations and flags', () => {
    const plan = buildRollbackPlan(base);
    expect(plan.lastKnownGood).toBe('b'.repeat(40));
    expect(plan.tag).toBe('v0.1.0');
    expect(plan.steps.some(s => s.includes('last-known-good'))).toBe(true);
    expect(plan.steps.some(s => s.includes('2026_01_01_add_users'))).toBe(true);
    expect(plan.steps.some(s => s.includes('new-dashboard'))).toBe(true);
  });

  it('handles missing anchor', () => {
    const plan = buildRollbackPlan({ ...base, lastKnownGood: undefined, lastTag: undefined });
    expect(plan.lastKnownGood).toBeNull();
    expect(plan.notes.some(n => n.includes('unknown'))).toBe(true);
  });
});
