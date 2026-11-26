/**
 * Built-in plugin catalog for 1-click installation in Plugin Manager
 */

export const WEBSEARCH_PLUGIN_CODE = `/**
 * Byokspace Live Websearch Plugin
 * Model-independent web search without an extra API key (DuckDuckGo + Wikipedia fallback)
 */
export default {
  id: "com.byokspace.websearch",
  name: "Live Websearch (DuckDuckGo)",
  version: "1.0.0",
  author: "Byokspace",
  description: "Adds a Websearch button and /websearch command to chat. Searches the web via DuckDuckGo (no extra API key required) and provides live sources for all models.",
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
        throw new Error("Web search failed (" + res.status + "): " + (errText || res.statusText));
      }

      const data = await res.json();
      return {
        query: data?.query || cleanQuery,
        results: Array.isArray(data?.results) ? data.results : []
      };
    };

    // 1. Enable Websearch button & context injection in chat
    api.chat.registerWebSearchProvider({
      id: "duckduckgo",
      name: "Live Websearch",
      description: "DuckDuckGo web search without an API key",
      search: runSearch
    });

    // 2. Register direct /websearch slash command
    api.chat.registerSlashCommand({
      name: "websearch",
      description: "Searches the web directly and displays results with links",
      execute: async (args) => {
        if (!args || !args.trim()) {
          return "Usage: \`/websearch <query>\` (e.g. \`/websearch Tailwind CSS v4\`)";
        }
        const { query, results } = await runSearch(args.trim(), { maxResults: 5 });
        if (!results.length) {
          return "No web results found for **\\"" + query + "\\"** .";
        }
        const lines = results.map((item, idx) => {
          const snippet = item.snippet ? "\\n  " + item.snippet : "";
          return (idx + 1) + ". [" + item.title + "](" + item.url + ")" + snippet;
        });
        return "### 🌐 Web Search for \\"" + query + "\\"\\n\\n" + lines.join("\\n\\n");
      }
    });

    api.ui.showToast("Live Websearch plugin activated!", "success");
  },

  deactivate() {
    console.log("Live Websearch plugin deactivated.");
  }
};
`;

export const CODE_STATS_PLUGIN_CODE = `/**
 * Byokspace Code Stats & TODO Scanner
 * Displays live statistics and TODO/FIXME items for the active file.
 */
export default {
  id: "com.byokspace.code-stats",
  name: "Code Stats & TODO Scanner",
  version: "1.0.0",
  author: "Byokspace",
  description: "Analyzes lines, characters, functions, and open TODO/FIXME comments in the active file and adds /todos in chat.",
  icon: "FileText",
  pricing: "free",
  tags: ["Editor", "Analysis"],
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
        containerEl.innerHTML = '<div style="padding:14px;color:#9ca3af;font-size:12px;">Open a file in the editor to view live statistics.</div>';
        return;
      }
      const lines = file.content.split("\\n").length;
      const chars = file.content.length;
      const todos = scanTodos(file.content);
      const todoHtml = todos.length
        ? todos.map(t => '<div style="padding:6px 8px;border-radius:6px;background:#1f2937;margin-bottom:6px;font-size:11px;"><span style="color:#c084fc;font-family:monospace;">L.' + t.line + '</span> ' + t.text.replace(/</g, "&lt;") + '</div>').join("")
        : '<div style="color:#6b7280;font-size:11px;">No TODO/FIXME entries found.</div>';

      containerEl.innerHTML =
        '<div style="padding:14px;color:#e5e7eb;font-family:sans-serif;">' +
        '<div style="font-weight:600;font-size:13px;margin-bottom:8px;">📊 ' + file.name + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
        '<div style="padding:8px;border-radius:8px;background:#111827;border:1px solid #374151;"><div style="font-size:10px;color:#9ca3af;">Lines</div><div style="font-size:16px;font-weight:700;color:#fff;">' + lines + '</div></div>' +
        '<div style="padding:8px;border-radius:8px;background:#111827;border:1px solid #374151;"><div style="font-size:10px;color:#9ca3af;">Characters</div><div style="font-size:16px;font-weight:700;color:#fff;">' + chars + '</div></div>' +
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
      description: "Lists all TODO/FIXME comments in the active file",
      execute: () => {
        const file = api.editor.getActiveFile();
        if (!file) return "⚠️ No file open in the editor.";
        const todos = scanTodos(file.content);
        if (!todos.length) return "✅ No open TODOs found in **" + file.name + "**.";
        return "### 📌 Open TODOs in \`" + file.name + "\`\\n\\n" +
          todos.map(t => "- **Line " + t.line + ":** \`" + t.text + "\`").join("\\n");
      }
    });
  }
};
`;

export const AI_REVIEWER_PLUGIN_CODE = `/**
 * Byokspace 1-Click AI Code Reviewer
 * Uses api.ai.stream + api.editor.getSelection for direct review inside a modal.
 */
export default {
  id: "com.byokspace.ai-reviewer",
  name: "1-Click AI Code Reviewer",
  version: "1.0.0",
  author: "Byokspace",
  description: "Checks the active file or your current selection for bugs and edge cases with one click in the header using your connected AI model.",
  icon: "Zap",
  pricing: "free",
  tags: ["AI", "Code Quality"],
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
          api.ui.showToast("Please open a file in the editor first.", "warning");
          return;
        }
        const sel = api.editor.getSelection();
        const snippet = sel && sel.text ? sel.text : file.content.slice(0, 8000);
        const scopeLabel = sel && sel.text ? "Selection (from line " + sel.line + ")" : file.name;

        api.ui.openModal({
          title: "⚡ AI Review: " + scopeLabel,
          render: (container) => {
            container.innerHTML = '<div style="font-size:12px;color:#d1d5db;line-height:1.5;">⏳ Analyzing <b>' + scopeLabel + '</b>...</div>';
            const controller = new AbortController();

            api.ai.stream({
              sysPrompt: "You are an experienced Senior Code Reviewer. Concisely list the most important bugs, security risks, and concrete improvements.",
              prompt: "File: " + file.name + "\\n\\n\`\`\`\\n" + snippet + "\\n\`\`\`",
              signal: controller.signal,
              onDelta: (text) => {
                container.innerHTML = '<pre style="white-space:pre-wrap;font-family:sans-serif;font-size:12px;color:#e5e7eb;line-height:1.55;">' +
                  text.replace(/</g, "&lt;") + '</pre>';
              }
            }).catch((err) => {
              if (err.name !== "AbortError") {
                container.innerHTML = '<div style="color:#f87171;font-size:12px;">Review error: ' + err.message + '</div>';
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
    id: 'com.byokspace.websearch',
    name: 'Live Websearch (DuckDuckGo)',
    version: '1.0.0',
    author: 'Byokspace',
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
    id: 'com.byokspace.code-stats',
    name: 'Code Stats & TODO Scanner',
    version: '1.0.0',
    author: 'Byokspace',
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
    id: 'com.byokspace.ai-reviewer',
    name: '1-Klick AI Code Reviewer',
    version: '1.0.0',
    author: 'Byokspace',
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
    id: 'com.byokspace.pro-diff-suite',
    name: 'Pro Diff & Refactoring Suite',
    version: '1.0.0',
    author: 'Byokspace Pro',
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
    id: 'com.byokspace.pro-image-pack',
    name: 'Image Studio Batch & E-Commerce Pack',
    version: '1.0.0',
    author: 'Byokspace Pro',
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
