import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseProofInput } from './index';
import type { ProofInput } from './types';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(readFileSync(join(here, '..', 'fixtures', 'proof.json'), 'utf8'));

describe('parseProofInput', () => {
  it('parses the golden fixture', () => {
    const input = parseProofInput(fixture);
    expect(input.repo).toBe('example/releaseproof');
    expect(input.commits).toHaveLength(2);
    expect(input.pullRequests).toHaveLength(2);
    expect(input.testRuns[0].flaky).toBe(1);
    expect(input.screenshots[0].diffStatus).toBe('none');
    expect(input.migrations).toEqual(['0001_init']);
  });

  it('rejects missing repo', () => {
    expect(() => parseProofInput({ commits: [] })).toThrow(/repo/);
  });

  it('rejects commit without files array', () => {
    expect(() => parseProofInput({ repo: 'x', commits: [{ sha: 'a', message: 'm' }] })).toThrow(/files/);
  });

  it('defaults missing arrays to empty', () => {
    const input: ProofInput = parseProofInput({ repo: 'x' });
    expect(input.commits).toEqual([]);
    expect(input.testRuns).toEqual([]);
  });
});
