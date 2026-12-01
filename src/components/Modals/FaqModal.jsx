import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import {
  X,
  HelpCircle,
  Search,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Code,
  Image as ImageIcon,
  AudioLines,
  Film,
  Music,
  Workflow,
  Puzzle,
  ShieldCheck,
  Server,
  HardDrive,
  Database,
  CheckCircle2,
  XCircle,
  Globe,
  Cpu,
  Coins
} from 'lucide-react';

export default function FaqModal() {
  const { t, tData } = useTranslation();
  const { isFaqOpen, setIsFaqOpen } = useApp();
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState(() => new Set([
    'what-is-mosaicoder',
    'what-does-it-do',
    'what-is-it-good-for',
    'server-vs-local-data',
    'where-data-stored'
  ]));

  const categories = useMemo(() => [
    { id: 'all', label: t('settings.faqModal.categories.all') },
    { id: 'features', label: t('settings.faqModal.categories.features') },
    { id: 'purpose', label: t('settings.faqModal.categories.purpose') },
    { id: 'server', label: t('settings.faqModal.categories.server') },
    { id: 'storage', label: t('settings.faqModal.categories.storage') }
  ], [t]);

  const faqItems = useMemo(() => {
    const notSentItems = tData('settings.faqModal.items.serverVsLocal.notSentItems');
    const notSentList = Array.isArray(notSentItems) ? notSentItems : [];

    return [
      {
        id: 'what-is-mosaicoder',
        category: 'features',
        icon: () => <img src="/byokspace_logo_white.png" alt="Byokspace Logo" className="h-4 w-auto object-contain" />,
        iconColor: 'text-purple-400',
        question: t('settings.faqModal.items.whatIsMosaicoder.question'),
        summary: t('settings.faqModal.items.whatIsMosaicoder.summary'),
        content: (
          <div className="space-y-3 text-xs text-gray-300 leading-relaxed">
            <p>
              <strong className="text-white">Byokspace</strong> {t('settings.faqModal.items.whatIsMosaicoder.intro')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Code className="w-3.5 h-3.5 text-blue-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.codeTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.codeDescPre')}{' '}
                  <strong className="text-gray-200">{t('settings.faqModal.items.whatIsMosaicoder.cards.codeDescMode')}</strong>{' '}
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.codeDescPost')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Cpu className="w-3.5 h-3.5 text-purple-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.partnerTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.partnerDescPre')}
                  <code className="text-purple-300">write_file</code>, <code className="text-purple-300">read_file</code>, <code className="text-purple-300">list_files</code>
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.partnerDescMid')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.imageTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.imageDesc')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <AudioLines className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.voiceTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.voiceDesc')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Film className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.videoTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.videoDesc')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Music className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.musicTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.musicDesc')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Workflow className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.workflowTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.workflowDesc')}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="flex items-center gap-1.5 font-semibold text-white mb-1">
                  <Puzzle className="w-3.5 h-3.5 text-violet-400" />
                  <span>{t('settings.faqModal.items.whatIsMosaicoder.cards.pluginsTitle')}</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  {t('settings.faqModal.items.whatIsMosaicoder.cards.pluginsDesc')}
                </p>
              </div>
            </div>
          </div>
        )
      },
      {
        id: 'what-does-it-do',
        category: 'features',
        icon: Cpu,
        iconColor: 'text-blue-400',
        question: t('settings.faqModal.items.whatDoesItDo.question'),
        summary: t('settings.faqModal.items.whatDoesItDo.summary'),
        content: (
          <ul className="space-y-2 text-xs text-gray-300 list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-white">{t('settings.faqModal.items.whatDoesItDo.bullets.editTitle')}</strong>{' '}
              {t('settings.faqModal.items.whatDoesItDo.bullets.editPre')}{' '}
              <span className="text-emerald-400 font-medium">{t('settings.faqModal.items.whatDoesItDo.bullets.editMode')}</span>{' '}
              {t('settings.faqModal.items.whatDoesItDo.bullets.editPost')}
            </li>
            <li>
              <strong className="text-white">{t('settings.faqModal.items.whatDoesItDo.bullets.undoTitle')}</strong>{' '}
              {t('settings.faqModal.items.whatDoesItDo.bullets.undoDesc')}
            </li>
            <li>
              <strong className="text-white">{t('settings.faqModal.items.whatDoesItDo.bullets.rolesTitle')}</strong>{' '}
              {t('settings.faqModal.items.whatDoesItDo.bullets.rolesDesc')}
            </li>
            <li>
              <strong className="text-white">{t('settings.faqModal.items.whatDoesItDo.bullets.byokTitle')}</strong>{' '}
              {t('settings.faqModal.items.whatDoesItDo.bullets.byokPre')}{' '}
              <strong className="text-white">Ollama</strong> {t('settings.faqModal.items.whatDoesItDo.bullets.byokAnd')}{' '}
              <strong className="text-white">LM Studio</strong>{t('settings.faqModal.items.whatDoesItDo.bullets.byokPost')}
            </li>
          </ul>
        )
      },
      {
        id: 'what-is-it-good-for',
        category: 'purpose',
        icon: CheckCircle2,
        iconColor: 'text-emerald-400',
        question: t('settings.faqModal.items.whatIsItGoodFor.question'),
        summary: t('settings.faqModal.items.whatIsItGoodFor.summary'),
        content: (
          <div className="space-y-2.5 text-xs text-gray-300 leading-relaxed">
            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-800/40">
              <p className="font-semibold text-emerald-300 mb-1">{t('settings.faqModal.items.whatIsItGoodFor.p1Title')}</p>
              <p className="text-[11px] text-gray-300">{t('settings.faqModal.items.whatIsItGoodFor.p1Desc')}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-purple-950/20 border border-purple-800/40">
              <p className="font-semibold text-purple-300 mb-1">{t('settings.faqModal.items.whatIsItGoodFor.p2Title')}</p>
              <p className="text-[11px] text-gray-300">{t('settings.faqModal.items.whatIsItGoodFor.p2Desc')}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-blue-950/20 border border-blue-800/40">
              <p className="font-semibold text-blue-300 mb-1">{t('settings.faqModal.items.whatIsItGoodFor.p3Title')}</p>
              <p className="text-[11px] text-gray-300">{t('settings.faqModal.items.whatIsItGoodFor.p3Desc')}</p>
            </div>
          </div>
        )
      },
      {
        id: 'server-vs-local-data',
        category: 'server',
        icon: Server,
        iconColor: 'text-amber-400',
        question: t('settings.faqModal.items.serverVsLocal.question'),
        summary: t('settings.faqModal.items.serverVsLocal.summary'),
        content: (
          <div className="space-y-3 text-xs text-gray-300 leading-relaxed">
            <div className="p-2.5 rounded-lg bg-emerald-950/25 border border-emerald-700/40 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <p className="text-[11px]">
                <strong className="text-white">{t('settings.faqModal.items.serverVsLocal.principleTitle')}</strong>{' '}
                {t('settings.faqModal.items.serverVsLocal.principlePre')}{' '}
                <strong className="text-white">{t('settings.faqModal.items.serverVsLocal.principleNoAccount')}</strong>,{' '}
                <strong className="text-white">{t('settings.faqModal.items.serverVsLocal.principleNoDb')}</strong>,{' '}
                <strong className="text-white">{t('settings.faqModal.items.serverVsLocal.principleNoTelemetry')}</strong>.{' '}
                {t('settings.faqModal.items.serverVsLocal.principlePost')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-ide-subpanel border border-emerald-800/40">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-300 mb-2">
                  <XCircle className="w-4 h-4" />
                  <span>{t('settings.faqModal.items.serverVsLocal.notSentTitle')}</span>
                </div>
                <ul className="space-y-1 text-[11px] text-gray-300 list-disc pl-4">
                  {notSentList.map((entry, idx) => (
                    <li key={idx}>{entry}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-ide-subpanel border border-amber-800/40">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300 mb-2">
                  <Globe className="w-4 h-4" />
                  <span>{t('settings.faqModal.items.serverVsLocal.relayTitle')}</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-gray-300 list-disc pl-4">
                  <li>
                    <strong className="text-white">/api/chat:</strong>{' '}
                    {t('settings.faqModal.items.serverVsLocal.relayChatDescPre')}{' '}
                    <strong className="text-amber-200">{t('settings.faqModal.items.serverVsLocal.relayChatStrong')}</strong>.
                  </li>
                  <li>
                    <strong className="text-white">/api/search:</strong>{' '}
                    {t('settings.faqModal.items.serverVsLocal.relaySearchDesc')}
                  </li>
                  <li>
                    <strong className="text-white">/api/verify-license:</strong>{' '}
                    {t('settings.faqModal.items.serverVsLocal.relayLicenseDesc')}
                  </li>
                </ul>
              </div>
            </div>

            <p className="text-[11px] text-gray-400">
              <strong className="text-gray-200">{t('settings.faqModal.items.serverVsLocal.externalNoteTitle')}</strong>{' '}
              {t('settings.faqModal.items.serverVsLocal.externalNoteDesc')}
            </p>
          </div>
        )
      },
      {
        id: 'model-pricing-transparency',
        category: 'features',
        icon: Coins,
        iconColor: 'text-emerald-400',
        question: t('settings.faqModal.items.modelPricing.question'),
        summary: t('settings.faqModal.items.modelPricing.summary'),
        content: (
          <div className="space-y-3 text-xs text-gray-300 leading-relaxed">
            <p>
              {t('settings.faqModal.items.modelPricing.intro')}
            </p>
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-ide-subpanel border border-ide-border">
                <div className="font-semibold text-white mb-2 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('settings.faqModal.items.modelPricing.sourcesTitle')}</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-gray-300 list-disc pl-4">
                  <li><strong className="text-white">Kie.ai:</strong> {t('settings.faqModal.items.modelPricing.kieDesc')}</li>
                  <li><strong className="text-white">Requesty Router:</strong> {t('settings.faqModal.items.modelPricing.requestyDesc')}</li>
                  <li><strong className="text-white">Google Gemini, OpenAI, Claude, DeepSeek, Mistral, Groq:</strong> {t('settings.faqModal.items.modelPricing.registryDesc')}</li>
                  <li><strong className="text-white">Ollama / LM Studio:</strong> {t('settings.faqModal.items.modelPricing.localDesc')}</li>
                </ul>
              </div>
              <div className="p-3 rounded-xl bg-ide-subpanel border border-emerald-500/20 text-[11px] text-gray-300">
                <strong className="text-emerald-300">{t('settings.faqModal.items.modelPricing.noAiTitle')}</strong>{' '}
                {t('settings.faqModal.items.modelPricing.noAiDesc')}
              </div>
            </div>
          </div>
        )
      },
      {
        id: 'where-data-stored',
        category: 'storage',
        icon: HardDrive,
        iconColor: 'text-cyan-400',
        question: t('settings.faqModal.items.whereDataStored.question'),
        summary: t('settings.faqModal.items.whereDataStored.summary'),
        content: (
          <div className="space-y-3 text-xs text-gray-300 leading-relaxed">
            <p>{t('settings.faqModal.items.whereDataStored.intro')}</p>

            <div className="overflow-x-auto rounded-xl border border-ide-border">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-ide-subpanel text-gray-200 border-b border-ide-border">
                    <th className="p-2.5 font-semibold">{t('settings.faqModal.items.whereDataStored.colType')}</th>
                    <th className="p-2.5 font-semibold">{t('settings.faqModal.items.whereDataStored.colLocation')}</th>
                    <th className="p-2.5 font-semibold">{t('settings.faqModal.items.whereDataStored.colDetails')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ide-border/70">
                  <tr className="bg-ide-card/40">
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.sourceTitle')}</td>
                    <td className="p-2.5 text-emerald-300 font-medium">{t('settings.faqModal.items.whereDataStored.rows.sourceLoc')}</td>
                    <td className="p-2.5 text-gray-400">{t('settings.faqModal.items.whereDataStored.rows.sourceDetails')}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.keysTitle')}</td>
                    <td className="p-2.5 text-purple-300 font-mono">localStorage</td>
                    <td className="p-2.5 text-gray-400">
                      {t('settings.faqModal.items.whereDataStored.rows.keysDetailsPre')} <code>vibe_endpoints_v3</code>, <code>vibe_configured_profiles</code>{' '}
                      {t('settings.faqModal.items.whereDataStored.rows.keysDetailsMid')}
                    </td>
                  </tr>
                  <tr className="bg-ide-card/40">
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.settingsTitle')}</td>
                    <td className="p-2.5 text-purple-300 font-mono">localStorage</td>
                    <td className="p-2.5 text-gray-400">
                      {t('settings.faqModal.items.whereDataStored.rows.settingsDetailsPre')}<code>vibe_coding_mode</code>{t('settings.faqModal.items.whereDataStored.rows.settingsDetailsPost')}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.pluginsTitle')}</td>
                    <td className="p-2.5 text-purple-300 font-mono">localStorage</td>
                    <td className="p-2.5 text-gray-400">
                      {t('settings.faqModal.items.whereDataStored.rows.pluginsDetailsPre')}<code>mosaicoder_core_plugins_state_v1</code>{t('settings.faqModal.items.whereDataStored.rows.pluginsDetailsMid')}<code>mosaicoder_workflow_roles_v2</code>{t('settings.faqModal.items.whereDataStored.rows.pluginsDetailsPost')}
                    </td>
                  </tr>
                  <tr className="bg-ide-card/40">
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.dbTitle')}</td>
                    <td className="p-2.5 text-cyan-300 font-mono">IndexedDB</td>
                    <td className="p-2.5 text-gray-400">
                      {t('settings.faqModal.items.whereDataStored.rows.dbDetailsPre')} <code>VibeCoding_Storage_v1</code> {t('settings.faqModal.items.whereDataStored.rows.dbDetailsPost')}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-white">{t('settings.faqModal.items.whereDataStored.rows.mediaTitle')}</td>
                    <td className="p-2.5 text-cyan-300 font-mono">IndexedDB</td>
                    <td className="p-2.5 text-gray-400">{t('settings.faqModal.items.whereDataStored.rows.mediaDetails')}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border flex items-start gap-2">
              <Database className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-gray-400">
                <strong className="text-gray-200">{t('settings.faqModal.items.whereDataStored.deleteTitle')}</strong>{' '}
                {t('settings.faqModal.items.whereDataStored.deleteDesc')}
              </p>
            </div>
          </div>
        )
      }
    ];
  }, [t, tData]);

  useEffect(() => {
    if (!isFaqOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsFaqOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFaqOpen, setIsFaqOpen]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faqItems.filter(item => {
      const matchesCat = activeCategory === 'all' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [faqItems, activeCategory, searchQuery]);

  if (!isFaqOpen) return null;

  const toggleItem = (id) => {
    setOpenIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div
      onClick={() => setIsFaqOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-ide-panel border border-ide-border rounded-2xl w-full max-w-3xl max-h-[85vh] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-ide-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
              <HelpCircle className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{t('settings.faqModal.title')}</h2>
              <p className="text-[11px] text-gray-400">
                {t('settings.faqModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsFaqOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title={t('settings.faqModal.closeTooltip')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-4 py-3 bg-ide-subpanel/60 border-b border-ide-border flex flex-col gap-2.5 flex-shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('settings.faqModal.searchPlaceholder')}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-ide-bg border border-ide-border text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-purple-500/70"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border ${
                  activeCategory === cat.id
                    ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                    : 'bg-ide-card text-gray-400 border-ide-border hover:text-gray-200 hover:bg-ide-subpanel'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable FAQ Content */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 select-text">
          {filteredItems.length === 0 ? (
            <div className="text-center py-8 text-xs text-gray-500">
              {t('settings.faqModal.noResults')}
            </div>
          ) : (
            filteredItems.map(item => {
              const Icon = item.icon;
              const isOpen = openIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-ide-border bg-ide-card/50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="w-full p-3.5 flex items-start justify-between gap-3 text-left hover:bg-ide-card transition-colors"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${item.iconColor}`} />
                      <div>
                        <div className="text-xs font-semibold text-white">{item.question}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">{item.summary}</div>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-ide-border/60">
                      {item.content}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-ide-subpanel border-t border-ide-border flex items-center justify-between flex-shrink-0">
          <span className="text-[11px] text-gray-400">
            {t('settings.faqModal.footerBadge')}
          </span>
          <button
            type="button"
            onClick={() => setIsFaqOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors"
          >
            {t('settings.faqModal.closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
