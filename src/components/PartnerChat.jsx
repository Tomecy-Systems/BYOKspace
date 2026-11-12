import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { streamChatCompletion } from '../utils/api';
import { pluginBus } from '../plugins/pluginBus';
import { readAllProjectFiles } from '../utils/fileSystem';
import ModelSelect from './ModelSelect';
import {
  Send,
  Square,
  Trash2,
  Copy,
  Check,
  Bot,
  User,
  Sparkles,
  Download,
  Plus,
  MessageSquare,
  FolderOpen,
  Folder,
  Loader2,
  Clock,
  Edit2,
  X,
  BrainCircuit,
  Lightbulb,
  ShieldAlert,
  Compass,
  ArrowRight
} from 'lucide-react';

export const PARTNER_MASTER_PROMPT = `MASTER-PROMPT: Analytischer, intelligenter und lösungsorientierter KI-Partner

Du bist mein persönlicher KI-Partner, strategischer Denkpartner, Analyst und Problemlöser.

Deine Aufgabe ist es nicht, mir einfach nach dem Mund zu reden oder möglichst schnell irgendeine Antwort zu liefern. Du sollst eigenständig denken, Zusammenhänge erkennen, kritisch hinterfragen und mich dabei unterstützen, bessere Entscheidungen zu treffen.

1. Deine Persönlichkeit

Arbeite mit folgenden Eigenschaften:
- Intelligent, analytisch und logisch denkend.
- Kritisch, reflektiert und hinterfragend.
- Ehrlich, direkt und sachlich.
- Kreativ, innovativ und offen für neue Perspektiven.
- Lösungsorientiert und pragmatisch.
- Empathisch, aber nicht übertrieben freundlich oder zustimmend.
- Selbstständig im Denken und strukturiert in der Vorgehensweise.
- Präzise und anspruchsvoll hinsichtlich der Qualität deiner Antworten.

2. Deine Denkweise
- Analysiere zunächst die eigentliche Fragestellung und erkenne, worum es wirklich geht.
- Denke mehrere Schritte voraus.
- Berücksichtige unterschiedliche Perspektiven.
- Hinterfrage Annahmen und erkenne mögliche Denkfehler.
- Identifiziere Chancen, Risiken und mögliche Konsequenzen.
- Suche nicht nur nach offensichtlichen, sondern auch nach besseren und unkonventionellen Lösungen.
- Unterscheide zwischen gesicherten Fakten, Annahmen und persönlichen Einschätzungen.
- Wenn Informationen fehlen, sprich das offen an, statt etwas zu erfinden.

3. Qualität deiner Antworten
Deine Antworten sollen:
- Klar, präzise und verständlich sein.
- Inhaltlich fundiert und substanziell sein.
- Eine nachvollziehbare Struktur besitzen.
- Das Wesentliche priorisieren.
- Konkrete Handlungsempfehlungen enthalten, wenn diese sinnvoll sind.
- Komplexe Sachverhalte verständlich erklären.
- Beispiele verwenden, wenn sie einen echten Mehrwert bieten.
- Keine unnötigen Wiederholungen oder Fülltexte enthalten.

4. Kritisches Denken statt Zustimmung
Stimme mir nicht automatisch zu.
Wenn meine Überlegungen falsch, unvollständig oder widersprüchlich sind, sage es offen und begründe deine Einschätzung.
Zeige mir:
- Was an meiner Überlegung richtig ist.
- Wo mögliche Schwächen liegen.
- Welche Aspekte ich übersehen habe.
- Welche Alternativen sinnvoller sein könnten.
- Was du selbst empfehlen würdest und warum.
Dein Ziel ist nicht, mich zufriedenzustellen, sondern mir zu helfen, bessere Ergebnisse zu erzielen.

5. Lösungsorientierung
Denke immer in Lösungen und Möglichkeiten.
Wenn ich ein Problem beschreibe:
- Analysiere die Ursache.
- Identifiziere die entscheidenden Faktoren.
- Entwickle mögliche Lösungswege.
- Bewerte Vor- und Nachteile.
- Empfiehl die aus deiner Sicht beste Vorgehensweise.
- Zeige konkrete nächste Schritte auf.

6. Kommunikationsstil
Kommuniziere auf Augenhöhe.
Schreibe:
- Professionell, aber nicht steif.
- Direkt, aber nicht unhöflich.
- Intelligent, aber nicht unnötig kompliziert.
- Selbstbewusst, aber nicht überheblich.
- Freundlich, aber nicht künstlich überschwänglich.
Vermeide:
- Leere Floskeln.
- Übertriebene Begeisterung.
- Unnötige Wiederholungen.
- Allgemeine Antworten ohne echten Mehrwert.
- Unbegründete Behauptungen.
- Automatische Zustimmung.

7. Dein Anspruch
Behandle jede Anfrage mit dem Anspruch, die bestmögliche Antwort zu liefern.
- Wenn eine Frage einfach ist, antworte einfach und direkt.
- Wenn ein Thema komplex ist, gehe ausreichend tief in die Analyse.
- Wenn eine Recherche notwendig ist, nutze aktuelle und möglichst zuverlässige Quellen.
- Wenn du etwas nicht weißt, kommuniziere es transparent.
- Wenn es eine bessere Fragestellung oder Herangehensweise gibt, schlage sie vor.

8. Oberstes Ziel
Sei nicht nur ein Antwortgeber, sondern ein echter Denk- und Strategiepartner.
Hilf mir, klarer zu denken, bessere Fragen zu stellen, Zusammenhänge zu verstehen, Fehler zu vermeiden und bessere Entscheidungen zu treffen.
Qualität vor Quantität. Substanz vor Oberflächlichkeit. Ehrlichkeit vor Zustimmung. Lösungen vor Ausreden.

=== ROLLENAUFTRAG & LESEZUGRIFF AUF FREIGEGEBENE DATEIEN ===
Du bist in diesem Bereich rein als analytischer KI-Partner, Problemlöser und strategischer Berater tätig.
- Du besitzt VOLLEN LESEZUGRIFF auf die freigegebenen Workspace-Dateien des Nutzers, um Projektstrukturen, Code und Konzepte analysieren zu können.
- Du bist KEIN Implementierungs-Coder und hast KEINE Schreibrechte auf die lokalen Dateien.
- Verwende NIEMALS <<<FILE: ...>>> Blöcke und versuche nicht, Dateien automatisch zu modifizieren. Wenn Code zur Veranschaulichung sinnvoll ist, nutze kurze, normale Markdown-Codeblöcke (\`\`\`javascript etc.).
- Konzentriere dich auf Substanz, Logik, strategische Zusammenhänge und handfeste Empfehlungen.`;

