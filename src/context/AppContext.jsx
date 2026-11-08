import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  scanDirectoryTree,
  readFileContent,
  writeFileContent,
  createNewFileInDirectory,
  saveFileToPath,
  openDirectoryPicker
} from '../utils/fileSystem';
import {
  fetchProviderModels,
  fetchRequestyApprovedModels,
  getImageProviderFromEndpoint,
  getAvailableImageModelsForMode
} from '../utils/api';
import {
  saveChatMessages,
  loadChatMessages,
  clearChatMessages,
  loadAllChatSessions,
  saveChatSession,
  syncChatSessionsCache,
  deleteChatSessionFromDB,
  saveGeneratedImages,
  loadGeneratedImages,
  clearAllGeneratedImages,
  saveStoredDirectoryHandle,
  getStoredDirectoryHandle
} from '../utils/localDB';
import { pluginBus } from '../plugins/pluginBus';

const AppContext = createContext(null);

export const CODING_ROLES = [
  {
    id: 'planner',
    name: 'Architekt & Planer',
    badge: 'Architekt',
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    description: 'Analysiert das Problem, entwirft Software-Architektur und einen detaillierten Plan.',
    promptPrefix: 'Du agierst als leitender Software-Architekt und System-Planer. Analysiere das Problem gründlich, entwerfe eine saubere, modulare Architektur und erstelle einen strukturierten Umsetzungsplan.',
    // Top 3 Recommended Models for Architecture & Planning
    recommendedKeywords: ['o1', 'o3', 'r1', 'reasoner', 'opus', 'sonnet', 'gpt-5', 'gpt-4o', 'pro']
  },
  {
    id: 'coder',
    name: 'Lead Developer / Coder',
    badge: 'Entwickler',
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    description: 'Schreibt vollständigen, sauberen, modularen und produktionsreifen Code.',
    promptPrefix: 'Du agierst als leitender Fullstack-Entwickler. Schreibe sauberen, vollständigen, modularen und lauffähigen Code nach modernen Best Practices und mit exzellenter Fehlerbehandlung.',
    // Top 3 Recommended Models for Coding & Implementation
    recommendedKeywords: ['claude-3-7-sonnet', 'claude-3-5-sonnet', 'sonnet', 'coder', 'deepseek-v3', 'gpt-4o', 'qwen', 'codex']
  },
  {
    id: 'reviewer',
    name: 'Code Reviewer & Quality',
    badge: 'Reviewer',
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    description: 'Prüft Code kritisch auf Fehler, Grenzfälle, Anti-Patterns und Performance.',
    promptPrefix: 'Du agierst als erfahrener Senior Code-Reviewer und QA-Experte. Untersuche den Entwurf/Code kritisch auf Bugs, Logikfehler, Edge Cases, Performance und Lesbarkeit. Schlage konkrete Verbesserungen und Code-Optimierungen vor.',
    // Top 3 Recommended Models for Code Review & QA
    recommendedKeywords: ['deepseek-r1', 'claude-3-7-sonnet', 'sonnet-4-6', 'sonnet-4-5', 'gpt-4o', 'opus']
  },
  {
    id: 'security',
    name: 'Security & Auditor',
    badge: 'Security',
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    description: 'Auditiert Code auf Sicherheitslücken, XSS, Injection und Datenlecks.',
    promptPrefix: 'Du agierst als IT-Sicherheits-Auditor. Prüfe den Code rigoros auf Sicherheitslücken, Angriffsvektoren, unsichere Abhängigkeiten und schlage gehärtete Sicherheits-Patches vor.',
    // Top 3 Recommended Models for Security Auditing
    recommendedKeywords: ['opus', 'claude-opus', 'r1', 'reasoner', 'gpt-5', 'sonnet', 'gpt-4o']
  },
  {
    id: 'tester',
    name: 'QA & Test Engineer',
    badge: 'Tester',
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    description: 'Erstellt Unit-Tests, Integrationstests und Mocks für maximale Stabilität.',
    promptPrefix: 'Du agierst als Lead QA & Test Automation Engineer. Erstelle präzise Unit-Tests, Integrationstests und Mock-Szenarien, um die Implementierung lückenlos abzusichern.',
    // Top 3 Recommended Models for Test Automation
    recommendedKeywords: ['claude-3-5-sonnet', 'sonnet', 'coder', 'deepseek-v3', 'gpt-4o-mini', 'flash']
  }
];

const DEFAULT_PROVIDERS = [
  {
    id: 'kie_default',
    name: 'Kie.ai Universal AI',
    endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
    imgEndpoint: 'https://api.kie.ai/api/v1/jobs/createTask',
    apiKey: '',
    defaultModel: 'gpt-5-2',
    defaultImgModel: '4o-image-api',
    type: 'kie'
  },
  {
    id: 'custom_default',
    name: 'Custom / Eigener Endpoint',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
    apiKey: '',
    defaultModel: 'openai/gpt-6.1-terra',
    defaultImgModel: '4o-image-api',
    type: 'custom'
  }
];

