import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLI = new URL('./cli.ts', import.meta.url).pathname;

function run(args: string[]) {
  return spawnSync('node', ['--experimental-strip-types', CLI, ...args], { encoding: 'utf8' });
}

describe('cli error handling', () => {
  it('fails friendly on missing repo', () => {
    const r = run(['--repo', '/definitely/not/here']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/repository path does not exist/);
    expect(r.stderr).not.toMatch(/at .*\(/);
  });

  it('fails friendly on missing input file', () => {
    const r = run(['--repo', '.', '--input', '/definitely/not/here.json']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/proof input not found/);
  });

  it('fails friendly on invalid JSON input', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-cli-'));
    try {
      const p = join(dir, 'bad.json');
      writeFileSync(p, 'not json');
      const r = run(['--repo', '.', '--input', p]);
      expect(r.status).toBe(1);
      expect(r.stderr).toMatch(/not valid JSON/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('fails friendly on invalid proof input shape', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-cli-'));
    try {
      const p = join(dir, 'bad.json');
      writeFileSync(p, JSON.stringify({ repo: '' }));
      const r = run(['--repo', '.', '--input', p]);
      expect(r.status).toBe(1);
      expect(r.stderr).toMatch(/invalid proof input/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('fails friendly on missing --since tag', () => {
    const r = run(['--repo', '.', '--since', 'v0.0.0-does-not-exist']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/--since tag not found/);
  });

  it('fails friendly on missing screenshots dir', () => {
    const r = run(['--repo', '.', '--screenshots', '/definitely/not/here']);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/screenshots directory not found/);
  });
});

describe('cli empty ship note', () => {
  it('warns and exits 3 when repo yields no commits/evidence', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-empty-'));
    try {
      execFileSync('git', ['init', '-q'], { cwd: dir });
      execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'init'], { cwd: dir });
      execFileSync('git', ['tag', 'v1.0.0'], { cwd: dir });
      const r = run(['--repo', dir, '--since', 'v1.0.0']);
      expect(r.status).toBe(3);
      expect(r.stderr).toMatch(/ship note is empty/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('exits 3 with warning when input has no evidence', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rp-empty-'));
    try {
      const p = join(dir, 'empty.json');
      writeFileSync(p, JSON.stringify({ repo: 'x', commits: [], pullRequests: [], testRuns: [], screenshots: [] }));
      const r = run(['--repo', '.', '--input', p]);
      expect(r.status).toBe(3);
      expect(r.stderr).toMatch(/ship note is empty/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
