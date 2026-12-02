import { describe, it, expect } from 'vitest';
import { parseProof } from './loadProof';

describe('loadProof', () => {
  it('parses valid proof', () => {
    const n = parseProof(JSON.stringify({ repo: 'x', version: 'v1', generatedAt: '', summary: '', whyShip: [], risks: [], rollback: { lastKnownGood: null, steps: [], notes: [], migrations: [], featureFlags: [] }, evidence: { commits: [], pullRequests: [], testRuns: [], screenshots: [] }, unknowns: [], decision: 'ship' }));
    expect(n.repo).toBe('x');
  });
  it('rejects invalid', () => {
    expect(() => parseProof('{}')).toThrow();
  });
});
