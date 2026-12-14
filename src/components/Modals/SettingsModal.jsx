import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { testProviderConnection } from '../../utils/api';
import SearchableSelect from '../SearchableSelect';
import { PROVIDER_MODEL_PRESETS } from './ApiProfileModal';
import {
  X,
  Settings,
  Key,
  Globe,
  Bot,
  Image as ImageIcon,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Layers,
  ExternalLink,
  Eye,
  EyeOff,
  Zap,
  Check,
  ArrowRight,
  ArrowLeft,
  Download,
  Upload,
  Plus,
  Trash2,
  Info,
  Edit3,
  MessageSquare,
  Video,
  Music,
  Cpu
} from 'lucide-react';

export const PROVIDER_OPTIONS = [
  {
    id: 'kie',
    name: 'Kie.ai',
    tag: 'All-in-One Gateway',
    icon: '✨',
    endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
    imgEndpoint: 'https://api.kie.ai/api/v1/jobs/createTask',
    defaultModel: 'gpt-5-2',
    defaultImgModel: '4o-image-api',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://kie.ai/api-key',
    keyHint: 'Deinen persönlichen Kie.ai API-Key findest du auf kie.ai/api-key.'
  },
  {
    id: 'groq',
    name: 'Groq',
    tag: 'High-Speed LPU',
    icon: '⚡',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://console.groq.com/keys',
    keyHint: 'Groq API-Key aus der Groq Cloud Console (console.groq.com).'
  },
  {
    id: 'requesty',
    name: 'Requesty Router',
    tag: 'LLM & Code Router',
    icon: '🚀',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
    defaultModel: 'openai/gpt-6.1-terra',
    defaultImgModel: '4o-image-api',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://requesty.ai',
    keyHint: 'Deinen Requesty API-Key findest du im Requesty Dashboard.'
  },
  {
    id: 'gemini',
    name: 'Google Gemini (AI Studio)',
    tag: 'Multimodal Audio & Vision',
    icon: '✨',
    endpoint: 'https://generativelanguage.googleapis.com',
    imgEndpoint: '',
    defaultModel: 'gemini-3.8-flash',
    defaultImgModel: 'imagen-3.0-generate-002',
    defaultCapabilities: ['chat', 'audio', 'image', 'video'],
    docsUrl: 'https://aistudio.google.com/app/apikey',
    keyHint: 'Kostenloser Google AI Studio API-Key (AIzaSy...)'
  },
  {
    id: 'openai',
    name: 'OpenAI Direct',
    tag: 'OpenAI Cloud',
    icon: '🤖',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    imgEndpoint: 'https://api.openai.com/v1/images/generations',
    defaultModel: 'gpt-4o',
    defaultImgModel: 'dall-e-3',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'OpenAI API-Key (sk-...)'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek Direct',
    tag: 'DeepSeek Cloud',
    icon: '🐋',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'deepseek-chat',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://platform.deepseek.com',
    keyHint: 'DeepSeek API-Key aus der DeepSeek Platform.'
  },
  {
    id: 'anthropic',
    name: 'Anthropic Direct',
    tag: 'Claude Cloud',
    icon: '🎭',
    endpoint: 'https://api.anthropic.com/v1/messages',
    imgEndpoint: '',
    defaultModel: 'claude-3-7-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://console.anthropic.com',
    keyHint: 'Anthropic API-Key (sk-ant-...)'
  },
  {
    id: 'mwapi',
    name: 'MWAPI',
    tag: 'Claude / Multi-LLM Gateway',
    icon: '🔌',
    endpoint: 'https://api.mwapi.dev/v1/messages',
    imgEndpoint: '',
    defaultModel: 'claude-3-7-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://mwapi.dev',
    keyHint: 'MWAPI API-Key aus deinem mwapi.dev Dashboard.'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    tag: 'Multi-LLM Hub',
    icon: '🌐',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://openrouter.ai/keys',
    keyHint: 'OpenRouter API-Key (sk-or-...)'
  },
  {
    id: 'llmsrelay',
    name: 'LLMsRelay',
    tag: 'Claude & OpenAI Gateway',
    icon: '🔁',
    endpoint: 'https://api.llmsrelay.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'claude-sonnet-5',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://llmsrelay.com',
    keyHint: 'LLMsRelay API-Key (sk-cs4-...) aus deinem LLMsRelay Dashboard.'
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM (build.nvidia.com)',
    tag: 'NIM Inference Cloud',
    icon: '🟩',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://build.nvidia.com',
    keyHint: 'NVIDIA API-Key (nvapi-...) von build.nvidia.com.'
  },
  {
    id: 'ollama',
    name: 'Ollama (Lokal)',
    tag: 'Lokale Ausführung',
    icon: '🦙',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama3.3',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://ollama.com',
    keyHint: 'Kein API-Key erforderlich (Standard: http://localhost:11434).'
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (Lokal)',
    tag: 'Lokale Ausführung',
    icon: '💻',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'local-model',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://lmstudio.ai',
    keyHint: 'Kein API-Key erforderlich (Standard: http://localhost:1234).'
  },
  {
    id: 'demucs',
    name: 'Demucs / UVR API (Lokal oder Server)',
    tag: 'Stem Separation API',
    icon: '🎛️',
    endpoint: 'http://localhost:8000/api/v1/separate',
    imgEndpoint: '',
    defaultModel: 'htdemucs',
    defaultImgModel: '',
    defaultCapabilities: ['stems'],
    docsUrl: 'https://github.com/facebookresearch/demucs',
    keyHint: 'Optionaler API-Key (Bearer Token) für deinen Demucs Server.'
  },
  {
    id: 'replicate',
    name: 'Replicate (Demucs Cloud)',
    tag: 'Cloud Model Hosting',
    icon: '⚡',
    endpoint: 'https://api.replicate.com/v1/predictions',
    imgEndpoint: '',
    defaultModel: 'cjwbw/demucs',
    defaultImgModel: '',
    defaultCapabilities: ['stems'],
    docsUrl: 'https://replicate.com/account/api-tokens',
    keyHint: 'Replicate API-Token (r8_...)'
  },
  {
    id: 'custom',
    name: 'Custom / Eigener Endpoint',
    tag: 'OpenAI-kompatibel',
    icon: '🛠️',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: '',
    keyHint: 'API-Key für deinen benutzerdefinierten Endpunkt.'
  }
];