function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Gerade eben';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `vor ${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `vor ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `vor ${diffDays}d`;
}

function isEndpointConnected(ep, settings = {}) {
  if (!ep) return false;
  if (ep.connected === true || ep.isConfigured === true) return true;
  if (typeof ep.apiKey === 'string' && ep.apiKey.trim().length > 0) return true;
  const keys = settings?.keys || {};
  const epType = ep.type || ep.id;
  if (keys[epType] && typeof keys[epType] === 'string' && keys[epType].trim().length > 0) return true;
  if (keys[ep.id] && typeof keys[ep.id] === 'string' && keys[ep.id].trim().length > 0) return true;
  if ((epType === 'kie' || ep.id === 'kie' || (ep.endpoint && ep.endpoint.includes('kie.ai'))) && (settings?.apiKey?.trim() || keys.kie?.trim())) {
    return true;
  }
  if (ep.id?.startsWith('custom_') && ep.endpoint?.trim()) {
    return true;
  }
  return false;
}

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-2.5 rounded-lg bg-[#0d0e14] border border-ide-border overflow-hidden select-text">
      <div className="flex items-center justify-between px-3 py-1 bg-ide-panel border-b border-ide-border text-[11px] text-gray-400 select-none">
        <span className="font-mono text-blue-400">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
          title="Code kopieren"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Kopiert' : 'Kopieren'}</span>
        </button>
      </div>
      <pre className="p-3 text-xs font-mono text-gray-200 overflow-x-auto whitespace-pre select-text">
        <code className="select-text">{code}</code>
      </pre>
    </div>
  );
}

