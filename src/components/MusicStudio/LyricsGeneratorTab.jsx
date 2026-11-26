import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  Music,
  Mic,
  Copy,
  CheckCircle2,
  Download,
  ArrowRight,
  RefreshCw,
  Sliders,
  ExternalLink,
  Layers,
  Zap,
  Info,
  Edit3,
  Eye,
  AlertCircle,
  HelpCircle,
  Tag,
  X,
  Play,
  RotateCcw,
  Search,
  Volume2,
  Check,
  Wand2,
  ListPlus
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import ModelSelect from '../ModelSelect';
import {
  SUNO_ALL_TAGS,
  SUNO_MAIN_CATEGORIES,
  SONG_STRUCTURE_PRESETS,
  GENRE_SUGGESTIONS,
  MOOD_SUGGESTIONS,
  LANGUAGE_SUGGESTIONS,
  LYRIC_TEMPLATES
} from '../../utils/sunoTags.js';
import {
  streamGenerateSunoLyrics,
  formatLyricsForExport
} from '../../utils/sunoLyricService.js';
import { useTranslation } from '../../context/I18nContext';

export default function LyricsGeneratorTab({
  onApplyPromptToGenerator = null,
  providerModelsCache = null
}) {
  const { t, tData } = useTranslation();
  const {
    endpoints = [],
    primaryEndpointId,
    getEffectiveEndpointConfig,
    getEndpointChatModels,
    primaryModel,
    setIsSettingsOpen
  } = useApp();

  // 1. Endpoint & Model Selection
  const connectedEndpoints = useMemo(() => {
    return (endpoints || []).filter(ep => {
      if (!ep) return false;
      const key = (ep.apiKey || '').trim();
      const url = (ep.endpoint || '').toLowerCase();
      const isLocal = url.includes('localhost') || url.includes('127.0.0.1');
      return key || isLocal || ep.type === 'kie';
    });
  }, [endpoints]);

  const [selectedEndpointId, setSelectedEndpointId] = useState(() => {
    if (primaryEndpointId && connectedEndpoints.some(e => e.id === primaryEndpointId)) {
      return primaryEndpointId;
    }
    return connectedEndpoints[0]?.id || endpoints[0]?.id || 'kie';
  });

  const activeEndpoint = useMemo(() => {
    return endpoints.find(e => e.id === selectedEndpointId) || endpoints[0] || null;
  }, [endpoints, selectedEndpointId]);

  const availableChatModels = useMemo(() => {
    if (!activeEndpoint) return [];
    return getEndpointChatModels(activeEndpoint.id);
  }, [activeEndpoint, getEndpointChatModels]);

  const [selectedModel, setSelectedModel] = useState(() => {
    if (primaryModel && availableChatModels.some(m => m.id === primaryModel)) {
      return primaryModel;
    }
    return activeEndpoint?.defaultModel || availableChatModels[0]?.id || 'gpt-5-2';
  });

  // Synchronisiere Modell, falls Endpoint wechselt
  useEffect(() => {
    if (availableChatModels.length > 0 && !availableChatModels.some(m => m.id === selectedModel)) {
      setSelectedModel(activeEndpoint?.defaultModel || availableChatModels[0]?.id || '');
    }
  }, [activeEndpoint, availableChatModels, selectedModel]);

  // Formular-Zustände (Frei eintippbar!)
  const [prompt, setPrompt] = useState(() => t('studios.music.lyrics.defaultPrompt'));
  const [genre, setGenre] = useState(() => t('studios.music.lyrics.defaultGenre'));
  const [mood, setMood] = useState(() => t('studios.music.lyrics.defaultMood'));
  const [language, setLanguage] = useState(() => t('studios.music.lyrics.defaultLanguage'));
  const [songStructure, setSongStructure] = useState('[Intro] -> [Verse 1] -> [Pre-Chorus] -> [Chorus] -> [Verse 2] -> [Solo] -> [Bridge] -> [Chorus] -> [Outro | Fade Out]');
  const [enableStacking, setEnableStacking] = useState(true);
  const [additionalNotes, setAdditionalNotes] = useState('');

  // Modus: Automatisch durch KI oder Manuelle Tag-Auswahl
  const [tagSelectionMode, setTagSelectionMode] = useState('auto'); // 'auto' | 'manual'
  const [selectedTags, setSelectedTags] = useState(['[Verse 1]', '[Chorus]', '[Solo]', '[Stacked Harmonies]']);

  // Palette Filter & Suche
  const [activeCategoryKey, setActiveCategoryKey] = useState('all'); // 'all' | 'structure' | 'vocals' | 'instruments' | 'mood_energy' | 'genre_style' | 'sound_effects'
  const [activeSubCategory, setActiveSubCategory] = useState('all');
  const [tagSearchQuery, setTagSearchQuery] = useState('');

  // Generator-Zustände
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);

  // Ergebnis-Zustände
  const [generatedTitle, setGeneratedTitle] = useState('');
  const [generatedStylePrompt, setGeneratedStylePrompt] = useState('');
  const [generatedLyrics, setGeneratedLyrics] = useState('');
  const [detectedTags, setDetectedTags] = useState([]);

  // UI-Zustände
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'edit'
  const [copiedLyrics, setCopiedLyrics] = useState(false);
  const [copiedStyle, setCopiedStyle] = useState(false);
  const [appliedToGenerator, setAppliedToGenerator] = useState(false);

  const abortControllerRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Template Vorlage anwenden
  const applyTemplate = (tpl) => {
    const locTpl = tData('studios.music.lyrics.templates')?.[tpl.id];
    setPrompt(locTpl?.prompt || tpl.prompt);
    setGenre(locTpl?.genre || tpl.genre);
    setMood(locTpl?.mood || tpl.mood);
    setSongStructure(tpl.structure);
    setLanguage(locTpl?.language || tpl.language);
  };

  // Struktur-Preset anwenden
  const applyStructurePreset = (preset) => {
    setSongStructure(preset.tags.join(' -> '));
  };

  // Tag-Auswahl umschalten
  const toggleTag = (tagString) => {
    if (tagSelectionMode === 'auto') {
      setTagSelectionMode('manual');
    }
    setSelectedTags(prev => {
      if (prev.includes(tagString)) {
        return prev.filter(item => item !== tagString);
      } else {
        return [...prev, tagString];
      }
    });
  };

  // Subkategorien für die aktive Hauptkategorie ermitteln
  const availableSubCategories = useMemo(() => {
    const list = SUNO_ALL_TAGS
      .filter(tag => activeCategoryKey === 'all' || tag.category === activeCategoryKey)
      .map(tag => tag.subCategory)
      .filter(Boolean);
    return Array.from(new Set(list));
  }, [activeCategoryKey]);

  // Gefilterte Tags nach Suche, Haupt- & Unterkategorie
  const filteredTags = useMemo(() => {
    let list = SUNO_ALL_TAGS;

    if (activeCategoryKey !== 'all') {
      list = list.filter(tag => tag.category === activeCategoryKey);
    }

    if (activeSubCategory !== 'all') {
      list = list.filter(tag => tag.subCategory === activeSubCategory);
    }

    if (tagSearchQuery.trim()) {
      const q = tagSearchQuery.toLowerCase().trim();
      list = list.filter(tag =>
        tag.tag.toLowerCase().includes(q) ||
        (tag.name && tag.name.toLowerCase().includes(q)) ||
        (tag.desc && tag.desc.toLowerCase().includes(q)) ||
        (tag.useCase && tag.useCase.toLowerCase().includes(q))
      );
    }

    return list;
  }, [activeCategoryKey, activeSubCategory, tagSearchQuery]);

  // Songtext generieren
  const handleGenerateLyrics = async () => {
    if (!prompt.trim()) {
      setErrorMsg(t('studios.music.lyrics.errorEmptyPrompt'));
      return;
    }

    const epConfig = getEffectiveEndpointConfig(selectedEndpointId);
    if (!epConfig || (!epConfig.apiKey && !epConfig.endpoint?.includes('localhost') && !epConfig.endpoint?.includes('127.0.0.1') && epConfig.type !== 'kie')) {
      setErrorMsg(t('studios.music.lyrics.errorInvalidKey', { name: epConfig?.name || 'Endpoint' }));
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setGenerationProgress(t('studios.music.lyrics.progressConnecting'));
    setAppliedToGenerator(false);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await streamGenerateSunoLyrics({
        endpoint: epConfig.endpoint,
        apiKey: epConfig.apiKey,
        model: selectedModel,
        promptOptions: {
          prompt,
          genre: genre || t('studios.music.lyrics.defaultGenre'),
          mood: mood || t('studios.music.lyrics.defaultMood'),
          language: language || t('studios.music.lyrics.defaultLanguage'),
          structure: songStructure,
          tagSelectionMode,
          selectedTags: tagSelectionMode === 'manual' ? selectedTags : [],
          enableStacking,
          notes: additionalNotes
        },
        signal: controller.signal,
        onDelta: (parsed, delta, rawText) => {
          if (parsed.title) setGeneratedTitle(parsed.title);
          if (parsed.stylePrompt) setGeneratedStylePrompt(parsed.stylePrompt);
          if (parsed.lyrics) {
            setGeneratedLyrics(parsed.lyrics);
          } else if (rawText && !parsed.title && !parsed.stylePrompt) {
            setGeneratedLyrics(rawText);
          }
          if (parsed.tagsDetected && parsed.tagsDetected.length > 0) {
            setDetectedTags(parsed.tagsDetected);
          }
          setGenerationProgress(t('studios.music.lyrics.progressWriting'));
        }
      });

      if (result) {
        if (result.title) setGeneratedTitle(result.title);
        if (result.stylePrompt) setGeneratedStylePrompt(result.stylePrompt);
        if (result.lyrics) {
          setGeneratedLyrics(result.lyrics);
        }
        if (result.tagsDetected && result.tagsDetected.length > 0) {
          setDetectedTags(result.tagsDetected);
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setGenerationProgress(t('studios.music.lyrics.progressAborted'));
      } else {
        console.error('Lyric generation error:', err);
        setErrorMsg(err.message || t('studios.music.lyrics.errorFallback'));
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // Kopieren
  const handleCopyLyrics = async () => {
    if (!generatedLyrics) return;
    try {
      await navigator.clipboard.writeText(generatedLyrics);
      setCopiedLyrics(true);
      setTimeout(() => setCopiedLyrics(false), 2000);
    } catch {}
  };

  const handleCopyStylePrompt = async () => {
    if (!generatedStylePrompt) return;
    try {
      await navigator.clipboard.writeText(generatedStylePrompt);
      setCopiedStyle(true);
      setTimeout(() => setCopiedStyle(false), 2000);
    } catch {}
  };

  // Download als .txt
  const handleDownloadTxt = () => {
    if (!generatedLyrics) return;
    const fullContent = formatLyricsForExport(generatedTitle, generatedStylePrompt, generatedLyrics);
    const blob = new Blob([fullContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(generatedTitle || 'suno-song').toLowerCase().replace(/[^a-z0-9]/g, '_')}_lyrics.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // In Text-to-Music Tab übertragen
  const handleApplyToTextToMusic = () => {
    if (!generatedLyrics) return;
    if (onApplyPromptToGenerator) {
      onApplyPromptToGenerator({
        title: generatedTitle || 'Suno Song',
        prompt: generatedStylePrompt || prompt,
        genre: genre || '',
        lyrics: generatedLyrics
      });
      setAppliedToGenerator(true);
    }
  };

  // Farbliches Highlighting für Metatags
  const renderHighlightedLyrics = (text) => {
    if (!text) return null;
    const lines = text.split('\n');

    return (
      <div className="font-mono text-xs leading-relaxed space-y-1 select-text">
        {lines.map((line, index) => {
          const trimmed = line.trim();
          const isTagLine = trimmed.startsWith('[') && trimmed.endsWith(']');

          if (isTagLine) {
            let badgeBg = 'bg-amber-500/15 border-amber-500/40 text-amber-300';
            const low = trimmed.toLowerCase();
            if (low.includes('verse')) {
              badgeBg = 'bg-blue-500/15 border-blue-500/40 text-blue-300';
            } else if (low.includes('chorus') || low.includes('hook')) {
              badgeBg = 'bg-pink-500/20 border-pink-500/50 text-pink-300 font-bold';
            } else if (low.includes('solo') || low.includes('break') || low.includes('instrumental')) {
              badgeBg = 'bg-purple-500/20 border-purple-500/40 text-purple-300';
            } else if (low.includes('drop') || low.includes('buildup')) {
              badgeBg = 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 font-bold';
            } else if (low.includes('outro') || low.includes('fade') || low.includes('end')) {
              badgeBg = 'bg-gray-500/20 border-gray-500/40 text-gray-300';
            }

            return (
              <div key={index} className="pt-2 pb-0.5">
                <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] border font-semibold shadow-xs ${badgeBg}`}>
                  {trimmed}
                </span>
              </div>
            );
          }

          if (trimmed === '') {
            return <div key={index} className="h-2" />;
          }

          return (
            <div key={index} className="text-gray-200 pl-1">
              {line}
            </div>
          );
        })}
      </div>
    );
  };

  const moodSuggestions = tData('studios.music.lyrics.moodSuggestions') || MOOD_SUGGESTIONS;
  const languageSuggestions = tData('studios.music.lyrics.languageSuggestions') || LANGUAGE_SUGGESTIONS;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left column: Model, Prompt, Song structure, Genre & Tag palette */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {/* Card 1: Modell & Endpoint Auswahl */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-ide-border/60">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-white">{t('studios.music.lyrics.titleHeading')}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {t('studios.music.lyrics.metatagsBadge', { count: SUNO_ALL_TAGS.length })}
              </span>
            </div>

            <a
              href="https://musci.io/blog/suno-tags"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-amber-400/80 hover:text-amber-300 flex items-center gap-1 hover:underline"
              title={t('studios.music.lyrics.openGuideTooltip')}
            >
              <span>{t('studios.music.lyrics.openGuideBtn')}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-gray-400 mb-1 flex items-center justify-between">
                <span>{t('studios.music.lyrics.aiProviderLabel')}</span>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="text-[10px] text-purple-400 hover:text-purple-300"
                >
                  {t('studios.music.lyrics.settingsBtn')}
                </button>
              </label>
              <select
                value={selectedEndpointId}
                onChange={(e) => setSelectedEndpointId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {endpoints.map(ep => (
                  <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                    {ep.name || ep.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-gray-400 mb-1 block">
                {t('studios.music.lyrics.textModelLabel')}
              </label>
              <ModelSelect
                value={selectedModel}
                onChange={setSelectedModel}
                models={availableChatModels}
                badge={t('studios.music.lyrics.modelBadge')}
                badgeColor="text-amber-400"
                buttonClassName="w-full justify-between bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-white text-xs px-2.5 py-1.5 rounded-lg"
                showPrice={true}
                align="left"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Thema & Prompt mit Vorlagen */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.music.lyrics.themeHeading')}</span>
            </label>
            <span className="text-[10px] text-gray-400 font-mono">
              {t('studios.music.lyrics.charsCount', { count: prompt.length })}
            </span>
          </div>

          {/* Schnell-Vorlagen */}
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[10px] text-gray-400 self-center mr-1">{t('studios.music.lyrics.inspirationLabel')}</span>
            {LYRIC_TEMPLATES.map(tpl => {
              const locTpl = tData('studios.music.lyrics.templates')?.[tpl.id];
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="px-2 py-0.5 rounded text-[10px] bg-ide-panel hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border transition-colors flex items-center gap-1"
                  title={locTpl?.prompt || tpl.prompt}
                >
                  <span>{locTpl?.title || tpl.title}</span>
                </button>
              );
            })}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder={t('studios.music.lyrics.promptPlaceholder')}
            className="w-full p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 resize-none font-sans"
          />

          {/* Genre, Stimmung & Sprache - FREI EINTIPPAR mit Vorschlägen! */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {/* Genre */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-gray-300 flex items-center justify-between">
                <span>{t('studios.music.lyrics.genreLabel')}</span>
                <span className="text-[9px] text-amber-400">{t('studios.music.lyrics.freeTextBadge')}</span>
              </label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder={t('studios.music.lyrics.genrePlaceholder')}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 font-sans"
              />
              <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto pt-0.5">
                {GENRE_SUGGESTIONS.slice(0, 5).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenre(g)}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-ide-subpanel hover:bg-ide-panel text-gray-400 hover:text-white border border-ide-border/50 truncate max-w-[130px]"
                    title={g}
                  >
                    {g.split('/')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Stimmung (Mood) */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-gray-300 flex items-center justify-between">
                <span>{t('studios.music.lyrics.moodLabel')}</span>
                <span className="text-[9px] text-amber-400">{t('studios.music.lyrics.freeTextBadge')}</span>
              </label>
              <input
                type="text"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder={t('studios.music.lyrics.moodPlaceholder')}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 font-sans"
              />
              <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto pt-0.5">
                {moodSuggestions.slice(0, 5).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-ide-subpanel hover:bg-ide-panel text-gray-400 hover:text-white border border-ide-border/50 truncate max-w-[130px]"
                    title={m}
                  >
                    {m.split(',')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Sprache */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-gray-300 flex items-center justify-between">
                <span>{t('studios.music.lyrics.languageLabel')}</span>
                <span className="text-[9px] text-amber-400">{t('studios.music.lyrics.freeTextBadge')}</span>
              </label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder={t('studios.music.lyrics.languagePlaceholder')}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 font-sans"
              />
              <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto pt-0.5">
                {languageSuggestions.slice(0, 5).map(l => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLanguage(l)}
                    className="text-[9px] px-1.5 py-0.5 rounded bg-ide-subpanel hover:bg-ide-panel text-gray-400 hover:text-white border border-ide-border/50 truncate max-w-[130px]"
                    title={l}
                  >
                    {l.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Songstruktur (Manuell eintippbar + Presets) */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('studios.music.lyrics.structureHeading')}</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer select-none text-[11px] text-amber-300">
              <input
                type="checkbox"
                checked={enableStacking}
                onChange={(e) => setEnableStacking(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-ide-panel border-ide-border text-amber-500 accent-amber-500"
              />
              <span title={t('studios.music.lyrics.tagStackingTooltip')}>{t('studios.music.lyrics.tagStackingLabel')}</span>
            </label>
          </div>

          <input
            type="text"
            value={songStructure}
            onChange={(e) => setSongStructure(e.target.value)}
            placeholder={t('studios.music.lyrics.structurePlaceholder')}
            className="w-full px-3 py-2 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 font-mono"
          />

          {/* Preset Buttons */}
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[10px] text-gray-400 self-center mr-1">{t('studios.music.lyrics.presetsLabel')}</span>
            {SONG_STRUCTURE_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyStructurePreset(preset)}
                className="px-2 py-0.5 rounded text-[10px] bg-ide-panel hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border transition-colors flex items-center gap-1"
                title={preset.tags.join(' -> ')}
              >
                <span>{t(`studios.music.lyrics.structurePresets.${preset.id}`) || preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Card 4: Suno Metatags Palette & Auswahlmodus */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between pb-1 border-b border-ide-border/60">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-pink-400" />
              <span>{t('studios.music.lyrics.paletteHeading', { count: SUNO_ALL_TAGS.length })}</span>
            </label>

            {/* Modus Toggle: KI wählt automatisch vs Manuelle Auswahl */}
            <div className="flex items-center bg-ide-panel border border-ide-border rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setTagSelectionMode('auto')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                  tagSelectionMode === 'auto'
                    ? 'bg-amber-500 text-black font-semibold'
                    : 'text-gray-400 hover:text-white'
                }`}
                title={t('studios.music.lyrics.modeAutoTooltip')}
              >
                <Wand2 className="w-3 h-3" />
                <span>{t('studios.music.lyrics.modeAutoBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTagSelectionMode('manual')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors ${
                  tagSelectionMode === 'manual'
                    ? 'bg-amber-500 text-black font-semibold'
                    : 'text-gray-400 hover:text-white'
                }`}
                title={t('studios.music.lyrics.modeManualTooltip')}
              >
                <ListPlus className="w-3 h-3" />
                <span>{t('studios.music.lyrics.modeManualBtn', { count: selectedTags.length })}</span>
              </button>
            </div>
          </div>

          {/* Hauptkategorien-Leiste */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => { setActiveCategoryKey('all'); setActiveSubCategory('all'); }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                activeCategoryKey === 'all'
                  ? 'bg-amber-500 text-black font-semibold'
                  : 'bg-ide-panel hover:bg-ide-subpanel text-gray-300'
              }`}
            >
              {t('studios.music.lyrics.allCategoriesBtn', { count: SUNO_ALL_TAGS.length })}
            </button>
            {Object.values(SUNO_MAIN_CATEGORIES).map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => { setActiveCategoryKey(cat.id); setActiveSubCategory('all'); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
                  activeCategoryKey === cat.id
                    ? 'bg-amber-500 text-black font-semibold'
                    : 'bg-ide-panel hover:bg-ide-subpanel text-gray-300'
                }`}
              >
                <span>{t(`studios.music.lyrics.categories.${cat.id}`) || cat.name}</span>
              </button>
            ))}
          </div>

          {/* Suchleiste & Unterkategorie-Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={tagSearchQuery}
                onChange={(e) => setTagSearchQuery(e.target.value)}
                placeholder={t('studios.music.lyrics.searchTagPlaceholder')}
                className="w-full pl-8 pr-2.5 py-1 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
              />
              {tagSearchQuery && (
                <button
                  type="button"
                  onClick={() => setTagSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {availableSubCategories.length > 1 && (
              <select
                value={activeSubCategory}
                onChange={(e) => setActiveSubCategory(e.target.value)}
                className="px-2 py-1 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-300 focus:outline-none focus:border-amber-500 max-w-[160px] truncate"
              >
                <option value="all">{t('studios.music.lyrics.allGroupsOption')}</option>
                {availableSubCategories.map(sub => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Tags Chips Palette */}
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
            {filteredTags.map(tagObj => {
              const isSelected = selectedTags.includes(tagObj.tag);
              return (
                <button
                  key={`${tagObj.category}_${tagObj.tag}`}
                  type="button"
                  onClick={() => toggleTag(tagObj.tag)}
                  className={`px-2 py-1 rounded text-[10px] font-mono border transition-all flex items-center gap-1 ${
                    isSelected
                      ? 'bg-amber-500/25 border-amber-500 text-amber-200 font-bold shadow-xs'
                      : 'bg-ide-panel hover:bg-ide-subpanel border-ide-border text-gray-300'
                  }`}
                  title={`[${tagObj.subCategory}] ${tagObj.tag}\n${tagObj.desc || ''}\n${tagObj.useCase ? `${t('studios.music.lyrics.useCaseLabel')} ${tagObj.useCase}` : ''}`}
                >
                  <span>{tagObj.tag}</span>
                  {isSelected && <CheckCircle2 className="w-2.5 h-2.5 text-amber-400" />}
                </button>
              );
            })}
          </div>

          {/* Manuelle Tag-Vorgabe Anzeige */}
          {tagSelectionMode === 'manual' && (
            <div className="pt-2 border-t border-ide-border/40 flex items-center justify-between text-[11px]">
              <span className="text-gray-300">
                <span className="font-semibold text-amber-300">{selectedTags.length}</span> {t('studios.music.lyrics.manualSelectedLabel')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTags([])}
                  className="text-[10px] text-gray-400 hover:text-red-400"
                >
                  {t('studios.music.lyrics.deselectAllBtn')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Generate Button & Error */}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateLyrics}
            disabled={isGenerating}
            className={`flex-1 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md ${
              isGenerating
                ? 'bg-amber-500/50 text-black cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-amber-900/30 active:scale-[0.99]'
            }`}
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{generationProgress || t('studios.music.lyrics.progressDefault')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t('studios.music.lyrics.generateBtn')}</span>
              </>
            )}
          </button>

          {isGenerating && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-3 rounded-xl bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-gray-300 hover:text-white"
            >
              {t('studios.music.lyrics.cancelBtn')}
            </button>
          )}
        </div>
      </div>

      {/* Right column: Live generation, result & actions */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {generatedLyrics ? (
          <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4 animate-fadeIn">
            {/* Songtitel & Meta-Header */}
            <div className="flex items-center justify-between pb-3 border-b border-ide-border">
              <div className="flex-1 mr-3">
                <label className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">
                  {t('studios.music.lyrics.songTitleLabel')}
                </label>
                <input
                  type="text"
                  value={generatedTitle}
                  onChange={(e) => setGeneratedTitle(e.target.value)}
                  className="w-full text-base font-bold text-white bg-transparent border-b border-transparent hover:border-ide-border focus:border-amber-500 focus:outline-none px-0 py-0.5"
                  placeholder={t('studios.music.lyrics.songTitlePlaceholder')}
                />
              </div>

              {/* View Mode Toggle: Preview (Highlighted Tags) vs Edit */}
              <div className="flex items-center bg-ide-panel border border-ide-border rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 font-medium transition-colors ${
                    viewMode === 'preview'
                      ? 'bg-amber-500 text-black font-semibold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title={t('studios.music.lyrics.previewTagsTooltip')}
                >
                  <Eye className="w-3 h-3" />
                  <span>{t('studios.music.lyrics.previewTagsBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 font-medium transition-colors ${
                    viewMode === 'edit'
                      ? 'bg-amber-500 text-black font-semibold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title={t('studios.music.lyrics.editRawTooltip')}
                >
                  <Edit3 className="w-3 h-3" />
                  <span>{t('studios.music.lyrics.editRawBtn')}</span>
                </button>
              </div>
            </div>

            {/* Suno Style Prompt Box */}
            {generatedStylePrompt && (
              <div className="p-3 rounded-lg bg-ide-panel border border-amber-500/30 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                    <Music className="w-3 h-3" />
                    <span>{t('studios.music.lyrics.stylePromptHeading')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyStylePrompt}
                    className="text-[10px] text-gray-400 hover:text-amber-300 flex items-center gap-1"
                    title={t('studios.music.lyrics.copyStyleTooltip')}
                  >
                    {copiedStyle ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">{t('studios.music.audioToPrompt.copiedBtn')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{t('studios.music.audioToPrompt.copyBtn')}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-gray-300 font-sans select-text leading-relaxed">
                  {generatedStylePrompt}
                </p>
              </div>
            )}

            {/* Erkannte Tags im Song */}
            {detectedTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-gray-400 mr-1">{t('studios.music.lyrics.usedTagsLabel', { count: detectedTags.length })}</span>
                {detectedTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-panel border border-ide-border text-amber-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Lyrics Content Display */}
            <div className="p-4 rounded-xl bg-ide-panel border border-ide-border min-h-[380px] max-h-[560px] overflow-y-auto">
              {viewMode === 'preview' ? (
                renderHighlightedLyrics(generatedLyrics)
              ) : (
                <textarea
                  value={generatedLyrics}
                  onChange={(e) => setGeneratedLyrics(e.target.value)}
                  rows={20}
                  className="w-full h-full bg-transparent text-xs text-white font-mono focus:outline-none resize-none leading-relaxed"
                />
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-ide-border">
              {onApplyPromptToGenerator && (
                <button
                  type="button"
                  onClick={handleApplyToTextToMusic}
                  className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                  title={t('studios.music.lyrics.transferTooltip')}
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>
                    {appliedToGenerator ? t('studios.music.lyrics.transferredBtn') : t('studios.music.lyrics.transferBtn')}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLyrics}
                  className="flex-1 sm:flex-none px-3 py-2 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-gray-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedLyrics ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">{t('studios.music.audioToPrompt.copiedBtn')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t('studios.music.lyrics.copyLyricsBtn')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="px-3 py-2 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-gray-300 hover:text-white flex items-center gap-1.5 transition-colors"
                  title={t('studios.music.lyrics.downloadTxtTooltip')}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.txt</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Empty State */
          <div className="p-6 rounded-xl bg-ide-card border border-ide-border flex flex-col items-center justify-center text-center gap-4 min-h-[420px]">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Mic className="w-7 h-7" />
            </div>

            <div className="max-w-md">
              <h2 className="text-sm font-bold text-white mb-1">
                {t('studios.music.lyrics.emptyHeading')}
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed">
                {t('studios.music.lyrics.emptyDescBefore', { count: SUNO_ALL_TAGS.length })}{' '}
                <a
                  href="https://musci.io/blog/suno-tags"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 underline hover:text-amber-300"
                >
                  musci.io/blog/suno-tags
                </a>.
              </p>
            </div>

            {/* Quick Tips Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-left pt-2">
              <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-1">
                <span className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  <span>{t('studios.music.lyrics.tipStructureTitle')}</span>
                </span>
                <p className="text-[11px] text-gray-400">
                  <code className="text-amber-300">[Intro]</code>, <code className="text-amber-300">[Verse]</code>, <code className="text-amber-300">[Chorus]</code>, <code className="text-amber-300">[Solo]</code> & <code className="text-amber-300">[Break]</code>.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-1">
                <span className="text-xs font-semibold text-pink-300 flex items-center gap-1">
                  <Mic className="w-3 h-3" />
                  <span>{t('studios.music.lyrics.tipVocalsTitle')}</span>
                </span>
                <p className="text-[11px] text-gray-400">
                  {t('studios.music.lyrics.tipVocalsDescPrefix')} <code className="text-pink-300">[Whispering]</code>{t('studios.music.lyrics.tipVocalsDescMiddle')} <code className="text-pink-300">[Belting]</code> {t('studios.music.lyrics.tipVocalsDescOr')} <code className="text-pink-300">[Vocal Harmonies]</code> {t('studios.music.lyrics.tipVocalsDescSuffix')}
                </p>
              </div>

              <div className="p-3 rounded-lg bg-ide-panel border border-ide-border flex flex-col gap-1">
                <span className="text-xs font-semibold text-blue-300 flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  <span>{t('studios.music.lyrics.tipStackingTitle')}</span>
                </span>
                <p className="text-[11px] text-gray-400">
                  {t('studios.music.lyrics.tipStackingDescPrefix')} <code className="text-blue-300">|</code> {t('studios.music.lyrics.tipStackingDescExample')} <code className="text-blue-300">[Chorus | Belting | Drop]</code>.
                </p>
              </div>
            </div>

            <div className="text-[11px] text-gray-500 pt-2">
              {t('studios.music.lyrics.emptyFooterHint')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