export const CAPABILITY_OPTIONS = [
  { id: 'chat', label: 'Chat & Code', icon: '💬', desc: 'LLM-Textgenerierung & Coding' },
  { id: 'image', label: 'Image (Bilder)', icon: '🎨', desc: 'Bildgenerierung & Inpainting' },
  { id: 'video', label: 'Video', icon: '🎥', desc: 'Generative Videos & Animation' },
  { id: 'audio', label: 'Sprache & Audio', icon: '🎙️', desc: 'Sprachsynthese & Voice' },
  { id: 'music', label: 'Musik & Songs', icon: '🎵', desc: 'Generative Musik & SFX' },
  { id: 'stems', label: 'Stem Separation', icon: '🎛️', desc: 'Demucs & UVR Tonspurtrennung' },
  { id: 'embeddings', label: 'Embeddings / Rerank', icon: '🧠', desc: 'Semantische Vektorsuche & RAG' }
];

export default function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    settings,
    updateSettings,
    endpoints,
    setEndpoints,
    primaryEndpointId,
    setPrimaryEndpointId,
    secondaryEndpointId,
    setSecondaryEndpointId,
    imageEndpointId,
    setImageEndpointId,
    addEndpoint,
    updateEndpoint,
    deleteEndpoint,
    providerModelsCache
  } = useApp();

  // Wizard state
  const [editingEndpointId, setEditingEndpointId] = useState(null); // null = new endpoint
  const [wizardStep, setWizardStep] = useState(1);
  const [showKey, setShowKey] = useState(false);
  const [isCustomModelMode, setIsCustomModelMode] = useState(false);
  const [importNotice, setImportNotice] = useState(null);

  // Form Fields for the currently edited endpoint
  const [selectedProviderId, setSelectedProviderId] = useState('kie');
  const [formName, setFormName] = useState('Kie.ai');
  const [formEndpoint, setFormEndpoint] = useState('https://api.kie.ai/openai/v1/chat/completions');
  const [formImgEndpoint, setFormImgEndpoint] = useState('https://api.kie.ai/api/v1/jobs/createTask');
  const [formApiKey, setFormApiKey] = useState(settings?.keys?.kie || settings?.apiKey || '');
  const [formCapabilities, setFormCapabilities] = useState(['chat', 'image']);
  const [formCustomPrompt, setFormCustomPrompt] = useState('');
  const [formDefaultModel, setFormDefaultModel] = useState('gpt-5-2');
  const [formDefaultImgModel, setFormDefaultImgModel] = useState('4o-image-api');

  // Modell-Optionen für das Dropdown
  const modelOptions = useMemo(() => {
    const presets = PROVIDER_MODEL_PRESETS[selectedProviderId] || PROVIDER_MODEL_PRESETS['custom'] || [];
    const list = presets.map(p => ({ ...p }));

    const epCached = providerModelsCache?.[editingEndpointId]?.chatModels;
    const provCached = providerModelsCache?.[selectedProviderId]?.chatModels;
    const cachedList = Array.isArray(epCached) ? epCached : (Array.isArray(provCached) ? provCached : []);

    cachedList.forEach(m => {
      if (!list.some(item => item.value === m.id)) {
        list.push({
          value: m.id,
          label: m.name || m.label || m.id,
          sublabel: m.desc || m.category || 'Vom Provider geladen',
          pricing: m.pricing
        });
      }
    });

    if (formDefaultModel && !list.some(item => item.value === formDefaultModel)) {
      list.unshift({
        value: formDefaultModel,
        label: formDefaultModel,
        sublabel: 'Aktuell eingetragen'
      });
    }

    return list;
  }, [selectedProviderId, providerModelsCache, editingEndpointId, formDefaultModel]);

  // Diagnostics & Live Health Check state
  const [testStatus, setTestStatus] = useState(null); // { loading, success, message, latencyMs }
  const [healthStatusMap, setHealthStatusMap] = useState({}); // { [epId]: { loading, success, message, latencyMs } }

  // Sync state whenever settings modal opens
  useEffect(() => {
    if (isSettingsOpen) {
      // Default to editing the current primary endpoint
      const epList = (endpoints || []).filter(Boolean);
      const primaryEp = epList.find(e => e?.id === primaryEndpointId) || epList[0];
      if (primaryEp) {
        loadEndpointIntoWizard(primaryEp);
      } else {
        resetWizardToNew('kie');
      }
      setTestStatus(null);
    }
  }, [isSettingsOpen]);

  if (!isSettingsOpen) return null;

  // Load an existing endpoint into the wizard for editing
  const loadEndpointIntoWizard = (ep) => {
    setEditingEndpointId(ep.id);
    setSelectedProviderId(ep.type || (ep.endpoint?.includes('kie.ai') ? 'kie' : 'custom'));
    setFormName(ep.name || 'Endpoint');
    setFormEndpoint(ep.endpoint || '');
    setFormImgEndpoint(ep.imgEndpoint || '');
    setFormApiKey(ep.apiKey || (ep.id === 'kie' ? settings.keys?.kie : '') || '');
    setFormCapabilities(Array.isArray(ep.capabilities) && ep.capabilities.length > 0 ? ep.capabilities : ['chat']);
    setFormCustomPrompt(ep.customPrompt || '');
    setFormDefaultModel(ep.defaultModel || 'gpt-4o');
    setFormDefaultImgModel(ep.defaultImgModel || '4o-image-api');
    setWizardStep(1);
    setTestStatus(null);
  };

  // Reset wizard to create a fresh new endpoint
  const resetWizardToNew = (presetId = 'kie') => {
    const preset = PROVIDER_OPTIONS.find(p => p.id === presetId) || PROVIDER_OPTIONS[0];
    setEditingEndpointId(null);
    setSelectedProviderId(preset.id);
    setFormName(preset.name);
    setFormEndpoint(preset.endpoint);
    setFormImgEndpoint(preset.imgEndpoint || '');
    setFormApiKey('');
    setFormCapabilities(preset.defaultCapabilities || ['chat']);
    setFormCustomPrompt('');
    setFormDefaultModel(preset.defaultModel || 'gpt-4o');
    setFormDefaultImgModel(preset.defaultImgModel || '4o-image-api');
    setWizardStep(1);
    setTestStatus(null);
  };

  // When changing provider dropdown in Step 1
  const handleProviderSelectChange = (newProvId) => {
    setSelectedProviderId(newProvId);
    const preset = PROVIDER_OPTIONS.find(p => p.id === newProvId);
    if (preset) {
      if (!editingEndpointId || formName === PROVIDER_OPTIONS.find(p => p.id === selectedProviderId)?.name) {
        setFormName(preset.name);
      }
      setFormEndpoint(preset.endpoint);
      setFormImgEndpoint(preset.imgEndpoint || '');
      setFormCapabilities(preset.defaultCapabilities || ['chat']);
      setFormDefaultModel(preset.defaultModel || 'gpt-4o');
      setFormDefaultImgModel(preset.defaultImgModel || '4o-image-api');
      if (newProvId === 'kie' && settings.keys?.kie) {
        setFormApiKey(settings.keys.kie);
      } else if (newProvId === 'groq' && settings.keys?.groq) {
        setFormApiKey(settings.keys.groq);
      } else if (newProvId === 'openai' && settings.keys?.openai) {
        setFormApiKey(settings.keys.openai);
      } else if (newProvId === 'requesty' && settings.keys?.requesty) {
        setFormApiKey(settings.keys.requesty);
      }
    }
  };

  // Toggle a capability badge
  const toggleCapability = (capId) => {
    setFormCapabilities(prev => {
      if (prev.includes(capId)) {
        if (prev.length <= 1) return prev; // keep at least one
        return prev.filter(c => c !== capId);
      } else {
        return [...prev, capId];
      }
    });
  };

  // Run model-independent connection test for current wizard form
  const runWizardTest = async () => {
    setTestStatus({ loading: true, message: 'Verbindung wird geprüft...' });
    try {
      const res = await testProviderConnection({
        endpoint: formEndpoint,
        apiKey: formApiKey,
        model: formDefaultModel,
        type: 'chat',
        corsMode: 'auto'
      });
      setTestStatus({
        loading: false,
        success: res.success,
        message: res.message,
        latencyMs: res.latencyMs
      });
    } catch (err) {
      setTestStatus({
        loading: false,
        success: false,
        message: err.message || 'Verbindungsfehler'
      });
    }
  };

  // Run live health check for any profile card directly
  const runProfileHealthCheck = async (ep, e) => {
    if (e) e.stopPropagation();
    setHealthStatusMap(prev => ({
      ...prev,
      [ep.id]: { loading: true, message: 'Prüfe...' }
    }));
    try {
      const res = await testProviderConnection({
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        model: ep.defaultModel,
        type: 'chat',
        corsMode: 'auto'
      });
      setHealthStatusMap(prev => ({
        ...prev,
        [ep.id]: {
          loading: false,
          success: res.success,
          message: res.message,
          latencyMs: res.latencyMs
        }
      }));
    } catch (err) {
      setHealthStatusMap(prev => ({
        ...prev,
        [ep.id]: {
          loading: false,
          success: false,
          message: err.message || 'Verbindungsfehler'
        }
      }));
    }
  };

  // Save current wizard form as endpoint
  const handleSaveEndpoint = () => {
    if (!formEndpoint || !formEndpoint.trim()) {
      alert('Bitte gib eine gültige Endpoint-URL an.');
      return;
    }

    const endpointObj = {
      id: editingEndpointId || `${selectedProviderId}_${Date.now()}`,
      name: (formName || 'Endpoint').trim(),
      endpoint: formEndpoint.trim(),
      imgEndpoint: (formImgEndpoint || '').trim(),
      apiKey: (formApiKey || '').trim(),
      defaultModel: formDefaultModel || 'gpt-4o',
      defaultImgModel: formDefaultImgModel || '4o-image-api',
      type: selectedProviderId,
      capabilities: formCapabilities,
      customPrompt: formCustomPrompt.trim()
    };

    if (editingEndpointId) {
      updateEndpoint(editingEndpointId, endpointObj);
      setImportNotice({ success: true, message: `Profil "${endpointObj.name}" erfolgreich aktualisiert!` });
    } else {
      addEndpoint(endpointObj);
      setEditingEndpointId(endpointObj.id);
      setImportNotice({ success: true, message: `Neues Profil "${endpointObj.name}" erfolgreich angelegt!` });
    }

    // Also sync keys in global settings
    if (selectedProviderId === 'kie') {
      updateSettings({
        ...settings,
        apiKey: endpointObj.apiKey,
        keys: { ...settings.keys, kie: endpointObj.apiKey }
      });
    } else if (selectedProviderId === 'groq') {
      updateSettings({
        ...settings,
        keys: { ...settings.keys, groq: endpointObj.apiKey, custom: endpointObj.apiKey }
      });
    } else if (selectedProviderId === 'openai') {
      updateSettings({
        ...settings,
        keys: { ...settings.keys, openai: endpointObj.apiKey }
      });
    } else if (selectedProviderId === 'requesty') {
      updateSettings({
        ...settings,
        keys: { ...settings.keys, requesty: endpointObj.apiKey }
      });
    }

    setTimeout(() => setImportNotice(null), 3500);
  };

  // Export all configuration
  const handleExport = () => {
    const exportData = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      endpoints,
      primaryEndpointId,
      secondaryEndpointId,
      imageEndpointId,
      settings
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `byokspace-endpoints-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Import configuration
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (Array.isArray(parsed.endpoints) && parsed.endpoints.length > 0) {
          setEndpoints(parsed.endpoints);
          localStorage.setItem('vibe_endpoints_v3', JSON.stringify(parsed.endpoints));
        }
        if (parsed.primaryEndpointId) setPrimaryEndpointId(parsed.primaryEndpointId);
        if (parsed.secondaryEndpointId) setSecondaryEndpointId(parsed.secondaryEndpointId);
        if (parsed.imageEndpointId) setImageEndpointId(parsed.imageEndpointId);
        if (parsed.settings) updateSettings(parsed.settings);

        setImportNotice({ success: true, message: 'Konfiguration erfolgreich importiert!' });
        setTimeout(() => setImportNotice(null), 4000);
      } catch (err) {
        setImportNotice({ success: false, message: 'Fehler beim Parsen der Datei: ' + err.message });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const currentProviderObj = PROVIDER_OPTIONS.find(p => p.id === selectedProviderId) || PROVIDER_OPTIONS[0];
  const isLocalEndpoint = (formEndpoint || '').includes('localhost') || (formEndpoint || '').includes('127.0.0.1');

  return (
    <div
      onClick={() => setIsSettingsOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 animate-fade-in select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#101118] border border-ide-border rounded-2xl w-full max-w-5xl h-[92vh] max-h-[920px] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Modal Top Header */}
        <div className="px-5 py-3 border-b border-ide-border/80 bg-ide-panel/90 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-teal-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                KI-Provider & API-Endpunkte Setup
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  Multistep Wizard & Profile
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                Konfiguriere mehrere API-Endpunkte gleichzeitig, weise Vorab-Prompts zu und prüfe Latenz & Erreichbarkeit.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              title="Einstellungen & Endpunkte als Backup exportieren"
              className="px-2.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <label
              title="Endpunkte aus Backup-JSON wiederherstellen"
              className="px-2.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Import</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {importNotice && (
          <div className={`px-5 py-2 text-xs flex items-center gap-2 border-b flex-shrink-0 ${
            importNotice.success
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/15 border-red-500/30 text-red-300'
          }`}>
            {importNotice.success ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{importNotice.message}</span>
          </div>
        )}

        {/* Main Content (Scrollable Container containing Wizard on Top + Profiles below) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 select-text">
          {/* SECTION 1: THE MULTISTEP WIZARD */}
          <div className="bg-ide-panel/70 border border-ide-border rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
            {/* Wizard Header Bar & Steps Indicator */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ide-border/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-white">
                    {editingEndpointId ? `Profil bearbeiten: ${formName}` : 'Neuen API-Endpunkt einrichten'}
                  </span>
                  {editingEndpointId && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 font-medium">
                      Bearbeitungsmodus
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  Schritt {wizardStep} von 4: {
                    wizardStep === 1 ? 'API-Provider & Name wählen' :
                    wizardStep === 2 ? 'Endpunkt-URLs & Zugangsdaten' :
                    wizardStep === 3 ? 'Können (Einsatzzweck) & Vorab-Prompt' :
                    'Live Health Check & Speichern'
                  }
                </div>
              </div>

              {/* Step Pills */}
              <div className="flex items-center gap-1.5 select-none">
                {[
                  { num: 1, label: 'Provider' },
                  { num: 2, label: 'Zugang' },
                  { num: 3, label: 'Können & Prompt' },
                  { num: 4, label: 'Test & Speichern' }
                ].map(s => {
                  const isActive = wizardStep === s.num;
                  const isDone = wizardStep > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setWizardStep(s.num)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-purple-600 text-white shadow-sm'
                          : isDone
                          ? 'bg-purple-500/15 text-purple-300 hover:bg-purple-500/25'
                          : 'bg-ide-card text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isActive ? 'bg-white text-purple-700' : isDone ? 'bg-purple-500/30 text-purple-200' : 'bg-gray-800 text-gray-400'
                      }`}>
                        {isDone ? '✓' : s.num}
                      </span>
                      <span className="hidden md:inline">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 1: PROVIDER DROPDOWN & NAME */}
            {wizardStep === 1 && (
              <div className="space-y-4 pt-1 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Provider Selection Dropdown */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      <span>API-Provider auswählen:</span>
                    </label>
                    <div className="relative">
                      <select
                        value={selectedProviderId}
                        onChange={(e) => handleProviderSelectChange(e.target.value)}
                        className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-medium text-xs focus:outline-none focus:border-purple-500 cursor-pointer appearance-none pr-8"
                      >
                        {PROVIDER_OPTIONS.map(prov => (
                          <option key={prov.id} value={prov.id} className="bg-ide-panel text-white py-1">
                            {prov.icon} {prov.name} ({prov.tag})
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
                        ▼
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Wähle deinen Dienst aus. URLs und Standards werden automatisch vorausgefüllt.
                    </p>
                  </div>

                  {/* Profile Display Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                      <span>Profilname / Bezeichnung:</span>
                    </label>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="z.B. Kie.ai, Groq High-Speed, Ollama Lokal..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                    <p className="text-[11px] text-gray-400">
                      Wird in der Chat-Leiste und den Antwort-Badges angezeigt.
                    </p>
                  </div>
                </div>

                {/* Provider Quick Info Box */}
                <div className="p-3 rounded-lg bg-ide-card/50 border border-ide-border flex items-start gap-3 text-xs">
                  <span className="text-2xl shrink-0">{currentProviderObj.icon}</span>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span>{currentProviderObj.name}</span>
                      <span className="text-[10px] px-2 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                        {currentProviderObj.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      {currentProviderObj.keyHint}
                    </p>
                  </div>
                </div>

                {/* Step 1 Actions */}
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <span>Weiter: Zugangsdaten & Endpunkte</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: ENDPOINT URLS & API KEYS */}
            {wizardStep === 2 && (
              <div className="space-y-4 pt-1 animate-fade-in">
                <div className="space-y-3">
                  {/* Chat URL */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-400" />
                      <span>Chat Completion Endpoint URL:</span>
                    </label>
                    <input
                      type="text"
                      value={formEndpoint}
                      onChange={(e) => setFormEndpoint(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* API Key */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-emerald-400" />
                        <span>API-Key / Token:</span>
                      </label>
                      {currentProviderObj.docsUrl && (
                        <a
                          href={currentProviderObj.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-purple-400 hover:underline flex items-center gap-1"
                        >
                          <span>Key holen</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={formApiKey}
                        onChange={(e) => setFormApiKey(e.target.value)}
                        placeholder={isLocalEndpoint ? 'Optional bei lokalen Modellen' : 'sk-... oder Token eingeben'}
                        className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey(!showKey)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                        title={showKey ? 'Verstecken' : 'Anzeigen'}
                      >
                        {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Standard Chat Model */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        <span>Standard-Modell-ID:</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsCustomModelMode(!isCustomModelMode)}
                        className="text-[10px] text-purple-400 hover:text-purple-300 font-medium transition-colors"
                      >
                        {isCustomModelMode ? '‹ Aus Dropdown-Liste wählen' : 'Manuelle ID tippen ›'}
                      </button>
                    </div>

                    {isCustomModelMode ? (
                      <input
                        type="text"
                        value={formDefaultModel}
                        onChange={(e) => setFormDefaultModel(e.target.value)}
                        placeholder="z.B. gemini-2.5-flash, gpt-4o, claude-3-7-sonnet..."
                        className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                      />
                    ) : (
                      <SearchableSelect
                        value={formDefaultModel}
                        onChange={(val) => setFormDefaultModel(val)}
                        options={modelOptions}
                        placeholder="Standard-Modell wählen..."
                        searchPlaceholder="Modell durchsuchen..."
                        colorTheme="violet"
                        className="w-full font-mono text-xs"
                      />
                    )}
                  </div>

                  {/* Optional Image Endpoint */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                      <span>Bildgenerierungs-Endpoint (optional):</span>
                    </label>
                    <input
                      type="text"
                      value={formImgEndpoint}
                      onChange={(e) => setFormImgEndpoint(e.target.value)}
                      placeholder="https://... (nur falls Bildgenerierung über diesen Provider läuft)"
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* Step 2 Actions */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Zurück</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <span>Weiter: Können & Vorab-Prompt</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: KÖNNEN (CAPABILITIES) & VORAB-PROMPT */}
            {wizardStep === 3 && (
              <div className="space-y-4 pt-1 animate-fade-in">
                {/* Capabilities ("Können") selection */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Können / Einsatzzwecke dieser API:</span>
                  </label>
                  <p className="text-[11px] text-gray-400">
                    Wähle aus, für welche Aufgaben du diese API in Byokspace nutzen möchtest:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1">
                    {CAPABILITY_OPTIONS.map(cap => {
                      const isSelected = formCapabilities.includes(cap.id);
                      return (
                        <button
                          key={cap.id}
                          type="button"
                          onClick={() => toggleCapability(cap.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between select-none ${
                            isSelected
                              ? 'bg-purple-600/15 border-purple-500/50 shadow-sm ring-1 ring-purple-500/30'
                              : 'bg-ide-card/50 border-ide-border hover:border-gray-500 text-gray-400'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xl">{cap.icon}</span>
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                              isSelected ? 'bg-purple-600 border-purple-400 text-white' : 'border-gray-600 text-transparent'
                            }`}>
                              ✓
                            </div>
                          </div>
                          <div>
                            <div className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                              {cap.label}
                            </div>
                            <div className="text-[9px] text-gray-400 leading-tight mt-0.5">
                              {cap.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom System-Prompt for this specific Endpoint */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                      <span>Endpoint-Vorab-Prompt (auf den diese API zuerst hört):</span>
                    </label>
                    <span className="text-[10px] text-gray-400">Optional</span>
                  </div>
                  <textarea
                    rows={4}
                    value={formCustomPrompt}
                    onChange={(e) => setFormCustomPrompt(e.target.value)}
                    placeholder="z.B.: Du agierst als spezialisierter Lead-Architekt für TypeScript & Rust. Liefere stets präzisen, modularen Code mit Tests und erkläre Kernentscheidungen prägnant auf Deutsch."
                    className="w-full bg-ide-card border border-ide-border rounded-lg p-3 text-white text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
                  />
                  <p className="text-[11px] text-gray-400">
                    💡 Dieser Vorab-Prompt wird jedem Aufruf an diese API als primäre System-Instruktion vorangestellt. Ideal für spezialisierte Rollen oder Verhaltensregeln.
                  </p>
                </div>

                {/* Step 3 Actions */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Zurück</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(4)}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <span>Weiter: Test & Speichern</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: MODEL-AGNOSTIC HEALTH CHECK & SAVE */}
            {wizardStep === 4 && (
              <div className="space-y-4 pt-1 animate-fade-in">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Modell-unabhängige Verbindungsprüfung & Live Health Check:</span>
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Prüfe die Erreichbarkeit und Autorisierung deines Endpunkts direkt, ohne vorher ein bestimmtes Modell auswählen zu müssen.
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={runWizardTest}
                      className="px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-2 transition-colors shadow-sm"
                    >
                      {testStatus?.loading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                          <span>Prüfe Verbindung...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-amber-300" />
                          <span>Verbindung jetzt testen (Live Ping)</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Test Status Feedback Card */}
                  {testStatus && (
                    <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-fade-in mt-2 ${
                      testStatus.loading
                        ? 'bg-ide-card/60 border-ide-border text-gray-300'
                        : testStatus.success
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-red-500/15 border-red-500/40 text-red-300'
                    }`}>
                      {testStatus.loading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-purple-400 shrink-0 mt-0.5" />
                      ) : testStatus.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-0.5">
                        <div className="font-semibold">
                          {testStatus.loading ? 'Prüfung läuft...' : testStatus.success ? 'Erfolgreich verbunden!' : 'Verbindungsfehler'}
                        </div>
                        <div className="text-[11px] opacity-90">{testStatus.message}</div>
                        {testStatus.latencyMs !== undefined && (
                          <div className="text-[10px] text-gray-400 font-mono mt-1">
                            Latenz: {testStatus.latencyMs} ms
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Summary Box */}
                <div className="p-3.5 rounded-xl bg-ide-card/60 border border-ide-border text-xs space-y-1.5">
                  <div className="font-semibold text-white">Zusammenfassung des Profils:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-300">
                    <div><span className="text-gray-500">Name:</span> {formName}</div>
                    <div><span className="text-gray-500">Provider:</span> {currentProviderObj.name}</div>
                    <div className="truncate"><span className="text-gray-500">Endpoint:</span> {formEndpoint}</div>
                    <div>
                      <span className="text-gray-500">Können:</span> {formCapabilities.join(', ')}
                    </div>
                    {formCustomPrompt && (
                      <div className="col-span-1 sm:col-span-2 text-[10px] text-purple-300 bg-purple-500/10 p-2 rounded border border-purple-500/20">
                        <span className="font-semibold">Vorab-Prompt:</span> {formCustomPrompt.slice(0, 120)}{formCustomPrompt.length > 120 ? '...' : ''}
                      </div>
                    )}
                  </div>
                </div>

                {/* Step 4 Actions */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Zurück</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => resetWizardToNew('kie')}
                      className="px-3.5 py-2 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium transition-colors"
                    >
                      + Neues Profil beginnen
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveEndpoint}
                      className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingEndpointId ? 'Profil aktualisieren' : 'Als Profil speichern'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 2: SAVED API PROFILES (DIRECTLY BELOW THE WIZARD) */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-ide-border/60 pb-2">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  Gespeicherte API-Profile ({(endpoints || []).length})
                </h3>
                <p className="text-xs text-gray-400">
                  Klicke auf ein Profil, um es oben im Wizard zu bearbeiten, oder weise es per 1-Klick M1, M2 oder dem Bild-Studio zu.
                </p>
              </div>

              <button
                type="button"
                onClick={() => resetWizardToNew('kie')}
                className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Neues Profil</span>
              </button>
            </div>

            {/* Profile Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              {(endpoints || []).filter(Boolean).map((ep) => {
                const isEditing = editingEndpointId === ep.id;
                const isM1 = primaryEndpointId === ep.id;
                const isM2 = secondaryEndpointId === ep.id;
                const isImg = imageEndpointId === ep.id;
                const epProvider = PROVIDER_OPTIONS.find(p => p.id === ep.type) || { icon: '🌐', name: ep.name };
                const epHealth = healthStatusMap[ep.id];
                const caps = Array.isArray(ep.capabilities) && ep.capabilities.length > 0 ? ep.capabilities : ['chat'];

                return (
                  <div
                    key={ep.id}
                    onClick={() => loadEndpointIntoWizard(ep)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isEditing
                        ? 'bg-ide-card border-purple-500 shadow-md ring-2 ring-purple-500/40'
                        : isM1 || isM2
                        ? 'bg-ide-card/80 border-ide-accent/40 hover:border-ide-accent'
                        : 'bg-ide-card/50 border-ide-border hover:border-gray-500 hover:bg-ide-card'
                    }`}
                  >
                    <div>
                      {/* Top Row: Icon, Name & Delete */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{epProvider.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <span className="truncate">{ep.name}</span>
                              {isEditing && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-mono shrink-0">
                                  Wird bearbeitet
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-400 font-mono truncate max-w-[200px]">
                              {ep.endpoint ? ep.endpoint.replace('https://', '').replace('http://', '') : 'Kein Endpoint'}
                            </div>
                          </div>
                        </div>

                        {(endpoints || []).length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm(`Endpoint-Profil "${ep.name}" wirklich löschen?`)) {
                                deleteEndpoint(ep.id);
                                if (editingEndpointId === ep.id) {
                                  resetWizardToNew('kie');
                                }
                              }
                            }}
                            title="Profil löschen"
                            className="p-1 text-gray-500 hover:text-red-400 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Capabilities Badges */}
                      <div className="flex flex-wrap gap-1 my-2">
                        {caps.map(cId => {
                          const cMeta = CAPABILITY_OPTIONS.find(c => c.id === cId) || { label: cId, icon: '•' };
                          return (
                            <span
                              key={cId}
                              className="text-[9px] px-1.5 py-0.5 rounded bg-ide-subpanel text-gray-300 border border-ide-border flex items-center gap-1"
                            >
                              <span>{cMeta.icon}</span>
                              <span>{cMeta.label.split(' ')[0]}</span>
                            </span>
                          );
                        })}
                        {ep.customPrompt && (
                          <span
                            className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-medium"
                            title={ep.customPrompt}
                          >
                            📝 Prompt aktiv
                          </span>
                        )}
                      </div>

                      {/* Role Badges */}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {isM1 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-medium border border-blue-500/40">
                            🟢 M1 (Primär)
                          </span>
                        )}
                        {isM2 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/40">
                            🔵 M2 (Duo/Simultan)
                          </span>
                        )}
                        {isImg && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 font-medium border border-pink-500/40">
                            🟣 Bild-Studio
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Actions & Live Health Diagnostic */}
                    <div className="pt-3 mt-3 border-t border-ide-border/50 flex flex-wrap items-center justify-between gap-1.5 select-none">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPrimaryEndpointId(ep.id);
                          }}
                          className={`text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${
                            isM1
                              ? 'bg-blue-600 text-white'
                              : 'bg-ide-subpanel text-gray-300 hover:bg-blue-600 hover:text-white'
                          }`}
                          title="Als Modell 1 (Primär) setzen"
                        >
                          {isM1 ? 'Aktiv M1' : 'Als M1'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSecondaryEndpointId(ep.id);
                          }}
                          className={`text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${
                            isM2
                              ? 'bg-emerald-600 text-white'
                              : 'bg-ide-subpanel text-gray-300 hover:bg-emerald-600 hover:text-white'
                          }`}
                          title="Als Modell 2 (Duo & Simultan) setzen"
                        >
                          {isM2 ? 'Aktiv M2' : 'Als M2'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setImageEndpointId(ep.id);
                          }}
                          className={`text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${
                            isImg
                              ? 'bg-pink-600 text-white'
                              : 'bg-ide-subpanel text-gray-300 hover:bg-pink-600 hover:text-white'
                          }`}
                          title="Für Bild-Studio setzen"
                        >
                          {isImg ? 'Aktiv Bild' : 'Bild-EP'}
                        </button>
                      </div>

                      {/* Live Health Ping Button & Status */}
                      <div className="flex items-center gap-1.5">
                        {epHealth && !epHealth.loading && (
                          <span className={`text-[10px] font-mono flex items-center gap-0.5 ${
                            epHealth.success ? 'text-emerald-400' : 'text-red-400'
                          }`}>
                            <span>{epHealth.success ? '🟢' : '🔴'}</span>
                            {epHealth.latencyMs !== undefined && <span>{epHealth.latencyMs}ms</span>}
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={epHealth?.loading}
                          onClick={(e) => runProfileHealthCheck(ep, e)}
                          className="text-[10px] px-2 py-0.5 rounded bg-ide-panel text-gray-300 hover:text-amber-300 hover:bg-ide-subpanel border border-ide-border transition-colors flex items-center gap-1"
                          title="Verbindung jetzt prüfen"
                        >
                          {epHealth?.loading ? (
                            <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                          ) : (
                            <Zap className="w-3 h-3 text-amber-400" />
                          )}
                          <span>Ping</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-5 py-3 border-t border-ide-border/80 bg-ide-panel/90 flex items-center justify-between flex-shrink-0">
          <div className="text-[11px] text-gray-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
            <span>Alle Endpunkte, Prompts und Schlüssel werden sicher lokal in deinem Browser gespeichert.</span>
          </div>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-ide-card hover:bg-ide-subpanel border border-ide-border text-white text-xs font-medium transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
