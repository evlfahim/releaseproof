import { describe, it, expect } from 'vitest';
import { workspaceInfo, CORE_VERSION } from './index';

describe('core', () => {
  it('exposes workspace info', () => {
    const info = workspaceInfo();
    expect(info.name).toBe('@releaseproof/core');
    expect(info.version).toBe(CORE_VERSION);
  });
});
