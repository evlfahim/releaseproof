#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { workspaceInfo, buildShipNote, renderMarkdown, getLastTag, listCommitsSince, changedFilesSince, loadProofInputFile, loadTestRunsFile, loadScreenshotsDir, loadPullRequestsGh } from '@releaseproof/core';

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
const out = get('--out');

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: releaseproof [--repo <path>] [--since <tag>] [--input <proof.json>] [--tests <file>] [--screenshots <dir>] [--gh] [--json]');
  process.exit(0);
}

const lastTag = getLastTag(repo);
const effectiveSince = since ?? lastTag ?? undefined;

let proofInput: import('@releaseproof/core').ProofInput;
let files: string[];

if (input) {
  const p = loadProofInputFile(input);
  proofInput = { ...p, repo: p.repo || repo, since: p.since ?? effectiveSince };
  files = [...new Set(p.commits.flatMap(c => c.files))];
} else {
  const commits = listCommitsSince(repo, effectiveSince);
  files = changedFilesSince(repo, effectiveSince);
  proofInput = { repo, since: effectiveSince, commits, pullRequests: [], testRuns: [], screenshots: [], lastTag: lastTag ?? undefined };
}
if (tests) proofInput.testRuns = loadTestRunsFile(tests);
if (shots) proofInput.screenshots = loadScreenshotsDir(shots);
if (gh) proofInput.pullRequests = loadPullRequestsGh(repo, effectiveSince);

if (out) {
  const note = buildShipNote(proofInput);
  writeFileSync(out, renderMarkdown(note));
  console.log(`wrote ${out}`);
  process.exit(0);
}

if (json) {
  console.log(JSON.stringify({ repo, since: effectiveSince ?? null, lastTag, commits: proofInput.commits, files, pullRequests: proofInput.pullRequests, testRuns: proofInput.testRuns, screenshots: proofInput.screenshots }, null, 2));
} else {
  const info = workspaceInfo();
  console.log(`releaseproof CLI (${info.version})`);
  console.log(`repo: ${repo}`);
  console.log(`since: ${effectiveSince ?? '(none)'}`);
  console.log(`commits: ${proofInput.commits.length}`);
  console.log(`pull requests: ${proofInput.pullRequests.length}`);
  console.log(`test runs: ${proofInput.testRuns.length}`);
  console.log(`screenshots: ${proofInput.screenshots.length}`);
}
