# Changelog

All notable changes to Nova Qt Extension will be documented in this file.

## [0.1.0] - 2024-11-17

### Added
- Rilevamento automatico di progetti Qt (file `.pro`)
- Gestione completa dei kit (compilers, debuggers, Qt versions, CMake kits)
- Comandi per qmake, build, clean, rebuild
- Interfaccia dedicata nella sidebar con tre sezioni:
  - Qt Projects
  - Kits
  - Configuration
- Auto-rilevamento di compilers, debuggers e Qt versions di sistema
- Configurazione kit per progetto (salvata nel workspace)
- Supporto per build system configurabile (make, ninja)
- Directory di build personalizzabile
- Visualizzazione kit associato ai progetti
- Comandi per aggiungere/rimuovere compilers, debuggers, Qt versions
- Validazione percorsi e gestione errori
- Persistenza configurazioni tra sessioni

### Features
- Tab dedicata "Nova Qt" nella sidebar
- Tree view per progetti, kit e configurazioni
- Menu contestuali per tutte le operazioni
- Configurazioni VS Code per personalizzazione

