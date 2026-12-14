import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  scanDirectoryTree,
  readFileContent,
  writeFileContent,
  createNewFileInDirectory,
  saveFileToPath,
  readFileFromPath,
  removeFileFromPath,
  openDirectoryPicker
} from '../utils/fileSystem';
import {
  fetchProviderModels,
  fetchRequestyApprovedModels,
  getImageProviderFromEndpoint,
  getAvailableImageModelsForMode,
  isEndpointConnected,
  isZeroRetentionModel
} from '../utils/api';
import {
  syncAllConnectedProviders,
  getDailyPriceForModel,
  getDailyPricingCache
} from '../utils/dailyPriceSync';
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
  getStoredDirectoryHandle,
  clearStoredDirectoryHandle,
  saveStoredProjects,
  getStoredProjects,
  clearStoredProjects
} from '../utils/localDB';
import { scaffoldProject, PROJECT_TEMPLATES } from '../utils/projectTemplates';
import { pluginBus } from '../plugins/pluginBus';
import { t } from '../i18n';
import { useTranslation } from './I18nContext';

const AppContext = createContext(null);

export function getCodingRoles(langOverride = null, customRolePrompts = {}) {
  const customForLang = (langOverride && customRolePrompts?.[langOverride]) || {};
  return [
    {
      id: 'planner',
      name: t('chat.roles.planner.name', {}, langOverride),
      badge: t('chat.roles.planner.badge', {}, langOverride),
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
      description: t('chat.roles.planner.description', {}, langOverride),
      promptPrefix: (customForLang.planner && customForLang.planner.trim())
        ? customForLang.planner.trim()
        : t('chat.roles.planner.promptPrefix', {}, langOverride),
      recommendedKeywords: ['o1', 'o3', 'r1', 'reasoner', 'opus', 'sonnet', 'gpt-5', 'gpt-4o', 'pro']
    },
    {
      id: 'coder',
      name: t('chat.roles.coder.name', {}, langOverride),
      badge: t('chat.roles.coder.badge', {}, langOverride),
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      description: t('chat.roles.coder.description', {}, langOverride),
      promptPrefix: (customForLang.coder && customForLang.coder.trim())
        ? customForLang.coder.trim()
        : t('chat.roles.coder.promptPrefix', {}, langOverride),
      recommendedKeywords: ['claude-3-7-sonnet', 'claude-3-5-sonnet', 'sonnet', 'coder', 'deepseek-v3', 'gpt-4o', 'qwen', 'codex']
    },
    {
      id: 'reviewer',
      name: t('chat.roles.reviewer.name', {}, langOverride),
      badge: t('chat.roles.reviewer.badge', {}, langOverride),
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
      description: t('chat.roles.reviewer.description', {}, langOverride),
      promptPrefix: (customForLang.reviewer && customForLang.reviewer.trim())
        ? customForLang.reviewer.trim()
        : t('chat.roles.reviewer.promptPrefix', {}, langOverride),
      recommendedKeywords: ['deepseek-r1', 'claude-3-7-sonnet', 'sonnet-4-6', 'sonnet-4-5', 'gpt-4o', 'opus']
    },
    {
      id: 'security',
      name: t('chat.roles.security.name', {}, langOverride),
      badge: t('chat.roles.security.badge', {}, langOverride),
      color: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
      description: t('chat.roles.security.description', {}, langOverride),
      promptPrefix: (customForLang.security && customForLang.security.trim())
        ? customForLang.security.trim()
        : t('chat.roles.security.promptPrefix', {}, langOverride),
      recommendedKeywords: ['opus', 'claude-opus', 'r1', 'reasoner', 'gpt-5', 'sonnet', 'gpt-4o']
    },
    {
      id: 'tester',
      name: t('chat.roles.tester.name', {}, langOverride),
      badge: t('chat.roles.tester.badge', {}, langOverride),
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
      description: t('chat.roles.tester.description', {}, langOverride),
      promptPrefix: (customForLang.tester && customForLang.tester.trim())
        ? customForLang.tester.trim()
        : t('chat.roles.tester.promptPrefix', {}, langOverride),
      recommendedKeywords: ['claude-3-5-sonnet', 'sonnet', 'coder', 'deepseek-v3', 'gpt-4o-mini', 'flash']
    }
  ];
}

export const CODING_ROLES = getCodingRoles();

export const DEFAULT_PROVIDERS = [
  {
    id: 'kie',
    name: 'Kie.ai',
    endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
    imgEndpoint: 'https://api.kie.ai/api/v1/jobs/createTask',
    apiKey: '',
    defaultModel: 'gpt-5-2',
    defaultImgModel: '4o-image-api',
    type: 'kie',
    capabilities: ['chat', 'image', 'audio', 'video', 'music'],
    customPrompt: ''
  },
  {
    id: 'groq',
    name: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultImgModel: '',
    type: 'groq',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'requesty',
    name: 'Requesty Router',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
    apiKey: '',
    defaultModel: 'openai/gpt-6.1-terra',
    defaultImgModel: '4o-image-api',
    type: 'requesty',
    capabilities: ['chat', 'image'],
    customPrompt: ''
  },
  {
    id: 'ollama',
    name: 'Ollama (Lokal)',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'llama3.3',
    defaultImgModel: '',
    type: 'ollama',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (Lokal)',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'local-model',
    defaultImgModel: '',
    type: 'lmstudio',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'gemini',
    name: 'Google Gemini (AI Studio)',
    endpoint: 'https://generativelanguage.googleapis.com',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'gemini-3.8-flash',
    defaultImgModel: 'imagen-3.0-generate-002',
    type: 'gemini',
    capabilities: ['chat', 'audio', 'image', 'video'],
    customPrompt: ''
  },
  {
    id: 'openai',
    name: 'OpenAI Direct',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    imgEndpoint: 'https://api.openai.com/v1/images/generations',
    apiKey: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: 'dall-e-3',
    type: 'openai',
    capabilities: ['chat', 'image'],
    customPrompt: ''
  },
  {
    id: 'deepseek',
    name: 'DeepSeek Direct',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'deepseek-chat',
    defaultImgModel: '',
    type: 'deepseek',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    defaultImgModel: '',
    type: 'custom',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'llmsrelay',
    name: 'LLMsRelay',
    endpoint: 'https://api.llmsrelay.com/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'claude-sonnet-5',
    defaultImgModel: '',
    type: 'llmsrelay',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM (build.nvidia.com)',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    defaultImgModel: '',
    type: 'nvidia',
    capabilities: ['chat', 'embeddings'],
    customPrompt: ''
  },
  {
    id: 'mwapi',
    name: 'MWAPI',
    endpoint: 'https://api.mwapi.dev/v1/messages',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'claude-3-7-sonnet',
    defaultImgModel: '',
    type: 'mwapi',
    capabilities: ['chat'],
    customPrompt: ''
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    endpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
    imgEndpoint: '',
    apiKey: '',
    defaultModel: 'eleven_multilingual_v2',
    defaultImgModel: '',
    type: 'elevenlabs',
    capabilities: ['audio'],
    customPrompt: ''
  }
];

export const PROVIDER_TEMPLATES = DEFAULT_PROVIDERS;

