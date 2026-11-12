/**
 * Integrierter Plugin-Katalog für 1-Klick-Installation im Plugin Manager
 */

export const WEBSEARCH_PLUGIN_CODE = `/**
 * Mosaicoder Live Websearch Plugin
 * Modell-unabhängige Websuche ohne extra API-Key (DuckDuckGo + Wikipedia-Fallback)
 */
export default {
  id: "com.mosaicoder.websearch",
  name: "Live Websearch (DuckDuckGo)",
  version: "1.0.0",
  author: "Mosaicoder",
  description: "Fügt dem Chat einen Websearch-Button sowie /websearch hinzu. Durchsucht das Web kostenlos via DuckDuckGo (ohne extra API-Key) und liefert aktuelle Quellen für alle Modelle.",
  icon: "Globe",
  permissions: [
    "chat:websearch",
    "chat:commands",
    "ui:toast"
  ],

  activate(api) {
    const extractQuery = (rawText = "") => {
      const cleaned = String(rawText)
        .replace(/\`\`\`[\\s\\S]*?\`\`\`/g, " ")
        .replace(/\\s+/g, " ")
        .trim();
      if (cleaned.length <= 220) return cleaned;
      const sliced = cleaned.slice(0, 220);
      const lastSpace = sliced.lastIndexOf(" ");
      return (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim();
    };

    const runSearch = async (query, options = {}) => {
      const cleanQuery = extractQuery(query);
      if (!cleanQuery) return { query: "", results: [] };

      const limit = options.maxResults || 5;
      const url = "/api/search?q=" + encodeURIComponent(cleanQuery) + "&limit=" + limit;
      const res = await fetch(url, {
        method: "GET",
        signal: options.signal
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error("Websuche fehlgeschlagen (" + res.status + "): " + (errText || res.statusText));
      }

      const data = await res.json();
      return {
        query: data?.query || cleanQuery,
        results: Array.isArray(data?.results) ? data.results : []
      };
    };

    // 1. Websearch-Button & Kontext-Injektion im Chat aktivieren
    api.chat.registerWebSearchProvider({
      id: "duckduckgo",
      name: "Live Websearch",
      description: "DuckDuckGo Websuche ohne API-Key",
      search: runSearch
    });

    // 2. Direkten /websearch Slash-Befehl registrieren
    api.chat.registerSlashCommand({
      name: "websearch",
      description: "Durchsucht das Web direkt und zeigt Treffer mit Links",
      execute: async (args) => {
        if (!args || !args.trim()) {
          return "Verwendung: \`/websearch <Suchbegriff>\` (z. B. \`/websearch Tailwind CSS v4\`)";
        }
        const { query, results } = await runSearch(args.trim(), { maxResults: 5 });
        if (!results.length) {
          return "Keine Web-Ergebnisse für **\\"" + query + "\\"** gefunden.";
        }
        const lines = results.map((item, idx) => {
          const snippet = item.snippet ? "\\n  " + item.snippet : "";
          return (idx + 1) + ". [" + item.title + "](" + item.url + ")" + snippet;
        });
        return "### 🌐 Websuche für \\"" + query + "\\"\\n\\n" + lines.join("\\n\\n");
      }
    });

    api.ui.showToast("Live Websearch Plugin aktiviert!", "success");
  },

  deactivate() {
    console.log("Live Websearch Plugin deaktiviert.");
  }
};
`;

