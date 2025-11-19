import * as vscode from 'vscode';

export class QtProject {
    constructor(
        public readonly name: string,
        public readonly rootPath: string,
        public readonly proFile: string,
        public readonly workspaceFolder: vscode.WorkspaceFolder
    ) {}

    get uri(): vscode.Uri {
        return vscode.Uri.file(this.proFile);
    }

    get folder(): vscode.Uri {
        return vscode.Uri.file(this.rootPath);
    }
}

