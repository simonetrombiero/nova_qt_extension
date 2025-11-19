export interface Compiler {
    id: string;
    name: string;
    path: string;
    type: 'GCC' | 'Clang' | 'MSVC';
    version?: string;
    autoDetected: boolean;
}

export interface Debugger {
    id: string;
    name: string;
    path: string;
    type: 'GDB' | 'LLDB' | 'CDB';
    autoDetected: boolean;
}

export interface QtVersion {
    id: string;
    name: string;
    qmakePath: string;
    version: string;
    autoDetected: boolean;
}

export interface CMakeKit {
    id: string;
    name: string;
    path: string;
    version?: string;
    autoDetected: boolean;
}

export interface Kit {
    id: string;
    name: string;
    compiler?: Compiler;
    debugger?: Debugger;
    qtVersion?: QtVersion;
    cmakeKit?: CMakeKit;
    deviceType?: string;
    sysroot?: string;
    environment?: Record<string, string>;
    autoDetected: boolean;
}

