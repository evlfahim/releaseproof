#!/usr/bin/env node
import { workspaceInfo } from '@releaseproof/core';

const info = workspaceInfo();
console.log(`releaseproof CLI (${info.version})`);
