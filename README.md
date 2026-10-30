# Mosaicoder

> **Portable Web-IDE & Creative Studio** mit nativem Zugriff auf dein lokales Dateisystem (File System Access API), integriertem AI-Coding-Partner und Civitai / Image Generation Anbindung.

---

## 🌟 Was ist Mosaicoder?

**Mosaicoder** schließt die Lücke zwischen modernen Code-Editoren und visuellen Generierungs-Tools:
- **Zero Install:** Läuft vollständig im Browser – keine Installation von Node.js, Python oder Desktop-Programmen nötig.
- **Echter lokaler Dateisystem-Zugriff:** Über die native Chromium `File System Access API` öffnest und bearbeitest du echte lokale Ordner direkt auf deiner Festplatte (Windows, Linux, macOS).
- **Dateisystem-Berechtigungen (Permissions):** Flexibler Wechsel zwischen **Vollzugriff (Read/Write)** und **Schreibschutz (Read-Only)** direkt in der UI.
- **Multi-Model AI Hub:** Integrierter Assistent für Code-Erklärungen, Refactoring und Generierung (kompatibel mit Requesty, OpenRouter, OpenAI, DeepSeek & Co.).
- **Bildgenerierung im Workflow:** Erzeuge visuelle Assets über Civitai- oder Cloud-Image-APIs und speichere sie mit 1 Klick direkt im Projektverzeichnis.
- **Serverless Edge Proxy:** Kein CORS-Ärger (`origin 'null' blocked`), keine Tracking-Prevention-Meldungen.

---

## 🚀 Schnelleinstieg

### 1. Lokal öffnen (Schnelltest)
Öffne einfach [`index.html`](file:///d:/www/CODE/VibeCoding/index.html) in einem Chromium-basierten Browser (Google Chrome, Microsoft Edge, Brave, Opera).

### 2. Auf Vercel deployen (Empfohlen für vollen Funktionsumfang & Proxy)
Mosaicoder ist vorkonfiguriert für Zero-Config-Deployment auf Vercel:

#### Option A: Über GitHub (1 Klick)
1. Forke oder verknüpfe dieses Repository auf [Vercel](https://vercel.com).
2. Klicke auf **"Deploy"**.
3. Du erhältst sofort deine produktive HTTPS-URL (z. B. `https://mosaicoder.vercel.app`).

#### Option B: Über Vercel CLI
```bash
npx vercel
```

---

## 🛠️ Projektstruktur

```text
Mosaicoder/
├── index.html          # Vollständige Single-Page Web-IDE (CodeMirror, Tree, Tabs, AI)
├── api/
│   └── chat.js         # Vercel Edge Function für CORS-freie API-Weiterleitungen
├── vercel.json         # Routing & Deployment-Konfiguration
├── package.json        # Projekt-Metadaten & Scripts
├── .gitignore          # Git-Ignore-Regeln
└── README.md           # Projektdokumentation
```

---

## ⚙️ Konfiguration (BYOK - Bring Your Own Key)

In der App oben rechts unter **"API Konfig"** kannst du deine Zugangsdaten hinterlegen (diese werden nur lokal in deinem Browser gespeichert):
- **API Endpoint:** z. B. `https://router.requesty.ai/v1/chat/completions` oder `https://api.openai.com/v1/chat/completions`
- **API Key:** Dein persönlicher Token (`sk-...`)
- **Modell:** z. B. `openai/gpt-4o`, `anthropic/claude-3-5-sonnet`, `deepseek-chat`
- **Verbindungsmodus:** 
  - `Automatisch (Vercel Backend /api/chat)`: Sicherer serverseitiger Relay ohne CORS-Einschränkungen.
  - `Direkt an Ziel-API`: Bei lokalen Endpunkten oder APIs mit aktiviertem CORS.

---

## 📄 Lizenz

MIT License - frei für persönliche und kommerzielle Nutzung.
