# 🌌 Byokspace v0.25 (Beta)

> **Portable Web-based AI Operating Environment & Creative Studio** featuring native local file system access (Chromium File System Access API), an AI Pair Programmer with native **Tool Calling (`write_file`)**, automatic **Token Limit Continuation**, **Snapshot Undo System**, visual **Workflow Hub (Node DAG Engine / n8n Adapter)**, and a complete creative suite for **Image, Voice, Video & Music Studio**.

[![React](https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![CodeMirror](https://img.shields.io/badge/CodeMirror-6-d33a2c?logo=codemirror&logoColor=white)](https://codemirror.net/)
[![i18n](https://img.shields.io/badge/i18n-EN%20%7C%20DE%20%7C%20PL%20%7C%20ES-success)](#-multilingual-support-i18n)
[![License: Source-Available](https://img.shields.io/badge/License-Source--Available%20(Non--Commercial)-blue.svg)](LICENSE)

---

## 🔒 100% Privacy & Transparency: Where Are Your Keys & Data Stored?

> [!IMPORTANT]
> **Key Statement Upfront:**
> **The developer / operator of Byokspace has zero access to your data, your source code, your prompts, or your API keys at any time!**
> There is **no external user account**, **no central data backend**, and **no telemetry database**. The application executes completely client-side inside your browser (on your machine).

### 🔍 Detailed Transparency Matrix (Storage Locations)

| Data Type | Storage Location | Purpose & Access |
| :--- | :--- | :--- |
| **API Keys (OpenAI, DeepSeek, Kie, Anthropic, etc.)** | **Browser `localStorage`** (e.g. `vibe_key_openai`, `vibe_endpoints_v3`) | Stored exclusively inside your local browser. Keys are only sent directly to the AI endpoint configured by you (as an `Authorization` header). |
| **Source Code & Workspace Files** | **Exclusively on your local disk** | Access is granted via the official `Chromium File System Access API`. There is **no upload** of your workspace files to remote servers. |
| **Chat History & AI Conversations** | **Browser `IndexedDB`** (`Byokspace_Storage_v1` / `chats`) | Your conversation sessions reside in your local browser database. You can export or delete sessions locally at any time. |
| **File Snapshots (Undo / Revert History)** | **Local React State & IndexedDB** | Before AI modifies files, previous file versions are snapshotted in local memory so you can click `↩️ Revert All Changes` to return to the original state. |
| **Generated Media (Images, Audio, Video)** | **Browser `IndexedDB`** (`Byokspace_*DB_v1`) | Generated assets remain local. Using the `Save to Project` button writes them straight into your local directory. |
| **Optional Relay Function (`/api/chat`)** | **Stateless Vercel Edge Function** | Acts solely as a transparent CORS tunnel to bypass browser CORS restrictions on certain third-party cloud APIs. **Nothing is logged, cached, or persisted**. Local endpoints (Ollama, LM Studio) connect straight to your machine without any relay. |

---

## 📑 Table of Contents

- [Privacy & Transparency (Zero Third-Party Access)](#-100-privacy--transparency-where-are-your-keys--data-stored)
- [Overview & Highlights](#-overview--highlights)
- [Architecture & Studios](#-architecture--studios)
  - [1. Code Studio (Standalone Module)](#1-code-studio-standalone-module)
  - [2. Chat & AI Coding Partner (Standalone Core Plugin)](#2-chat--ai-coding-partner-standalone-core-plugin)
  - [3. Creative Image Studio](#3-creative-image-studio)
  - [4. Voice Studio (Speech-to-Text & Cloud TTS)](#4-voice-studio)
  - [5. Video Studio (Text-to-Video & Image-to-Video)](#5-video-studio)
  - [6. Music Studio & Sound FX (Suno AI, Stems & Audio Analysis)](#6-music-studio--sound-fx)
  - [7. Workflow Hub (Node DAG Engine & n8n Adapter)](#7-workflow-hub)
- [Autonomous AI Pair Programming (Tool Calling & Auto-Continue)](#-autonomous-ai-pair-programming-tool-calling--auto-continue)
- [Coding Roles & Multi-Model Workflows](#-coding-roles--multi-model-workflows)
- [Multilingual Support (i18n)](#-multilingual-support-i18n)
- [Supported AI Providers & Endpoints (BYOK)](#-supported-ai-providers--endpoints-byok)
- [Modular Plugin Ecosystem & Core Architecture (Complete Guide in PLUGINS.md)](#-modular-plugin-ecosystem--core-architecture)
  - [Modules as Toggable Plugins](#-modules-as-toggable-plugins)
  - [Authoring Custom Plugins](#-authoring-custom-plugins)
- [Project Structure](#-project-structure)
- [Installation & Local Development](#-installation--lokale-entwicklung)
- [Deployment (Vercel) & Edge Relay](#-deployment-vercel--edge-relay)
- [License](#-license)

---

## 🌟 Overview & Highlights

Byokspace unifies cutting-edge generative AI models and production developer tooling inside a single lightweight, high-performance web workspace:

1. **Full Web-Based Code Editor** with native read/write access to your local file system without remote uploads (Chromium File System Access API).
2. **Next-Generation AI Pair Programmer** with **native Tool Calling (`write_file`, `read_file`, `list_files`)**, automatic **Token Limit Continuation**, and **Snapshot Undo**.
3. **Multi-Model Collaboration (Dual & Parallel Modes)**: Let an Architect (e.g., o3-mini or Claude 3.7) design the architecture, and hand over the plan to the Lead Coder (e.g., DeepSeek V3 / Coder) to generate all files autonomously.
4. **Professional Creative Image Studio** supporting modern image models with Inpainting brush, Clothes Swap (Virtual Wardrobe), Image-to-Image, and LoRA/Safetensors management.
5. **Creative Multi-Modal Suite:** Dedicated studios for **Voice** (Whisper STT & ElevenLabs TTS), **Video** (Kling, Runway, Luma, MiniMax, Wan 2.1), and **Music & SFX** (Suno AI, Stem Separator & Audio Analysis).
6. **Workflow Hub (ByokFlow / n8n Adapter):** Visual canvas for node-based DAG automations connecting code, studios, and AI models.
7. **BYOK (Bring Your Own Key):** No mandatory subscriptions. Use your own API keys or run completely free and offline with Ollama or LM Studio.
8. **100% Multilingual (i18n):** Fully localized in English, German, Polish, and Spanish with live language switching.

---

## 🚀 Architecture & Studios

Switch seamlessly between all studios and workspaces using the top navigation header:

```mermaid
flowchart TD
    Nav["🌌 Byokspace Header & Navigation"]

    subgraph CodeArea["💻 1. Code Studio (Standalone Module)"]
        direction TB
        B["Code Studio"] --> B1["Chromium File System API"]
        B --> B2["CodeMirror 6 Multi-Tab Editor"]
        B --> B3["Direct Local Read/Write Engine"]
        B --> B4["Multi-File Tab Management"]
    end

    subgraph ChatArea["💬 2. Chat & AI Coding Partner (Standalone Core Plugin)"]
        direction TB
        H["Chat / AI Partner Plugin"] --> H1["Autonomous Tool Calling (write_file)"]
        H --> H2["Snapshot Undo & Revert History"]
        H --> H3["Multi-Model Roles & Handover (Dual/Parallel)"]
        H --> H4["Active File Context & Streaming"]
    end

    subgraph ImageArea["🎨 3. Image Studio"]
        direction TB
        C["Image Studio"] --> C1["txt2img & img2img"]
        C --> C2["Inpainting & Auto-Masking"]
        C --> C3["Virtual Wardrobe (Clothes Swap)"]
        C --> C4["LoRA & Safetensors"]
    end

    subgraph VoiceArea["🎙️ 4. Voice Studio"]
        direction TB
        D["Voice Studio"] --> D1["Whisper Speech-to-Text"]
        D --> D2["ElevenLabs & Cloud TTS"]
        D --> D3["Voice Archive & History"]
    end

    subgraph VideoArea["🎬 5. Video Studio"]
        direction TB
        E["Video Studio"] --> E1["Text-to-Video & Image-to-Video"]
        E --> E2["Kling / Runway / Luma / MiniMax"]
        E --> E3["Task Polling & Cinema Player"]
    end

    subgraph MusicArea["🎵 6. Music & SFX Studio"]
        direction TB
        F["Music Studio"] --> F1["Suno AI Text-to-Song (v3.5 / v4)"]
        F --> F2["AI Lyrics Generator & Suno Tags"]
        F --> F3["Stem Splitter & Audio Analysis"]
    end

    subgraph FlowArea["⚡ 7. Workflow Hub"]
        direction TB
        G["Workflow Hub"] --> G1["React Flow Canvas"]
        G --> G2["n8n Workflow Adapter (Import/Export)"]
        G --> G3["Autonomous DAG Runner Engine"]
    end

    Nav --> CodeArea
    CodeArea --> ChatArea
    ChatArea --> ImageArea
    ImageArea --> VoiceArea
    VoiceArea --> VideoArea
    VideoArea --> MusicArea
    MusicArea --> FlowArea
```

---

### 1. Code Studio (Standalone Module)

> [!NOTE]
> **Independent Code Workspace:** The Code Studio is an independent core development module. It focuses purely on local filesystem access, file browsing, and multi-tab editing — completely functional on its own without requiring the AI Chat.

* **Real Local File System Access:** Built upon the modern Chromium `File System Access API`. Open any project directory on your machine — files are read, edited, and saved straight to your local drive without uploading anything to a remote server.
* **Granular Permission States:**
  * 🟢 **Full Access (Read/Write):** Code changes write directly to your disk.
  * 🔒 **Protected (Read-Only):** Safely inspect untrusted repositories without overwrite risks.
* **CodeMirror 6 Multi-Tab Editor:**
  * Syntax highlighting for **JavaScript, HTML, CSS, JSON, and Python**.
  * Dark OneDark theme, line numbers, indentation guides, and dirty indicators (unsaved changes).
  * Standard keyboard shortcuts (e.g. `Ctrl + S` to save immediately).
* **Flexible Layout Options:** Run in **Full Stage** mode for a maximized, distraction-free code editor, or combine with the Chat in **Split View** side-by-side.

---

### 2. Chat & AI Coding Partner (Standalone Core Plugin)

> [!NOTE]
> **Independent Core Plugin (`com.byokspace.chat`):** The Chat & AI Coding Partner is an autonomous plugin that can be enabled, disabled, or configured independently in the Plugin Manager. It connects into the Code Studio via permissions and APIs, providing intelligent pair-programming, automated tool execution, and strategic advice.

* **Autonomous AI Pair Programmer & Tool Calling:**
  * Native execution of file operations directly on the workspace via tool calling (`write_file`, `read_file`, `list_files`).
  * Automatic **Snapshot Undo System** (`↩️ Revert All Changes`): Takes instant memory snapshots before any file modification so you can undo changes with a single click.
  * **Automatic Token Limit Continuation** (`finish_reason: "length"`): Resumes code generation automatically when models reach output limits.
* **Analytical Partner Chat & Multi-Model Collaboration:**
  * Dedicated role personas: Architect & Planner, Lead Developer / Coder, Code Reviewer, Security Auditor, QA Engineer.
  * **Dual Mode (Handoff):** Architect plans the solution and hands it over to the Lead Developer to code.
  * **Parallel Mode:** Compare responses from two different models simultaneously side-by-side.
* **Context Awareness & Flexibility:**
  * One-click active-file context attachment from the Code Studio into the conversation.
  * Real-time streaming output with formatted syntax-highlighted code fences and one-click copy.
  * Usable in **Split View** alongside the editor, as a dedicated **Center Chat** tab, or turned off entirely via the Plugin Manager if you just want a pure code editor.

---

### 3. Creative Image Studio

The Image Studio offers specialized workflows for generative artwork:

#### A. Text to Image (txt2img)
* Synthesize high-resolution imagery from natural language prompts.
* **Aspect Ratios & Dimensions:** `1:1`, `16:9`, `9:16`, `4:3`, `3:2`, `21:9`, or custom pixel resolutions.
* **Style Presets:** Cinematic, Anime, Photorealistic, Oil Painting, Watercolor, Pixel Art, Gothic, and more.
* **Fine-Tuning:** Negative Prompt, CFG Scale (Guidance), Seed (reproducibility), and parallel batch generation (up to 4 images).
* **AI Prompt Enhancer:** Expand concise prompts into detailed prompt engineering descriptions using your connected chat model.

#### B. Image to Image (img2img)
* Transform existing graphics and sketches into new artwork.
* **Denoising Strength Slider:** Choose precisely how much freedom the AI has to deviate from the reference image.
* **Dithered Anchor Matrix:** Special Bayer dithering mask anchors key pixel references to maintain facial expressions, composition, and colors across models like DALL-E 2.
* Drag & drop, clipboard paste (`Ctrl + V`), or 1-click **"Use as Ref"** from the session history.

#### C. Inpaint & Mask (Canvas Editor)
* **Interactive Drawing Canvas:** Paint brush strokes precisely over areas you want the model to regenerate.
* **Brush Controls:** Variable brush radius, clear mask, invert mask.
* **Canvas Navigation:** Fit to screen, 100% original size, zoom & pan.
* **Dual Mask Architecture:** Automatically renders transparent alpha PNGs (for OpenAI DALL-E 2 Edit API) as well as black-and-white mask buffers (for Stable Diffusion Inpainting on Cloudflare).

#### D. Clothes Swap (Virtual Wardrobe)
* **Dual Upload Setup:** Upload one photo for **Model** (portrait/person) and one for **Clothes** (garment reference).
* **Intelligent Auto-Masking:** Automatically detects and isolates torso and clothing zones while keeping face, hair, skin, and backdrop untouched.
* **Built-in Virtual Wardrobe:** Quick selection of popular outfits (Business Suit, Cyberpunk Jacket, Summer Dress, Streetwear Hoodie, Silk Kimono, Evening Gown, Spacesuit, etc.).
* **Material & Color Selectors:** Customize fabric textures (Silk, Leather, Denim, Linen, Velvet, Satin) and color palettes.

#### E. Safetensors & LoRA Studio
* Parse local `.safetensors`, `.ckpt`, or `.pt` files directly in your browser via drag & drop.
* Automatically extracts header metadata, base model architecture (SD 1.5, SDXL, Flux), and trigger keywords.
* Toggle active LoRAs and adjust their weight sliders smoothly.
* LoRAs are injected directly into the generation prompt (e.g. `<lora:my_style:0.85>`).

#### F. Filmstrip & Project Export
* **Session Filmstrip:** Timeline overview of all images generated during your session.
* **1-Click In-Project Save:** Writes generated images straight to your local workspace directory (e.g., `generation-17309000.png`).
* **Download & Reference Recycling:** Download media locally or use any output as reference for subsequent generation passes.

---

### 4. Voice Studio
Modern speech processing and vocal synthesis tools:

* **Speech-to-Text (Transcription):**
  * Record directly from your microphone or upload audio files (MP3, WAV, M4A, OGG, WebM).
  * High-accuracy transcription using **OpenAI Whisper** or compatible endpoints with timestamps and automatic language detection.
  * 1-click transfer of transcribed text into the AI Chat or Code Editor.
* **Text-to-Speech (Synthesis):**
  * Support for **ElevenLabs** (Multilingual v2, Turbo 2.5, Dialogue v3), **OpenAI TTS** (tts-1, tts-1-hd), and **Kie.ai** voice models.
  * Voice controls: Stability, Similarity Boost, Style Exaggeration, and Speaker Boost.
  * Browser-native Web Speech API as a 100% free offline fallback.
* **Audio Player & Voice History:**
  * Waveform playback, speed adjustments, looping, and MP3 export.
  * Persistent storage in browser IndexedDB (`Byokspace_VoiceDB_v1`).

---

### 5. Video Studio

> [!NOTE]
> **Status Notice:** The Video Studio is currently under active development, experimental, and not yet completely functional.

Generate dynamic cinematics from text descriptions or still images:

* **Text-to-Video & Image-to-Video:**
  * Supported state-of-the-art models: **Kling 1.5 Video**, **Runway Gen-3 Alpha**, **Luma Dream Machine**, **Hailuo MiniMax**, and **Wan 2.1**.
  * Motion parameters: Prompt, Negative Prompt, Aspect Ratio (`16:9`, `9:16`, `1:1`), duration (5s / 10s), and camera motion dynamics.
* **Asynchronous Task Polling:**
  * Non-blocking background status checking using task IDs.
* **Cinema Video Player:**
  * Fullscreen mode, frame-by-frame scrubbing, loop controls, and MP4 direct download.
  * Persistent storage in IndexedDB (`Byokspace_VideoDB_v1`).

---

### 6. Music Studio & Sound FX
A dedicated environment for song composition and audio engineering:

* **Text-to-Song (Suno AI Integration):**
  * Generate complete tracks with vocals and instrumentation via **Suno v3.5** and **Suno v4** (via Kie.ai).
  * Genre presets (Lo-Fi, Synthwave, Cinematic Orchestral, Cyberpunk Rock, Chillhop, etc.).
* **AI Lyrics Generator & Suno Tags Catalog:**
  * Structured lyrics editor with automatic structural tags (`[Verse]`, `[Chorus]`, `[Drop]`, `[Bridge]`, `[Guitar Solo]`, `[Outro]`).
  * AI-assisted lyric generation based on custom themes or stories.
* **Sound FX Synthesis:**
  * Short sound effects and ambient atmospheric layers for apps, games, or videos (AudioGen, Stable Audio).
* **Stem Separator (Demucs Integration):**
  * Split full audio tracks into isolated stems: Vocals, Drums, Bass, and Other Instruments.
* **Audio-to-Prompt & Music Analysis:**
  * Analyze existing tracks for tempo (BPM), musical key, mood, and instrument composition to craft matching prompts.

---

### 7. Workflow Hub
Visual node-based orchestration stage:

* **React Flow Canvas:**
  * Construct multi-step pipelines using drag-and-drop node connections.
  * Node types: `Trigger`, `LLM`, `Chat`, `File` (workspace read/write), `Studio` (image synthesis), `Logic` (If/Else branches), `Http` (external webhooks/APIs), and `Section` (visual grouping).
* **n8n Workflow Adapter:**
  * 100% compatible import and export for n8n workflow JSON files.
  * Seamlessly migrate automation flows between n8n and Byokspace.
* **Autonomous Workflow Runner (DAG Engine):**
  * Executes directed acyclic graphs step-by-step, resolves dependencies, and bridges data between Code, Studios, and Chat.
* **Smart Detour Edge Routing:**
  * Choose between smooth Bezier curves or intelligent obstacle-avoidance routing that prevents overlapping connections.

---

## 🤖 Autonomous AI Pair Programming (Tool Calling & Auto-Continue)

Legacy AI chat interfaces often fail on large coding assignments: when printing multiple files, the response abruptly stops mid-file because the model hits token output caps. Byokspace solves this with a modern agent architecture:

### 1. Native Tool Calling (`write_file`, `read_file`, `list_files`)
- Instead of printing enormous markdown code fences, the model calls structured functions like `write_file(path, content)`.
- **Per-File Execution:** Every file is transferred as an independent, validated tool execution step. Large requests creating 10+ files no longer overflow token boundaries.
- **Hybrid Parser Fallback:** For older models or providers without tool-calling endpoints, the legacy block parser (`<<<FILE: path>>>...<<<END_FILE>>>`) remains active as a fallback.
- **Visual Badges:** Tool-generated files are highlighted with the `⚡ Tool-Call` indicator.

### 2. Automatic Token Limit Continuation (`finish_reason === "length"`)
- When an AI model reaches its token cap during generation, the API returns `finish_reason: "length"`.
- Byokspace intercepts this stream status code automatically and issues a background continuation call, resuming generation right at the cutoff point.
- No need to prompt *"are you done?"* or *"continue"* manually.

### 3. Snapshot Undo System (Reversion History)
- Before any file is modified or created by the AI, Byokspace creates an automatic in-memory snapshot of the previous workspace state.
- Clicking **`↩️ Revert All Changes`** (or using the file-level revert button on individual cards) immediately restores your files to their original state.

---

## 👥 Coding Roles & Multi-Model Workflows

Fine-tune the model's behavior and reasoning approach using role personas:

* 🏛️ **Architect & Planner:** Analyzes problems in depth and designs modular architectures without jumping straight into raw code.
* 💻 **Lead Developer / Coder:** Implements complete, clean, and modular code files via tool calling.
* 🔍 **Code Reviewer & Quality:** Critically analyzes code for bugs, edge cases, and performance regressions.
* 🛡️ **Security Auditor:** Inspects code for security vulnerabilities (XSS, injections, unsafe dependencies).
* 🧪 **QA & Test Engineer:** Authors comprehensive test suites, mocks, and edge-case validations.

### Operating Modes:
* **Single Mode:** One model handles the active role.
* **Dual Mode (Architect ➔ Coder Handover):** Model 1 (Architect) plans the structure. Once reviewed, an interactive handoff triggers Model 2 (Lead Developer) to implement the plan autonomously.
* **Parallel Mode (Side-by-Side Comparison):** Send identical prompts to two different models simultaneously (e.g., Claude vs. DeepSeek) for immediate output comparison.

---

## 🌐 Multilingual Support (i18n)

Byokspace is built from the ground up with native internationalization:

* 🇬🇧 **English (en)**
* 🇩🇪 **Deutsch (de)**
* 🇵🇱 **Polski (pl)**
* 🇪🇸 **Español (es)**

Switch languages on the fly using the globe icon in the navigation header. Plural rules, date formats, and studio terms adapt instantly.

---

## 🔌 Supported AI Providers & Endpoints (BYOK)

All credentials remain stored strictly on your local browser (`localStorage`) and are never sent to third-party tracking servers:

* 🟢 **OpenAI Direct:** `gpt-4o`, `gpt-4o-mini`, `o1`, `o3-mini`, `dall-e-3`, `dall-e-2`
* 🐳 **DeepSeek:** `deepseek-chat` (V3), `deepseek-reasoner` (R1) with native tool calling
* 🧠 **Anthropic Claude:** `claude-3-7-sonnet`, `claude-3-5-sonnet`, `claude-3-5-haiku`
* ⚡ **Cloudflare Workers AI:** SDXL Base, SDXL Lightning, Flux Schnell, SD 1.5 Inpainting, Llama 3.3, Qwen 2.5 Coder
* 🌐 **Requesty AI:** Universal multi-model router for all leading models
* 🎨 **Civitai & Stability AI:** Checkpoints (SD 1.5 / SDXL) and REST endpoints
* 💻 **Local & Custom Endpoints (100% Offline):** Full compatibility with **Ollama**, **LM Studio**, **LocalAI**, **vLLM**

---

## 🧩 Modular Plugin Ecosystem & Core Architecture

> [!TIP]
> **Complete Plugin Guide & API Reference:** For a comprehensive guide covering custom plugin development, architecture, sandboxing, permissions, lifecycle, and starter templates, see [PLUGINS.md](PLUGINS.md).

Byokspace is built upon a **modular micro-plugin architecture**. Most major studios and interface features are implemented as independent Core Plugins — giving users complete control over their workspace environment!

### 🔌 Modules as Toggable Plugins
All major studios and interaction tools can be **toggled on or off** directly in the **Plugin Manager** (`🧩` icon in the header):

* 💬 **Chat (`com.byokspace.chat`):** The AI Pair Programmer and chat assistant. Want a pure code editor or studio without chat? Turn it off in one click.
* 🎨 **Image Studio (`com.byokspace.image-studio`):** Toggles the entire image generation suite (txt2img, img2img, Inpainting, Clothes Swap).
* 🎙️ **Voice Studio (`com.byokspace.voice-studio`):** Audio recording, Whisper transcription, and ElevenLabs speech synthesis.
* 🎬 **Video Studio (`com.byokspace.video-studio`):** Video generation and playback theater.
* 🎵 **Music Studio (`com.byokspace.music-studio`):** Suno song generation, stem splitting, and audio analysis.
* ⚡ **Workflow Hub (`com.byokspace.workflow-hub`):** Visual n8n-compatible automation canvas.

> [!TIP]
> Disabled modules are cleanly removed from the UI (header tabs, sidebars, shortcuts, and background timers). This allows you to configure Byokspace as a lightweight, distraction-free environment tailored to your exact needs!

---

### 🛠️ Authoring Custom Plugins

Developers can author custom plugins using standard JavaScript (ES Modules). Plugins run inside an isolated iframe sandbox and load instantly at runtime without restarting the app:

* **Stage Tabs:** Register completely new main workspaces in the top header (e.g. 3D viewers, database explorers, or API inspectors).
* **Sidebar Panels:** Add custom utilities, tree views, or notes directly to the left sidebar.
* **Header Actions:** Place 1-click action buttons in the top header (e.g., code formatters, Git sync, quick analyzers).
* **Slash Commands (`/commands`):** Create custom chat commands (e.g. `/refactor`, `/todos`, `/deploy`) that trigger custom logic or manipulate chat prompts.
* **File System & Editor API:** Safely inspect or edit workspace files using granular permission scopes (`editor:read`, `editor:write`, `workspace:read`, `workspace:write`).
* **AI & Image Synthesis:** Tap into the user's configured models directly from your plugin code (`api.ai.complete`, `api.ai.stream`, `api.image.generate`).
* **Isolated Storage & Events:** Each plugin gets a dedicated `api.storage` bucket and can listen to workspace events via `api.events`.

#### Minimal Plugin Example:
```javascript
export default {
  id: "com.developer.quick-format",
  name: "Quick Formatter",
  version: "1.0.0",
  author: "Your Name",
  description: "Adds a code formatting button to the top header.",
  permissions: ["ui:header", "editor:read", "editor:write"],

  activate(api) {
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

* **1-Click Installation:** Install plugins via URL (GitHub Raw/Gist), local `.js` files, or author them live inside the built-in **Developer Studio**.

For complete API references, permission scopes, and ready-to-use templates, consult the [PLUGINS.md Developer Guide](PLUGINS.md).

---

## 📁 Project Structure

```text
Byokspace/
├── api/
│   ├── chat.js                   # Vercel Serverless Edge Relay (SSRF protection & CORS proxy)
│   ├── search.js                 # Live DuckDuckGo websearch endpoint
│   └── verify-license.js         # Lemon Squeezy license verification endpoint
├── src/
│   ├── components/
│   │   ├── ImageStudio/          # Image Studio (Canvas, Inpainting, Wardrobe, LoRA)
│   │   ├── VoiceStudio/          # Voice Studio (Whisper STT, ElevenLabs TTS, Player)
│   │   ├── VideoStudio/          # Video Studio (Kling, Runway, Luma, Cinema Player)
│   │   ├── MusicStudio/          # Music Studio (Suno AI, Stem Separator, Lyrics Gen)
│   │   ├── Modals/               # Settings, Profiles, Plugins & FAQ dialogs
│   │   ├── Chat.jsx              # AI Pair Programmer (Tool Calling & Undo)
│   │   ├── Editor.jsx            # CodeMirror 6 Multi-Tab Editor
│   │   ├── Header.jsx            # Brand Navigation, Studio switchers & Language selector
│   │   ├── PartnerChat.jsx       # Multi-Model Analytical Chat
│   │   └── Sidebar.jsx           # File tree, Workflow Explorer & Navigation
│   ├── context/
│   │   ├── AppContext.jsx        # Global State (Keys, Endpoints, Snapshots)
│   │   ├── I18nContext.jsx       # Localization provider (en, de, pl, es)
│   │   ├── NavigationContext.jsx # URL routing & stage tab state
│   │   └── PluginContext.jsx     # Plugin lifecycle & registry
│   ├── i18n/                     # Language dictionaries and locale catalogs
│   ├── plugins/
│   │   ├── builtin/              # Core plugins (Chat, Studios, Workflow Hub)
│   │   ├── workflow-hub/         # ByokFlow engine, n8n adapter & canvas components
│   │   ├── pluginAPI.js          # Permission-checked plugin API facade
│   │   ├── pluginManager.js      # Plugin lifecycle and storage manager
│   │   └── pluginSandbox.js      # Isolated iframe sandbox & RPC bridge
│   ├── utils/
│   │   ├── aiTools.js            # Workspace tool calling (write_file, read_file)
│   │   ├── api.js                # Multi-provider streaming AI client
│   │   ├── fileSystem.js         # Chromium File System Access API wrapper
│   │   ├── localDB.js            # IndexedDB persistent storage
│   │   ├── musicService.js       # Suno AI & audio processing helpers
│   │   ├── videoService.js       # Video generation polling engine
│   │   └── voiceUtils.js         # Audio recording and speech processing
│   ├── App.jsx                   # Main layout container
│   └── main.jsx                  # React 18 entry point
├── tests/                        # Node.js test suites
├── package.json                  # Dependencies & scripts
├── PLUGINS.md                    # In-depth Plugin Developer Guide
└── README.md                     # Documentation
```

---

## 💻 Installation & Local Development

### Prerequisites
* [Node.js](https://nodejs.org/) (Version 18 or higher recommended)
* A Chromium-based browser (Google Chrome, Microsoft Edge, Brave, Opera) for native `File System Access API` support.

### 1. Clone Repository & Install Dependencies
```bash
git clone https://github.com/Tomecy-Systems/Byokspace.git
cd Byokspace
npm install
```

### 2. Start Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your Chromium browser.

### 3. Build for Production
```bash
npm run build
```

---

## 🌐 Deployment (Vercel) & Edge Relay

Byokspace can be deployed to **Vercel** with a single click:
1. Import the repository on [vercel.com](https://vercel.com).
2. Framework Preset: **Vite**.
3. Click **Deploy**.

The serverless edge function `api/chat.js` acts as a transparent relay proxy to bypass browser CORS restrictions for cloud AI providers, complete with built-in SSRF protection.

---

## 📄 License

This project is licensed under the **Byokspace Source-Available Non-Commercial License (BSNC-1.0 with Plugin & Extension Grant)**:
* 👁️ **Source-Available:** Anyone can inspect, audit, and evaluate the source code.
* 🆓 **Free Non-Commercial Use:** Completely free for personal, educational, and non-commercial workflows.
* 🧩 **Plugin Extensions Permitted:** Custom plugins may be authored, shared, and executed via the documented interface ([PLUGINS.md](PLUGINS.md)).
* 🚫 **No Core Alterations & No Commercial Exploitation:** You may not modify core source files, distribute modified forks, or offer the software as a paid hosted SaaS service.

See the full text in [LICENSE](LICENSE).
