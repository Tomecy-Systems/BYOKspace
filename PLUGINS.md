# 🧩 Mosaicoder Plugin Developer Guide & API Reference

Willkommen im Plugin-Entwicklerhandbuch für **Mosaicoder** (VibeCoding)! 

Mit dem Mosaicoder Plugin-System kannst du benutzerdefinierte Erweiterungen schreiben, die nahtlos in die Benutzeroberfläche integriert werden:
- Eigene **Tabs und interaktive Panels in der Sidebar** (z.B. Markdown-Viewer, Todo-Listen, Git-Status).
- **Schnellzugriff-Schaltflächen in der Kopfleiste (Header)** für 1-Klick-Aktionen.
- Eigene **/slash-Befehle im KI-Chat** (z.B. `/refactor`, `/todos`, `/explain`).
- **Editor-Automatisierungen** (Code einfügen, modifizieren, auslesen).
- **Dateisystem-Interaktionen** mit dem geöffneten Projektordner.
- **Isolierter Speicher (LocalStorage)** für Einstellungen pro Plugin.
- **Systemweite Events** via EventBus.

---

## 🚀 Schnelleinstieg

Ein Mosaicoder-Plugin ist ein Standard-JavaScript-Modul (`.js`), das ein Konfigurationsobjekt exportiert.

### Das minimale Plugin

```javascript
export default {
  id: "com.developer.hello-world",
  name: "Hello World",
  version: "1.0.0",
  author: "Dein Name",
  description: "Ein erstes einfaches Plugin für Mosaicoder.",
  icon: "Sparkles",
  permissions: ["ui:toast"],

  activate(api) {
    api.ui.showToast("Hallo aus meinem ersten Plugin!", "success");
  },

  deactivate() {
    console.log("Plugin wurde deaktiviert.");
  }
};
```

---

## 📦 Wie installieren und deinstallieren Anwender dein Plugin?

1. Klicke im Mosaicoder-Header auf **"Plugins"**.
2. **Installieren:**
   - **Von URL:** Gib die direkte HTTPS-URL zu deiner `.js`-Datei an (z.B. GitHub Raw, Gist oder CDN).
   - **Lokale Datei:** Lade die `.js`-Datei via Drag & Drop oder Datei-Auswahldialog hoch.
   - **Entwickler-Studio:** Kopiere deinen Code direkt in den integrierten Code-Editor und klicke auf **"Live ausführen & installieren"**.
3. **Deinstallieren:**
   - Klicke im Tab **"Installiert"** beim entsprechenden Plugin auf das **Papierkorb-Symbol** (🗑️).
   - Das Plugin wird sofort gestoppt, alle UI-Slots und Event-Listener werden entfernt und der gespeicherte LocalStorage-Bereich wird restlos bereinigt.

---

## 🔒 Berechtigungssystem (Permissions)

Um Sicherheit und Transparenz für Anwender zu gewährleisten, deklarierst du im `permissions`-Array, welche APIs dein Plugin nutzt:

| Berechtigung | Beschreibung |
| :--- | :--- |
| `ui:sidebar` | Registriert eigene Tabs in der linken Seitenleiste |
| `ui:header` | Fügt Schnellzugriff-Schaltflächen in der Kopfleiste hinzu |
| `ui:toast` | Zeigt Benachrichtigungen (Toasts) an |
| `ui:modal` | Öffnet benutzerdefinierte Dialogfenster |
| `editor:read` | Liest die aktuell geöffnete Datei und deren Inhalt |
| `editor:write` | Fügt Text in den Code-Editor ein oder ersetzt ihn |
| `chat:commands` | Registriert eigene `/befehl` Slash-Commands im KI-Chat |
| `chat:context` | Liefert dynamischen Kontext für den KI-Prompt |
| `workspace:read`| Liest den Verzeichnisbaum und Projektdateien |
| `workspace:write`| Schreibt/erstellt Dateien (erfordert Bestätigung) |
| `storage` | Speichert Schlüssel-Wert-Paare im Browser |
| `events:listen` | Abonniert IDE-Ereignisse (z.B. `file:save`) |
| `events:emit` | Sendet benutzerdefinierte Ereignisse |

---

## 📚 Vollständige `PluginAPI` Referenz

Die `api`-Instanz wird deiner `activate(api)`-Methode übergeben:

### 1. `api.ui` (Benutzeroberfläche)

