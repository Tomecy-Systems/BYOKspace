# 🌌 Byokspace v2.5

> **Portable Web-based AI Operating Environment & Creative Studio** mit nativem Dateisystem-Zugriff (Chromium File System Access API), KI-Pair-Programmer mit nativem **Tool Calling (`write_file`)**, automatischer **Token-Limit-Fortsetzung**, **Snapshot-Undo-System**, **Workflow Hub (Node-Engine / n8n-Adapter)** und einer vollständigen Suite für **Image, Voice, Video & Music Studio**.

[![React](https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![CodeMirror](https://img.shields.io/badge/CodeMirror-6-d33a2c?logo=codemirror&logoColor=white)](https://codemirror.net/)
[![i18n](https://img.shields.io/badge/i18n-EN%20%7C%20DE%20%7C%20PL%20%7C%20ES-success)](#-mehrsprachigkeit-i18n)
[![License: Source-Available](https://img.shields.io/badge/License-Source--Available%20(Non--Commercial)-blue.svg)](LICENSE)

---

## 🔒 100% Datenschutz & Transparenz: Wo liegen Daten & Keys?

> [!IMPORTANT]
> **Wichtigste Klarstellung vorab:**
> **Der Entwickler / Betreiber von Byokspace hat zu keinem Zeitpunkt Zugriff auf deine Daten, deinen Quellcode, deine Prompts oder deine API-Keys!**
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
- [Architektur & Studios](#-architektur--studios)
  - [1. Code Studio & AI Coding Partner](#1-code-studio--ai-coding-partner)
  - [2. Creative Image Studio](#2-creative-image-studio)
  - [3. Voice Studio (Speech-to-Text, Cloud TTS & ElevenLabs)](#3-voice-studio)
  - [4. Video Studio (Text-to-Video, Image-to-Video & Kling/Runway/Luma)](#4-video-studio)
  - [5. Music Studio & Sound FX (Suno AI, Stem Separator & Audio Analysis)](#5-music-studio--sound-fx)
  - [6. Workflow Hub (Node DAG Engine & n8n Adapter)](#6-workflow-hub)
- [Autonomes AI-Pair-Programming (Tool Calling & Auto-Continue)](#-autonomes-ai-pair-programming-tool-calling--auto-continue)
- [Coding-Rollen & Multi-Modell-Workflows](#-coding-rollen--multi-modell-workflows)
- [Mehrsprachigkeit (i18n)](#-mehrsprachigkeit-i18n)
- [Smarte Modelfilterung & Schutz](#-smarte-modelfilterung--schutz)
- [Unterstützte AI-Provider & Endpunkte (BYOK)](#-unterstützte-ai-provider--endpunkte-byok)
- [Plugin-Ökosystem](#-plugin-ökosystem)
- [Projektstruktur](#-projektstruktur)
- [Installation & Lokale Entwicklung](#-installation--lokale-entwicklung)
- [Deployment (Vercel) & Edge Relay](#-deployment-vercel--edge-relay)
- [Lizenz](#-lizenz)

---

## 🌟 Überblick & Highlights

Byokspace vereint modernste generative KI-Werkzeuge und Entwicklertools in einer einzigen performanten Webanwendung:

1. **Vollwertiger Web-Code-Editor** mit nativem Lese- und Schreibzugriff auf dein lokales Dateisystem ohne Server-Upload (Chromium File System Access API).
2. **KI-Pair-Programmer der nächsten Generation** mit **nativem Tool Calling (`write_file`, `read_file`, `list_files`)**, automatischer **Token-Limit-Fortsetzung** und **Snapshot-Undo**.
3. **Multi-Modell-Zusammenarbeit (Dual- & Parallel-Mode)**: Lass einen Architekten (z. B. o3-mini oder Claude 3.7) das System planen und den Lead-Coder (z. B. DeepSeek V3 / Coder) die Dateien autonom umsetzen.
4. **Professionelles Creative Image Studio** für moderne Bildmodelle mit Inpainting-Pinsel, Clothes Swap (Virtual Wardrobe), Image-to-Image und LoRA/Safetensors-Steuerung.
5. **Creative Multi-Modal Suite:** Dedizierte Studios für **Voice** (Whisper STT & ElevenLabs TTS), **Video** (Kling, Runway, Luma, MiniMax) und **Music & SFX** (Suno AI, Stem Separator & Audio Analysis).
6. **Workflow Hub (ByokFlow / n8n Adapter):** Visuelle Canvas-Oberfläche für DAG-Automatisierungen zwischen Code, Studios und KI-Modellen.
7. **BYOK (Bring Your Own Key):** Keine erzwungenen Abonnements. Nutze deine eigenen Keys oder komplett kostenfreie lokale Modelle via Ollama / LM Studio.
8. **100% Mehrsprachig (i18n):** Vollständig lokalisiert in Englisch, Deutsch, Polnisch und Spanisch mit dynamischer Sprachumschaltung.

---

## 🤖 Autonomes AI-Pair-Programming (Tool Calling & Auto-Continue)

Frühere AI-Chat-Oberflächen scheitern oft an großen Programmieraufgaben: Werden mehrere Dateien auf einmal ausgegeben, reißt die Antwort mitten im Code ab, weil das Token-Limit erreicht ist. Byokspace löst dies mit einer modernen Agenten-Architektur:

### 1. Natives Tool Calling (`write_file`, `read_file`, `list_files`)
- Anstelle riesiger unformatierter Codeblöcke im Chat ruft das Modell die Funktion `write_file(path, content)` auf.
- **Einzelübertragung pro Datei:** Jede Datei wird als eigenständiger strukturierter Schritt übergeben. Selbst 10 oder 20 Dateien in einem Auftrag überfordern das Modell nicht mehr.
- **Hybrid-Fallback:** Für ältere Modelle oder Server ohne Tool-Unterstützung bleibt der Textblock-Parser (`<<<FILE: pfad>>>...<<<END_FILE>>>`) voll erhalten.
- **Visuelle Kennzeichnung:** Generierte Dateien werden im Chat mit der Plakette `⚡ Tool-Call` gekennzeichnet.

### 2. Automatische Token-Limit-Fortsetzung (`finish_reason === "length"`)
- Wenn ein Modell während einer sehr langen Generierung das Ausgabetoken-Limit erreicht, meldet die API `finish_reason: "length"`.
- Byokspace erkennt diesen Statuscode im Stream automatisch und sendet im Hintergrund nahtlos einen Folgeaufruf, um den Code exakt an der Abbruchkante fortzusetzen.
- Kein manuelles Tippen von *"bist du fertig?"* oder *"weiter"* mehr nötig.

### 3. Snapshot-Undo-System (Änderungshistorie)
- Bevor eine Datei durch die KI überschrieben oder angelegt wird, erstellt Byokspace einen automatischen Speicher-Snapshot des vorherigen Stands.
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

## 🚀 Architektur & Studios

Im oberen Header kann nahtlos zwischen allen Studios und Arbeitsbereichen gewechselt werden:

```mermaid
flowchart TD
    Nav["🌌 Byokspace Header & Navigation"]

    subgraph CodeArea["💻 1. Code Studio"]
        direction TB
        B["Code Studio"] --> B1["Chromium File System API"]
        B --> B2["CodeMirror 6 Multi-Tab Editor"]
        B --> B3["Tool Calling (write_file)"]
        B --> B4["Snapshot Undo System"]
    end

    subgraph ImageArea["🎨 2. Image Studio"]
        direction TB
        C["Image Studio"] --> C1["txt2img & img2img"]
        C --> C2["Inpainting & Auto-Masking"]
        C --> C3["Virtual Wardrobe (Clothes Swap)"]
        C --> C4["LoRA & Safetensors"]
    end

    subgraph VoiceArea["🎙️ 3. Voice Studio"]
        direction TB
        D["Voice Studio"] --> D1["Whisper Speech-to-Text"]
        D --> D2["ElevenLabs & Cloud TTS"]
        D --> D3["Voice Archive & History"]
    end

    subgraph VideoArea["🎬 4. Video Studio"]
        direction TB
        E["Video Studio"] --> E1["Text-to-Video & Image-to-Video"]
        E --> E2["Kling / Runway / Luma / MiniMax"]
        E --> E3["Task Polling & Cinema Player"]
    end

    subgraph MusicArea["🎵 5. Music & SFX Studio"]
        direction TB
        F["Music Studio"] --> F1["Suno AI Text-to-Song (v3.5 / v4)"]
        F --> F2["AI Lyrics Generator & Suno Tags"]
        F --> F3["Stem Splitter & Audio Analysis"]
    end

    subgraph FlowArea["⚡ 6. Workflow Hub"]
        direction TB
        G["Workflow Hub"] --> G1["React Flow Canvas"]
        G --> G2["n8n Workflow Adapter (Import/Export)"]
        G --> G3["Autonomous DAG Runner Engine"]
    end

    Nav --> CodeArea
    CodeArea --> ImageArea
    ImageArea --> VoiceArea
    VoiceArea --> VideoArea
    VideoArea --> MusicArea
    MusicArea --> FlowArea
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

### 3. Voice Studio
Das Voice Studio integriert moderne Sprach- und Audiomodelle für Audio-Transkription und Sprachsynthese:

* **Speech-to-Text (Transkription):**
  * Aufnahme direkt über das Mikrofon oder Datei-Upload (MP3, WAV, M4A, OGG, WebM).
  * Leistungsstarke Transkription via **OpenAI Whisper** oder kompatible Endpunkte mit Zeitstempeln und automatischer Spracherkennung.
  * 1-Klick-Übergabe des transkribierten Textes direkt in den KI-Chat oder Editor.
* **Text-to-Speech (Synthese):**
  * Unterstützung für **ElevenLabs** (Multilingual v2, Turbo 2.5, Dialogue v3), **OpenAI TTS** (tts-1, tts-1-hd) sowie **Kie.ai**-Modelle.
  * Feineinstellung von Voice-Settings: Stability, Similarity Boost, Style Exaggeration und Speaker Boost.
  * Browser-interne Web Speech API als kostenloser Offline-Fallback.
* **Integrierter Audio-Player & History:**
  * Wellenform-Visualisierung, Playback-Speed, Loop-Funktion und MP3-Download.
  * Lokale Speicherung aller Sprachgenerierungen in IndexedDB (`Byokspace_VoiceDB_v1`).

---

### 4. Video Studio
Generiere hochdynamische Videos direkt aus Text oder Bildern:

* **Text-to-Video & Image-to-Video:**
  * Unterstützte Spitzenmodelle: **Kling 1.5 Video**, **Runway Gen-3 Alpha**, **Luma Dream Machine**, **Hailuo MiniMax** und **Wan 2.1**.
  * Parameterkontrolle: Prompt, Negative Prompt, Seitenverhältnis (`16:9`, `9:16`, `1:1`), Dauer (5s / 10s) und Bewegungskontrolle.
* **Asynchrones Task-Polling:**
  * Automatische Hintergrundabfrage des Renderstatus via Task-IDs ohne Blockieren der UI.
* **Cinema Video Player:**
  * Fullscreen-Modus, Frame-by-Frame Scrubbing, Loop und MP4-Direktdownload.
  * Persistente Speicherung in IndexedDB (`Byokspace_VideoDB_v1`).

---

### 5. Music Studio & Sound FX
Ein vollwertiges Studio für musikalische Komposition und Audiobearbeitung:

* **Text-to-Song (Suno AI Integration):**
  * Komponiere vollständige Songs mit Gesang und Instrumentierung über **Suno v3.5** und **Suno v4** (via Kie.ai).
  * Genre-Presets (Lo-Fi, Synthwave, Cinematic Orchestral, Cyberpunk Rock, Chillhop etc.).
* **AI Lyrics Generator & Suno Tags Catalog:**
  * Strukturierter Songtext-Editor mit automatischer Tag-Injektion (`[Verse]`, `[Chorus]`, `[Drop]`, `[Bridge]`, `[Guitar Solo]`, `[Outro]`).
  * KI-gestütztes Verfassen von Songtexten zu einem vorgegebenen Thema.
* **Sound FX Synthese:**
  * Kurze Geräuscheffekte und Ambient-Sounds für Spiele, Apps oder Videos (AudioGen, Stable Audio).
* **Stem Separator & Demucs-Schnittstelle:**
  * Trennung von Audio-Tracks in Einzelspuren: Vocals, Drums, Bass und sonstige Instrumente.
* **Audio-to-Prompt & Musikanalyse:**
  * Analysiere existierende Musikstücke auf Tempo (BPM), Tonart, Stimmung und Instrumente für gezieltes Prompting.

---

### 6. Workflow Hub
Visuelle Knoten-basierte Automatisierungsbühne:

* **React Flow Canvas:**
  * Visuelles Erstellen komplexer Pipelines mit Drag-and-Drop Verbindungen.
  * Node-Typen: `Trigger`, `LLM`, `Chat`, `File` (Dateisystem lesen/schreiben), `Studio` (Bilder generieren), `Logic` (If/Else-Bedingungen), `Http` (externe APIs) und `Section` (optische Gruppierung).
* **n8n Workflow Adapter:**
  * 100% kompatibler Import und Export von n8n-Workflow-JSONs.
  * Nahtlose Portierbarkeit von Automatisierungen zwischen n8n und Byokspace.
* **Autonomer Workflow Runner (DAG Engine):**
  * Führt Workflows Schritt für Schritt aus, löst Abhängigkeiten auf und übergibt Ergebnisse dynamisch zwischen Code-Editor, Studios und Chat.
* **Smart Detour Edge Routing:**
  * Wähle zwischen klassischen Bezier-Kurven oder intelligentem Hindernis-Routing, um überlappende Verbindungen automatisch zu umgehen.

---

## 🌐 Mehrsprachigkeit (i18n)

Byokspace ist von Grund auf internationalisiert und bietet vollwertige Übersetzungen für:

* 🇬🇧 **English (en)**
* 🇩🇪 **Deutsch (de)**
* 🇵🇱 **Polski (pl)**
* 🇪🇸 **Español (es)**

Die Sprache kann jederzeit über den Globus-Button im Header gewechselt werden. Datumsformate, Pluralregeln und studio-spezifische Fachbegriffe passen sich in Echtzeit an.

---

## 🎯 Smarte Modelfilterung & Schutz

Um Fehlaufrufe und fehlerhafte Generierungen zu verhindern, besitzt Byokspace eine strikte **Capability-Engine**:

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

## 🧩 Modulares Plugin-Ökosystem & Core-Architektur

Byokspace basiert auf einer **konsequent modularen Micro-Plugin-Architektur**. Fast alle großen Anwendungsbereiche der Plattform sind selbst als eigenständige Core-Plugins implementiert – das bedeutet: **Volle Modularität und Anpassungsfähigkeit für jeden Nutzer!**

### 🔌 Module als Plugins ein- und ausschalten
Sämtliche Studio- und Interaktionsmodule sind als Core-Plugins registriert und können im **Plugin Manager** (`🧩` Icon im Header) per Klick individuell **aktiviert oder deaktiviert** werden:

* 💬 **Chat (`com.byokspace.chat`):** Der AI Pair Programmer und Konversationspartner. Brauchst du nur den Code-Editor oder die Studios? Deaktiviere den Chat mit einem Klick.
* 🎨 **Image Studio (`com.byokspace.image-studio`):** Schaltet die gesamte Bilderzeugung (txt2img, img2img, Inpainting, Clothes Swap) bei Bedarf ein oder aus.
* 🎙️ **Voice Studio (`com.byokspace.voice-studio`):** Sprachaufnahme, Whisper STT und ElevenLabs TTS.
* 🎬 **Video Studio (`com.byokspace.video-studio`):** KI-Videogenerierung und Cinema Player.
* 🎵 **Music Studio (`com.byokspace.music-studio`):** Suno Song-Generierung, Stem Splitter & Audio-Analyse.
* ⚡ **Workflow Hub (`com.byokspace.workflow-hub`):** Der visuelle n8n-kompatible Flow Canvas.

> [!TIP]
> Deaktivierte Module werden komplett aus der Benutzeroberfläche (Header-Tabs, Sidebars, Shortcuts und Hintergrund-Routinen) entfernt. So konfigurierst du Byokspace genau zu der schlanken Arbeitsumgebung, die du aktuell benötigst!

---

### 🛠️ Eigene Plugins programmieren & erweitern

Entwickler können mit gewöhnlichem modernem JavaScript (ES-Modulen) in wenigen Minuten eigene Erweiterungen schreiben. Plugins laufen in einer sicheren, isolierten Sandbox und können zur Laufzeit ohne Neustart der App geladen und getestet werden:

* **Eigene Bühnen-Tabs (Stage Tabs):** Erstelle völlig neue Hauptbereiche im Header (wie ein eigenes 3D-Studio, Datenbank-Viewer oder API-Tester).
* **Sidebar-Panels:** Integriere benutzerdefinierte Werkzeuge, Dateibäume oder Notizblöcke in die linke Seitenleiste.
* **Header-Aktionen:** Platziere 1-Klick-Buttons im oberen Header (z. B. für Code-Formatierung, Git-Sync oder Schnellanalysen).
* **Eigene Slash-Befehle (`/commands`):** Registriere individuelle Chat-Befehle (z. B. `/refactor`, `/todos`, `/deploy`, `/audit`), die Prompts manipulieren oder Aktionen auslösen.
* **Dateisystem & Editor API:** Lese oder bearbeite Dateien im geöffneten Workspace sicher über das granulare Berechtigungssystem (`editor:read`, `editor:write`, `workspace:read`, `workspace:write`).
* **KI & Image Generierung:** Nutze die vom Anwender konfigurierten KI-Modelle direkt in deinen Plugins (`api.ai.complete`, `api.ai.stream`, `api.image.generate`).
* **Isolierter Speicher & Events:** Jedes Plugin erhält einen eigenen `api.storage`-Bereich und kann über `api.events` auf System- und Nutzeraktionen lauschen.

#### Minimales Plugin-Beispiel:
```javascript
export default {
  id: "com.developer.quick-format",
  name: "Quick Formatter",
  version: "1.0.0",
  author: "Dein Name",
  description: "Fügt einen Format-Button in den Header ein.",
  permissions: ["ui:header", "editor:read", "editor:write"],

  activate(api) {
    // Button im oberen Header registrieren
    return api.ui.registerHeaderAction({
      id: "format-code",
      title: "Format Code",
      icon: "Sparkles",
      onClick: () => {
        const text = api.editor.getSelectedText();
        if (text) {
          api.editor.insertText(text.trim());
        }
      }
    });
  }
};
```

* **1-Klick-Installation:** Per URL (GitHub Raw/Gist), lokaler `.js`-Datei oder über das integrierte **Developer Studio** mit Live-Preview.

Ausführliche Dokumentation, alle verfügbaren API-Methoden, Berechtigungen und schlüsselfertige Vorlagen findest du im [PLUGINS.md Entwicklerhandbuch](PLUGINS.md).

---

## 📁 Projektstruktur

```text
Byokspace/
├── api/
│   ├── chat.js                   # Vercel Serverless Edge Relay (SSRF-Schutz & CORS Proxy)
│   ├── search.js                 # Live DuckDuckGo Websearch Endpoint
│   └── verify-license.js         # Lemonsqueezy Lizenzprüfungs-Endpoint
├── src/
│   ├── components/
│   │   ├── ImageStudio/          # Image Studio (Canvas, Inpainting, Wardrobe, LoRA)
│   │   ├── VoiceStudio/          # Voice Studio (Whisper STT, ElevenLabs TTS, Player)
│   │   ├── VideoStudio/          # Video Studio (Kling, Runway, Luma, Cinema Player)
│   │   ├── MusicStudio/          # Music Studio (Suno AI, Stem Separator, Lyrics Gen)
│   │   ├── Modals/               # Einstellungen, Profile, Plugins & FAQ Dialoge
│   │   ├── Chat.jsx              # AI Pair Programmer (Tool Calling & Undo)
│   │   ├── Editor.jsx            # CodeMirror 6 Multi-Tab Editor
│   │   ├── Header.jsx            # Marken-Navigation, Studios & Sprachauswahl
│   │   ├── PartnerChat.jsx       # Analytischer Multi-Modell Chat
│   │   └── Sidebar.jsx           # Dateibaum, Workflow-Explorer & Navigation
│   ├── context/
│   │   ├── AppContext.jsx        # Globaler State (Keys, Endpoints, Snapshots)
│   │   ├── I18nContext.jsx       # Lokalisierung (en, de, pl, es)
│   │   ├── NavigationContext.jsx # URL Routing & Tab-Wechsel
│   │   └── PluginContext.jsx     # Plugin-Lebenszyklus & Registrierungen
│   ├── i18n/                     # Sprachkataloge & Übersetzungen
│   ├── plugins/
│   │   ├── builtin/              # Core-Plugins (Chat, Studios, Workflow Hub)
│   │   ├── workflow-hub/         # ByokFlow Engine, n8n-Adapter & Canvas
│   │   ├── pluginAPI.js          # Berechtigungs-Facade für Plugins
│   │   ├── pluginManager.js      # Plugin-Lebenszyklus & Storage
│   │   └── pluginSandbox.js      # Isolierte iframe-Sandbox & RPC
│   ├── utils/
│   │   ├── aiTools.js            # Workspace Tool-Calling (write_file, read_file)
│   │   ├── api.js                # AI Multi-Provider Client mit Streaming
│   │   ├── fileSystem.js         # Chromium File System Access API
│   │   ├── localDB.js            # IndexedDB Speicherung
│   │   ├── musicService.js       # Suno & Audio Services
│   │   ├── videoService.js       # Video Generation Task Engine
│   │   └── voiceUtils.js         # Audio & Voice Processing
│   ├── App.jsx                   # Hauptlayout & Bühnen-Manager
│   └── main.jsx                  # React 18 Entry Point
├── tests/                        # Node.js Unit- & Integrationstests
├── package.json                  # Projektabhängigkeiten & Scripts
├── PLUGINS.md                    # Ausführliches Plugin-Entwicklerhandbuch
└── README.md                     # Diese Dokumentation
```

---

## 💻 Installation & Lokale Entwicklung

### Voraussetzungen
* [Node.js](https://nodejs.org/) (Version 18 oder höher empfohlen)
* Ein Chromium-basierter Browser (Google Chrome, Microsoft Edge, Brave, Opera) für die native `File System Access API`.

### 1. Repository klonen & installieren
```bash
git clone https://github.com/Tomecy-Systems/Byokspace.git
cd Byokspace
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

Byokspace kann mit einem Klick auf **Vercel** bereitgestellt werden:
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
