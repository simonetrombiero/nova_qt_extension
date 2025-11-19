import * as vscode from 'vscode';
import { Kit } from '../models/Kit';
import { KitManager } from '../managers/KitManager';

export class KitTreeItem extends vscode.TreeItem {
    constructor(
        public readonly kit: Kit,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(kit.name, collapsibleState);
        this.tooltip = this.getTooltip();
        this.contextValue = 'kit';
        this.iconPath = new vscode.ThemeIcon('tools');
        
        // Show warning icon if kit is incomplete
        if (!kit.compiler || !kit.qtVersion) {
            this.iconPath = new vscode.ThemeIcon('warning');
        }
    }

    private getTooltip(): string {
        const parts: string[] = [];
        if (this.kit.compiler) {
            parts.push(`Compiler: ${this.kit.compiler.name}`);
        }
        if (this.kit.debugger) {
            parts.push(`Debugger: ${this.kit.debugger.name}`);
        }
        if (this.kit.qtVersion) {
            parts.push(`Qt: ${this.kit.qtVersion.name}`);
        }
        if (this.kit.cmakeKit) {
            parts.push(`CMake: ${this.kit.cmakeKit.name}`);
        }
        return parts.join('\n') || 'Incomplete kit';
    }
}

export class KitProvider implements vscode.TreeDataProvider<KitTreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<KitTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    constructor(private kitManager: KitManager) {
        kitManager.onDidChangeKits(() => this.refresh());
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: KitTreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: KitTreeItem): Thenable<KitTreeItem[]> {
        if (!element) {
            const kits = this.kitManager.getKits();
            return Promise.resolve(kits.map(k => new KitTreeItem(k, vscode.TreeItemCollapsibleState.None)));
        }
        return Promise.resolve([]);
    }
}

