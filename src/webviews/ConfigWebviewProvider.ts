import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export class ConfigWebviewProvider {
    private static currentPanel: vscode.WebviewPanel | undefined = undefined;
    private static configType: 'compiler' | 'debugger' | 'qtVersion' | 'cmakeKit' | 'kit' | undefined = undefined;
    private static onSaveCallback: ((data: any) => void) | undefined = undefined;

    static showConfigPage(
        context: vscode.ExtensionContext,
        configType: 'compiler' | 'debugger' | 'qtVersion' | 'cmakeKit' | 'kit',
        existingData?: any,
        onSave?: (data: any) => void,
        additionalData?: any
    ): void {
        this.configType = configType;
        this.onSaveCallback = onSave;

        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        // If we already have a panel, show it
        if (this.currentPanel) {
            this.currentPanel.reveal(column);
            const mergedData = { ...existingData, ...additionalData };
            this.updateWebview(context, mergedData);
            return;
        }

        // Otherwise, create a new panel
        const panel = vscode.window.createWebviewPanel(
            'novaQtConfig',
            this.getTitle(configType),
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, 'resources'))]
            }
        );

        this.currentPanel = panel;
        const mergedData = { ...existingData, ...additionalData };
        this.updateWebview(context, mergedData);

        // Handle messages from the webview
        panel.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'save':
                        if (this.onSaveCallback) {
                            this.onSaveCallback(message.data);
                        }
                        panel.dispose();
                        break;
                    case 'cancel':
                        panel.dispose();
                        break;
                }
            },
            undefined,
            context.subscriptions
        );

        // Clean up when the panel is closed
        panel.onDidDispose(
            () => {
                this.currentPanel = undefined;
            },
            null,
            context.subscriptions
        );
    }

    private static updateWebview(context: vscode.ExtensionContext, data?: any): void {
        if (!this.currentPanel || !this.configType) {
            return;
        }

        this.currentPanel.webview.html = this.getWebviewContent(this.configType, data);
    }

    private static getTitle(configType: string): string {
        switch (configType) {
            case 'compiler':
                return 'Add Compiler';
            case 'debugger':
                return 'Add Debugger';
            case 'qtVersion':
                return 'Add Qt Version';
            case 'cmakeKit':
                return 'Add CMake Kit';
            case 'kit':
                return 'Add Kit';
            default:
                return 'Configuration';
        }
    }

    private static getWebviewContent(configType: string, data?: any): string {
        const formHtml = this.getFormHtml(configType, data);
        
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.getTitle(configType)}</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-editor-background);
            padding: 20px;
            margin: 0;
        }
        .form-group {
            margin-bottom: 20px;
        }
        label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        input[type="text"], select {
            width: 100%;
            padding: 8px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 2px;
            box-sizing: border-box;
        }
        input[type="text"]:focus, select:focus {
            outline: 1px solid var(--vscode-focusBorder);
            outline-offset: -1px;
        }
        .button-group {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-top: 30px;
        }
        button {
            padding: 8px 16px;
            border: none;
            border-radius: 2px;
            cursor: pointer;
            font-size: var(--vscode-font-size);
        }
        .btn-primary {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        .btn-primary:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
        .btn-secondary {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
        .btn-secondary:hover {
            background-color: var(--vscode-button-secondaryHoverBackground);
        }
        .help-text {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 5px;
        }
        .required {
            color: var(--vscode-errorForeground);
        }
    </style>
</head>
<body>
    <h2>${this.getTitle(configType)}</h2>
    <form id="configForm">
        ${formHtml}
        <div class="button-group">
            <button type="button" class="btn-secondary" onclick="cancel()">Cancel</button>
            <button type="submit" class="btn-primary">Save</button>
        </div>
    </form>

    <script>
        const vscode = acquireVsCodeApi();
        
        document.getElementById('configForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {};
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }
            vscode.postMessage({
                command: 'save',
                data: data
            });
        });

        function cancel() {
            vscode.postMessage({
                command: 'cancel'
            });
        }
    </script>