export const CODE_STATS_PLUGIN_CODE = `/**
 * Mosaicoder Code Stats & TODO Scanner
 * Zeigt Live-Statistiken und TODO/FIXME-Hinweise für die aktive Datei.
 */
export default {
  id: "com.mosaicoder.code-stats",
  name: "Code Stats & TODO Scanner",
  version: "1.0.0",
  author: "Mosaicoder",
  description: "Analysiert Zeilen, Zeichen, Funktionen und offene TODO/FIXME-Kommentare in der aktiven Datei und bietet /todos im Chat.",
  icon: "FileText",
  pricing: "free",
  tags: ["Editor", "Analyse"],
  permissions: [
    "ui:sidebar",
    "editor:read",
    "chat:commands",
    "events:listen"
  ],

  activate(api) {
    let containerEl = null;

    const scanTodos = (content = "") => {
      const lines = content.split("\\n");
      const hits = [];
      lines.forEach((line, idx) => {
        if (/\\b(TODO|FIXME|HACK)\\b/i.test(line)) {
          hits.push({ line: idx + 1, text: line.trim() });
        }
      });
      return hits;
    };

    const renderStats = () => {
      if (!containerEl) return;
      const file = api.editor.getActiveFile();
      if (!file) {
        containerEl.innerHTML = '<div style="padding:14px;color:#9ca3af;font-size:12px;">Öffne eine Datei im Editor, um Live-Statistiken zu sehen.</div>';
        return;
      }
      const lines = file.content.split("\\n").length;
      const chars = file.content.length;
      const todos = scanTodos(file.content);
      const todoHtml = todos.length
        ? todos.map(t => '<div style="padding:6px 8px;border-radius:6px;background:#1f2937;margin-bottom:6px;font-size:11px;"><span style="color:#c084fc;font-family:monospace;">Z.' + t.line + '</span> ' + t.text.replace(/</g, "&lt;") + '</div>').join("")
        : '<div style="color:#6b7280;font-size:11px;">Keine TODO/FIXME-Einträge gefunden.</div>';

      containerEl.innerHTML =
        '<div style="padding:14px;color:#e5e7eb;font-family:sans-serif;">' +
        '<div style="font-weight:600;font-size:13px;margin-bottom:8px;">📊 ' + file.name + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
        '<div style="padding:8px;border-radius:8px;background:#111827;border:1px solid #374151;"><div style="font-size:10px;color:#9ca3af;">Zeilen</div><div style="font-size:16px;font-weight:700;color:#fff;">' + lines + '</div></div>' +
        '<div style="padding:8px;border-radius:8px;background:#111827;border:1px solid #374151;"><div style="font-size:10px;color:#9ca3af;">Zeichen</div><div style="font-size:16px;font-weight:700;color:#fff;">' + chars + '</div></div>' +
        '</div>' +
        '<div style="font-size:11px;font-weight:600;color:#d1d5db;margin-bottom:6px;">TODO / FIXME (' + todos.length + ')</div>' +
        todoHtml +
        '</div>';
    };

    api.ui.registerSidebarTab({
      id: "stats-panel",
      title: "Stats",
      icon: "FileText",
      render: (container) => {
        containerEl = container;
        renderStats();
        return () => { containerEl = null; };
      }
    });

    api.events.on("file:open", renderStats);
    api.events.on("editor:change", renderStats);

    api.chat.registerSlashCommand({
      name: "todos",
      description: "Listet alle TODO/FIXME-Kommentare der aktiven Datei auf",
      execute: () => {
        const file = api.editor.getActiveFile();
        if (!file) return "⚠️ Keine Datei im Editor geöffnet.";
        const todos = scanTodos(file.content);
        if (!todos.length) return "✅ Keine offenen TODOs in **" + file.name + "** gefunden.";
        return "### 📌 Offene TODOs in \`" + file.name + "\`\\n\\n" +
          todos.map(t => "- **Zeile " + t.line + ":** \`" + t.text + "\`").join("\\n");
      }
    });
  }
};
`;

export const AI_REVIEWER_PLUGIN_CODE = `/**
 * Mosaicoder 1-Klick AI Code Reviewer
 * Nutzt api.ai.stream + api.editor.getSelection für direktes Review im Modal.
 */
export default {
  id: "com.mosaicoder.ai-reviewer",
  name: "1-Klick AI Code Reviewer",
  version: "1.0.0",
  author: "Mosaicoder",
  description: "Prüft die aktive Datei oder deine aktuelle Markierung per Knopfdruck im Header mit deinem verbundenen KI-Modell auf Bugs und Edge-Cases.",
  icon: "Zap",
  pricing: "free",
  tags: ["KI", "Code Quality"],
  permissions: [
    "ui:header",
    "ui:modal",
    "editor:read",
    "ai:invoke"
  ],

  activate(api) {
    api.ui.registerHeaderAction({
      id: "quick-review",
      title: "Quick Review",
      icon: "Zap",
      onClick: () => {
        const file = api.editor.getActiveFile();
        if (!file) {
          api.ui.showToast("Bitte zuerst eine Datei im Editor öffnen.", "warning");
          return;
        }
        const sel = api.editor.getSelection();
        const snippet = sel && sel.text ? sel.text : file.content.slice(0, 8000);
        const scopeLabel = sel && sel.text ? "Auswahl (ab Zeile " + sel.line + ")" : file.name;

        api.ui.openModal({
          title: "⚡ AI Review: " + scopeLabel,
          render: (container) => {
            container.innerHTML = '<div style="font-size:12px;color:#d1d5db;line-height:1.5;">⏳ Analysiere <b>' + scopeLabel + '</b>...</div>';
            const controller = new AbortController();

            api.ai.stream({
              sysPrompt: "Du bist ein erfahrener Senior Code Reviewer. Nenne knapp die wichtigsten Bugs, Sicherheitsrisiken und konkreten Verbesserungen auf Deutsch.",
              prompt: "Datei: " + file.name + "\\n\\n\`\`\`\\n" + snippet + "\\n\`\`\`",
              signal: controller.signal,
              onDelta: (text) => {
                container.innerHTML = '<pre style="white-space:pre-wrap;font-family:sans-serif;font-size:12px;color:#e5e7eb;line-height:1.55;">' +
                  text.replace(/</g, "&lt;") + '</pre>';
              }
            }).catch((err) => {
              if (err.name !== "AbortError") {
                container.innerHTML = '<div style="color:#f87171;font-size:12px;">Fehler beim Review: ' + err.message + '</div>';
              }
            });

            return () => controller.abort();
          }
        });
      }
    });
  }
};
`;

