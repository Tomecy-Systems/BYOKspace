# Byokspace – Feature-Übersicht

**Byokspace (v0.25 Beta)** ist eine portable, webbasierte KI-Arbeitsumgebung und Creative Suite mit nativem Zugriff auf das lokale Dateisystem, einem autonomen AI Pair Programmer, visuellem Workflow-Hub sowie spezialisierten Studios für Bild, Sprache, Video und Musik – vollständig clientseitig nach dem **BYOK-Prinzip (Bring Your Own Key)**.

---

## 1. 💻 Code Studio & AI Pair Programmer
- **Lokaler Dateisystem-Zugriff:** Direkte Anbindung an lokale Projektordner über die **Chromium File System Access API** (kein Upload von Quellcode auf fremde Server).
- **Granulare Berechtigungsstufen:**
  - **Full Access (Read/Write):** Änderungen werden direkt auf die lokale Festplatte geschrieben.
  - **Protected (Read-Only):** Sicheres Inspizieren nicht vertrauenswürdiger Repositories ohne Überschreibungsrisiko.
- **CodeMirror 6 Multi-Tab-Editor:**
  - Syntax-Highlighting für **JavaScript, HTML, CSS, JSON und Python**.
  - Dark OneDark Theme, Zeilennummern, Einrückungshilfen und Änderungsindikatoren (Dirty-Status).
  - Tastaturkürzel (z. B. `Ctrl + S` zum direkten Speichern).
- **Integrierter AI Pair Programmer:**
  - **Autonomes Tool Calling:** Native Workspace-Funktionen (`write_file`, `read_file`, `list_files`) zum direkten Erstellen und Bearbeiten von Dateien.
  - **Bildanhänge & Vision-Erzwingung:** Direkter Bildimport sowie `Ctrl + V`-Paste aus der Zwischenablage mit automatischer Prüfung/Erzwingung eines Vision-fähigen Modells.
  - **Snapshot Undo System:** Automatische In-Memory-Snapshots vor jeder KI-Änderung mit Ein-Klick-Rollback (`Revert All Changes`) oder dateiweisem Zurücksetzen.
  - **Automatic Token Limit Continuation:** Erkennt automatisch `finish_reason: "length"` bei großen Dateien und setzt die Generierung nahtlos fort.
  - **Automatic Hidden Sub-Chat Chunking (Map-Reduce):** Teilt übergroße Dateien und Prompts automatisch an Zeilenumbrüchen auf (`1min.ai` ab >90k Zeichen in 85k-Chunks, alle anderen Provider ab >400k Zeichen in 350k-Chunks), verarbeitet sie unsichtbar in versteckten Unterchats und setzt die Ergebnisse im Hauptchat zu einer einzigen Antwort zusammen.
- **Flexible Layouts:** Wechsel zwischen **Full Stage** (maximierter Editor) und **Split View** (Editor + Pair Programmer nebeneinander).
- **Projekt-Templates:** Schneller Start neuer Projekte über vordefinierte Vorlagen.

---

## 2. 💬 Chat (Multi-Model Chat & Collaboration)
- **Dediziertes Chat-Modul (`com.byokspace.chat`):** Für Architekturplanung, Strategie, Code-Reviews und Prompt Engineering ohne direktes Überschreiben von Workspace-Dateien.
- **Rollen-Personas:**
  - **Architect & Planner:** Ausarbeitung von Architektur- und Umsetzungsplänen.
  - **Code Reviewer & Quality:** Prüfung auf Bugs, Edge Cases und Performance-Probleme.
  - **Security Auditor:** Analyse von Angriffsvektoren, Injections und Schwachstellen.
  - **QA & Test Engineer:** Erstellung von Testplänen, Mocks und Validierungs-Suites.
- **Multi-Model-Kollaboration:**
  - **Dual Mode (Handoff):** Ein Architect-Modell erstellt den Plan und übergibt ihn nahtlos an das Coder-Modell zur Umsetzung.
  - **Parallel Mode (Model Duel):** Sendet denselben Prompt gleichzeitig an zwei verschiedene Modelle (z. B. Claude vs. DeepSeek) für den direkten Side-by-Side-Vergleich.
- **Web-Suche & Bildanhänge:** Unterstützung für Web-Search-Integration sowie multimodale Eingaben (Bildimport und `Ctrl + V`-Paste mit automatischer Vision-Modell-Erzwingung).

---

## 3. 🎨 Image Studio (Creative Image Studio)
- **Text-to-Image (txt2img) & Image-to-Image (img2img):** Bildgenerierung und -transformation mit modernen KI-Modellen.
- **Inpainting & Auto-Masking:** Pinsel-Werkzeug und automatische Maskierung zur gezielten Bearbeitung einzelner Bildbereiche.
- **Virtual Wardrobe (Clothes Swap):** Spezieller Workflow zum Austauschen von Kleidung auf Bildern.
- **LoRA & Safetensors-Verwaltung:** Integration und Verwaltung eigener LoRA-Modelle und Safetensors-Dateien.
- **Canvas Viewport & Filmstrip:** Interaktiver Arbeitsbereich mit Verlauf/Filmstrip und direktem Export bzw. `Save to Project` in das lokale Verzeichnis.

