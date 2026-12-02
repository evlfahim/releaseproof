import { describe, it, expect } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadProofInputFile, loadTestRunsFile, loadScreenshotsDir } from './loaders';

describe('loaders', () => {
  it('loads proof input from file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-load-'));
    try {
      const p = join(dir, 'proof.json');
      writeFileSync(p, JSON.stringify({ repo: 'x/y', commits: [{ sha: 'a', shortSha: 'a', message: 'm', author: 'a', date: 'd', files: [] }] }));
      const input = loadProofInputFile(p);
      expect(input.repo).toBe('x/y');
      expect(input.commits).toHaveLength(1);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('loads test runs from array or wrapped', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-load-'));
    try {
      const p = join(dir, 't.json');
      writeFileSync(p, JSON.stringify({ testRuns: [{ suite: 'unit', status: 'passed', total: 1, passed: 1, failed: 0, skipped: 0, flaky: 0, results: [] }] }));
      expect(loadTestRunsFile(p)).toHaveLength(1);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('loads screenshots from dir with captions', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-load-'));
    try {
      mkdirSync(join(dir, 'shots'));
      writeFileSync(join(dir, 'shots', 'home-page.png'), 'x');
      writeFileSync(join(dir, 'shots', 'notes.txt'), 'x');
      const shots = loadScreenshotsDir(join(dir, 'shots'));
      expect(shots).toHaveLength(1);
      expect(shots[0].caption).toBe('home page');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
