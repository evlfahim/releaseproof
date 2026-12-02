import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getLastTag, listCommitsSince, changedFilesSince } from './git';

function makeRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'rp-git-'));
  const g = (args: string[]) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' });
  execFileSync('git', ['init', '-q', dir]);
  g(['config', 'user.email', 't@t']); g(['config', 'user.name', 't']);
  writeFileSync(join(dir, 'a.txt'), 'a');
  g(['add', '.']); g(['commit', '-q', '-m', 'initial']);
  g(['tag', 'v0.1.0']);
  writeFileSync(join(dir, 'b.txt'), 'b');
  g(['add', '.']); g(['commit', '-q', '-m', 'feat: add b']);
  writeFileSync(join(dir, 'c.txt'), 'c');
  g(['add', '.']); g(['commit', '-q', '-m', 'fix: add c']);
  return dir;
}

describe('git reader', () => {
  it('lists commits since tag with files', () => {
    const dir = makeRepo();
    try {
      const commits = listCommitsSince(dir, 'v0.1.0');
      expect(commits).toHaveLength(2);
      expect(commits[0].message).toBe('fix: add c');
      expect(commits[0].files).toContain('c.txt');
      expect(commits[1].files).toContain('b.txt');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('finds last tag and changed files', () => {
    const dir = makeRepo();
    try {
      expect(getLastTag(dir)).toBe('v0.1.0');
      expect(changedFilesSince(dir, 'v0.1.0').sort()).toEqual(['b.txt', 'c.txt']);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

import { assertGitRepo, tagExists } from './git';

describe('assertGitRepo / tagExists', () => {
  it('throws friendly errors', () => {
    expect(() => assertGitRepo('/definitely/not/here')).toThrow(/does not exist/);
    expect(() => assertGitRepo('/tmp')).toThrow(/not a git repository/);
  });
  it('tagExists detects tags', () => {
    const dir = makeRepo();
    try {
      expect(tagExists(dir, 'v0.1.0')).toBe(true);
      expect(tagExists(dir, 'v9.9.9')).toBe(false);
      expect(() => assertGitRepo(dir)).not.toThrow();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
