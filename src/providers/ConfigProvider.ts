import * as vscode from 'vscode';
import { Compiler, Debugger, QtVersion, CMakeKit } from '../models/Kit';
import { KitManager } from '../managers/KitManager';

export class ConfigTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly configType: 'compiler' | 'debugger' | 'qtVersion' | 'cmakeKit',
        public readonly config?: Compiler | Debugger | QtVersion | CMakeKit
    ) {
        super(label, collapsibleState);
        // Set contextValue: for categories use configCategory-{type}, for items use the type directly
        if (config) {
            this.contextValue = configType;
        } else {
            this.contextValue = `configCategory-${configType}`;
        }
        this.iconPath = this.getIcon();
        
        // Add description for categories to show they're expandable
        if (!config) {
            this.description = 'Click to expand';
        } else if ('autoDetected' in config && config.autoDetected) {
            this.description = 'Auto-detected';
        }
    }

    private getIcon(): vscode.ThemeIcon {
        switch (this.configType) {
            case 'compiler':
                return new vscode.ThemeIcon('symbol-class');
            case 'debugger':
                return new vscode.ThemeIcon('debug');
            case 'qtVersion':
                return new vscode.ThemeIcon('package');
            case 'cmakeKit':
                return new vscode.ThemeIcon('tools');
            default:
                return new vscode.ThemeIcon('folder');
        }
    }
}

export class ConfigProvider implements vscode.TreeDataProvider<ConfigTreeItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<ConfigTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    constructor(private kitManager: KitManager) {
        kitManager.onDidChangeKits(() => this.refresh());
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: ConfigTreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: ConfigTreeItem): Thenable<ConfigTreeItem[]> {
        if (!element) {
            // Root level: show categories with counts
            const compilers = this.kitManager.getCompilers();
            const debuggers = this.kitManager.getDebuggers();
            const qtVersions = this.kitManager.getQtVersions();
            const cmakeKits = this.kitManager.getCMakeKits();
            
            const compilerItem = new ConfigTreeItem('Compilers', vscode.TreeItemCollapsibleState.Collapsed, 'compiler');
            compilerItem.description = `${compilers.length} configured`;
            
            const debuggerItem = new ConfigTreeItem('Debuggers', vscode.TreeItemCollapsibleState.Collapsed, 'debugger');
            debuggerItem.description = `${debuggers.length} configured`;
            
            const qtVersionItem = new ConfigTreeItem('Qt Versions', vscode.TreeItemCollapsibleState.Collapsed, 'qtVersion');
            qtVersionItem.description = `${qtVersions.length} configured`;
            
            const cmakeKitItem = new ConfigTreeItem('CMake Kits', vscode.TreeItemCollapsibleState.Collapsed, 'cmakeKit');
            cmakeKitItem.description = `${cmakeKits.length} configured`;
            
            return Promise.resolve([
                compilerItem,
                debuggerItem,
                qtVersionItem,
                cmakeKitItem
            ]);
        }

        // Return children based on category
        switch (element.configType) {
            case 'compiler': {
                const compilers = this.kitManager.getCompilers();
                return Promise.resolve(compilers.map(c => {
                    const item = new ConfigTreeItem(c.name, vscode.TreeItemCollapsibleState.None, 'compiler', c);
                    item.tooltip = c.path;
                    return item;
                }));
            }
            case 'debugger': {
                const debuggers = this.kitManager.getDebuggers();
                return Promise.resolve(debuggers.map(d => {
                    const item = new ConfigTreeItem(d.name, vscode.TreeItemCollapsibleState.None, 'debugger', d);
                    item.tooltip = d.path;
                    return item;
                }));
            }
            case 'qtVersion': {
                const qtVersions = this.kitManager.getQtVersions();
                return Promise.resolve(qtVersions.map(q => {
                    const item = new ConfigTreeItem(q.name, vscode.TreeItemCollapsibleState.None, 'qtVersion', q);
                    item.tooltip = q.qmakePath;
                    return item;
                }));
            }
            case 'cmakeKit': {
                const cmakeKits = this.kitManager.getCMakeKits();
                return Promise.resolve(cmakeKits.map(c => {
                    const item = new ConfigTreeItem(c.name, vscode.TreeItemCollapsibleState.None, 'cmakeKit', c);
                    item.tooltip = c.path;
                    return item;
                }));
            }
            default:
                return Promise.resolve([]);
        }
    }
}

