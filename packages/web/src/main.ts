import { workspaceInfo } from '@releaseproof/core';
const el = document.getElementById('app');
if (el) el.textContent = `ReleaseProof web (${workspaceInfo().version})`;