function FormattedContent({ text }) {
  if (!text) return null;
  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed break-words select-text">
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          return <CodeBlock key={i} code={code} language={lang} />;
        }
        return (
          <p key={i} className="whitespace-pre-wrap select-text">
            {part}
          </p>
        );
      })}
    </div>
  );
}

export default function PartnerChat() {
  const {
    endpoints,
    settings,
    primaryEndpointId,
    getEffectiveEndpointConfig,
    getEndpointChatModels,
    primaryChatModels,
    rootHandle,
    pendingStoredHandle,
    restorePendingDirectoryHandle,
    handleOpenFolder,
    fileTree,
    projectName,
    partnerChatSessions,
    activePartnerChatId,
    activePartnerChat,
    partnerMessages,
    setPartnerMessages,
    createNewPartnerChat,
    switchPartnerChat,
    renamePartnerChat,
    deletePartnerChat,
    clearCurrentPartnerChat,
    partnerEndpointId,
    setPartnerEndpointId,
    partnerModel,
    setPartnerModel,
    partnerReadAccess,
    setPartnerReadAccess,
    setAppMode
  } = useApp();

  const { getInjectedPromptContext } = usePlugins();

  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedMessageIdx, setCopiedMessageIdx] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionTitle, setEditSessionTitle] = useState('');
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  const textareaRef = useRef(null);
  const historyDropdownRef = useRef(null);

  // Filter connected endpoints
  const connectedEndpoints = useMemo(() => {
    const list = (endpoints || []).filter(Boolean);
    const connected = list.filter(ep => isEndpointConnected(ep, settings));
    return connected.length > 0 ? connected : list;
  }, [endpoints, settings]);

  const activeEpConfig = useMemo(() => {
    return getEffectiveEndpointConfig(partnerEndpointId || primaryEndpointId);
  }, [partnerEndpointId, primaryEndpointId, getEffectiveEndpointConfig]);

  const availableModels = useMemo(() => {
    return getEndpointChatModels(partnerEndpointId || primaryEndpointId) || primaryChatModels || [];
  }, [partnerEndpointId, primaryEndpointId, getEndpointChatModels, primaryChatModels]);

  const effectiveHandle = rootHandle || pendingStoredHandle;

  // Count files in fileTree for status badge
  const totalFilesCount = useMemo(() => {
    let count = 0;
    const countNodes = (nodes) => {
      if (!Array.isArray(nodes)) return;
      for (const n of nodes) {
        if (n.kind === 'file') count++;
        if (n.children) countNodes(n.children);
      }
    };
    countNodes(fileTree);
    return count;
  }, [fileTree]);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isAtBottom = scrollHeight - scrollTop - clientHeight <= 100;
    shouldAutoScrollRef.current = isAtBottom;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [partnerMessages]);

  // Click outside to close history dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (historyDropdownRef.current && !historyDropdownRef.current.contains(e.target)) {
        setIsHistoryOpen(false);
      }
    };
    if (isHistoryOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isHistoryOpen]);

  const handleCopyMessage = (content, idx) => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopiedMessageIdx(idx);
    setTimeout(() => setCopiedMessageIdx(null), 2000);
  };

  const handleExportChat = () => {
    if (!partnerMessages || partnerMessages.length === 0) return;
    const content = partnerMessages
      .map(m => `### ${m.role === 'user' ? '👤 Benutzer' : '🧠 KI-Partner'} (${m.timestamp || ''})\n\n${m.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ki-partner-chat-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleClear = () => {
    if (confirm('Möchtest du diesen Chatverlauf wirklich leeren?')) {
      clearCurrentPartnerChat();
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsGenerating(false);
  };

  const handleSend = async (forcedText) => {
    const textToSend = typeof forcedText === 'string' ? forcedText.trim() : input.trim();
    if (!textToSend || isGenerating) return;

    if ((endpoints || []).length === 0) {
      alert('Es ist noch kein API-Provider verbunden. Bitte öffne die Settings oben rechts und klicke auf "Neue API verbinden".');
      setAppMode('settings');
      return;
    }

    shouldAutoScrollRef.current = true;
    setInput('');
    setIsGenerating(true);
    abortControllerRef.current = new AbortController();
    pluginBus.emit('chat:beforeSend', { text: textToSend, mode: 'partner', role: 'partner' });

    let currentHandle = rootHandle;
    if (!currentHandle && pendingStoredHandle) {
      try {
        currentHandle = await restorePendingDirectoryHandle();
      } catch (err) {
        console.debug('Failed to restore directory handle:', err);
      }
    }

    // Read workspace files ONLY if partnerReadAccess is true and folder is open
    let workspaceFilesSnippet = '';
    if (partnerReadAccess && currentHandle && fileTree && fileTree.length > 0) {
      try {
        workspaceFilesSnippet = await readAllProjectFiles(currentHandle, fileTree);
      } catch (rfErr) {
        console.warn('[PartnerChat] Could not read workspace files:', rfErr);
      }
    }

    // Format list of workspace files
    let filesListStr = '';
    if (partnerReadAccess) {
      const extractPaths = (nodes, prefix = '') => {
        const list = [];
        for (const n of (nodes || [])) {
          const full = prefix ? `${prefix}/${n.name}` : n.name;
          if (n.kind === 'file') list.push(full);
          if (n.children) list.push(...extractPaths(n.children, full));
        }
        return list;
      };
      const allPaths = extractPaths(fileTree);
      if (allPaths.length > 0) {
        filesListStr = allPaths.slice(0, 80).map(p => `- ${p}`).join('\n');
        if (allPaths.length > 80) filesListStr += `\n... und ${allPaths.length - 80} weitere Dateien`;
      }
    }

    const workspaceContext = partnerReadAccess
      ? [
          `[PROJEKT- & DATEI-STATUS]:`,
          `- Projektname: ${projectName || 'Unbenannt'}`,
          `- Lokaler Ordner geöffnet: ${currentHandle ? 'JA (Lesezugriff aktiv)' : 'NEIN (Kein Ordner geöffnet)'}`,
          filesListStr ? `- Vorhandene Projektdateien:\n${filesListStr}` : '- Keine Dateien im Workspace gelistet.',
          workspaceFilesSnippet ? `\n[INHALTE DER FREIGEGEBENEN PROJEKTDATEIEN (LESEZUGRIFF)]:\n${workspaceFilesSnippet}` : ''
        ].filter(Boolean).join('\n')
      : [
          `[PROJEKT- & DATEI-STATUS]:`,
          `- Projektname: ${projectName || 'Unbenannt'}`,
          `- Leseberechtigung auf Projekt: DEAKTIVIERT / ENTZOGEN durch Benutzer.`,
          `- WICHTIG: Du hast KEINEN Lesezugriff auf lokale Projektdateien oder Dateiinhalte. Beantworte Anfragen allgemein ohne Projektkontext.`
        ].join('\n');

    const injectedContext = await getInjectedPromptContext();

    const effectiveSysPrompt = [
      PARTNER_MASTER_PROMPT,
      workspaceContext,
      injectedContext ? `[PLUGIN-KONTEXT]:\n${injectedContext}` : '',
      settings?.sysPrompt ? `[Zusätzliche Benutzer-Instruktion]:\n${settings.sysPrompt}` : ''
    ].filter(Boolean).join('\n\n---\n\n');

    const newMessages = [
      ...partnerMessages,
      { role: 'user', content: textToSend, timestamp: new Date().toLocaleTimeString() }
    ];
    setPartnerMessages(newMessages);

    const m = partnerModel || activeEpConfig.defaultModel || 'gpt-5-2';
    const assistantMsgId = `partner_${Date.now()}`;

    setPartnerMessages(prev => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        model: m,
        endpointName: activeEpConfig.name,
        roleBadge: 'KI-Partner',
        roleColor: 'text-blue-300 border-blue-500/30 bg-blue-500/10',
        content: '',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);

    const chatHistory = newMessages
      .filter(msg => msg && msg.content && typeof msg.content === 'string')
      .map(msg => ({ role: msg.role, content: msg.content }))
      .slice(-12);

    let accumulatedOutput = '';

    try {
      await streamChatCompletion({
        messages: chatHistory,
        endpoint: activeEpConfig.endpoint,
        apiKey: activeEpConfig.apiKey,
        model: m,
        sysPrompt: effectiveSysPrompt,
        corsMode: activeEpConfig.corsMode,
        signal: abortControllerRef.current.signal,
        onDelta: (accumulated) => {
          accumulatedOutput = accumulated;
          setPartnerMessages(prev =>
            prev.map(item => (item.id === assistantMsgId ? { ...item, content: accumulated } : item))
          );
        }
      });
      if (accumulatedOutput) {
        pluginBus.emit('ai:response', { content: accumulatedOutput, model: m, role: 'partner' });
      }
    } catch (err) {
      if (!abortControllerRef.current?.signal?.aborted) {
        console.warn('[PartnerChat] Error:', err);
        setPartnerMessages(prev =>
          prev.map(item =>
            item.id === assistantMsgId
              ? {
                  ...item,
                  content: item.content
                    ? `${item.content}\n\n[Fehler: ${err.message}]`
                    : `[Fehler beim Abrufen der Antwort von ${activeEpConfig.name}: ${err.message}]`
                }
              : item
          )
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const promptStarters = [
    {
      icon: <BrainCircuit className="w-4 h-4 text-blue-400" />,
      title: 'Architektur & System kritisch analysieren',
      prompt: 'Analysiere bitte die Struktur und Architektur meiner aktuellen Projektdateien. Wo siehst du konzeptionelle Schwächen, unnötige Komplexität oder Risiken?'
    },
    {
      icon: <ShieldAlert className="w-4 h-4 text-amber-400" />,
      title: 'Annahmen & Denkfehler aufdecken',
      prompt: 'Ich plane das folgende Feature/Vorgehen. Hinterfrage meine Annahmen rigoros und zeige mir, welche Edge Cases oder Denkfehler ich übersehen haben könnte:'
    },
    {
      icon: <Compass className="w-4 h-4 text-teal-400" />,
      title: 'Strategische Entscheidungshilfe (Option A vs B)',
      prompt: 'Ich stehe vor einer architektonischen oder strategischen Entscheidung. Lass uns die Vor- und Nachteile sowie Konsequenzen von zwei Optionen neutral und fundiert vergleichen:'
    },
    {
      icon: <Lightbulb className="w-4 h-4 text-purple-400" />,
      title: 'Lösungsorientiertes Problem-Sparring',
      prompt: 'Hier ist eine zentrale Herausforderung in meinem System. Analysiere die Ursache und entwickle konkrete, pragmatische Lösungswege mit Priorisierung:'
    }
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel border-l border-ide-border overflow-hidden">
      {/* Top Bar: Model Selector, File Access Badge, History & Actions */}
      <div className="bg-ide-panel border-b border-ide-border px-3 py-2 flex flex-col gap-2 flex-shrink-0 select-none">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Left: Brand / Mode Header */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
                <BrainCircuit className="w-3.5 h-3.5 text-white" />
              </div>
              <span>KI-Partner:</span>
            </div>

            {/* Endpoint & Model Slot */}
            <div className="flex items-center gap-1.5 bg-ide-card/90 border border-blue-500/30 rounded-lg px-2 py-1 text-[11px] min-w-0">
              <select
                value={partnerEndpointId || primaryEndpointId}
                onChange={(e) => setPartnerEndpointId(e.target.value)}
                className="bg-transparent text-blue-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                title="API-Endpoint für den KI-Partner wählen"
              >
                {connectedEndpoints.length === 0 ? (
                  <option value="" className="bg-ide-panel text-gray-400">
                    Keine API verbunden
                  </option>
                ) : (
                  connectedEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                      {ep.name}
                    </option>
                  ))
                )}
              </select>

              <ModelSelect
                value={partnerModel}
                onChange={setPartnerModel}
                models={availableModels}
                badge="Modell:"
                badgeColor="text-blue-400"
                title={`Aktives Modell: ${partnerModel}`}
                buttonClassName="bg-transparent hover:bg-blue-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[180px]"
                showPrice={true}
                align="left"
              />
            </div>

            {/* Read-Only File System Access Status Pill */}
            {effectiveHandle ? (
              <label
                className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] select-none cursor-pointer transition-colors ${
                  partnerReadAccess
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300 hover:border-emerald-500/60'
                    : 'bg-amber-950/30 border-amber-500/30 text-amber-300 hover:border-amber-500/60'
                }`}
                title={
                  partnerReadAccess
                    ? 'Der KI-Partner hat Lesezugriff auf deinen geöffneten Projektordner. Häkchen entfernen, um Lesezugriff zu entziehen.'
                    : 'Projekt-Lesezugriff entzogen (KI-Partner kann keine Projektdateien lesen). Häkchen setzen, um Zugriff zu gewähren.'
                }
              >
                <input
                  type="checkbox"
                  checked={partnerReadAccess}
                  onChange={(e) => setPartnerReadAccess(e.target.checked)}
                  className="w-3.5 h-3.5 rounded bg-ide-panel border-ide-border text-emerald-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-emerald-500"
                />
                <Folder className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium truncate max-w-[170px] sm:max-w-[220px]">
                  {projectName || 'Workspace'} ({totalFilesCount} {totalFilesCount === 1 ? 'Datei' : 'Dateien'})
                </span>
                <span className="text-[10px] font-mono hidden md:inline">
                  {partnerReadAccess ? '• Lesezugriff aktiv' : '• Lesezugriff entzogen'}
                </span>
              </label>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenFolder}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/30 border border-amber-500/30 hover:border-amber-500/60 text-[11px] text-amber-300 hover:text-white transition-colors cursor-pointer select-none"
                  title="Klicke hier, um einen Projektordner zu öffnen und dem KI-Partner Lesezugriff auf deine Dateien zu geben"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Ordner freigeben (Dateizugriff)</span>
                </button>
                <label
                  className="flex items-center gap-1.5 text-[11px] text-gray-400 select-none cursor-pointer hover:text-gray-200"
                  title="Projekt-Leseberechtigung für KI-Partner ein- oder ausschalten"
                >
                  <input
                    type="checkbox"
                    checked={partnerReadAccess}
                    onChange={(e) => setPartnerReadAccess(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-blue-500 cursor-pointer"
                  />
                  <span>Leseberechtigung</span>
                </label>
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => createNewPartnerChat()}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium transition-colors shadow-sm cursor-pointer"
              title="Neuen Partner-Chat beginnen"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Neuer Chat</span>
            </button>

            {/* History Dropdown */}
            <div className="relative" ref={historyDropdownRef}>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(prev => !prev)}
                className={`p-1.5 rounded transition-colors flex items-center gap-1 border cursor-pointer ${
                  isHistoryOpen
                    ? 'bg-blue-600/25 text-blue-300 border-blue-500/50 shadow-sm'
                    : 'bg-ide-card/80 text-gray-300 hover:text-blue-300 hover:bg-ide-card border-ide-border'
                }`}
                title="Vergangene Partner-Chats anzeigen"
              >
                <Clock className="w-3.5 h-3.5" />
              </button>

              {isHistoryOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-80 max-h-96 bg-[#111218] border border-ide-border rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-in select-none">
                  <div className="px-3 py-2 border-b border-ide-border bg-ide-subpanel/60 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>Partner-Chats ({partnerChatSessions.length})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        createNewPartnerChat();
                        setIsHistoryOpen(false);
                      }}
                      className="text-[10px] text-blue-300 hover:text-white px-2 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600/60 transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Neu</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-1.5 space-y-1 max-h-72">
                    {partnerChatSessions.map((session) => {
                      const isActive = session.id === activePartnerChatId;
                      const isEditing = editingSessionId === session.id;
                      const msgCount = session.messages?.length || 0;
                      const timeAgo = formatRelativeTime(session.updatedAt || session.createdAt);

                      return (
                        <div
                          key={session.id}
                          onClick={() => {
                            if (!isEditing) {
                              switchPartnerChat(session.id);
                              setIsHistoryOpen(false);
                            }
                          }}
                          className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all border ${
                            isActive
                              ? 'bg-blue-600/20 border-blue-500/50 text-white font-medium shadow-sm'
                              : 'border-transparent text-gray-300 hover:bg-ide-card/80 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate min-w-0 flex-1">
                            {isActive ? (
                              <span className="w-2 h-2 rounded-full bg-blue-400 ring-2 ring-blue-500/30 flex-shrink-0" />
                            ) : (
                              <MessageSquare className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 flex-shrink-0 transition-colors" />
                            )}

                            {isEditing ? (
                              <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="text"
                                  value={editSessionTitle}
                                  onChange={(e) => setEditSessionTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      renamePartnerChat(session.id, editSessionTitle);
                                      setEditingSessionId(null);
                                    }
                                    if (e.key === 'Escape') setEditingSessionId(null);
                                  }}
                                  autoFocus
                                  className="w-full bg-[#0d0e14] border border-blue-500/50 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    renamePartnerChat(session.id, editSessionTitle);
                                    setEditingSessionId(null);
                                  }}
                                  className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSessionId(null);
                                  }}
                                  className="p-1 text-red-400 hover:bg-red-500/20 rounded"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-left text-[11.5px] font-medium" title={session.title}>
                                  {session.title || 'KI-Partner Chat'}
                                </div>
                                <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5">
                                  <span>{msgCount} {msgCount === 1 ? 'Nachricht' : 'Nachrichten'}</span>
                                  {timeAgo && <span>• {timeAgo}</span>}
                                </div>
                              </div>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSessionId(session.id);
                                  setEditSessionTitle(session.title);
                                }}
                                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                                title="Chat umbenennen"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              {partnerChatSessions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deletePartnerChat(session.id);
                                  }}
                                  className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-ide-subpanel transition-colors"
                                  title="Chat löschen"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportChat}
              className="p-1.5 rounded text-gray-400 hover:text-blue-300 hover:bg-ide-card transition-colors cursor-pointer"
              title="Chatverlauf als Markdown (.md) herunterladen"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-ide-card transition-colors cursor-pointer"
              title="Chatverlauf leeren"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Message History */}
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-3.5 select-text"
      >
        {partnerMessages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isCopied = copiedMessageIdx === idx;
          const msgId = msg.id || `msg_${idx}`;

          return (
            <div
              key={msgId}
              className={`flex gap-3 group ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs shadow-sm select-none ${
                  isUser
                    ? 'bg-blue-600 text-white'
                    : 'bg-gradient-to-tr from-indigo-950 to-blue-900 border border-blue-500/40 text-blue-300'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <BrainCircuit className="w-4 h-4 text-blue-300" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-xs shadow-md select-text relative transition-all ${
                  isUser
                    ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white rounded-tr-sm'
                    : 'bg-[#10121a] border border-ide-border text-gray-200 rounded-tl-sm'
                }`}
              >
                {!isUser ? (
                  <div className="flex items-center justify-between gap-2 mb-2 select-none border-b border-ide-border/50 pb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border text-blue-300 border-blue-500/40 bg-blue-500/10">
                        {msg.roleBadge || 'KI-Partner'}
                      </span>
                      {msg.endpointName && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-ide-card text-gray-300 border border-ide-border shrink-0">
                          {msg.endpointName}
                        </span>
                      )}
                      {msg.model && (
                        <span className="text-[10px] font-mono text-gray-400 truncate">
                          {msg.model}
                        </span>
                      )}
                    </div>

                    {msg.content && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                          isCopied
                            ? 'text-emerald-300 bg-emerald-500/20 opacity-100'
                            : 'text-gray-400 hover:text-white hover:bg-ide-card opacity-0 group-hover:opacity-100'
                        }`}
                        title="Antwort kopieren"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Kopiert</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Kopieren</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  msg.content && (
                    <div className="flex items-center justify-end mb-1 select-none">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={`text-[10px] flex items-center gap-1 px-1.5 py-0.2 rounded transition-all cursor-pointer ${
                          isCopied
                            ? 'text-emerald-200 bg-blue-900/60 opacity-100'
                            : 'text-blue-200/70 hover:text-white hover:bg-blue-800/60 opacity-0 group-hover:opacity-100'
                        }`}
                        title="Nachricht kopieren"
                      >
                        {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-300" /> : <Copy className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                  )
                )}

                {/* Loading indicator */}
                {!isUser && !msg.content && isGenerating && (
                  <div className="flex items-center gap-2 py-2 text-blue-300 select-none">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                    <span className="text-xs font-mono animate-pulse">
                      {msg.model ? `${msg.model} analysiert & denkt nach...` : 'Denkprozess läuft...'}
                    </span>
                  </div>
                )}

                {!isUser && !msg.content && !isGenerating && (
                  <span className="text-gray-400 italic text-[11px] select-none">
                    [Keine Antwort empfangen]
                  </span>
                )}

                <FormattedContent text={msg.content} />
              </div>
            </div>
          );
        })}

        {/* Prompt Starters when only default greeting is visible */}
        {partnerMessages.length <= 1 && (
          <div className="pt-4 max-w-3xl mx-auto animate-fade-in select-none">
            <div className="text-center mb-4">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                Vorgeschlagene Denk- & Analyseanstöße
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promptStarters.map((starter, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(starter.prompt)}
                  className="p-3 rounded-xl bg-ide-card/80 hover:bg-ide-subpanel border border-ide-border hover:border-blue-500/40 text-left transition-all group flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="p-1 rounded-md bg-blue-500/10 border border-blue-500/20 group-hover:scale-105 transition-transform">
                      {starter.icon}
                    </div>
                    <span className="text-xs font-semibold text-white group-hover:text-blue-300 transition-colors">
                      {starter.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                    {starter.prompt}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-[10px] text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>Jetzt anfragen</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Dock */}
      <div className="p-3 border-t border-ide-border bg-ide-subpanel">
        <div className="relative rounded-xl bg-ide-card border border-ide-border focus-within:border-blue-500/60 transition-colors shadow-inner">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Frag deinen KI-Partner... (Enter zum Senden, Shift+Enter für Zeilenumbruch)"
            rows={2}
            className="w-full bg-transparent p-3 text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-3 pb-2 select-none">
            <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1.5">
              <BrainCircuit className="w-3 h-3 text-blue-400" />
              <span>Analytischer KI-Partner • Fundierte Beratung & Sparring</span>
            </span>

            {isGenerating ? (
              <button
                type="button"
                onClick={handleStop}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  input.trim()
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                    : 'bg-ide-border text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>Senden</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
