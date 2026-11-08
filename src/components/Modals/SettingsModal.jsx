import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { testProviderConnection } from '../../utils/api';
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
  Sliders,
  Cpu,
  Layers,
  ExternalLink,
  Eye,
  EyeOff,
  Zap,
  Check,
  Server,
  ArrowRight,
  ArrowLeft,
  Download,
  Upload,
  Plus,
  Trash2,
  Info,
  ShieldCheck,
  FileText,
  HardDrive
} from 'lucide-react';
import SafetensorPanel from '../ImageStudio/SafetensorPanel';

const WIZARD_PROVIDERS = [
  {
    id: 'kie',
    name: 'Kie.ai Universal AI',
    tag: 'All-in-One Gateway',
    color: 'from-blue-500/20 to-indigo-500/10 border-blue-500/40 text-blue-400',
    badgeColor: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    icon: '✨',
    description: 'Alle modernen KI-Modelle (GPT-5.2, Claude 3.7, Gemini 3.1 Pro, DeepSeek R1 & modernste Bildgenerierung) über einen einzigen Kie.ai API-Key.',
    docsUrl: 'https://kie.ai/api-key',
    keyHint: 'Deinen persönlichen Kie.ai API-Key findest du auf kie.ai/api-key.'
  },
  {
    id: 'custom',
    name: 'Custom / Eigener Endpoint',
    tag: 'OpenAI-kompatibel',
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-400',
    badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    icon: '🌐',
    description: 'Beliebige OpenAI-kompatible Chat-Endpunkte (Requesty, OpenRouter, Groq, Ollama, vLLM, LM Studio oder eigene Proxies).',
    docsUrl: '',
    keyHint: 'API-Key für deinen Endpunkt (bei lokalen Modellen wie Ollama optional).'
  },
  {
    id: 'requesty',
    name: 'Requesty Router',
    tag: 'LLM & Code Router',
    color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-400',
    badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    icon: '🚀',
    description: 'Requesty AI Router mit voller Modellvielfalt (inkl. gpt-6.1-terra, Claude 3.7, GPT-4o) über router.requesty.ai.',
    docsUrl: 'https://requesty.ai',
    keyHint: 'Deinen Requesty API-Key findest du im Requesty Dashboard.'
  }
];

