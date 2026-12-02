import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import {
  X,
  Search,
  Plus,
  RefreshCw,
  Trash2,
  Check,
  Tag,
  Cpu,
  Layers,
  Sparkles,
  Info,
  Filter,
  ArrowRight,
  ShieldAlert,
  Volume2,
  Image as ImageIcon,
  MessageSquare,
  Film,
  Music,
  CheckCircle2,
  Power
} from 'lucide-react';

const CATEGORIES = [
  { id: 'all', labelKey: 'settings.modelInspectorModal.categories.all', icon: Layers, color: 'text-gray-300' },
  { id: 'chat', labelKey: 'settings.modelInspectorModal.categories.chat', icon: MessageSquare, color: 'text-blue-400', listKey: 'chatModels' },
  { id: 'image', labelKey: 'settings.modelInspectorModal.categories.image', icon: ImageIcon, color: 'text-emerald-400', listKey: 'imageModels' },
  { id: 'voice', labelKey: 'settings.modelInspectorModal.categories.voice', icon: Volume2, color: 'text-cyan-400', listKey: 'voiceModels' },
  { id: 'video', labelKey: 'settings.modelInspectorModal.categories.video', icon: Film, color: 'text-amber-400', listKey: 'videoModels' },
  { id: 'music', labelKey: 'settings.modelInspectorModal.categories.music', icon: Music, color: 'text-rose-400', listKey: 'musicModels' }
];

