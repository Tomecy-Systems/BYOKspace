# Mosaicoder

> **Portable Web-based Code Studio & Creative Workspace** featuring native local file system access (File System Access API), an integrated AI coding partner, and image generation integrations.

---

## 🌟 What is Mosaicoder?

**Mosaicoder** bridges the gap between modern lightweight code editors and visual generative AI tools:

- **Zero Installation:** Runs entirely inside your browser — no Node.js, Python, or local runtime installation required.
- **True Local File System Access:** Powered by the modern Chromium `File System Access API`, opening and modifying actual local directories directly on your disk (Windows, Linux, macOS).
- **Granular Permission Controls:** Easily toggle between **Full Access (Read/Write)** and **Protected (Read-Only)** mode to prevent accidental overwrites.
- **Multi-Model AI Hub:** Integrated assistant for instant code explanations, refactoring, and generation (compatible with Requesty, OpenRouter, OpenAI, DeepSeek, and more).
- **Generative Media Workflow:** Connect image generation APIs (Civitai, Flux, DALL-E) and save generated assets directly into your project's local assets folder with one click.
- **Serverless Edge Relay:** Zero CORS errors (`origin 'null' blocked`) and no tracking prevention warnings when hosted.

---

## 🚀 Quick Start

### 1. Run Locally (Instant Test)
Simply open [`index.html`](file:///d:/www/CODE/VibeCoding/index.html) in any Chromium-based browser (Google Chrome, Microsoft Edge, Brave, Opera).

### 2. Deploy to Vercel (Recommended for full proxy & zero-config setup)
Mosaicoder is pre-configured for instant deployment on Vercel:

#### Option A: Via GitHub (1-Click)
1. Fork or import this repository on [Vercel](https://vercel.com).
2. Click **"Deploy"**.
3. You will immediately receive your production HTTPS URL (e.g., `https://mosaicoder.vercel.app`).

#### Option B: Via Vercel CLI
```bash
npx vercel
```

---

## 🛠️ Project Structure

```text
Mosaicoder/
├── index.html          # Standalone Web IDE (CodeMirror, Tree, Tabs, AI Assistant, Permissions)
├── api/
│   └── chat.js         # Vercel Edge Function for CORS-free server-side API relay
├── vercel.json         # Routing & Edge deployment configuration
├── package.json        # Project metadata & scripts
├── .gitignore          # Git exclusion rules
└── README.md           # Project documentation
```

---

## ⚙️ Configuration (BYOK - Bring Your Own Key)

Click the **"API Config"** button in the top-right corner to customize your setup (stored securely and locally in your browser):

- **API Endpoint:** e.g., `https://router.requesty.ai/v1/chat/completions` or `https://api.openai.com/v1/chat/completions`
- **API Key:** Your personal access token (`sk-...`)
- **Model Name:** e.g., `openai/gpt-4o`, `anthropic/claude-3-5-sonnet`, `deepseek-chat`
- **Connection Mode:**
  - `Automatic (Vercel Backend /api/chat)`: Server-side relay bypassing browser CORS restrictions.
  - `Direct`: Direct client-to-API calls (useful for local endpoints or CORS-enabled APIs).

---

## 📄 License

MIT License - free for personal and commercial use.
