# Nova Qt Extension

Un'estensione VS Code per la gestione completa di progetti Qt, con supporto per qmake, build, clean e gestione dei kit, simile a Qt Creator.

## Funzionalità

### Rilevamento Progetti
- Rilevamento automatico di progetti Qt (file `.pro` nella root del workspace)
- Aggiornamento automatico quando vengono aggiunti/rimossi file `.pro`
- Visualizzazione del kit associato a ciascun progetto

### Gestione Kit
- **Kits**: Combinazione di compiler, debugger, Qt version e CMake kit
- **Compilers**: Supporto per GCC, Clang, MSVC
- **Debuggers**: Supporto per GDB, LLDB, CDB
- **Qt Versions**: Gestione di versioni Qt multiple con percorso qmake
- **CMake Kits**: Supporto per kit CMake (opzionale)
- Auto-rilevamento di compilers, debuggers e Qt versions di sistema
- Creazione, modifica e rimozione di kit e configurazioni

### Comandi Progetto
- **Run qmake**: Esegue qmake sul progetto selezionato
- **Build**: Compila il progetto
- **Clean**: Pulisce i file compilati
- **Rebuild**: Esegue clean seguito da build
- **Configure Project**: Associa un kit a un progetto specifico

### Configurazioni
- Build system configurabile (make, ninja)
- Directory di build personalizzabile
- Kit salvati per progetto (persistente nel workspace)

## Requisiti

- VS Code 1.80.0 o superiore (o Cursor)
- Qt installato nel sistema
- qmake disponibile nel PATH o configurato nei kit

## Installazione

### Da sorgente
1. Clona il repository
2. Apri la cartella in VS Code
3. Esegui `npm install`
4. Premi F5 per avviare l'estensione in modalità debug

### Da pacchetto (quando disponibile)
1. Apri VS Code
2. Vai su Extensions
3. Cerca "Nova Qt Extension"
4. Installa

## Uso

### Interfaccia

L'estensione aggiunge una nuova tab **"Nova Qt"** nella sidebar con tre sezioni:

#### Qt Projects
Mostra tutti i progetti Qt rilevati nel workspace. Per ogni progetto puoi:
- Eseguire qmake (tasto destro → Run qmake)
- Compilare (tasto destro → Build)
- Pulire (tasto destro → Clean)
- Ricompilare (tasto destro → Rebuild)
- Configurare il kit (tasto destro → Configure Project)

#### Kits
Gestione dei kit disponibili:
- Aggiungere nuovo kit (icona +)
- Modificare kit esistente (tasto destro → Edit Kit)
- Rimuovere kit (tasto destro → Remove Kit)

#### Configuration
Gestione delle configurazioni base:
- **Compilers**: Aggiungere/rimuovere compilatori
- **Debuggers**: Aggiungere/rimuovere debugger
- **Qt Versions**: Aggiungere/rimuovere versioni Qt
- **CMake Kits**: Aggiungere/rimuovere kit CMake

### Configurazione

#### Impostazioni VS Code
L'estensione espone le seguenti impostazioni (disponibili in Settings):

- `novaQt.buildSystem`: Sistema di build da usare (`make` o `ninja`, default: `make`)
- `novaQt.defaultBuildDir`: Nome della directory di build (default: `build`)

#### Creazione Kit

1. Vai nella sezione **Kits**
2. Clicca sull'icona **+** per aggiungere un nuovo kit
3. Inserisci il nome del kit
4. Seleziona:
   - Compiler (opzionale ma consigliato)
   - Debugger (opzionale)
   - Qt Version (obbligatorio)
   - CMake Kit (opzionale)

#### Configurazione Progetto

1. Vai nella sezione **Qt Projects**
2. Tasto destro sul progetto → **Configure Project**
3. Seleziona il kit da associare al progetto
4. Il kit verrà salvato e usato automaticamente per i comandi successivi

## Sviluppo

### Struttura Progetto

```
nova_qt_extension/
├── src/
│   ├── extension.ts          # Punto di ingresso
│   ├── commands/             # Gestione comandi
│   ├── managers/             # Gestione progetti e kit
│   ├── models/               # Modelli dati
│   └── providers/            # Tree view providers
├── resources/                # Icone SVG
├── package.json              # Configurazione estensione
└── tsconfig.json             # Configurazione TypeScript
```

### Build

```bash
npm install
npm run compile
```

### Debug

Premi F5 in VS Code per avviare una nuova finestra con l'estensione caricata.

## Note

- Le configurazioni vengono salvate in `globalStorage` e persistono tra le sessioni
- I kit associati ai progetti vengono salvati nelle impostazioni del workspace
- L'auto-rilevamento cerca in percorsi comuni del sistema
- I percorsi non esistenti possono essere aggiunti manualmente (utile per cross-compilation)

## Licenza

[Da specificare]

