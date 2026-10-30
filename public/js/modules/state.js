// Fallback in-memory storage
const memoryStorage = {};

export const safeStore = {
  getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return memoryStorage[key] || null;
    }
  },
  setItem(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch {
      memoryStorage[key] = val;
    }
  }
};

export const state = {
  rootHandle: null,
  openFiles: new Map(), // name -> { handle, content, savedContent, dirty: false }
  activeFile: null,
  editor: null,
  permissions: 'rw', // 'rw' or 'ro'
  lastGeneratedImageBlob: null,
  settings: {
    endpoint: safeStore.getItem('vibe_endpoint') || 'https://router.requesty.ai/v1/chat/completions',
    apiKey: safeStore.getItem('vibe_apikey') || '',
    model: safeStore.getItem('vibe_model') || 'openai/gpt-4o-mini',
    corsMode: safeStore.getItem('vibe_cors_mode') || 'auto',
    sysPrompt: safeStore.getItem('vibe_sysprompt') || 'You are an expert pair-programmer. Provide clean, secure, and production-ready code with concise explanations.'
  }
};
