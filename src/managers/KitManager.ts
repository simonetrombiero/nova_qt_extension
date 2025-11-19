import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { Kit, Compiler, Debugger, QtVersion, CMakeKit } from '../models/Kit';

export class KitManager {
    private kits: Kit[] = [];
    private compilers: Compiler[] = [];
    private debuggers: Debugger[] = [];
    private qtVersions: QtVersion[] = [];
    private cmakeKits: CMakeKit[] = [];

    private _onDidChangeKits = new vscode.EventEmitter<void>();
    readonly onDidChangeKits = this._onDidChangeKits.event;

    constructor(private context: vscode.ExtensionContext) {
        this.loadConfiguration();
        this.autoDetect();
    }

    private getConfigPath(): string {
        return path.join(this.context.globalStorageUri.fsPath, 'nova-qt-config.json');
    }

    private loadConfiguration(): void {
        const configPath = this.getConfigPath();
        
        if (!fs.existsSync(configPath)) {
            return;
        }

        try {
            const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            this.kits = data.kits || [];
            this.compilers = data.compilers || [];
            this.debuggers = data.debuggers || [];
            this.qtVersions = data.qtVersions || [];
            this.cmakeKits = data.cmakeKits || [];
        } catch (error) {
            console.error('Error loading configuration:', error);
        }
    }

    private saveConfiguration(): void {
        const configPath = this.getConfigPath();
        const configDir = path.dirname(configPath);
        
        if (!fs.existsSync(configDir)) {
            fs.mkdirSync(configDir, { recursive: true });
        }

        const data = {
            kits: this.kits,
            compilers: this.compilers,
            debuggers: this.debuggers,
            qtVersions: this.qtVersions,
            cmakeKits: this.cmakeKits
        };

        fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
        this._onDidChangeKits.fire();
    }

    private async autoDetect(): Promise<void> {
        // Auto-detect system compilers
        await this.autoDetectCompilers();
        
        // Auto-detect system debuggers
        await this.autoDetectDebuggers();
        
        // Auto-detect Qt versions
        await this.autoDetectQtVersions();
        
        this._onDidChangeKits.fire();
    }

    private async autoDetectCompilers(): Promise<void> {
        const commonPaths = [
            '/usr/bin/gcc',
            '/usr/bin/g++',
            '/usr/bin/clang',
            '/usr/bin/clang++',
            '/bin/gcc',
            '/bin/g++'
        ];

        for (const compilerPath of commonPaths) {
            if (fs.existsSync(compilerPath)) {
                const name = path.basename(compilerPath);
                const type = name.includes('clang') ? 'Clang' : 'GCC';
                const id = `auto-${name}-${compilerPath}`;

                if (!this.compilers.find(c => c.id === id)) {
                    this.compilers.push({
                        id,
                        name: `${type} (${name})`,
                        path: compilerPath,
                        type: type as 'GCC' | 'Clang',
                        autoDetected: true
                    });
                }
            }
        }
    }

    private async autoDetectDebuggers(): Promise<void> {
        const commonPaths = [
            '/usr/bin/gdb',
            '/bin/gdb',
            '/usr/bin/lldb',
            '/bin/lldb'
        ];

        for (const debuggerPath of commonPaths) {
            if (fs.existsSync(debuggerPath)) {
                const name = path.basename(debuggerPath);
                const type = name === 'lldb' ? 'LLDB' : 'GDB';
                const id = `auto-${name}-${debuggerPath}`;

                if (!this.debuggers.find(d => d.id === id)) {
                    this.debuggers.push({
                        id,
                        name: `${type} at ${debuggerPath}`,
                        path: debuggerPath,
                        type: type as 'GDB' | 'LLDB',
                        autoDetected: true
                    });
                }
            }
        }
    }

    private async autoDetectQtVersions(): Promise<void> {
        // Common Qt installation paths
        const commonPaths = [
            '/usr/bin/qmake',
            '/usr/lib/qt5/bin/qmake',
            '/usr/lib/qt6/bin/qmake',
            '/opt/qt*/bin/qmake',
            process.env.QTDIR ? path.join(process.env.QTDIR, 'bin', 'qmake') : null
        ].filter(Boolean) as string[];

        for (const qmakePath of commonPaths) {
            if (fs.existsSync(qmakePath)) {
                const id = `auto-qt-${qmakePath}`;
                
                if (!this.qtVersions.find(q => q.id === id)) {
                    // Try to get version from qmake
                    const version = await this.getQtVersion(qmakePath);
                    
                    this.qtVersions.push({
                        id,
                        name: `Qt ${version || 'Unknown'} (System)`,
                        qmakePath,
                        version: version || 'Unknown',
                        autoDetected: true
                    });
                }
            }
        }
    }

    private async getQtVersion(qmakePath: string): Promise<string | null> {
        try {
            const { exec } = require('child_process');
            return new Promise((resolve) => {
                exec(`"${qmakePath}" -v`, (error: any, stdout: string) => {
                    if (error) {
                        resolve(null);
                        return;
                    }
                    const match = stdout.match(/Qt version (\d+\.\d+\.\d+)/);
                    resolve(match ? match[1] : null);
                });
            });
        } catch {
            return null;
        }
    }

    // Getters
    getKits(): Kit[] {
        return this.kits;
    }

    getCompilers(): Compiler[] {
        return this.compilers;
    }

    getDebuggers(): Debugger[] {
        return this.debuggers;
    }

    getQtVersions(): QtVersion[] {
        return this.qtVersions;
    }

    getCMakeKits(): CMakeKit[] {
        return this.cmakeKits;
    }

    // Add methods
    addKit(kit: Kit): void {
        this.kits.push(kit);
        this.saveConfiguration();
    }

    addCompiler(compiler: Compiler): void {
        this.compilers.push(compiler);
        this.saveConfiguration();
    }

    addDebugger(debuggerConfig: Debugger): void {
        this.debuggers.push(debuggerConfig);
        this.saveConfiguration();
    }

    addQtVersion(qtVersion: QtVersion): void {
        this.qtVersions.push(qtVersion);
        this.saveConfiguration();
    }

    addCMakeKit(cmakeKit: CMakeKit): void {
        this.cmakeKits.push(cmakeKit);
        this.saveConfiguration();
    }

    // Remove methods
    removeKit(kitId: string): void {
        this.kits = this.kits.filter(k => k.id !== kitId);
        this.saveConfiguration();
    }

    removeCompiler(compilerId: string): void {
        this.compilers = this.compilers.filter(c => c.id !== compilerId);
        this.saveConfiguration();
    }

    removeDebugger(debuggerId: string): void {
        this.debuggers = this.debuggers.filter(d => d.id !== debuggerId);
        this.saveConfiguration();
    }

    removeQtVersion(qtVersionId: string): void {
        this.qtVersions = this.qtVersions.filter(q => q.id !== qtVersionId);
        this.saveConfiguration();
    }

    removeCMakeKit(cmakeKitId: string): void {
        this.cmakeKits = this.cmakeKits.filter(c => c.id !== cmakeKitId);
        this.saveConfiguration();
    }

    // Update methods
    updateKit(kit: Kit): void {
        const index = this.kits.findIndex(k => k.id === kit.id);
        if (index >= 0) {
            this.kits[index] = kit;
            this.saveConfiguration();
        }
    }
}

