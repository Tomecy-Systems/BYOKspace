# Mosaicoder

> **Portable Web-based Code Studio & Creative Workspace** featuring native local file system access (File System Access API), an integrated AI coding partner, and image generation integrations.

---

## 🌟 Architecture & Features

Mosaicoder is organized as a clean, modular web application ready for Vercel deployment:

- **Modular Codebase:** Clean separation of CSS, HTML, and ES6 JavaScript modules.
- **Dual-Mode Studio (Code & Images):** Seamless top navigation switcher between the **Code Editor** and the full-featured **Image Creation Workbench** (the editor stage directly transforms into an AI creative canvas).
- **Centered Conversational UI (Google Antigravity style):** A focused, central chat workflow with floating prompt cards and layout view toggles (Split, Center Chat, Full Stage).
- **True Local File System Access:** Powered by the Chromium `File System Access API` to open, edit, and create files on your actual disk.
- **Granular Security Controls:** Instant switching between **Full Access (Read/Write)** and **Protected (Read-Only)** workspace modes.
- **Multi-Model AI Hub:** Compatible with Requesty, OpenRouter, OpenAI, Anthropic, and DeepSeek.
- **AI Image Creation & Image-to-Image (Img2Img) Workbench:** High-resolution canvas viewer, zoom & fit controls, aspect ratio selector (1:1, 16:9, 9:16, 4:3), style chips, AI Prompt Enhancer, native **Image-to-Image (Img2Img)** transformation with denoising strength slider, drag & drop image upload, clipboard paste, 1-click active image remixing, session filmstrip history, and 1-click saving directly into your opened local project folder.
- **Serverless Edge Relay:** Outbound edge proxy on Vercel (`api/chat.js`) with SSRF domain whitelisting and payload limits to eliminate browser CORS issues.
- **Extensible Plugin Ecosystem:** Comprehensive plugin system allowing developers to author custom extensions with Sidebar Panels, Header Actions, AI Chat `/slash` commands, and isolated persistent storage. Complete with 1-click installation via URL, local file, or the built-in Developer Studio. See [PLUGINS.md](file:///d:/www/CODE/VibeCoding/PLUGINS.md).

---

## 🛠️ Project Structure

```text
Mosaicoder/
├── index.html                   # Clean HTML layout & UI structure
├── public/
│   ├── css/
│   │   └── app.css             # Unified dark studio styling & responsive layouts
│   └── js/
│       ├── app.js              # Application entry point & event wiring
│       └── modules/
│           ├── state.js        # Centralized state management & persistent storage
│           ├── utils.js        # XSS sanitation (DOMPurify) & path traversal guards
│           ├── fs.js           # File System Access API & directory tree logic
│           ├── chat.js         # AI streaming & chat conversational workflows
│           └── image.js        # Image generation & local project saving
├── api/
│   └── chat.js                 # Vercel Edge Function with SSRF protection
├── vercel.json                 # Routing & deployment configuration
├── package.json                # Project metadata
└── README.md                   # Documentation
```

---

## 🚀 Deployment to Vercel

### Option 1: Via GitHub (Recommended)
1. Fork or import this repository on [Vercel](https://vercel.com).
2. Click **"Deploy"**.
3. Your app is live instantly with an HTTPS production domain.

### Option 2: Via Vercel CLI
```bash
npx vercel
```

---

## ⚙️ Configuration (BYOK - Bring Your Own Key)

Click **"API Config"** in the top navigation:
- **Chat API Endpoint:** e.g., `https://router.requesty.ai/v1/chat/completions` or `https://api.openai.com/v1/chat/completions`
- **API Key:** Bearer token (`sk-...`)
- **Model Name:** e.g., `openai/gpt-4o`, `anthropic/claude-3-5-sonnet`, `deepseek-chat`
- **Connection Mode:** `Automatic (Vercel Backend /api/chat)` for CORS-free server-side relay.

---

## 📄 License

MIT License - free for personal and commercial use.