export function ModelInspectorContent({ endpoint, onClose, embedded = false }) {
  const { t } = useTranslation();
  const {
    providerModelsCache,
    syncProviderModels,
    isLoadingModels,
    addCustomModelToEndpoint,
    removeCustomModelFromEndpoint,
    reclassifyModel,
    toggleModelEnabled,
    setMultipleModelsEnabled
  } = useApp();

  const [activeTab, setActiveTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'enabled', 'disabled'
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customModelId, setCustomModelId] = useState('');
  const [customModelLabel, setCustomModelLabel] = useState('');
  const [customCategories, setCustomCategories] = useState(['chat']);
  const [customDescription, setCustomDescription] = useState('');

  const epId = endpoint?.id || '';
  const epType = (endpoint?.type || (endpoint?.endpoint?.includes('kie.ai') ? 'kie' : epId)).toLowerCase();
  const disabledModels = Array.isArray(endpoint?.disabledModels) ? endpoint.disabledModels : [];

  // Cache entry for this endpoint
  const cached = providerModelsCache[epId] || providerModelsCache[epType] || {
    chatModels: [],
    imageModels: [],
    voiceModels: [],
    videoModels: [],
    musicModels: [],
    totalScanned: 0,
    filteredOutCount: 0
  };

  const allModelsWithCategory = useMemo(() => {
    const list = [];
    const seen = new Set();

    const pushModel = (m, cat) => {
      const id = (m.id || '').trim();
      if (!id) return;
      const key = `${id}::${cat}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ ...m, resolvedCategory: cat });
    };

    (cached.chatModels || []).forEach(m => pushModel(m, 'chat'));
    (cached.imageModels || []).forEach(m => pushModel(m, 'image'));
    (cached.voiceModels || []).forEach(m => pushModel(m, 'voice'));
    (cached.videoModels || []).forEach(m => pushModel(m, 'video'));
    (cached.musicModels || []).forEach(m => pushModel(m, 'music'));

    return list;
  }, [cached]);

  // Current tab models for status counts & bulk actions
  const currentTabModels = useMemo(() => {
    return allModelsWithCategory.filter(m => activeTab === 'all' || m.resolvedCategory === activeTab);
  }, [allModelsWithCategory, activeTab]);

  const currentTabModelIds = useMemo(() => {
    return Array.from(new Set(currentTabModels.map(m => m.id)));
  }, [currentTabModels]);

  const tabTotalCount = currentTabModelIds.length;
  const tabDisabledCount = currentTabModelIds.filter(id => disabledModels.includes(id)).length;
  const tabActiveCount = tabTotalCount - tabDisabledCount;

  // Filtered by Tab, Status & Search
  const displayModels = useMemo(() => {
    return allModelsWithCategory.filter(m => {
      if (activeTab !== 'all' && m.resolvedCategory !== activeTab) return false;
      const isDisabled = disabledModels.includes(m.id);
      if (statusFilter === 'enabled' && isDisabled) return false;
      if (statusFilter === 'disabled' && !isDisabled) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const idMatch = (m.id || '').toLowerCase().includes(q);
        const labelMatch = (m.label || '').toLowerCase().includes(q);
        const descMatch = (m.description || '').toLowerCase().includes(q);
        if (!idMatch && !labelMatch && !descMatch) return false;
      }
      return true;
    });
  }, [allModelsWithCategory, activeTab, statusFilter, searchQuery, disabledModels]);

  const handleTriggerDeepScan = async () => {
    if (!endpoint?.id) return;
    await syncProviderModels(endpoint.id, {
      endpoint: endpoint.endpoint,
      apiKey: endpoint.apiKey,
      type: endpoint.type,
      customModels: endpoint.customModels || []
    });
  };

  const handleSaveCustomModel = (e) => {
    e.preventDefault();
    if (!customModelId.trim()) return;

    addCustomModelToEndpoint(endpoint.id, {
      id: customModelId.trim(),
      label: customModelLabel.trim() || customModelId.trim(),
      categories: customCategories.length > 0 ? customCategories : ['chat'],
      description: customDescription.trim() || t('settings.modelInspectorModal.customModelDefaultDesc')
    });

    setCustomModelId('');
    setCustomModelLabel('');
    setCustomCategories(['chat']);
    setCustomDescription('');
    setIsAddingCustom(false);
  };

  const toggleCustomCategory = (catId) => {
    setCustomCategories(prev => {
      if (prev.includes(catId)) {
        if (prev.length === 1) return prev; // Mindestens eine Kategorie
        return prev.filter(c => c !== catId);
      }
      return [...prev, catId];
    });
  };

  const counts = {
    chat: cached.chatModels?.length || 0,
    image: cached.imageModels?.length || 0,
    voice: cached.voiceModels?.length || 0,
    video: cached.videoModels?.length || 0,
    music: cached.musicModels?.length || 0
  };
  const totalGenerative = counts.chat + counts.image + counts.voice + counts.video + counts.music;

  if (!endpoint) return null;

  return (
    <div className={embedded ? 'flex flex-col text-gray-200 font-sans' : 'relative w-full max-w-4xl max-h-[90vh] bg-ide-panel border border-ide-border rounded-2xl shadow-2xl flex flex-col overflow-hidden text-gray-200 font-sans'}>
      {/* 1. Header */}
      {embedded ? (
        <div className="px-4 py-3 rounded-t-xl border border-ide-border/80 bg-ide-card/60 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-bold text-white truncate">
              {t('settings.modelInspectorModal.title', { name: endpoint.name })}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-ide-subpanel border border-ide-border text-gray-400 font-mono">
              {endpoint.type || t('settings.modelInspectorModal.customTypeFallback')}
            </span>
            {disabledModels.length > 0 && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-300 font-medium">
                {t('settings.modelInspectorModal.disabledCountBadge', { count: disabledModels.length })}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleTriggerDeepScan}
            disabled={isLoadingModels}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm shrink-0"
            title={t('settings.modelInspectorModal.deepScanTooltip')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
            <span>{isLoadingModels ? t('settings.modelInspectorModal.scanningBtn') : t('settings.modelInspectorModal.repeatDeepScanBtn')}</span>
          </button>
        </div>
      ) : (
        <div className="p-5 border-b border-ide-border/80 bg-ide-card/60 flex items-start justify-between gap-4 flex-shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-xl shrink-0 shadow-sm">
              🌐
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white truncate">
                  {t('settings.modelInspectorModal.title', { name: endpoint.name })}
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-ide-subpanel border border-ide-border text-gray-400 font-mono">
                  {endpoint.type || t('settings.modelInspectorModal.customTypeFallback')}
                </span>
                {disabledModels.length > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-300 font-medium">
                    {t('settings.modelInspectorModal.disabledCountBadge', { count: disabledModels.length })}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 font-mono truncate max-w-md mt-0.5" title={endpoint.endpoint}>
                {endpoint.endpoint || t('settings.modelInspectorModal.noEndpoint')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerDeepScan}
              disabled={isLoadingModels}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-medium transition-all shadow-sm"
              title={t('settings.modelInspectorModal.deepScanTooltip')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
              <span>{isLoadingModels ? t('settings.modelInspectorModal.scanningBtn') : t('settings.modelInspectorModal.repeatDeepScanBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-ide-subpanel hover:bg-ide-border text-gray-400 hover:text-white transition-colors"
              title={t('common.actions.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

        {/* 2. Stats Bar: Modality Badges & Filter Overview */}
        <div className="px-5 py-3 border-b border-ide-border/60 bg-ide-subpanel/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gray-400 text-[11px] font-medium mr-1">{t('settings.modelInspectorModal.detectedOperational', { count: totalGenerative })}</span>
            <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 font-mono text-[11px]">
              {t('settings.modelInspectorModal.statChat', { count: counts.chat })}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[11px]">
              {t('settings.modelInspectorModal.statImage', { count: counts.image })}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px]">
              {t('settings.modelInspectorModal.statVoice', { count: counts.voice })}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-[11px]">
              {t('settings.modelInspectorModal.statVideo', { count: counts.video })}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 font-mono text-[11px]">
              {t('settings.modelInspectorModal.statMusic', { count: counts.music })}
            </span>
          </div>

          {cached.filteredOutCount > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400" title={t('settings.modelInspectorModal.filteredOutTooltip')}>
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('settings.modelInspectorModal.filteredOutCount', { count: cached.filteredOutCount })}</span>
            </div>
          )}
        </div>

        {/* 3. Controls: Tabs, Search & Add Custom Model Button */}
        <div className="px-5 py-3 border-b border-ide-border/60 bg-ide-panel flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-ide-subpanel p-1 rounded-xl border border-ide-border/80 overflow-x-auto max-w-full">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const count = cat.id === 'all' ? totalGenerative : counts[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    activeTab === cat.id
                      ? 'bg-ide-card text-white border border-ide-border shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${cat.color}`} />
                  <span>{t(cat.labelKey)}</span>
                  <span className="text-[10px] opacity-70 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search & Add Button */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={t('settings.modelInspectorModal.filterModelsPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-ide-subpanel border border-ide-border text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-purple-500 w-44"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAddingCustom(!isAddingCustom)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ide-subpanel hover:bg-ide-border border border-ide-border text-gray-200 hover:text-white text-xs font-medium transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('settings.modelInspectorModal.addModelBtn')}</span>
            </button>
          </div>
        </div>

        {/* 3.1 Status Filters & Bulk Toggle Bar */}
        <div className="px-5 py-2.5 border-b border-ide-border/50 bg-ide-card/30 flex flex-wrap items-center justify-between gap-3 text-xs flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-gray-400 text-[11px] font-medium mr-1 flex items-center gap-1">
              <Filter className="w-3 h-3 text-gray-400" />
              {t('settings.modelInspectorModal.statusLabel')}
            </span>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition-all ${
                statusFilter === 'all'
                  ? 'bg-purple-600/30 border border-purple-500/50 text-white'
                  : 'bg-ide-subpanel/60 border border-ide-border/60 text-gray-400 hover:text-gray-200'
              }`}
            >
              {t('settings.modelInspectorModal.statusAll', { count: tabTotalCount })}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('enabled')}
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 ${
                statusFilter === 'enabled'
                  ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300'
                  : 'bg-ide-subpanel/60 border border-ide-border/60 text-gray-400 hover:text-emerald-300'
              }`}
            >
              <Check className="w-3 h-3 text-emerald-400" />
              {t('settings.modelInspectorModal.statusActive', { count: tabActiveCount })}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('disabled')}
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1 ${
                statusFilter === 'disabled'
                  ? 'bg-red-500/20 border border-red-500/50 text-red-300'
                  : 'bg-ide-subpanel/60 border border-ide-border/60 text-gray-400 hover:text-red-300'
              }`}
            >
              <Power className="w-3 h-3 text-red-400" />
              {t('settings.modelInspectorModal.statusDisabled', { count: tabDisabledCount })}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMultipleModelsEnabled(endpoint.id, currentTabModelIds, true)}
              disabled={currentTabModelIds.length === 0 || tabDisabledCount === 0}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium transition-all flex items-center gap-1"
              title={t('settings.modelInspectorModal.enableAllTabTooltip')}
            >
              <Check className="w-3 h-3" />
              <span>{t('settings.modelInspectorModal.enableAllTabBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setMultipleModelsEnabled(endpoint.id, currentTabModelIds, false)}
              disabled={currentTabModelIds.length === 0 || tabActiveCount === 0}
              className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-medium transition-all flex items-center gap-1"
              title={t('settings.modelInspectorModal.disableAllTabTooltip')}
            >
              <Power className="w-3 h-3" />
              <span>{t('settings.modelInspectorModal.disableAllTabBtn')}</span>
            </button>
          </div>
        </div>

        {/* 4. Manual Model Addition Drawer */}
        {isAddingCustom && (
          <form
            onSubmit={handleSaveCustomModel}
            className="p-4 bg-purple-950/20 border-b border-purple-800/40 animate-in slide-in-from-top-2 duration-150 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-200 flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('settings.modelInspectorModal.addCustomTitle')}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsAddingCustom(false)}
                className="text-gray-400 hover:text-white text-xs"
              >
                {t('settings.modelInspectorModal.cancelBtn')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-gray-400 text-[11px] mb-1">
                  {t('settings.modelInspectorModal.exactModelIdLabel')} <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('settings.modelInspectorModal.exactModelIdPlaceholder')}
                  value={customModelId}
                  onChange={(e) => setCustomModelId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-ide-card border border-ide-border text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-[11px] mb-1">
                  {t('settings.modelInspectorModal.displayNameLabel')}
                </label>
                <input
                  type="text"
                  placeholder={t('settings.modelInspectorModal.displayNamePlaceholder')}
                  value={customModelLabel}
                  onChange={(e) => setCustomModelLabel(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-ide-card border border-ide-border text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-400 text-[11px] mb-1.5">
                {t('settings.modelInspectorModal.availableInStudiosLabel')}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'chat', labelKey: 'settings.modelInspectorModal.studioChatLabel', icon: MessageSquare },
                  { id: 'image', labelKey: 'settings.modelInspectorModal.studioImageLabel', icon: ImageIcon },
                  { id: 'voice', labelKey: 'settings.modelInspectorModal.studioVoiceLabel', icon: Volume2 },
                  { id: 'video', labelKey: 'settings.modelInspectorModal.studioVideoLabel', icon: Film },
                  { id: 'music', labelKey: 'settings.modelInspectorModal.studioMusicLabel', icon: Music }
                ].map(cat => {
                  const active = customCategories.includes(cat.id);
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCustomCategory(cat.id)}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                        active
                          ? 'bg-purple-600/30 border-purple-500/60 text-purple-200'
                          : 'bg-ide-card border-ide-border text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t(cat.labelKey)}</span>
                      {active && <Check className="w-3 h-3 text-purple-300 ml-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-all shadow-sm"
              >
                {t('settings.modelInspectorModal.saveAndAddBtn')}
              </button>
            </div>
          </form>
        )}

        {/* 5. Model List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2">
          {displayModels.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-xs">
              <Layers className="w-8 h-8 mx-auto mb-2 opacity-40 text-gray-400" />
              <p className="font-medium text-gray-400">{t('settings.modelInspectorModal.emptyTitle')}</p>
              <p className="text-[11px] text-gray-500 mt-1">
                {t('settings.modelInspectorModal.emptyHintPre')} <strong>{t('settings.modelInspectorModal.repeatDeepScanBtn')}</strong> {t('settings.modelInspectorModal.emptyHintPost')}
              </p>
            </div>
          ) : (
            displayModels.map((m, idx) => {
              const isCustom = m.isCustom || (endpoint.customModels || []).some(cm => cm.id === m.id);
              const isDisabled = disabledModels.includes(m.id);
              return (
                <div
                  key={`${m.id}-${m.resolvedCategory}-${idx}`}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 text-xs ${
                    isDisabled
                      ? 'bg-ide-card/30 border-ide-border/40 opacity-60'
                      : 'bg-ide-card/60 hover:bg-ide-card border-ide-border hover:border-gray-600'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleModelEnabled(endpoint.id, m.id)}
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isDisabled
                          ? 'bg-gray-800/80 border-gray-700 text-gray-500 hover:text-gray-300'
                          : 'bg-ide-subpanel border-ide-border text-white'
                      }`}
                      title={isDisabled ? t('settings.modelInspectorModal.clickToEnableTooltip') : t('settings.modelInspectorModal.clickToDisableTooltip')}
                    >
                      {m.resolvedCategory === 'chat' && <MessageSquare className={`w-3.5 h-3.5 ${isDisabled ? 'text-gray-500' : 'text-blue-400'}`} />}
                      {m.resolvedCategory === 'image' && <ImageIcon className={`w-3.5 h-3.5 ${isDisabled ? 'text-gray-500' : 'text-emerald-400'}`} />}
                      {m.resolvedCategory === 'voice' && <Volume2 className={`w-3.5 h-3.5 ${isDisabled ? 'text-gray-500' : 'text-cyan-400'}`} />}
                      {m.resolvedCategory === 'video' && <Film className={`w-3.5 h-3.5 ${isDisabled ? 'text-gray-500' : 'text-amber-400'}`} />}
                      {m.resolvedCategory === 'music' && <Music className={`w-3.5 h-3.5 ${isDisabled ? 'text-gray-500' : 'text-rose-400'}`} />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold truncate font-mono text-[11px] ${isDisabled ? 'text-gray-400 line-through' : 'text-white'}`}>
                          {m.id}
                        </span>
                        {isCustom && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {t('settings.modelInspectorModal.manualBadge')}
                          </span>
                        )}
                        {m.lab && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-ide-subpanel text-gray-400">
                            {m.lab}
                          </span>
                        )}
                      </div>
                      {m.label && m.label !== m.id && (
                        <p className={`text-[11px] truncate mt-0.5 ${isDisabled ? 'text-gray-500' : 'text-gray-400'}`}>
                          {m.label}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions: Enable/Disable Toggle + Reclassify Category / Delete if Custom */}
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Toggle button */}
                    <button
                      type="button"
                      onClick={() => toggleModelEnabled(endpoint.id, m.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                        isDisabled
                          ? 'bg-gray-800/80 border-gray-700 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                      }`}
                      title={isDisabled ? t('settings.modelInspectorModal.enableForStudiosTooltip') : t('settings.modelInspectorModal.disableForStudiosTooltip')}
                    >
                      {isDisabled ? (
                        <>
                          <Power className="w-3 h-3 text-gray-500" />
                          <span>{t('settings.modelInspectorModal.statusDisabledBadge')}</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>{t('settings.modelInspectorModal.statusActiveBadge')}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-gray-500 mr-1 hidden sm:inline">{t('settings.modelInspectorModal.categoryLabel')}</span>
                      <select
                        value={m.resolvedCategory}
                        onChange={(e) => reclassifyModel(endpoint.id, m.id, e.target.value)}
                        className="px-2 py-1 rounded-lg bg-ide-subpanel border border-ide-border text-[11px] text-gray-200 focus:outline-none focus:border-purple-500"
                        title={t('settings.modelInspectorModal.assignCategoryTooltip')}
                      >
                        <option value="chat">{t('settings.modelInspectorModal.catOptionChat')}</option>
                        <option value="image">{t('settings.modelInspectorModal.catOptionImage')}</option>
                        <option value="voice">{t('settings.modelInspectorModal.catOptionVoice')}</option>
                        <option value="video">{t('settings.modelInspectorModal.catOptionVideo')}</option>
                        <option value="music">{t('settings.modelInspectorModal.catOptionMusic')}</option>
                      </select>
                    </div>

                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => removeCustomModelFromEndpoint(endpoint.id, m.id)}
                        className="p-1 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                        title={t('settings.modelInspectorModal.removeCustomTooltip')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 6. Footer */}
        {!embedded && (
          <div className="p-4 border-t border-ide-border/80 bg-ide-panel/80 flex items-center justify-between text-xs text-gray-400 flex-shrink-0">
            <div className="flex items-center gap-1.5 text-[11px]">
              <Info className="w-3.5 h-3.5 text-purple-400" />
              <span>
                {t('settings.modelInspectorModal.footerInfo')}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-ide-card hover:bg-ide-subpanel border border-ide-border text-xs text-white transition-all shadow-sm"
            >
              {t('settings.modelInspectorModal.closeBtn')}
            </button>
          </div>
        )}
    </div>
  );
}

export default function ModelInspectorModal({ endpoint, isOpen, onClose }) {
  if (!isOpen || !endpoint) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl"
      >
        <ModelInspectorContent endpoint={endpoint} onClose={onClose} embedded={false} />
      </div>
    </div>
  );
}
