import * as vscode from 'vscode';
import { QtProjectProvider } from './providers/QtProjectProvider';
import { KitProvider } from './providers/KitProvider';
import { ConfigProvider } from './providers/ConfigProvider';
import { QtProjectManager } from './managers/QtProjectManager';
import { KitManager } from './managers/KitManager';
import { CommandManager } from './commands/CommandManager';

export function activate(context: vscode.ExtensionContext) {
    console.log('Nova Qt Extension is now active!');

    // Initialize managers
    const qtProjectManager = new QtProjectManager(context);
    const kitManager = new KitManager(context);

    // Initialize providers
    const qtProjectProvider = new QtProjectProvider(qtProjectManager, kitManager);
    const kitProvider = new KitProvider(kitManager);
    const configProvider = new ConfigProvider(kitManager);

    // Register tree data providers
    const qtProjectsView = vscode.window.createTreeView('novaQtProjects', {
        treeDataProvider: qtProjectProvider,
        showCollapseAll: true
    });

    const kitsView = vscode.window.createTreeView('novaQtKits', {
        treeDataProvider: kitProvider,
        showCollapseAll: true
    });

    const configView = vscode.window.createTreeView('novaQtConfig', {
        treeDataProvider: configProvider,
        showCollapseAll: true
    });

    // Initialize command manager
    const commandManager = new CommandManager(qtProjectManager, kitManager, context);

    // Register commands
    const commands = [
        vscode.commands.registerCommand('novaQt.refreshProjects', () => {
            qtProjectProvider.refresh();
        }),
        vscode.commands.registerCommand('novaQt.runQmake', (project) => {
            commandManager.runQmake(project);
        }),
        vscode.commands.registerCommand('novaQt.build', (project) => {
            commandManager.build(project);
        }),
        vscode.commands.registerCommand('novaQt.clean', (project) => {
            commandManager.clean(project);
        }),
        vscode.commands.registerCommand('novaQt.rebuild', (project) => {
            commandManager.rebuild(project);
        }),
        vscode.commands.registerCommand('novaQt.addKit', () => {
            commandManager.addKit();
        }),
        vscode.commands.registerCommand('novaQt.editKit', (kit) => {
            commandManager.editKit(kit);
        }),
        vscode.commands.registerCommand('novaQt.removeKit', (kit) => {
            commandManager.removeKit(kit);
        }),
        vscode.commands.registerCommand('novaQt.addCompiler', () => {
            commandManager.addCompiler();
        }),
        vscode.commands.registerCommand('novaQt.addDebugger', () => {
            commandManager.addDebugger();
        }),
        vscode.commands.registerCommand('novaQt.addQtVersion', () => {
            commandManager.addQtVersion();
        }),
        vscode.commands.registerCommand('novaQt.addCMakeKit', () => {
            commandManager.addCMakeKit();
        }),
        vscode.commands.registerCommand('novaQt.removeCompiler', (compiler) => {
            commandManager.removeCompiler(compiler);
        }),
        vscode.commands.registerCommand('novaQt.removeDebugger', (debuggerConfig) => {
            commandManager.removeDebugger(debuggerConfig);
        }),
        vscode.commands.registerCommand('novaQt.removeQtVersion', (qtVersion) => {
            commandManager.removeQtVersion(qtVersion);
        }),
        vscode.commands.registerCommand('novaQt.removeCMakeKit', (cmakeKit) => {
            commandManager.removeCMakeKit(cmakeKit);
        }),
        vscode.commands.registerCommand('novaQt.configureProject', (project) => {
            commandManager.configureProject(project);
        })
    ];

    // Watch for .pro file changes
    const watcher = vscode.workspace.createFileSystemWatcher('**/*.pro');
    watcher.onDidCreate(() => qtProjectProvider.refresh());
    watcher.onDidDelete(() => qtProjectProvider.refresh());

    context.subscriptions.push(
        qtProjectsView,
        kitsView,
        configView,
        watcher,
        ...commands
    );
}

export function deactivate() {}

