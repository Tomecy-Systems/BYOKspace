# 🌌 Mosaicoder (VibeCoding) v2.0

> **Portable Web-based Code Studio & Creative AI Workspace** mit nativem Dateisystem-Zugriff (Chromium File System Access API), integriertem KI-Pair-Programmer und vollwertigem Image Studio (Text-to-Image, Img2Img, Inpainting, Clothes Swap & LoRA/Safetensors Manager).

[![React](https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![CodeMirror](https://img.shields.io/badge/CodeMirror-6-d33a2c?logo=codemirror&logoColor=white)](https://codemirror.net/)
[![License: Source-Available](https://img.shields.io/badge/License-Source--Available%20(Non--Commercial)-blue.svg)](LICENSE)

---

## 📑 Inhaltsverzeichnis

- [Überblick & Highlights](#-überblick--highlights)
- [Architektur & Dual-Mode Studio](#-architektur--dual-mode-studio)
  - [1. Code Studio & AI Coding Partner](#1-code-studio--ai-coding-partner)
  - [2. Creative Image Studio](#2-creative-image-studio)
- [Smarte Modelfilterung & Schutz](#-smarte-modelfilterung--schutz)
- [Unterstützte AI-Provider & Modelle (BYOK)](#-unterstützte-ai-provider--modelle-byok)
- [Plugin-Ökosystem](#-plugin-ökosystem)
- [Projektstruktur](#-projektstruktur)
- [Installation & Lokale Entwicklung](#-installation--lokale-entwicklung)
- [Deployment (Vercel) & Edge Relay](#-deployment-vercel--edge-relay)
- [Lizenz](#-lizenz)

---

## 🌟 Überblick & Highlights

Mosaicoder vereint zwei Welten in einer einzigen, performanten Webanwendung:

1. **Vollwertiger Web-Code-Editor** mit echtem Lese- und Schreibzugriff auf dein lokales Dateisystem ohne Server-Upload.
2. **Professionelles Creative Image Studio** für moderne Diffusions- und Bildmodelle mit Inpainting-Pinsel, Kleiderwechsel (Clothes Swap), Image-to-Image und LoRA-Steuerung.
3. **Zentraler AI Pair Programmer** (Google Antigravity-Style), der Code analysiert, Refactorings durchführt, Diffs vorschlägt und Prompts optimiert.
4. **Zero-Setup & BYOK (Bring Your Own Key):** Keine erzwungenen Abos – nutze deine eigenen API-Keys für OpenAI, Cloudflare Workers AI, Requesty, Anthropic, DeepSeek, Civitai oder lokale Modelle via Ollama / LM Studio.

---

## 🚀 Architektur & Dual-Mode Studio

Im oberen Header kannst du nahtlos zwischen den beiden Hauptmodi wechseln:

```mermaid
flowchart LR
    A["Mosaicoder Header"] --> B["💻 Code Studio"]
    A --> C["🎨 Image Studio"]

    B --> B1["Chromium File System API"]
    B --> B2["CodeMirror 6 Editor"]
    B --> B3["AI Chat & Live Streaming"]

    C --> C1["Text to Image"]
    C --> C2["Image to Image"]
    C --> C3["Inpaint & Mask (Zeichnen)"]
    C --> C4["Clothes Swap (Virtual Wardrobe)"]
    C --> C5["Safetensors & LoRA Manager"]
```

---

### 1. Code Studio & AI Coding Partner

* **Echter lokaler Dateisystem-Zugriff:** Nutzt die moderne Chromium `File System Access API`. Öffne einen beliebigen Projektordner auf deinem PC – Dateien werden direkt auf deiner Festplatte geöffnet, gespeichert und verwaltet.
* **Granulares Berechtigungssystem:** 
  * 🟢 **Vollzugriff (Read/Write):** Änderungen werden direkt auf die Festplatte geschrieben.
  * 🔒 **Geschützt (Read-Only):** Sicheres Inspizieren fremder Codebases ohne Überschreibrisiko.
* **CodeMirror 6 Multi-Tab Editor:**
  * Syntax-Highlighting für **JavaScript, HTML, CSS, JSON und Python**.
  * Dunkles OneDark-Theme, Zeilennummern, Einrückungshilfen, Dirty-Indicator (ungespeicherte Änderungen).
  * Tastenkombinationen (z. B. `Strg + S` zum direkten Speichern).
* **Zentraler KI-Chat (Conversational Partner):**
  * Streaming-Antworten in Echtzeit.
  * Automatische Datei-Kontextübergabe (die aktive Datei wird der KI auf Knopfdruck bereitgestellt).
  * Formatierte Code-Blöcke mit 1-Klick-Kopieren.
  * Flexible Ansichten: **Split View** (Chat & Code nebeneinander), **Center Chat** (Fokus auf Konversation) oder **Full Stage** (Maximaler Codebereich).

---

### 2. Creative Image Studio

Das Image Studio bietet 4 spezialisierte Workflows:

#### A. Text to Image (txt2img)
* Synthese hochauflösender Bilder aus reinem Text.
* **Format- & Seitenverhältnis-Wahl:** `1:1`, `16:9`, `9:16`, `4:3`, `3:2`, `21:9` oder benutzerdefinierte Pixel-Dimensionen.
* **Stil-Presets:** Cinematic, Anime, Photorealistic, Oil Painting, Watercolor, Pixel Art, Gothic u.v.m.
* **Erweiterte Parameter:** Negative Prompt, CFG Scale (Guidance), Seed (Reproduzierbarkeit) und Batch-Generierung (bis zu 4 Bilder parallel).
* **AI Prompt Enhancer:** Verbessert kurze Prompts per Knopfdruck mithilfe des angeschlossenen Chat-Modells.

#### B. Image to Image (img2img)
* Verwandle vorhandene Bilder in neue Kunstwerke.
* **Denoising Strength Slider:** Bestimme stufenlos, wie stark die KI vom Originalbild abweichen darf (von sanfter Stiländerung bis zur radikalen Neuinterpretation).
* **Dithered Anchor Matrix:** Spezielle Bayer-Dithering-Maske verankert wichtige Pixelanker, damit Gesichtsausdruck, Komposition und Farben bei Modellen wie DALL-E 2 optimal erhalten bleiben.
* Drag & Drop, Zwischenablage (`Strg + V`) oder 1-Klick **"Use as Ref"** direkt aus der Historie.

#### C. Inpaint & Mask (Zeichnen)
* **Interaktiver Zeichen-Canvas:** Markiere mit dem Pinsel exakt den Bereich des Bildes, der neu generiert werden soll.
* **Pinselwerkzeuge:** Stufenlose Pinselgröße, Maske löschen (Clear), Maske invertieren (Invert).
* **Canvas-Steuerung:** Fit to Screen, 100%-Originalgröße, Zoom & Pan.
* **Duale Masken-Architektur:** Erzeugt automatisch sowohl transparente Alpha-PNGs (für die OpenAI DALL-E 2 Edit API) als auch Schwarz-Weiß-Masken (für Stable Diffusion 1.5 Inpainting auf Cloudflare).
* Unmaskierte Bereiche (Gesicht, Hände, Hintergrund) bleiben **zu 100% pixelgenau erhalten**.

#### D. Clothes Swap (Virtual Wardrobe & Kleiderwechsel)
* **2-Felder-Setup:** Lade jeweils ein Foto für **Model** (Person/Porträt) und **Clothes** (Referenzkleidung) hoch.
* **Intelligentes Auto-Masking:** Erkennt und maskiert automatisch die Rumpf- und Kleidungszone, während Kopf, Haare, Gesicht und Hintergrund geschützt werden.
* **Integrierte Virtual Wardrobe:** Schnellauswahl beliebter Outfits (Business Suit, Cyberpunk Jacket, Summer Dress, Streetwear Hoodie, Silk Kimono, Evening Gown, Spacesuit etc.).
* **Farb- & Stoffwähler:** Individualisiere Outfits mit Farben (Royal Gold, Emerald Green, Crimson Red, Navy Blue) und Materialien (Seide, Leder, Denim, Leinen, Samt, Satin).

#### E. Safetensors & LoRA Studio
* Lokale `.safetensors`-, `.ckpt`- oder `.pt`-Modelldateien per Drag & Drop direkt im Browser einlesen.
* Extrahiert automatisch Header-Metadaten, Basismodell-Architektur (SD 1.5, SDXL, Flux) und Trigger-Wörter.
* Schalte aktive LoRAs ein/aus und justiere ihre Stärke (Weight) stufenlos.
* LoRAs werden automatisch in den Prompt injiziert (z. B. `<lora:mein_style:0.85>`).

#### F. Filmstrip & Projekt-Export
* **Session Filmstrip:** Schneller Überblick über alle generierten Bilder einer Sitzung.
* **1-Klick In-Project Save:** Speichert das generierte Bild direkt im aktuell geöffneten lokalen Projektordner (z. B. als `generation-17309000.png`).
* **Download & Referenz-Recycling:** Lade Bilder lokal herunter oder nutze ein Ergebnis mit einem Klick als Referenz für den nächsten Bearbeitungsschritt.

---

## 🎯 Smarte Modelfilterung & Schutz

Um Fehlaufrufe und fehlerhafte Generierungen zu verhindern, besitzt Mosaicoder eine strikte **Capability-Engine**:

| Modus | Erlaubte Modelle | Ausgeschlossene Modelle |
| :--- | :--- | :--- |
| **Text to Image** | SDXL Base 1.0, SDXL Lightning, Flux 1 Schnell, DALL-E 3, DALL-E 2 | Reine Inpainting-Modelle (verlangen zwingend Maske) |
| **Image to Image** | SDXL Base 1.0 (CF), DALL-E 2 (OpenAI), civitai/stability SDXL | DALL-E 3, SDXL Lightning (CF), Flux Schnell (CF), reine Inpaint-Modelle |
| **Inpaint & Mask** | SD 1.5 Inpainting (`@cf/runwayml/stable-diffusion-v1-5-inpainting`), DALL-E 2 | SDXL Lightning, Flux Schnell, DALL-E 3 (kein Inpainting-Support) |
| **Clothes Swap** | SD 1.5 Inpainting, DALL-E 2 | Modelle ohne Masken-Support |

* **Automatisches Feedback:** Bietet deine aktuell verbundene API kein Modell für den gewählten Modus (z. B. Inpainting bei reinem DALL-E 3 API-Account), schaltet das Dropdown auf:  
  `⚠️ Kein Inpainting-Modell in API`  
  Der Generate-Button wird sicher deaktiviert und ein Info-Banner erklärt, welcher Provider geeignet ist.
* **Universelle Byte-Array Serialisierung:** Cloudflare Workers AI erwartet für Inpainting und Img2Img rohe Byte-Arrays (`Array of integers 0-255`). Mosaicoder konvertiert Bild und Maske automatisch via `toByteArray()`, sodass das Bildmaterial auf Pixelebene korrekt an Cloudflare übermittelt wird.

---

## 🔌 Unterstützte AI-Provider & Modelle (BYOK)

Alle Schlüssel verbleiben lokal in deinem Browser (`localStorage`) und werden niemals auf fremden Servern gespeichert:

* ⚡ **Cloudflare Workers AI (Günstig & Schnell):**
  * `@cf/runwayml/stable-diffusion-v1-5-inpainting` (Echtes Inpainting & Clothes Swap)
  * `@cf/stabilityai/stable-diffusion-xl-base-1.0` (Text-to-Image & Image-to-Image)
  * `@cf/black-forest-labs/flux-1-schnell` (Ultra-schnelles Text-to-Image)
  * `@cf/bytedance/stable-diffusion-xl-lightning` (High-Speed SDXL)
  * `@cf/meta/llama-3.3-70b-instruct` / `@cf/qwen/qwen2.5-coder-32b-instruct` (Chat & Coding)
* 🟢 **OpenAI Direct:**
  * Chat: `gpt-4o`, `gpt-4o-mini`, `o3-mini`, `o1`
  * Bild: `dall-e-3` (Txt2Img), `dall-e-2` (Native `/images/edits` für Img2Img & Inpainting)
* 🌐 **Requesty AI (All-in-One Router):**
  * Zugriff auf Claude 3.5 Sonnet, GPT-4o, DeepSeek, SDXL und Flux über einen einzigen Key.
* 🧠 **Anthropic Claude:**
  * `claude-3-5-sonnet-20241022`, `claude-3-5-haiku` etc.
* 🐳 **DeepSeek:**
  * `deepseek-chat` (V3), `deepseek-reasoner` (R1)
* 🎨 **Civitai & Stability AI:**
  * Direkte Anbindung an Civitai Checkpoints (SD 1.5 / SDXL) und Stability AI REST API.
* 💻 **Lokale & Custom Endpoints:**
  * Voll kompatibel mit jedem OpenAI-kompatiblen Server: **Ollama**, **LM Studio**, **LocalAI**, **vLLM**.

---

## 🧩 Plugin-Ökosystem

Mosaicoder verfügt über ein modulares Plugin-System. Entwickler können eigene JavaScript-Erweiterungen schreiben, die zur Laufzeit ohne Neustart geladen werden können:

* Eigene **Tabs und interaktive Panels in der Sidebar**.
* **Schnellzugriff-Buttons im Header**.
* Eigene **/slash-Befehle im KI-Chat** (z. B. `/refactor`, `/todo`, `/test`).
* Zugriff auf Dateisystem und CodeMirror-Editor.
* **1-Klick-Installation:** Per URL (GitHub Raw/Gist), lokaler `.js`-Datei oder über das integrierte **Developer Studio**.

Ausführliche Dokumentation, API-Referenz und Beispiel-Plugins findest du in [PLUGINS.md](file:///d:/www/CODE/VibeCoding/PLUGINS.md).

---

## 📁 Projektstruktur

```text
Mosaicoder/
├── api/
│   └── chat.js                   # Vercel Serverless Edge Relay (SSRF-Schutz & CORS Proxy)
├── src/
│   ├── components/
│   │   ├── ImageStudio/
│   │   │   ├── CanvasViewport.jsx    # Zeichen-Canvas, Inpaint-Brush, Panning & Model-Dropdown
│   │   │   ├── Filmstrip.jsx         # Bildhistorie & Schnellzugriff ("Use as Ref")
│   │   │   ├── ImageStudio.jsx       # Haupt-Layout des Image Studio
│   │   │   ├── ModeBar.jsx           # Modus-Umschalter (Txt2Img, Img2Img, Inpaint, Clothes)
│   │   │   ├── ParamsBar.jsx         # Format, Auflösung, Seed & Stärke
│   │   │   ├── PromptDock.jsx        # Prompt-Eingabe, Styles, Neg-Prompt & Generate-Button
│   │   │   ├── SafetensorPanel.jsx   # .safetensors / LoRA Manager & Trigger-Words
│   │   │   └── WardrobePanel.jsx     # Virtual Wardrobe für Clothes Swap (Farbe/Stoff/Schnitt)
│   │   ├── Modals/
│   │   │   ├── PluginsModal.jsx      # Plugin-Verwaltung & Developer Studio
│   │   │   └── SettingsModal.jsx     # Universal API Config (BYOK Wizard & Provider-Karten)
│   │   ├── Chat.jsx                  # Conversational AI Coding Partner & Streaming UI
│   │   ├── Editor.jsx                # CodeMirror 6 Editor mit Syntax-Highlighting
│   │   ├── Header.jsx                # Kopfleiste mit Mode-Switcher & Sicherheitsstatus
│   │   └── Sidebar.jsx               # Dateibaum (File System Access API) & Plugin-Slots
│   ├── context/
│   │   ├── AppContext.jsx            # Globaler Zustand (Dateien, Provider, Settings, Image-State)
│   │   └── PluginContext.jsx         # Plugin-Lebenszyklus, EventBus & UI-Slots
│   ├── plugins/
│   │   ├── pluginAPI.js              # Sandbox-API für Plugins
│   │   ├── pluginBus.js              # Systemweiter EventBus
│   │   ├── pluginLoader.js           # Dynamischer Loader für externe Plugins
│   │   ├── pluginManager.js          # Registrierung, Aktivierung & Berechtigungen
│   │   └── pluginStorage.js          # Isolierter LocalStorage pro Plugin
│   ├── utils/
│   │   ├── api.js                    # Universeller AI-Client (Chat, Edits, Cloudflare Byte-Arrays)
│   │   ├── fileSystem.js             # Chromium File System Access API Wrapper
│   │   ├── maskUtils.js              # Canvas-Masken, Bayer-Dithering & toByteArray-Konverter
│   │   └── safetensorUtils.js        # Safetensor-Header-Parser & LoRA-Erkennung
│   ├── App.jsx                       # Haupt-App-Container & View-Manager
│   ├── index.css                     # Tailwind CSS Basis & Theme-Variablen
│   └── main.jsx                      # React 18 Entry Point
├── index.html                        # HTML Root-Template
├── package.json                      # Projektabhängigkeiten & Scripts
├── tailwind.config.js                # Tailwind Konfiguration & Farbpalette
├── vite.config.js                    # Vite Konfiguration
├── vercel.json                       # Vercel Routing & Edge Function Settings
├── PLUGINS.md                        # Detailliertes Plugin-Entwicklerhandbuch
└── README.md                         # Diese Dokumentation
```

---

## 💻 Installation & Lokale Entwicklung

### Voraussetzungen
* [Node.js](https://nodejs.org/) (Version 18 oder höher empfohlen)
* Ein Chromium-basierter Browser (Google Chrome, Microsoft Edge, Brave, Opera) für die native `File System Access API`.

### 1. Repository klonen
```bash
git clone https://github.com/dein-user/mosaicoder.git
cd mosaicoder
```

### 2. Abhängigkeiten installieren
```bash
npm install
```

### 3. Entwicklungsserver starten
```bash
npm run dev
```
Öffne [http://localhost:5173](http://localhost:5173) in deinem Chromium-Browser.

### 4. Produktions-Build erstellen
```bash
npm run build
```
Der optimierte Build wird im Verzeichnis `dist/` abgelegt. Du kannst ihn lokal mit `npm run preview` testen.

---

## 🌐 Deployment (Vercel) & Edge Relay

Mosaicoder kann mit einem Klick auf **Vercel** bereitgestellt werden:

### Option A: Über das Vercel Dashboard (Empfohlen)
1. Importiere dein Repository auf [vercel.com](https://vercel.com).
2. Framework-Preset: **Vite**.
3. Klicke auf **"Deploy"**.

### Option B: Über das Vercel CLI
```bash
npx vercel
```

### Das Vercel Edge Relay (`api/chat.js`)
Die Serverless Edge Function `api/chat.js` fungiert als transparenter Relay-Proxy:
* **Löst Browser-CORS:** Leitet Chat- und Bildanfragen serverseitig an OpenAI, Cloudflare oder Requesty weiter, ohne dass Browser-Sicherheitsrichtlinien Anfragen blockieren.
* **SSRF-Schutz:** Blockiert unzulässige Anfragen an private Netzwerk-Adressen (z. B. `localhost`, `127.0.0.1`, RFC 1918 IPs wie `10.x.x.x` oder `192.168.x.x` sowie Cloud-Metadaten-IPs wie `169.254.169.254`).

---

## 📄 Lizenz

Dieses Projekt ist unter einer **Source-Available Non-Commercial Lizenz (mit Plugin-Klausel)** lizenziert:
* 👁️ **Quellcode einsehbar:** Jeder darf den Code einsehen, prüfen und für Sicherheits-Audits untersuchen.
* 🆓 **Freie nicht-kommerzielle Nutzung:** Kostenlos für private, pädagogische und Evaluierungszwecke.
* 🧩 **Plugin-Erweiterungen erlaubt:** Eigene Plugins dürfen über die dokumentierte Schnittstelle (`PLUGINS.md`) geschrieben, genutzt und geteilt werden.
* 🚫 **Keine Veränderung des Kerncodes & keine kommerzielle Nutzung:** Der Kernquellcode darf nicht modifiziert, geforkt oder für kommerzielle Zwecke bzw. als Bezahl-SaaS angeboten werden.

Vollständiger Wortlaut siehe [LICENSE](LICENSE).