#### `api.ui.registerSidebarTab(config)`
Erstellt einen eigenen Tab in der linken Seitenleiste.
```javascript
const unregister = api.ui.registerSidebarTab({
  id: "my-panel",
  title: "Vorschau",
  icon: "Eye", // Icon: Eye, FileText, Sparkles, Code, Zap, Wrench, etc.
  render: (container) => {
    container.innerHTML = `<div class="p-4 text-white">Mein Panel Inhalt</div>`;
    // Optional: Aufräum-Funktion zurückgeben
    return () => {
      console.log("Panel unmounted");
    };
  }
});
```

#### `api.ui.registerHeaderAction(config)`
Platziert einen Button in der oberen Header-Leiste.
```javascript
const unregister = api.ui.registerHeaderAction({
  id: "format-code",
  title: "Formatieren",
  icon: "Zap",
  onClick: () => {
    api.ui.showToast("Code formatiert!", "success");
  }
});
```

#### `api.ui.showToast(message, type = 'info')`
Zeigt eine Toast-Meldung am unteren rechten Bildschirmrand an (`'info'`, `'success'`, `'warning'`, `'error'`).
```javascript
api.ui.showToast("Datei erfolgreich exportiert!", "success");
```

---

### 2. `api.editor` (Code-Editor)

#### `api.editor.getActiveFile()`
Gibt Informationen über die aktuell geöffnete Datei zurück.
```javascript
const file = api.editor.getActiveFile();
// { name: "App.jsx", path: "src/App.jsx", content: "..." }
```

#### `api.editor.insertText(text)`
Fügt Text an das Ende bzw. in die aktive Datei ein.
```javascript
api.editor.insertText("// Generiert durch Plugin\n");
```

#### `api.editor.replaceSelection(text)`
Ersetzt den gesamten Dateiinhalt der aktiven Datei.
```javascript
api.editor.replaceSelection(newContent);
```

---

### 3. `api.chat` (KI-Chat Erweiterungen)

#### `api.chat.registerSlashCommand(config)`
Registriert einen Slash-Command für den KI-Chat.
```javascript
api.chat.registerSlashCommand({
  name: "stats",
  description: "Zeigt Statistiken der offenen Datei",
  execute: (args, context) => {
    const file = api.editor.getActiveFile();
    if (!file) return "Keine Datei geöffnet.";
    const lines = file.content.split('\n').length;
    return `📊 **Datei-Statistiken für ${file.name}**\n- Zeilen: ${lines}\n- Zeichen: ${file.content.length}`;
  }
});
```

#### `api.chat.injectPromptContext(fn)`
Erweitert jeden an die KI gesendeten Prompt um zusätzlichen dynamischen Kontext.
```javascript
api.chat.injectPromptContext(({ activeFile }) => {
  return `Aktive Programmiersprache: ${activeFile?.name.split('.').pop() || 'Unbekannt'}`;
});
```

---

### 4. `api.workspace` (Projektdateien)

#### `api.workspace.getFiles()`
Gibt den Verzeichnisbaum des geöffneten Projekts zurück.

#### `api.workspace.readFile(path)`
Liest den Inhalt einer Datei im Projekt.
```javascript
const text = await api.workspace.readFile("package.json");
```

#### `api.workspace.writeFile(path, content)`
Erstellt oder aktualisiert eine Datei auf der Festplatte (fordert eine Benutzerbestätigung an).
```javascript
await api.workspace.writeFile("CHANGELOG.md", "# Changelog\n- Neues Update");
```

---

### 5. `api.storage` (Persistenter Speicher)

Jedem Plugin steht ein isolierter Bereich im `localStorage` zur Verfügung:
```javascript
// Wert speichern
api.storage.set("theme", "dark");
api.storage.set("userOptions", { autoSave: true });

// Wert lesen
const theme = api.storage.get("theme", "defaultTheme");

// Schlüssel löschen
api.storage.remove("theme");
```
*Hinweis:* Bei Deinstallation des Plugins wird der gesamte Speicherbereich dieses Plugins automatisch gelöscht.

---

### 6. `api.events` (EventBus)

Reagiere auf System-Events oder tausche Daten mit anderen Komponenten aus:
```javascript
// Auf Speichern reagieren
const unregisterEvent = api.events.on("file:save", ({ path, content }) => {
  console.log(`Datei gespeichert: ${path}`);
});

// Eigenes Event senden
api.events.emit("my-plugin:ping", { timestamp: Date.now() });
```

---

## 💡 Drei Praxisbeispiele zum Kopieren

