import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { testProviderConnection } from '../../utils/api';
import {
  X,
  Key,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Zap,
  Check,
  ArrowRight,
  ArrowLeft,
  Image as ImageIcon,
  MessageSquare,
  ShieldCheck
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
    defaultCapabilities: ['chat', 'image', 'audio', 'video', 'music'],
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
    defaultCapabilities: ['chat', 'image', 'audio'],
    docsUrl: 'https://requesty.ai',
    keyHint: 'Deinen Requesty API-Key findest du im Requesty Dashboard.'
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
    defaultCapabilities: ['chat', 'image', 'audio'],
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
    id: 'elevenlabs',
    name: 'ElevenLabs',
    tag: 'KI-Voice & Cloning',
    icon: '🎙️',
    endpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
    imgEndpoint: '',
    defaultModel: 'eleven_multilingual_v2',
    defaultImgModel: '',
    defaultCapabilities: ['audio'],
    docsUrl: 'https://elevenlabs.io/app/settings/api-keys',
    keyHint: 'ElevenLabs API-Key (xi-api-key) aus deinem ElevenLabs Dashboard.'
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
  { id: 'audio', label: 'Voice (Sprache)', icon: '🎙️', desc: 'Text-to-Speech, Voice Cloning & STT' },
  { id: 'video', label: 'Video', icon: '🎥', desc: 'Generative Videos & Animation' },
  { id: 'music', label: 'Musik & Songs', icon: '🎵', desc: 'Generative Musik, Instrumentals & SFX' },
  { id: 'embeddings', label: 'Embeddings / Rerank', icon: '🧠', desc: 'Semantische Vektorsuche & RAG' }
];

