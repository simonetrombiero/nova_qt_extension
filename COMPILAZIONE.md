# Istruzioni per la Compilazione

## Metodo 1: Da VS Code/Cursor (Consigliato)

1. Apri VS Code o Cursor nella cartella del progetto
2. Premi **Ctrl+Shift+B** (o **Cmd+Shift+B** su Mac) per eseguire il task di build
3. Oppure:
   - Premi **Ctrl+Shift+P** (o **Cmd+Shift+P** su Mac)
   - Digita "Tasks: Run Task"
   - Seleziona "npm: compile"

## Metodo 2: Da Terminale (se Node è disponibile)

```bash
npm run compile
```

## Metodo 3: Da PowerShell/CMD su Windows

Se stai usando WSL ma Node è installato su Windows:

```powershell
cd \\wsl.localhost\Ubuntu\home\simone\Workspace\nova_qt_extension
npm run compile
```

## Verifica Compilazione

Dopo la compilazione, dovresti vedere una cartella `out/` con i file JavaScript compilati:

```
out/
├── extension.js
├── commands/
├── managers/
├── models/
└── providers/
```

## Debug

Per testare l'estensione:

1. Premi **F5** in VS Code/Cursor
2. Si aprirà una nuova finestra "Extension Development Host"
3. In quella finestra, apri un workspace con progetti Qt (file `.pro`)
4. Cerca la tab "Nova Qt" nella sidebar

## Note

- Se vedi errori di compilazione, verifica che tutte le dipendenze siano installate: `npm install`
- I file TypeScript sono in `src/`, i file compilati vanno in `out/`
- La compilazione genera anche i source map per il debugging

