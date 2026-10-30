import React, { createContext, useContext, useState, useEffect } from 'react';
import { scanDirectoryTree, readFileContent, writeFileContent, createNewFileInDirectory } from '../utils/fileSystem';
import { fetchRequestyApprovedModels } from '../utils/api';

const AppContext = createContext(null);

const DEFAULT_PROVIDERS = [
  {
    id: 'req_default',
    name: 'Requesty AI (All-in-One)',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
    apiKey: '',
    defaultModel: 'openai/gpt-4o-mini',
    defaultImgModel: 'azure/openai/gpt-image-1',
    type: 'requesty'
  },
  {
    id: 'openai_direct',
    name: 'OpenAI Direct',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    imgEndpoint: 'https://api.openai.com/v1/images/generations',
    apiKey: '',
    defaultModel: 'gpt-4o-mini',
    defaultImgModel: 'dall-e-3',
    type: 'openai'
  },
  {
    id: 'anthropic_direct',
    name: 'Anthropic Claude',
    endpoint: 'https://api.anthropic.com/v1/messages',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'claude-3-5-sonnet-20241022',
    defaultImgModel: '',
    type: 'anthropic'
  },
  {
    id: 'deepseek_direct',
    name: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'deepseek-chat',
    defaultImgModel: '',
    type: 'deepseek'
  },
  {
    id: 'civitai_img',
    name: 'Civitai Images (SD / Flux)',
    endpoint: '',
    imgEndpoint: 'https://civitai.com/api/v1/run',
    apiKey: '',
    defaultModel: '',
    defaultImgModel: 'urn:air:sdxl:checkpoint:civitai:101055@128078',
    type: 'civitai'
  },
  {
    id: 'stability_img',
    name: 'Stability AI',
    endpoint: '',
    imgEndpoint: 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
    apiKey: '',
    defaultModel: '',
    defaultImgModel: 'sdxl-1.0',
    type: 'stability'
  },
  {
    id: 'cloudflare_gateway',
    name: 'Cloudflare AI Gateway (OpenAI-kompatibel)',
    endpoint: 'https://gateway.ai.cloudflare.com/v1/{ACCOUNT_ID}/{GATEWAY_NAME}/openai/chat/completions',
    imgEndpoint: 'https://gateway.ai.cloudflare.com/v1/{ACCOUNT_ID}/{GATEWAY_NAME}/openai/images/generations',
    apiKey: '',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct',
    defaultImgModel: '@cf/black-forest-labs/flux-1-schnell',
    type: 'cloudflare'
  },
  {
    id: 'cloudflare_workers_ai',
    name: 'Cloudflare Workers AI (Direct REST)',
    endpoint: 'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/run/@cf/meta/llama-3.3-70b-instruct',
    imgEndpoint: 'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell',
    apiKey: '',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct',
    defaultImgModel: '@cf/black-forest-labs/flux-1-schnell',
    type: 'cloudflare'
  }
];

