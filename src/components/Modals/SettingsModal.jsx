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
  Server
} from 'lucide-react';

const WIZARD_PROVIDERS = [
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    tag: 'Recommended & Affordable',
    color: 'from-orange-500/20 to-amber-500/10 border-orange-500/40 text-orange-400',
    icon: '⚡',
    description: 'Run Flux Schnell & Llama 3.3 directly via your Cloudflare Dashboard or AI Gateway.'
  },
  {
    id: 'openai',
    name: 'OpenAI Direct',
    tag: 'Standard',
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40 text-emerald-400',
    icon: '🤖',
    description: 'DALL-E 3 & GPT-4o directly using your OpenAI API key.'
  },
  {
    id: 'requesty',
    name: 'Requesty Router',
    tag: 'Multi-Model',
    color: 'from-purple-500/20 to-indigo-500/10 border-purple-500/40 text-purple-400',
    icon: '🔀',
    description: 'A single unified API key for Claude 3.5, GPT-4o, DeepSeek, and DALL-E.'
  },
  {
    id: 'stability',
    name: 'Stability AI',
    tag: 'SDXL High-Res',
    color: 'from-pink-500/20 to-rose-500/10 border-pink-500/40 text-pink-400',
    icon: '🎨',
    description: 'Stable Diffusion XL 1.0 with ultra-fast inpainting & image generation.'
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    tag: 'Code & Reasoning',
    color: 'from-amber-500/20 to-orange-500/10 border-amber-500/40 text-amber-400',
    icon: '🧠',
    description: 'Claude 3.5 Sonnet for first-class code generation and pair programming.'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek Direct',
    tag: 'Coder & Reasoner',
    color: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-400',
    icon: '🐋',
    description: 'DeepSeek-V3 and DeepSeek-R1 directly via DeepSeek API.'
  },
  {
    id: 'custom',
    name: 'Custom / Self-Hosted Endpoint',
    tag: 'Any',
    color: 'from-blue-500/20 to-cyan-500/10 border-blue-500/40 text-blue-400',
    icon: '🌐',
    description: 'Any OpenAI-compatible proxy, LM Studio, Ollama, or vLLM.'
  }
];