export default function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    settings,
    updateSettings,
    providerModelsCache,
    isLoadingModels,
    syncProviderModels,
    requestyApprovedModels,
    requestyApprovedImageModels,
    isLoadingRequestyModels,
    syncRequestyModels,
    customSafetensors
  } = useApp();

  const [formData, setFormData] = useState(settings);
  const [activeTab, setActiveTab] = useState('wizard'); // 'wizard' | 'cards' | 'keys' | 'endpoints' | 'diagnostics'

  // Wizard Multistep state
  // Step 1: Provider Selection
  // Step 2: Credentials (Key / Account ID)
  // Step 3: Model Configuration
  // Step 4: Verification & Test Ping
  // Step 5: Finished & Add as Card
  const [wizardStep, setWizardStep] = useState(1);
  const [selectedWizardId, setSelectedWizardId] = useState('kie');

  // Kie.ai wizard sub-state (Primary & Exclusive)
  const [kieKey, setKieKey] = useState(settings.keys?.kie || settings.apiKey || '');
  const [kieChatModel, setKieChatModel] = useState(() => {
    const cur = settings.model;
    if (!cur || cur === 'gpt-5.2' || cur.includes('/') || cur.startsWith('@cf/')) return 'gpt-5-2';
    return cur;
  });
  const [kieImgModel, setKieImgModel] = useState(settings.defaultImgModel || '4o-image-api');

  // Cloudflare wizard sub-state
  const [cfMode, setCfMode] = useState('direct'); // 'direct' | 'gateway'
  const [cfAccountId, setCfAccountId] = useState(settings.keys?.cloudflareAccount || '');
  const [cfToken, setCfToken] = useState(settings.keys?.cloudflareToken || '');
  const [cfGatewayName, setCfGatewayName] = useState(settings.keys?.cloudflareGateway || 'my-gateway');
  const [cfChatModel, setCfChatModel] = useState('@cf/meta/llama-3.3-70b-instruct');
  const [cfImgModel, setCfImgModel] = useState('@cf/black-forest-labs/flux-1-schnell');

  // OpenAI wizard sub-state
  const [openAiKey, setOpenAiKey] = useState(settings.keys?.openai || '');
  const [openAiChatModel, setOpenAiChatModel] = useState('gpt-4o-mini');
  const [openAiImgModel, setOpenAiImgModel] = useState('dall-e-3');

  // Requesty wizard sub-state
  const [requestyKey, setRequestyKey] = useState(settings.keys?.requesty || '');
  const [requestyChatModel, setRequestyChatModel] = useState('openai/gpt-4o-mini');
  const [requestyImgModel, setRequestyImgModel] = useState(
    settings.imgEndpoint?.includes('requesty.ai') && settings.defaultImgModel && settings.defaultImgModel !== 'dall-e-3'
      ? settings.defaultImgModel
      : 'azure/openai/gpt-image-1'
  );

  // Stability wizard sub-state
  const [stabilityKey, setStabilityKey] = useState(settings.keys?.stability || '');
  const [stabilityImgModel, setStabilityImgModel] = useState('sdxl-1.0');

  // Anthropic wizard sub-state
  const [anthropicKey, setAnthropicKey] = useState(settings.keys?.anthropic || '');
  const [anthropicChatModel, setAnthropicChatModel] = useState('claude-3-5-sonnet-20241022');

  // DeepSeek wizard sub-state
  const [deepseekKey, setDeepseekKey] = useState(settings.keys?.deepseek || '');
  const [deepseekChatModel, setDeepseekChatModel] = useState('deepseek-chat');

  // Civitai wizard sub-state
  const [civitaiKey, setCivitaiKey] = useState(settings.keys?.civitai || '');

  // Custom wizard sub-state
  const [customKey, setCustomKey] = useState(settings.keys?.custom || '');
  const [customEndpoint, setCustomEndpoint] = useState(settings.endpoint || '');
  const [customImgEndpoint, setCustomImgEndpoint] = useState(settings.imgEndpoint || '');
  const [customChatModel, setCustomChatModel] = useState(settings.model || '');
  const [customImgModel, setCustomImgModel] = useState(settings.defaultImgModel || '');

  // Saved Provider Profiles / Cards
  const [savedProfiles, setSavedProfiles] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_configured_profiles');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Diagnostics test states
  const [testStatus, setTestStatus] = useState(null); // { loading: boolean, success: boolean, message: string, latencyMs?: number, type?: string }
  const [showKey, setShowKey] = useState(false);
  const [importNotice, setImportNotice] = useState(null);

  // Cached Provider Models helpers
  const kieChatList = providerModelsCache?.kie?.chatModels || [
    { id: 'gpt-5-2', label: 'GPT-5.2 (Kie.ai Universal)' },
    { id: 'gpt-4o', label: 'GPT-4o (Kie.ai Direct)' },
    { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet (Kie.ai)' },
    { id: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet (Kie.ai)' },
    { id: 'gemini-3.1-pro', label: 'Gemini 3.1 Pro (Kie.ai)' },
    { id: 'deepseek-r1', label: 'DeepSeek R1 (Kie.ai Reasoner)' },
    { id: 'deepseek-v3', label: 'DeepSeek V3 (Kie.ai Chat)' },
    { id: 'grok-3', label: 'Grok 3 (Kie.ai xAI)' }
  ];
  const kieImgList = providerModelsCache?.kie?.imageModels || [
    { id: '4o-image-api', label: '4o Image API (Kie.ai)' },
    { id: 'flux-kontext', label: 'Flux Kontext (Kie.ai)' },
    { id: 'gpt-image/1.5-text-to-image', label: 'GPT Image 1.5 (Kie.ai)' },
    { id: 'nano-banana-pro', label: 'Nano Banana Pro (Kie.ai)' },
    { id: 'seedream', label: 'Seedream (Kie.ai)' },
    { id: 'flux-1-schnell', label: 'Flux 1 Schnell (Kie.ai)' }
  ];
  const cfChatList = providerModelsCache?.cloudflare?.chatModels || [];
  const cfImgList = providerModelsCache?.cloudflare?.imageModels || [];
  const openAiChatList = providerModelsCache?.openai?.chatModels || [];
  const openAiImgList = providerModelsCache?.openai?.imageModels || [];
  const anthropicChatList = providerModelsCache?.anthropic?.chatModels || [];
  const deepseekChatList = providerModelsCache?.deepseek?.chatModels || [];
  const customChatList = providerModelsCache?.custom?.chatModels || [];

  // Sync state whenever settings modal opens
  useEffect(() => {
    if (isSettingsOpen) {
      setFormData(settings);
      setKieKey(settings.keys?.kie || settings.apiKey || '');
      const cur = settings.model;
      setKieChatModel((!cur || cur === 'gpt-5.2' || cur.includes('/') || cur.startsWith('@cf/')) ? 'gpt-5-2' : cur);
      setKieImgModel(settings.defaultImgModel || '4o-image-api');
      setSelectedWizardId('kie');
      setCfAccountId(settings.keys?.cloudflareAccount || '');
      setCfToken(settings.keys?.cloudflareToken || '');
      setCfGatewayName(settings.keys?.cloudflareGateway || 'my-gateway');
      setOpenAiKey(settings.keys?.openai || '');
      setRequestyKey(settings.keys?.requesty || '');
      setStabilityKey(settings.keys?.stability || '');
      setCivitaiKey(settings.keys?.civitai || '');
      setAnthropicKey(settings.keys?.anthropic || '');
      setDeepseekKey(settings.keys?.deepseek || '');
      setCustomKey(settings.keys?.custom || '');
      setCustomEndpoint(settings.endpoint || '');
      setCustomImgEndpoint(settings.imgEndpoint || '');
      setCustomChatModel(settings.model || '');
      setCustomImgModel(settings.defaultImgModel || '');
      setRequestyImgModel(
        settings.imgEndpoint?.includes('requesty.ai') && settings.defaultImgModel && settings.defaultImgModel !== 'dall-e-3'
          ? settings.defaultImgModel
          : 'azure/openai/gpt-image-1'
      );
      setTestStatus(null);
      setWizardStep(1);
    }
  }, [isSettingsOpen, settings]);

  if (!isSettingsOpen) return null;

  const handleSave = () => {
    const isKie = !formData.endpoint || formData.endpoint.includes('kie.ai');
    const effectiveKie = (kieKey || formData.keys?.kie || (isKie ? formData.apiKey : '')).trim();
    const effectiveCustomKey = (customKey || formData.keys?.custom || (!isKie ? formData.apiKey : '')).trim();

    const effectiveApiKey = isKie ? (effectiveKie || formData.apiKey) : (effectiveCustomKey || formData.apiKey);
    const effectiveChatModel = formData.model || (isKie ? kieChatModel : customChatModel) || 'gpt-5-2';
    const effectiveImgModel = formData.defaultImgModel || (isKie ? kieImgModel : customImgModel) || '4o-image-api';

    const updated = {
      ...formData,
      endpoint: formData.endpoint,
      imgEndpoint: formData.imgEndpoint,
      model: effectiveChatModel,
      defaultImgModel: effectiveImgModel,
      apiKey: effectiveApiKey,
      keys: {
        ...formData.keys,
        kie: effectiveKie,
        custom: effectiveCustomKey
      }
    };
    updateSettings(updated);
    setIsSettingsOpen(false);
  };

  const saveProfilesToStorage = (profiles) => {
    setSavedProfiles(profiles);
    try {
      localStorage.setItem('vibe_configured_profiles', JSON.stringify(profiles));
    } catch (e) {
      console.warn('Could not persist profiles:', e);
    }
  };

  // Run connection test
  const runTest = async (testConfig) => {
    setTestStatus({ loading: true, message: 'Verbindung wird getestet...' });
    const isTargetKie = (testConfig.endpoint || '').includes('kie.ai') || testConfig.providerId === 'kie' || selectedWizardId === 'kie';
    try {
      const result = await testProviderConnection({
        endpoint: testConfig.endpoint,
        apiKey: testConfig.apiKey,
        model: testConfig.model,
        type: testConfig.type || 'chat',
        corsMode: 'auto'
      });
      setTestStatus({
        loading: false,
        success: result.success,
        message: result.message,
        latencyMs: result.latencyMs,
        type: testConfig.type || 'chat',
        isKie: isTargetKie || result.isKie
      });
      return result;
    } catch (err) {
      const fail = {
        loading: false,
        success: false,
        message: err.message || 'Unbekannter Testfehler',
        type: testConfig.type || 'chat',
        isKie: isTargetKie
      };
      setTestStatus(fail);
      return fail;
    }
  };

  // Get current wizard payload based on selected provider
  const getWizardPayload = () => {
    let ep = '';
    let imgEp = '';
    let key = '';
    let chatModel = '';
    let imgModel = '';
    let name = '';

    if (selectedWizardId === 'kie') {
      name = 'Kie.ai Universal AI';
      ep = 'https://api.kie.ai/openai/v1/chat/completions';
      imgEp = 'https://api.kie.ai/api/v1/jobs/createTask';
      key = kieKey.trim();
      chatModel = kieChatModel || 'gpt-5-2';
      imgModel = kieImgModel || '4o-image-api';
    } else if (selectedWizardId === 'cloudflare') {
      name = `Cloudflare (${cfMode === 'direct' ? 'Direct' : 'Gateway'})`;
      const acc = cfAccountId.trim();
      key = cfToken.trim();
      const gw = cfGatewayName.trim() || 'my-gateway';
      if (cfMode === 'direct') {
        ep = `https://api.cloudflare.com/client/v4/accounts/${acc || '{ACCOUNT_ID}'}/ai/v1/chat/completions`;
        imgEp = `https://api.cloudflare.com/client/v4/accounts/${acc || '{ACCOUNT_ID}'}/ai/run/${cfImgModel}`;
      } else {
        ep = `https://gateway.ai.cloudflare.com/v1/${acc || '{ACCOUNT_ID}'}/${gw}/compat/chat/completions`;
        imgEp = `https://gateway.ai.cloudflare.com/v1/${acc || '{ACCOUNT_ID}'}/${gw}/openai/images/generations`;
      }
      chatModel = cfChatModel;
      imgModel = cfImgModel;
    } else if (selectedWizardId === 'openai') {
      name = 'OpenAI Direct';
      ep = 'https://api.openai.com/v1/chat/completions';
      imgEp = 'https://api.openai.com/v1/images/generations';
      key = openAiKey.trim();
      chatModel = openAiChatModel;
      imgModel = openAiImgModel;
    } else if (selectedWizardId === 'requesty') {
      name = 'Requesty Router';
      ep = 'https://router.requesty.ai/v1/chat/completions';
      imgEp = 'https://router.requesty.ai/v1/images/generations';
      key = requestyKey.trim();
      chatModel = requestyChatModel;
      imgModel = (requestyImgModel === 'dall-e-3' || !requestyImgModel) ? 'azure/openai/gpt-image-1' : requestyImgModel;
    } else if (selectedWizardId === 'stability') {
      name = 'Stability AI';
      imgEp = 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image';
      key = stabilityKey.trim();
      chatModel = formData.model; // preserve chat
      imgModel = stabilityImgModel;
    } else if (selectedWizardId === 'safetensors' || selectedWizardId === 'civitai') {
      name = 'Eigene Safetensors';
      ep = formData.endpoint;
      imgEp = 'https://civitai.com/api/v1/run';
      key = civitaiKey.trim();
      chatModel = formData.model;
      imgModel = formData.defaultImgModel || 'urn:air:sdxl:checkpoint:civitai:101055@128078';
    } else if (selectedWizardId === 'anthropic') {
      name = 'Anthropic Claude';
      ep = 'https://api.anthropic.com/v1/messages';
      key = anthropicKey.trim();
      chatModel = anthropicChatModel;
      imgModel = formData.defaultImgModel;
    } else if (selectedWizardId === 'deepseek') {
      name = 'DeepSeek Direct';
      ep = 'https://api.deepseek.com/chat/completions';
      key = deepseekKey.trim();
      chatModel = deepseekChatModel;
      imgModel = formData.defaultImgModel;
    } else if (selectedWizardId === 'custom') {
      name = 'Custom Endpoint';
      ep = customEndpoint.trim() || formData.endpoint;
      imgEp = customImgEndpoint.trim() || formData.imgEndpoint;
      key = customKey.trim();
      chatModel = customChatModel.trim() || formData.model;
      imgModel = customImgModel.trim() || formData.defaultImgModel;
    }

    return {
      providerId: selectedWizardId,
      name,
      endpoint: ep,
      imgEndpoint: imgEp,
      apiKey: key,
      model: chatModel,
      defaultImgModel: imgModel
    };
  };

  // Perform Connection Test for Current Wizard Step
  const testCurrentWizardConfig = async () => {
    const payload = getWizardPayload();
    if (payload.providerId === 'cloudflare') {
      const ep = cfMode === 'direct'
        ? `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/v1/chat/completions`
        : `https://gateway.ai.cloudflare.com/v1/${cfAccountId}/${cfGatewayName}/compat/chat/completions`;
      const targetModel = cfMode === 'direct' ? cfChatModel : (cfChatModel.startsWith('workers-ai/') ? cfChatModel : `workers-ai/${cfChatModel}`);
      return await runTest({ endpoint: ep, apiKey: cfToken, model: targetModel, type: 'chat' });
    }
    if (payload.providerId === 'stability') {
      return await runTest({
        endpoint: payload.imgEndpoint,
        apiKey: payload.apiKey,
        model: payload.defaultImgModel,
        type: 'image'
      });
    }
    return await runTest({
      endpoint: payload.endpoint,
      apiKey: payload.apiKey,
      model: payload.model,
      type: 'chat'
    });
  };

  // Apply and optionally add as Card
  const applyAndSaveWizard = () => {
    const payload = getWizardPayload();
    const updatedKeys = { ...formData.keys };

    if (payload.providerId === 'kie') {
      updatedKeys.kie = kieKey.trim();
    } else if (payload.providerId === 'cloudflare') {
      updatedKeys.cloudflareToken = cfToken.trim();
      updatedKeys.cloudflareAccount = cfAccountId.trim();
      updatedKeys.cloudflareGateway = cfGatewayName.trim();
    } else if (payload.providerId === 'openai') {
      updatedKeys.openai = openAiKey.trim();
    } else if (payload.providerId === 'requesty') {
      updatedKeys.requesty = requestyKey.trim();
    } else if (payload.providerId === 'stability') {
      updatedKeys.stability = stabilityKey.trim();
    } else if (payload.providerId === 'civitai') {
      updatedKeys.civitai = civitaiKey.trim();
    } else if (payload.providerId === 'anthropic') {
      updatedKeys.anthropic = anthropicKey.trim();
    } else if (payload.providerId === 'deepseek') {
      updatedKeys.deepseek = deepseekKey.trim();
    } else if (payload.providerId === 'custom') {
      updatedKeys.custom = customKey.trim();
    }

    const updated = {
      ...formData,
      endpoint: payload.endpoint || formData.endpoint,
      imgEndpoint: payload.imgEndpoint || formData.imgEndpoint,
      apiKey: payload.apiKey || formData.apiKey,
      model: payload.model || formData.model,
      defaultImgModel: payload.defaultImgModel || formData.defaultImgModel,
      keys: updatedKeys
    };

    setFormData(updated);
    updateSettings(updated);

    // Save as Card / Profile
    const newProfile = {
      id: `${payload.providerId}_${Date.now()}`,
      providerId: payload.providerId,
      name: payload.name,
      endpoint: payload.endpoint,
      imgEndpoint: payload.imgEndpoint,
      model: payload.model,
      defaultImgModel: payload.defaultImgModel,
      apiKey: payload.apiKey,
      createdAt: new Date().toLocaleDateString('de-DE')
    };

    const existingIndex = savedProfiles.findIndex(p => p.providerId === payload.providerId);
    let updatedProfiles;
    if (existingIndex >= 0) {
      updatedProfiles = [...savedProfiles];
      updatedProfiles[existingIndex] = newProfile;
    } else {
      updatedProfiles = [...savedProfiles, newProfile];
    }

    saveProfilesToStorage(updatedProfiles);
    setWizardStep(4);
  };

  // Activate a saved card
  const activateCard = (card) => {
    const updatedKeys = { ...formData.keys };
    if (card.providerId === 'cloudflare') {
      updatedKeys.cloudflareToken = card.apiKey;
    } else if (card.providerId === 'openai') {
      updatedKeys.openai = card.apiKey;
    } else if (card.providerId === 'requesty') {
      updatedKeys.requesty = card.apiKey;
    } else if (card.providerId === 'stability') {
      updatedKeys.stability = card.apiKey;
    } else if (card.providerId === 'anthropic') {
      updatedKeys.anthropic = card.apiKey;
    } else if (card.providerId === 'deepseek') {
      updatedKeys.deepseek = card.apiKey;
    } else if (card.providerId === 'custom') {
      updatedKeys.custom = card.apiKey;
    }

    const updated = {
      ...formData,
      endpoint: card.endpoint || formData.endpoint,
      imgEndpoint: card.imgEndpoint || formData.imgEndpoint,
      apiKey: card.apiKey || formData.apiKey,
      model: card.model || formData.model,
      defaultImgModel: card.defaultImgModel || formData.defaultImgModel,
      keys: updatedKeys
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: `Profil "${card.name}" erfolgreich als aktiver Provider aktiviert!`
    });
  };

  // Delete a saved card
  const deleteCard = (cardId, e) => {
    e.stopPropagation();
    const updated = savedProfiles.filter(p => p.id !== cardId);
    saveProfilesToStorage(updated);
  };

  // Export Settings as JSON
  const handleExport = () => {
    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings: formData,
      profiles: savedProfiles
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vibecoding-ai-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Import Settings from JSON
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.settings) {
          setFormData(parsed.settings);
          updateSettings(parsed.settings);
        }
        if (Array.isArray(parsed.profiles)) {
          saveProfilesToStorage(parsed.profiles);
        }
        setImportNotice({ success: true, message: 'Konfiguration erfolgreich importiert!' });
        setTimeout(() => setImportNotice(null), 4000);
      } catch (err) {
        setImportNotice({ success: false, message: 'Fehler beim Parsen der Konfigurationsdatei: ' + err.message });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedProvObj = WIZARD_PROVIDERS.find(p => p.id === selectedWizardId) || WIZARD_PROVIDERS[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-[#12131a] border border-ide-border rounded-2xl w-full max-w-5xl h-[86vh] min-h-[600px] shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Top Header */}
        <div className="px-5 py-3.5 border-b border-ide-border/80 bg-ide-panel/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                KI Provider & API Setup
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                  Multistep-Wizard & Profile
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                Verbinde KI-Provider in 4 einfachen Schritten, verifiziere sie und sichere deine Einstellungen.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Quick Export Button */}
            <button
              type="button"
              onClick={handleExport}
              title="Einstellungen & Keys als Backup exportieren"
              className="px-2.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Export</span>
            </button>

            {/* Quick Import Button */}
            <label
              title="Einstellungen aus JSON wiederherstellen"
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

        {/* Import Banner Feedback */}
        {importNotice && (
          <div className={`px-5 py-2 text-xs flex items-center gap-2 border-b ${
            importNotice.success
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/15 border-red-500/30 text-red-300'
          }`}>
            {importNotice.success ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{importNotice.message}</span>
          </div>
        )}

        {/* Modal Main Content (2-Column Layout) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Sidebar */}
          <div className="w-56 sm:w-64 border-r border-ide-border bg-[#0d0e14] p-3 flex flex-col gap-1 select-none">
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider px-2 py-1">
              Menü
            </span>

            {/* Multistep Wizard Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('wizard')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === 'wizard'
                  ? 'bg-ide-accent/15 text-purple-300 border border-ide-accent/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <div>Assistent (Wizard)</div>
                <div className="text-[10px] text-gray-500 font-normal">Schritt für Schritt einrichten</div>
              </div>
            </button>

            {/* Saved Cards / Profiles Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === 'cards'
                  ? 'bg-ide-accent/15 text-purple-300 border border-ide-accent/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
            >
              <Layers className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <div className="flex items-center gap-1.5">
                  <span>Gespeicherte Profile</span>
                  {savedProfiles.length > 0 && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                      {savedProfiles.length}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-gray-500 font-normal">Profile & Karten wechseln</div>
              </div>
            </button>

            {/* Keys & Models Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('keys')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === 'keys'
                  ? 'bg-ide-accent/15 text-purple-300 border border-ide-accent/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
            >
              <Key className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div>API-Keys & Modelle</div>
                <div className="text-[10px] text-gray-500 font-normal">Direkt-Übersicht aller Keys</div>
              </div>
            </button>

            {/* Endpoints & System Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('endpoints')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === 'endpoints'
                  ? 'bg-ide-accent/15 text-purple-300 border border-ide-accent/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
            >
              <Globe className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <div>Endpoints & Prompt</div>
                <div className="text-[10px] text-gray-500 font-normal">URLs & System-Anweisung</div>
              </div>
            </button>

            {/* Diagnostics Tab */}
            <button
              type="button"
              onClick={() => setActiveTab('diagnostics')}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                activeTab === 'diagnostics'
                  ? 'bg-ide-accent/15 text-purple-300 border border-ide-accent/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
              }`}
            >
              <RefreshCw className="w-4 h-4 text-pink-400 shrink-0" />
              <div>
                <div>Diagnose & Ping</div>
                <div className="text-[10px] text-gray-500 font-normal">Verbindung prüfen</div>
              </div>
            </button>

            {/* Current Active Status Indicator in Sidebar */}
            <div className="mt-auto p-3 rounded-xl bg-ide-panel/60 border border-ide-border/60 text-[11px] space-y-2">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                Aktive Konfiguration
              </span>
              <div className="flex items-center gap-2 text-gray-300">
                <Bot className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="truncate text-[10px] font-mono" title={formData.model}>
                  {formData.model || 'Kein Chat Modell'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <ImageIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span className="truncate text-[10px] font-mono" title={formData.defaultImgModel}>
                  {formData.defaultImgModel || 'Kein Bild Modell'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Main Panel Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#12131a] space-y-5">
            {/* TAB 1: MULTI-STEP WIZARD */}
            {activeTab === 'wizard' && (
              <div className="space-y-6 max-w-3xl mx-auto">
                {/* Wizard Stepper Progress Bar (3 Steps: Provider, API-Key, Test & Save) */}
                <div className="bg-ide-panel/70 border border-ide-border/80 rounded-xl p-3 sm:p-4">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        wizardStep === 1
                          ? 'bg-purple-600 text-white ring-2 ring-purple-400/30'
                          : wizardStep > 1
                          ? 'bg-emerald-600 text-white'
                          : 'bg-ide-card text-gray-400'
                      }`}>
                        {wizardStep > 1 ? '✓' : '1'}
                      </span>
                      <span className={wizardStep === 1 ? 'text-white font-semibold' : 'text-gray-400'}>
                        Provider
                      </span>
                    </div>

                    <div className="h-0.5 flex-1 mx-3 bg-ide-border relative">
                      <div className={`h-full bg-purple-500 transition-all duration-300 ${
                        wizardStep >= 2 ? 'w-full' : 'w-0'
                      }`} />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        wizardStep === 2
                          ? 'bg-purple-600 text-white ring-2 ring-purple-400/30'
                          : wizardStep > 2
                          ? 'bg-emerald-600 text-white'
                          : 'bg-ide-card text-gray-400'
                      }`}>
                        {wizardStep > 2 ? '✓' : '2'}
                      </span>
                      <span className={wizardStep === 2 ? 'text-white font-semibold' : 'text-gray-400'}>
                        Kie.ai API-Key
                      </span>
                    </div>

                    <div className="h-0.5 flex-1 mx-3 bg-ide-border relative">
                      <div className={`h-full bg-purple-500 transition-all duration-300 ${
                        wizardStep >= 3 ? 'w-full' : 'w-0'
                      }`} />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        wizardStep === 3
                          ? 'bg-purple-600 text-white ring-2 ring-purple-400/30'
                          : 'bg-ide-card text-gray-400'
                      }`}>
                        3
                      </span>
                      <span className={wizardStep === 3 ? 'text-white font-semibold' : 'text-gray-400'}>
                        Test & Speichern
                      </span>
                    </div>
                  </div>
                </div>

                {/* STEP 1: PROVIDER AUSWAHL */}
                {wizardStep === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h3 className="text-base font-semibold text-white flex items-center gap-2">
                        <span>Schritt 1: Wähle deinen KI-Anbieter</span>
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Wähle die Plattform aus, die du verwenden möchtest. Der Wizard führt dich anschließend durch die passenden Einstellungen.
                      </p>
                    </div>

                    {/* Provider Dropdown & Card Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {WIZARD_PROVIDERS.map((prov) => {
                        const isSelected = selectedWizardId === prov.id;
                        return (
                          <div
                            key={prov.id}
                            onClick={() => {
                              setSelectedWizardId(prov.id);
                              setTestStatus(null);
                            }}
                            className={`cursor-pointer p-4 rounded-xl border transition-all relative flex flex-col justify-between ${
                              isSelected
                                ? 'bg-ide-card border-purple-500 shadow-lg ring-1 ring-purple-500/50'
                                : 'bg-ide-card/50 border-ide-border hover:border-gray-600 hover:bg-ide-card'
                            }`}
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2.5">
                                <span className="text-2xl">{prov.icon}</span>
                                <div>
                                  <div className="text-xs font-semibold text-white">{prov.name}</div>
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium border inline-block mt-0.5 ${prov.badgeColor}`}>
                                    {prov.tag}
                                  </span>
                                </div>
                              </div>
                              {isSelected ? (
                                <div className="text-purple-400">
                                  <CheckCircle2 className="w-4 h-4 fill-purple-400 text-black" />
                                </div>
                              ) : (
                                <div className="w-4 h-4 rounded-full border border-gray-600" />
                              )}
                            </div>
                            <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
                              {prov.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Step Navigation Bar */}
                    <div className="pt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-2"
                      >
                        <span>Weiter: Zugangsdaten</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: CREDENTIALS (KEY & ACCOUNT) */}
                {wizardStep === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold text-white flex items-center gap-2">
                          <span>{selectedProvObj.icon}</span>
                          <span>Schritt 2: Zugangsdaten für {selectedProvObj.name}</span>
                        </h3>
                        {selectedProvObj.docsUrl && (
                          <a
                            href={selectedProvObj.docsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-purple-400 hover:underline flex items-center gap-1"
                          >
                            <span>Dashboard / Key holen</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {selectedProvObj.keyHint}
                      </p>
                    </div>

                    {/* Provider-Specific Inputs */}
                    <div className="p-4 rounded-xl border border-ide-border bg-ide-panel/90 space-y-4">
                      {/* Kie.ai Step 2 (Exclusive Provider) */}
                      {selectedWizardId === 'kie' && (
                        <div className="space-y-4">
                          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
                              <span>Vorerst ist ausschließlich die API von <strong>Kie.ai</strong> aktiviert. Alle Anfragen laufen über Kie.ai.</span>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-500/30 font-medium">Exklusiv</span>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-300 flex items-center gap-1">
                              <span>Kie.ai API-Key:</span>
                              <span className="text-red-400">*</span>
                            </label>
                            <div className="relative">
                              <input
                                type={showKey ? 'text' : 'password'}
                                value={kieKey}
                                onChange={(e) => {
                                  const val = e.target.value.trim();
                                  setKieKey(val);
                                  setFormData(prev => ({
                                    ...prev,
                                    apiKey: val,
                                    keys: { ...prev.keys, kie: val }
                                  }));
                                }}
                                placeholder="Dein Kie.ai API-Key..."
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono text-xs pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                              >
                                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                            <div className="flex items-center justify-between pt-1">
                              <p className="text-[10px] text-gray-400">
                                Ermöglicht Zugriff auf alle Modelle (GPT, Claude, Gemini, DeepSeek, Flux, 4o-Image).
                              </p>
                              <a
                                href="https://kie.ai/api-key"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-blue-400 hover:underline flex items-center gap-1"
                              >
                                <span>Key im Dashboard erstellen</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Cloudflare Step 2 */}
                      {selectedWizardId === 'cloudflare' && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 bg-ide-card p-1 rounded-lg border border-ide-border text-xs w-fit">
                            <button
                              type="button"
                              onClick={() => setCfMode('direct')}
                              className={`px-3 py-1 rounded transition-colors ${
                                cfMode === 'direct'
                                  ? 'bg-orange-500/20 text-orange-300 font-semibold'
                                  : 'text-gray-400 hover:text-white'
                              }`}
                            >
                              Workers AI Direct
                            </button>
                            <button
                              type="button"
                              onClick={() => setCfMode('gateway')}
                              className={`px-3 py-1 rounded transition-colors ${
                                cfMode === 'gateway'
                                  ? 'bg-orange-500/20 text-orange-300 font-semibold'
                                  : 'text-gray-400 hover:text-white'
                              }`}
                            >
                              AI Gateway (Universal)
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-gray-300 flex items-center gap-1">
                                <span>Cloudflare Account-ID:</span>
                                <span className="text-red-400">*</span>
                              </label>
                              <input
                                type="text"
                                value={cfAccountId}
                                onChange={(e) => setCfAccountId(e.target.value.trim())}
                                placeholder="z. B. a1b2c3d4e5f60718293a4b5c6d7e8f90"
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 font-mono text-xs"
                              />
                              <p className="text-[10px] text-gray-500">
                                In der Cloudflare-Übersicht ganz rechts unten oder in deiner Browser-URL.
                              </p>
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs font-medium text-gray-300 flex items-center gap-1">
                                <span>Cloudflare API Token:</span>
                                <span className="text-red-400">*</span>
                              </label>
                              <div className="relative">
                                <input
                                  type={showKey ? 'text' : 'password'}
                                  value={cfToken}
                                  onChange={(e) => setCfToken(e.target.value.trim())}
                                  placeholder="Bearer Token..."
                                  className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 font-mono text-xs pr-10"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowKey(!showKey)}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                                >
                                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                              <p className="text-[10px] text-gray-500">
                                Token mit der Berechtigung: <code className="text-orange-400">Workers AI: Read</code>
                              </p>
                            </div>
                          </div>

                          {cfMode === 'gateway' && (
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-gray-300">
                                Gateway Name:
                              </label>
                              <input
                                type="text"
                                value={cfGatewayName}
                                onChange={(e) => setCfGatewayName(e.target.value.trim())}
                                placeholder="z. B. my-gateway"
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-orange-500"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* OpenAI Step 2 */}
                      {selectedWizardId === 'openai' && (
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-gray-300">OpenAI API Key (sk-...):</label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={openAiKey}
                              onChange={(e) => setOpenAiKey(e.target.value.trim())}
                              placeholder="sk-proj-..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono text-xs pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey(!showKey)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                            >
                              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Requesty Step 2 */}
                      {selectedWizardId === 'requesty' && (
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-gray-300">Requesty Router API Key:</label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={requestyKey}
                              onChange={(e) => setRequestyKey(e.target.value.trim())}
                              placeholder="req_..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-xs pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey(!showKey)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                            >
                              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Anthropic Step 2 */}
                      {selectedWizardId === 'anthropic' && (
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-gray-300">Anthropic Claude API Key:</label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={anthropicKey}
                              onChange={(e) => setAnthropicKey(e.target.value.trim())}
                              placeholder="sk-ant-api03-..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 font-mono text-xs pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey(!showKey)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                            >
                              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* DeepSeek Step 2 */}
                      {selectedWizardId === 'deepseek' && (
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-gray-300">DeepSeek API Key:</label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={deepseekKey}
                              onChange={(e) => setDeepseekKey(e.target.value.trim())}
                              placeholder="sk-..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-xs pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey(!showKey)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                            >
                              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Stability Step 2 */}
                      {selectedWizardId === 'stability' && (
                        <div className="space-y-2">
                          <label className="text-xs font-medium text-gray-300">Stability AI API Key:</label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={stabilityKey}
                              onChange={(e) => setStabilityKey(e.target.value.trim())}
                              placeholder="sk-..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-xs pr-10"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey(!showKey)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                            >
                              {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Eigene Safetensors Step 2 */}
                      {(selectedWizardId === 'safetensors' || selectedWizardId === 'civitai') && (
                        <div className="space-y-4">
                          <div>
                            <label className="text-xs font-semibold text-white flex items-center gap-1.5 mb-1">
                              <HardDrive className="w-4 h-4 text-indigo-400" />
                              <span>Safetensors von deinem Laufwerk (Checkpoints & LoRAs)</span>
                            </label>
                            <p className="text-[11px] text-gray-400 mb-3">
                              Wähle hier deine .safetensors-Dateien von der Festplatte aus. Mosaicoder erkennt Modelle & LoRAs automatisch per Datei-Header und Hash.
                            </p>
                            {/* Embedded Safetensor Manager */}
                            <SafetensorPanel />
                          </div>

                          <div className="pt-3 border-t border-ide-border/60 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-medium text-gray-300">
                                Civitai API Key (für Cloud-Generierung):
                              </label>
                              <a
                                href="https://civitai.com/user/account"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1"
                              >
                                <span>API-Key erstellen</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <div className="relative">
                              <input
                                type={showKey ? 'text' : 'password'}
                                value={civitaiKey}
                                onChange={(e) => setCivitaiKey(e.target.value.trim())}
                                placeholder="Civitai API Key (z. B. für Cloud-Inference)..."
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 font-mono text-xs pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                              >
                                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                            <p className="text-[11px] text-gray-400 leading-relaxed">
                              Optional für die Generierung über Civitai Cloud. Wenn du ein lokales SD WebUI / Forge nutzt, kannst du den Key leer lassen.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Custom Step 2 */}
                      {selectedWizardId === 'custom' && (
                        <div className="space-y-4">
                          {/* Quick Presets */}
                          <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-gray-400">Schnellauswahl / Presets:</label>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomEndpoint('https://router.requesty.ai/v1/chat/completions');
                                  setCustomImgEndpoint('https://router.requesty.ai/v1/images/generations');
                                  setCustomChatModel('openai/gpt-6.1-terra');
                                }}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition-colors"
                              >
                                🚀 Requesty AI
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomEndpoint('https://openrouter.ai/api/v1/chat/completions');
                                  setCustomChatModel('openai/gpt-4o');
                                }}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30 hover:bg-purple-500/25 transition-colors"
                              >
                                🌐 OpenRouter
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomEndpoint('http://localhost:11434/v1/chat/completions');
                                  setCustomChatModel('llama3.3');
                                }}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors"
                              >
                                🦙 Ollama (Lokal)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomEndpoint('http://localhost:1234/v1/chat/completions');
                                  setCustomChatModel('local-model');
                                }}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30 hover:bg-blue-500/25 transition-colors"
                              >
                                💻 LM Studio
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomEndpoint('https://api.kie.ai/openai/v1/chat/completions');
                                  setCustomImgEndpoint('https://api.kie.ai/api/v1/jobs/createTask');
                                  setCustomChatModel('gpt-5-2');
                                }}
                                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition-colors"
                              >
                                ✨ Kie.ai
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-300">Chat Completion Endpoint URL:</label>
                            <input
                              type="text"
                              value={customEndpoint}
                              onChange={(e) => setCustomEndpoint(e.target.value)}
                              placeholder="https://router.requesty.ai/v1/chat/completions oder http://localhost:11434/v1/chat/completions"
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-300">API Key (optional für lokale Server wie Ollama):</label>
                            <div className="relative">
                              <input
                                type={showKey ? 'text' : 'password'}
                                value={customKey}
                                onChange={(e) => setCustomKey(e.target.value)}
                                placeholder="sk-..."
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500 pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowKey(!showKey)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                              >
                                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-gray-300">Standard Chat-Modell:</label>
                              <input
                                type="text"
                                value={customChatModel}
                                onChange={(e) => setCustomChatModel(e.target.value)}
                                placeholder="openai/gpt-6.1-terra oder gpt-4o"
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-xs font-medium text-gray-300">Optional: Image Endpoint URL:</label>
                              <input
                                type="text"
                                value={customImgEndpoint}
                                onChange={(e) => setCustomImgEndpoint(e.target.value)}
                                placeholder="https://router.requesty.ai/v1/images/generations"
                                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step Navigation Bar */}
                    <div className="pt-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="px-4 py-2 rounded-xl border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium transition-colors flex items-center gap-1.5"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Zurück</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setWizardStep(3)}
                        className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-2"
                      >
                        <span>Weiter: Verbindungstest</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: VERIFICATION & TEST PING */}
                {wizardStep === 3 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h3 className="text-base font-semibold text-white flex items-center gap-2">
                        <span>Schritt 3: Verbindungstest & Speichern</span>
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        Wir testen nun, ob deine Zugangsdaten und Endpoints erreichbar sind. Nach erfolgreichem Test wird dieser Provider sofort als aktiver Provider und Karteikarte hinterlegt.
                      </p>
                    </div>

                    {/* Summary Card */}
                    <div className="p-4 rounded-xl border border-ide-border bg-ide-panel/90 space-y-3">
                      <div className="flex items-center justify-between border-b border-ide-border/60 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{selectedProvObj.icon}</span>
                          <div>
                            <div className="text-sm font-semibold text-white">{selectedProvObj.name}</div>
                            <div className="text-[11px] text-gray-400">Konfigurations-Zusammenfassung</div>
                          </div>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${selectedProvObj.badgeColor}`}>
                          {selectedProvObj.tag}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="bg-ide-card p-2.5 rounded-lg border border-ide-border/40">
                          <span className="text-gray-400 block text-[10px]">API Key Status</span>
                          <span className="text-emerald-400 font-mono text-[11px]">
                            {selectedWizardId === 'custom'
                              ? (customKey ? `${customKey.substring(0, 6)}••••••••` : 'Optional / Frei')
                              : selectedWizardId === 'requesty'
                              ? (requestyKey ? `${requestyKey.substring(0, 6)}••••••••` : 'Nicht hinterlegt')
                              : (kieKey ? `${kieKey.substring(0, 6)}••••••••` : (formData.apiKey ? 'Hinterlegt' : 'Nicht hinterlegt'))}
                          </span>
                        </div>

                        <div className="bg-ide-card p-2.5 rounded-lg border border-ide-border/40">
                          <span className="text-gray-400 block text-[10px]">
                            {selectedWizardId === 'custom' ? 'Konfiguriertes Modell' : 'Modellauswahl'}
                          </span>
                          <span className="text-purple-300 font-medium text-[11px] truncate block">
                            {selectedWizardId === 'custom'
                              ? (customChatModel || 'Standard (gpt-4o)')
                              : selectedWizardId === 'requesty'
                              ? (requestyChatModel || 'openai/gpt-4o-mini')
                              : 'Per Dropdown in Chat & Image Studio'}
                          </span>
                        </div>
                      </div>

                      {/* Connection Test Trigger Button */}
                      <div className="pt-2">
                        <button
                          type="button"
                          disabled={testStatus?.loading}
                          onClick={testCurrentWizardConfig}
                          className="w-full py-2.5 rounded-xl border border-purple-500/40 bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                        >
                          {testStatus?.loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                              <span>Verbindungstest läuft...</span>
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-4 h-4 text-purple-400" />
                              <span>Jetzt Verbindungstest durchführen</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Test Result Message Box */}
                      {testStatus && (
                        <div
                          className={`p-3.5 rounded-xl border text-xs flex items-center gap-3 transition-all ${
                            testStatus.loading
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                              : testStatus.success
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-red-500/10 border-red-500/30 text-red-300'
                          }`}
                        >
                          {testStatus.loading ? (
                            <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
                          ) : testStatus.success ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                          )}
                          <div className="flex-1">
                            <div className="font-semibold text-xs">
                              {testStatus.loading
                                ? 'Test läuft...'
                                : testStatus.success
                                ? 'Verbindung erfolgreich verifiziert!'
                                : 'Verbindung fehlgeschlagen'}
                            </div>
                            <div className="text-[11px] mt-0.5 opacity-90 break-all">{testStatus.message}</div>
                          </div>
                          {testStatus.latencyMs && (
                            <div className="font-mono text-xs px-2 py-0.5 rounded bg-black/40 border border-current opacity-80">
                              {testStatus.latencyMs}ms
                            </div>
                          )}
                        </div>
                      )}

                      {/* Red Info Banner for Kie.ai: Chat Incompatibility Warning */}
                      {(selectedWizardId === 'kie' || testStatus?.isKie) && (
                        <div className="p-3.5 rounded-xl border border-red-500/50 bg-red-950/30 text-red-200 text-xs flex items-start gap-2.5 animate-fade-in shadow-md">
                          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="font-semibold text-red-300 flex items-center gap-1.5">
                              <span>Wichtiger Hinweis: Kie.ai funktioniert nicht mit Chat!</span>
                            </div>
                            <p className="text-[11px] text-red-200/90 leading-relaxed">
                              Kie.ai unterstützt kein standardisiertes OpenAI-Chat-Routing für die Modellvielfalt und bricht im Programmier-Chat mit Fehlern (Code 422 / 500) ab.
                              Verwende für den Chat und das direkte Coden stattdessen <strong>Requesty AI</strong> (über Presets) oder einen OpenAI-kompatiblen Custom Endpoint.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step Navigation Bar */}
                    <div className="pt-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="px-4 py-2 rounded-xl border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium transition-colors flex items-center gap-1.5"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Zurück</span>
                      </button>

                      <button
                        type="button"
                        onClick={applyAndSaveWizard}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" />
                        <span>Als aktiven Provider speichern & Karte anlegen</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: SUCCESS / FINISHED */}
                {wizardStep === 4 && (
                  <div className="p-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 text-center space-y-4 animate-fade-in">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                      <Check className="w-6 h-6" />
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {selectedProvObj.name} erfolgreich eingerichtet!
                      </h3>
                      <p className="text-xs text-gray-300 mt-1 max-w-md mx-auto">
                        Die Einstellungen wurden angewendet und als gespeichertes Profil hinterlegt. Du kannst deine Konfiguration jederzeit exportieren oder im Tab "Gespeicherte Profile" wechseln.
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleExport}
                        className="px-4 py-2 rounded-xl border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-blue-400" />
                        <span>Einstellungen exportieren</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setWizardStep(1);
                          setActiveTab('cards');
                        }}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md flex items-center gap-1.5 transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Zu den Profilkarten</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSave}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md flex items-center gap-1.5 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Fertig & Schließen</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: SAVED CARDS / PROFILES */}
            {activeTab === 'cards' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-400" />
                      Gespeicherte Provider-Profile & Karten
                    </h3>
                    <p className="text-xs text-gray-400">
                      Hier siehst du alle gespeicherten Verbindungen. Klicke auf eine Karte, um sie sofort als aktiven Provider zu aktivieren.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWizardStep(1);
                      setActiveTab('wizard');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Neuen Provider anlegen</span>
                  </button>
                </div>

                {savedProfiles.length === 0 ? (
                  <div className="p-8 rounded-xl border border-dashed border-ide-border bg-ide-panel/50 text-center space-y-3">
                    <Layers className="w-8 h-8 text-gray-500 mx-auto" />
                    <div className="text-xs text-gray-300 font-medium">Noch keine Profile gespeichert</div>
                    <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                      Nutze den Multistep-Assistenten, um deinen ersten Provider (z. B. Cloudflare oder OpenAI) einzurichten und als Karte zu hinterlegen.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setWizardStep(1);
                        setActiveTab('wizard');
                      }}
                      className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Jetzt Provider einrichten</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {savedProfiles.map((prof) => {
                      const meta = WIZARD_PROVIDERS.find(p => p.id === prof.providerId) || {
                        icon: '🌐',
                        color: 'from-blue-500/20 to-cyan-500/10 border-blue-500/40 text-blue-400',
                        tag: 'Profil'
                      };
                      const isActive = (formData.endpoint === prof.endpoint && formData.model === prof.model);

                      return (
                        <div
                          key={prof.id}
                          onClick={() => activateCard(prof)}
                          className={`cursor-pointer p-4 rounded-xl border transition-all relative flex flex-col justify-between ${
                            isActive
                              ? 'bg-ide-card border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                              : 'bg-ide-card/50 border-ide-border hover:border-gray-500 hover:bg-ide-card'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xl">{meta.icon}</span>
                                <div>
                                  <div className="text-xs font-semibold text-white">{prof.name}</div>
                                  <div className="text-[9px] text-gray-400">Erstellt: {prof.createdAt}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {isActive && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/40">
                                    Aktiv
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => deleteCard(prof.id, e)}
                                  title="Profil löschen"
                                  className="p-1 text-gray-500 hover:text-red-400 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1.5 text-[11px] mt-2">
                              <div className="flex items-center gap-1.5 text-gray-300">
                                <Bot className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                <span className="font-mono truncate">{prof.model || 'Kein Chat Modell'}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-gray-300">
                                <ImageIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                <span className="font-mono truncate">{prof.defaultImgModel || 'Kein Bild Modell'}</span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 mt-3 border-t border-ide-border/50 flex items-center justify-between">
                            <span className="text-[10px] text-gray-400 truncate max-w-[150px]">
                              {prof.endpoint ? prof.endpoint.replace('https://', '').split('/')[0] : 'Lokales Profil'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                activateCard(prof);
                              }}
                              className={`text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${
                                isActive
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-ide-subpanel text-gray-300 hover:bg-purple-600 hover:text-white'
                              }`}
                            >
                              {isActive ? 'Ausgewählt' : 'Aktivieren'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: API KEYS & MODELS */}
            {activeTab === 'keys' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <Key className="w-4 h-4 text-blue-400" />
                    API-Key Konfiguration
                  </h3>
                  <p className="text-xs text-gray-400">
                    Verwalte deinen zentralen Kie.ai API-Key. Die Modellauswahl erfolgt direkt in den Dropdowns beim Coden und Image-Erstellen.
                  </p>
                </div>

                {/* Primary: Kie.ai Dedicated Card */}
                <div className="p-4 rounded-xl border border-blue-500/40 bg-gradient-to-br from-blue-900/20 to-indigo-900/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">✨</span>
                      <div>
                        <div className="text-xs font-semibold text-white flex items-center gap-2">
                          <span>Kie.ai Universal API Key</span>
                          <span className="text-[10px] px-2 py-0.2 rounded-full bg-blue-500/20 text-blue-300 font-medium border border-blue-500/30">
                            Aktiv / Exklusiv
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-400">Zentraler Key für Chat, Code & Bildgenerierung</div>
                      </div>
                    </div>
                    <a
                      href="https://kie.ai/api-key"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <span>Key abrufen</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={formData.keys?.kie || formData.apiKey || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({
                          ...formData,
                          apiKey: val,
                          keys: { ...formData.keys, kie: val }
                        });
                        setKieKey(val);
                      }}
                      placeholder="Dein Kie.ai API-Key..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                    >
                      {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-gray-400">
                      Gültig für GPT-5.2, GPT-4o, Claude 3.7, Gemini 3.1 Pro, DeepSeek R1 & 4o Image.
                    </span>
                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => runTest({
                        endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
                        apiKey: formData.keys?.kie || formData.apiKey || kieKey,
                        model: formData.model || 'gpt-5-2',
                        type: 'chat'
                      })}
                      className="text-[11px] px-2.5 py-1 rounded-md bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 border border-blue-500/40 flex items-center gap-1 transition-colors"
                    >
                      {testStatus?.loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                      <span>Key testen</span>
                    </button>
                  </div>

                  {/* Red Alert Banner for Kie.ai */}
                  <div className="p-3 rounded-lg border border-red-500/50 bg-red-950/30 text-red-200 text-xs flex items-start gap-2.5 shadow-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-semibold text-red-300 block">Hinweis: Kie.ai funktioniert nicht mit Chat!</span>
                      <span className="text-[11px] text-red-200/90 leading-relaxed block">
                        Kie.ai bricht im Programmier-Chat mit Modell- und Serverfehlern (422 / 500) ab. Für den Chat-Betrieb und autonomes Coden bitte Requesty AI verwenden.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Model Selection Notice */}
                <div className="border border-ide-border/70 bg-ide-panel/70 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span>Direkte Modellauswahl im Workspace</span>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    Die KI-Modelle werden nicht hier in den globalen Einstellungen festgelegt, sondern stehen dir als Dropdown-Menüs direkt bei der Arbeit zur Verfügung:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                    <div className="bg-ide-card/80 border border-ide-border/60 rounded-xl p-3">
                      <div className="font-semibold text-blue-300 flex items-center gap-1.5 mb-1.5">
                        <Bot className="w-4 h-4" />
                        <span>Code & Chat (Duo-Modus)</span>
                      </div>
                      <div className="text-[11px] text-gray-400 leading-relaxed">
                        Wähle dein Modell oder aktiviere den <strong>2-Modelle-Modus (Duo)</strong> mit konfigurierbaren Rollen (z. B. Architekt + Lead Developer) direkt oben in der Chat-Leiste.
                      </div>
                    </div>
                    <div className="bg-ide-card/80 border border-ide-border/60 rounded-xl p-3">
                      <div className="font-semibold text-pink-300 flex items-center gap-1.5 mb-1.5">
                        <ImageIcon className="w-4 h-4" />
                        <span>Image Studio</span>
                      </div>
                      <div className="text-[11px] text-gray-400 leading-relaxed">
                        Wähle das Bildmodell (z. B. 4o-image-api, Flux Kontext, GPT Image) direkt im Prompt-Dock über den Style-Chips aus.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Custom / Eigener Endpoint Dedicated Card */}
                <div className="p-4 rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/20 to-teal-950/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🌐</span>
                      <div>
                        <div className="text-xs font-semibold text-white flex items-center gap-2">
                          <span>Custom / Eigener Endpoint Key</span>
                          <span className="text-[10px] px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30">
                            OpenAI-kompatibel
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-400">Key für Requesty, OpenRouter, Groq oder eigene Proxies</div>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={formData.keys?.custom || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({
                          ...formData,
                          keys: { ...formData.keys, custom: val }
                        });
                        setCustomKey(val);
                      }}
                      placeholder="Dein API-Key für Custom Endpoints (z. B. Requesty sk-...)"
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                    >
                      {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-gray-400">
                      Wird aktiv, wenn ein eigener Endpunkt eingetragen ist. Bei lokalen Modellen (Ollama) optional.
                    </span>
                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => runTest({
                        endpoint: formData.endpoint,
                        apiKey: formData.keys?.custom || customKey || formData.apiKey,
                        model: formData.model || 'gpt-4o',
                        type: 'chat'
                      })}
                      className="text-[11px] px-2.5 py-1 rounded-md bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 flex items-center gap-1 transition-colors"
                    >
                      {testStatus?.loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                      <span>Key testen</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ENDPOINTS & PROMPT */}
            {activeTab === 'endpoints' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-400" />
                    Endpoints, Custom Provider & System-Prompt
                  </h3>
                  <p className="text-xs text-gray-400">
                    Konfiguriere beliebige benutzerdefinierte OpenAI-kompatible Endpoints (Requesty, OpenRouter, Ollama, LM Studio oder eigene Proxies).
                  </p>
                </div>

                {/* Presets Bar */}
                <div className="p-3 rounded-xl border border-ide-border bg-ide-panel/80 space-y-2">
                  <span className="text-[11px] font-medium text-gray-400 block">Schnellkonfiguration / Presets:</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          endpoint: 'https://router.requesty.ai/v1/chat/completions',
                          imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
                          model: 'openai/gpt-6.1-terra'
                        });
                        setCustomEndpoint('https://router.requesty.ai/v1/chat/completions');
                        setCustomImgEndpoint('https://router.requesty.ai/v1/images/generations');
                        setCustomChatModel('openai/gpt-6.1-terra');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <span>🚀</span>
                      <span>Requesty AI (Terra)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          endpoint: 'https://openrouter.ai/api/v1/chat/completions',
                          model: 'openai/gpt-4o'
                        });
                        setCustomEndpoint('https://openrouter.ai/api/v1/chat/completions');
                        setCustomChatModel('openai/gpt-4o');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30 hover:bg-purple-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <span>🌐</span>
                      <span>OpenRouter</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          endpoint: 'http://localhost:11434/v1/chat/completions',
                          model: 'llama3.3'
                        });
                        setCustomEndpoint('http://localhost:11434/v1/chat/completions');
                        setCustomChatModel('llama3.3');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <span>🦙</span>
                      <span>Ollama (Lokal)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          endpoint: 'http://localhost:1234/v1/chat/completions',
                          model: 'local-model'
                        });
                        setCustomEndpoint('http://localhost:1234/v1/chat/completions');
                        setCustomChatModel('local-model');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30 hover:bg-blue-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <span>💻</span>
                      <span>LM Studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
                          imgEndpoint: 'https://api.kie.ai/api/v1/jobs/createTask',
                          model: 'gpt-5-2'
                        });
                        setCustomEndpoint('https://api.kie.ai/openai/v1/chat/completions');
                        setCustomImgEndpoint('https://api.kie.ai/api/v1/jobs/createTask');
                        setCustomChatModel('gpt-5-2');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <span>✨</span>
                      <span>Kie.ai Standard</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-400" />
                      <span>Chat Completion Endpoint URL:</span>
                    </label>
                    <input
                      type="text"
                      value={formData.endpoint}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, endpoint: val });
                        setCustomEndpoint(val);
                      }}
                      placeholder="https://router.requesty.ai/v1/chat/completions"
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-emerald-400" />
                        <span>API-Key für diesen Endpoint:</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showKey ? 'text' : 'password'}
                          value={formData.keys?.custom || (!formData.endpoint?.includes('kie.ai') ? formData.apiKey : '') || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({
                              ...formData,
                              apiKey: !formData.endpoint?.includes('kie.ai') ? val : formData.apiKey,
                              keys: { ...formData.keys, custom: val }
                            });
                            setCustomKey(val);
                          }}
                          placeholder="sk-... (bei Ollama optional)"
                          className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKey(!showKey)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                        >
                          {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5 text-purple-400" />
                        <span>Standard Chat-Modell:</span>
                      </label>
                      <input
                        type="text"
                        value={formData.model || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData({ ...formData, model: val });
                          setCustomChatModel(val);
                        }}
                        placeholder="z. B. openai/gpt-6.1-terra oder claude-3-7-sonnet"
                        className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                      <span>Image Generations Endpoint URL (optional):</span>
                    </label>
                    <input
                      type="text"
                      value={formData.imgEndpoint}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, imgEndpoint: val });
                        setCustomImgEndpoint(val);
                      }}
                      placeholder="https://router.requesty.ai/v1/images/generations"
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                  </div>

                  {/* Direct Connection Test for Endpoint Tab */}
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => runTest({
                        endpoint: formData.endpoint,
                        apiKey: formData.keys?.custom || customKey || formData.apiKey,
                        model: formData.model || 'gpt-4o',
                        type: 'chat'
                      })}
                      className="w-full py-2 rounded-xl border border-emerald-500/40 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {testStatus?.loading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                          <span>Endpoint wird getestet...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4 text-emerald-400" />
                          <span>Diesen Endpoint jetzt testen</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Test Result Message Box */}
                  {testStatus && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 transition-all ${
                        testStatus.loading
                          ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                          : testStatus.success
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          : 'bg-red-500/10 border-red-500/30 text-red-300'
                      }`}
                    >
                      {testStatus.loading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
                      ) : testStatus.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                      <div className="flex-1">
                        <div className="font-semibold text-xs">
                          {testStatus.loading
                            ? 'Test läuft...'
                            : testStatus.success
                            ? 'Endpoint erfolgreich erreichbar!'
                            : 'Endpoint-Test fehlgeschlagen'}
                        </div>
                        <div className="text-[11px] mt-0.5 opacity-90 break-all">{testStatus.message}</div>
                      </div>
                      {testStatus.latencyMs && (
                        <div className="font-mono text-xs px-2 py-0.5 rounded bg-black/40 border border-current opacity-80 shrink-0">
                          {testStatus.latencyMs}ms
                        </div>
                      )}
                    </div>
                  )}

                  {/* Red Warning Banner for Kie.ai */}
                  {(formData.endpoint?.includes('kie.ai') || testStatus?.isKie) && (
                    <div className="p-3 rounded-xl border border-red-500/50 bg-red-950/30 text-red-200 text-xs flex items-start gap-2.5 animate-fade-in shadow-md">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-semibold text-red-300 flex items-center gap-1.5">
                          <span>Wichtiger Hinweis: Kie.ai funktioniert nicht mit Chat!</span>
                        </div>
                        <p className="text-[11px] text-red-200/90 leading-relaxed">
                          Kie.ai unterstützt kein standardisiertes OpenAI-Chat-Routing für die Modellvielfalt und bricht im Programmier-Chat mit Fehlern (Code 422 / 500) ab.
                          Verwende für den Chat und das direkte Coden stattdessen <strong>Requesty AI</strong> (über Presets) oder einen anderen OpenAI-kompatiblen Router.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1 pt-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-purple-400" />
                      <span>System Prompt für Code-Assistent:</span>
                    </label>
                    <textarea
                      value={formData.sysPrompt}
                      onChange={(e) => setFormData({ ...formData, sysPrompt: e.target.value })}
                      rows={4}
                      className="w-full bg-ide-card border border-ide-border rounded-lg p-3 text-white text-xs focus:outline-none focus:border-ide-accent resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: DIAGNOSTICS & TEST */}
            {activeTab === 'diagnostics' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-pink-400" />
                    Live Health Check & Verbindungs-Diagnose
                  </h3>
                  <p className="text-xs text-gray-400">
                    Teste direkt aus dem Browser, ob deine konfigurierten Endpoints und Tokens antworten.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Chat Check Card */}
                  <div className="p-4 rounded-xl border border-ide-border bg-ide-panel/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <Bot className="w-4 h-4 text-purple-400" />
                        Chat Endpoint Test
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-ide-card text-gray-300 font-mono">
                        {formData.model}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-gray-400 truncate bg-ide-card p-2 rounded-lg border border-ide-border/50">
                      {formData.endpoint || 'Kein Endpoint konfiguriert'}
                    </div>

                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => {
                        let activeKey = formData.keys?.kie || formData.apiKey;
                        const ep = (formData.endpoint || '').toLowerCase();
                        if (ep.includes('kie.ai')) activeKey = formData.keys?.kie || formData.apiKey;
                        else if (ep.includes('requesty.ai')) activeKey = formData.keys?.requesty || formData.apiKey;
                        else if (ep.includes('api.openai.com')) activeKey = formData.keys?.openai || formData.apiKey;
                        else if (ep.includes('cloudflare.com')) activeKey = formData.keys?.cloudflareToken || formData.apiKey;
                        else if (ep.includes('anthropic.com')) activeKey = formData.keys?.anthropic || formData.apiKey;
                        else if (ep.includes('deepseek.com')) activeKey = formData.keys?.deepseek || formData.apiKey;

                        runTest({
                          endpoint: formData.endpoint,
                          apiKey: activeKey,
                          model: formData.model,
                          type: 'chat'
                        });
                      }}
                      className="w-full py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel border border-ide-border text-xs text-gray-200 font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {testStatus?.loading && testStatus?.type === 'chat' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-purple-400" />
                      )}
                      <span>Chat Ping starten</span>
                    </button>
                  </div>

                  {/* Image Check Card */}
                  <div className="p-4 rounded-xl border border-ide-border bg-ide-panel/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-pink-400" />
                        Image Endpoint Test
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-ide-card text-gray-300 font-mono">
                        {formData.defaultImgModel}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-gray-400 truncate bg-ide-card p-2 rounded-lg border border-ide-border/50">
                      {formData.imgEndpoint || 'Kein Endpoint konfiguriert'}
                    </div>

                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => {
                        let activeKey = formData.keys?.kie || formData.apiKey;
                        const ep = (formData.imgEndpoint || '').toLowerCase();
                        if (ep.includes('kie.ai')) activeKey = formData.keys?.kie || formData.apiKey;
                        else if (ep.includes('requesty.ai')) activeKey = formData.keys?.requesty || formData.apiKey;
                        else if (ep.includes('api.openai.com')) activeKey = formData.keys?.openai || formData.apiKey;
                        else if (ep.includes('cloudflare.com')) activeKey = formData.keys?.cloudflareToken || formData.apiKey;
                        else if (ep.includes('stability.ai')) activeKey = formData.keys?.stability || formData.apiKey;

                        runTest({
                          endpoint: formData.imgEndpoint,
                          apiKey: activeKey,
                          model: formData.defaultImgModel,
                          type: 'image'
                        });
                      }}
                      className="w-full py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel border border-ide-border text-xs text-gray-200 font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {testStatus?.loading && testStatus?.type === 'image' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-400" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-pink-400" />
                      )}
                      <span>Bild Ping starten</span>
                    </button>
                  </div>
                </div>

                {/* Diagnostics Feedback */}
                {testStatus && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-center gap-3 transition-all ${
                      testStatus.loading
                        ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                        : testStatus.success
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/30 text-red-300'
                    }`}
                  >
                    {testStatus.loading ? (
                      <Loader2 className="w-5 h-5 animate-spin text-blue-400 shrink-0" />
                    ) : testStatus.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                    <div className="flex-1">
                      <div className="font-semibold text-xs">
                        {testStatus.loading
                          ? 'Diagnosetest läuft...'
                          : testStatus.success
                          ? 'Verbindung erfolgreich hergestellt!'
                          : 'Verbindungstest fehlgeschlagen'}
                      </div>
                      <div className="text-[11px] mt-0.5 opacity-90 break-all">{testStatus.message}</div>
                    </div>
                    {testStatus.latencyMs && (
                      <div className="font-mono text-xs px-2 py-1 rounded bg-black/30 border border-current opacity-80">
                        {testStatus.latencyMs}ms
                      </div>
                    )}
                  </div>
                )}

                {/* Red Warning Banner for Kie.ai */}
                {(testStatus?.isKie || formData.endpoint?.includes('kie.ai')) && (
                  <div className="p-3.5 rounded-xl border border-red-500/50 bg-red-950/30 text-red-200 text-xs flex items-start gap-2.5 animate-fade-in shadow-md">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-semibold text-red-300 flex items-center gap-1.5">
                        <span>Wichtiger Hinweis: Kie.ai funktioniert nicht mit Chat!</span>
                      </div>
                      <p className="text-[11px] text-red-200/90 leading-relaxed">
                        Kie.ai unterstützt kein standardisiertes OpenAI-Chat-Routing für die Modellvielfalt und bricht im Programmier-Chat mit Fehlern (Code 422 / 500) ab.
                        Verwende für den Chat und das direkte Coden stattdessen <strong>Requesty AI</strong> (über Presets) oder einen OpenAI-kompatiblen Custom Endpoint.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-5 py-3 bg-[#0d0e14] border-t border-ide-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-gray-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Änderungen & Profile werden sicher lokal im Browser gespeichert.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="px-4 py-1.5 rounded-lg border border-ide-border text-gray-300 hover:text-white hover:bg-ide-card text-xs font-medium transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Speichern & Schließen</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
