#!/bin/bash
# Script di compilazione per Nova Qt Extension
# Usa questo script se node non è disponibile in WSL

echo "Compilazione Nova Qt Extension..."
echo ""
echo "NOTA: Se node non è disponibile in WSL, compila da VS Code:"
echo "1. Apri VS Code nella cartella del progetto"
echo "2. Premi Ctrl+Shift+P (o Cmd+Shift+P su Mac)"
echo "3. Digita 'Tasks: Run Task'"
echo "4. Seleziona 'npm: compile'"
echo ""
echo "Oppure premi Ctrl+Shift+B per eseguire il task di build predefinito"
echo ""

# Prova a eseguire npm se disponibile
if command -v npm &> /dev/null; then
    npm run compile
elif [ -f "node_modules/.bin/tsc.cmd" ]; then
    echo "Trovato tsc.cmd, ma richiede ambiente Windows/Node"
    echo "Per favore compila da VS Code o da PowerShell/CMD su Windows"
else
    echo "Node/npm non trovato. Per favore compila da VS Code."
fi

