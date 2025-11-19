import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { QtProject } from '../models/QtProject';
import { QtProjectManager } from '../managers/QtProjectManager';
import { KitManager } from '../managers/KitManager';
import { Kit, Compiler, Debugger, QtVersion, CMakeKit } from '../models/Kit';
import { ConfigWebviewProvider } from '../webviews/ConfigWebviewProvider';

export class CommandManager {
    constructor(
        private projectManager: QtProjectManager,
        private kitManager: KitManager,
        private context: vscode.ExtensionContext
    ) {}

    async runQmake(projectOrTreeItem?: QtProject | any): Promise<void> {
        const project = this.getProjectFromParameter(projectOrTreeItem);
        if (!project) {
            vscode.window.showErrorMessage('No project selected');
            return;
        }

        const kit = await this.selectKit(project);
        if (!kit || !kit.qtVersion) {
            vscode.window.showErrorMessage('No Qt version configured for this kit');
            return;
        }

        const qmakePath = kit.qtVersion.qmakePath;
        const proFile = project.proFile;
        const config = vscode.workspace.getConfiguration('novaQt');
        const buildDirName = config.get<string>('defaultBuildDir', 'build');
        const buildDir = path.join(project.rootPath, buildDirName);

        // Create build directory if it doesn't exist
        if (!fs.existsSync(buildDir)) {
            fs.mkdirSync(buildDir, { recursive: true });
        }

        try {
            const terminal = vscode.window.createTerminal({
                name: `qmake: ${project.name}`,
                cwd: buildDir
            });

            terminal.sendText(`"${qmakePath}" "${proFile}"`);
            terminal.show();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to run qmake: ${error}`);
        }
    }

    async build(projectOrTreeItem?: QtProject | any): Promise<void> {
        const project = this.getProjectFromParameter(projectOrTreeItem);
        if (!project) {
            vscode.window.showErrorMessage('No project selected');
            return;
        }

        const kit = await this.selectKit(project);
        if (!kit) {
            return;
        }

        const config = vscode.workspace.getConfiguration('novaQt');
        const buildDirName = config.get<string>('defaultBuildDir', 'build');
        const buildDir = path.join(project.rootPath, buildDirName);
        const makeCommand = this.getMakeCommand(kit);

        try {
            const terminal = vscode.window.createTerminal({
                name: `Build: ${project.name}`,
                cwd: buildDir
            });

            terminal.sendText(makeCommand);
            terminal.show();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to build: ${error}`);
        }
    }

    async clean(projectOrTreeItem?: QtProject | any): Promise<void> {
        const project = this.getProjectFromParameter(projectOrTreeItem);
        if (!project) {
            vscode.window.showErrorMessage('No project selected');
            return;
        }

        const kit = await this.selectKit(project);
        if (!kit) {
            return;
        }

        const config = vscode.workspace.getConfiguration('novaQt');
        const buildDirName = config.get<string>('defaultBuildDir', 'build');
        const buildDir = path.join(project.rootPath, buildDirName);
        const makeCommand = this.getMakeCommand(kit);

        try {
            const terminal = vscode.window.createTerminal({
                name: `Clean: ${project.name}`,
                cwd: buildDir
            });

            terminal.sendText(`${makeCommand} clean`);
            terminal.show();
        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to clean: ${error}`);
        }
    }

    async rebuild(projectOrTreeItem?: QtProject | any): Promise<void> {
        const project = this.getProjectFromParameter(projectOrTreeItem);
        if (!project) {
            vscode.window.showErrorMessage('No project selected');
            return;
        }

        await this.clean(project);
        await this.build(project);
    }

    private getProjectFromParameter(param?: QtProject | any): QtProject | undefined {
        if (!param) {
            return undefined;
        }
        
        // If it's a tree item, get the project from it
        if (param.project) {
            return param.project;
        }
        
        // If it's already a project, return it
        if (param.proFile) {
            return param;
        }
        
        return undefined;
    }

    private getMakeCommand(kit: Kit): string {
        // Check for build system in kit or use default
        // Could be make, ninja, or custom
        const config = vscode.workspace.getConfiguration('novaQt');
        const buildSystem = config.get<string>('buildSystem', 'make');
        
        // Check if Makefile exists (qmake generates Makefile)
        return buildSystem;
    }

    private async selectKit(project?: QtProject): Promise<Kit | undefined> {
        const kits = this.kitManager.getKits();
        
        if (kits.length === 0) {
            const create = await vscode.window.showWarningMessage(
                'No kits configured. Would you like to create one?',
                'Yes', 'No'
            );
            if (create === 'Yes') {
                await this.addKit();
                return this.kitManager.getKits()[0];
            }
            return undefined;
        }

        // Try to get saved kit for this project
        if (project) {
            const config = vscode.workspace.getConfiguration('novaQt');
            const projectKits = config.get<Record<string, string>>('projectKits', {});
            const savedKitId = projectKits[project.proFile];
            
            if (savedKitId) {
                const savedKit = kits.find(k => k.id === savedKitId);
                if (savedKit) {
                    return savedKit;
                }
            }
        }

        if (kits.length === 1) {
            return kits[0];
        }

        const selected = await vscode.window.showQuickPick(
            kits.map(k => ({
                label: k.name,
                description: this.getKitDescription(k),
                kit: k
            })),
            { placeHolder: 'Select a kit' }
        );

        return selected?.kit;
    }

    private getKitDescription(kit: Kit): string {
        const parts: string[] = [];
        if (kit.qtVersion) parts.push(`Qt ${kit.qtVersion.version}`);
        if (kit.compiler) parts.push(kit.compiler.name);
        return parts.join(' - ') || 'Incomplete kit';
    }

    async addKit(): Promise<void> {
        const compilers = this.kitManager.getCompilers();
        const debuggers = this.kitManager.getDebuggers();
        const qtVersions = this.kitManager.getQtVersions();
        const cmakeKits = this.kitManager.getCMakeKits();

        ConfigWebviewProvider.showConfigPage(
            this.context,
            'kit',
            undefined,
            (data) => {
                if (!data.name || !data.qtVersionId) {
                    vscode.window.showErrorMessage('Kit name and Qt version are required');
                    return;
                }

                const compiler = data.compilerId ? compilers.find(c => c.id === data.compilerId) : undefined;
                const debuggerConfig = data.debuggerId ? debuggers.find(d => d.id === data.debuggerId) : undefined;
                const qtVersion = qtVersions.find(q => q.id === data.qtVersionId);
                const cmakeKit = data.cmakeKitId ? cmakeKits.find(c => c.id === data.cmakeKitId) : undefined;

                if (!qtVersion) {
                    vscode.window.showErrorMessage('Selected Qt version not found');
                    return;
                }

                const kit: Kit = {
                    id: `kit-${Date.now()}`,
                    name: data.name,
                    compiler,
                    debugger: debuggerConfig,
                    qtVersion,
                    cmakeKit,
                    autoDetected: false
                };

                this.kitManager.addKit(kit);
                vscode.window.showInformationMessage(`Kit "${data.name}" added successfully`);
            },
            {
                compilers,
                debuggers,
                qtVersions,
                cmakeKits
            }
        );
    }

    async editKit(kitOrTreeItem?: Kit | any): Promise<void> {
        const kit = this.getKitFromParameter(kitOrTreeItem);
        if (!kit) {
            vscode.window.showErrorMessage('No kit selected');
            return;
        }

        // Similar to addKit but with pre-filled values
        const name = await vscode.window.showInputBox({
            prompt: 'Enter kit name',
            placeHolder: 'My Kit',
            value: kit.name
        });

        if (!name) {
            return;
        }

        const compilers = this.kitManager.getCompilers();
        const debuggers = this.kitManager.getDebuggers();
        const qtVersions = this.kitManager.getQtVersions();
        const cmakeKits = this.kitManager.getCMakeKits();

        // Select compiler
        const compiler = compilers.length > 0
            ? await vscode.window.showQuickPick(
                compilers.map(c => ({ 
                    label: c.name, 
                    compiler: c,
                    picked: kit.compiler?.id === c.id
                })),
                { placeHolder: 'Select compiler (optional)' }
            )
            : undefined;

        // Select debugger
        const debuggerConfig = debuggers.length > 0
            ? await vscode.window.showQuickPick(
                debuggers.map(d => ({ 
                    label: d.name, 
                    debugger: d,
                    picked: kit.debugger?.id === d.id
                })),
                { placeHolder: 'Select debugger (optional)' }
            )
            : undefined;

        // Select Qt version
        const qtVersion = qtVersions.length > 0
            ? await vscode.window.showQuickPick(
                qtVersions.map(q => ({ 
                    label: q.name, 
                    qtVersion: q,
                    picked: kit.qtVersion?.id === q.id
                })),
                { placeHolder: 'Select Qt version (required)' }
            )
            : undefined;

        if (!qtVersion) {
            vscode.window.showErrorMessage('Qt version is required');
            return;
        }

        // Select CMake kit (optional)
        const cmakeKit = cmakeKits.length > 0
            ? await vscode.window.showQuickPick(
                cmakeKits.map(c => ({ 
                    label: c.name, 
                    cmakeKit: c,
                    picked: kit.cmakeKit?.id === c.id
                })),
                { placeHolder: 'Select CMake kit (optional)' }
            )
            : undefined;

        const updatedKit: Kit = {
            ...kit,
            name,
            compiler: compiler?.compiler,
            debugger: debuggerConfig?.debugger,
            qtVersion: qtVersion.qtVersion,
            cmakeKit: cmakeKit?.cmakeKit
        };

        this.kitManager.updateKit(updatedKit);
        vscode.window.showInformationMessage(`Kit "${name}" updated successfully`);
    }

    async removeKit(kitOrTreeItem?: Kit | any): Promise<void> {
        const kit = this.getKitFromParameter(kitOrTreeItem);
        if (!kit) {
            vscode.window.showErrorMessage('No kit selected');
            return;
        }

        const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to remove kit "${kit.name}"?`,
            'Yes', 'No'
        );

        if (confirmed === 'Yes') {
            this.kitManager.removeKit(kit.id);
            vscode.window.showInformationMessage(`Kit "${kit.name}" removed`);
        }
    }

    private getKitFromParameter(param?: Kit | any): Kit | undefined {
        if (!param) {
            return undefined;
        }
        
        // If it's a tree item, get the kit from it
        if (param.kit) {
            return param.kit;
        }
        
        // If it's already a kit, return it
        if (param.id && param.name) {
            return param;
        }
        
        return undefined;
    }

    async addCompiler(): Promise<void> {
        ConfigWebviewProvider.showConfigPage(
            this.context,
            'compiler',
            undefined,
            (data) => {
                if (!data.name || !data.path || !data.type) {
                    vscode.window.showErrorMessage('Name, path, and type are required');
                    return;
                }

                if (!fs.existsSync(data.path)) {
                    vscode.window.showWarningMessage(`Compiler path "${data.path}" does not exist. It will be added anyway.`);
                }

                const compiler: Compiler = {
                    id: `compiler-${Date.now()}`,
                    name: data.name,
                    path: data.path,
                    type: data.type as 'GCC' | 'Clang' | 'MSVC',
                    version: data.version || undefined,
                    autoDetected: false
                };

                this.kitManager.addCompiler(compiler);
                vscode.window.showInformationMessage(`Compiler "${data.name}" added successfully`);
            }
        );
    }

    async addDebugger(): Promise<void> {
        ConfigWebviewProvider.showConfigPage(
            this.context,
            'debugger',
            undefined,
            (data) => {
                if (!data.name || !data.path || !data.type) {
                    vscode.window.showErrorMessage('Name, path, and type are required');
                    return;
                }

                if (!fs.existsSync(data.path)) {
                    vscode.window.showWarningMessage(`Debugger path "${data.path}" does not exist. It will be added anyway.`);
                }

                const debuggerConfig: Debugger = {
                    id: `debugger-${Date.now()}`,
                    name: data.name,
                    path: data.path,
                    type: data.type as 'GDB' | 'LLDB' | 'CDB',
                    autoDetected: false
                };

                this.kitManager.addDebugger(debuggerConfig);
                vscode.window.showInformationMessage(`Debugger "${data.name}" added successfully`);
            }
        );
    }

    async addQtVersion(): Promise<void> {
        ConfigWebviewProvider.showConfigPage(
            this.context,
            'qtVersion',
            undefined,
            (data) => {
                if (!data.name || !data.qmakePath || !data.version) {
                    vscode.window.showErrorMessage('Name, qmake path, and version are required');
                    return;
                }

                if (!fs.existsSync(data.qmakePath)) {
                    vscode.window.showWarningMessage(`qmake path "${data.qmakePath}" does not exist. It will be added anyway.`);
                }

                const qtVersion: QtVersion = {
                    id: `qt-${Date.now()}`,
                    name: data.name,
                    qmakePath: data.qmakePath,
                    version: data.version,
                    autoDetected: false
                };

                this.kitManager.addQtVersion(qtVersion);
                vscode.window.showInformationMessage(`Qt version "${data.name}" added successfully`);
            }
        );
    }

    async addCMakeKit(): Promise<void> {
        ConfigWebviewProvider.showConfigPage(
            this.context,
            'cmakeKit',
            undefined,
            (data) => {
                if (!data.name || !data.path) {
                    vscode.window.showErrorMessage('Name and path are required');
                    return;
                }

                if (!fs.existsSync(data.path)) {
                    vscode.window.showWarningMessage(`CMake path "${data.path}" does not exist. It will be added anyway.`);
                }

                const cmakeKit: CMakeKit = {
                    id: `cmake-${Date.now()}`,
                    name: data.name,
                    path: data.path,
                    version: data.version || undefined,
                    autoDetected: false
                };

                this.kitManager.addCMakeKit(cmakeKit);
                vscode.window.showInformationMessage(`CMake kit "${data.name}" added successfully`);
            }
        );
    }

    async removeCMakeKit(cmakeKitOrTreeItem?: CMakeKit | any): Promise<void> {
        const cmakeKit = this.getCMakeKitFromParameter(cmakeKitOrTreeItem);
        if (!cmakeKit) {
            vscode.window.showErrorMessage('No CMake kit selected');
            return;
        }

        if (cmakeKit.autoDetected) {
            vscode.window.showWarningMessage('Cannot remove auto-detected CMake kit');
            return;
        }

        // Check if CMake kit is used in any kit
        const kits = this.kitManager.getKits();
        const usedInKits = kits.filter(k => k.cmakeKit?.id === cmakeKit.id);
        
        if (usedInKits.length > 0) {
            const confirmed = await vscode.window.showWarningMessage(
                `CMake kit "${cmakeKit.name}" is used in ${usedInKits.length} kit(s). Remove anyway?`,
                'Yes', 'No'
            );
            if (confirmed !== 'Yes') {
                return;
            }
        }

        const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to remove CMake kit "${cmakeKit.name}"?`,
            'Yes', 'No'
        );

        if (confirmed === 'Yes') {
            this.kitManager.removeCMakeKit(cmakeKit.id);
            vscode.window.showInformationMessage(`CMake kit "${cmakeKit.name}" removed`);
        }
    }

    private getCMakeKitFromParameter(param?: CMakeKit | any): CMakeKit | undefined {
        if (!param) return undefined;
        if (param.config && param.configType === 'cmakeKit') return param.config as CMakeKit;
        if (param.path && param.name) return param as CMakeKit;
        return undefined;
    }

    async removeCompiler(compilerOrTreeItem?: Compiler | any): Promise<void> {
        const compiler = this.getCompilerFromParameter(compilerOrTreeItem);
        if (!compiler) {
            vscode.window.showErrorMessage('No compiler selected');
            return;
        }

        if (compiler.autoDetected) {
            vscode.window.showWarningMessage('Cannot remove auto-detected compiler');
            return;
        }

        // Check if compiler is used in any kit
        const kits = this.kitManager.getKits();
        const usedInKits = kits.filter(k => k.compiler?.id === compiler.id);
        
        if (usedInKits.length > 0) {
            const confirmed = await vscode.window.showWarningMessage(
                `Compiler "${compiler.name}" is used in ${usedInKits.length} kit(s). Remove anyway?`,
                'Yes', 'No'
            );
            if (confirmed !== 'Yes') {
                return;
            }
        }

        const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to remove compiler "${compiler.name}"?`,
            'Yes', 'No'
        );

        if (confirmed === 'Yes') {
            this.kitManager.removeCompiler(compiler.id);
            vscode.window.showInformationMessage(`Compiler "${compiler.name}" removed`);
        }
    }

    async removeDebugger(debuggerOrTreeItem?: Debugger | any): Promise<void> {
        const debuggerConfig = this.getDebuggerFromParameter(debuggerOrTreeItem);
        if (!debuggerConfig) {
            vscode.window.showErrorMessage('No debugger selected');
            return;
        }

        if (debuggerConfig.autoDetected) {
            vscode.window.showWarningMessage('Cannot remove auto-detected debugger');
            return;
        }

        // Check if debugger is used in any kit
        const kits = this.kitManager.getKits();
        const usedInKits = kits.filter(k => k.debugger?.id === debuggerConfig.id);
        
        if (usedInKits.length > 0) {
            const confirmed = await vscode.window.showWarningMessage(
                `Debugger "${debuggerConfig.name}" is used in ${usedInKits.length} kit(s). Remove anyway?`,
                'Yes', 'No'
            );
            if (confirmed !== 'Yes') {
                return;
            }
        }

        const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to remove debugger "${debuggerConfig.name}"?`,
            'Yes', 'No'
        );

        if (confirmed === 'Yes') {
            this.kitManager.removeDebugger(debuggerConfig.id);
            vscode.window.showInformationMessage(`Debugger "${debuggerConfig.name}" removed`);
        }
    }

    async removeQtVersion(qtVersionOrTreeItem?: QtVersion | any): Promise<void> {
        const qtVersion = this.getQtVersionFromParameter(qtVersionOrTreeItem);
        if (!qtVersion) {
            vscode.window.showErrorMessage('No Qt version selected');
            return;
        }

        if (qtVersion.autoDetected) {
            vscode.window.showWarningMessage('Cannot remove auto-detected Qt version');
            return;
        }

        // Check if Qt version is used in any kit
        const kits = this.kitManager.getKits();
        const usedInKits = kits.filter(k => k.qtVersion?.id === qtVersion.id);
        
        if (usedInKits.length > 0) {
            const confirmed = await vscode.window.showWarningMessage(
                `Qt version "${qtVersion.name}" is used in ${usedInKits.length} kit(s). Remove anyway?`,
                'Yes', 'No'
            );
            if (confirmed !== 'Yes') {
                return;
            }
        }

        const confirmed = await vscode.window.showWarningMessage(
            `Are you sure you want to remove Qt version "${qtVersion.name}"?`,
            'Yes', 'No'
        );

        if (confirmed === 'Yes') {
            this.kitManager.removeQtVersion(qtVersion.id);
            vscode.window.showInformationMessage(`Qt version "${qtVersion.name}" removed`);
        }
    }

    private getCompilerFromParameter(param?: Compiler | any): Compiler | undefined {
        if (!param) return undefined;
        if (param.config && param.configType === 'compiler') return param.config as Compiler;
        if (param.path && param.type) return param as Compiler;
        return undefined;
    }

    private getDebuggerFromParameter(param?: Debugger | any): Debugger | undefined {
        if (!param) return undefined;
        if (param.config && param.configType === 'debugger') return param.config as Debugger;
        if (param.path && param.type) return param as Debugger;
        return undefined;
    }

    private getQtVersionFromParameter(param?: QtVersion | any): QtVersion | undefined {
        if (!param) return undefined;
        if (param.config && param.configType === 'qtVersion') return param.config as QtVersion;
        if (param.qmakePath) return param as QtVersion;
        return undefined;
    }

    async configureProject(projectOrTreeItem?: QtProject | any): Promise<void> {
        const project = this.getProjectFromParameter(projectOrTreeItem);
        if (!project) {
            vscode.window.showErrorMessage('No project selected');
            return;
        }

        const kit = await this.selectKit();
        if (!kit) {
            return;
        }

        // Store project configuration in workspace settings
        const config = vscode.workspace.getConfiguration('novaQt');
        const projectConfigs = config.get<Record<string, string>>('projectKits', {});
        projectConfigs[project.proFile] = kit.id;
        await config.update('projectKits', projectConfigs, vscode.ConfigurationTarget.Workspace);

        vscode.window.showInformationMessage(`Project "${project.name}" configured with kit "${kit.name}"`);
    }
}