export function AppProvider({ children }) {
  // App Mode & View
  const [appMode, setAppMode] = useState('code'); // 'code' | 'images'
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'chat' | 'code'
  const [permissions, setPermissions] = useState('rw'); // 'rw' | 'ro'

  // Files & File System
  const [rootHandle, setRootHandle] = useState(null);
  const [projectName, setProjectName] = useState('VibeCoding Project');
  const [fileTree, setFileTree] = useState([]);
  const [openFiles, setOpenFiles] = useState([]); // [{ name, path, content, savedContent, handle, dirty }]
  const [activeFilePath, setActiveFilePath] = useState(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Settings & Providers
  const [providers, setProviders] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_providers_v2');
      return saved ? JSON.parse(saved) : DEFAULT_PROVIDERS;
    } catch {
      return DEFAULT_PROVIDERS;
    }
  });

  const [activeProviderId, setActiveProviderId] = useState(() => {
    return localStorage.getItem('vibe_active_provider_id') || 'req_default';
  });

  const [settings, setSettings] = useState(() => {
    const savedEndpoint = localStorage.getItem('vibe_endpoint') || 'https://router.requesty.ai/v1/chat/completions';
    const legacyApiKey = localStorage.getItem('vibe_apikey') || '';
    // Migration: If requesty key not yet saved separately but endpoint was requesty, use legacyApiKey
    const initialRequestyKey = localStorage.getItem('vibe_key_requesty') || (savedEndpoint.includes('requesty.ai') ? legacyApiKey : '');

    return {
      endpoint: savedEndpoint,
      imgEndpoint: localStorage.getItem('vibe_img_endpoint') || 'https://router.requesty.ai/v1/images/generations',
      apiKey: legacyApiKey,
      keys: {
        requesty: initialRequestyKey,
        openai: localStorage.getItem('vibe_key_openai') || '',
        anthropic: localStorage.getItem('vibe_key_anthropic') || '',
        deepseek: localStorage.getItem('vibe_key_deepseek') || '',
        image: localStorage.getItem('vibe_key_image') || '',
        cloudflareToken: localStorage.getItem('vibe_key_cf_token') || '',
        cloudflareAccount: localStorage.getItem('vibe_key_cf_account') || '',
        cloudflareGateway: localStorage.getItem('vibe_key_cf_gateway') || 'my-gateway',
        stability: localStorage.getItem('vibe_key_stability') || '',
        civitai: localStorage.getItem('vibe_key_civitai') || '',
        custom: localStorage.getItem('vibe_key_custom') || ''
      },
      model: localStorage.getItem('vibe_model') || 'openai/gpt-4o-mini',
      defaultImgModel: (() => {
        const saved = localStorage.getItem('vibe_default_img_model');
        const imgEp = localStorage.getItem('vibe_img_endpoint') || 'https://router.requesty.ai/v1/images/generations';
        if ((!saved || saved === 'dall-e-3') && imgEp.includes('requesty.ai')) {
          return 'azure/openai/gpt-image-1';
        }
        return saved || 'azure/openai/gpt-image-1';
      })(),
      corsMode: 'auto',
      sysPrompt: localStorage.getItem('vibe_sysprompt') || 'You are an expert pair-programmer. Provide clean, secure, and production-ready code with concise explanations.'
    };
  });

  // Requesty Approved Models (Strictly only models approved in the user's Requesty account)
  const [requestyApprovedModels, setRequestyApprovedModels] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_req_approved_chat');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [requestyApprovedImageModels, setRequestyApprovedImageModels] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_req_approved_image');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isLoadingRequestyModels, setIsLoadingRequestyModels] = useState(false);
  const [requestySyncError, setRequestySyncError] = useState(null);

  const syncRequestyModels = async (keyOverride = null) => {
    const key = keyOverride || settings.apiKey;
    if (!key || !key.trim()) return { chatModels: [], imageModels: [] };

    setIsLoadingRequestyModels(true);
    setRequestySyncError(null);
    try {
      const res = await fetchRequestyApprovedModels({
        apiKey: key,
        corsMode: settings.corsMode
      });

      if (res.chatModels && res.chatModels.length > 0) {
        setRequestyApprovedModels(res.chatModels);
        localStorage.setItem('vibe_req_approved_chat', JSON.stringify(res.chatModels));

        // If the active model is not in the approved list, automatically switch to the first approved model
        setSettings(prev => {
          if (!res.chatModels.some(m => m.id === prev.model)) {
            const nextModel = res.chatModels[0].id;
            localStorage.setItem('vibe_model', nextModel);
            return { ...prev, model: nextModel };
          }
          return prev;
        });
      }

      if (res.imageModels && res.imageModels.length > 0) {
        setRequestyApprovedImageModels(res.imageModels);
        localStorage.setItem('vibe_req_approved_image', JSON.stringify(res.imageModels));

        setSettings(prev => {
          if (!res.imageModels.some(m => m.id === prev.defaultImgModel)) {
            const nextImgModel = res.imageModels[0].id;
            localStorage.setItem('vibe_default_img_model', nextImgModel);
            return { ...prev, defaultImgModel: nextImgModel };
          }
          return prev;
        });
      }

      return res;
    } catch (err) {
      console.warn('Requesty model sync error:', err);
      setRequestySyncError(err.message);
      return { chatModels: [], imageModels: [] };
    } finally {
      setIsLoadingRequestyModels(false);
    }
  };

  // Sync on mount or when Requesty API key changes
  useEffect(() => {
    if (settings.endpoint?.includes('requesty.ai') && settings.apiKey) {
      syncRequestyModels(settings.apiKey);
    }
  }, [settings.endpoint, settings.apiKey]);

  // Chat
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hallo! Ich bin dein AI Pair Programmer und Creative Assistant. Du kannst Code schreiben, nachfragen oder oben auf **Images** umschalten, um Bilder mit Text2Img, Img2Img, Mask Inpainting oder Clothes Swap zu erstellen.',
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [isGeneratingChat, setIsGeneratingChat] = useState(false);

  // Image Studio State
  const [studioMode, setStudioMode] = useState('txt2img'); // 'txt2img' | 'img2img' | 'inpaint' | 'clothes'
  const [currentRatio, setCurrentRatio] = useState('1:1');
  const [currentSize, setCurrentSize] = useState('1024x1024');
  const [customDims, setCustomDims] = useState({ w: 1024, h: 1024 });
  const [currentStyle, setCurrentStyle] = useState('');
  const [cfgScale, setCfgScale] = useState(7.0);
  const [batchCount, setBatchCount] = useState(1);
  const [seed, setSeed] = useState(-1);
  const [selectedOutfit, setSelectedOutfit] = useState('Tailored Italian business suit with crisp white dress shirt and silk tie');
  const [selectedOutfitColor, setSelectedOutfitColor] = useState('');
  const [selectedOutfitFabric, setSelectedOutfitFabric] = useState('');
  const [img2imgStrength, setImg2imgStrength] = useState(0.65);
  const [brushSize, setBrushSize] = useState(30);
  const [brushMode, setBrushMode] = useState('brush'); // 'brush' | 'eraser'
  const [maskTarget, setMaskTarget] = useState('modify'); // 'modify' | 'protect'
  const [hasDrawnMask, setHasDrawnMask] = useState(false);

  const [activeImageItem, setActiveImageItem] = useState(null);
  const [batchResults, setBatchResults] = useState([]);
  const [imageHistory, setImageHistory] = useState([]);
  const [referenceImage, setReferenceImage] = useState(null); // { dataUrl, blob, name }
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageLoadingMsg, setImageLoadingMsg] = useState('Synthesizing image with AI...');

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);

  // Active File Helper
  const activeFile = openFiles.find(f => f.path === activeFilePath) || null;

  // Persist Settings
  const updateSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('vibe_endpoint', newSettings.endpoint);
    localStorage.setItem('vibe_img_endpoint', newSettings.imgEndpoint);
    localStorage.setItem('vibe_apikey', newSettings.apiKey || '');
    localStorage.setItem('vibe_key_requesty', newSettings.keys?.requesty || '');
    localStorage.setItem('vibe_key_openai', newSettings.keys?.openai || '');
    localStorage.setItem('vibe_key_anthropic', newSettings.keys?.anthropic || '');
    localStorage.setItem('vibe_key_deepseek', newSettings.keys?.deepseek || '');
    localStorage.setItem('vibe_key_custom', newSettings.keys?.custom || '');
    localStorage.setItem('vibe_key_image', newSettings.keys?.image || '');
    localStorage.setItem('vibe_key_cf_token', newSettings.keys?.cloudflareToken || '');
    localStorage.setItem('vibe_key_cf_account', newSettings.keys?.cloudflareAccount || '');
    localStorage.setItem('vibe_key_cf_gateway', newSettings.keys?.cloudflareGateway || '');
    localStorage.setItem('vibe_key_stability', newSettings.keys?.stability || '');
    localStorage.setItem('vibe_key_civitai', newSettings.keys?.civitai || '');
    localStorage.setItem('vibe_model', newSettings.model);
    localStorage.setItem('vibe_default_img_model', newSettings.defaultImgModel);
    localStorage.setItem('vibe_sysprompt', newSettings.sysPrompt);
  };

  const getEffectiveApiKey = (type = 'chat') => {
    // If a dedicated override key is set for images and this is an image request:
    if (type === 'image' && settings.keys?.image && settings.keys.image.trim()) {
      return settings.keys.image.trim();
    }

    const ep = (type === 'image' ? (settings.imgEndpoint || '') : (settings.endpoint || '')).toLowerCase();

    if (ep.includes('requesty.ai')) {
      return settings.keys?.requesty || settings.apiKey || '';
    }
    if (ep.includes('api.openai.com')) {
      return settings.keys?.openai || settings.apiKey || '';
    }
    if (ep.includes('cloudflare.com')) {
      return settings.keys?.cloudflareToken || settings.apiKey || '';
    }
    if (ep.includes('stability.ai')) {
      return settings.keys?.stability || settings.apiKey || '';
    }
    if (ep.includes('anthropic.com')) {
      return settings.keys?.anthropic || settings.apiKey || '';
    }
    if (ep.includes('deepseek.com')) {
      return settings.keys?.deepseek || settings.apiKey || '';
    }
    if (ep.includes('civitai.com')) {
      return settings.keys?.civitai || settings.apiKey || '';
    }

    return settings.keys?.custom || settings.apiKey || '';
  };

  const getEffectiveImageEndpoint = () => {
    if (settings.imgEndpoint && settings.imgEndpoint.trim()) {
      return settings.imgEndpoint.trim();
    }
    if (settings.defaultImgModel?.includes('dall-e') || settings.keys.openai) {
      return 'https://api.openai.com/v1/images/generations';
    }
    return 'https://router.requesty.ai/v1/images/generations';
  };

  // Switch App Mode Helper
  const switchAppMode = (mode) => {
    setAppMode(mode);
    if (mode === 'images' && viewMode === 'chat') {
      setViewMode('split');
    }
  };

  // File Handlers
  const openFile = async (node) => {
    if (node.kind !== 'file') return;
    const existing = openFiles.find(f => f.path === node.path);
    if (existing) {
      setActiveFilePath(node.path);
      return;
    }
    try {
      const content = await readFileContent(node.handle);
      const newFile = {
        name: node.name,
        path: node.path,
        content,
        savedContent: content,
        handle: node.handle,
        dirty: false
      };
      setOpenFiles(prev => [...prev, newFile]);
      setActiveFilePath(node.path);
    } catch (err) {
      alert(`Could not open file: ${err.message}`);
    }
  };

  const closeFile = (path, e) => {
    if (e) e.stopPropagation();
    const updated = openFiles.filter(f => f.path !== path);
    setOpenFiles(updated);
    if (activeFilePath === path) {
      setActiveFilePath(updated.length > 0 ? updated[updated.length - 1].path : null);
    }
  };

  const updateFileContent = (path, newContent) => {
    setOpenFiles(prev => prev.map(f => {
      if (f.path === path) {
        return {
          ...f,
          content: newContent,
          dirty: newContent !== f.savedContent
        };
      }
      return f;
    }));
  };

  const saveActiveFile = async () => {
    if (!activeFile) return;
    if (permissions === 'ro') {
      alert('Cannot save: Disk access is in Read-Only mode. Toggle permissions in top bar to Read/Write.');
      return;
    }
    try {
      await writeFileContent(activeFile.handle, activeFile.content);
      setOpenFiles(prev => prev.map(f => {
        if (f.path === activeFile.path) {
          return { ...f, savedContent: f.content, dirty: false };
        }
        return f;
      }));
    } catch (err) {
      alert(`Failed to save file: ${err.message}`);
    }
  };

  const refreshFileTree = async () => {
    if (!rootHandle) return;
    try {
      const tree = await scanDirectoryTree(rootHandle);
      setFileTree(tree);
    } catch (err) {
      console.error('Failed to refresh tree:', err);
    }
  };

  return (
    <AppContext.Provider value={{
      appMode, setAppMode: switchAppMode,
      viewMode, setViewMode,
      permissions, setPermissions,
      rootHandle, setRootHandle,
      projectName, setProjectName,
      fileTree, setFileTree,
      openFiles, setOpenFiles,
      activeFilePath, setActiveFilePath,
      activeFile,
      cursorPos, setCursorPos,
      openFile, closeFile, updateFileContent, saveActiveFile, refreshFileTree,
      providers, setProviders,
      activeProviderId, setActiveProviderId,
      settings, updateSettings,
      requestyApprovedModels, requestyApprovedImageModels,
      isLoadingRequestyModels, requestySyncError, syncRequestyModels,
      getEffectiveApiKey, getEffectiveImageEndpoint,
      messages, setMessages,
      isGeneratingChat, setIsGeneratingChat,
      studioMode, setStudioMode,
      currentRatio, setCurrentRatio,
      currentSize, setCurrentSize,
      customDims, setCustomDims,
      currentStyle, setCurrentStyle,
      cfgScale, setCfgScale,
      batchCount, setBatchCount,
      seed, setSeed,
      selectedOutfit, setSelectedOutfit,
      selectedOutfitColor, setSelectedOutfitColor,
      selectedOutfitFabric, setSelectedOutfitFabric,
      img2imgStrength, setImg2imgStrength,
      brushSize, setBrushSize,
      brushMode, setBrushMode,
      maskTarget, setMaskTarget,
      hasDrawnMask, setHasDrawnMask,
      activeImageItem, setActiveImageItem,
      batchResults, setBatchResults,
      imageHistory, setImageHistory,
      referenceImage, setReferenceImage,
      isGeneratingImage, setIsGeneratingImage,
      imageLoadingMsg, setImageLoadingMsg,
      isSettingsOpen, setIsSettingsOpen,
      isPermissionsOpen, setIsPermissionsOpen
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
