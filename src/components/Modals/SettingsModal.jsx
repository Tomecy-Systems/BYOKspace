import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Settings, Key, Globe, Shield, Bot, Image as ImageIcon } from 'lucide-react';

export default function SettingsModal() {
  const { isSettingsOpen, setIsSettingsOpen, settings, updateSettings, providers } = useApp();
  const [formData, setFormData] = useState(settings);
  const [activeTab, setActiveTab] = useState('general');
  const [showKey, setShowKey] = useState(false);

  if (!isSettingsOpen) return null;

  const handleSave = () => {
    updateSettings(formData);
    setIsSettingsOpen(false);
  };

  const selectProviderPreset = (provider) => {
    let ep = provider.endpoint || '';
    let imgEp = provider.imgEndpoint || '';

    if (ep.includes('{ACCOUNT_ID}') || imgEp.includes('{ACCOUNT_ID}')) {
      const accId = prompt('Bitte gib deine Cloudflare Account-ID ein (zu finden rechts in der Cloudflare Dashboard URL oder Übersicht):');
      if (accId && accId.trim()) {
        ep = ep.replaceAll('{ACCOUNT_ID}', accId.trim());
        imgEp = imgEp.replaceAll('{ACCOUNT_ID}', accId.trim());
      }
    }

    if (ep.includes('{GATEWAY_NAME}') || imgEp.includes('{GATEWAY_NAME}')) {
      const gwName = prompt('Bitte gib deinen Cloudflare AI Gateway Namen ein:') || 'my-gateway';
      if (gwName && gwName.trim()) {
        ep = ep.replaceAll('{GATEWAY_NAME}', gwName.trim());
        imgEp = imgEp.replaceAll('{GATEWAY_NAME}', gwName.trim());
      }
    }

    setFormData(prev => ({
      ...prev,
      endpoint: ep || prev.endpoint,
      imgEndpoint: imgEp || prev.imgEndpoint,
      model: provider.defaultModel || prev.model,
      defaultImgModel: provider.defaultImgModel || prev.defaultImgModel
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-ide-panel border border-ide-border rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-ide-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-purple-400" />
            <h2 className="text-sm font-semibold text-white">API & Provider Configuration</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(false)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preset Providers Quick Select */}
        <div className="p-3 bg-ide-subpanel border-b border-ide-border">
          <span className="text-[11px] font-medium text-gray-400 block mb-1.5">Preset Providers:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {providers.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProviderPreset(p)}
                className="px-2.5 py-1 rounded bg-ide-card border border-ide-border text-xs text-gray-300 hover:text-white hover:border-purple-500 whitespace-nowrap transition-colors"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* Settings Body */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Main API Key */}
          <div className="space-y-1">
            <label className="text-gray-300 font-medium flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-purple-400" />
              <span>Universal / Provider API Key:</span>
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-ide-accent font-mono text-xs pr-16"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 hover:text-white px-1.5 py-0.5 rounded bg-ide-subpanel"
              >
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="text-[10px] text-gray-500">
              Works directly with Requesty, OpenAI, Civitai, DeepSeek, or Stability.
            </p>
          </div>

          {/* Endpoints */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-gray-300 font-medium flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-400" />
                <span>Chat Endpoint:</span>
              </label>
              <input
                type="text"
                value={formData.endpoint}
                onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-medium flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                <span>Image Endpoint:</span>
              </label>
              <input
                type="text"
                value={formData.imgEndpoint}
                onChange={(e) => setFormData({ ...formData, imgEndpoint: e.target.value })}
                className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
              />
            </div>
          </div>

          {/* Dedicated Image Key */}
          <div className="space-y-1">
            <label className="text-gray-300 font-medium flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-pink-400" />
              <span>Dedicated Image API Key (optional):</span>
            </label>
            <input
              type="password"
              value={formData.keys.image}
              onChange={(e) => setFormData({
                ...formData,
                keys: { ...formData.keys, image: e.target.value }
              })}
              placeholder="Leave blank to use universal API key"
              className="w-full bg-ide-card border border-ide-border rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-ide-accent font-mono text-xs"
            />
          </div>

          {/* Models */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-gray-300 font-medium flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-purple-400" />
                <span>Default Chat Model:</span>
              </label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-medium flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                <span>Default Image Model:</span>
              </label>
              <input
                type="text"
                value={formData.defaultImgModel}
                onChange={(e) => setFormData({ ...formData, defaultImgModel: e.target.value })}
                className="w-full bg-ide-card border border-ide-border rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-ide-accent"
              />
            </div>
          </div>

          {/* System Prompt */}
          <div className="space-y-1">
            <label className="text-gray-300 font-medium">System Prompt:</label>
            <textarea
              value={formData.sysPrompt}
              onChange={(e) => setFormData({ ...formData, sysPrompt: e.target.value })}
              rows={2}
              className="w-full bg-ide-card border border-ide-border rounded-lg p-2.5 text-white text-xs focus:outline-none focus:border-ide-accent resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-ide-subpanel border-t border-ide-border flex items-center justify-end gap-2">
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
            className="px-4 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
