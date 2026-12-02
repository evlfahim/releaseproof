import type { ProofInput, RollbackPlan } from './types.ts';

export function buildRollbackPlan(input: ProofInput): RollbackPlan {
  const lastKnownGood = input.lastKnownGood ?? input.lastTag ?? null;
  const steps: string[] = [];
  const notes: string[] = [];

  if (lastKnownGood) {
    steps.push(`Revert to last-known-good ${input.lastKnownGood ? 'commit' : 'tag'} ${lastKnownGood}.`);
  } else {
    steps.push('Identify last-known-good commit manually (no tag or lastKnownGood provided).');
    notes.push('Rollback anchor is unknown; verify before shipping.');
  }

  const migrations = input.migrations ?? [];
  if (migrations.length > 0) {
    steps.push(`Apply rollback migrations for: ${migrations.join(', ')}.`);
    notes.push('Migrations may be irreversible; confirm down-migrations exist.');
  }

  const flags = input.featureFlags ?? [];
  if (flags.length > 0) {
    steps.push(`Disable feature flags: ${flags.join(', ')}.`);
  }

  if (input.commits.length > 0) {
    const latest = input.commits[0];
    notes.push(`Latest commit in range: ${latest.shortSha} (${latest.message}).`);
  }

  return {
    lastKnownGood,
    tag: input.lastTag,
    migrations,
    featureFlags: flags,
    steps,
    notes,
  };
}