export function AppProvider({ children }) {
  const { language } = useTranslation();

  // App Mode & View
  const [appMode, setAppMode] = useState('code'); // 'code' | 'images'
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'chat' | 'code'
  const [permissions, setPermissions] = useState('rw'); // 'rw' | 'ro'

  // Files & File System
  const [rootHandle, setRootHandle] = useState(null);
  const [pendingStoredHandle, setPendingStoredHandle] = useState(null);
  const [projectName, setProjectName] = useState('Byokspace Project');
  const [fileTree, setFileTree] = useState([]);
  const [openFiles, setOpenFiles] = useState([]); // [{ name, path, content, savedContent, handle, dirty, projectId, projectName }]
  const [activeFilePath, setActiveFilePath] = useState(null);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const editorViewRef = useRef(null);

  // Multi-Project Workspace Support
  // Array<{ id: string, name: string, handle: FileSystemDirectoryHandle, fileTree: Array, pending: boolean }>
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);

  // Multi-Endpoint & Providers Architecture (Kie.ai + Custom Endpoints)
  const [endpoints, setEndpoints] = useState(() => {
    try {
      const savedV3 = localStorage.getItem('vibe_endpoints_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        if (Array.isArray(parsed)) {
          const sanitized = parsed.filter(item => item && typeof item === 'object' && item.id);
          // Check if this was just the 8 default mock providers with empty keys that were auto-saved
          const isOnlyUnconfiguredDefaults = sanitized.length === DEFAULT_PROVIDERS.length &&
            sanitized.every(item => DEFAULT_PROVIDERS.some(dp => dp.id === item.id) && !item.apiKey);
          if (isOnlyUnconfiguredDefaults) {
            try {
              localStorage.setItem('vibe_endpoints_v3', JSON.stringify([]));
              localStorage.removeItem('vibe_configured_profiles');
            } catch {}
            return [];
          }
          const upgraded = sanitized.map(item => {
            const isKie = item.id === 'kie' || item.type === 'kie' || (item.endpoint || '').includes('kie.ai');
            if (isKie) {
              const caps = Array.isArray(item.capabilities) ? [...item.capabilities] : ['chat', 'image'];
              let modified = false;
              if (!caps.includes('audio')) { caps.push('audio'); modified = true; }
              if (!caps.includes('video')) { caps.push('video'); modified = true; }
              if (!caps.includes('music')) { caps.push('music'); modified = true; }
              if (modified) return { ...item, capabilities: caps };
            }
            return item;
          });
          return upgraded;
        }
      }
    } catch {}

    return [];
  });

  // Primary Endpoint (used for Model 1 & Single Mode)
  const [primaryEndpointId, setPrimaryEndpointIdState] = useState(() => {
    const saved = localStorage.getItem('vibe_primary_endpoint_id');
    if (saved && saved !== 'kie_default') return saved;
    return '';
  });

  // Secondary Endpoint (used for Model 2 / Duo & Simultan Parallel)
  const [secondaryEndpointId, setSecondaryEndpointIdState] = useState(() => {
    const saved = localStorage.getItem('vibe_secondary_endpoint_id');
    if (saved && saved !== 'custom_default') return saved;
    return '';
  });

  // Image Studio Endpoint (used for image generation independently)
  const [imageEndpointId, setImageEndpointIdState] = useState(() => {
    return localStorage.getItem('vibe_image_endpoint_id') || '';
  });

  // Voice Studio Endpoint (used for TTS, STT & Voice Cloning independently)
  const [voiceEndpointId, setVoiceEndpointIdState] = useState(() => {
    const saved = localStorage.getItem('vibe_voice_endpoint_id');
    if (saved) return saved;
    try {
      const savedV3 = localStorage.getItem('vibe_endpoints_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        const match = Array.isArray(parsed) && parsed.find(e => e && e.apiKey && (
          e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai') ||
          e.id === 'elevenlabs' || (Array.isArray(e.capabilities) && e.capabilities.includes('audio')) ||
          e.id === 'openai' || e.id === 'groq'
        ));
        if (match) return match.id;
      }
    } catch {}
    return '';
  });

  // Video Studio Endpoint (used for Text-to-Video & Image-to-Video independently)
  const [videoEndpointId, setVideoEndpointIdState] = useState(() => {
    const saved = localStorage.getItem('vibe_video_endpoint_id');
    if (saved) return saved;
    try {
      const savedV3 = localStorage.getItem('vibe_endpoints_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        const match = Array.isArray(parsed) && parsed.find(e => e && e.apiKey && (
          e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai') ||
          (Array.isArray(e.capabilities) && e.capabilities.includes('video'))
        ));
        if (match) return match.id;
      }
    } catch {}
    return '';
  });

  // Music Studio Endpoint (used for Songs, Tracks & SFX independently)
  const [musicEndpointId, setMusicEndpointIdState] = useState(() => {
    const saved = localStorage.getItem('vibe_music_endpoint_id');
    if (saved) return saved;
    try {
      const savedV3 = localStorage.getItem('vibe_endpoints_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        const match = Array.isArray(parsed) && parsed.find(e => e && e.apiKey && (
          e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai') ||
          (Array.isArray(e.capabilities) && e.capabilities.includes('music'))
        ));
        if (match) return match.id;
      }
    } catch {}
    return '';
  });

  // Partner Chat Endpoint (used for AI Partner chat)
  const [partnerEndpointId, setPartnerEndpointId] = useState(() => {
    return localStorage.getItem('vibe_partner_endpoint_id') || 'kie';
  });

  const updatePartnerEndpointId = (epId) => {
    setPartnerEndpointId(epId);
    try { localStorage.setItem('vibe_partner_endpoint_id', epId); } catch {}
  };

  const setPrimaryEndpointId = (id) => {
    setPrimaryEndpointIdState(id);
    try { localStorage.setItem('vibe_primary_endpoint_id', id || ''); } catch {}
    if (id) {
      setTimeout(() => {
        syncProviderModels(id).catch(() => {});
      }, 50);
    }
  };

  const setSecondaryEndpointId = (id) => {
    setSecondaryEndpointIdState(id);
    try { localStorage.setItem('vibe_secondary_endpoint_id', id || ''); } catch {}
  };

  const setImageEndpointId = (id) => {
    setImageEndpointIdState(id);
    try { localStorage.setItem('vibe_image_endpoint_id', id || ''); } catch {}
  };

  const setVoiceEndpointId = (id) => {
    setVoiceEndpointIdState(id);
    try { localStorage.setItem('vibe_voice_endpoint_id', id || ''); } catch {}
  };

  const setVideoEndpointId = (id) => {
    setVideoEndpointIdState(id);
    try { localStorage.setItem('vibe_video_endpoint_id', id || ''); } catch {}
  };

  const setMusicEndpointId = (id) => {
    setMusicEndpointIdState(id);
    try { localStorage.setItem('vibe_music_endpoint_id', id || ''); } catch {}
  };

  const addEndpoint = (newEp, options = {}) => {
    setEndpoints(prev => {
      const next = [...prev, newEp];
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    // Auto-assign roles if first endpoint added
    if (!primaryEndpointId) setPrimaryEndpointId(newEp.id);
    if (!secondaryEndpointId) setSecondaryEndpointId(newEp.id);
    if (!imageEndpointId && Array.isArray(newEp.capabilities) && newEp.capabilities.includes('image')) {
      setImageEndpointId(newEp.id);
    }
    if (!voiceEndpointId && (newEp.id === 'elevenlabs' || (Array.isArray(newEp.capabilities) && newEp.capabilities.includes('audio')) || newEp.id === 'openai' || newEp.id === 'groq')) {
      setVoiceEndpointId(newEp.id);
    }
    if (!videoEndpointId && (Array.isArray(newEp.capabilities) && newEp.capabilities.includes('video'))) {
      setVideoEndpointId(newEp.id);
    }
    if (!musicEndpointId && (Array.isArray(newEp.capabilities) && newEp.capabilities.includes('music'))) {
      setMusicEndpointId(newEp.id);
    }

    // 1. Vollautomatischer Autoscan im Hintergrund
    if (!options?.skipAutoSync) {
      setTimeout(() => {
        if (typeof syncProviderModels === 'function') {
          syncProviderModels(newEp.id, {
            endpoint: newEp.endpoint,
            apiKey: newEp.apiKey,
            type: newEp.type,
            customModels: newEp.customModels || []
          });
        }
      }, 150);
    }
  };

  const updateEndpoint = (id, updatedEp, options = {}) => {
    setEndpoints(prev => {
      const next = prev.map(e => e.id === id ? { ...e, ...updatedEp } : e);
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    // 1. Vollautomatischer Autoscan bei Profiländerungen
    if (!options?.skipAutoSync) {
      setTimeout(() => {
        if (typeof syncProviderModels === 'function') {
          const fullEp = (endpoints || []).find(e => e.id === id) || updatedEp;
          syncProviderModels(id, {
            endpoint: updatedEp.endpoint || fullEp?.endpoint,
            apiKey: updatedEp.apiKey || fullEp?.apiKey,
            type: updatedEp.type || fullEp?.type,
            customModels: updatedEp.customModels || fullEp?.customModels || []
          });
        }
      }, 150);
    }
  };

  const deleteEndpoint = (id) => {
    setEndpoints(prev => {
      const next = prev.filter(e => e.id !== id);
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      
      const fallbackId = next[0]?.id || '';
      if (primaryEndpointId === id) setPrimaryEndpointId(fallbackId);
      if (secondaryEndpointId === id) setSecondaryEndpointId(fallbackId);
      if (imageEndpointId === id) {
        const imgFallback = next.find(e => Array.isArray(e.capabilities) && e.capabilities.includes('image'))?.id || fallbackId;
        setImageEndpointId(imgFallback);
      }
      if (voiceEndpointId === id) {
        const voiceFallback = next.find(e => (Array.isArray(e.capabilities) && e.capabilities.includes('audio')) || e.id === 'elevenlabs' || e.id === 'openai' || e.id === 'groq')?.id || fallbackId;
        setVoiceEndpointId(voiceFallback);
      }
      if (videoEndpointId === id) {
        const videoFallback = next.find(e => (Array.isArray(e.capabilities) && e.capabilities.includes('video')) || e.id === 'kie')?.id || fallbackId;
        setVideoEndpointId(videoFallback);
      }
      if (musicEndpointId === id) {
        const musicFallback = next.find(e => (Array.isArray(e.capabilities) && e.capabilities.includes('music')) || e.id === 'kie')?.id || fallbackId;
        setMusicEndpointId(musicFallback);
      }
      if (partnerEndpointId === id) {
        updatePartnerEndpointId(fallbackId);
      }

      return next;
    });
  };

  // Backward compatibility alias
  const providers = endpoints;
  const setProviders = setEndpoints;
  const activeProviderId = primaryEndpointId;
  const setActiveProviderId = setPrimaryEndpointId;

  // Multi-Model Coding & Roles State: 'single' | 'dual' | 'parallel'
  const [codingMode, setCodingMode] = useState(() => {
    return localStorage.getItem('vibe_coding_mode') || 'dual';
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

  // Partner Model (used for AI Partner chat)
  const [partnerModel, setPartnerModel] = useState(() => {
    return localStorage.getItem('vibe_partner_model') || 'gpt-5-2';
  });

  const updatePartnerModel = (m) => {
    setPartnerModel(m);
    try { localStorage.setItem('vibe_partner_model', m); } catch {}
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
      sysPrompt: localStorage.getItem('vibe_sysprompt') || t('chat.appContext.defaultSysPrompt'),
      partnerMasterPrompts: (() => {
        try {
          const raw = localStorage.getItem('vibe_partner_master_prompts');
          return raw ? JSON.parse(raw) : {};
        } catch {
          return {};
        }
      })(),
      coderRolePrompts: (() => {
        try {
          const raw = localStorage.getItem('vibe_coder_role_prompts');
          return raw ? JSON.parse(raw) : {};
        } catch {
          return {};
        }
      })()
    };
  });

  const localizedCodingRoles = useMemo(
    () => getCodingRoles(language, settings?.coderRolePrompts),
    [language, settings?.coderRolePrompts]
  );

  // Helper to resolve full effective endpoint configuration for any endpoint ID or slot
  const getEffectiveEndpointConfig = useCallback((endpointId = null) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const targetId = endpointId || primaryEndpointId || 'kie';
    const ep = list.find(e => e && e.id === targetId) || list.find(e => e && e.id === 'kie') || list[0] || DEFAULT_PROVIDERS[0];
    
    // Resolve key from endpoint itself or settings.keys map
    let key = (ep?.apiKey || '').trim();
    if (!key) {
      const epUrl = (ep?.endpoint || '').toLowerCase();
      const epType = ep?.type || '';
      const epId = ep?.id || '';
      if (epType === 'kie' || epId === 'kie' || epUrl.includes('kie.ai')) {
        key = settings?.keys?.kie || settings?.apiKey || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_kie') : '') || '';
      } else if (epType === 'requesty' || epId === 'requesty' || epUrl.includes('requesty')) {
        key = settings?.keys?.requesty || settings?.keys?.custom || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_requesty') : '') || '';
      } else if (epType === 'openai' || epUrl.includes('openai.com')) {
        key = settings?.keys?.openai || settings?.keys?.custom || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_openai') : '') || '';
      } else if (epType === 'anthropic' || epUrl.includes('anthropic.com')) {
        key = settings?.keys?.anthropic || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_anthropic') : '') || '';
      } else if (epType === 'deepseek' || epUrl.includes('deepseek.com')) {
        key = settings?.keys?.deepseek || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_deepseek') : '') || '';
      } else if (epType === 'groq' || epUrl.includes('groq.com')) {
        key = settings?.keys?.groq || (typeof window !== 'undefined' ? (localStorage.getItem('vibe_key_groq') || localStorage.getItem('vibe_key_custom')) : '') || '';
      } else {
        key = settings?.keys?.custom || settings?.apiKey || (typeof window !== 'undefined' ? localStorage.getItem('vibe_key_custom') : '') || '';
      }
    }

    return {
      id: ep?.id || 'kie',
      name: ep?.name || 'Kie.ai',
      endpoint: ep?.endpoint || settings?.endpoint || 'https://api.kie.ai/openai/v1/chat/completions',
      imgEndpoint: ep?.imgEndpoint || settings?.imgEndpoint || 'https://api.kie.ai/api/v1/jobs/createTask',
      apiKey: (key || '').trim(),
      type: ep?.type || 'custom',
      defaultModel: ep?.defaultModel || 'gpt-5-2',
      defaultImgModel: ep?.defaultImgModel || '4o-image-api',
      capabilities: Array.isArray(ep?.capabilities) && ep.capabilities.length > 0 ? ep.capabilities : ['chat'],
      customPrompt: typeof ep?.customPrompt === 'string' ? ep.customPrompt : '',
      corsMode: settings?.corsMode || 'auto'
    };
  }, [endpoints, primaryEndpointId, settings]);

  const getEffectiveApiKey = (type = 'chat', targetEndpointId = null) => {
    if (type === 'image') {
      const imgEp = getEffectiveEndpointConfig(imageEndpointId);
      if (imgEp.apiKey) return imgEp.apiKey;
      if (settings.keys?.image && settings.keys.image.trim()) {
        return settings.keys.image.trim();
      }
    }
    const epConfig = getEffectiveEndpointConfig(targetEndpointId || primaryEndpointId);
    if (epConfig.apiKey) return epConfig.apiKey;
    const isCustom = epConfig.endpoint && !epConfig.endpoint.includes('kie.ai');
    if (isCustom) {
      if (settings.keys?.custom && settings.keys.custom.trim()) return settings.keys.custom.trim();
      if (settings.keys?.requesty && epConfig.endpoint.includes('requesty') && settings.keys.requesty.trim()) return settings.keys.requesty.trim();
      if (settings.apiKey && settings.apiKey.trim()) return settings.apiKey.trim();
      const localCustom = typeof window !== 'undefined' ? (localStorage.getItem('vibe_key_custom') || localStorage.getItem('vibe_apikey')) : '';
      if (localCustom && localCustom.trim()) return localCustom.trim();
    }
    const rawKey = settings.keys?.kie || settings.apiKey || (typeof window !== 'undefined' ? (localStorage.getItem('vibe_key_kie') || localStorage.getItem('vibe_apikey')) : '') || '';
    return typeof rawKey === 'string' ? rawKey.trim() : '';
  };

  const getEffectiveImageEndpoint = () => {
    const imgEp = getEffectiveEndpointConfig(imageEndpointId);
    if (imgEp?.imgEndpoint && imgEp.imgEndpoint.trim()) {
      return imgEp.imgEndpoint.trim();
    }
    if (settings?.imgEndpoint && settings.imgEndpoint.trim()) {
      return settings.imgEndpoint.trim();
    }
    return 'https://api.kie.ai/api/v1/jobs/createTask';
  };

  const getEffectiveVoiceEndpoint = () => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    if (voiceEndpointId) {
      const ep = list.find(e => e.id === voiceEndpointId);
      if (ep && (ep.apiKey || ep.endpoint)) return ep;
    }
    // Auto-detect audio capable endpoint: check Kie.ai first if apiKey exists!
    const kieEp = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (kieEp) return kieEp;
    const elevenEp = list.find(e => e.apiKey && (e.id === 'elevenlabs' || (e.endpoint || '').includes('elevenlabs.io')));
    if (elevenEp) return elevenEp;
    const audioEp = list.find(e => e.apiKey && (Array.isArray(e.capabilities) && e.capabilities.includes('audio')));
    if (audioEp) return audioEp;
    const openaiEp = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (openaiEp) return openaiEp;
    const groqEp = list.find(e => e.apiKey && (e.id === 'groq' || (e.endpoint || '').includes('groq.com')));
    if (groqEp) return groqEp;
    // Any endpoint with apiKey as fallback
    const anyKeyEp = list.find(e => e.apiKey);
    if (anyKeyEp) return anyKeyEp;
    return getEffectiveEndpointConfig(voiceEndpointId || primaryEndpointId);
  };

  const getEffectiveVideoEndpoint = () => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    if (videoEndpointId) {
      const ep = list.find(e => e.id === videoEndpointId);
      if (ep && (ep.apiKey || ep.endpoint)) return ep;
    }
    const kieEp = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (kieEp) return kieEp;
    const vidEp = list.find(e => e.apiKey && (Array.isArray(e.capabilities) && e.capabilities.includes('video')));
    if (vidEp) return vidEp;
    const openaiEp = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (openaiEp) return openaiEp;
    const anyKeyEp = list.find(e => e.apiKey);
    if (anyKeyEp) return anyKeyEp;
    return getEffectiveEndpointConfig(videoEndpointId || primaryEndpointId);
  };

  const getEffectiveMusicEndpoint = () => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    if (musicEndpointId) {
      const ep = list.find(e => e.id === musicEndpointId);
      if (ep && (ep.apiKey || ep.endpoint)) return ep;
    }
    const kieEp = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (kieEp) return kieEp;
    const musEp = list.find(e => e.apiKey && (Array.isArray(e.capabilities) && e.capabilities.includes('music')));
    if (musEp) return musEp;
    const anyKeyEp = list.find(e => e.apiKey);
    if (anyKeyEp) return anyKeyEp;
    return getEffectiveEndpointConfig(musicEndpointId || primaryEndpointId);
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
        ],
        voiceModels: [
          { id: 'elevenlabs/text-to-speech-multilingual-v2', label: 'ElevenLabs Multilingual v2 (Kie.ai)', lab: 'elevenlabs' },
          { id: 'elevenlabs/text-to-speech-turbo-2-5', label: 'ElevenLabs Turbo 2.5 (Kie.ai)', lab: 'elevenlabs' },
          { id: 'elevenlabs/text-to-dialogue-v3', label: 'ElevenLabs Eleven V3 Dialogue (Kie.ai)', lab: 'elevenlabs' },
          { id: 'google/gemini-3-1-flash-tts', label: 'Google Gemini 3.1 Flash TTS (Kie.ai)', lab: 'google' },
          { id: 'tts-1', label: 'OpenAI tts-1 (Kie.ai Schnell)', lab: 'openai' },
          { id: 'tts-1-hd', label: 'OpenAI tts-1-hd (Kie.ai High Definition)', lab: 'openai' },
          { id: 'whisper-1', label: 'Whisper-1 STT (Kie.ai)', lab: 'openai' },
          { id: 'nvidia/nemotron-3-5-transcribe', label: 'NVIDIA Nemotron 3.5 Transcribe (Kie.ai)', lab: 'nvidia' }
        ],
        videoModels: [
          { id: 'kling-3.0/video', label: 'Kling 3.0 Video (Kie.ai)', lab: 'kie' },
          { id: 'wan/3-0-video-prime', label: 'Wan 3.0 Video Prime (Kie.ai)', lab: 'kie' },
          { id: 'hailuo/02-text-to-video-standard', label: 'Hailuo 02 MiniMax Video (Kie.ai)', lab: 'kie' },
          { id: 'bytedance/seedance-2-5-flash', label: 'ByteDance Seedance 2.5 Flash (Kie.ai)', lab: 'kie' },
          { id: 'kling-2.6/image-to-video', label: 'Kling 2.6 Image-to-Video (Kie.ai)', lab: 'kie' },
          { id: 'kling/v2-1-pro', label: 'Kling 2.1 Pro Image-to-Video (kling/v2-1-pro)', lab: 'kie' },
          { id: 'hailuo/02-image-to-video-standard', label: 'Hailuo 02 Image-to-Video (Kie.ai)', lab: 'kie' },
          { id: 'wan/2-6-flash-image-to-video', label: 'Wan 2.6 Flash Image-to-Video (Kie.ai)', lab: 'kie' }
        ],
        musicModels: [
          { id: 'suno-v3.5', label: 'Suno v3.5 (Kie.ai Music & Songs)', lab: 'kie' },
          { id: 'suno-v4', label: 'Suno v4 (Kie.ai Music Pro)', lab: 'kie' },
          { id: 'musicgen-large', label: 'MusicGen Large (Kie.ai)', lab: 'kie' }
        ]
      }
    };
  });

  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsSyncError, setModelsSyncError] = useState(null);

  const getProviderName = (endpoint = '') => {
    const ep = (endpoint || settings?.endpoint || '').toLowerCase();
    if (ep.includes('kie.ai')) return 'kie';
    if (ep.includes('groq.com')) return 'groq';
    if (ep.includes('requesty.ai')) return 'requesty';
    if (ep.includes('openrouter.ai')) return 'openrouter';
    if (ep.includes('openai.com')) return 'openai';
    if (ep.includes('deepseek.com')) return 'deepseek';
    if (ep.includes('11434')) return 'ollama';
    return 'custom';
  };

  const activeProvider = getProviderName(settings?.endpoint) || 'kie';

  // Universal Daily Pricing Cache & Synchronizer
  const [dailyPricingCache, setDailyPricingCache] = useState(() => getDailyPricingCache());
  const [isSyncingDailyPrices, setIsSyncingDailyPrices] = useState(false);

  const syncDailyPrices = useCallback(async (force = false) => {
    setIsSyncingDailyPrices(true);
    try {
      const res = await syncAllConnectedProviders(endpoints, settings, { force, corsMode: settings.corsMode });
      if (res?.cache) {
        setDailyPricingCache({ ...res.cache });
      }
      return res;
    } catch (err) {
      console.warn('[AppContext] Daily price sync error:', err);
    } finally {
      setIsSyncingDailyPrices(false);
    }
  }, [endpoints, settings]);

  const attachDailyPricing = useCallback((modelsList, providerId) => {
    if (!Array.isArray(modelsList)) return [];
    return modelsList.map(m => {
      if (m && !m.pricing) {
        const daily = getDailyPriceForModel(m.id, providerId);
        if (daily) {
          return {
            ...m,
            price: daily.summary || undefined,
            pricing: daily
          };
        }
      }
      return m;
    });
  }, [dailyPricingCache]);

  // Zero Data Retention (ZDR) Filter state & persistence
  const [zeroRetentionOnly, setZeroRetentionOnly] = useState(() => {
    try {
      return localStorage.getItem('vibe_zero_retention_only') === 'true';
    } catch {
      return false;
    }
  });

  const toggleZeroRetentionOnly = useCallback((val) => {
    setZeroRetentionOnly(prev => {
      const next = typeof val === 'boolean' ? val : !prev;
      try {
        localStorage.setItem('vibe_zero_retention_only', String(next));
      } catch {}
      return next;
    });
  }, []);

  // Free-only model filter (shown only when the API provides pricing data)
  const [freeModelsOnly, setFreeModelsOnly] = useState(() => {
    try {
      return localStorage.getItem('vibe_free_models_only') === 'true';
    } catch {
      return false;
    }
  });

  const toggleFreeModelsOnly = useCallback((val) => {
    setFreeModelsOnly(prev => {
      const next = typeof val === 'boolean' ? val : !prev;
      try {
        localStorage.setItem('vibe_free_models_only', String(next));
      } catch {}
      return next;
    });
  }, []);

  // Retrieve available chat models for any endpoint ID
  const getEndpointChatModels = useCallback((endpointId, options = {}) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const ep = list.find(e => e && e.id === endpointId) || list[0] || DEFAULT_PROVIDERS[0];
    
    // If endpoint is not connected, do not display models
    if (!isEndpointConnected(ep, settings)) {
      return [];
    }

    const epType = ep?.type || (ep?.endpoint?.includes('kie.ai') ? 'kie' : (ep?.endpoint?.includes('requesty') ? 'requesty' : 'custom'));

    let models = [];
    if (epType === 'kie' || ep?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache['kie']?.chatModels || [
        { id: 'gpt-5-2', label: 'GPT-5.2 (Kie.ai Universal)', lab: 'openai' },
        { id: 'gpt-4o', label: 'GPT-4o (Kie.ai Direct)', lab: 'openai' },
        { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Kie.ai)', lab: 'anthropic' },
        { id: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Kie.ai)', lab: 'anthropic' },
        { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro (Kie.ai)', lab: 'google' },
        { id: 'deepseek-r1', label: 'DeepSeek R1 (Kie.ai Reasoner)', lab: 'deepseek' },
        { id: 'deepseek-v3', label: 'DeepSeek V3 (Kie.ai Chat)', lab: 'deepseek' },
        { id: 'grok-3', label: 'Grok 3 (Kie.ai xAI)', lab: 'xai' }
      ];
    } else {
      const cached = providerModelsCache[ep?.id]?.chatModels || providerModelsCache[epType]?.chatModels || providerModelsCache['custom']?.chatModels;
      if (cached && cached.length > 0) {
        models = cached;
      } else if (epType === 'ollama' || ep?.endpoint?.includes('11434')) {
        models = [
          { id: 'llama3.3', label: 'Llama 3.3 (Ollama)', zeroRetention: true },
          { id: 'qwen2.5-coder:32b', label: 'Qwen 2.5 Coder 32B (Ollama)', zeroRetention: true },
          { id: 'qwen2.5-coder:7b', label: 'Qwen 2.5 Coder 7B (Ollama)', zeroRetention: true },
          { id: 'deepseek-r1:14b', label: 'DeepSeek R1 14B (Ollama)', zeroRetention: true },
          { id: 'mistral', label: 'Mistral (Ollama)', zeroRetention: true },
          { id: 'codellama', label: 'CodeLlama (Ollama)', zeroRetention: true }
        ];
      } else if (epType === 'lmstudio' || ep?.endpoint?.includes('1234')) {
        models = [
          { id: 'local-model', label: 'Geladenes Modell (LM Studio)', zeroRetention: true },
          { id: 'qwen2.5-coder', label: 'Qwen 2.5 Coder', zeroRetention: true },
          { id: 'llama-3.3-70b-instruct', label: 'Llama 3.3 70B', zeroRetention: true },
          { id: 'deepseek-r1-distill-qwen-14b', label: 'DeepSeek R1 Distill 14B', zeroRetention: true }
        ];
      } else if (epType === 'openai' || ep?.endpoint?.includes('openai.com')) {
        models = [
          { id: 'gpt-4o', label: 'GPT-4o (OpenAI)' },
          { id: 'gpt-4o-mini', label: 'GPT-4o Mini (OpenAI)' },
          { id: 'o1', label: 'o1 (OpenAI Reasoner)' },
          { id: 'o1-mini', label: 'o1-mini (OpenAI)' },
          { id: 'chatgpt-4o-latest', label: 'ChatGPT 4o Latest' }
        ];
      } else if (epType === 'groq' || ep?.endpoint?.includes('groq.com')) {
        models = [
          { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (Groq)' },
          { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Groq)' },
          { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B (Groq)' },
          { id: 'gemma2-9b-it', label: 'Gemma 2 9B IT (Groq)' },
          { id: 'deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 Distill 70B (Groq)' }
        ];
      } else if (epType === 'deepseek' || ep?.endpoint?.includes('deepseek.com')) {
        models = [
          { id: 'deepseek-chat', label: 'DeepSeek V3 (Chat)' },
          { id: 'deepseek-reasoner', label: 'DeepSeek R1 (Reasoner)' }
        ];
      } else {
        models = [
          { id: ep?.defaultModel || 'openai/gpt-6.1-terra', label: ep?.defaultModel || 'Default Model' },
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
      }
    }

    // Ensure every model has the zeroRetention property populated
    models = models.map(m => {
      const isZdr = isZeroRetentionModel(m, ep);
      return m.zeroRetention !== undefined ? m : { ...m, zeroRetention: isZdr };
    });

    const disabled = Array.isArray(ep?.disabledModels) ? ep.disabledModels : [];
    if (disabled.length > 0) {
      models = models.filter(m => !disabled.includes(m.id));
    }

    const shouldFilterZdr = options?.zeroRetentionOnly ?? zeroRetentionOnly;
    const finalChatList = shouldFilterZdr ? models.filter(m => m.zeroRetention) : models;
    return attachDailyPricing(finalChatList, epType || ep?.id);
  }, [endpoints, providerModelsCache, settings, zeroRetentionOnly, attachDailyPricing]);

  // Primary Models (for Model 1 & Single Mode)
  const primaryChatModels = useMemo(() => {
    let list = getEndpointChatModels(primaryEndpointId);
    if (list.length === 0) return [];
    if (primaryModel && !list.some(m => m.id === primaryModel)) {
      if (!zeroRetentionOnly || isZeroRetentionModel({ id: primaryModel }, primaryEndpointId)) {
        list = [{ id: primaryModel, label: primaryModel, zeroRetention: isZeroRetentionModel({ id: primaryModel }, primaryEndpointId) }, ...list];
      }
    }
    return list;
  }, [getEndpointChatModels, primaryEndpointId, primaryModel, zeroRetentionOnly]);

  // Secondary Models (for Model 2 in Duo & Simultan Parallel Mode)
  const secondaryChatModels = useMemo(() => {
    let list = getEndpointChatModels(secondaryEndpointId);
    if (list.length === 0) return [];
    if (secondaryModel && !list.some(m => m.id === secondaryModel)) {
      if (!zeroRetentionOnly || isZeroRetentionModel({ id: secondaryModel }, secondaryEndpointId)) {
        list = [{ id: secondaryModel, label: secondaryModel, zeroRetention: isZeroRetentionModel({ id: secondaryModel }, secondaryEndpointId) }, ...list];
      }
    }
    return list;
  }, [getEndpointChatModels, secondaryEndpointId, secondaryModel, zeroRetentionOnly]);

  // Auto-switch models if current selection does not satisfy zeroRetentionOnly
  useEffect(() => {
    if (!zeroRetentionOnly) return;

    // 1. Primary Model
    const validPrimary = getEndpointChatModels(primaryEndpointId, { zeroRetentionOnly: true });
    if (validPrimary.length > 0 && !validPrimary.some(m => m.id === primaryModel)) {
      setPrimaryModel(validPrimary[0].id);
      try { localStorage.setItem('vibe_primary_model', validPrimary[0].id); } catch {}
    }

    // 2. Secondary Model
    const validSecondary = getEndpointChatModels(secondaryEndpointId, { zeroRetentionOnly: true });
    if (validSecondary.length > 0 && !validSecondary.some(m => m.id === secondaryModel)) {
      setSecondaryModel(validSecondary[0].id);
      try { localStorage.setItem('vibe_secondary_model', validSecondary[0].id); } catch {}
    }

    // 3. Partner Model
    const validPartner = getEndpointChatModels(partnerEndpointId || primaryEndpointId, { zeroRetentionOnly: true });
    if (validPartner.length > 0 && !validPartner.some(m => m.id === partnerModel)) {
      setPartnerModel(validPartner[0].id);
      try { localStorage.setItem('vibe_partner_model', validPartner[0].id); } catch {}
    }
  }, [zeroRetentionOnly, primaryEndpointId, secondaryEndpointId, partnerEndpointId, getEndpointChatModels, primaryModel, secondaryModel, partnerModel]);

  // Backward compatible alias
  const activeChatModels = primaryChatModels;

  const activeImageModels = useMemo(() => {
    const imgEp = getEffectiveEndpointConfig(imageEndpointId);
    if (!isEndpointConnected(imgEp, settings)) {
      return [];
    }
    const pType = imgEp?.type || (imgEp?.endpoint?.includes('kie.ai') ? 'kie' : 'custom');

    let models = [];
    if (pType === 'kie' || imgEp?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache?.['kie']?.imageModels || [
        { id: '4o-image-api', label: '4o Image API (Kie.ai)' },
        { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)' },
        { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)' },
        { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)' },
        { id: 'seedream', label: 'Seedream (Kie.ai)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)' }
      ];
    } else {
      const cached = providerModelsCache?.[imgEp?.id]?.imageModels || providerModelsCache?.[pType]?.imageModels || providerModelsCache?.['custom']?.imageModels;
      models = cached && cached.length > 0 ? cached : [
        { id: '4o-image-api', label: '4o Image API' },
        { id: 'dall-e-3', label: 'DALL-E 3 (OpenAI)' },
        { id: 'azure/openai/gpt-image-1', label: 'GPT Image (Requesty)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell' }
      ];
    }

    const disabled = Array.isArray(imgEp?.disabledModels) ? imgEp.disabledModels : [];
    const finalImg = (disabled.length > 0 && models.filter(m => !disabled.includes(m.id)).length > 0)
      ? models.filter(m => !disabled.includes(m.id))
      : models;
    return attachDailyPricing(finalImg, pType || imgEp?.id);
  }, [imageEndpointId, getEffectiveEndpointConfig, providerModelsCache, attachDailyPricing]);

  const getEndpointImageModels = useCallback((endpointId) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const targetId = endpointId || imageEndpointId || primaryEndpointId;
    const ep = list.find(e => e && e.id === targetId) || list.find(e => e && Array.isArray(e.capabilities) && e.capabilities.includes('image')) || list[0] || DEFAULT_PROVIDERS[0];
    
    if (!isEndpointConnected(ep, settings)) {
      return [];
    }

    const epType = ep?.type || (ep?.endpoint?.includes('kie.ai') ? 'kie' : 'custom');

    let models = [];
    if (epType === 'kie' || ep?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache?.['kie']?.imageModels || [
        { id: '4o-image-api', label: '4o Image API (Kie.ai)' },
        { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)' },
        { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)' },
        { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)' },
        { id: 'seedream', label: 'Seedream (Kie.ai)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)' }
      ];
    } else {
      const cached = providerModelsCache?.[ep?.id]?.imageModels || providerModelsCache?.[epType]?.imageModels || providerModelsCache?.['custom']?.imageModels;
      models = cached && cached.length > 0 ? cached : [
        { id: '4o-image-api', label: '4o Image API' },
        { id: 'dall-e-3', label: 'DALL-E 3 (OpenAI)' },
        { id: 'azure/openai/gpt-image-1', label: 'GPT Image (Requesty)' },
        { id: 'flux-1-schnell', label: 'Flux 1 Schnell' }
      ];
    }

    const disabled = Array.isArray(ep?.disabledModels) ? ep.disabledModels : [];
    const finalImg = (disabled.length > 0 && models.filter(m => !disabled.includes(m.id)).length > 0)
      ? models.filter(m => !disabled.includes(m.id))
      : models;
    return attachDailyPricing(finalImg, epType || ep?.id);
  }, [endpoints, imageEndpointId, primaryEndpointId, providerModelsCache, settings, attachDailyPricing]);

  const getEndpointVideoModels = useCallback((endpointId) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const ep = list.find(e => e && e.id === endpointId) || list[0] || DEFAULT_PROVIDERS[0];
    
    if (!isEndpointConnected(ep, settings)) {
      return [];
    }

    const epType = ep?.type || (ep?.endpoint?.includes('kie.ai') ? 'kie' : 'custom');

    let models = [];
    if (epType === 'kie' || ep?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache['kie']?.videoModels || [
        { id: 'kling-1.5', label: 'Kling 1.5 Video (Kie.ai)' },
        { id: 'runway-gen3', label: 'Runway Gen-3 Alpha (Kie.ai)' },
        { id: 'luma-dream-machine', label: 'Luma Dream Machine (Kie.ai)' },
        { id: 'hailuo-video', label: 'Hailuo MiniMax Video (Kie.ai)' },
        { id: 'wan-2.1-t2v', label: 'Wan 2.1 Video (Kie.ai)' }
      ];
    } else {
      const cached = providerModelsCache[ep?.id]?.videoModels || providerModelsCache[epType]?.videoModels || providerModelsCache['custom']?.videoModels;
      models = cached && cached.length > 0 ? cached : [];
    }

    const disabled = Array.isArray(ep?.disabledModels) ? ep.disabledModels : [];
    const finalVid = (disabled.length > 0 && models.filter(m => !disabled.includes(m.id)).length > 0)
      ? models.filter(m => !disabled.includes(m.id))
      : models;
    return attachDailyPricing(finalVid, epType || ep?.id);
  }, [endpoints, providerModelsCache, settings, attachDailyPricing]);

  const getEndpointMusicModels = useCallback((endpointId) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const ep = list.find(e => e && e.id === endpointId) || list[0] || DEFAULT_PROVIDERS[0];
    
    if (!isEndpointConnected(ep, settings)) {
      return [];
    }

    const epType = ep?.type || (ep?.endpoint?.includes('kie.ai') ? 'kie' : 'custom');

    let models = [];
    if (epType === 'kie' || ep?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache['kie']?.musicModels || [
        { id: 'suno-v3.5', label: 'Suno v3.5 (Kie.ai Music & Songs)' },
        { id: 'suno-v4', label: 'Suno v4 (Kie.ai Music Pro)' },
        { id: 'musicgen-large', label: 'MusicGen Large (Kie.ai)' }
      ];
    } else {
      const cached = providerModelsCache[ep?.id]?.musicModels || providerModelsCache[epType]?.musicModels || providerModelsCache['custom']?.musicModels;
      models = cached && cached.length > 0 ? cached : [];
    }

    const disabled = Array.isArray(ep?.disabledModels) ? ep.disabledModels : [];
    const finalMus = (disabled.length > 0 && models.filter(m => !disabled.includes(m.id)).length > 0)
      ? models.filter(m => !disabled.includes(m.id))
      : models;
    return attachDailyPricing(finalMus, epType || ep?.id);
  }, [endpoints, providerModelsCache, settings, attachDailyPricing]);

  const getEndpointVoiceModels = useCallback((endpointId) => {
    const list = (Array.isArray(endpoints) && endpoints.length > 0) ? endpoints : DEFAULT_PROVIDERS;
    const ep = list.find(e => e && e.id === endpointId) || list[0] || DEFAULT_PROVIDERS[0];
    
    if (!isEndpointConnected(ep, settings)) {
      return [];
    }

    const epType = ep?.type || (ep?.endpoint?.includes('kie.ai') ? 'kie' : 'custom');

    let models = [];
    if (epType === 'kie' || ep?.endpoint?.includes('kie.ai')) {
      models = providerModelsCache['kie']?.voiceModels || [
        { id: 'elevenlabs/text-to-speech-multilingual-v2', label: 'ElevenLabs Multilingual v2 (Kie.ai)' },
        { id: 'elevenlabs/text-to-speech-turbo-2-5', label: 'ElevenLabs Turbo 2.5 (Kie.ai)' },
        { id: 'elevenlabs/text-to-dialogue-v3', label: 'ElevenLabs Eleven V3 Dialogue (Kie.ai)' },
        { id: 'google/gemini-3-1-flash-tts', label: 'Google Gemini 3.1 Flash TTS (Kie.ai)' },
        { id: 'tts-1', label: 'OpenAI tts-1 (Kie.ai Schnell)' },
        { id: 'tts-1-hd', label: 'OpenAI tts-1-hd (Kie.ai High Definition)' },
        { id: 'whisper-1', label: 'Whisper-1 STT (Kie.ai)' },
        { id: 'nvidia/nemotron-3-5-transcribe', label: 'NVIDIA Nemotron 3.5 Transcribe (Kie.ai)' }
      ];
    } else {
      const cached = providerModelsCache[ep?.id]?.voiceModels || providerModelsCache[epType]?.voiceModels || providerModelsCache['custom']?.voiceModels;
      models = cached && cached.length > 0 ? cached : [];
    }

    const disabled = Array.isArray(ep?.disabledModels) ? ep.disabledModels : [];
    const finalVoice = (disabled.length > 0 && models.filter(m => !disabled.includes(m.id)).length > 0)
      ? models.filter(m => !disabled.includes(m.id))
      : models;
    return attachDailyPricing(finalVoice, epType || ep?.id);
  }, [endpoints, providerModelsCache, settings, attachDailyPricing]);

  const syncProviderModels = async (targetProvider = null, overrides = {}) => {
    const list = Array.isArray(endpoints) && endpoints.length > 0 ? endpoints : DEFAULT_PROVIDERS;
    const foundEp = list.find(e => e.id === targetProvider || e.type === targetProvider) || null;
    const pId = (foundEp?.id || targetProvider || activeProvider).toLowerCase();
    const ep = overrides.endpoint || foundEp?.endpoint || settings.endpoint;
    const epType = (overrides.type || foundEp?.type || (ep?.includes('kie.ai') ? 'kie' : pId)).toLowerCase();
    let key = overrides.apiKey || foundEp?.apiKey;
    if (!key) {
      if (pId === 'kie' || epType === 'kie') key = settings.keys?.kie || settings.apiKey;
      else if (pId === 'requesty' || epType === 'requesty') key = settings.keys?.requesty || settings.apiKey;
      else if (pId === 'openai' || epType === 'openai') key = settings.keys?.openai || settings.apiKey;
      else if (pId === 'cloudflare' || epType === 'cloudflare') key = settings.keys?.cloudflareToken || settings.apiKey;
      else if (pId === 'anthropic' || epType === 'anthropic') key = settings.keys?.anthropic || settings.apiKey;
      else if (pId === 'deepseek' || epType === 'deepseek') key = settings.keys?.deepseek || settings.apiKey;
      else if (pId === 'custom' || epType === 'custom') key = settings.keys?.custom || settings.apiKey;
      else key = settings.keys?.[pId] || settings.apiKey;
    }

    const isLocalEp = ep && (ep.includes('localhost') || ep.includes('127.0.0.1'));
    if (!key || !key.trim()) {
      if (pId === 'requesty' || epType === 'requesty' || (ep && ep.includes('requesty.ai')) || isLocalEp) {
        key = '';
      } else {
        return { chatModels: [], imageModels: [] };
      }
    }

    setIsLoadingModels(true);
    setModelsSyncError(null);

    try {
      const customModels = overrides.customModels || foundEp?.customModels || [];
      const res = await fetchProviderModels({
        providerId: epType,
        endpoint: ep,
        apiKey: key,
        accountId: overrides.accountId || settings.keys?.cloudflareAccount,
        corsMode: settings.corsMode,
        customModels
      });

      setProviderModelsCache(prev => {
        const entry = {
          chatModels: res.chatModels || [],
          imageModels: res.imageModels || [],
          voiceModels: res.voiceModels || prev[pId]?.voiceModels || [],
          videoModels: res.videoModels || prev[pId]?.videoModels || [],
          musicModels: res.musicModels || prev[pId]?.musicModels || [],
          totalScanned: res.totalScanned || 0,
          filteredOutCount: res.filteredOutCount || 0,
          lastScannedAt: new Date().toISOString()
        };

        const next = {
          ...prev,
          [pId]: entry,
          [epType]: entry
        };
        try {
          localStorage.setItem('vibe_provider_models_cache', JSON.stringify(next));
          if (pId === 'requesty' || epType === 'requesty') {
            localStorage.setItem('vibe_req_approved_chat', JSON.stringify(res.chatModels || []));
            localStorage.setItem('vibe_req_approved_image', JSON.stringify(res.imageModels || []));
          }
        } catch {}
        return next;
      });

      // If active provider matches the synced provider and user has no model selected yet
      if (pId === activeProvider || epType === activeProvider) {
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
      setModelsSyncError(err.message || t('chat.appContext.syncModelsError'));
      return { chatModels: [], imageModels: [] };
    } finally {
      setIsLoadingModels(false);
    }
  };

  const addCustomModelToEndpoint = (endpointId, customModel) => {
    if (!endpointId || !customModel?.id) return;
    const targetModel = {
      id: customModel.id.trim(),
      label: customModel.label || customModel.id.trim(),
      categories: Array.isArray(customModel.categories) ? customModel.categories : [customModel.category || 'chat'],
      description: customModel.description || 'Benutzerdefiniertes Modell',
      createdAt: new Date().toISOString()
    };

    let updatedEndpoints = [];
    setEndpoints(prev => {
      const next = prev.map(ep => {
        if (ep.id === endpointId) {
          const existing = Array.isArray(ep.customModels) ? ep.customModels : [];
          const filtered = existing.filter(m => m.id !== targetModel.id);
          return { ...ep, customModels: [targetModel, ...filtered] };
        }
        return ep;
      });
      updatedEndpoints = next;
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    const ep = (updatedEndpoints.length > 0 ? updatedEndpoints : endpoints).find(e => e.id === endpointId);
    if (ep) {
      syncProviderModels(endpointId, {
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        customModels: ep.customModels || [targetModel]
      });
    }
  };

  const removeCustomModelFromEndpoint = (endpointId, modelId) => {
    if (!endpointId || !modelId) return;
    let updatedEndpoints = [];
    setEndpoints(prev => {
      const next = prev.map(ep => {
        if (ep.id === endpointId) {
          const existing = Array.isArray(ep.customModels) ? ep.customModels : [];
          return { ...ep, customModels: existing.filter(m => m.id !== modelId) };
        }
        return ep;
      });
      updatedEndpoints = next;
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    const ep = (updatedEndpoints.length > 0 ? updatedEndpoints : endpoints).find(e => e.id === endpointId);
    if (ep) {
      syncProviderModels(endpointId, {
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        customModels: ep.customModels || []
      });
    }
  };

  const reclassifyModel = (endpointId, modelId, newCategory) => {
    if (!endpointId || !modelId || !newCategory) return;
    setEndpoints(prev => {
      const next = prev.map(ep => {
        if (ep.id === endpointId) {
          const overrides = ep.modelOverrides || {};
          return { ...ep, modelOverrides: { ...overrides, [modelId]: newCategory } };
        }
        return ep;
      });
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });

    setProviderModelsCache(prev => {
      const cached = prev[endpointId] || prev['kie'] || null;
      if (!cached) return prev;

      const catKeys = ['chatModels', 'imageModels', 'voiceModels', 'videoModels', 'musicModels'];
      let foundModel = null;
      const nextEntry = { ...cached };

      for (const k of catKeys) {
        if (Array.isArray(nextEntry[k])) {
          const found = nextEntry[k].find(m => m.id === modelId);
          if (found) {
            foundModel = { ...found, category: newCategory };
            nextEntry[k] = nextEntry[k].filter(m => m.id !== modelId);
            break;
          }
        }
      }

      if (foundModel) {
        const targetListKey = `${newCategory}Models`;
        if (Array.isArray(nextEntry[targetListKey])) {
          nextEntry[targetListKey] = [foundModel, ...nextEntry[targetListKey]];
        }
      }

      const updated = { ...prev, [endpointId]: nextEntry };
      try { localStorage.setItem('vibe_provider_models_cache', JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const toggleModelEnabled = (endpointId, modelId) => {
    if (!endpointId || !modelId) return;
    setEndpoints(prev => {
      const next = prev.map(ep => {
        if (ep.id === endpointId) {
          const currentDisabled = Array.isArray(ep.disabledModels) ? ep.disabledModels : [];
          const isCurrentlyDisabled = currentDisabled.includes(modelId);
          const nextDisabled = isCurrentlyDisabled
            ? currentDisabled.filter(id => id !== modelId)
            : [...currentDisabled, modelId];
          return { ...ep, disabledModels: nextDisabled };
        }
        return ep;
      });
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const setMultipleModelsEnabled = (endpointId, modelIds, enable = true) => {
    if (!endpointId || !Array.isArray(modelIds) || modelIds.length === 0) return;
    setEndpoints(prev => {
      const next = prev.map(ep => {
        if (ep.id === endpointId) {
          const currentDisabled = Array.isArray(ep.disabledModels) ? ep.disabledModels : [];
          let nextDisabled;
          if (enable) {
            const idsSet = new Set(modelIds);
            nextDisabled = currentDisabled.filter(id => !idsSet.has(id));
          } else {
            const combined = new Set([...currentDisabled, ...modelIds]);
            nextDisabled = Array.from(combined);
          }
          return { ...ep, disabledModels: nextDisabled };
        }
        return ep;
      });
      try {
        localStorage.setItem('vibe_endpoints_v3', JSON.stringify(next));
        localStorage.setItem('vibe_configured_profiles', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Sync on startup or when active endpoint / key changes
  useEffect(() => {
    const key = getEffectiveApiKey('chat');
    if (activeProvider) {
      if (key || activeProvider === 'requesty' || activeProvider === 'kie') {
        syncProviderModels(activeProvider);
      }
    }
  }, [settings.endpoint, settings.apiKey, settings.keys?.kie, settings.keys?.requesty, primaryEndpointId]);

  // Universal Daily Pricing Sync on startup or when endpoints/keys change
  useEffect(() => {
    syncDailyPrices(false);
  }, [syncDailyPrices]);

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
      title: t('chat.appContext.defaultChatTitle'),
      messages: [],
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
          const isDefaultTitle = !newTitle || newTitle === 'Neuer Chat' || newTitle === 'New Chat' || newTitle === 'Nowy czat' || newTitle === 'Nuevo chat' || newTitle === 'Byokspace Chat' || newTitle === 'VibeCoding Chat';
          if (isDefaultTitle && Array.isArray(newMessages)) {
            const firstUser = newMessages.find(m => m.role === 'user');
            if (firstUser && firstUser.content) {
              const cleaned = firstUser.content.replace(/\n+/g, ' ').trim();
              newTitle = cleaned.slice(0, 36) + (cleaned.length > 36 ? '...' : '');
            }
          }
          const updated = {
            ...s,
            title: newTitle || t('chat.appContext.defaultChatTitle'),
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
      title: customTitle || t('chat.appContext.defaultChatTitle'),
      messages: [],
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
          title: t('chat.appContext.defaultChatTitle'),
          messages: [],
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
    setMessages([]);
  };

  // ==========================================
  // PARTNER CHAT STATE (Analytischer KI-Partner)
  // ==========================================
  const [partnerChatSessions, setPartnerChatSessions] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_partner_chat_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Bereinige eventuell früher gespeicherte statische Standard-Begrüßungen
          return parsed.map(session => ({
            ...session,
            messages: Array.isArray(session.messages)
              ? session.messages.filter(m => !(m.role === 'assistant' && typeof m.content === 'string' && m.content.includes('Ich habe direkten Lesezugriff auf deine freigegebenen Workspace-Dateien')))
              : []
          }));
        }
      }
    } catch {}
    return [
      {
        id: 'partner_default',
        type: 'partner',
        title: t('chat.appContext.defaultPartnerChatTitle'),
        messages: [],
        createdAt: Date.now(),
        updatedAt: Date.now()
      }
    ];
  });

  const [activePartnerChatId, setActivePartnerChatId] = useState(() => {
    return localStorage.getItem('vibe_active_partner_chat_id') || 'partner_default';
  });

  const [partnerReadAccess, setPartnerReadAccess] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_partner_read_access');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const updatePartnerReadAccess = (val) => {
    setPartnerReadAccess(prev => {
      const nextVal = typeof val === 'function' ? val(prev) : val;
      try { localStorage.setItem('vibe_partner_read_access', JSON.stringify(nextVal)); } catch {}
      return nextVal;
    });
  };

  const activePartnerChat = partnerChatSessions.find(s => s.id === activePartnerChatId) || partnerChatSessions[0] || null;
  const partnerMessages = activePartnerChat?.messages || [];

  const setPartnerMessages = (messagesOrUpdater) => {
    setPartnerChatSessions(prev => {
      const next = prev.map(s => {
        if (s.id === (activePartnerChatId || s.id)) {
          const newMessages = typeof messagesOrUpdater === 'function' ? messagesOrUpdater(s.messages || []) : messagesOrUpdater;
          let newTitle = s.title;
          const isDefaultPartnerTitle = !newTitle || newTitle === 'Neuer KI-Partner Chat' || newTitle === 'Neuer Chat' || newTitle === 'New AI Partner Chat' || newTitle === 'New Chat';
          if (isDefaultPartnerTitle && Array.isArray(newMessages)) {
            const firstUser = newMessages.find(m => m.role === 'user');
            if (firstUser && firstUser.content) {
              const cleaned = firstUser.content.replace(/\n+/g, ' ').trim();
              newTitle = cleaned.slice(0, 36) + (cleaned.length > 36 ? '...' : '');
            }
          }
          return {
            ...s,
            title: newTitle || t('chat.appContext.partnerChatTitleFallback'),
            messages: newMessages,
            updatedAt: Date.now()
          };
        }
        return s;
      });
      try {
        localStorage.setItem('vibe_partner_chat_sessions', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const createNewPartnerChat = (customTitle) => {
    const newSession = {
      id: 'partner_' + Date.now(),
      type: 'partner',
      title: customTitle || t('chat.appContext.defaultPartnerChatTitle'),
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    setPartnerChatSessions(prev => {
      const next = [newSession, ...prev];
      try { localStorage.setItem('vibe_partner_chat_sessions', JSON.stringify(next)); } catch {}
      return next;
    });
    setActivePartnerChatId(newSession.id);
    try { localStorage.setItem('vibe_active_partner_chat_id', newSession.id); } catch {}
    return newSession.id;
  };

  const switchPartnerChat = (id) => {
    if (partnerChatSessions.some(s => s.id === id)) {
      setActivePartnerChatId(id);
      try { localStorage.setItem('vibe_active_partner_chat_id', id); } catch {}
    }
  };

  const renamePartnerChat = (id, newTitle) => {
    if (!newTitle || !newTitle.trim()) return;
    setPartnerChatSessions(prev => {
      const next = prev.map(s => s.id === id ? { ...s, title: newTitle.trim(), updatedAt: Date.now() } : s);
      try { localStorage.setItem('vibe_partner_chat_sessions', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const deletePartnerChat = (id) => {
    setPartnerChatSessions(prev => {
      const remaining = prev.filter(s => s.id !== id);
      const nextSessions = remaining.length > 0 ? remaining : [
        {
          id: 'partner_' + Date.now(),
          type: 'partner',
          title: t('chat.appContext.defaultPartnerChatTitle'),
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now()
        }
      ];
      if (activePartnerChatId === id) {
        setActivePartnerChatId(nextSessions[0].id);
        try { localStorage.setItem('vibe_active_partner_chat_id', nextSessions[0].id); } catch {}
      }
      try { localStorage.setItem('vibe_partner_chat_sessions', JSON.stringify(nextSessions)); } catch {}
      return nextSessions;
    });
  };

  const clearCurrentPartnerChat = () => {
    setPartnerMessages([]);
  };
  const [isGeneratingChat, setIsGeneratingChat] = useState(false);

  // Image Studio State
  const [studioMode, setStudioMode] = useState('txt2img'); // 'txt2img' | 'img2img' | 'clothes'
  const [modeModelPrefs, setModeModelPrefs] = useState(() => {
    const defaultPrefs = {
      txt2img: 'dall-e-3',
      img2img: 'dall-e-2',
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
    if (activeImageModels.length === 0 && (!requestyApprovedImageModels || requestyApprovedImageModels.length === 0)) {
      return [];
    }
    return getAvailableImageModelsForMode({
      providerId: activeImageProvider,
      endpoint: getEffectiveImageEndpoint(),
      dynamicModels: activeImageProvider === 'requesty' ? requestyApprovedImageModels : currentImageModels,
      mode: studioMode,
      activeLoras
    });
  }, [activeImageProvider, settings.imgEndpoint, settings.endpoint, currentImageModels, requestyApprovedImageModels, studioMode, activeLoras, activeImageModels.length]);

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
    const targetMode = newMode === 'inpaint' ? 'img2img' : newMode;
    setStudioMode(targetMode);
    const availableForNewMode = getAvailableImageModelsForMode({
      providerId: activeImageProvider,
      endpoint: getEffectiveImageEndpoint(),
      dynamicModels: activeImageProvider === 'requesty' ? requestyApprovedImageModels : currentImageModels,
      mode: targetMode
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
  const [censorshipEnabled, setCensorshipEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('vibe_censorship_enabled');
      return stored !== null ? stored === 'true' : false; // Default: false (uncensored)
    } catch {
      return false;
    }
  });

  const updateCensorshipEnabled = (val) => {
    setCensorshipEnabled(prev => {
      const nextVal = typeof val === 'function' ? val(prev) : (val !== undefined ? Boolean(val) : !prev);
      try {
        localStorage.setItem('vibe_censorship_enabled', String(nextVal));
      } catch {}
      return nextVal;
    });
  };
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
      getStoredDirectoryHandle(),
      getStoredProjects()
    ]).then(async ([chatData, savedImages, storedHandle, storedProjects]) => {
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

      // Multi-Project Restore from IndexedDB
      let rawProjects = [];
      if (Array.isArray(storedProjects) && storedProjects.length > 0) {
        rawProjects = storedProjects;
      } else if (storedHandle) {
        rawProjects = [{ id: 'proj_default', name: storedHandle.name, handle: storedHandle }];
      }

      if (rawProjects.length > 0) {
        const loadedProjects = [];
        for (let i = 0; i < rawProjects.length; i++) {
          const item = rawProjects[i];
          const h = item.handle;
          if (!h) continue;
          const projId = item.id || `proj_${Date.now()}_${i}`;
          const projName = item.name || h.name;
          try {
            const perm = await h.queryPermission({ mode: 'readwrite' });
            if (perm === 'granted') {
              const tree = await scanDirectoryTree(h);
              loadedProjects.push({
                id: projId,
                name: projName,
                handle: h,
                fileTree: tree,
                pending: false
              });
            } else {
              loadedProjects.push({
                id: projId,
                name: projName,
                handle: h,
                fileTree: [],
                pending: true
              });
            }
          } catch (hErr) {
            console.debug('[AppContext] Directory handle permission verification:', hErr);
            loadedProjects.push({
              id: projId,
              name: projName,
              handle: h,
              fileTree: [],
              pending: true
            });
          }
        }

        if (loadedProjects.length > 0) {
          setProjects(loadedProjects);
          const first = loadedProjects[0];
          setActiveProjectId(first.id);
          setProjectName(first.name);
          if (!first.pending) {
            setRootHandle(first.handle);
            setFileTree(first.fileTree);
            setPendingStoredHandle(null);
          } else {
            setRootHandle(null);
            setPendingStoredHandle(first.handle);
            setFileTree([]);
          }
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
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpenState] = useState(false);
  const [apiProfileModalState, setApiProfileModalState] = useState({ isOpen: false, endpoint: null });

  const setIsSettingsOpen = (open) => {
    setIsSettingsOpenState(open);
    if (open) {
      setAppMode('settings');
    } else if (appMode === 'settings') {
      setAppMode('code');
    }
  };

  const openApiProfileModal = (endpoint = null) => {
    setApiProfileModalState({ isOpen: true, endpoint });
  };

  const closeApiProfileModal = () => {
    setApiProfileModalState({ isOpen: false, endpoint: null });
  };

  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [isRecommendedAiOpen, setIsRecommendedAiOpen] = useState(false);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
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
    if (newSettings.partnerMasterPrompts !== undefined) {
      try {
        localStorage.setItem('vibe_partner_master_prompts', JSON.stringify(newSettings.partnerMasterPrompts || {}));
      } catch {}
    }
    if (newSettings.coderRolePrompts !== undefined) {
      try {
        localStorage.setItem('vibe_coder_role_prompts', JSON.stringify(newSettings.coderRolePrompts || {}));
      } catch {}
    }
  };

  // Switch App Mode Helper
  const switchAppMode = (mode) => {
    setAppMode(mode);
    if (mode === 'images' || mode === 'chat') {
      setViewMode('code'); // Switch into Full Stage mode
    }
  };

  // Multi-Project Switching
  const switchActiveProject = (projectId) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;
    setActiveProjectId(proj.id);
    setProjectName(proj.name);
    if (!proj.pending) {
      setRootHandle(proj.handle);
      setFileTree(proj.fileTree || []);
      setPendingStoredHandle(null);
    } else {
      setRootHandle(null);
      setPendingStoredHandle(proj.handle);
      setFileTree([]);
    }
  };

  // File Handlers
  const openFile = async (node, targetProject = null) => {
    if (node.kind !== 'file') return;
    const pId = targetProject?.id || activeProjectId;
    const pName = targetProject?.name || projectName;

    if (targetProject && targetProject.id !== activeProjectId) {
      switchActiveProject(targetProject.id);
    }

    const fileId = `${pId || 'root'}:${node.path}`;
    const existing = openFiles.find(f => (f.id ? f.id === fileId : f.path === node.path && (!f.projectId || f.projectId === pId)));
    if (existing) {
      setActiveFilePath(existing.path);
      return;
    }
    try {
      const content = await readFileContent(node.handle);
      const newFile = {
        id: fileId,
        name: node.name,
        path: node.path,
        projectId: pId,
        projectName: pName,
        content,
        savedContent: content,
        handle: node.handle,
        dirty: false
      };
      setOpenFiles(prev => [...prev, newFile]);
      setActiveFilePath(node.path);
    } catch (err) {
      alert(t('chat.appContext.couldNotOpenFile', { error: err.message }));
    }
  };

  const closeFile = (pathOrId, e) => {
    if (e) e.stopPropagation();
    const updated = openFiles.filter(f => f.id !== pathOrId && f.path !== pathOrId);
    setOpenFiles(updated);
    if (activeFilePath === pathOrId || !updated.some(f => f.path === activeFilePath)) {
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
    pluginBus.emit('editor:change', { path, content: newContent });
  };

  useEffect(() => {
    if (activeFilePath) {
      pluginBus.emit('file:open', { path: activeFilePath });
    }
  }, [activeFilePath]);

  const saveActiveFile = async () => {
    if (!activeFile) return;
    if (permissions === 'ro') {
      alert(t('chat.appContext.cannotSaveReadOnly'));
      return;
    }
    try {
      await writeFileContent(activeFile.handle, activeFile.content);
      setOpenFiles(prev => prev.map(f => {
        if (f.path === activeFile.path && (!activeFile.id || f.id === activeFile.id)) {
          return { ...f, savedContent: f.content, dirty: false };
        }
        return f;
      }));
      pluginBus.emit('file:save', { path: activeFile.path, content: activeFile.content });
    } catch (err) {
      alert(t('chat.appContext.failedToSaveFile', { error: err.message }));
    }
  };

  const refreshFileTree = async (customHandle = null, targetProjectId = null) => {
    const pId = targetProjectId || activeProjectId;
    const project = projects.find(p => p.id === pId);
    const handleToUse = customHandle || project?.handle || rootHandle;
    if (!handleToUse) return;
    try {
      const tree = await scanDirectoryTree(handleToUse);
      setFileTree(tree);
      if (pId) {
        setProjects(prev => prev.map(p => p.id === pId ? { ...p, fileTree: tree } : p));
      }
    } catch (err) {
      console.error('Failed to refresh tree:', err);
    }
  };

  const restorePendingDirectoryHandle = async (targetProjectId = null) => {
    const targetProject = targetProjectId
      ? projects.find(p => p.id === targetProjectId)
      : (projects.find(p => p.id === activeProjectId) || projects.find(p => p.pending));
    const handle = targetProject?.handle || pendingStoredHandle;
    if (!handle) return null;

    try {
      const perm = await handle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        const tree = await scanDirectoryTree(handle);
        setRootHandle(handle);
        setProjectName(handle.name);
        setPendingStoredHandle(null);
        setFileTree(tree);

        setProjects(prev => {
          const updated = prev.map(p => {
            if (targetProject && p.id === targetProject.id) {
              return { ...p, handle, fileTree: tree, pending: false };
            }
            if (p.handle === handle) {
              return { ...p, fileTree: tree, pending: false };
            }
            return p;
          });
          saveStoredProjects(updated);
          return updated;
        });

        saveStoredDirectoryHandle(handle);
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
      const existing = projects.find(p => p.name === handle.name);
      if (existing) {
        switchActiveProject(existing.id);
        return handle;
      }

      const tree = await scanDirectoryTree(handle);
      const newProj = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: handle.name,
        handle,
        fileTree: tree,
        pending: false
      };

      const updatedProjects = [...projects, newProj];
      setProjects(updatedProjects);
      setActiveProjectId(newProj.id);
      setRootHandle(handle);
      setPendingStoredHandle(null);
      setProjectName(handle.name);
      setFileTree(tree);
      saveStoredProjects(updatedProjects);
      saveStoredDirectoryHandle(handle);
      return handle;
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(t('chat.appContext.errorOpeningFolder', { error: err.message }));
      }
      return null;
    }
  };

  const handleAddParallelFolder = async () => {
    try {
      const handle = await openDirectoryPicker();
      const existing = projects.find(p => p.name === handle.name);
      if (existing) {
        switchActiveProject(existing.id);
        return existing;
      }

      const tree = await scanDirectoryTree(handle);
      const newProj = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: handle.name,
        handle,
        fileTree: tree,
        pending: false
      };

      const updatedProjects = [...projects, newProj];
      setProjects(updatedProjects);
      setActiveProjectId(newProj.id);
      setRootHandle(handle);
      setPendingStoredHandle(null);
      setProjectName(handle.name);
      setFileTree(tree);
      saveStoredProjects(updatedProjects);
      saveStoredDirectoryHandle(handle);
      return newProj;
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(t('chat.appContext.errorAddingFolder', { error: err.message }));
      }
      return null;
    }
  };

  const handleRemoveFolder = async (targetProjectId = null) => {
    const targetId = targetProjectId || activeProjectId;
    const projToRemove = projects.find(p => p.id === targetId) || projects[0];

    // Check unsaved changes
    const hasDirty = openFiles.some(f => (f.projectId === targetId || projects.length <= 1) && f.dirty);
    if (hasDirty) {
      const confirmed = window.confirm(
        t('chat.appContext.confirmRemoveDirtyProject', { name: projToRemove?.name || projectName })
      );
      if (!confirmed) return false;
    }

    // Close open files of this project
    const remainingFiles = openFiles.filter(f => f.projectId !== targetId && projects.length > 1);
    setOpenFiles(remainingFiles);
    if (!remainingFiles.some(f => f.path === activeFilePath)) {
      setActiveFilePath(remainingFiles.length > 0 ? remainingFiles[remainingFiles.length - 1].path : null);
    }

    const remainingProjects = projects.filter(p => p.id !== targetId);
    setProjects(remainingProjects);

    if (remainingProjects.length > 0) {
      const nextActive = remainingProjects[0];
      setActiveProjectId(nextActive.id);
      setProjectName(nextActive.name);
      if (!nextActive.pending) {
        setRootHandle(nextActive.handle);
        setPendingStoredHandle(null);
        setFileTree(nextActive.fileTree || []);
      } else {
        setRootHandle(null);
        setPendingStoredHandle(nextActive.handle);
        setFileTree([]);
      }
      saveStoredProjects(remainingProjects);
      if (nextActive.handle) {
        saveStoredDirectoryHandle(nextActive.handle);
      }
    } else {
      setActiveProjectId(null);
      setRootHandle(null);
      setPendingStoredHandle(null);
      setProjectName(t('chat.appContext.noProjectName'));
      setFileTree([]);
      setOpenFiles([]);
      setActiveFilePath(null);
      clearStoredProjects();
      clearStoredDirectoryHandle();
    }
    return true;
  };

  const handleCloseAllProjects = async () => {
    const hasDirty = openFiles.some(f => f.dirty);
    if (hasDirty) {
      const confirmed = window.confirm(
        t('chat.appContext.confirmCloseAllDirty')
      );
      if (!confirmed) return false;
    }

    setProjects([]);
    setActiveProjectId(null);
    setRootHandle(null);
    setPendingStoredHandle(null);
    setProjectName(t('chat.appContext.noProjectName'));
    setFileTree([]);
    setOpenFiles([]);
    setActiveFilePath(null);
    clearStoredProjects();
    clearStoredDirectoryHandle();
    return true;
  };

  const handleCreateNewProject = async ({ name, templateId = 'webapp', asParallel = true }) => {
    try {
      const handle = await openDirectoryPicker();
      const projName = name || handle.name;
      const primaryFile = await scaffoldProject(handle, projName, templateId);
      const tree = await scanDirectoryTree(handle);

      const newProj = {
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: projName,
        handle,
        fileTree: tree,
        pending: false
      };

      let updatedProjects;
      if (asParallel && projects.length > 0) {
        updatedProjects = [...projects, newProj];
      } else {
        updatedProjects = [newProj];
        setOpenFiles([]);
      }

      setProjects(updatedProjects);
      setActiveProjectId(newProj.id);
      setRootHandle(handle);
      setPendingStoredHandle(null);
      setProjectName(projName);
      setFileTree(tree);
      saveStoredProjects(updatedProjects);
      saveStoredDirectoryHandle(handle);

      if (primaryFile) {
        await openFileByPath(primaryFile, handle, newProj.id, projName);
      }

      return newProj;
    } catch (err) {
      if (err.name !== 'AbortError') {
        alert(t('chat.appContext.errorCreatingProject', { error: err.message }));
      }
      return null;
    }
  };

  const saveFileToProject = async (relativePath, content, shouldOpen = false, customHandle = null) => {
    const handleToUse = customHandle || rootHandle || pendingStoredHandle;
    if (!handleToUse) {
      throw new Error(t('chat.appContext.noProjectFolderOpenPrompt'));
    }
    if (permissions === 'ro') {
      throw new Error(t('chat.appContext.filesystemReadOnlyError'));
    }
    const result = await saveFileToPath(handleToUse, relativePath, content);
    await refreshFileTree(handleToUse);

    const fileId = `${activeProjectId || 'root'}:${result.path}`;
    setOpenFiles(prev => {
      const idx = prev.findIndex(f => f.path === result.path);
      const updated = {
        id: fileId,
        name: result.filename,
        path: result.path,
        projectId: activeProjectId,
        projectName: projectName,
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
      throw new Error(t('chat.appContext.noProjectFolderOpen'));
    }
    if (permissions === 'ro') {
      throw new Error(t('chat.appContext.filesystemReadOnlyShort'));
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
          id: `${activeProjectId || 'root'}:${res.path}`,
          name: res.filename,
          path: res.path,
          projectId: activeProjectId,
          projectName: projectName,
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

  /**
   * Reverts changes made by a file snapshot or restores a previous file state.
   * snapshot = { path, previousContent, isNew }
   */
  const revertFileSnapshot = async (snapshot, customHandle = null) => {
    const handleToUse = customHandle || rootHandle || pendingStoredHandle;
    if (!handleToUse) {
      throw new Error(t('chat.appContext.noProjectFolderOpen'));
    }
    if (permissions === 'ro') {
      throw new Error(t('chat.appContext.filesystemReadOnlyShort'));
    }

    const { path, previousContent, isNew } = snapshot;
    const normalized = path.replace(/\\/g, '/').replace(/^\/+/, '').trim();

    if (isNew) {
      // The file didn't exist before — delete it
      try {
        await removeFileFromPath(handleToUse, normalized);
      } catch (err) {
        console.warn('[SnapshotUndo] File already removed or cannot delete:', normalized, err);
      }

      // Close file if currently open
      setOpenFiles(prev => prev.filter(f => f.path !== normalized));
      setActiveFilePath(prev => (prev === normalized ? null : prev));
    } else {
      // Revert content back to previousContent
      const result = await saveFileToPath(handleToUse, normalized, previousContent ?? '');
      setOpenFiles(prev => {
        const idx = prev.findIndex(f => f.path === normalized);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            content: previousContent ?? '',
            savedContent: previousContent ?? '',
            dirty: false
          };
          return copy;
        }
        return prev;
      });
      pluginBus.emit('file:save', { path: normalized, content: previousContent ?? '' });
    }

    await refreshFileTree(handleToUse);
  };

  const openFileByPath = async (relativePath, customHandle = null, targetProjectId = null, targetProjectName = null) => {
    const handleToUse = customHandle || rootHandle;
    if (!handleToUse) return;
    const pId = targetProjectId || activeProjectId;
    const pName = targetProjectName || projectName;

    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
    const fileId = `${pId || 'root'}:${normalized}`;
    const existing = openFiles.find(f => (f.id ? f.id === fileId : f.path === normalized && (!f.projectId || f.projectId === pId)));
    if (existing) {
      setActiveFilePath(normalized);
      return;
    }
    try {
      const segments = normalized.split('/').filter(Boolean);
      const filename = segments.pop();
      let currentDir = handleToUse;
      for (const seg of segments) {
        currentDir = await currentDir.getDirectoryHandle(seg, { create: false });
      }
      const fileHandle = await currentDir.getFileHandle(filename, { create: false });
      const content = await readFileContent(fileHandle);
      const newFile = {
        id: fileId,
        name: filename,
        path: normalized,
        projectId: pId,
        projectName: pName,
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
      editorViewRef,
      openFile, closeFile, updateFileContent, saveActiveFile, refreshFileTree,
      handleOpenFolder, handleAddParallelFolder, handleRemoveFolder, handleCloseAllProjects, handleCreateNewProject,
      projects, setProjects, activeProjectId, setActiveProjectId, switchActiveProject,
      isNewProjectModalOpen, setIsNewProjectModalOpen,
      saveFileToProject, saveMultipleFilesToProject, revertFileSnapshot, openFileByPath,
      providers, setProviders,
      endpoints, setEndpoints,
      primaryEndpointId, setPrimaryEndpointId,
      secondaryEndpointId, setSecondaryEndpointId,
      imageEndpointId, setImageEndpointId,
      voiceEndpointId, setVoiceEndpointId,
      videoEndpointId, setVideoEndpointId,
      musicEndpointId, setMusicEndpointId,
      addEndpoint, updateEndpoint, deleteEndpoint,
      getEffectiveEndpointConfig, getEndpointChatModels, getEndpointImageModels,
      getEndpointVideoModels, getEndpointMusicModels, getEndpointVoiceModels,
      primaryChatModels, secondaryChatModels,
      zeroRetentionOnly, setZeroRetentionOnly, toggleZeroRetentionOnly,
      freeModelsOnly, setFreeModelsOnly, toggleFreeModelsOnly,
      activeProviderId, setActiveProviderId,
      settings, updateSettings,
      activeProvider, activeChatModels, activeImageModels,
      codingMode, updateCodingMode,
      primaryModel, updatePrimaryModel,
      primaryRole, updatePrimaryRole,
      secondaryModel, updateSecondaryModel,
      secondaryRole, updateSecondaryRole,
      CODING_ROLES: localizedCodingRoles,
      providerModelsCache, isLoadingModels, syncProviderModels,
      dailyPricingCache, isSyncingDailyPrices, syncDailyPrices,
      addCustomModelToEndpoint, removeCustomModelFromEndpoint, reclassifyModel,
      toggleModelEnabled, setMultipleModelsEnabled,
      requestyApprovedModels, requestyApprovedImageModels,
      isLoadingRequestyModels, syncRequestyModels,
      getEffectiveApiKey, getEffectiveImageEndpoint, getEffectiveVoiceEndpoint,
      getEffectiveVideoEndpoint, getEffectiveMusicEndpoint,
      chatSessions, activeChatId, activeChat,
      createNewChat, switchChat, renameChat, deleteChat, clearCurrentChat,
      messages, setMessages,
      partnerChatSessions, activePartnerChatId, activePartnerChat,
      partnerMessages, setPartnerMessages,
      createNewPartnerChat, switchPartnerChat, renamePartnerChat, deletePartnerChat, clearCurrentPartnerChat,
      partnerEndpointId, setPartnerEndpointId: updatePartnerEndpointId,
      partnerModel, setPartnerModel: updatePartnerModel,
      partnerReadAccess, setPartnerReadAccess: updatePartnerReadAccess,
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
      isMobileSidebarOpen, setIsMobileSidebarOpen,
      isSettingsOpen, setIsSettingsOpen,
      apiProfileModalState, openApiProfileModal, closeApiProfileModal,
      isPermissionsOpen, setIsPermissionsOpen,
      isFaqOpen, setIsFaqOpen,
      isRecommendedAiOpen, setIsRecommendedAiOpen,
      isImportExportOpen, setIsImportExportOpen,
      isLoraModalOpen, setIsLoraModalOpen,
      imagePrompt, setImagePrompt, insertTriggerWords,
      previewImageModal, setPreviewImageModal,
      openImageModal, closeImageModal,
      censorshipEnabled, updateCensorshipEnabled,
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
