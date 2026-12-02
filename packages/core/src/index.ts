export const CORE_VERSION = '0.1.0';

export interface WorkspaceInfo {
  name: string;
  version: string;
}

export function workspaceInfo(): WorkspaceInfo {
  return { name: '@releaseproof/core', version: CORE_VERSION };
}
