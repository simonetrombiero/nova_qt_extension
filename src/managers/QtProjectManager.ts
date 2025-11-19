import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { QtProject } from '../models/QtProject';

export class QtProjectManager {
    private projects: QtProject[] = [];
    private _onDidChangeProjects = new vscode.EventEmitter<void>();
    readonly onDidChangeProjects = this._onDidChangeProjects.event;

    constructor(private context: vscode.ExtensionContext) {
        this.refreshProjects();
    }

    async refreshProjects(): Promise<void> {
        this.projects = [];
        
        if (!vscode.workspace.workspaceFolders) {
            this._onDidChangeProjects.fire();
            return;
        }

        for (const folder of vscode.workspace.workspaceFolders) {
            const proFiles = await this.findProFiles(folder);
            
            for (const proFileUri of proFiles) {
                const proFile = proFileUri.fsPath;
                const rootPath = path.dirname(proFile);
                const name = path.basename(proFile, '.pro');
                
                this.projects.push(new QtProject(
                    name,
                    rootPath,
                    proFile,
                    folder
                ));
            }
        }

        this._onDidChangeProjects.fire();
    }

    private async findProFiles(workspaceFolder: vscode.WorkspaceFolder): Promise<vscode.Uri[]> {
        try {
            // Use VS Code's file search API to find .pro files
            const pattern = new vscode.RelativePattern(workspaceFolder, '**/*.pro');
            const files = await vscode.workspace.findFiles(
                pattern,
                '**/node_modules/**,**/.git/**',
                100 // Limit to 100 files
            );
            
            // Filter to prioritize .pro files in project roots
            // A project root typically has the .pro file directly in the root or one level deep
            return files.filter(uri => {
                const relativePath = path.relative(workspaceFolder.uri.fsPath, uri.fsPath);
                const depth = relativePath.split(path.sep).length - 1;
                // Prefer files in root or one level deep
                return depth <= 1;
            });
        } catch (error) {
            console.error('Error finding .pro files:', error);
            return [];
        }
    }

    getProjects(): QtProject[] {
        return this.projects;
    }

    getProjectByPath(proFilePath: string): QtProject | undefined {
        return this.projects.find(p => p.proFile === proFilePath);
    }
}

