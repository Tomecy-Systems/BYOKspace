# 🌌 Mosaicoder (VibeCoding) v2.5

> **Portable Web-based Code Studio & Creative AI Workspace** mit nativem Dateisystem-Zugriff (Chromium File System Access API), KI-Pair-Programmer mit nativem **Tool Calling (`write_file`)**, automatischer **Token-Limit-Fortsetzung**, **Snapshot-Undo-System** und vollwertigem **Creative Image Studio**.

[![React](https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![CodeMirror](https://img.shields.io/badge/CodeMirror-6-d33a2c?logo=codemirror&logoColor=white)](https://codemirror.net/)
[![License: Source-Available](https://img.shields.io/badge/License-Source--Available%20(Non--Commercial)-blue.svg)](LICENSE)

---

## 🔒 100% Datenschutz & Transparenz: Wo liegen Daten & Keys?

> [!IMPORTANT]
> **Wichtigste Klarstellung vorab:**
> **Der Entwickler / Betreiber von Mosaicoder hat zu keinem Zeitpunkt Zugriff auf deine Daten, deinen Quellcode, deine Prompts oder deine API-Keys!**
> Es existiert **kein externes Nutzerkonto**, **kein zentraler Datenserver** und **keine Telemetrie-Datenbank**. Die App läuft vollständig clientseitig in deinem Browser (bzw. auf deinem Rechner).

### 🔍 Detaillierte Transparenz-Übersicht (Wo wird was gespeichert?)

| Datenart | Speicherort | Zweck & Zugriff |
| :--- | :--- | :--- |
| **API-Keys (OpenAI, DeepSeek, Kie, Anthropic etc.)** | **`localStorage` deines Browsers** (z. B. `vibe_key_openai`, `vibe_endpoints_v3`) | Verbleibt exklusiv in deinem Browser. Keys werden ausschließlich direkt an den von dir konfigurierten KI-Endpunkt gesendet (als Authorization-Header). |
| **Dein Quellcode & Projektordner** | **Ausschließlich auf deiner lokalen Festplatte** | Zugriff erfolgt über die offizielle `Chromium File System Access API`. Es findet **kein Upload** deiner Projektdateien auf fremde Server statt. |
| **Chat-Verlauf & AI-Konversationen** | **`IndexedDB` deines Browsers** (`vibe_db / chat_sessions`) | Deine Chats liegen lokal in deiner Browser-Datenbank. Du kannst Sessions jederzeit lokal exportieren oder löschen. |
| **Datei-Snapshots (Undo/Revert-Historie)** | **Lokaler React-State & IndexedDB** | Wenn die KI Dateien ändert, wird der vorherige Stand lokal zwischengespeichert, damit du per Klick auf `↩️ Alle Änderungen rückgängig` zum Originalzustand zurückkehren kannst. |
| **Generierte Bilder & Masken** | **`IndexedDB` deines Browsers** (`vibe_db / image_generations`) | Generierte Bilder verbleiben lokal. Über den Button `In Projekt speichern` werden sie direkt in deinen lokalen Ordner geschrieben. |
| **Optionale Relay-Funktion (`/api/chat`)** | **Flüchtige Vercel Edge Function (Stateless)** | Dient rein als CORS-Tunnel zur Umgehung von Browser-CORS-Restriktionen bei bestimmten Cloud-APIs. Es wird **nichts geloggt, gecacht oder persistiert**. Direkte lokale Endpunkte (Ollama, LM Studio) kontaktieren deinen Rechner immer direkt ohne Relay. |

---

## 📑 Inhaltsverzeichnis

- [Datenschutz & Transparenz (Kein Zugriff auf Keys/Daten)](#-100-datenschutz--transparenz-wo-liegen-daten--keys)
- [Überblick & Highlights](#-überblick--highlights)
- [Architektur & Dual-Mode Studio](#-architektur--dual-mode-studio)
  - [1. Code Studio & AI Coding Partner](#1-code-studio--ai-coding-partner)
  - [2. Creative Image Studio](#2-creative-image-studio)
- [Autonomes AI-Pair-Programming (Tool Calling & Auto-Continue)](#-autonomes-ai-pair-programming-tool-calling--auto-continue)
- [Coding-Rollen & Multi-Modell-Workflows](#-coding-rollen--multi-modell-workflows)
- [Smarte Modelfilterung & Schutz](#-smarte-modelfilterung--schutz)
- [Unterstützte AI-Provider & Endpunkte (BYOK)](#-unterstützte-ai-provider--endpunkte-byok)
- [Plugin-Ökosystem](#-plugin-ökosystem)
- [Projektstruktur](#-projektstruktur)
- [Installation & Lokale Entwicklung](#-installation--lokale-entwicklung)
- [Deployment (Vercel) & Edge Relay](#-deployment-vercel--edge-relay)
- [Lizenz](#-lizenz)

---

## 🌟 Überblick & Highlights

Mosaicoder vereint zwei mächtige Werkzeuge in einer einzigen performanten Webanwendung:

1. **Vollwertiger Web-Code-Editor** mit nativem Lese- und Schreibzugriff auf dein lokales Dateisystem ohne Server-Upload.
2. **KI-Pair-Programmer der nächsten Generation** mit **nativem OpenAI/DeepSeek Tool Calling (`write_file`)**, automatischer **Token-Limit-Fortsetzung** und **Snapshot-Undo**.
3. **Multi-Modell-Zusammenarbeit (Dual- & Parallel-Mode)**: Lass einen Software-Architekten (z. B. o3-mini oder Claude 3.7) das System planen und den Lead-Coder (z. B. DeepSeek V3 / Coder) die Dateien autonom umsetzen.
4. **Professionelles Creative Image Studio** für moderne Bildmodelle mit Inpainting-Pinsel, Clothes Swap (Virtual Wardrobe), Image-to-Image und LoRA/Safetensors-Steuerung.
5. **BYOK (Bring Your Own Key):** Keine erzwungenen Abonnements. Nutze deine eigenen Keys oder komplett kostenfreie lokale Modelle via Ollama / LM Studio.

---

## 🤖 Autonomes AI-Pair-Programming (Tool Calling & Auto-Continue)

Frühere AI-Chat-Oberflächen scheitern oft an großen Programmieraufgaben: Werden mehrere Dateien auf einmal ausgegeben, reißt die Antwort mitten im Code ab, weil das Token-Limit erreicht ist. Mosaicoder löst dies mit einer modernen Agenten-Architektur:

### 1. Natives Tool Calling (`write_file`, `read_file`, `list_files`)
- Anstelle riesiger unformatierter Codeblöcke im Chat ruft das Modell die Funktion `write_file(path, content)` auf.
- **Einzelübertragung pro Datei:** Jede Datei wird als eigenständiger strukturierter Schritt übergeben. Selbst 10 oder 20 Dateien in einem Auftrag überfordern das Modell nicht mehr.
- **Hybrid-Fallback:** Für ältere Modelle oder Server ohne Tool-Unterstützung bleibt der Textblock-Parser (`<<<FILE: pfad>>>...<<<END_FILE>>>`) voll erhalten.
- **Visuelle Kennzeichnung:** Generierte Dateien werden im Chat mit der Plakette `⚡ Tool-Call` gekennzeichnet.

### 2. Automatische Token-Limit-Fortsetzung (`finish_reason === "length"`)
- Wenn ein Modell während einer sehr langen Generierung das Ausgabetoken-Limit erreicht, meldet die API `finish_reason: "length"`.
- Mosaicoder erkennt diesen Statuscode im Stream automatisch und sendet im Hintergrund nahtlos einen Folgeaufruf, um den Code exakt an der Abbruchkante fortzusetzen.
- Kein manuelles Tippen von *"bist du fertig?"* oder *"weiter"* mehr nötig.

### 3. Snapshot-Undo-System (Änderungshistorie)
- Bevor eine Datei durch die KI überschrieben oder angelegt wird, erstellt Mosaicoder einen automatischen Speicher-Snapshot des vorherigen Stands.
- Über den Button **`↩️ Alle Änderungen rückgängig`** (oder dateiweise über den Revert-Button an der Dateikarte) kann jeder Schritt sofort auf den Originalzustand zurückgesetzt werden.

---

## 👥 Coding-Rollen & Multi-Modell-Workflows

Über die Rollenauswahl lässt sich das Verhalten der KI präzise steuern:

* 🏛️ **Architekt & Planer:** Analysiert das Problem gründlich und entwirft eine modulare Architektur. Schreibt keinen Code, sondern übergibt den Plan strukturiert.
* 💻 **Lead Developer / Coder:** Implementiert den fertigen Code vollständig, sauber und modular über Tool Calling.
* 🔍 **Code Reviewer & Quality:** Prüft Code kritisch auf Bugs, Grenzfälle und Performance.
* 🛡️ **Security & Auditor:** Analysiert Sicherheitsrisiken (XSS, Injection, unsichere Abhängigkeiten).
* 🧪 **QA & Test Engineer:** Erstellt Unit-Tests und Mock-Szenarien.

### Betriebsmodi:
* **Single Mode:** Ein Modell übernimmt die gewählte Rolle.
* **Dual Mode (Architekt ➔ Coder Übergabe):** Modell 1 (Architekt) plant. Anschließend erfolgt eine interaktive Übergabe an Modell 2 (Lead Developer), das alle Dateien autonom schreibt.
* **Parallel Mode (Simultan-Vergleich):** Zwei verschiedene Modelle (z. B. Claude vs. DeepSeek) bearbeiten dieselbe Anfrage gleichzeitig für den direkten Qualitätsvergleich.

---

## 🚀 Architektur & Dual-Mode Studio

Im oberen Header kann nahtlos zwischen Code Studio und Image Studio gewechselt werden:

```mermaid
flowchart LR
    A["Mosaicoder Header"] --> B["💻 Code Studio"]
    A --> C["🎨 Image Studio"]

    B --> B1["Chromium File System API"]
    B --> B2["CodeMirror 6 Editor"]
    B --> B3["Tool Calling (write_file)"]
    B --> B4["Auto-Continue Engine"]
    B --> B5["Snapshot Revert System"]

    C --> C1["Text to Image"]
    C --> C2["Image to Image"]
    C --> C3["Inpaint & Mask (Canvas)"]
    C --> C4["Clothes Swap (Wardrobe)"]
    C --> C5["LoRA & Safetensors"]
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
* **Denoising Strength Slider:** Bestimme stufenlos, wie stark die KI vom Originalbild abweichen darf.
* **Dithered Anchor Matrix:** Spezielle Bayer-Dithering-Maske verankert wichtige Pixelanker, damit Gesichtsausdruck, Komposition und Farben bei Modellen wie DALL-E 2 optimal erhalten bleiben.
* Drag & Drop, Zwischenablage (`Strg + V`) oder 1-Klick **"Use as Ref"** direkt aus der Historie.

#### C. Inpaint & Mask (Zeichnen)
* **Interaktiver Zeichen-Canvas:** Markiere mit dem Pinsel exakt den Bereich des Bildes, der neu generiert werden soll.
* **Pinselwerkzeuge:** Stufenlose Pinselgröße, Maske löschen (Clear), Maske invertieren (Invert).
* **Canvas-Steuerung:** Fit to Screen, 100%-Originalgröße, Zoom & Pan.
* **Duale Masken-Architektur:** Erzeugt automatisch sowohl transparente Alpha-PNGs (für die OpenAI DALL-E 2 Edit API) als auch Schwarz-Weiß-Masken (für Stable Diffusion 1.5 Inpainting auf Cloudflare).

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

---

## 🔌 Unterstützte AI-Provider & Endpunkte (BYOK)

Alle Schlüssel verbleiben lokal in deinem Browser (`localStorage`) und werden niemals an Dritte übermittelt:

* 🟢 **OpenAI Direct:** `gpt-4o`, `gpt-4o-mini`, `o1`, `o3-mini`, `dall-e-3`, `dall-e-2`
* 🐳 **DeepSeek:** `deepseek-chat` (V3), `deepseek-reasoner` (R1) mit voller Tool-Calling-Unterstützung
* 🧠 **Anthropic Claude:** `claude-3-7-sonnet`, `claude-3-5-sonnet`, `claude-3-5-haiku`
* ⚡ **Cloudflare Workers AI:** SDXL Base, SDXL Lightning, Flux Schnell, SD 1.5 Inpainting, Llama 3.3, Qwen 2.5 Coder
* 🌐 **Requesty AI:** Universeller API-Router für alle Top-Modelle
* 🎨 **Civitai & Stability AI:** Checkpoints (SD 1.5 / SDXL) und REST API
* 💻 **Lokale & Custom Endpoints (100% Offline-fähig):** Volle Kompatibilität mit **Ollama**, **LM Studio**, **LocalAI**, **vLLM**

---

## 🧩 Plugin-Ökosystem

Mosaicoder verfügt über ein modulares Plugin-System. Entwickler können eigene JavaScript-Erweiterungen schreiben, die zur Laufzeit ohne Neustart geladen werden können:

* Eigene **Tabs und interaktive Panels in der Sidebar**.
* **Schnellzugriff-Buttons im Header**.
* Eigene **/slash-Befehle im KI-Chat** (z. B. `/refactor`, `/todo`, `/test`).
* Zugriff auf Dateisystem und CodeMirror-Editor.
* **1-Klick-Installation:** Per URL (GitHub Raw/Gist), lokaler `.js`-Datei oder über das integrierte **Developer Studio**.

Ausführliche Dokumentation, API-Referenz und Beispiel-Plugins findest du in [PLUGINS.md](PLUGINS.md).

---

## 📁 Projektstruktur

```text
Mosaicoder/
├── api/
│   └── chat.js                   # Vercel Serverless Edge Relay (SSRF-Schutz & CORS Proxy)
├── src/
│   ├── components/
│   │   ├── ImageStudio/          # Image Studio Komponenten (Canvas, Filmstrip, Wardrobe etc.)
│   │   ├── Modals/               # Einstellungs- und Plugin-Dialoge
│   │   ├── Chat.jsx              # AI Coding Partner mit Tool Calling & Snapshot-Undo
│   │   ├── Editor.jsx            # CodeMirror 6 Editor mit Syntax-Highlighting
│   │   ├── Header.jsx            # Kopfleiste mit Mode-Switcher & Sicherheitsstatus
│   │   ├── PartnerChat.jsx       # Analytischer Partner-Chat
│   │   └── Sidebar.jsx           # Dateibaum & Navigation
│   ├── context/
│   │   ├── AppContext.jsx        # Globaler Zustand (Dateisystem, Provider, Keys, Settings)
│   │   └── PluginContext.jsx     # Plugin-Lebenszyklus & EventBus
│   ├── plugins/                  # Plugin-Architektur & Sandbox
│   ├── utils/
│   │   ├── aiTools.js            # Workspace Tools (write_file, read_file, list_files)
│   │   ├── api.js                # AI Client mit Streaming, Tool-Call Parsing & Auto-Continue
│   │   ├── fileParser.js         # Hybrid-Parser für Tool-Calls & <<<FILE:>>> Blöcke
│   │   ├── fileSystem.js         # Chromium File System Access API Wrapper
│   │   ├── localDB.js            # IndexedDB Speicherung (Sessions, Snapshots, Bilder)
│   │   ├── maskUtils.js          # Canvas-Masken & Bayer-Dithering
│   │   └── safetensorUtils.js    # Safetensor-Header-Parser & LoRA-Erkennung
│   ├── App.jsx                   # Haupt-App-Container
│   ├── index.css                 # Tailwind CSS Basis
│   └── main.jsx                  # React 18 Entry Point
├── package.json                  # Projektabhängigkeiten & Scripts
├── PLUGINS.md                    # Plugin-Entwicklerhandbuch
└── README.md                     # Diese Dokumentation
```

---

## 💻 Installation & Lokale Entwicklung

### Voraussetzungen
* [Node.js](https://nodejs.org/) (Version 18 oder höher empfohlen)
* Ein Chromium-basierter Browser (Google Chrome, Microsoft Edge, Brave, Opera) für die native `File System Access API`.

### 1. Repository klonen & installieren
```bash
git clone https://github.com/dein-user/mosaicoder.git
cd mosaicoder
npm install
```

### 2. Entwicklungsserver starten
```bash
npm run dev
```
Öffne [http://localhost:5173](http://localhost:5173) in deinem Chromium-Browser.

### 3. Produktions-Build erstellen
```bash
npm run build
```

---

## 🌐 Deployment (Vercel) & Edge Relay

Mosaicoder kann mit einem Klick auf **Vercel** bereitgestellt werden:
1. Repository auf [vercel.com](https://vercel.com) importieren.
2. Framework-Preset: **Vite**.
3. Auf **Deploy** klicken.

Die Serverless Edge Function `api/chat.js` fungiert als transparenter Relay-Proxy zur Umgehung von Browser-CORS-Restriktionen bei Cloud-APIs mit integriertem SSRF-Schutz.

---

## 📄 Lizenz

Dieses Projekt ist unter einer **Source-Available Non-Commercial Lizenz (mit Plugin-Klausel)** lizenziert:
* 👁️ **Quellcode einsehbar:** Jeder darf den Code einsehen, prüfen und für Sicherheits-Audits untersuchen.
* 🆓 **Freie nicht-kommerzielle Nutzung:** Kostenlos für private, pädagogische und Evaluierungszwecke.
* 🧩 **Plugin-Erweiterungen erlaubt:** Eigene Plugins dürfen über die dokumentierte Schnittstelle ([PLUGINS.md](PLUGINS.md)) geschrieben, genutzt und geteilt werden.
* 🚫 **Keine Veränderung des Kerncodes & keine kommerzielle Nutzung:** Der Kernquellcode darf nicht modifiziert, geforkt oder für kommerzielle Zwecke bzw. als Bezahl-SaaS angeboten werden.

Vollständiger Wortlaut siehe [LICENSE](LICENSE).
