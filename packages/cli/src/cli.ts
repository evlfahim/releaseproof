#!/usr/bin/env node
import { workspaceInfo, getLastTag, listCommitsSince, changedFilesSince, loadProofInputFile, loadTestRunsFile, loadScreenshotsDir, loadPullRequestsGh } from '@releaseproof/core';

const args = process.argv.slice(2);
const get = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};

const repo = get('--repo') ?? '.';
const since = get('--since');
const input = get('--input');
const tests = get('--tests');
const shots = get('--screenshots');
const gh = args.includes('--gh');
const json = args.includes('--json');

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: releaseproof [--repo <path>] [--since <tag>] [--input <proof.json>] [--tests <file>] [--screenshots <dir>] [--gh] [--json]');
  process.exit(0);
}

const lastTag = getLastTag(repo);
const effectiveSince = since ?? lastTag ?? undefined;

let commits = listCommitsSince(repo, effectiveSince);
let files = changedFilesSince(repo, effectiveSince);
let pullRequests: unknown[] = [];
let testRuns: unknown[] = [];
let screenshots: unknown[] = [];

if (input) {
  const p = loadProofInputFile(input);
  commits = p.commits; files = [...new Set(p.commits.flatMap(c => c.files))];
  pullRequests = p.pullRequests; testRuns = p.testRuns; screenshots = p.screenshots;
}
if (tests) testRuns = loadTestRunsFile(tests);
if (shots) screenshots = loadScreenshotsDir(shots);
if (gh) pullRequests = loadPullRequestsGh(repo, effectiveSince);

if (json) {
  console.log(JSON.stringify({ repo, since: effectiveSince ?? null, lastTag, commits, files, pullRequests, testRuns, screenshots }, null, 2));
} else {
  const info = workspaceInfo();
  console.log(`releaseproof CLI (${info.version})`);
  console.log(`repo: ${repo}`);
  console.log(`since: ${effectiveSince ?? '(none)'}`);
  console.log(`commits: ${commits.length}`);
  console.log(`pull requests: ${pullRequests.length}`);
  console.log(`test runs: ${testRuns.length}`);
  console.log(`screenshots: ${screenshots.length}`);
}