</body>
</html>`;
    }

    private static getFormHtml(configType: string, data?: any): string {
        const formData = data || {};
        
        switch (configType) {
            case 'compiler':
                return `
                    <div class="form-group">
                        <label for="name">Name <span class="required">*</span></label>
                        <input type="text" id="name" name="name" value="${this.escapeHtml(formData.name || '')}" required placeholder="GCC 13">
                        <div class="help-text">A descriptive name for this compiler</div>
                    </div>
                    <div class="form-group">
                        <label for="path">Path <span class="required">*</span></label>
                        <input type="text" id="path" name="path" value="${this.escapeHtml(formData.path || '')}" required placeholder="/usr/bin/gcc">
                        <div class="help-text">Full path to the compiler executable</div>
                    </div>
                    <div class="form-group">
                        <label for="type">Type <span class="required">*</span></label>
                        <select id="type" name="type" required>
                            <option value="GCC" ${formData.type === 'GCC' ? 'selected' : ''}>GCC</option>
                            <option value="Clang" ${formData.type === 'Clang' ? 'selected' : ''}>Clang</option>
                            <option value="MSVC" ${formData.type === 'MSVC' ? 'selected' : ''}>MSVC</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="version">Version (optional)</label>
                        <input type="text" id="version" name="version" value="${this.escapeHtml(formData.version || '')}" placeholder="13.2.0">
                    </div>
                `;
            
            case 'debugger':
                return `
                    <div class="form-group">
                        <label for="name">Name <span class="required">*</span></label>
                        <input type="text" id="name" name="name" value="${this.escapeHtml(formData.name || '')}" required placeholder="GDB">
                        <div class="help-text">A descriptive name for this debugger</div>
                    </div>
                    <div class="form-group">
                        <label for="path">Path <span class="required">*</span></label>
                        <input type="text" id="path" name="path" value="${this.escapeHtml(formData.path || '')}" required placeholder="/usr/bin/gdb">
                        <div class="help-text">Full path to the debugger executable</div>
                    </div>
                    <div class="form-group">
                        <label for="type">Type <span class="required">*</span></label>
                        <select id="type" name="type" required>
                            <option value="GDB" ${formData.type === 'GDB' ? 'selected' : ''}>GDB</option>
                            <option value="LLDB" ${formData.type === 'LLDB' ? 'selected' : ''}>LLDB</option>
                            <option value="CDB" ${formData.type === 'CDB' ? 'selected' : ''}>CDB</option>
                        </select>
                    </div>
                `;
            
            case 'qtVersion':
                return `
                    <div class="form-group">
                        <label for="name">Name <span class="required">*</span></label>
                        <input type="text" id="name" name="name" value="${this.escapeHtml(formData.name || '')}" required placeholder="Qt 5.15.9">
                        <div class="help-text">A descriptive name for this Qt version</div>
                    </div>
                    <div class="form-group">
                        <label for="qmakePath">qmake Path <span class="required">*</span></label>
                        <input type="text" id="qmakePath" name="qmakePath" value="${this.escapeHtml(formData.qmakePath || '')}" required placeholder="/opt/qt/bin/qmake">
                        <div class="help-text">Full path to the qmake executable</div>
                    </div>
                    <div class="form-group">
                        <label for="version">Version <span class="required">*</span></label>
                        <input type="text" id="version" name="version" value="${this.escapeHtml(formData.version || '')}" required placeholder="5.15.9">
                        <div class="help-text">Qt version number (e.g., 5.15.9)</div>
                    </div>
                `;
            
            case 'cmakeKit':
                return `
                    <div class="form-group">
                        <label for="name">Name <span class="required">*</span></label>
                        <input type="text" id="name" name="name" value="${this.escapeHtml(formData.name || '')}" required placeholder="CMake Kit 1">
                        <div class="help-text">A descriptive name for this CMake kit</div>
                    </div>
                    <div class="form-group">
                        <label for="path">CMake Path <span class="required">*</span></label>
                        <input type="text" id="path" name="path" value="${this.escapeHtml(formData.path || '')}" required placeholder="/usr/bin/cmake">
                        <div class="help-text">Full path to the CMake executable</div>
                    </div>
                    <div class="form-group">
                        <label for="version">Version (optional)</label>
                        <input type="text" id="version" name="version" value="${this.escapeHtml(formData.version || '')}" placeholder="3.20.0">
                    </div>
                `;
            
            case 'kit':
                // Kit form will be handled separately as it needs dynamic options
                return `
                    <div class="form-group">
                        <label for="name">Kit Name <span class="required">*</span></label>
                        <input type="text" id="name" name="name" value="${this.escapeHtml(formData.name || '')}" required placeholder="My Kit">
                        <div class="help-text">A descriptive name for this kit</div>
                    </div>
                    <div class="form-group">
                        <label for="compilerId">Compiler (optional)</label>
                        <select id="compilerId" name="compilerId">
                            <option value="">None</option>
                            ${formData.compilers ? formData.compilers.map((c: any) => 
                                `<option value="${c.id}" ${formData.compilerId === c.id ? 'selected' : ''}>${this.escapeHtml(c.name)}</option>`
                            ).join('') : ''}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="debuggerId">Debugger (optional)</label>
                        <select id="debuggerId" name="debuggerId">
                            <option value="">None</option>
                            ${formData.debuggers ? formData.debuggers.map((d: any) => 
                                `<option value="${d.id}" ${formData.debuggerId === d.id ? 'selected' : ''}>${this.escapeHtml(d.name)}</option>`
                            ).join('') : ''}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="qtVersionId">Qt Version <span class="required">*</span></label>
                        <select id="qtVersionId" name="qtVersionId" required>
                            <option value="">Select Qt Version</option>
                            ${formData.qtVersions ? formData.qtVersions.map((q: any) => 
                                `<option value="${q.id}" ${formData.qtVersionId === q.id ? 'selected' : ''}>${this.escapeHtml(q.name)}</option>`
                            ).join('') : ''}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="cmakeKitId">CMake Kit (optional)</label>
                        <select id="cmakeKitId" name="cmakeKitId">
                            <option value="">None</option>
                            ${formData.cmakeKits ? formData.cmakeKits.map((c: any) => 
                                `<option value="${c.id}" ${formData.cmakeKitId === c.id ? 'selected' : ''}>${this.escapeHtml(c.name)}</option>`
                            ).join('') : ''}
                        </select>
                    </div>
                `;
            
            default:
                return '<p>Unknown configuration type</p>';
        }
    }

    private static escapeHtml(text: string): string {
        const map: { [key: string]: string } = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

