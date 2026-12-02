export * from './types.ts';
import type { ProofInput } from './types.ts';

export const CORE_VERSION = '0.1.0';

export interface WorkspaceInfo {
  name: string;
  version: string;
}

export function workspaceInfo(): WorkspaceInfo {
  return { name: '@releaseproof/core', version: CORE_VERSION };
}

export * from './validate.ts';
export * from './git.ts';
export * from './loaders.ts';
export * from './risk.ts';
export * from './rollback.ts';
export * from './shipnote.ts';
export * from './html.ts';
