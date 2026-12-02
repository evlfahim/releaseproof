import type * as vscode from 'vscode';
import {
  buildShipNote,
  renderHtml,
  getLastTag,
  listCommitsSince,
  loadProofInputFile,
} from '@releaseproof/core';
import type { ProofInput } from '@releaseproof/core';

export interface ExtensionInputOptions {
  repo: string;
  proofJsonPath?: string;
}

/** Build a ProofInput from a workspace folder (git + optional proof.json). Pure, no vscode imports. */
export function buildExtensionInput(opts: ExtensionInputOptions): ProofInput {
  const { repo, proofJsonPath } = opts;
  const lastTag = getLastTag(repo) ?? undefined;
  const commits = listCommitsSince(repo, lastTag);
  const base: ProofInput = {
    repo,
    since: lastTag,
    commits,
    pullRequests: [],
    testRuns: [],
    screenshots: [],
    lastTag,
  };
  if (proofJsonPath) {
    try {
      const file = loadProofInputFile(proofJsonPath);
      return { ...file, repo: file.repo || repo, commits: file.commits.length ? file.commits : commits };
    } catch {
      // fall back to git-only input
    }
  }
  return base;
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const vscode = await import('vscode');

  const showShipNote = async () => {
    const folder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
    const proofPath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath
      ? `${vscode.workspace.workspaceFolders[0].uri.fsPath}/proof.json`
      : undefined;
    const input = buildExtensionInput({ repo: folder, proofJsonPath: proofPath });
    const note = buildShipNote(input);
    const panel = vscode.window.createWebviewPanel(
      'releaseproof.shipNote',
      'ReleaseProof — Ship Note',
      vscode.ViewColumn.One,
      { enableScripts: false }
    );
    panel.webview.html = renderHtml(note);
    panel.onDidDispose(() => panel.dispose());
  };

  context.subscriptions.push(
    vscode.commands.registerCommand('releaseproof.showShipNote', showShipNote)
  );
}

export function deactivate(): void {}