### Beispiel 1: Dokument-Statistik & Markdown-Preview Panel
```javascript
export default {
  id: "community.doc-stats",
  name: "Document Stats & Word Counter",
  version: "1.0.0",
  author: "Community",
  description: "Echtzeit-Zeichenzähler und Zeilenzähler in der Seitenleiste.",
  icon: "FileText",
  permissions: ["ui:sidebar", "editor:read", "events:listen"],

  activate(api) {
    api.ui.registerSidebarTab({
      id: "stats-panel",
      title: "Statistiken",
      icon: "FileText",
      render: (container) => {
        const renderStats = () => {
          const file = api.editor.getActiveFile();
          if (!file) {
            container.innerHTML = `<div class="p-4 text-xs text-gray-500">Keine Datei geöffnet.</div>`;
            return;
          }

          const lines = file.content ? file.content.split('\n').length : 0;
          const words = file.content ? file.content.trim().split(/\s+/).filter(Boolean).length : 0;
          const chars = file.content ? file.content.length : 0;

          container.innerHTML = `
            <div style="padding: 16px; font-family: sans-serif; color: #e5e7eb;">
              <h3 style="font-size: 13px; font-weight: 600; color: #fff; margin-bottom: 12px; border-bottom: 1px solid #374151; padding-bottom: 6px;">
                📄 ${file.name}
              </h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <div style="background: #1f2937; padding: 8px; border-radius: 6px; text-align: center;">
                  <div style="font-size: 18px; font-weight: bold; color: #a855f7;">${lines}</div>
                  <div style="font-size: 10px; color: #9ca3af;">Zeilen</div>
                </div>
                <div style="background: #1f2937; padding: 8px; border-radius: 6px; text-align: center;">
                  <div style="font-size: 18px; font-weight: bold; color: #ec4899;">${words}</div>
                  <div style="font-size: 10px; color: #9ca3af;">Wörter</div>
                </div>
              </div>
              <div style="margin-top: 10px; font-size: 11px; color: #9ca3af; text-align: center;">
                Gesamtzeichen: <span style="color: #fff; font-family: monospace;">${chars}</span>
              </div>
            </div>
          `;
        };

        renderStats();
        return api.events.on("editor:change", renderStats);
      }
    });
  }
};
```

---

### Beispiel 2: Entwickler KI-Slash-Commands Pack (`/todos`, `/refactor`)
```javascript
export default {
  id: "community.dev-slash-commands",
  name: "Developer Slash Commands Pack",
  version: "1.0.0",
  author: "Community",
  description: "Fügt nützliche Chat-Befehle wie /todos und /stats hinzu.",
  icon: "Terminal",
  permissions: ["chat:commands", "editor:read"],

  activate(api) {
    // /todos Befehl: Findet alle TODO / FIXME Kommentare in der offenen Datei
    api.chat.registerSlashCommand({
      name: "todos",
      description: "Sucht alle TODO- und FIXME-Kommentare in der aktuellen Datei",
      execute: () => {
        const file = api.editor.getActiveFile();
        if (!file || !file.content) return "Keine Datei geöffnet.";

        const lines = file.content.split('\n');
        const todos = [];

        lines.forEach((line, index) => {
          if (line.includes('TODO') || line.includes('FIXME')) {
            todos.push(`- **Zeile ${index + 1}:** \`${line.trim()}\``);
          }
        });

        if (todos.length === 0) {
          return `Keine TODOs oder FIXMEs in **${file.name}** gefunden! 🎉`;
        }

        return `### 📋 Gefundene Aufgaben in ${file.name}:\n\n${todos.join('\n')}`;
      }
    });
  }
};
```

---

### Beispiel 3: Quick Code Snippets & Quick Stamp
```javascript
export default {
  id: "community.snippets",
  name: "Quick Snippet Stamps",
  version: "1.0.0",
  author: "Community",
  description: "Fügt Standard-Header oder Notizen mit 1 Klick ein.",
  icon: "Zap",
  permissions: ["ui:header", "editor:write", "editor:read"],

  activate(api) {
    api.ui.registerHeaderAction({
      id: "stamp-header",
      title: "Header Stamp",
      icon: "Zap",
      onClick: () => {
        const file = api.editor.getActiveFile();
        if (!file) {
          api.ui.showToast("Öffne zuerst eine Datei!", "warning");
          return;
        }

        const date = new Date().toISOString().split('T')[0];
        const stamp = `/**\n * @file ${file.name}\n * @created ${date}\n */\n\n`;
        api.editor.insertText(stamp);
        api.ui.showToast("Header-Stempel eingefügt!", "success");
      }
    });
  }
};
```
