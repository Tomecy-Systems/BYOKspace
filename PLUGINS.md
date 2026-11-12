# 🧩 Mosaicoder Plugin Developer Guide & API Reference

Willkommen in der offiziellen, ausführlichen Entwicklerdokumentation für das **Mosaicoder (VibeCoding)** Plugin-Ökosystem!

Das Plugin-System ermöglicht es Entwicklern, die Weboberfläche, den KI-Chat, den Code-Editor und das lokale Dateisystem um mächtige, maßgeschneiderte Funktionen zu erweitern. Plugins laufen als sichere, sandboxed JavaScript-Module direkt im Browser des Anwenders.

---

## 📑 Inhaltsverzeichnis

- [Architektur & Sicherheitskonzept](#-architektur--sicherheitskonzept)
- [Plugin-Manifest & Lebenszyklus](#-plugin-manifest--lebenszyklus)
- [Berechtigungssystem (Permissions)](#-berechtigungssystem-permissions)
- [Ausführliche API-Referenz (`api.*`)](#-ausführliche-api-referenz-api)
  - [1. `api.ui` – Benutzeroberfläche](#1-apiui--benutzeroberfläche)
  - [2. `api.editor` – Code-Editor](#2-apieditor--code-editor)
  - [3. `api.chat` – KI-Chat & Slash-Commands](#3-apichat--ki-chat--slash-commands)
  - [4. `api.workspace` – Lokales Dateisystem](#4-apiworkspace--lokales-dateisystem)
  - [5. `api.storage` – Isolierter Speicher](#5-apistorage--isolierter-speicher)
  - [6. `api.events` – Globaler EventBus](#6-apievents--globaler-eventbus)
- [Schritt-für-Schritt: Dein erstes Plugin erstellen](#-schritt-für-schritt-dein-erstes-plugin-erstellen)
- [Praxisbeispiele zum Kopieren & Anpassen](#-praxisbeispiele-zum-kopieren--anpassen)
  - [Beispiel 1: Markdown-Previewer & Dokument-Statistik](#beispiel-1-markdown-previewer--dokument-statistik)
  - [Beispiel 2: Entwickler Slash-Command Pack (`/todos`, `/summary`)](#beispiel-2-entwickler-slash-command-pack-todos-summary)
  - [Beispiel 3: Code-Snippets & Header-Stamp mit Modal](#beispiel-3-code-snippets--header-stamp-mit-modal)
  - [Beispiel 4: Git / File-Watch Event Logger](#beispiel-4-git--file-watch-event-logger)
- [Verteilung & Installation für Anwender](#-verteilung--installation-für-anwender)
- [Best Practices & Troubleshooting](#-best-practices--troubleshooting)

---

## 🛡️ Architektur & Sicherheitskonzept

Mosaicoder legt höchsten Wert auf Nutzertransparenz und Datensicherheit:

1. **Isolierte Iframe-Sandbox für externe Plugins:** Nicht-verifizierte Plugins (per URL, Datei oder Code-Paste) laufen standardmäßig in einem `<iframe sandbox="allow-scripts">` ohne `allow-same-origin` – vollständig getrennt vom Parent-DOM, `localStorage` (API-Keys) und `IndexedDB`. Die Kommunikation erfolgt über eine berechtigungsgeprüfte `postMessage`-RPC-Brücke; UI-Ausgaben werden vor dem Einfügen sanitisiert.
2. **Granulare Permissions:** Jede API-Methode (z. B. Zugriff auf den Editor, das Dateisystem, KI oder Dialoge) setzt voraus, dass das Plugin die entsprechende Berechtigung im Manifest deklariert hat und der Nutzer diese beim Installieren bestätigt.
3. **Menschliche Freigabe bei Schreibzugriffen:** Wenn ein Plugin über `api.workspace.writeFile` Dateien auf der Festplatte des Nutzers anlegt oder überschreibt, fordert das System eine explizite Bestätigung des Anwenders an.
4. **Isolierter Speicherbereich:** Plugins teilen keinen globalen Zustand. Jedes Plugin erhält einen isolierten `localStorage`-Namespace (`mosaicoder_plugin_data:<id>:`).
5. **Automatischer Lifecycle Cleanup:** Beim Deaktivieren oder Deinstallieren eines Plugins werden alle UI-Elemente, Event-Listener, Slash-Commands und Prompt-Injektoren rückstandslos aus der App entfernt.

---

## 📋 Plugin-Manifest & Lebenszyklus

Ein Mosaicoder-Plugin ist ein Standard-ES-Modul (`.js`), das ein JavaScript-Objekt als `default export` bereitstellt.

### Manifest-Schnittstelle

```javascript
export default {
  // Pflichtfelder:
  id: "com.example.mein-plugin",     // Eindeutige ID (Buchstaben, Zahlen, Punkte, Bindestriche)
  name: "Mein Plugin Name",          // Anzeigename in der Plugin-Verwaltung
  version: "1.0.0",                  // Semantische Versionsnummer
  activate: function(api) { ... },   // Startfunktion beim Laden/Aktivieren

  // Optionale Metadaten:
  author: "Dein Name",               // Autor oder GitHub-Handle
  description: "Kurzbeschreibung",  // Beschreibung der Funktion
  icon: "Sparkles",                  // Lucide-Icon-Name (z. B. FileText, Terminal, Code, Eye, Zap, Sparkles)
  permissions: [ ... ],              // Liste erforderlicher Berechtigungen (siehe Tabelle unten)
  homepage: "https://...",           // Optional: Projekt- oder Produktseite
  updateUrl: "https://.../plugin.js",// Optional: Direkte HTTPS-URL für 1-Klick-Updates
  minAppVersion: "2.5.0",            // Optional: Minimale Mosaicoder-Version
  pricing: "free",                   // Optional: "free" | "pro"
  tags: ["Editor", "Workflow"],      // Optional: Such-Tags im Katalog

  // Optionale Cleanup-Funktion:
  deactivate: function() { ... }     // Wird beim Ausschalten/Deinstallieren aufgerufen
};
```

### Der Lebenszyklus

1. **Installation:** Der Code wird via Blob-URL dynamisch importiert (`import()`) und gegen das Schema validiert.
2. **Aktivierung (`activate(api)`):** Das Plugin erhält eine zugeschnittene `api`-Instanz. Es registriert Sidebar-Tabs, Header-Buttons, Commands oder Event-Listener.
3. **Ausführung:** Das Plugin reagiert auf UI-Aktionen, Events oder Chat-Befehle.
4. **Deaktivierung / Deinstallation (`deactivate()`):** Die App räumt automatisch alle vom Plugin registrierten Listener und UI-Komponenten auf. Die optionale `deactivate()`-Methode kann für eigene Aufräumarbeiten (z. B. `clearInterval`) genutzt werden.

---

## 🔒 Berechtigungssystem (Permissions)

Trage die benötigten Berechtigungen in das `permissions`-Array deines Manifests ein:

| Berechtigung | API-Gruppe | Beschreibung & Befugnis |
| :--- | :--- | :--- |
| `ui:sidebar` | `api.ui` | Erstellt eigene interaktive Tabs in der linken Seitenleiste |
| `ui:header` | `api.ui` | Platziert Schnellzugriff-Schaltflächen in der oberen Kopfleiste |
| `ui:toast` | `api.ui` | Zeigt Benachrichtigungen und Status-Meldungen an |
| `ui:modal` | `api.ui` | Öffnet benutzerdefinierte Dialogfenster (Modals) |
| `ui:stage` | `api.ui` | Registriert eigene Vollbild-/Hauptansichten in der Header-Leiste |
| `ui:settings` | `api.ui` | Fügt einen eigenen Konfigurationsbereich in den Einstellungen hinzu |
| `editor:read` | `api.editor` | Liest Name, Pfad und Inhalt der aktuell im Editor geöffneten Datei |
| `editor:write` | `api.editor` | Fügt Text an der aktuellen Cursorposition ein oder ersetzt Dateiinhalt |
| `chat:commands` | `api.chat` | Registriert eigene `/slash`-Befehle im KI-Chat |
| `chat:context` | `api.chat` | Injiziert dynamische Kontextdaten in jeden KI-Prompt |
| `chat:websearch` | `api.chat` | Stellt eine Live-Websuche-Quelle für den KI-Chat bereit |
| `ai:invoke` | `api.ai` | Führt eigene KI-Anfragen über das konfigurierte API-Profil aus |
| `ai:tools` | `api.ai` | Registriert eigene Tool-Aufrufe für den KI-Coding-Partner |
| `image:read` | `api.image` | Liest Bild-Historie, aktives Bild und registrierte Presets |
| `image:generate` | `api.image` | Erzeugt Bilder über das Image-Profil und registriert Style-Packs |
| `workspace:read`| `api.workspace` | Liest Verzeichnisbäume und Inhalte von Projektdateien von der Festplatte |
| `workspace:write`| `api.workspace`| Erstellt oder überschreibt Dateien im Projektordner (erfordert Nutzerbestätigung) |
| `storage` | `api.storage` | Speichert persistente Einstellungen im isolierten Browser-Speicher |
| `events:listen` | `api.events` | Reagiert auf System-Events (z. B. `file:save`, `editor:change`) |
| `events:emit` | `api.events` | Sendet benutzerdefinierte Ereignisse an andere Plugins oder Core |

> [!NOTE]
> Ruft ein Plugin eine API auf, für die keine Berechtigung deklariert ist, wird der Aufruf sicher ignoriert und eine Warnung im Konsolen-Log ausgegeben.

---

## 📚 Ausführliche API-Referenz (`api.*`)

### 1. `api.ui` – Benutzeroberfläche

#### `api.ui.registerSidebarTab(config)`
*Erfordert:* `ui:sidebar`  
Erstellt einen neuen Tab in der linken Seitenleiste von Mosaicoder.

```javascript
const unregister = api.ui.registerSidebarTab({
  id: "meine-seitenleiste",         // Eindeutige ID innerhalb des Plugins
  title: "Projekt-Notizen",         // Tooltip / Tab-Titel
  icon: "FileText",                 // Lucide-Icon: Eye, FileText, Sparkles, Terminal, Code, Wrench, Zap
  render: (container) => {
    // container ist ein natives HTML-Element (DOM-Knoten)
    container.innerHTML = `
      <div class="p-4 text-white">
        <h2 class="text-sm font-bold mb-2">Meine Notizen</h2>
        <textarea id="my-notes" class="w-full h-32 bg-gray-900 border border-gray-700 rounded p-2 text-xs"></textarea>
      </div>
    `;

    // Optional: Gib eine Aufräum-Funktion zurück
    return () => {
      console.log("Tab-Inhalt wurde zerstört.");
    };
  }
});
```

#### `api.ui.registerHeaderAction(config)`
*Erfordert:* `ui:header`  
Fügt einen Schnellzugriff-Button in die obere Header-Leiste ein.

```javascript
const unregister = api.ui.registerHeaderAction({
  id: "format-action",
  title: "Code aufräumen",          // Tooltip beim Hovern
  icon: "Zap",                     // Lucide-Icon-Name
  onClick: () => {
    api.ui.showToast("Code wurde aufgeräumt!", "success");
  }
});
```

#### `api.ui.showToast(message, type = 'info')`
*Erfordert:* keine (oder `ui:toast`)  
Zeigt eine animierte Benachrichtigung unten rechts im Bildschirm an.
- `type`: `'info'` | `'success'` | `'warning'` | `'error'`

```javascript
api.ui.showToast("Datei erfolgreich gespeichert!", "success");
```

#### `api.ui.openModal(modalConfig)`
*Erfordert:* `ui:modal`  
Öffnet ein zentriertes modales Dialogfenster.

```javascript
api.ui.openModal({
  title: "Einstellungen für mein Plugin",
  render: (container, closeModal) => {
    container.innerHTML = `
      <div class="space-y-4">
        <p class="text-xs text-gray-300">Hier können Optionen konfiguriert werden:</p>
        <button id="save-btn" class="px-3 py-1.5 bg-purple-600 rounded text-xs text-white">Speichern</button>
      </div>
    `;
    container.querySelector("#save-btn").onclick = () => {
      api.ui.showToast("Gespeichert!", "success");
      closeModal();
    };
  }
});
```

#### `api.ui.registerStageTab(tabConfig)`
*Erfordert:* `ui:stage`  
Fügt einen neuen Modus-Tab in der oberen Header-Leiste hinzu und rendert eine eigene Hauptansicht auf der Bühne.

```javascript
api.ui.registerStageTab({
  id: "diff-viewer",
  title: "Diff Viewer",
  icon: "Eye",
  render: (container) => {
    container.innerHTML = `<div class="p-6 text-white">Vollbild-Ansicht</div>`;
  }
});
```

#### `api.ui.registerSettingsPanel(panelConfig)`
*Erfordert:* `ui:settings`  
Fügt unter **Settings → Plugin-Einstellungen** einen eigenen Bereich hinzu (ideal für API-Optionen oder Pro-Lizenzkeys).

```javascript
api.ui.registerSettingsPanel({
  id: "pro-license",
  title: "Mein Pro-Plugin",
  description: "Lizenzkey & Workflow-Einstellungen",
  icon: "Sparkles",
  render: (container) => {
    container.innerHTML = `<div class="text-xs text-gray-300">Einstellungen...</div>`;
  }
});
```

---

### 2. `api.editor` – Code-Editor

#### `api.editor.getActiveFile()`
*Erfordert:* `editor:read`  
Gibt Metadaten und den vollständigen Quellcode der aktuell aktiven Editor-Datei zurück.

```javascript
const file = api.editor.getActiveFile();
if (file) {
  console.log(file.name);    // z. B. "App.jsx"
  console.log(file.path);    // z. B. "src/App.jsx"
  console.log(file.content); // Vollständiger Code-String
}
```

#### `api.editor.getSelection()`
*Erfordert:* `editor:read`  
Gibt den aktuell markierten Text und die Cursor-Position im aktiven Editor zurück (`{ text, from, to, line, col }`).

```javascript
const sel = api.editor.getSelection();
if (sel && sel.text) {
  console.log(`Auswahl (Zeile ${sel.line}):`, sel.text);
}
```

#### `api.editor.insertText(text)`
*Erfordert:* `editor:write`  
Fügt Text direkt an der aktuellen Cursor-Position ein (oder ersetzt eine bestehende Auswahl). Löst automatisch das Event `editor:change` aus.

```javascript
api.editor.insertText("\n// Automatisch hinzugefügter Kommentar");
```

#### `api.editor.replaceSelection(text)`
*Erfordert:* `editor:write`  
Ersetzt die aktuell markierte Textauswahl durch `text` (oder den gesamten Dateiinhalt, falls nichts markiert ist).

```javascript
api.editor.replaceSelection(formattedSnippet);
```

#### `api.editor.replaceContent(newContent)`
*Erfordert:* `editor:write`  
Ersetzt immer den gesamten Inhalt der aktuell geöffneten Datei durch `newContent`.

```javascript
api.editor.replaceContent(formattedFile);
```

---

### 3. `api.chat` – KI-Chat & Slash-Commands

#### `api.chat.registerSlashCommand(config)`
*Erfordert:* `chat:commands`  
Fügt einen `/befehl` zum KI-Chat hinzu. Tippt der Nutzer diesen Befehl ein, wird er lokal vom Plugin ausgeführt, anstatt das LLM abzufragen.

```javascript
api.chat.registerSlashCommand({
  name: "stats",                    // Aufruf über /stats
  description: "Berechnet Zeilen und Wörter der aktiven Datei",
  execute: (args, context) => {
    const file = api.editor.getActiveFile();
    if (!file) return "⚠️ Keine Datei geöffnet.";
    
    const lines = file.content.split('\n').length;
    return `📊 **Statistiken für ${file.name}**:\n- **Zeilen:** ${lines}\n- **Zeichen:** ${file.content.length}`;
  }
});
```

#### `api.chat.injectPromptContext(providerFn)`
*Erfordert:* `chat:context`  
Erlaubt es dem Plugin, bei jedem Aufruf der KI unsichtbar zusätzlichen Hintergrundkontext in den System-Prompt einzuspeisen.

```javascript
api.chat.injectPromptContext(({ activeFile }) => {
  return `[ZUSATZ-KONTEXT]: Beachte das Projekthandbuch Version 2.0.`;
});
```

---

### 4. `api.workspace` – Lokales Dateisystem

> [!IMPORTANT]
> Der Workspace-Zugriff operiert direkt auf der Festplatte des Nutzers über die Chromium File System Access API.

#### `api.workspace.getFiles()`
*Erfordert:* `workspace:read`  
Gibt den Verzeichnisbaum des geöffneten Projektordners als hierarchisches Node-Array zurück.

```javascript
const tree = api.workspace.getFiles();
// Jeder Node besitzt: { name, kind: 'file'|'directory', path, children: [...] }
```

#### `api.workspace.readFile(path)`
*Erfordert:* `workspace:read`  
Liest den Inhalt einer Datei aus dem Projektordner.

```javascript
try {
  const content = await api.workspace.readFile("package.json");
  const pkg = JSON.parse(content);
  console.log("Projekt-Version:", pkg.version);
} catch (err) {
  console.error("Datei konnte nicht gelesen werden:", err.message);
}
```

#### `api.workspace.writeFile(path, content)`
*Erfordert:* `workspace:write`  
Erstellt eine neue Datei oder überschreibt eine bestehende Datei auf der Festplatte.  
*Sicherheitsmerkmal:* Der Anwender erhält ein Browser-Bestätigungsfenster mit Angabe des Plugin-Namens und des Dateipfads.

```javascript
const success = await api.workspace.writeFile(
  "docs/API.md",
  "# Automatisch generierte Dokumentation\n..."
);
if (success) {
  api.ui.showToast("Dokumentation gespeichert!", "success");
}
```

---

### 5. `api.storage` – Isolierter Speicher

Jedes Plugin besitzt einen eigenen Key-Value-Speicher, der im `localStorage` des Nutzers abgelegt wird. Daten anderer Plugins können weder eingesehen noch überschrieben werden.

```javascript
// Speichern (Strings, Zahlen, Arrays, Objekte):
api.storage.set("autoFormat", true);
api.storage.set("customRules", ["rule1", "rule2"]);

// Auslesen (mit Fallback-Wert):
const autoFormat = api.storage.get("autoFormat", false);
const rules = api.storage.get("customRules", []);

// Löschen:
api.storage.remove("customRules");
```

---

### 6. `api.events` – Globaler EventBus

Der EventBus verbindet Plugins mit Kernereignissen der IDE und ermöglicht pluginübergreifende Kommunikation.

#### Unterstützte System-Events:

| Event | Payload | Wann wird es ausgelöst? |
| :--- | :--- | :--- |
| `file:save` | `{ path, content }` | Wenn der Nutzer oder die KI eine Datei auf der Festplatte speichert |
| `editor:change` | `{ path, content }` | Bei Inhaltsänderungen im aktiven Editor |
| `file:open` | `{ path }` | Wenn eine Datei im Editor geöffnet oder gewechselt wird |
| `chat:beforeSend` | `{ text, mode, role }` | Unmittelbar bevor eine Chat-Anfrage gesendet wird |
| `ai:response` | `{ content, model, role }` | Sobald eine KI-Antwort vollständig gestreamt wurde |
| `ai:toolCall` | `{ name, pluginId, isError, output }` | Wenn ein Plugin-Tool vom KI-Agenten ausgeführt wurde |
| `image:generated` | `{ mode, items }` | Nach erfolgreicher Bildgenerierung im Image Studio |
| `custom:*` | beliebig | Benutzerdefinierte Events zwischen Plugins |

```javascript
// Auf Ereignis lauschen:
const unregisterListener = api.events.on("file:save", ({ path }) => {
  console.log(`Datei gespeichert: ${path}`);
});

// Eigenes Ereignis aussenden:
api.events.emit("my-linter:done", { errorsFound: 0 });
```

---

### 7. `api.ai` – KI-Aufrufe & eigene Agenten-Tools

#### `api.ai.complete(options)` & `api.ai.stream(options)`
*Erfordert:* `ai:invoke`  
Führt KI-Anfragen direkt über das vom Nutzer konfigurierte BYOK-Profil aus.

```javascript
const res = await api.ai.stream({
  prompt: "Fasse diese Datei in 3 Punkten zusammen.",
  sysPrompt: "Antworte knapp auf Deutsch.",
  onDelta: (text) => console.log("Zwischenstand:", text)
});
console.log(res.content);
```

#### `api.ai.registerTool(toolConfig)`
*Erfordert:* `ai:tools`  
Registriert ein eigenes Funktions-Tool für den AI Coding Partner.

```javascript
api.ai.registerTool({
  name: "count_lines",
  description: "Zählt die Zeilen der aktuell geöffneten Datei.",
  parameters: { type: "object", properties: {} },
  execute: async (args, { activeFile }) => {
    if (!activeFile) return "Keine Datei geöffnet.";
    return `${activeFile.name}: ${activeFile.content.split("\\n").length} Zeilen`;
  }
});
```

---

### 8. `api.image` – Image Studio Hooks

#### `api.image.getHistory()` / `getActiveItem()` / `getPresets()`
*Erfordert:* `image:read`  
Liest generierte Bilder der aktuellen Session sowie registrierte Preset-Packs aus.

#### `api.image.registerPresetPack(packConfig)`
*Erfordert:* `image:generate`  
Fügt eigene Stil-Chips in das Image Studio (`PromptDock`) ein.

```javascript
api.image.registerPresetPack({
  id: "ecommerce-pack",
  name: "E-Commerce Pro",
  presets: [
    { label: "Studio White", style: "clean studio product photography, pure white background, softbox lighting" }
  ]
});
```

#### `api.image.generate(options)`
*Erfordert:* `image:generate`  
Startet eine Bildgenerierung über das konfigurierte Image-Profil und fügt das Ergebnis direkt in den Studio-Filmstrip ein.

```javascript
const items = await api.image.generate({
  prompt: "Minimalist glass perfume bottle, studio lighting",
  ratio: "1:1"
});
```

---

### 9. `api.license` – Lizenzprüfung für Pro-Plugins

Pro-Plugins können Lizenzschlüssel (über **LemonSqueezy** oder **Gumroad**) zustandslos über `/api/verify-license` prüfen und den Status isoliert im eigenen `PluginStorage` ablegen:

```javascript
const current = api.license.getStatus();
if (!current.valid) {
  const res = await api.license.verify({
    licenseKey: "XXXX-XXXX-XXXX-XXXX",
    provider: "lemonsqueezy", // oder "gumroad"
    productId: "123456"       // bei Gumroad erforderlich, bei LemonSqueezy optional zur Produktbindung
  });
  if (res.valid) {
    api.ui.showToast("Pro-Lizenz aktiviert!", "success");
  }
}
```

---

## 🛠️ Schritt-für-Schritt: Dein erstes Plugin erstellen

Folge diesen Schritten, um innerhalb von 2 Minuten ein Plugin zu schreiben und live zu testen:

1. Öffne Mosaicoder in deinem Chromium-Browser.
2. Klicke im oberen Header auf **"Plugins"** (Puzzle-Symbol).
3. Wechsle auf den Tab **"Entwickler-Studio"**.
4. Füge folgenden Code in den Editor ein:

```javascript
export default {
  id: "meine-erste-erweiterung",
  name: "Notizen & Quick-Alert",
  version: "1.0.0",
  author: "Dein Name",
  description: "Fügt einen Schnellbutton im Header hinzu.",
  icon: "Sparkles",
  permissions: ["ui:header", "ui:toast", "editor:read"],

  activate(api) {
    api.ui.registerHeaderAction({
      id: "quick-btn",
      title: "Aktive Datei prüfen",
      icon: "Sparkles",
      onClick: () => {
        const file = api.editor.getActiveFile();
        if (!file) {
          api.ui.showToast("Keine Datei im Editor geöffnet!", "warning");
          return;
        }
        api.ui.showToast(`Aktive Datei: ${file.name} (${file.content.length} Zeichen)`, "success");
      }
    });

    api.ui.showToast("Plugin erfolgreich aktiviert!", "info");
  },

  deactivate() {
    console.log("Plugin deaktiviert.");
  }
};
```

5. Klicke auf den Button **"Live ausführen & installieren"**.
6. Dein Button erscheint sofort in der oberen Leiste!

---

## 💡 Praxisbeispiele zum Kopieren & Anpassen

### Beispiel 1: Markdown-Previewer & Dokument-Statistik

Dieses Plugin registriert einen Sidebar-Tab mit Echtzeit-Zähler für Zeilen, Wörter und Zeichen der aktiven Datei:

```javascript
export default {
  id: "community.doc-stats",
  name: "Document Statistics & Word Counter",
  version: "1.0.0",
  author: "Community",
  description: "Zeigt Zeilen-, Wort- und Zeichenzähler in der Seitenleiste an.",
  icon: "FileText",
  permissions: ["ui:sidebar", "editor:read", "events:listen"],

  activate(api) {
    api.ui.registerSidebarTab({
      id: "stats-panel",
      title: "Dokument-Statistik",
      icon: "FileText",
      render: (container) => {
        const updateStats = () => {
          const file = api.editor.getActiveFile();
          if (!file) {
            container.innerHTML = `
              <div style="padding: 16px; color: #9ca3af; font-size: 12px; text-align: center;">
                Keine Datei geöffnet.
              </div>
            `;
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
                <div style="background: #1f2937; padding: 10px; border-radius: 8px; text-align: center; border: 1px solid #374151;">
                  <div style="font-size: 20px; font-weight: bold; color: #a855f7;">${lines}</div>
                  <div style="font-size: 10px; color: #9ca3af; text-transform: uppercase;">Zeilen</div>
                </div>
                <div style="background: #1f2937; padding: 10px; border-radius: 8px; text-align: center; border: 1px solid #374151;">
                  <div style="font-size: 20px; font-weight: bold; color: #ec4899;">${words}</div>
                  <div style="font-size: 10px; color: #9ca3af; text-transform: uppercase;">Wörter</div>
                </div>
              </div>
              <div style="margin-top: 12px; background: #111827; padding: 8px; border-radius: 6px; font-size: 11px; text-align: center; color: #9ca3af;">
                Zeichen gesamt: <strong style="color: #38bdf8;">${chars}</strong>
              </div>
            </div>
          `;
        };

        updateStats();

        // Automatisch aktualisieren, sobald sich der Editor ändert
        const unlisten = api.events.on("editor:change", updateStats);
        return unlisten;
      }
    });
  }
};
```

---

### Beispiel 2: Entwickler Slash-Command Pack (`/todos`, `/summary`)

Fügt nützliche Chatbefehle hinzu, um Aufgaben im Code aufzuspüren:

```javascript
export default {
  id: "community.dev-commands",
  name: "Developer Slash Commands",
  version: "1.1.0",
  author: "Community",
  description: "Erweitert den KI-Chat um die Befehle /todos und /path.",
  icon: "Terminal",
  permissions: ["chat:commands", "editor:read"],

  activate(api) {
    // 1. Befehl: /todos
    api.chat.registerSlashCommand({
      name: "todos",
      description: "Sucht alle TODO, FIXME und BUG Kommentare in der aktiven Datei",
      execute: () => {
        const file = api.editor.getActiveFile();
        if (!file || !file.content) return "⚠️ Öffne zuerst eine Codedatei!";

        const lines = file.content.split('\n');
        const tasks = [];

        lines.forEach((line, idx) => {
          if (/TODO|FIXME|BUG|HACK/i.test(line)) {
            tasks.push(`- **Zeile ${idx + 1}:** \`${line.trim()}\``);
          }
        });

        if (tasks.length === 0) {
          return `🎉 Keine offenen TODOs oder FIXMEs in **${file.name}** gefunden!`;
        }

        return `### 📋 Gefundene Aufgaben in \`${file.name}\`:\n\n${tasks.join('\n')}`;
      }
    });

    // 2. Befehl: /path
    api.chat.registerSlashCommand({
      name: "path",
      description: "Gibt den relativen Pfad der aktuellen Datei aus",
      execute: () => {
        const file = api.editor.getActiveFile();
        return file ? `Aktueller Dateipfad: \`${file.path}\`` : "Keine Datei geöffnet.";
      }
    });
  }
};
```

---

### Beispiel 3: Code-Snippets & Header-Stamp mit Modal

Erlaubt das Einfügen von Lizenz- und Dateiheadern über einen Dialog:

```javascript
export default {
  id: "community.header-stamper",
  name: "File Header Stamper",
  version: "1.0.0",
  author: "Community",
  description: "Fügt formatierte Datei-Kopfzeilen mit Autoreninfo ein.",
  icon: "Zap",
  permissions: ["ui:header", "ui:modal", "ui:toast", "editor:read", "editor:write", "storage"],

  activate(api) {
    api.ui.registerHeaderAction({
      id: "stamp-action",
      title: "Header-Stempel einfügen",
      icon: "Zap",
      onClick: () => {
        const file = api.editor.getActiveFile();
        if (!file) {
          api.ui.showToast("Bitte zuerst eine Datei öffnen!", "warning");
          return;
        }

        api.ui.openModal({
          title: "Header-Stempel konfigurieren",
          render: (container, closeModal) => {
            const savedAuthor = api.storage.get("author_name", "Developer");
            container.innerHTML = `
              <div style="font-family: sans-serif; color: #e5e7eb; display: flex; flex-direction: column; gap: 12px;">
                <label style="font-size: 12px;">Autor-Name:
                  <input id="author-input" type="text" value="${savedAuthor}" style="width: 100%; margin-top: 4px; padding: 6px; background: #111827; border: 1px solid #374151; color: #fff; border-radius: 4px;" />
                </label>
                <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px;">
                  <button id="cancel-btn" style="padding: 6px 12px; background: #374151; color: #fff; border: none; border-radius: 4px; cursor: pointer;">Abbrechen</button>
                  <button id="apply-btn" style="padding: 6px 12px; background: #10b981; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">Einfügen</button>
                </div>
              </div>
            `;

            container.querySelector("#cancel-btn").onclick = closeModal;
            container.querySelector("#apply-btn").onclick = () => {
              const name = container.querySelector("#author-input").value.trim() || "Developer";
              api.storage.set("author_name", name);

              const date = new Date().toISOString().split('T')[0];
              const header = `/**\n * @file ${file.name}\n * @author ${name}\n * @created ${date}\n */\n\n`;

              api.editor.insertText(header);
              api.ui.showToast("Header erfolgreich eingefügt!", "success");
              closeModal();
            };
          }
        });
      }
    });
  }
};
```

---

### Beispiel 4: Git / File-Watch Event Logger

Lauscht auf Dateispeicherungen und zeigt Toasts mit Dateinamen an:

```javascript
export default {
  id: "community.save-notifier",
  name: "Save Event Notifier",
  version: "1.0.0",
  author: "Community",
  description: "Benachrichtigt bei jedem Speichervorgang.",
  icon: "Check",
  permissions: ["events:listen", "ui:toast"],

  activate(api) {
    api.events.on("file:save", ({ path, content }) => {
      api.ui.showToast(`💾 "${path}" gespeichert (${content.length} Zeichen).`, "info");
    });
  }
};
```

---

## 🌐 Verteilung & Installation für Anwender

Du kannst deine Erweiterung auf 3 Arten teilen:

1. **GitHub Raw / CDN:** Lade deine `.js`-Datei in ein öffentliches GitHub-Repository hoch. Nutzer kopieren die "Raw"-URL (z. B. `https://raw.githubusercontent.com/.../plugin.js`) und fügen sie im Dialog **"Plugins ➔ Aus URL installieren"** ein.
2. **Datei-Weitergabe:** Sende die `.js`-Datei direkt an Kollegen. Sie können die Datei einfach per Drag & Drop in das Plugin-Fenster ziehen.
3. **Kopieren & Ausführen:** Code in das integrierte Entwickler-Studio einfügen und sofort testen.

---

## 💡 Best Practices & Troubleshooting

- **Eindeutige Plugin-IDs:** Verwende stets ein Format wie `author.plugin-name` (z. B. `dev.git-tools`), um Namenskonflikte zu vermeiden.
- **Ressourcen aufräumen:** Falls du `setInterval` oder native Event-Listener (`window.addEventListener`) nutzt, räume sie in der `deactivate()`-Methode auf.
- **Fehlerbehandlung:** Fange asynchrone Fehler bei `api.workspace.readFile` immer mit `try/catch` ab.
- **Berechtigungen minimal halten:** Deklariere nur jene Berechtigungen, die dein Plugin tatsächlich nutzt, um maximales Nutzervertrauen zu gewährleisten.