export default function ApiProfileModal({ isOpen, onClose, endpoint = null }) {
  const {
    settings,
    updateSettings,
    addEndpoint,
    updateEndpoint
  } = useApp();

  const isEditing = Boolean(endpoint?.id);
  const [wizardStep, setWizardStep] = useState(1);
  const [showKey, setShowKey] = useState(false);

  // Form Fields
  const [selectedProviderId, setSelectedProviderId] = useState('openai');
  const [formName, setFormName] = useState('OpenAI Direct');
  const [formEndpoint, setFormEndpoint] = useState('https://api.openai.com/v1/chat/completions');
  const [formImgEndpoint, setFormImgEndpoint] = useState('https://api.openai.com/v1/images/generations');
  const [formApiKey, setFormApiKey] = useState('');
  const [formCapabilities, setFormCapabilities] = useState(['chat', 'image']);
  const [formCustomPrompt, setFormCustomPrompt] = useState('');
  const [formDefaultModel, setFormDefaultModel] = useState('gpt-4o');
  const [formDefaultImgModel, setFormDefaultImgModel] = useState('dall-e-3');

  // Diagnostics & Health check
  const [testStatus, setTestStatus] = useState(null);

  // Populate or reset form whenever modal opens or endpoint changes
  useEffect(() => {
    if (isOpen) {
      if (endpoint) {
        // Edit mode
        setSelectedProviderId(endpoint.type || (endpoint.endpoint?.includes('kie.ai') ? 'kie' : 'custom'));
        setFormName(endpoint.name || 'Endpoint');
        setFormEndpoint(endpoint.endpoint || '');
        setFormImgEndpoint(endpoint.imgEndpoint || '');
        setFormApiKey(endpoint.apiKey || '');
        setFormCapabilities(Array.isArray(endpoint.capabilities) && endpoint.capabilities.length > 0 ? endpoint.capabilities : ['chat']);
        setFormCustomPrompt(endpoint.customPrompt || '');
        setFormDefaultModel(endpoint.defaultModel || 'gpt-4o');
        setFormDefaultImgModel(endpoint.defaultImgModel || '4o-image-api');
        setWizardStep(1);
      } else {
        // New mode: Default to OpenAI template
        applyProviderTemplate('openai');
        setWizardStep(1);
      }
      setTestStatus(null);
    }
  }, [isOpen, endpoint]);

  if (!isOpen) return null;

  const applyProviderTemplate = (provId) => {
    setSelectedProviderId(provId);
    const tmpl = PROVIDER_OPTIONS.find(p => p.id === provId) || PROVIDER_OPTIONS[0];
    setFormName(tmpl.name);
    setFormEndpoint(tmpl.endpoint);
    setFormImgEndpoint(tmpl.imgEndpoint);
    setFormCapabilities(tmpl.defaultCapabilities || ['chat']);
    setFormDefaultModel(tmpl.defaultModel || 'gpt-4o');
    setFormDefaultImgModel(tmpl.defaultImgModel || '');
    
    // Auto-fill from existing settings keys if present
    if (settings?.keys?.[provId]) {
      setFormApiKey(settings.keys[provId]);
    } else if (provId === 'kie' && settings?.apiKey) {
      setFormApiKey(settings.apiKey);
    } else {
      setFormApiKey('');
    }
    setTestStatus(null);
  };

  const toggleCapability = (capId) => {
    setFormCapabilities(prev => {
      if (prev.includes(capId)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter(c => c !== capId);
      }
      return [...prev, capId];
    });
  };

  const handleTestConnection = async () => {
    if (!formEndpoint) {
      setTestStatus({ loading: false, success: false, message: 'Bitte gib zuerst eine Endpoint-URL an.' });
      return;
    }

    setTestStatus({ loading: true, message: 'Verbindung wird getestet...' });
    try {
      const res = await testProviderConnection({
        endpoint: formEndpoint,
        apiKey: formApiKey,
        type: selectedProviderId,
        defaultModel: formDefaultModel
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
        message: err.message || 'Verbindung fehlgeschlagen'
      });
    }
  };

  const handleSave = () => {
    if (!formEndpoint || !formEndpoint.trim()) {
      alert('Bitte gib eine gültige Endpoint-URL an.');
      return;
    }

    const endpointObj = {
      id: endpoint?.id || `${selectedProviderId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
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

    if (isEditing) {
      updateEndpoint(endpoint.id, endpointObj);
    } else {
      addEndpoint(endpointObj);
    }

    // Also sync key into global settings if applicable
    if (endpointObj.apiKey) {
      updateSettings({
        ...settings,
        keys: {
          ...settings?.keys,
          [selectedProviderId]: endpointObj.apiKey
        }
      });
    }

    onClose();
  };

  const currentProviderObj = PROVIDER_OPTIONS.find(p => p.id === selectedProviderId) || PROVIDER_OPTIONS[0];
  const isLocalEndpoint = (formEndpoint || '').includes('localhost') || (formEndpoint || '').includes('127.0.0.1');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in select-none">
      <div className="bg-[#101118] border border-ide-border rounded-2xl w-full max-w-3xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-ide-border/80 bg-ide-panel/90 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-teal-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                {isEditing ? `Profil bearbeiten: ${formName}` : 'Neue API verbinden'}
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  {isEditing ? 'Bearbeitungs-Modus' : 'Schritt-für-Schritt Assistent'}
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                {isEditing 
                  ? 'Passe Zugangsdaten, Endpunkt-URLs, Fähigkeiten oder Vorab-Prompts dieses Profils an.' 
                  : 'Wähle einen Provider, hinterlege deine Zugangsdaten und teste die Verbindung.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Tabs */}
        <div className="px-5 py-2.5 bg-ide-card/40 border-b border-ide-border/60 flex items-center justify-between text-xs overflow-x-auto flex-shrink-0">
          <div className="flex items-center gap-1.5">
            {[
              { step: 1, label: '1. Provider-Vorlage' },
              { step: 2, label: '2. Zugangsdaten & URLs' },
              { step: 3, label: '3. Können & Prompt' },
              { step: 4, label: '4. Test & Speichern' }
            ].map(tab => (
              <button
                key={tab.step}
                type="button"
                onClick={() => setWizardStep(tab.step)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  wizardStep === tab.step
                    ? 'bg-purple-600 text-white shadow-sm'
                    : wizardStep > tab.step
                    ? 'bg-ide-card text-emerald-400 hover:text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {wizardStep > tab.step && <Check className="w-3 h-3 text-emerald-400" />}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 select-text">
          {/* STEP 1: PROVIDER TEMPLATE SELECTION */}
          {wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="text-xs font-semibold text-gray-200 block mb-1">
                  Wähle einen Provider oder eine Vorlage:
                </label>
                <p className="text-[11px] text-gray-400 mb-3">
                  Wähle deinen Dienst aus, um die passenden URLs und Modell-Standards automatisch vorzubereiten:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PROVIDER_OPTIONS.map(prov => {
                    const isSelected = selectedProviderId === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => applyProviderTemplate(prov.id)}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'bg-purple-600/15 border-purple-500 shadow-md ring-1 ring-purple-500/40 text-white'
                            : 'bg-ide-card/50 border-ide-border hover:border-gray-500 hover:bg-ide-card text-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xl">{prov.icon}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                            isSelected ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'bg-ide-subpanel text-gray-400'
                          }`}>
                            {prov.tag}
                          </span>
                        </div>
                        <div className="font-semibold text-xs text-white">{prov.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Profile Name & Provider Details */}
              <div className="p-3.5 rounded-xl bg-ide-card/40 border border-ide-border space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-200">
                    Bezeichnung des Profils:
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="z.B. Mein OpenAI GPT-4o, Groq LPU, Ollama Lokal..."
                    className="w-full bg-ide-panel border border-ide-border rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="p-3 rounded-lg bg-ide-panel/80 border border-ide-border/80 flex items-start gap-3 text-xs">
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
              </div>

              {/* Step 1 Footer */}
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
            <div className="space-y-4 animate-fade-in">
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
                        <span>Key anfordern / öffnen</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={formApiKey}
                      onChange={(e) => setFormApiKey(e.target.value)}
                      placeholder={isLocalEndpoint ? 'Optional bei lokalen Modellen (Ollama / LM Studio)' : 'sk-... oder Provider-Token'}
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

                {/* Default Chat Model */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-200">
                    Standard-Modell-ID:
                  </label>
                  <input
                    type="text"
                    value={formDefaultModel}
                    onChange={(e) => setFormDefaultModel(e.target.value)}
                    placeholder="z.B. gpt-4o, llama-3.3-70b-versatile, claude-3-7-sonnet..."
                    className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                  />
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

              {/* Step 2 Footer */}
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

          {/* STEP 3: CAPABILITIES & CUSTOM SYSTEM PROMPT */}
          {wizardStep === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Können / Einsatzzwecke dieser API:</span>
                </label>
                <p className="text-[11px] text-gray-400">
                  Wähle aus, für welche Aufgaben du diese API in Mosaicoder nutzen möchtest:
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

              {/* Custom Vorab-Prompt */}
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
                  placeholder="z.B.: Du agierst als spezialisierter Lead-Architekt für TypeScript & React. Liefere stets präzisen, modularen Code mit Tests."
                  className="w-full bg-ide-card border border-ide-border rounded-lg p-3 text-white text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
                />
                <p className="text-[11px] text-gray-400">
                  💡 Dieser Vorab-Prompt wird jedem Aufruf an diese API als primäre System-Instruktion vorangestellt.
                </p>
              </div>

              {/* Step 3 Footer */}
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

          {/* STEP 4: DIAGNOSTICS, SUMMARY & SAVE */}
          {wizardStep === 4 && (
            <div className="space-y-4 animate-fade-in">
              {/* Test Connection Button & Result */}
              <div className="p-4 rounded-xl bg-ide-card/50 border border-ide-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Verbindung & Latenz testen:</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      Sendet einen Ping-Request an den Endpunkt und misst die Antwortzeit.
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testStatus?.loading}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>{testStatus?.loading ? 'Test läuft...' : 'Verbindung testen'}</span>
                  </button>
                </div>

                {testStatus && (
                  <div className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 animate-fade-in ${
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
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                          Latenz: {testStatus.latencyMs} ms
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Summary Box */}
              <div className="p-3.5 rounded-xl bg-ide-card/40 border border-ide-border text-xs space-y-1.5">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>Zusammenfassung des Profils:</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-300">
                  <div><span className="text-gray-500">Name:</span> {formName}</div>
                  <div><span className="text-gray-500">Provider:</span> {currentProviderObj.name}</div>
                  <div className="truncate"><span className="text-gray-500">Endpoint:</span> {formEndpoint}</div>
                  <div><span className="text-gray-500">Können:</span> {formCapabilities.join(', ')}</div>
                  {formCustomPrompt && (
                    <div className="col-span-1 sm:col-span-2 text-[10px] text-purple-300 bg-purple-500/10 p-2 rounded border border-purple-500/20">
                      <span className="font-semibold">Vorab-Prompt:</span> {formCustomPrompt.slice(0, 100)}{formCustomPrompt.length > 100 ? '...' : ''}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 4 Footer */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Zurück</span>
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>{isEditing ? 'Profil aktualisieren' : 'Als Profil speichern'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