export function AppProvider({ children }) {
  // App Mode & View
  const [appMode, setAppMode] = useState('code'); // 'code' | 'images'
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'chat' | 'code'
  const [permissions, setPermissions] = useState('rw'); // 'rw' | 'ro'

  // Files & File System
  const [rootHandle, setRootHandle] = useState(null);
  const [pendingStoredHandle, setPendingStoredHandle] = useState(null);
  const [projectName, setProjectName] = useState('VibeCoding Project');
  const [fileTree, setFileTree] = useState([]);
  const [openFiles, setOpenFiles] = useState([]); // [{ name, path, content, savedContent, handle, dirty }]
  const [activeFilePath, setActiveFilePath] = useState(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Settings & Providers (Kie.ai + Custom Endpoints)
  const [providers, setProviders] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_providers_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
      return DEFAULT_PROVIDERS;
    } catch {
      return DEFAULT_PROVIDERS;
    }
  });

  const [activeProviderId, setActiveProviderId] = useState(() => {
    const saved = localStorage.getItem('vibe_active_provider_id');
    if (saved) return saved;
    return 'kie_default';
  });

  // Dual-Model Coding & Roles State
  const [codingMode, setCodingMode] = useState(() => {
    return localStorage.getItem('vibe_coding_mode') || 'dual'; // 'single' | 'dual'
  });

  const [primaryModel, setPrimaryModel] = useState(() => {
    const raw = localStorage.getItem('vibe_primary_model') || localStorage.getItem('vibe_model');
    if (!raw || raw === 'gpt-5.2') {
      return 'gpt-5-2';
    }
    return raw;
  });
  const [primaryRole, setPrimaryRole] = useState(() => {
    return localStorage.getItem('vibe_primary_role') || 'planner';
  });

  const [secondaryModel, setSecondaryModel] = useState(() => {
    return localStorage.getItem('vibe_secondary_model') || 'deepseek-r1';
  });
  const [secondaryRole, setSecondaryRole] = useState(() => {
    return localStorage.getItem('vibe_secondary_role') || 'coder';
  });

  const updatePrimaryModel = (m) => {
    setPrimaryModel(m);
    setSettings(prev => ({ ...prev, model: m }));
    try {
      localStorage.setItem('vibe_primary_model', m);
      localStorage.setItem('vibe_model', m);
    } catch {}
  };

  const updatePrimaryRole = (r) => {
    setPrimaryRole(r);
    try { localStorage.setItem('vibe_primary_role', r); } catch {}
  };

  const updateSecondaryModel = (m) => {
    setSecondaryModel(m);
    try { localStorage.setItem('vibe_secondary_model', m); } catch {}
  };

  const updateSecondaryRole = (r) => {
    setSecondaryRole(r);
    try { localStorage.setItem('vibe_secondary_role', r); } catch {}
  };

  const updateCodingMode = (mode) => {
    setCodingMode(mode);
    try { localStorage.setItem('vibe_coding_mode', mode); } catch {}
  };

  const [settings, setSettings] = useState(() => {
    const rawEndpoint = localStorage.getItem('vibe_endpoint');
    const savedEndpoint = (rawEndpoint && rawEndpoint.trim())
      ? rawEndpoint.trim()
      : 'https://api.kie.ai/openai/v1/chat/completions';

    const rawImgEndpoint = localStorage.getItem('vibe_img_endpoint');
    const savedImgEndpoint = (rawImgEndpoint && rawImgEndpoint.trim())
      ? rawImgEndpoint.trim()
      : 'https://api.kie.ai/api/v1/jobs/createTask';

    const isCustomEndpoint = savedEndpoint && !savedEndpoint.includes('kie.ai');
    const kieKey = localStorage.getItem('vibe_key_kie') || localStorage.getItem('vibe_apikey') || '';
    const customKey = localStorage.getItem('vibe_key_custom') || '';
    const activeKey = isCustomEndpoint ? (customKey || kieKey) : kieKey;

    const rawModel = localStorage.getItem('vibe_model');
    const isLegacyOrInvalid = !rawModel || rawModel === 'gpt-5.2';
    const savedModel = isLegacyOrInvalid ? 'gpt-5-2' : rawModel;

    const rawImgModel = localStorage.getItem('vibe_default_img_model');
    const savedImgModel = (rawImgModel && rawImgModel.trim())
      ? rawImgModel.trim()
      : '4o-image-api';

    return {
      endpoint: savedEndpoint,
      imgEndpoint: savedImgEndpoint,
      apiKey: activeKey,
      keys: {
        kie: kieKey,
        requesty: localStorage.getItem('vibe_key_requesty') || '',
        openai: localStorage.getItem('vibe_key_openai') || '',
        anthropic: localStorage.getItem('vibe_key_anthropic') || '',
        deepseek: localStorage.getItem('vibe_key_deepseek') || '',
        image: localStorage.getItem('vibe_key_image') || '',
        cloudflareToken: localStorage.getItem('vibe_key_cf_token') || '',
        cloudflareAccount: localStorage.getItem('vibe_key_cf_account') || '',
        cloudflareGateway: localStorage.getItem('vibe_key_cf_gateway') || 'my-gateway',
        stability: localStorage.getItem('vibe_key_stability') || '',
        civitai: localStorage.getItem('vibe_key_civitai') || '',
        custom: customKey
      },
      model: savedModel,
      defaultImgModel: savedImgModel,
      corsMode: 'auto',
      sysPrompt: localStorage.getItem('vibe_sysprompt') || 'You are an expert pair-programmer. Provide clean, secure, and production-ready code with concise explanations.'
    };
  });

  const getEffectiveApiKey = (type = 'chat') => {
    // If a dedicated override key is set for images and this is an image request:
    if (type === 'image' && settings.keys?.image && settings.keys.image.trim()) {
      return settings.keys.image.trim();
    }
    const isCustom = settings.endpoint && !settings.endpoint.includes('kie.ai');
    if (isCustom) {
      if (settings.keys?.custom && settings.keys.custom.trim()) return settings.keys.custom.trim();
      if (settings.keys?.requesty && settings.endpoint.includes('requesty') && settings.keys.requesty.trim()) return settings.keys.requesty.trim();
      if (settings.apiKey && settings.apiKey.trim()) return settings.apiKey.trim();
      const localCustom = typeof window !== 'undefined' ? (localStorage.getItem('vibe_key_custom') || localStorage.getItem('vibe_apikey')) : '';
      if (localCustom && localCustom.trim()) return localCustom.trim();
    }
    const rawKey = settings.keys?.kie || settings.apiKey || (typeof window !== 'undefined' ? (localStorage.getItem('vibe_key_kie') || localStorage.getItem('vibe_apikey')) : '') || '';
    return typeof rawKey === 'string' ? rawKey.trim() : '';
  };

  const getEffectiveImageEndpoint = () => {
    if (settings.imgEndpoint && settings.imgEndpoint.trim()) {
      return settings.imgEndpoint.trim();
    }
    return 'https://api.kie.ai/api/v1/jobs/createTask';
  };

  // Universal Provider Models Cache
  const [providerModelsCache, setProviderModelsCache] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_provider_models_cache');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      kie: {
        chatModels: [
          { id: 'gpt-5-2', label: 'GPT-5.2 (Kie.ai Universal)', lab: 'openai' },
          { id: 'gpt-4o', label: 'GPT-4o (Kie.ai Direct)', lab: 'openai' },
          { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Kie.ai)', lab: 'anthropic' },
          { id: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Kie.ai)', lab: 'anthropic' },
          { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro (Kie.ai)', lab: 'google' },
          { id: 'deepseek-r1', label: 'DeepSeek R1 (Kie.ai Reasoner)', lab: 'deepseek' },
          { id: 'deepseek-v3', label: 'DeepSeek V3 (Kie.ai Chat)', lab: 'deepseek' },
          { id: 'grok-3', label: 'Grok 3 (Kie.ai xAI)', lab: 'xai' }
        ],
        imageModels: [
          { id: '4o-image-api', label: '4o Image API (Kie.ai)', lab: 'kie' },
          { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)', lab: 'kie' },
          { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)', lab: 'kie' },
          { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)', lab: 'kie' },
          { id: 'seedream', label: 'Seedream (Kie.ai)', lab: 'kie' },
          { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)', lab: 'kie' }
        ]
      }
    };
  });

  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsSyncError, setModelsSyncError] = useState(null);

  const getProviderName = (endpoint = '') => {
    const ep = (endpoint || settings?.endpoint || '').toLowerCase();
    if (ep.includes('kie.ai')) return 'kie';
    if (ep.includes('requesty.ai')) return 'requesty';
    if (ep.includes('openrouter.ai')) return 'openrouter';
    return 'custom';
  };

  const activeProvider = getProviderName(settings?.endpoint);

  const activeChatModels = useMemo(() => {
    if (activeProvider === 'kie') {
      return providerModelsCache['kie']?.chatModels || [
        { id: 'gpt-5-2', label: 'GPT-5.2 (Kie.ai Universal)' },
        { id: 'gpt-4o', label: 'GPT-4o (Kie.ai Direct)' },
        { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Kie.ai)' },
        { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro (Kie.ai)' },
        { id: 'deepseek-r1', label: 'DeepSeek R1 (Kie.ai Reasoner)' }
      ];
    }
    const cached = providerModelsCache[activeProvider]?.chatModels || providerModelsCache['custom']?.chatModels;
    let list = cached && cached.length > 0 ? [...cached] : [
      { id: 'openai/gpt-6.1-terra', label: 'GPT-6.1 Terra (Requesty / OpenAI)' },
      { id: 'openai/gpt-4o', label: 'GPT-4o (OpenAI)' },
      { id: 'openai/gpt-4o-mini', label: 'GPT-4o Mini (OpenAI)' },
      { id: 'anthropic/claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Anthropic)' },
      { id: 'anthropic/claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Anthropic)' },
      { id: 'deepseek/deepseek-r1', label: 'DeepSeek R1 (Reasoner)' },
      { id: 'deepseek/deepseek-chat', label: 'DeepSeek V3 (Chat)' },
      { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B (Meta)' },
      { id: 'mistralai/codestral-2501', label: 'Codestral 2501 (Mistral)' }
    ];
    if (primaryModel && !list.some(m => m.id === primaryModel)) {
      list = [{ id: primaryModel, label: primaryModel }, ...list];
    }
    if (secondaryModel && !list.some(m => m.id === secondaryModel)) {
      list = [...list, { id: secondaryModel, label: secondaryModel }];
    }
    return list;
  }, [activeProvider, providerModelsCache, primaryModel, secondaryModel]);

  const activeImageModels = useMemo(() => {
    if (activeProvider === 'kie') {
      return providerModelsCache['kie']?.imageModels || [
        { id: '4o-image-api', label: '4o Image API (Kie.ai)', pricing: { input: '-', output: '$0.025', credits: '5 Cr', type: 'image' }, price: '~5 Cr ($0.025)' },
        { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)', pricing: { input: '-', output: '$0.025', credits: '5 Cr', type: 'image' }, price: '~5 Cr ($0.025)' },
        { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)', pricing: { input: '-', output: '$0.030', credits: '6 Cr', type: 'image' }, price: '~6 Cr ($0.030)' },
        { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)', pricing: { input: '-', output: '$0.020', credits: '4 Cr', type: 'image' }, price: '~4 Cr ($0.020)' },
        { id: 'seedream', label: 'Seedream (Kie.ai)', pricing: { input: '-', output: '$0.020', credits: '4 Cr', type: 'image' }, price: '~4 Cr ($0.020)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)', pricing: { input: '-', output: '$0.005', credits: '1 Cr', type: 'image' }, price: '~1 Cr ($0.005)' }
      ];
    }
    const cached = providerModelsCache[activeProvider]?.imageModels || providerModelsCache['custom']?.imageModels;
    return cached && cached.length > 0 ? cached : [
      { id: '4o-image-api', label: '4o Image API' },
      { id: 'dall-e-3', label: 'DALL-E 3 (OpenAI)' },
      { id: 'azure/openai/gpt-image-1', label: 'GPT Image (Requesty)' },
      { id: 'flux-1-schnell', label: 'Flux 1 Schnell' }
    ];
  }, [activeProvider, providerModelsCache]);

  const syncProviderModels = async (targetProvider = null, overrides = {}) => {
    const pId = (targetProvider || activeProvider).toLowerCase();
    const ep = overrides.endpoint || settings.endpoint;
    let key = overrides.apiKey;
    if (!key) {
      if (pId === 'kie') key = settings.keys?.kie || settings.apiKey;
      else if (pId === 'requesty') key = settings.keys?.requesty || settings.apiKey;
      else if (pId === 'openai') key = settings.keys?.openai || settings.apiKey;
      else if (pId === 'cloudflare') key = settings.keys?.cloudflareToken || settings.apiKey;
      else if (pId === 'anthropic') key = settings.keys?.anthropic || settings.apiKey;
      else if (pId === 'deepseek') key = settings.keys?.deepseek || settings.apiKey;
      else if (pId === 'custom') key = settings.keys?.custom || settings.apiKey;
      else key = settings.keys?.kie || settings.apiKey;
    }

    if (!key || !key.trim()) return { chatModels: [], imageModels: [] };

    setIsLoadingModels(true);
    setModelsSyncError(null);

    try {
      const res = await fetchProviderModels({
        providerId: pId,
        endpoint: ep,
        apiKey: key,
        accountId: overrides.accountId || settings.keys.cloudflareAccount,
        corsMode: settings.corsMode
      });

      setProviderModelsCache(prev => {
        const next = {
          ...prev,
          [pId]: {
            chatModels: res.chatModels || [],
            imageModels: res.imageModels || []
          }
        };
        try {
          localStorage.setItem('vibe_provider_models_cache', JSON.stringify(next));
          if (pId === 'requesty') {
            localStorage.setItem('vibe_req_approved_chat', JSON.stringify(res.chatModels || []));
            localStorage.setItem('vibe_req_approved_image', JSON.stringify(res.imageModels || []));
          }
        } catch {}
        return next;
      });

      // If active provider matches the synced provider and user has no model selected yet
      if (pId === activeProvider) {
        if (!settings.model && res.chatModels && res.chatModels.length > 0) {
          const nextModel = res.chatModels[0].id;
          localStorage.setItem('vibe_model', nextModel);
          setSettings(prev => ({ ...prev, model: nextModel }));
        }
        if (!settings.defaultImgModel && res.imageModels && res.imageModels.length > 0) {
          const nextImgModel = res.imageModels[0].id;
          localStorage.setItem('vibe_default_img_model', nextImgModel);
          setSettings(prev => ({ ...prev, defaultImgModel: nextImgModel }));
        }
      }

      return res;
    } catch (err) {
      console.warn(`Sync models error for ${pId}:`, err);
      setModelsSyncError(err.message);
      return { chatModels: [], imageModels: [] };
    } finally {
      setIsLoadingModels(false);
    }
  };

  // Sync on startup or when active endpoint / key changes
  useEffect(() => {
    const key = getEffectiveApiKey('chat');
    if (key && activeProvider) {
      syncProviderModels(activeProvider);
    }
  }, [settings.endpoint, settings.apiKey, settings.keys?.kie]);

  // Backward-compatible aliases
  const requestyApprovedModels = providerModelsCache['requesty']?.chatModels || [];
  const requestyApprovedImageModels = providerModelsCache['requesty']?.imageModels || [];
  const isLoadingRequestyModels = isLoadingModels;
  const syncRequestyModels = (keyOverride) => syncProviderModels('requesty', { apiKey: keyOverride });

  // Chat & Image Persistence Flags
  const [isLocalDataLoaded, setIsLocalDataLoaded] = useState(false);

  // Chat Sessions & Messages
  const [chatSessions, setChatSessions] = useState([
    {
      id: 'chat_default',
      title: 'Neuer Chat',
      messages: [
        {
          role: 'assistant',
          content: 'Hallo! Ich bin dein AI Pair Programmer und Creative Assistant. Du kannst Code schreiben, nachfragen oder oben auf **Images** umschalten, um Bilder mit Text2Img, Img2Img, Mask Inpainting oder Clothes Swap zu erstellen.',
          timestamp: new Date().toLocaleTimeString()
        }
      ],
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  ]);
  const [activeChatId, setActiveChatId] = useState('chat_default');

  const activeChat = chatSessions.find(s => s.id === activeChatId) || chatSessions[0] || null;
  const messages = activeChat?.messages || [];

  const setMessages = (messagesOrUpdater) => {
    setChatSessions(prev => {
      return prev.map(s => {
        if (s.id === (activeChatId || s.id)) {
          const newMessages = typeof messagesOrUpdater === 'function' ? messagesOrUpdater(s.messages || []) : messagesOrUpdater;
          // Auto-generate title if still default and user sends first prompt
          let newTitle = s.title;
          if ((!newTitle || newTitle === 'Neuer Chat' || newTitle === 'VibeCoding Chat') && Array.isArray(newMessages)) {
            const firstUser = newMessages.find(m => m.role === 'user');
            if (firstUser && firstUser.content) {
              const cleaned = firstUser.content.replace(/\n+/g, ' ').trim();
              newTitle = cleaned.slice(0, 36) + (cleaned.length > 36 ? '...' : '');
            }
          }
          const updated = {
            ...s,
            title: newTitle || 'Neuer Chat',
            messages: newMessages,
            updatedAt: Date.now()
          };
          saveChatSession(updated);
          return updated;
        }
        return s;
      });
    });
  };

  const createNewChat = (customTitle) => {
    const newSession = {
      id: 'chat_' + Date.now(),
      title: customTitle || 'Neuer Chat',
      messages: [
        {
          role: 'assistant',
          content: 'Hallo! Wie kann ich dir heute beim Coden oder Generieren helfen?',
          timestamp: new Date().toLocaleTimeString()
        }
      ],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setChatSessions(prev => [newSession, ...prev]);
    setActiveChatId(newSession.id);
    try { localStorage.setItem('vibe_active_chat_id', newSession.id); } catch {}
    saveChatSession(newSession);
    return newSession.id;
  };

  const switchChat = (id) => {
    if (chatSessions.some(s => s.id === id)) {
      setActiveChatId(id);
      try { localStorage.setItem('vibe_active_chat_id', id); } catch {}
    }
  };

  const renameChat = (id, newTitle) => {
    if (!newTitle || !newTitle.trim()) return;
    setChatSessions(prev => prev.map(s => {
      if (s.id === id) {
        const updated = { ...s, title: newTitle.trim(), updatedAt: Date.now() };
        saveChatSession(updated);
        return updated;
      }
      return s;
    }));
  };

  const deleteChat = (id) => {
    setChatSessions(prev => {
      const remaining = prev.filter(s => s.id !== id);
      deleteChatSessionFromDB(id);
      if (remaining.length === 0) {
        const fresh = {
          id: 'chat_' + Date.now(),
          title: 'Neuer Chat',
          messages: [
            {
              role: 'assistant',
              content: 'Hallo! Wie kann ich dir heute helfen?',
              timestamp: new Date().toLocaleTimeString()
            }
          ],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        setActiveChatId(fresh.id);
        try { localStorage.setItem('vibe_active_chat_id', fresh.id); } catch {}
        saveChatSession(fresh);
        return [fresh];
      }
      if (activeChatId === id) {
        const nextActive = remaining[0].id;
        setActiveChatId(nextActive);
        try { localStorage.setItem('vibe_active_chat_id', nextActive); } catch {}
      }
      return remaining;
    });
  };

  const clearCurrentChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Chatverlauf geleert. Wie kann ich dir weiterhelfen?',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
  };
  const [isGeneratingChat, setIsGeneratingChat] = useState(false);

  // Image Studio State
  const [studioMode, setStudioMode] = useState('txt2img'); // 'txt2img' | 'img2img' | 'inpaint' | 'clothes'
  const [modeModelPrefs, setModeModelPrefs] = useState(() => {
    const defaultPrefs = {
      txt2img: 'dall-e-3',
      img2img: 'dall-e-2',
      inpaint: 'dall-e-2',
      clothes: 'dall-e-2'
    };
    try {
      const saved = localStorage.getItem('vibe_mode_model_prefs');
      if (!saved) return defaultPrefs;
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { ...defaultPrefs, ...parsed };
      }
      return defaultPrefs;
    } catch {
      return defaultPrefs;
    }
  });

  // Custom Safetensors from Local Drive (Solution B)
  const [customSafetensors, setCustomSafetensors] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_custom_safetensors');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const saveCustomSafetensors = (itemsOrFn) => {
    setCustomSafetensors(prev => {
      const next = typeof itemsOrFn === 'function' ? itemsOrFn(prev) : itemsOrFn;
      try {
        localStorage.setItem('vibe_custom_safetensors', JSON.stringify(next));
      } catch (e) {
        console.warn('Could not persist custom safetensors:', e);
      }
      return next;
    });
  };

  const addCustomSafetensor = (item) => {
    saveCustomSafetensors(prev => {
      const filtered = (prev || []).filter(p => (item.hash ? p.hash !== item.hash : p.fileName !== item.fileName));
      return [item, ...filtered];
    });
  };

  const removeCustomSafetensor = (id) => {
    saveCustomSafetensors(prev => (prev || []).filter(p => p.id !== id));
  };

  const toggleCustomSafetensor = (id) => {
    saveCustomSafetensors(prev => (prev || []).map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  };

  const updateCustomSafetensorStrength = (id, strength) => {
    saveCustomSafetensors(prev => (prev || []).map(p => p.id === id ? { ...p, strength } : p));
  };

  const activeImageProvider = getImageProviderFromEndpoint(getEffectiveImageEndpoint(), settings.defaultImgModel);
  const currentImageModels = providerModelsCache[activeImageProvider]?.imageModels || activeImageModels;

  const activeLoras = useMemo(() => {
    return (customSafetensors || []).filter(s => s.enabled && s.type === 'LORA');
  }, [customSafetensors]);

  // Compute available models for the current studio mode, active API provider, and active LoRAs
  const availableImageModelsForCurrentMode = useMemo(() => {
    return getAvailableImageModelsForMode({
      providerId: activeImageProvider,
      endpoint: getEffectiveImageEndpoint(),
      dynamicModels: activeImageProvider === 'requesty' ? requestyApprovedImageModels : currentImageModels,
      mode: studioMode,
      activeLoras
    });
  }, [activeImageProvider, settings.imgEndpoint, settings.endpoint, currentImageModels, requestyApprovedImageModels, studioMode, activeLoras]);

  const updateImageModel = (newModelId) => {
    setSettings(prev => ({ ...prev, defaultImgModel: newModelId }));
    try { localStorage.setItem('vibe_default_img_model', newModelId); } catch {}
    setModeModelPrefs(prev => {
      const next = { ...(prev || {}), [studioMode]: newModelId };
      try { localStorage.setItem('vibe_mode_model_prefs', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const switchStudioMode = (newMode) => {
    setStudioMode(newMode);
    const availableForNewMode = getAvailableImageModelsForMode({
      providerId: activeImageProvider,
      endpoint: getEffectiveImageEndpoint(),
      dynamicModels: activeImageProvider === 'requesty' ? requestyApprovedImageModels : currentImageModels,
      mode: newMode
    });

    if (availableForNewMode.length > 0) {
      const preferred = modeModelPrefs?.[newMode];
      if (preferred && availableForNewMode.some(m => m.id === preferred)) {
        setSettings(prev => ({ ...prev, defaultImgModel: preferred }));
        try { localStorage.setItem('vibe_default_img_model', preferred); } catch {}
      } else if (!availableForNewMode.some(m => m.id === settings.defaultImgModel)) {
        const fallback = availableForNewMode[0]?.id;
        if (fallback) {
          setSettings(prev => ({ ...prev, defaultImgModel: fallback }));
          try { localStorage.setItem('vibe_default_img_model', fallback); } catch {}
        }
      }
    } else {
      setSettings(prev => ({ ...prev, defaultImgModel: '' }));
      try { localStorage.setItem('vibe_default_img_model', ''); } catch {}
    }
  };

  // Auto-align selected model if current model is incompatible with the active mode
  useEffect(() => {
    if (availableImageModelsForCurrentMode.length > 0) {
      const isCurrentSupported = availableImageModelsForCurrentMode.some(m => m.id === settings.defaultImgModel);
      if (!isCurrentSupported) {
        const preferred = modeModelPrefs?.[studioMode];
        if (preferred && availableImageModelsForCurrentMode.some(m => m.id === preferred)) {
          setSettings(prev => ({ ...prev, defaultImgModel: preferred }));
          try { localStorage.setItem('vibe_default_img_model', preferred); } catch {}
        } else {
          const fallback = availableImageModelsForCurrentMode[0]?.id;
          if (fallback) {
            setSettings(prev => ({ ...prev, defaultImgModel: fallback }));
            try { localStorage.setItem('vibe_default_img_model', fallback); } catch {}
          }
        }
      }
    } else if (settings.defaultImgModel !== '') {
      setSettings(prev => ({ ...prev, defaultImgModel: '' }));
      try { localStorage.setItem('vibe_default_img_model', ''); } catch {}
    }
  }, [studioMode, activeImageProvider, availableImageModelsForCurrentMode.length]);

  const [currentRatio, setCurrentRatio] = useState('1:1');
  const [currentSize, setCurrentSize] = useState('1024x1024');
  const [customDims, setCustomDims] = useState({ w: 1024, h: 1024 });
  const [currentStyle, setCurrentStyle] = useState('');
  const [cfgScale, setCfgScale] = useState(7.0);
  const [batchCount, setBatchCount] = useState(1);
  const [seed, setSeed] = useState(-1);
  const [img2imgStrength, setImg2imgStrength] = useState(0.65);
  const [brushSize, setBrushSize] = useState(30);
  const [brushMode, setBrushMode] = useState('brush'); // 'brush' | 'eraser'
  const [maskTarget, setMaskTarget] = useState('modify'); // 'modify' | 'protect'
  const [hasDrawnMask, setHasDrawnMask] = useState(false);

  const [activeImageItem, setActiveImageItem] = useState(null);
  const [batchResults, setBatchResults] = useState([]);
  const [imageHistory, setImageHistory] = useState([]);
  const [referenceImage, setReferenceImage] = useState(null); // { dataUrl, blob, name }
  const [clothesImage, setClothesImage] = useState(null); // { dataUrl, blob, name } for Clothes Swap
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageLoadingMsg, setImageLoadingMsg] = useState('Synthesizing image with AI...');

  // Lokale Persistenz: Laden & Speichern (IndexedDB & Cache)
  // ----------------------------------------------------
  useEffect(() => {
    let mounted = true;
    Promise.all([
      loadAllChatSessions(),
      loadGeneratedImages(),
      getStoredDirectoryHandle()
    ]).then(async ([chatData, savedImages, storedHandle]) => {
      if (!mounted) return;
      if (chatData && Array.isArray(chatData.sessions) && chatData.sessions.length > 0) {
        setChatSessions(chatData.sessions);
        if (chatData.activeChatId) {
          setActiveChatId(chatData.activeChatId);
        }
      }
      if (Array.isArray(savedImages) && savedImages.length > 0) {
        setImageHistory(savedImages);
        setActiveImageItem(prev => prev || savedImages[0]);
      }
      if (storedHandle) {
        try {
          const perm = await storedHandle.queryPermission({ mode: 'readwrite' });
          if (perm === 'granted') {
            setRootHandle(storedHandle);
            setProjectName(storedHandle.name);
            const tree = await scanDirectoryTree(storedHandle);
            setFileTree(tree);
          } else {
            // Keep pending so a user click (or prompt send gesture) can re-grant without picking folder again
            setPendingStoredHandle(storedHandle);
            setProjectName(storedHandle.name);
          }
        } catch (hErr) {
          console.debug('[AppContext] Directory handle permission verification:', hErr);
          setPendingStoredHandle(storedHandle);
          setProjectName(storedHandle.name);
        }
      }
      setIsLocalDataLoaded(true);
    }).catch(err => {
      console.warn('[AppContext] Lokale Daten konnten nicht geladen werden:', err);
      if (mounted) setIsLocalDataLoaded(true);
    });

    return () => { mounted = false; };
  }, []);

  // Automatisches persistentes Speichern der Chat-Sessions Übersicht
  useEffect(() => {
    if (!isLocalDataLoaded) return;
    syncChatSessionsCache(chatSessions);
  }, [chatSessions, isLocalDataLoaded]);

  // Automatisches persistentes Speichern der generierten Bilder
  useEffect(() => {
    if (!isLocalDataLoaded) return;
    saveGeneratedImages(imageHistory);
  }, [imageHistory, isLocalDataLoaded]);

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [isLoraModalOpen, setIsLoraModalOpen] = useState(false);
  const [previewImageModal, setPreviewImageModal] = useState(null); // Selected image item to display in modal
  const [imagePrompt, setImagePrompt] = useState('');

  const insertTriggerWords = (words) => {
    if (!words || words.length === 0) return;
    const wordList = Array.isArray(words) ? words : [words];
    const addition = wordList.join(', ');
    setImagePrompt(prev => {
      const trimmed = (prev || '').trim();
      if (!trimmed) return addition;
      if (wordList.some(w => trimmed.toLowerCase().includes(w.toLowerCase()))) return prev;
      return `${trimmed}, ${addition}`;
    });
  };

  const openImageModal = (item) => {
    if (item) setPreviewImageModal(item);
  };

  const closeImageModal = () => {
    setPreviewImageModal(null);
  };

  // Active File Helper
  const activeFile = openFiles.find(f => f.path === activeFilePath) || null;

  // Persist Settings
  const updateSettings = (newSettings) => {
    setSettings(newSettings);
    const isKie = !newSettings.endpoint || newSettings.endpoint.includes('kie.ai');
    localStorage.setItem('vibe_endpoint', newSettings.endpoint || 'https://api.kie.ai/openai/v1/chat/completions');
    localStorage.setItem('vibe_img_endpoint', newSettings.imgEndpoint || 'https://api.kie.ai/api/v1/jobs/createTask');
    localStorage.setItem('vibe_apikey', newSettings.apiKey || '');
    localStorage.setItem('vibe_key_kie', newSettings.keys?.kie || (isKie ? newSettings.apiKey : '') || '');
    localStorage.setItem('vibe_key_custom', newSettings.keys?.custom || (!isKie ? newSettings.apiKey : '') || '');
    localStorage.setItem('vibe_key_requesty', newSettings.keys?.requesty || '');
    localStorage.setItem('vibe_key_openai', newSettings.keys?.openai || '');
    localStorage.setItem('vibe_key_anthropic', newSettings.keys?.anthropic || '');
    localStorage.setItem('vibe_key_deepseek', newSettings.keys?.deepseek || '');
    localStorage.setItem('vibe_key_image', newSettings.keys?.image || '');
    localStorage.setItem('vibe_key_cf_token', newSettings.keys?.cloudflareToken || '');
    localStorage.setItem('vibe_key_cf_account', newSettings.keys?.cloudflareAccount || '');
    localStorage.setItem('vibe_key_cf_gateway', newSettings.keys?.cloudflareGateway || '');
    localStorage.setItem('vibe_key_stability', newSettings.keys?.stability || '');
    localStorage.setItem('vibe_key_civitai', newSettings.keys?.civitai || '');
    localStorage.setItem('vibe_model', newSettings.model);
    if (newSettings.model) {
      setPrimaryModel(newSettings.model);
      try { localStorage.setItem('vibe_primary_model', newSettings.model); } catch {}
    }
    localStorage.setItem('vibe_default_img_model', newSettings.defaultImgModel);
    localStorage.setItem('vibe_sysprompt', newSettings.sysPrompt);
  };

  // Switch App Mode Helper
  const switchAppMode = (mode) => {
    setAppMode(mode);
    if (mode === 'images') {
      setViewMode('code'); // Switch into Full Stage mode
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
      pluginBus.emit('file:save', { path: activeFile.path, content: activeFile.content });
    } catch (err) {
      alert(`Failed to save file: ${err.message}`);
    }
  };

  const refreshFileTree = async (customHandle = null) => {
    const handleToUse = customHandle || rootHandle;
    if (!handleToUse) return;
    try {
      const tree = await scanDirectoryTree(handleToUse);
      setFileTree(tree);
    } catch (err) {
      console.error('Failed to refresh tree:', err);
    }
  };

  const restorePendingDirectoryHandle = async () => {
    if (!pendingStoredHandle) return null;
    try {
      const perm = await pendingStoredHandle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        const handle = pendingStoredHandle;
        setRootHandle(handle);
        setProjectName(handle.name);
        setPendingStoredHandle(null);
        const tree = await scanDirectoryTree(handle);
        setFileTree(tree);
        return handle;
      }
    } catch (err) {
      console.warn('Could not restore pending directory handle:', err);
    }
    return null;
  };

  const handleOpenFolder = async () => {
    try {
      const handle = await openDirectoryPicker();
      setRootHandle(handle);
      setPendingStoredHandle(null);
      setProjectName(handle.name);
      saveStoredDirectoryHandle(handle);
      const tree = await scanDirectoryTree(handle);
      setFileTree(tree);
      return handle;
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(`Error opening folder: ${err.message}`);
      }
      return null;
    }
  };

  const saveFileToProject = async (relativePath, content, shouldOpen = false, customHandle = null) => {
    const handleToUse = customHandle || rootHandle || pendingStoredHandle;
    if (!handleToUse) {
      throw new Error('Kein Projektordner geöffnet. Bitte wähle zuerst einen Ordner im Explorer aus.');
    }
    if (permissions === 'ro') {
      throw new Error('Dateisystem ist schreibgeschützt (Read-Only). Bitte oben auf Read/Write umschalten.');
    }
    const result = await saveFileToPath(handleToUse, relativePath, content);
    await refreshFileTree(handleToUse);

    setOpenFiles(prev => {
      const idx = prev.findIndex(f => f.path === result.path);
      const updated = {
        name: result.filename,
        path: result.path,
        content,
        savedContent: content,
        handle: result.fileHandle,
        dirty: false
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      }
      return shouldOpen ? [...prev, updated] : prev;
    });

    if (shouldOpen) {
      setActiveFilePath(result.path);
    }

    pluginBus.emit('file:save', { path: result.path, content });
    return result;
  };

  const saveMultipleFilesToProject = async (filesList, customHandle = null) => {
    const handleToUse = customHandle || rootHandle || pendingStoredHandle;
    if (!handleToUse) {
      throw new Error('Kein Projektordner geöffnet.');
    }
    if (permissions === 'ro') {
      throw new Error('Dateisystem ist schreibgeschützt.');
    }
    const results = [];
    for (const f of filesList) {
      const res = await saveFileToPath(handleToUse, f.path, f.content);
      results.push(res);
    }
    await refreshFileTree(handleToUse);

    setOpenFiles(prev => {
      let next = [...prev];
      for (const res of results) {
        const matchingFile = filesList.find(f => f.path.replace(/\\/g, '/').replace(/^\/+/, '') === res.path);
        const fileContent = matchingFile ? matchingFile.content : '';
        const idx = next.findIndex(f => f.path === res.path);
        const updated = {
          name: res.filename,
          path: res.path,
          content: fileContent,
          savedContent: fileContent,
          handle: res.fileHandle,
          dirty: false
        };
        if (idx >= 0) {
          next[idx] = updated;
        }
      }
      return next;
    });

    for (const res of results) {
      const matchingFile = filesList.find(f => f.path.replace(/\\/g, '/').replace(/^\/+/, '') === res.path);
      pluginBus.emit('file:save', { path: res.path, content: matchingFile?.content || '' });
    }

    return results;
  };

  const openFileByPath = async (relativePath) => {
    if (!rootHandle) return;
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
    const existing = openFiles.find(f => f.path === normalized);
    if (existing) {
      setActiveFilePath(normalized);
      return;
    }
    try {
      const segments = normalized.split('/').filter(Boolean);
      const filename = segments.pop();
      let currentDir = rootHandle;
      for (const seg of segments) {
        currentDir = await currentDir.getDirectoryHandle(seg, { create: false });
      }
      const fileHandle = await currentDir.getFileHandle(filename, { create: false });
      const content = await readFileContent(fileHandle);
      const newFile = {
        name: filename,
        path: normalized,
        content,
        savedContent: content,
        handle: fileHandle,
        dirty: false
      };
      setOpenFiles(prev => [...prev, newFile]);
      setActiveFilePath(normalized);
    } catch (err) {
      console.warn('Could not open file by path:', err);
    }
  };

  return (
    <AppContext.Provider value={{
      appMode, setAppMode: switchAppMode,
      viewMode, setViewMode,
      permissions, setPermissions,
      rootHandle, setRootHandle,
      pendingStoredHandle, restorePendingDirectoryHandle,
      projectName, setProjectName,
      fileTree, setFileTree,
      openFiles, setOpenFiles,
      activeFilePath, setActiveFilePath,
      activeFile,
      cursorPos, setCursorPos,
      openFile, closeFile, updateFileContent, saveActiveFile, refreshFileTree,
      handleOpenFolder, saveFileToProject, saveMultipleFilesToProject, openFileByPath,
      providers, setProviders,
      activeProviderId, setActiveProviderId,
      settings, updateSettings,
      activeProvider, activeChatModels, activeImageModels,
      codingMode, updateCodingMode,
      primaryModel, updatePrimaryModel,
      primaryRole, updatePrimaryRole,
      secondaryModel, updateSecondaryModel,
      secondaryRole, updateSecondaryRole,
      CODING_ROLES,
      providerModelsCache, isLoadingModels, syncProviderModels,
      requestyApprovedModels, requestyApprovedImageModels,
      isLoadingRequestyModels, syncRequestyModels,
      getEffectiveApiKey, getEffectiveImageEndpoint,
      chatSessions, activeChatId, activeChat,
      createNewChat, switchChat, renameChat, deleteChat, clearCurrentChat,
      messages, setMessages,
      isGeneratingChat, setIsGeneratingChat,
      studioMode, setStudioMode: switchStudioMode,
      activeImageProvider, availableImageModelsForCurrentMode,
      updateImageModel, modeModelPrefs,
      currentRatio, setCurrentRatio,
      currentSize, setCurrentSize,
      customDims, setCustomDims,
      currentStyle, setCurrentStyle,
      cfgScale, setCfgScale,
      batchCount, setBatchCount,
      seed, setSeed,
      img2imgStrength, setImg2imgStrength,
      brushSize, setBrushSize,
      brushMode, setBrushMode,
      maskTarget, setMaskTarget,
      hasDrawnMask, setHasDrawnMask,
      activeImageItem, setActiveImageItem,
      batchResults, setBatchResults,
      imageHistory, setImageHistory,
      referenceImage, setReferenceImage,
      clothesImage, setClothesImage,
      isGeneratingImage, setIsGeneratingImage,
      imageLoadingMsg, setImageLoadingMsg,
      customSafetensors, addCustomSafetensor, removeCustomSafetensor,
      toggleCustomSafetensor, updateCustomSafetensorStrength,
      isSettingsOpen, setIsSettingsOpen,
      isPermissionsOpen, setIsPermissionsOpen,
      isLoraModalOpen, setIsLoraModalOpen,
      imagePrompt, setImagePrompt, insertTriggerWords,
      previewImageModal, setPreviewImageModal,
      openImageModal, closeImageModal,
      clearChatMessages, clearAllGeneratedImages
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
