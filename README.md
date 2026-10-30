# Mosaicoder

Portable Web-IDE & Creative Studio mit nativem Zugriff auf dein lokales Dateisystem (File System Access API), integriertem AI-Coding-Partner und Civitai / Image Generation Anbindung.

## Highlights
- **Dateisystem-Zugriff ohne Installation:** Öffne und bearbeite echte lokale Ordner direkt im Browser (Chrome, Edge, Brave, Opera).
- **Integrierte Rechteverwaltung:** Umschalter zwischen Vollzugriff (RW) und Schreibschutz (RO).
- **Multi-Model AI Hub:** Kompatibel mit Requesty, OpenRouter, OpenAI, DeepSeek & Co.
- **Serverless Edge Proxy:** Beseitigt Browser CORS-Probleme und Tracking-Prevention-Meldungen.
- **Bildgenerierung:** Anbindung für externe Bild-APIs (Civitai, Flux, DALL-E) mit direktem Speichern im Projektverzeichnis.

---

## Projektstruktur

- `index.html`: Vollständiges Studio (CodeMirror Editor, File Tree, Tabs, AI Assistant, Permissions)
- `api/chat.js`: Vercel Edge Function zur serverseitigen Weiterleitung von KI-Anfragen (CORS-Bypass)
- `vercel.json`: Routing-Konfiguration für Vercel
- `package.json`: Projekt-Konfiguration

---

## Deployment auf Vercel

### Option 1: Über GitHub
1. Verbinde dieses Repository mit deinem [Vercel](https://vercel.com) Account.
2. Klicke auf **"Deploy"**.
3. Du erhältst sofort deine produktive HTTPS-URL.

### Option 2: Über Vercel CLI
```bash
npx vercel
```
