import * as vscode from 'vscode';
import { QtProject } from '../models/QtProject';
import { QtProjectManager } from '../managers/QtProjectManager';
import { KitManager } from '../managers/KitManager';

export class QtProjectTreeItem extends vscode.TreeItem {
    constructor(
        public readonly project: QtProject,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        kitName?: string
    ) {
        super(project.name, collapsibleState);
        this.tooltip = project.proFile + (kitName ? `\nKit: ${kitName}` : '');
        this.description = kitName || project.rootPath;
        this.contextValue = 'qtProject';
        this.iconPath = new vscode.ThemeIcon('file-code');
    }
}

export class QtProjectProvider implements vscode.TreeDataProvider<QtProjectTreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<QtProjectTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    constructor(
        private projectManager: QtProjectManager,
        private kitManager: KitManager
    ) {
        projectManager.onDidChangeProjects(() => this.refresh());
        kitManager.onDidChangeKits(() => this.refresh());
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: QtProjectTreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: QtProjectTreeItem): Thenable<QtProjectTreeItem[]> {
        if (!element) {
            const projects = this.projectManager.getProjects();
            return Promise.resolve(projects.map(p => {
                // Get kit name for this project
                const config = vscode.workspace.getConfiguration('novaQt');
                const projectKits = config.get<Record<string, string>>('projectKits', {});
                const kitId = projectKits[p.proFile];
                const kitName = kitId ? this.getKitName(kitId) : undefined;
                return new QtProjectTreeItem(p, vscode.TreeItemCollapsibleState.None, kitName);
            }));
        }
        return Promise.resolve([]);
    }

    private getKitName(kitId: string): string | undefined {
        const kit = this.kitManager.getKits().find(k => k.id === kitId);
        return kit?.name;
    }
}