export const BUILTIN_PLUGIN_CATALOG = [
  {
    id: 'com.mosaicoder.websearch',
    name: 'Live Websearch (DuckDuckGo)',
    version: '1.0.0',
    author: 'Mosaicoder',
    icon: 'Globe',
    badge: 'Empfohlen',
    pricing: 'free',
    verified: true,
    tags: ['Chat', 'Websuche'],
    description:
      'Fügt dem Chat einen Websearch-Button sowie /websearch hinzu. Durchsucht das Web kostenlos via DuckDuckGo (ohne extra API-Key) und liefert aktuelle Quellen für alle Modelle.',
    permissions: ['chat:websearch', 'chat:commands', 'ui:toast'],
    rawCode: WEBSEARCH_PLUGIN_CODE
  },
  {
    id: 'com.mosaicoder.code-stats',
    name: 'Code Stats & TODO Scanner',
    version: '1.0.0',
    author: 'Mosaicoder',
    icon: 'FileText',
    badge: 'Kostenlos',
    pricing: 'free',
    verified: true,
    tags: ['Editor', 'Analyse'],
    description:
      'Live-Seitenleiste für Zeilen-, Zeichen- und TODO/FIXME-Auswertung der aktiven Datei inklusive /todos Slash-Befehl im Chat.',
    permissions: ['ui:sidebar', 'editor:read', 'chat:commands', 'events:listen'],
    rawCode: CODE_STATS_PLUGIN_CODE
  },
  {
    id: 'com.mosaicoder.ai-reviewer',
    name: '1-Klick AI Code Reviewer',
    version: '1.0.0',
    author: 'Mosaicoder',
    icon: 'Zap',
    badge: 'Showcase',
    pricing: 'free',
    verified: true,
    tags: ['KI', 'Code Quality'],
    description:
      'Prüft die aktive Datei oder markierte Auswahl per Button im Header direkt über dein verbundenes KI-Modell auf Bugs & Edge-Cases.',
    permissions: ['ui:header', 'ui:modal', 'editor:read', 'ai:invoke'],
    rawCode: AI_REVIEWER_PLUGIN_CODE
  },
  {
    id: 'com.mosaicoder.pro-diff-suite',
    name: 'Pro Diff & Refactoring Suite',
    version: '1.0.0',
    author: 'Mosaicoder Pro',
    icon: 'Code',
    badge: 'Pro',
    pricing: 'pro',
    priceLabel: '19 € einmalig',
    verified: true,
    purchaseUrl: '',
    tags: ['Pro', 'Stage', 'Refactoring'],
    description:
      'Vollbild-Diff-Viewer in der Bühne, Multi-File-Suche & KI-gestütztes Refactoring mit Lizenzkey-Aktivierung.',
    permissions: ['ui:stage', 'ui:settings', 'workspace:read', 'workspace:write', 'ai:invoke', 'storage']
  },
  {
    id: 'com.mosaicoder.pro-image-pack',
    name: 'Image Studio Batch & E-Commerce Pack',
    version: '1.0.0',
    author: 'Mosaicoder Pro',
    icon: 'Sparkles',
    badge: 'Pro',
    pricing: 'pro',
    priceLabel: '24 € einmalig',
    verified: true,
    purchaseUrl: '',
    tags: ['Pro', 'Image Studio'],
    description:
      'Kuratierte E-Commerce- & Studio-Presets sowie automatische Batch-Generierung aus Prompt-Listen direkt im Image Studio.',
    permissions: ['ui:stage', 'ui:settings', 'image:read', 'image:generate', 'storage']
  }
];
