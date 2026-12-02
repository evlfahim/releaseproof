import { workspaceInfo } from '@releaseproof/core';

export function activate(): void {
  console.log(`ReleaseProof extension activated (${workspaceInfo().version})`);
}

export function deactivate(): void {}