export default function SettingsModal() {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    settings,
    updateSettings,
    providers,
    providerModelsCache,
    isLoadingModels,
    syncProviderModels,
    requestyApprovedModels,
    requestyApprovedImageModels,
    isLoadingRequestyModels,
    syncRequestyModels
  } = useApp();

  const [formData, setFormData] = useState(settings);
  const [activeTab, setActiveTab] = useState('wizard'); // 'wizard' | 'keys' | 'endpoints' | 'diagnostics'
  const [selectedWizardId, setSelectedWizardId] = useState('cloudflare');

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

  // Custom wizard sub-state
  const [customKey, setCustomKey] = useState(settings.keys?.custom || '');
  const [customEndpoint, setCustomEndpoint] = useState(settings.endpoint || '');
  const [customImgEndpoint, setCustomImgEndpoint] = useState(settings.imgEndpoint || '');
  const [customChatModel, setCustomChatModel] = useState(settings.model || '');
  const [customImgModel, setCustomImgModel] = useState(settings.defaultImgModel || '');

  // Diagnostics test states
  const [testStatus, setTestStatus] = useState(null); // { loading: boolean, success: boolean, message: string, latencyMs?: number, type?: string }
  const [showKey, setShowKey] = useState(false);

  // Cached Provider Models helpers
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
      setCfAccountId(settings.keys?.cloudflareAccount || '');
      setCfToken(settings.keys?.cloudflareToken || '');
      setCfGatewayName(settings.keys?.cloudflareGateway || 'my-gateway');
      setOpenAiKey(settings.keys?.openai || '');
      setRequestyKey(settings.keys?.requesty || '');
      setStabilityKey(settings.keys?.stability || '');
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
    }
  }, [isSettingsOpen, settings]);

  if (!isSettingsOpen) return null;

  const handleSave = () => {
    updateSettings(formData);
    setIsSettingsOpen(false);
  };

  const resolveKeyForEndpoint = (epUrl, type = 'chat') => {
    if (type === 'image' && formData.keys?.image && formData.keys.image.trim()) {
      return formData.keys.image.trim();
    }
    const ep = (epUrl || '').toLowerCase();
    if (ep.includes('requesty.ai')) {
      return formData.keys?.requesty || formData.apiKey || '';
    }
    if (ep.includes('api.openai.com')) {
      return formData.keys?.openai || formData.apiKey || '';
    }
    if (ep.includes('cloudflare.com')) {
      return formData.keys?.cloudflareToken || formData.apiKey || '';
    }
    if (ep.includes('stability.ai')) {
      return formData.keys?.stability || formData.apiKey || '';
    }
    if (ep.includes('anthropic.com')) {
      return formData.keys?.anthropic || formData.apiKey || '';
    }
    if (ep.includes('deepseek.com')) {
      return formData.keys?.deepseek || formData.apiKey || '';
    }
    if (ep.includes('civitai.com')) {
      return formData.keys?.civitai || formData.apiKey || '';
    }
    return formData.keys?.custom || formData.apiKey || '';
  };

  // Run connection test
  const runTest = async (testConfig) => {
    setTestStatus({ loading: true, message: 'Verbindung wird getestet...' });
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
        type: testConfig.type || 'chat'
      });
    } catch (err) {
      setTestStatus({
        loading: false,
        success: false,
        message: err.message || 'Unbekannter Testfehler',
        type: testConfig.type || 'chat'
      });
    }
  };

  // Apply Cloudflare Wizard configuration
  const applyCloudflareWizard = () => {
    const acc = cfAccountId.trim();
    const token = cfToken.trim();
    const gw = cfGatewayName.trim() || 'my-gateway';

    let ep = '';
    let imgEp = '';

    if (cfMode === 'direct') {
      ep = `https://api.cloudflare.com/client/v4/accounts/${acc || '{ACCOUNT_ID}'}/ai/v1/chat/completions`;
      imgEp = `https://api.cloudflare.com/client/v4/accounts/${acc || '{ACCOUNT_ID}'}/ai/run/${cfImgModel}`;
    } else {
      ep = `https://gateway.ai.cloudflare.com/v1/${acc || '{ACCOUNT_ID}'}/${gw}/compat/chat/completions`;
      imgEp = `https://gateway.ai.cloudflare.com/v1/${acc || '{ACCOUNT_ID}'}/${gw}/openai/images/generations`;
    }

    const updated = {
      ...formData,
      endpoint: ep,
      imgEndpoint: imgEp,
      apiKey: token,
      model: cfChatModel,
      defaultImgModel: cfImgModel,
      keys: {
        ...formData.keys,
        cloudflareToken: token,
        cloudflareAccount: acc,
        cloudflareGateway: gw
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'Cloudflare configuration applied & saved!'
    });
  };

  // Apply OpenAI Wizard configuration
  const applyOpenAiWizard = () => {
    const key = openAiKey.trim();
    const updated = {
      ...formData,
      endpoint: 'https://api.openai.com/v1/chat/completions',
      imgEndpoint: 'https://api.openai.com/v1/images/generations',
      apiKey: key,
      model: openAiChatModel,
      defaultImgModel: openAiImgModel,
      keys: {
        ...formData.keys,
        openai: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'OpenAI configuration applied & saved!'
    });
  };

  // Apply Requesty Wizard configuration
  const applyRequestyWizard = () => {
    const key = requestyKey.trim();
    const effectiveImgModel = (requestyImgModel === 'dall-e-3' || !requestyImgModel)
      ? 'azure/openai/gpt-image-1'
      : requestyImgModel;

    const updated = {
      ...formData,
      endpoint: 'https://router.requesty.ai/v1/chat/completions',
      imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
      apiKey: key,
      model: requestyChatModel,
      defaultImgModel: effectiveImgModel,
      keys: {
        ...formData.keys,
        requesty: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'Requesty configuration applied & saved!'
    });
  };

  // Apply Stability Wizard configuration
  const applyStabilityWizard = () => {
    const key = stabilityKey.trim();
    const updated = {
      ...formData,
      imgEndpoint: 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
      defaultImgModel: stabilityImgModel,
      keys: {
        ...formData.keys,
        stability: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'Stability AI configuration applied & saved!'
    });
  };

  // Apply Anthropic Wizard configuration
  const applyAnthropicWizard = () => {
    const key = anthropicKey.trim();
    const updated = {
      ...formData,
      endpoint: 'https://api.anthropic.com/v1/messages',
      apiKey: key,
      model: anthropicChatModel,
      keys: {
        ...formData.keys,
        anthropic: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'Anthropic Claude configuration applied & saved!'
    });
  };

  // Apply DeepSeek Wizard configuration
  const applyDeepSeekWizard = () => {
    const key = deepseekKey.trim();
    const updated = {
      ...formData,
      endpoint: 'https://api.deepseek.com/chat/completions',
      apiKey: key,
      model: deepseekChatModel,
      keys: {
        ...formData.keys,
        deepseek: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'DeepSeek configuration applied & saved!'
    });
  };

  // Apply Custom Wizard configuration
  const applyCustomWizard = () => {
    const key = customKey.trim();
    const updated = {
      ...formData,
      endpoint: customEndpoint.trim() || formData.endpoint,
      imgEndpoint: customImgEndpoint.trim() || formData.imgEndpoint,
      apiKey: key,
      model: customChatModel.trim() || formData.model,
      defaultImgModel: customImgModel.trim() || formData.defaultImgModel,
      keys: {
        ...formData.keys,
        custom: key
      }
    };

    setFormData(updated);
    updateSettings(updated);
    setTestStatus({
      success: true,
      message: 'Custom configuration applied & saved!'
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in">
      <div className="bg-[#12131a] border border-ide-border rounded-2xl w-full max-w-5xl h-[84vh] min-h-[580px] shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Top Header */}
        <div className="px-5 py-3.5 border-b border-ide-border/80 bg-ide-panel/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                API & AI Provider Hub
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                  Wizard & Health Check
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                Manage your AI connections for code generation, chat, and image synthesis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Main Content (2-Column Layout) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Sidebar */}
          <div className="w-56 sm:w-64 border-r border-ide-border bg-[#0d0e14] p-3 flex flex-col gap-1 select-none">
            <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider px-2 py-1">
              Menu
            </span>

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
                <div>Provider Wizard</div>
                <div className="text-[10px] text-gray-500 font-normal">Guided Setup</div>
              </div>
            </button>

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
                <div>API Keys & Models</div>
                <div className="text-[10px] text-gray-500 font-normal">Overview of all keys</div>
              </div>
            </button>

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
                <div className="text-[10px] text-gray-500 font-normal">URLs & System Prompt</div>
              </div>
            </button>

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
                <div>Diagnostics & Test</div>
                <div className="text-[10px] text-gray-500 font-normal">Check Connection</div>
              </div>
            </button>

            {/* Current Active Status Indicator in Sidebar */}
            <div className="mt-auto p-3 rounded-xl bg-ide-panel/60 border border-ide-border/60 text-[11px] space-y-2">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                Active Status
              </span>
              <div className="flex items-center gap-2 text-gray-300">
                <Bot className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="truncate text-[10px] font-mono" title={formData.model}>
                  {formData.model || 'No Chat Model'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-300">
                <ImageIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                <span className="truncate text-[10px] font-mono" title={formData.defaultImgModel}>
                  {formData.defaultImgModel || 'No Image Model'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Main Panel Body */}
          <div className="flex-1 overflow-y-auto p-5 bg-[#12131a] space-y-5">
            {/* TAB 1: PROVIDER WIZARD */}
            {activeTab === 'wizard' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    Choose your AI Provider
                  </h3>
                  <p className="text-xs text-gray-400">
                    Select a platform to set it up turn-key in just a few clicks.
                  </p>
                </div>

                {/* Visual Provider Cards Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {WIZARD_PROVIDERS.map((prov) => {
                    const isSelected = selectedWizardId === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => {
                          setSelectedWizardId(prov.id);
                          setTestStatus(null);
                        }}
                        className={`text-left p-3 rounded-xl border transition-all relative overflow-hidden flex flex-col justify-between ${
                          isSelected
                            ? 'bg-ide-card border-purple-500 shadow-md ring-1 ring-purple-500/50'
                            : 'bg-ide-card/50 border-ide-border hover:border-gray-600 hover:bg-ide-card'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="text-xl">{prov.icon}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-ide-panel text-gray-300 font-medium border border-ide-border">
                            {prov.tag}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">{prov.name}</div>
                          <div className="text-[10px] text-gray-400 line-clamp-2 mt-0.5">
                            {prov.description}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="absolute top-1.5 right-1.5 text-purple-400">
                            <CheckCircle2 className="w-3.5 h-3.5 fill-purple-400 text-black" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Sub-Panel: Dedicated Wizard for Selected Provider */}
                <div className="border border-ide-border rounded-xl p-4 bg-ide-panel/80 space-y-4">
                  {/* CLOUDFLARE WIZARD */}
                  {selectedWizardId === 'cloudflare' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between pb-2 border-b border-ide-border">
                        <div>
                          <h4 className="text-xs font-semibold text-orange-400 flex items-center gap-1.5">
                            <span>⚡ Cloudflare Workers AI Configuration</span>
                          </h4>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            No manual URL replacement needed! Simply enter your Account ID and Token.
                          </p>
                        </div>
                        <div className="flex items-center gap-1 bg-ide-card p-1 rounded-lg border border-ide-border text-[11px]">
                          <button
                            type="button"
                            onClick={() => setCfMode('direct')}
                            className={`px-2.5 py-1 rounded transition-colors ${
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
                            className={`px-2.5 py-1 rounded transition-colors ${
                              cfMode === 'gateway'
                                ? 'bg-orange-500/20 text-orange-300 font-semibold'
                                : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            AI Gateway
                          </button>
                        </div>
                      </div>

                      {/* Account ID & Token Inputs */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                            <span>Cloudflare Account ID:</span>
                            <span className="text-red-400">*</span>
                          </label>
                          <input
                            type="text"
                            value={cfAccountId}
                            onChange={(e) => setCfAccountId(e.target.value.trim())}
                            placeholder="e.g. a1b2c3d4e5f60718293a4b5c6d7e8f90"
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 font-mono text-xs"
                          />
                          <p className="text-[10px] text-gray-500">
                            Found in the Cloudflare Dashboard on the right sidebar or in your browser URL.
                          </p>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                            <span>Cloudflare API Token:</span>
                            <span className="text-red-400">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type={showKey ? 'text' : 'password'}
                              value={cfToken}
                              onChange={(e) => setCfToken(e.target.value.trim())}
                              placeholder="Bearer Token..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 font-mono text-xs pr-12"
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
                            Token with permission: <code className="text-orange-400">Workers AI: Read</code>
                          </p>
                        </div>
                      </div>

                      {/* AI Gateway Specific Name */}
                      {cfMode === 'gateway' && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300">
                            Gateway Name:
                          </label>
                          <input
                            type="text"
                            value={cfGatewayName}
                            onChange={(e) => setCfGatewayName(e.target.value.trim())}
                            placeholder="e.g. my-gateway"
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-orange-500"
                          />
                        </div>
                      )}

                      {/* Model Selection for Cloudflare */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Chat / LLM Modell:</span>
                              {cfChatList.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-orange-500/20 text-orange-300 font-mono">
                                  {cfChatList.length} verifiziert
                                </span>
                              )}
                            </label>
                            <button
                              type="button"
                              disabled={!cfAccountId || !cfToken || isLoadingModels}
                              onClick={async () => {
                                const res = await syncProviderModels('cloudflare', { apiKey: cfToken, accountId: cfAccountId });
                                if (res.chatModels?.length > 0) setCfChatModel(res.chatModels[0].id);
                              }}
                              className="text-[10px] text-orange-400 hover:text-orange-300 flex items-center gap-1 disabled:opacity-40"
                              title="Modelle direkt von Cloudflare Workers AI abrufen"
                            >
                              <RefreshCw className={`w-2.5 h-2.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                              <span>Sync</span>
                            </button>
                          </div>
                          <select
                            value={cfChatModel}
                            onChange={(e) => setCfChatModel(e.target.value)}
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-orange-500"
                          >
                            {cfChatList.length > 0 ? (
                              cfChatList.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))
                            ) : (
                              <>
                                <option value="@cf/meta/llama-3.3-70b-instruct">@cf/meta/llama-3.3-70b-instruct (Empfohlen)</option>
                                <option value="@cf/meta/llama-3.1-8b-instruct">@cf/meta/llama-3.1-8b-instruct (Ultra Fast)</option>
                                <option value="@cf/qwen/qwen2.5-coder-32b-instruct">@cf/qwen/qwen2.5-coder-32b-instruct (Best for Code)</option>
                                <option value="@cf/deepseek-ai/deepseek-r1-distill-qwen-32b">@cf/deepseek-ai/deepseek-r1-distill-qwen-32b</option>
                              </>
                            )}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Bilderstellung Modell:</span>
                              {cfImgList.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-orange-500/20 text-orange-300 font-mono">
                                  {cfImgList.length}
                                </span>
                              )}
                            </label>
                          </div>
                          <select
                            value={cfImgModel}
                            onChange={(e) => setCfImgModel(e.target.value)}
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-orange-500"
                          >
                            {cfImgList.length > 0 ? (
                              cfImgList.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))
                            ) : (
                              <>
                                <option value="@cf/black-forest-labs/flux-1-schnell">@cf/black-forest-labs/flux-1-schnell (Empfohlen)</option>
                                <option value="@cf/bytedance/stable-diffusion-xl-lightning">@cf/bytedance/stable-diffusion-xl-lightning</option>
                                <option value="@cf/stabilityai/stable-diffusion-xl-base-1.0">@cf/stabilityai/stable-diffusion-xl-base-1.0</option>
                              </>
                            )}
                          </select>
                        </div>
                      </div>

                      {/* Live Generated URL Preview */}
                      <div className="p-2.5 rounded-lg bg-ide-card/70 border border-ide-border/60 text-[11px] space-y-1">
                        <span className="text-[10px] font-medium text-gray-400 block">Generated Endpoints:</span>
                        <div className="text-gray-300 font-mono break-all text-[10px]">
                          <span className="text-blue-400">Chat:</span>{' '}
                          {cfMode === 'direct'
                            ? `https://api.cloudflare.com/client/v4/accounts/${cfAccountId || '<ACCOUNT_ID>'}/ai/v1/chat/completions`
                            : `https://gateway.ai.cloudflare.com/v1/${cfAccountId || '<ACCOUNT_ID>'}/${cfGatewayName || 'my-gateway'}/compat/chat/completions`}
                        </div>
                        <div className="text-gray-300 font-mono break-all text-[10px]">
                          <span className="text-pink-400">Image:</span>{' '}
                          {cfMode === 'direct'
                            ? `https://api.cloudflare.com/client/v4/accounts/${cfAccountId || '<ACCOUNT_ID>'}/ai/run/${cfImgModel}`
                            : `https://gateway.ai.cloudflare.com/v1/${cfAccountId || '<ACCOUNT_ID>'}/${cfGatewayName || 'my-gateway'}/openai/images/generations`}
                        </div>
                        <div className="text-gray-400 font-mono text-[9px] pt-0.5">
                          <span className="text-yellow-400/80">Target Model:</span> {cfChatModel}
                        </div>
                      </div>

                      {/* Action & Test Buttons */}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!cfAccountId || !cfToken || testStatus?.loading}
                          onClick={() => {
                            const ep = cfMode === 'direct'
                              ? `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/v1/chat/completions`
                              : `https://gateway.ai.cloudflare.com/v1/${cfAccountId}/${cfGatewayName}/compat/chat/completions`;
                            const targetModel = cfMode === 'direct' ? cfChatModel : (cfChatModel.startsWith('workers-ai/') ? cfChatModel : `workers-ai/${cfChatModel}`);
                            runTest({ endpoint: ep, apiKey: cfToken, model: targetModel, type: 'chat' });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5 text-orange-400" />
                          )}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          disabled={!cfAccountId || !cfToken}
                          onClick={applyCloudflareWizard}
                          className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* OPENAI WIZARD */}
                  {selectedWizardId === 'openai' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-emerald-400">OpenAI Direct Configuration</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Connect directly to OpenAI for DALL-E 3 and GPT-4o.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-300">OpenAI API Key (sk-...):</label>
                        <div className="relative">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={openAiKey}
                            onChange={(e) => setOpenAiKey(e.target.value.trim())}
                            placeholder="sk-proj-..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 font-mono text-xs pr-12"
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
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Chat Modell:</span>
                              {openAiChatList.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                                  {openAiChatList.length} verifiziert
                                </span>
                              )}
                            </label>
                            <button
                              type="button"
                              disabled={!openAiKey || isLoadingModels}
                              onClick={async () => {
                                const res = await syncProviderModels('openai', { apiKey: openAiKey });
                                if (res.chatModels?.length > 0) setOpenAiChatModel(res.chatModels[0].id);
                              }}
                              className="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 disabled:opacity-40"
                              title="Verfügbare Modelle von OpenAI abrufen"
                            >
                              <RefreshCw className={`w-2.5 h-2.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                              <span>Sync</span>
                            </button>
                          </div>
                          <select
                            value={openAiChatModel}
                            onChange={(e) => setOpenAiChatModel(e.target.value)}
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                          >
                            {openAiChatList.length > 0 ? (
                              openAiChatList.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))
                            ) : (
                              <>
                                <option value="gpt-4o-mini">gpt-4o-mini (Schnell & Günstig)</option>
                                <option value="gpt-4o">gpt-4o (Volle Leistung)</option>
                                <option value="o3-mini">o3-mini (Reasoning & Code)</option>
                              </>
                            )}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Bild Modell:</span>
                              {openAiImgList.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                                  {openAiImgList.length}
                                </span>
                              )}
                            </label>
                          </div>
                          <select
                            value={openAiImgModel}
                            onChange={(e) => setOpenAiImgModel(e.target.value)}
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                          >
                            {openAiImgList.length > 0 ? (
                              openAiImgList.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))
                            ) : (
                              <>
                                <option value="dall-e-3">dall-e-3 (1024x1024 High Quality)</option>
                                <option value="dall-e-2">dall-e-2 (512x512 / Inpainting)</option>
                              </>
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!openAiKey || testStatus?.loading}
                          onClick={() => {
                            runTest({
                              endpoint: 'https://api.openai.com/v1/chat/completions',
                              apiKey: openAiKey,
                              model: openAiChatModel,
                              type: 'chat'
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          disabled={!openAiKey}
                          onClick={applyOpenAiWizard}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* REQUESTY WIZARD */}
                  {selectedWizardId === 'requesty' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-purple-400">Requesty Router Configuration</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Use a universal key for multiple AI models via Requesty.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-300">Requesty Router API Key:</label>
                        <div className="relative">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={requestyKey}
                            onChange={(e) => setRequestyKey(e.target.value.trim())}
                            placeholder="req_..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 font-mono text-xs pr-12"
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
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Approved Chat Models:</span>
                              {requestyApprovedModels.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 font-mono">
                                  {requestyApprovedModels.length} approved
                                </span>
                              )}
                            </label>
                            <button
                              type="button"
                              disabled={!requestyKey || isLoadingRequestyModels}
                              onClick={async () => {
                                const res = await syncRequestyModels(requestyKey);
                                if (res.chatModels?.length > 0) {
                                  setRequestyChatModel(res.chatModels[0].id);
                                }
                              }}
                              className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 disabled:opacity-40"
                              title="Fetch approved models from your Requesty account"
                            >
                              <RefreshCw className={`w-2.5 h-2.5 ${isLoadingRequestyModels ? 'animate-spin' : ''}`} />
                              <span>Sync</span>
                            </button>
                          </div>

                          {requestyApprovedModels.length > 0 ? (
                            <select
                              value={requestyChatModel}
                              onChange={(e) => setRequestyChatModel(e.target.value)}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                            >
                              {requestyApprovedModels.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.id}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="space-y-1">
                              <button
                                type="button"
                                disabled={!requestyKey || isLoadingRequestyModels}
                                onClick={async () => {
                                  const res = await syncRequestyModels(requestyKey);
                                  if (res.chatModels?.length > 0) {
                                    setRequestyChatModel(res.chatModels[0].id);
                                  }
                                }}
                                className="w-full py-2 px-3 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 hover:bg-purple-500/25 text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
                              >
                                {isLoadingRequestyModels ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                                ) : (
                                  <RefreshCw className="w-3.5 h-3.5 text-purple-400" />
                                )}
                                <span>Load approved models from Requesty</span>
                              </button>
                              <p className="text-[10px] text-gray-500">
                                Only shows models that are approved in your Requesty dashboard.
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                            <span>Approved Image Model (Images API):</span>
                            {requestyApprovedImageModels.length > 0 && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-pink-500/20 text-pink-300 font-mono">
                                {requestyApprovedImageModels.length}
                              </span>
                            )}
                          </label>

                          {requestyApprovedImageModels.length > 0 ? (
                            <select
                              value={requestyImgModel}
                              onChange={(e) => setRequestyImgModel(e.target.value)}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                            >
                              {requestyApprovedImageModels.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.id}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <select
                              value={requestyImgModel}
                              onChange={(e) => setRequestyImgModel(e.target.value)}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                            >
                              <option value="azure/openai/gpt-image-1">azure/openai/gpt-image-1 (DALL-E 3 Azure - Recommended)</option>
                              <option value="azure/openai/gpt-image-2">azure/openai/gpt-image-2 (GPT Image 2)</option>
                              <option value="openai/gpt-image-2">openai/gpt-image-2</option>
                              <option value="vertex/google/gemini-2.5-flash-image">vertex/google/gemini-2.5-flash-image (Gemini Image)</option>
                              <option value="vertex/google/gemini-3.1-flash-image">vertex/google/gemini-3.1-flash-image</option>
                              <option value="azure/mai-image-2.5">azure/mai-image-2.5</option>
                            </select>
                          )}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-[11px] text-purple-200 flex items-center justify-between">
                        <span>
                          <span className="font-semibold">Note:</span> Strictly displaying only the chat and image models approved for your Requesty key.
                        </span>
                        {requestyApprovedModels.length > 0 && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono whitespace-nowrap ml-2">
                            {requestyApprovedModels.length} Chat / {requestyApprovedImageModels.length} Image
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!requestyKey || testStatus?.loading}
                            onClick={() => {
                              runTest({
                                endpoint: 'https://router.requesty.ai/v1/chat/completions',
                                apiKey: requestyKey,
                                model: requestyChatModel,
                                type: 'chat'
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                          >
                            {testStatus?.loading && testStatus?.type === 'chat' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                            ) : (
                              <RefreshCw className="w-3.5 h-3.5 text-purple-400" />
                            )}
                            <span>Test Chat</span>
                          </button>

                          <button
                            type="button"
                            disabled={!requestyKey || testStatus?.loading}
                            onClick={() => {
                              runTest({
                                endpoint: 'https://router.requesty.ai/v1/images/generations',
                                apiKey: requestyKey,
                                model: requestyImgModel,
                                type: 'image'
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                          >
                            {testStatus?.loading && testStatus?.type === 'image' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-400" />
                            ) : (
                              <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                            )}
                            <span>Test Image</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={!requestyKey}
                          onClick={applyRequestyWizard}
                          className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STABILITY AI WIZARD */}
                  {selectedWizardId === 'stability' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-pink-400">Stability AI Configuration</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Official Stability AI API for SDXL 1.0 and image inpainting.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-300">Stability API Key:</label>
                        <div className="relative">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={stabilityKey}
                            onChange={(e) => setStabilityKey(e.target.value.trim())}
                            placeholder="sk-..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-pink-500 font-mono text-xs pr-12"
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

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!stabilityKey || testStatus?.loading}
                          onClick={() => {
                            runTest({
                              endpoint: 'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
                              apiKey: stabilityKey,
                              model: 'sdxl-1.0',
                              type: 'image'
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-pink-400" />}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          disabled={!stabilityKey}
                          onClick={applyStabilityWizard}
                          className="px-4 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ANTHROPIC WIZARD */}
                  {selectedWizardId === 'anthropic' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-amber-400">Anthropic Claude Configuration</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Use Claude 3.5 Sonnet & Haiku with your own Anthropic API key.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-300">Anthropic API Key (sk-ant-...):</label>
                        <div className="relative">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={anthropicKey}
                            onChange={(e) => setAnthropicKey(e.target.value.trim())}
                            placeholder="sk-ant-api03-..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-amber-500 font-mono text-xs pr-12"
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
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                            <span>Chat Modell:</span>
                            {anthropicChatList.length > 0 && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                                {anthropicChatList.length} verifiziert
                              </span>
                            )}
                          </label>
                          <button
                            type="button"
                            disabled={!anthropicKey || isLoadingModels}
                            onClick={async () => {
                              const res = await syncProviderModels('anthropic', { apiKey: anthropicKey });
                              if (res.chatModels?.length > 0) setAnthropicChatModel(res.chatModels[0].id);
                            }}
                            className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 disabled:opacity-40"
                            title="Verfügbare Modelle von Anthropic abrufen"
                          >
                            <RefreshCw className={`w-2.5 h-2.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                            <span>Sync</span>
                          </button>
                        </div>
                        <select
                          value={anthropicChatModel}
                          onChange={(e) => setAnthropicChatModel(e.target.value)}
                          className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                        >
                          {anthropicChatList.length > 0 ? (
                            anthropicChatList.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label || m.id}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="claude-3-7-sonnet-20250219">claude-3-7-sonnet-20250219 (Latest)</option>
                              <option value="claude-3-5-sonnet-20241022">claude-3-5-sonnet-20241022 (Empfohlen)</option>
                              <option value="claude-3-5-haiku-20241022">claude-3-5-haiku-20241022 (Fast)</option>
                              <option value="claude-3-opus-20240229">claude-3-opus-20240229</option>
                            </>
                          )}
                        </select>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!anthropicKey || testStatus?.loading}
                          onClick={() => {
                            runTest({
                              endpoint: 'https://api.anthropic.com/v1/messages',
                              apiKey: anthropicKey,
                              model: anthropicChatModel,
                              type: 'chat'
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-amber-400" />}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          disabled={!anthropicKey}
                          onClick={applyAnthropicWizard}
                          className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DEEPSEEK WIZARD */}
                  {selectedWizardId === 'deepseek' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-cyan-400">DeepSeek Direct Configuration</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Nutze DeepSeek-Chat (V3) und DeepSeek-Reasoner (R1) direkt mit deinem API-Key.
                        </p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-medium text-gray-300">DeepSeek API Key (sk-...):</label>
                        <div className="relative">
                          <input
                            type={showKey ? 'text' : 'password'}
                            value={deepseekKey}
                            onChange={(e) => setDeepseekKey(e.target.value.trim())}
                            placeholder="sk-..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500 font-mono text-xs pr-12"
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
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                            <span>Chat Modell:</span>
                            {deepseekChatList.length > 0 && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">
                                {deepseekChatList.length} verifiziert
                              </span>
                            )}
                          </label>
                          <button
                            type="button"
                            disabled={!deepseekKey || isLoadingModels}
                            onClick={async () => {
                              const res = await syncProviderModels('deepseek', { apiKey: deepseekKey });
                              if (res.chatModels?.length > 0) setDeepseekChatModel(res.chatModels[0].id);
                            }}
                            className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 disabled:opacity-40"
                            title="Modelle von DeepSeek abrufen"
                          >
                            <RefreshCw className={`w-2.5 h-2.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                            <span>Sync</span>
                          </button>
                        </div>
                        <select
                          value={deepseekChatModel}
                          onChange={(e) => setDeepseekChatModel(e.target.value)}
                          className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                        >
                          {deepseekChatList.length > 0 ? (
                            deepseekChatList.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label || m.id}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="deepseek-chat">deepseek-chat (DeepSeek-V3)</option>
                              <option value="deepseek-reasoner">deepseek-reasoner (DeepSeek-R1)</option>
                            </>
                          )}
                        </select>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!deepseekKey || testStatus?.loading}
                          onClick={() => {
                            runTest({
                              endpoint: 'https://api.deepseek.com/chat/completions',
                              apiKey: deepseekKey,
                              model: deepseekChatModel,
                              type: 'chat'
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          disabled={!deepseekKey}
                          onClick={applyDeepSeekWizard}
                          className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CUSTOM WIZARD */}
                  {selectedWizardId === 'custom' && (
                    <div className="space-y-4">
                      <div className="pb-2 border-b border-ide-border">
                        <h4 className="text-xs font-semibold text-blue-400">Custom Endpoint / Proxy Setup</h4>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Connect any OpenAI-compatible server such as Ollama, LM Studio, vLLM, or custom proxies.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300">Chat Endpoint URL:</label>
                          <input
                            type="text"
                            value={customEndpoint}
                            onChange={(e) => setCustomEndpoint(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300">Image Endpoint URL (optional):</label>
                          <input
                            type="text"
                            value={customImgEndpoint}
                            onChange={(e) => setCustomImgEndpoint(e.target.value)}
                            placeholder="https://..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-gray-300">Custom API Key:</label>
                          <input
                            type="password"
                            value={customKey}
                            onChange={(e) => setCustomKey(e.target.value)}
                            placeholder="API key or leave empty for local servers"
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1">
                              <span>Model Name:</span>
                              {customChatList.length > 0 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                                  {customChatList.length} geladen
                                </span>
                              )}
                            </label>
                            <button
                              type="button"
                              disabled={!customEndpoint || isLoadingModels}
                              onClick={async () => {
                                const res = await syncProviderModels('custom', { endpoint: customEndpoint, apiKey: customKey });
                                if (res.chatModels?.length > 0) setCustomChatModel(res.chatModels[0].id);
                              }}
                              className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 disabled:opacity-40"
                              title="Modelle von deinem Server (/v1/models) abrufen"
                            >
                              <RefreshCw className={`w-2.5 h-2.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                              <span>Sync</span>
                            </button>
                          </div>
                          {customChatList.length > 0 ? (
                            <select
                              value={customChatModel}
                              onChange={(e) => setCustomChatModel(e.target.value)}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                            >
                              {customChatList.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={customChatModel}
                              onChange={(e) => setCustomChatModel(e.target.value)}
                              placeholder="e.g. llama3, qwen2.5-coder..."
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                            />
                          )}
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                            <span>Custom Image Model:</span>
                          </label>
                          <input
                            type="text"
                            value={customImgModel}
                            onChange={(e) => setCustomImgModel(e.target.value)}
                            placeholder="e.g. flux-schnell, sdxl-1.0, dall-e-2..."
                            className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          disabled={!customEndpoint || testStatus?.loading}
                          onClick={() => {
                            runTest({
                              endpoint: customEndpoint,
                              apiKey: customKey,
                              model: customChatModel,
                              type: 'chat'
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-xs text-gray-200 disabled:opacity-50 flex items-center gap-1.5 transition-colors"
                        >
                          {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-blue-400" />}
                          <span>Test Connection</span>
                        </button>

                        <button
                          type="button"
                          onClick={applyCustomWizard}
                          className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Set as Active Provider</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Status / Feedback Banner */}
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
                    <div className="flex-1 text-[11px]">
                      <span>{testStatus.message}</span>
                      {testStatus.latencyMs && (
                        <span className="ml-2 font-mono opacity-75">({testStatus.latencyMs}ms)</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: API KEYS & MODELS */}
            {activeTab === 'keys' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <Key className="w-4 h-4 text-emerald-400" />
                    API Keys & Model Assignments
                  </h3>
                  <p className="text-xs text-gray-400">
                    View and customize all stored keys and default models directly.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Requesty Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      <span>Requesty Router API Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.requesty || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, requesty: e.target.value }
                      })}
                      placeholder="req_..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Router for Claude, GPT, DeepSeek, DALL-E</p>
                  </div>

                  {/* OpenAI Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-emerald-400" />
                      <span>OpenAI API Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.openai || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, openai: e.target.value }
                      })}
                      placeholder="sk-..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Direct key for OpenAI / DALL-E</p>
                  </div>

                  {/* Cloudflare Token */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-orange-400" />
                      <span>Cloudflare Workers AI Token:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.cloudflareToken || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, cloudflareToken: e.target.value }
                      })}
                      placeholder="Cloudflare API Token..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Token for Workers AI or AI Gateway</p>
                  </div>

                  {/* Cloudflare Account ID */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-orange-400" />
                      <span>Cloudflare Account ID:</span>
                    </label>
                    <input
                      type="text"
                      value={formData.keys?.cloudflareAccount || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, cloudflareAccount: e.target.value.trim() }
                      })}
                      placeholder="32-character Account ID..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Cloudflare Dashboard Account ID</p>
                  </div>

                  {/* Anthropic Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5 text-amber-400" />
                      <span>Anthropic Claude API Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.anthropic || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, anthropic: e.target.value }
                      })}
                      placeholder="sk-ant-..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Claude 3.5 Sonnet / Haiku direct</p>
                  </div>

                  {/* Stability AI Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                      <span>Stability AI Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.stability || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, stability: e.target.value }
                      })}
                      placeholder="sk-..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">SDXL & Inpainting API</p>
                  </div>

                  {/* DeepSeek Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-cyan-400" />
                      <span>DeepSeek API Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.deepseek || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, deepseek: e.target.value }
                      })}
                      placeholder="sk-..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">DeepSeek Direct API</p>
                  </div>

                  {/* Custom Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-blue-400" />
                      <span>Custom Endpoint Key:</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.custom || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, custom: e.target.value }
                      })}
                      placeholder="API key for custom server..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">For Ollama, LM Studio or Custom Proxy</p>
                  </div>

                  {/* Dedicated Image Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                      <span>Dedicated Image Key (optional override):</span>
                    </label>
                    <input
                      type="password"
                      value={formData.keys?.image || ''}
                      onChange={(e) => setFormData({
                        ...formData,
                        keys: { ...formData.keys, image: e.target.value }
                      })}
                      placeholder="By default, the active provider key is used"
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Overrides the key for image generation if needed</p>
                  </div>

                  {/* Universal / Active Key */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-gray-400" />
                      <span>Active Provider Key (Universal):</span>
                    </label>
                    <input
                      type="password"
                      value={formData.apiKey || ''}
                      onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                      placeholder="Active token..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                    <p className="text-[10px] text-gray-500">Automatically populated from chosen active provider</p>
                  </div>
                </div>

                <div className="border-t border-ide-border pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    {(() => {
                      const ep = (formData.endpoint || '').toLowerCase();
                      let formProv = 'custom';
                      if (ep.includes('cloudflare.com')) formProv = 'cloudflare';
                      else if (ep.includes('api.openai.com')) formProv = 'openai';
                      else if (ep.includes('anthropic.com')) formProv = 'anthropic';
                      else if (ep.includes('deepseek.com')) formProv = 'deepseek';
                      else if (ep.includes('requesty.ai')) formProv = 'requesty';

                      const list = providerModelsCache?.[formProv]?.chatModels || [];

                      return (
                        <>
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                            <Bot className="w-3.5 h-3.5 text-purple-400" />
                            <span>Aktives Chat-Modell ({formProv}):</span>
                            {list.length > 0 && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 font-mono">
                                {list.length} approved
                              </span>
                            )}
                          </label>
                          {list.length > 0 ? (
                            <select
                              value={formData.model}
                              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                            >
                              {list.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={formData.model}
                              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                            />
                          )}
                        </>
                      );
                    })()}
                  </div>

                  <div className="space-y-1">
                    {(() => {
                      const ep = (formData.imgEndpoint || '').toLowerCase();
                      let formProv = 'custom';
                      if (ep.includes('cloudflare.com')) formProv = 'cloudflare';
                      else if (ep.includes('api.openai.com')) formProv = 'openai';
                      else if (ep.includes('stability.ai')) formProv = 'stability';
                      else if (ep.includes('requesty.ai')) formProv = 'requesty';

                      const list = providerModelsCache?.[formProv]?.imageModels || [];

                      return (
                        <>
                          <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                            <span>Aktives Bild-Modell ({formProv}):</span>
                            {list.length > 0 && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-pink-500/20 text-pink-300 font-mono">
                                {list.length} approved
                              </span>
                            )}
                          </label>
                          {list.length > 0 ? (
                            <select
                              value={formData.defaultImgModel}
                              onChange={(e) => setFormData({ ...formData, defaultImgModel: e.target.value })}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                            >
                              {list.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label || m.id}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={formData.defaultImgModel}
                              onChange={(e) => setFormData({ ...formData, defaultImgModel: e.target.value })}
                              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                            />
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ENDPOINTS & PROMPT */}
            {activeTab === 'endpoints' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-400" />
                    Endpoints & System Controls
                  </h3>
                  <p className="text-xs text-gray-400">
                    Direct configuration of target URLs and global system prompt.
                  </p>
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
                      onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                      placeholder="https://..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                      <span>Image Generations Endpoint URL:</span>
                    </label>
                    <input
                      type="text"
                      value={formData.imgEndpoint}
                      onChange={(e) => setFormData({ ...formData, imgEndpoint: e.target.value })}
                      placeholder="https://..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-gray-300 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-purple-400" />
                      <span>System Prompt for Code Assistant:</span>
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

            {/* TAB 4: DIAGNOSTICS & HEALTH CHECK */}
            {activeTab === 'diagnostics' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-pink-400" />
                    Live Health Check & Connection Diagnostics
                  </h3>
                  <p className="text-xs text-gray-400">
                    Test directly from the browser whether your configured endpoints and tokens respond.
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
                      {formData.endpoint || 'No endpoint configured'}
                    </div>

                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => {
                        runTest({
                          endpoint: formData.endpoint,
                          apiKey: resolveKeyForEndpoint(formData.endpoint, 'chat'),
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
                      <span>Run Chat Ping</span>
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
                      {formData.imgEndpoint || 'No endpoint configured'}
                    </div>

                    <button
                      type="button"
                      disabled={testStatus?.loading}
                      onClick={() => {
                        runTest({
                          endpoint: formData.imgEndpoint,
                          apiKey: resolveKeyForEndpoint(formData.imgEndpoint, 'image'),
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
                      <span>Run Image Ping</span>
                    </button>
                  </div>
                </div>

                {/* Test Feedback Display */}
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
                          ? 'Diagnostic test running...'
                          : testStatus.success
                          ? 'Connection established successfully!'
                          : 'Connection test failed'}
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
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="px-5 py-3 bg-[#0d0e14] border-t border-ide-border flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] text-gray-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Changes are saved/encrypted locally in your browser.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="px-4 py-1.5 rounded-lg border border-ide-border text-gray-300 hover:text-white hover:bg-ide-card text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save & Close</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