---

## 4. ⚡ Workflow Hub (Visual Node DAG Engine)
- **Visueller React-Flow-Canvas:** Knotenbasierter Editor zur Automatisierung von KI- und Entwicklungs-Pipelines.
- **Vielfältige Node-Typen:** Trigger, LLM, Chat, Code, File, HTTP, Logic, Studio (Image/Voice/Video/Music), Section und generische n8n-Nodes.
- **Autonome DAG Runner Engine:** Führt komplexe Workflows mit konfigurierbaren Modell-Rollen, Edge-Routing und automatischen Layout-Optionen aus.
- **n8n Workflow Adapter:** Import und Export von Workflows im n8n-Format sowie vorgefertigte Workflow-Templates.

---

## 5. 🎙️ Voice Studio
- **Speech-to-Text (STT):** Transkription von Audioaufnahmen und Audiodateien via Whisper STT.
- **Text-to-Speech (TTS):** Sprachsynthese über ElevenLabs und Cloud-TTS-Anbieter.
- **Audio Player & Voice History:** Integrierter Player sowie lokales Archiv aller generierten und transkribierten Sprachdateien.

---

## 6. 🎬 Video Studio
- **Text-to-Video & Image-to-Video:** Erstellung von Videos aus Textprompts oder Referenz- bzw. Last-Frame-Bildern (inkl. automatischem Upload von Base64-Bildern vor der Generierung).
- **Unterstützte Modelle/Provider:** Kling, Runway, Luma, MiniMax, Wan 2.1 u. a. mit capability-aware Payloads und automatischem 422-Retry.
- **Task Polling & Cinema Player:** Asynchrone Statusabfrage laufender Render-Jobs, Video-Historie und integrierter Cinema Player.

---

## 7. 🎵 Music & SFX Studio
- **Text-to-Song (Suno AI):** Musikgenerierung (u. a. Suno v3.5 / v4) inklusive Sound-FX-Tab.
- **AI Lyrics Generator & Suno Tags:** KI-gestützte Songtext-Erstellung mit passenden Struktur- und Stil-Tags.
- **Stem Splitter:** Auftrennung von Musikstücken in einzelne Spuren (Vocals, Drums, Bass, Instrumente).
- **Music Metadata Editor & High-Quality Export:** Bearbeitung von **MP3 ID3v2.3**- und **WAV RIFF/ID3**-Metadaten inkl. Cover-Art, JSON-/Cover-Export sowie Audio-Export in **MP3 (320 kbps / 48 kHz)** und **WAV (24-bit / 48 kHz)**.
- **Audio-to-Prompt & Audio-Analyse:** Analyse bestehender Audiodateien, Prompt-Extraktion und Export-Funktionen.

---

## 8. 🔌 Modulares Plugin-System
- **Toggelbare Kernmodule:** Alle Studios und Hauptmodule (Chat, Images, Workflows, Voice, Video, Music) sind als Plugins umgesetzt und lassen sich im **Plugin Manager** einzeln aktivieren oder deaktivieren.
- **Erweiterbarkeit:** Unterstützung für eigene benutzerdefinierte Plugins (dokumentiert in `PLUGINS.md`).

---

## 9. 🔑 BYOK, Provider, Pricing & Datenschutz
- **Bring Your Own Key (BYOK):** Keine Pflicht-Abonnements; Nutzung eigener API-Keys (**OpenAI**, **Anthropic**, **DeepSeek**, **Kie.ai**, **MWAPI**, **ElevenLabs**, **Requesty**, **Cloudflare** u. v. m.) oder komplett kostenlos und offline mit lokalen Endpunkten (**Ollama**, **LM Studio**). Modelle werden automatisch ausgeblendet, solange keine passende API verbunden ist.
- **API-Profile & Model Inspector:** Integrierter **Model-Inspect-Schritt** direkt bei der Einrichtung von API-Profilen sowie tägliche Synchronisation aktueller Modellpreise zur Einsicht von Fähigkeiten und Kosten.
- **100 % Clientseitiger Datenschutz:**
  - API-Keys liegen ausschließlich im lokalen Browser (`localStorage`).
  - Chats, Snapshots und generierte Medien liegen lokal in `IndexedDB`.
  - Kein zentrales Backend, kein Benutzerkonto, keine Telemetrie-Datenbank.
  - Optionales, zustandsloses **Vercel Edge Relay** (`/api/chat`) zur Umgehung von Browser-CORS-Restriktionen ohne Logging oder Speicherung.

---

## 10. 🌍 Mehrsprachigkeit (i18n) & UI/UX
- **Live-Sprachwechsel:** Vollständig lokalisiert in **Deutsch (DE)**, **Englisch (EN)**, **Polnisch (PL)** und **Spanisch (ES)**.
- **Responsive Design & Mobile UX:** Desktop-Navigation über den Header sowie angepasste **Mobile Bottom Navigation**, responsiver Drawer, wischbare Tabs (Swipeable Tabs) und Touch-Steuerung für kleinere Bildschirme.
- **Import/Export & Backup:** Lokale Sicherung und Wiederherstellung von Einstellungen, API-Profilen und Projekten.
