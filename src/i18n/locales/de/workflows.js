export default {
  curatedTemplates: {
    'ki-code-review': {
      title: 'KI Code-Review & Auto-Dokumentation',
      category: 'KI & Entwicklung',
      description: 'Liest eine Projektdatei ein, lässt ein LLM den Code analysieren sowie dokumentieren und speichert das Ergebnis in DOCS.md.'
    },
    'multi-agent-refactor': {
      title: 'Multi-Agent Architektur & Refactoring',
      category: 'Multi-Agenten',
      description: 'Zweistufige Pipeline: Architekt plant modulare Struktur, Coder erzeugt optimierten Refactoring-Code.'
    },
    'webhook-api-relay': {
      title: 'Webhook Daten-Pipeline & API Relay',
      category: 'Automatisierung & Webhooks',
      description: 'Empfängt Webhook-Payloads, validiert Bedingungen via Logic-Gate und leitet sie per HTTP POST an eine Remote-API weiter.'
    },
    'multimodal-content-studio': {
      title: 'Multimodale Content-Pipeline',
      category: 'Generative Medien',
      description: 'Kombiniert Text-Generierung, Prompt-Synthese und Studio-Generierung für Bilder oder Musik.'
    },
    'bug-audit-pipeline': {
      title: 'Automatisierter Bug-Audit & Patch',
      category: 'Qualität & Testing',
      description: 'Liest Konfiguration und Abhängigkeiten, identifiziert Sicherheits- oder Syntaxprobleme und schreibt einen Audit-Report.'
    },
    'chat-code-sync': {
      title: 'Chat-zu-Code & Editor Sync',
      category: 'Chat & Code',
      description: 'Empfängt Vorgaben aus dem Chat, generiert optimierten Code, schreibt ihn direkt in den aktiven Editor und benachrichtigt den Chat.'
    },
    'image-studio-chat': {
      title: 'Image Studio & Chat Visuals',
      category: 'Images & Chat',
      description: 'Generiert mit KI einen detaillierten Bild-Prompt, rendert das Bild im Image Studio und sendet das Ergebnis an den Chat.'
    }
  },
  templateModal: {
    title: 'Workflow-Vorlagen & KI-Generator',
    studioBadge: 'VibeFlow Studio',
    subtitle: 'Wähle vorgefertigte Automatisierungen oder erstelle neue Workflows direkt mit einer echten KI.',
    closeTooltip: 'Schließen (Esc)',
    tabTemplates: 'Vorlagen-Bibliothek ({{count}})',
    tabGenerator: 'KI Workflow-Generator',
    tabJson: 'Custom JSON / n8n',
    nodesEdgesStats: '{{nodes}} Nodes · {{edges}} Edges',
    copyJsonTooltip: 'Workflow JSON kopieren',
    copiedBtn: 'Kopiert',
    jsonBtn: 'JSON',
    insertToChatTooltip: 'Als Nachricht / Prompt in den Chat einfügen',
    inChatBtn: 'In Chat',
    openInStudioTooltip: 'Öffnet sofort das Workflow-Studio und lädt die Vorlage auf den Canvas',
    openWorkflowBtn: 'Workflow im Studio öffnen',
    modelBarLabel: 'KI-Architekt Modell:',
    selectEndpointTooltip: 'KI-Endpunkt wählen',
    modelSelectBadge: 'Modell:',
    modelSelectTooltip: 'Ausgewähltes Modell: {{model}}',
    promptLabel: 'Beschreibe deine gewünschte Automatisierung / Pipeline:',
    promptPlaceholder: "z. B. 'Lies eine Quelldatei, analysiere Sicherheitslücken per KI und speichere einen Markdown-Bericht' oder 'Webhook empfängt Daten, KI übersetzt Text und leitet an API weiter'...",
    suggestionsLabel: 'Vorschläge:',
    suggestions: [
      'Code-Review & Auto-Doc Pipeline',
      'Webhook-zu-REST-API Transformer',
      'Social-Media Content & Image Studio Flow',
      'Fehleranalyse & Chat-Benachrichtigung'
    ],
    fallbackAlternativeBtn: 'Offline-Vorlage als Alternative generieren →',
    streamingBanner: '⚡ KI generiert VibeFlow-Knoten...',
    architectFooter: 'Architekt: {{model}}',
    selectModelPrompt: 'Modell auswählen',
    cancelBtn: 'Abbrechen',
    generateAiBtn: 'Workflow mit echter KI generieren',
    generatedNodesEdges: '{{nodes}} Knoten · {{edges}} Kanten',
    copyClipboardTooltip: 'JSON in Zwischenablage kopieren',
    customJsonLabel: 'Füge hier n8n JSON oder VibeFlow Workflow-Definitionen ein:',
    customJsonPlaceholder: '{ "name": "Mein Workflow", "nodes": [...], "connections": {...} }',
    validateBtn: 'Syntax & Knoten prüfen',
    loadIntoStudioBtn: 'Workflow ins Studio laden',
    validWorkflowSummary: 'Gültiger Workflow erkannt: {{name}} mit {{nodes}} Knoten und {{edges}} Verbindungen.',
    validationErrorPrefix: 'Validierungsfehler: {{error}}',
    emptyPromptError: 'Bitte gib eine Beschreibung für deinen gewünschten Ablauf ein.',
    missingEndpointError: 'Kein gültiger KI-Endpunkt konfiguriert. Bitte überprüfe deine Endpunkt-Einstellungen.',
    userPromptTemplate: 'Erstelle einen VibeFlow-Workflow für folgende Anforderung:\n\n"{{prompt}}"\n\nGib ausschließlich das valide VibeFlow JSON aus.',
    noNodesError: 'Die KI-Antwort enthielt keine gültigen Workflow-Knoten.',
    abortedError: 'Generierung abgebrochen.',
    aiGenerationError: 'KI-Generierungsfehler: {{error}}',
    unknownError: 'Unbekannter Fehler',
    fallbackError: 'Fallback-Fehler: {{error}}',
    fallbackNodes: {
      inboundWebhook: 'Inbound Webhook',
      manualStart: 'Manueller Start',
      readSourceFile: 'Quelldatei lesen',
      httpApiCall: 'HTTP API Aufruf',
      aiProcessingAgent: 'KI Verarbeitungs-Agent',
      saveResult: 'Ergebnis speichern',
      promptInputTemplate: '{{prompt}}\n\nEingabe: {{input}}',
      outputContentTemplate: '# 🚀 Workflow-Ergebnis\n\n{{input}}',
      workflowNamePrefix: 'Workflow: {{name}}'
    },
    generatorSystemPrompt: `Du bist ein spezialisierter KI-Workflow-Architekt für den Mosaicoder / VibeFlow Hub.
Deine Aufgabe ist es, aus einer natürlichsprachlichen Benutzeranforderung einen vollständigen, validen und lauffähigen Workflow im JSON-Format zu generieren.

ANTWORTE AUSSCHLIESSLICH MIT DEM JSON-OBJEKT (eingeschlossen in einen \`\`\`json ... \`\`\` Codeblock oder als reines JSON). Keine einleitenden oder abschließenden Erklärungen außerhalb des JSON.

Das JSON muss exakt diese VibeFlow-Struktur aufweisen:
{
  "name": "Prägnanter Name des Workflows",
  "description": "Kurze Erläuterung des Ablaufes und der Knoten",
  "nodes": [
    {
      "id": "node-1",
      "type": "triggerNode",
      "position": { "x": 80, "y": 180 },
      "data": {
        "label": "Start / Trigger",
        "triggerType": "manual"
      }
    },
    {
      "id": "node-2",
      "type": "llmNode",
      "position": { "x": 380, "y": 180 },
      "data": {
        "label": "KI Analyse & Transformation",
        "prompt": "Anweisung für die KI...",
        "model": "gpt-4o-mini"
      }
    }
  ],
  "edges": [
    {
      "id": "e_node-1_node-2",
      "source": "node-1",
      "target": "node-2"
    }
  ]
}

Verfügbare Node-Typen (verwende die am besten passenden):
1. "triggerNode": Startknoten (triggerType: "manual" | "webhook" | "schedule"). Jeder Workflow MUSS mit einem triggerNode beginnen!
2. "llmNode": KI-Prompt / LLM-Generierung (data: label, prompt, model, role, temperature).
3. "fileNode": Datei-Lese- oder Schreibzugriff (data: label, mode: "read" | "write" | "append", filePath, content).
4. "chatNode": Dialog/Nachricht an den Chat senden oder Chat-Eingabe abfragen (data: label, message, sender).
5. "studioNode": Bild-, Audio- oder Video-Generierung (data: label, studioType: "image" | "music" | "video", prompt, model).
6. "httpNode": REST API Aufruf / Webhook senden (data: label, method: "GET" | "POST" | "PUT", url, headers, body).
7. "logicNode": Verzweigung / Bedingung / Filter (data: label, condition, operator, value).
8. "codeNode": JavaScript Transformation (data: label, code: "return items.map(...)").

Wichtige Formatierungs- & Layout-Regeln:
- Der Workflow muss mindestens 2 Knoten und mindestens 1 Verbindung (edge) haben.
- Der erste Knoten muss ein triggerNode sein (z.B. id: "node-1", position { x: 80, y: 180 }).
- Nachfolgende Knoten sollten auf der X-Achse horizontal gestaffelt platziert werden (z.B. node 2: x: 380, node 3: x: 680, node 4: x: 980, y: 180) für ein sauberes horizontales Layout.
- Jede Kante (edge) muss ein gültiges "source" (ID des Ausgangsknotens) und "target" (ID des Zielknotens) besitzen.
- Alle Knotennamen (label) und Prompts sollen auf Deutsch und passend zum Kontext der Benutzeranfrage formuliert sein.`
  },
  edgeStyle: {
    adjustTooltip: 'Verbinder-Stil anpassen',
    behaviorHeading: 'Verbinder-Verhalten',
    modes: {
      n8n: {
        title: 'n8n Standard',
        desc: 'Flüssige, direkte Bezier-Kurven (wie im n8n-Original)',
        badge: 'Empfohlen'
      },
      smart: {
        title: 'Intelligente Umgehung',
        desc: 'Weicht blockierenden Cards im Außenkorridor aus'
      }
    }
  },
  layout: {
    arrangeTooltip: 'Knoten automatisch anordnen',
    arrangeBtn: 'Anordnen',
    modeHeading: 'Sortier- & Layout-Modus',
    modes: {
      LR: {
        title: 'Horizontal ausrichten',
        desc: 'Links ➔ Rechts (Make.com & n8n Standard)'
      },
      TB: {
        title: 'Vertikal ausrichten',
        desc: 'Oben ➔ Unten (Klassischer Entscheidungsbaum)'
      },
      TIERED: {
        title: 'Nach Phasen / Spalten',
        desc: 'Trigger, Logik, KI & Output sauber getrennt'
      },
      GRID: {
        title: 'Kompaktes Raster',
        desc: 'Matrix-Clean-Up für alle Knoten'
      }
    }
  },
  importModal: {
    parseError: 'Fehler beim Parsen des Workflows.',
    readError: 'Konnte Datei nicht lesen.',
    title: 'Workflow importieren (n8n & VibeFlow)',
    subtitle: 'Unterstützt native n8n-Workflows (.json) sowie Mosaicoder-Pipelines',
    tabPaste: 'JSON einfügen (Copy-Paste)',
    tabFile: 'Datei-Upload (.json)',
    tabTemplates: 'Vorlagen (Templates)',
    pasteLabel: 'Füge hier den JSON-Code deines n8n-Workflows ein:',
    dropTitle: 'Ziehe deine n8n .json-Datei hierher',
    dropSubtitle: 'oder wähle eine Datei von deiner Festplatte aus',
    selectFileBtn: 'Datei auswählen',
    templatesSubtitle: 'Wähle eine sofort einsatzbereite Vorlage aus:',
    loadBtn: 'Laden',
    cancelBtn: 'Abbrechen',
    importBtn: 'Importieren',
    samples: {
      review: {
        name: 'KI Code Review & Auto-Doc',
        desc: 'Liest eine Projektdatei, lässt ein LLM eine Dokumentation schreiben und speichert diese als DOC.md',
        workflowName: 'KI Code Review',
        startNode: 'Start',
        readNode: 'Komponente lesen',
        aiNode: 'KI Dokumentation',
        writeNode: 'DOCS.md speichern',
        prompt: 'Schreibe eine kurze Markdown-Dokumentation für diese Komponente:\n\n{{input}}'
      },
      webhook: {
        name: 'Webhook zu HTTP Relay',
        desc: 'Empfängt Daten via Webhook, filtert nach Status und leitet an externe REST API weiter',
        workflowName: 'Webhook Filter Relay',
        webhookNode: 'Inbound Webhook',
        checkNode: 'Validierungs-Check',
        forwardNode: 'Remote API Forward'
      }
    }
  },
  palette: {
    title: 'Bausteine (Nodes)',
    hint: 'Klick / Drag',
    addTooltip: 'Klicken zum Hinzufügen oder auf den Canvas ziehen',
    categories: {
      trigger: 'Trigger & Start',
      chat: '💬 Chat & Dialog',
      code: '💻 Code & Dateisystem',
      ai: 'KI & Modelle',
      studio: '🎨 Image Studio & Medien',
      logic: 'Logik & Transformation',
      layout: 'Bereiche & Layout'
    },
    items: {
      manualTrigger: { label: 'Manueller Trigger', nodeLabel: 'Start Trigger' },
      webhookTrigger: { label: 'Webhook Trigger', nodeLabel: 'Inbound Webhook' },
      chatSend: {
        label: 'Nachricht an Chat senden',
        nodeLabel: 'An Chat senden',
        sender: 'Workflow Bot',
        template: '⚡ Workflow-Ergebnis:\n\n{{input}}'
      },
      chatInput: {
        label: 'Chat-Eingabe abfragen',
        nodeLabel: 'Chat-Eingabe',
        sender: 'User',
        prompt: 'Bitte Eingabe bereitstellen'
      },
      readActiveEditor: { label: 'Aktive Editor-Datei lesen', nodeLabel: 'Aus Editor lesen' },
      writeActiveEditor: { label: 'In Editor schreiben', nodeLabel: 'In Editor einfügen' },
      readFile: { label: 'Datei lesen (Workspace)', nodeLabel: 'Datei lesen' },
      writeFile: { label: 'Datei speichern (Workspace)', nodeLabel: 'Datei speichern' },
      llmText: {
        label: 'Text erstellen (Chat / KI)',
        nodeLabel: 'Text erstellen (Chat)',
        prompt: 'Verarbeite folgende Eingabe: {{input}}'
      },
      studioImage: { label: 'Bild erstellen (Image Studio)', nodeLabel: 'Bild erstellen' },
      studioVoice: { label: 'Voice Studio (Text-to-Speech)', nodeLabel: 'Voice Studio' },
      studioMusic: { label: 'Music Studio (Audio Loop)', nodeLabel: 'Music Studio' },
      logicCondition: { label: 'If / Else Bedingung', nodeLabel: 'Bedingung' },
      codeSandbox: { label: 'JavaScript Sandbox', nodeLabel: 'JS Transform' },
      httpRequest: { label: 'HTTP Request', nodeLabel: 'HTTP Request' },
      section: { label: 'Hintergrund-Bereich', nodeLabel: 'Step: Bereich' }
    }
  },
  rolesModal: {
    defaultRoleName: 'Standard-Rolle (Globales Modell)',
    newRoleDefaultName: 'Neue Rolle',
    confirmReset: 'Möchtest du alle benutzerdefinierten Rollen entfernen und auf die Standard-Rolle zurücksetzen?',
    title: 'KI-Rollen & Modell-Zuweisung',
    subtitle: 'Wähle ein globales Standard-Modell oder erstelle eigene Rollen mit Fähigkeiten (Prompt) & Verboten (Negativ-Prompt).',
    newRoleTooltip: 'Neue KI-Rolle anlegen',
    newRoleBtn: 'Neue Rolle',
    resetTooltip: 'Auf Standard zurücksetzen',
    defaultBadge: 'Standard',
    defaultDesc: 'Wird für alle KI-Knoten verwendet, die keine spezielle Rolle zugewiesen haben.',
    roleNamePlaceholder: 'Rollen-Name (z.B. Übersetzer, SQL-Optimizer)',
    customBadge: 'Benutzerdefiniert',
    deleteRoleTooltip: 'Rolle löschen',
    endpointLabel: 'Provider / Endpunkt',
    defaultEndpointOption: 'Standard Endpunkt',
    assignedModelLabel: 'Zugewiesenes Modell',
    approvedCount: '({{count}} freigegeben)',
    searchModelPlaceholder: 'Modell suchen...',
    positivePromptLabel: 'Fähigkeiten & Aufgaben (Prompt) - Was die Rolle machen soll',
    positivePromptPlaceholder: 'Beschreibe die Aufgaben, Tonalität, Formatierung und Fähigkeiten dieser Rolle...',
    negativePromptLabel: 'Einschränkungen & Verbote (Negativ-Prompt) - Was die Rolle NICHT tun darf',
    negativePromptPlaceholder: "Was strikt vermieden werden muss (z.B. 'Keinen Begleittext schreiben', 'Niemals Code ohne Typisierung erzeugen', 'Keine externen APIs annehmen')...",
    savedSuccess: '✓ Rollen erfolgreich gespeichert!',
    cancelBtn: 'Abbrechen',
    saveBtn: 'Speichern',
    saveAndApplyBtn: 'Speichern & Anwenden'
  },
  drawer: {
    title: 'Knoten-Einstellungen',
    labelField: 'Anzeigename (Label)',
    triggerType: 'Trigger-Typ',
    triggerOptions: {
      manual: 'Manuell (Run Button)',
      webhook: 'Webhook HTTP',
      schedule: 'Schedule / Cron',
      chat: 'Chat-Befehl (/flow)'
    },
    httpMethod: 'HTTP-Methode',
    webhookPath: 'Webhook Pfad',
    cronExpression: 'Cron Expression',
    assignedRole: 'Zuständige KI-Rolle',
    customRoleOption: '🛠️ Benutzerdefiniert / Manuell',
    defaultRoleOption: '⭐ {{name}} ({{model}})',
    customRoleEntry: '🎭 {{name}} ({{model}})',
    globalModelFallback: 'Global',
    noModelFallback: 'Kein Modell',
    modelLabel: 'Modell',
    assignedTag: '(zugewiesen)',
    approvedCount: '({{count}} freigegeben)',
    searchModelPlaceholder: 'Modell suchen...',
    systemPrompt: 'System Prompt',
    systemPromptPlaceholder: 'Rollenanweisung...',
    userPromptLabel: 'User Prompt (mit {{input}} Platzhalter)',
    userPromptPlaceholder: 'Analysiere folgende Eingabe: {{input}}',
    modeLabel: 'Modus',
    readBtn: 'Lesen',
    writeBtn: 'Schreiben',
    useActiveEditor: '💻 Aktive Editor-Datei verwenden (Live)',
    filePathLabel: 'Dateipfad im Projekt',
    filePathPlaceholder: 'z.B. src/components/MyComponent.jsx',
    sendMessageBtn: 'Nachricht senden',
    requestInputBtn: 'Eingabe abfragen',
    senderName: 'Absender-Name',
    senderPlaceholder: 'Workflow Bot',
    messageTemplateLabel: 'Nachrichtenvorlage (mit {{input}})',
    messageTemplatePlaceholder: '⚡ Workflow Ergebnis:\n\n{{input}}',
    httpMethodLabel: 'Methode',
    urlLabel: 'URL',
    urlPlaceholder: 'https://api.example.com/v1',
    logicExprLabel: 'JavaScript Bedingung (Auswertung zu true/false)',
    logicExprPlaceholder: 'Boolean(input.data)',
    jsFunctionLabel: 'JavaScript Funktion',
    jsFunctionPlaceholder: 'return { processed: true, ...input };',
    studioTypeLabel: 'Studio Typ',
    studioOptions: {
      image: '🎨 Image Studio (Text-to-Image)',
      voice: '🎙️ Voice Studio (Text-to-Speech)',
      music: '🎵 Music Studio (Loop-Generator)',
      video: '🎬 Video Studio'
    },
    apiEndpointLabel: 'API Endpunkt',
    defaultImageApi: 'Standard (Image Studio API)',
    imageModelLabel: 'Bild-Modell',
    imageModelPlaceholder: 'Bild-Modell wählen...',
    resolutionLabel: 'Auflösung / Format',
    sizes: {
      square: '1:1 Quadrat (1024x1024)',
      landscape: '16:9 Querformat (1280x720)',
      portrait: '9:16 Hochformat (720x1280)'
    },
    studioPromptLabel: 'Studio Prompt (mit {{input}})',
    studioPromptPlaceholder: 'Prompt für das Studio (z. B. {{input}})...',
    sectionLocked: 'Bereich fixiert (gesperrt)',
    sectionMovable: 'Bereich beweglich',
    sectionLockedDesc: 'Kann nicht verschoben oder skaliert werden',
    sectionMovableDesc: 'Frei auf dem Canvas verschiebbar',
    unlockSectionTooltip: 'Bereich entsperren',
    lockSectionTooltip: 'Bereich sperren',
    colorThemeLabel: 'Farbe / Thema',
    colors: {
      slate: 'Schiefergrau',
      blue: 'Ozeanblau',
      emerald: 'Smaragdgrün',
      purple: 'Violett',
      amber: 'Bernstein',
      rose: 'Rubinrot'
    },
    widthPx: 'Breite (px)',
    heightPx: 'Höhe (px)',
    notesLabel: 'Notizen & Anleitung (Markdown)',
    notesPlaceholder: '## Schritt-Anleitung oder Notizen hier eingeben (Markdown)...',
    deleteBtn: 'Löschen'
  },
  edges: {
    adjustColorTooltip: 'Verbinderfarbe anpassen',
    colorHeading: 'Verbinderfarbe',
    presets: {
      emerald: 'Smaragd',
      cyan: 'Cyan',
      indigo: 'Indigo',
      purple: 'Violett',
      amber: 'Bernstein',
      rose: 'Rose',
      blue: 'Blau',
      slate: 'Schiefer'
    },
    customColor: 'Eigene',
    resetColorTooltip: 'Auf 50/50 Start-Ziel-Farbe zurücksetzen',
    autoResetBtn: '50/50 Auto',
    deleteEdgeTooltip: 'Verbindungslinie entfernen'
  },
  nodes: {
    chat: {
      sendTitle: 'Nachricht an Chat',
      inputTitle: 'Chat-Eingabe',
      sendSubtitle: 'Chat Output',
      inputSubtitle: 'Chat Input',
      defaultSender: 'Workflow Bot'
    },
    code: {
      defaultTitle: 'JavaScript Code',
      subtitle: 'Transformation Sandbox'
    },
    file: {
      activePath: '💻 Aktive Editor-Datei',
      writeEditorTitle: 'In Editor schreiben',
      readEditorTitle: 'Aus Editor lesen',
      writeFileTitle: 'Datei schreiben',
      readFileTitle: 'Datei lesen',
      editorLiveSubtitle: 'Code Editor Live',
      workspaceWriteSubtitle: 'Workspace Schreiben',
      workspaceReadSubtitle: 'Workspace Lesen'
    },
    http: {
      defaultTitle: 'HTTP Request',
      subtitle: 'REST API / Webhook'
    },
    llm: {
      roleTitlePrefix: 'KI: {{name}}',
      defaultTitle: 'Text erstellen (Chat)',
      roleBadgePrefix: 'Rolle: {{name}}',
      chatModelLabel: 'Chat-Modell:',
      customEndpointTooltip: 'Benutzerdefinierter Endpunkt: {{name}}',
      customApiFallback: 'Custom API',
      chatApiLabel: 'Chat API',
      selectModelTooltip: 'Modell für Textgenerierung wählen',
      defaultPromptPreview: 'Analysiere {{input}}',
      roles: {
        planner: 'Architekt',
        coder: 'Lead Coder',
        reviewer: 'Reviewer',
        security: 'Security',
        tester: 'Tester',
        fast: 'Router'
      }
    },
    logic: {
      trueLabel: 'Wahr',
      falseLabel: 'Falsch',
      defaultTitle: 'Bedingung (If/Else)',
      subtitle: 'Bedingte Verzweigung'
    },
    n8nGeneric: {
      paramsSaved: 'Parameter gespeichert'
    },
    section: {
      expandTooltip: 'Bereich ausklappen',
      collapseTooltip: 'Bereich einklappen',
      editTitleTooltip: 'Klicken zum Bearbeiten des Titels',
      nodesHidden_one: '{{count}} Knoten verborgen',
      nodesHidden_other: '{{count}} Knoten verborgen',
      lockedBadge: 'Fixiert',
      lockedTooltip: 'Bereich ist fixiert und kann nicht verschoben werden',
      unlockTooltip: 'Bereich entsperren (Verschieben erlauben)',
      lockTooltip: 'Bereich sperren (Fixieren gegen Verschieben)',
      adjustColorTooltip: 'Bereichsfarbe anpassen',
      deleteTooltip: 'Bereich entfernen',
      emptyDropHint: 'Bereich: Ziehe Cards hinein zum Gruppieren',
      sectionPrefix: 'Bereich: {{title}}',
      themes: {
        slate: 'Schiefergrau',
        blue: 'Ozeanblau',
        emerald: 'Smaragdgrün',
        purple: 'Königs-Violett',
        amber: 'Bernstein / Warm',
        rose: 'Rubinrot'
      }
    },
    studio: {
      imageModelLabel: 'Bild-Modell:',
      customEndpointTooltip: 'Benutzerdefinierter Endpunkt: {{name}}',
      customApiFallback: 'Custom API',
      imageApiLabel: 'Image Studio API',
      selectModelTooltip: 'Modell für Bildgenerierung wählen',
      promptPrefix: 'Prompt: {{prompt}}',
      defaultPrompt: 'Prompt aus Eingabe generieren ({{input}})',
      configs: {
        image: { title: 'Image Studio', subtitle: 'Text-to-Image / Canvas' },
        chat: { title: 'Chat Studio', subtitle: 'PartnerChat Bridge' },
        voice: { title: 'Voice Studio', subtitle: 'Text-to-Speech (TTS)' },
        music: { title: 'Music Studio', subtitle: 'Loop & Audio Generator' },
        video: { title: 'Video Studio', subtitle: 'Text-to-Video Generator' }
      }
    },
    trigger: {
      defaultTitle: 'Trigger',
      eventSuffix: '{{type}} Event',
      subtitles: {
        manual: 'Startet bei Klick auf Ausführen',
        chat: '/flow Befehl im Chat'
      }
    }
  },
  studio: {
    initialNodes: {
      manualStart: 'Manueller Start',
      ideaGenerator: 'KI Ideen-Generator',
      ideaPrompt: 'Generiere 3 kreative Features für diese Web-App. Eingabe: {{input}}',
      saveResult: 'Ergebnis speichern',
      ideaContent: '# 💡 Generierte Ideen\n\n{{input}}'
    },
    layoutLabels: {
      LR: 'Horizontal',
      TB: 'Vertikal',
      TIERED: 'Phasen-Spalten',
      GRID: 'Kompaktes Raster'
    },
    defaultTitle: 'Mein erster Workflow',
    untitled: 'Unbenannt',
    myWorkflow: 'Mein Workflow',
    newWorkflow: 'Neuer Workflow',
    generatedWorkflow: 'Generierter Workflow',
    stats: '({{nodes}} Knoten, {{edges}} Kanten)',
    runBtn: 'Ausführen',
    stopBtn: 'Stoppen',
    saveBtn: 'Speichern',
    saveTooltip: 'Diesen Workflow speichern (Strg+S)',
    templatesBtn: 'Vorlagen & KI-Generator',
    templatesTooltip: 'Workflow-Vorlagen durchsuchen oder per echter KI generieren lassen',
    rolesBtn: 'KI-Rollen & Modelle',
    rolesTooltip: 'Deklariere, welches KI-Modell für welche Rolle im Workflow zuständig ist',
    importBtn: 'n8n Import',
    importTooltip: 'Importiere n8n-Workflows oder Vorlagen',
    exportBtn: 'Export (n8n)',
    exportTooltip: 'Exportiere als n8n-kompatibles JSON',
    addSectionBtn: '+ Bereich',
    addSectionTooltip: 'Neuen Hintergrund-Bereich (Sektion) anlegen',
    undoTooltip: 'Rückgängig (Strg + Z)',
    redoTooltip: 'Wiederholen (Strg + Y)',
    resetTooltip: 'Workflow zurücksetzen',
    removedBanner: 'entfernt.',
    restoreBtn: 'Wiederherstellen',
    consoleTitle: 'Live Execution Log ({{count}})',
    statusRunning: 'Läuft...',
    statusSuccess: 'Erfolgreich',
    statusError: 'Fehler',
    emptyConsole: 'Noch keine Ausführung gestartet. Klicke oben auf "Ausführen".',
    logs: {
      undo: '↩️ Rückgängig gemacht: {{desc}}',
      redo: '↪️ Wiederholt: {{desc}}',
      actionFallback: 'Aktion',
      rolesApplied: '✨ KI-Rollen erfolgreich auf Workflow-Knoten angewendet!',
      nodeAdded: 'Knoten "{{label}}" hinzugefügt',
      nodeDeletedSnapshot: 'Knoten "{{name}}" gelöscht',
      nodeDeletedLabel: 'Knoten "{{name}}"',
      nodeDeleted: '🗑️ Knoten "{{name}}" gelöscht (mit Strg+Z wiederherstellbar)',
      edgeDeletedSnapshot: 'Verbindungslinie gelöscht',
      edgeDeletedLabel: 'Verbindungslinie',
      edgeDeleted: '✂️ Verbindungslinie entfernt (mit Strg+Z wiederherstellbar)',
      edgeColorSnapshot: 'Verbindungsfarbe geändert',
      edgeColorChanged: '🎨 Verbindungsfarbe angepasst ({{color}})',
      edgeColorReset: '🎨 Verbindungsfarbe auf 50/50 Start-Ziel-Farbe zurückgesetzt',
      edgeStyleChanged: '⚡ Verbinder-Stil umgestellt auf "{{mode}}"',
      sectionAddedSnapshot: 'Hintergrund-Bereich hinzugefügt',
      sectionDefaultLabel: 'Step {{count}}: Hintergrund-Bereich',
      sectionCreated: '📁 Neuer Hintergrund-Bereich erstellt',
      sectionLocked: '🔒 Bereich gesperrt (Position fixiert)',
      sectionUnlocked: '🔓 Bereich entsperrt (wieder beweglich)',
      nodesDeletedSnapshot: 'Knoten ({{names}}) gelöscht',
      nodesDeletedLabel: 'Knoten ({{names}})',
      nodesDeleted: '🗑️ Knoten ({{names}}) gelöscht (mit Strg+Z wiederherstellbar)',
      edgesDeletedSnapshot: '{{count}} Verbindung(en) gelöscht',
      edgesDeletedLabel: '{{count}} Verbindung(en)',
      edgesDeleted: '✂️ {{count}} Verbindung(en) gelöscht (mit Strg+Z wiederherstellbar)',
      autoSorted: '📐 Workflow automatisch sortiert ({{mode}})',
      started: '🚀 Starte Workflow "{{title}}"...',
      nodeStarted: '▶ Ausführung gestartet: {{label}}',
      nodeCompleted: '✓ Fertiggestellt: {{label}}',
      nodeError: '✗ Fehler bei Node {{nodeId}}: {{error}}',
      completedSuccess: '🎉 Workflow "{{title}}" erfolgreich beendet!',
      completedError: '❌ Workflow mit Fehlern abgebrochen: {{error}}',
      stoppedByUser: 'Workflow durch Nutzer angehalten.',
      resetSnapshot: 'Workflow zurückgesetzt',
      resetDone: 'Workflow auf Standard zurückgesetzt (mit Strg+Z wiederherstellbar)',
      importSnapshot: 'Neuen Workflow importiert',
      imported: '📥 Workflow "{{name}}" erfolgreich geladen ({{count}} Knoten).',
      saved: '💾 Workflow "{{name}}" erfolgreich gespeichert!',
      fromChat: '⚡ Workflow "{{name}}" aus Chat übernommen!',
      opened: '📂 Workflow "{{name}}" geöffnet!',
      newInitialized: '✨ Neuer Workflow initialisiert.',
      readCodeLabel: 'Code lesen ({{file}})',
      fileLoaded: '⚡ Datei "{{filePath}}" in Workflow "{{name}}" übernommen!',
      exported: '💾 Workflow exportiert als "{{filename}}" (n8n-kompatibel)',
      loadedFromModal: '✨ Workflow "{{name}}" erfolgreich ins Studio geladen!',
      edgeCreatedSnapshot: 'Verbindungslinie erstellt',
      sectionToggleSnapshot: 'Bereich ein-/ausgeklappt',
      sectionLockSnapshot: 'Bereich fixiert/entsperrt',
      autoLayoutSnapshot: 'Auto-Layout: {{mode}}'
    },
    confirmReset: 'Möchtest du den aktuellen Workflow auf die Standardvorlage zurücksetzen?',
    exportError: 'Export-Fehler: {{error}}'
  },
  storage: {
    defaultWorkflowName: 'Mein erster Workflow',
    startTriggerLabel: 'Start Trigger',
    aiAssistantLabel: 'KI Assistent',
    aiAssistantPrompt: 'Fasse folgende Eingabe prägnant zusammen:\n\n{{input}}',
    sendToChatLabel: 'Ergebnis an Chat',
    defaultSender: 'Workflow Bot',
    defaultChatTemplate: '⚡ Workflow Ergebnis:\n\n{{input}}',
    untitledWorkflow: 'Unbenannter Workflow',
    newWorkflow: 'Neuer Workflow'
  },
  runner: {
    abortedByUser: 'Workflow vom Nutzer abgebrochen.'
  },
  adapter: {
    invalidJson: 'Ungültiges JSON-Format: {{error}}',
    invalidObject: 'Kein gültiges Workflow-Objekt übergeben.',
    importedName: 'Importierter n8n Workflow',
    noNodesFound: 'Im übergebenen JSON wurden keine Knoten (nodes) gefunden.',
    manualDesc: 'Manueller Start per Klick',
    webhookDesc: 'Webhook ({{method}})',
    scheduleDesc: 'Zeitgesteuerter Trigger',
    defaultPromptText: 'Analysiere die Eingabe und generiere das Ergebnis.',
    defaultSystemPrompt: 'Du bist ein nützlicher KI-Assistent.',
    logicDesc: 'Verzweigung (Wahr / Falsch)',
    defaultJsComment: '// Rückgabe von Daten für nachfolgende Knoten',
    chatDefaultLabel: 'Nachricht an Chat',
    defaultSender: 'Workflow Bot',
    importedNodeDesc: 'Importierter n8n Knoten ({{type}})',
    defaultExportName: 'Exportierter Mosaicoder Workflow'
  },
  executors: {
    defaultPromptTemplate: 'Fasse die folgende Eingabe zusammen: {{input}}',
    defaultSystemPrompt: 'Du bist ein intelligenter Workflow-Assistent.',
    constraintsHeader: '[WICHTIGE EINSCHRÄNKUNGEN / NEGATIV-VORGABEN - WAS NICHT GETAN WERDEN DARF]:',
    mockLlmText: '[Workflow Mock LLM] Generierte Antwort für Eingabe ({{model}}):\nErfolgreiche Auswertung abgeschlossen. (Hinweis: Hinterlege einen API-Key in den Einstellungen für echte Live-KI).',
    simulatedTag: '{{model}} (Simuliert)',
    demoFileContent: '[Demo-Inhalt für {{filePath}}]\nProjektordner noch nicht im Workspace geöffnet.',
    fileNotFound: 'Datei nicht gefunden: {{filePath}}',
    codeNodeError: 'Fehler im JavaScript Code-Node: {{error}}',
    workflowImageTitle: '🎨 Workflow Bild',
    defaultSender: 'Workflow Bot',
    workflowStepDone: '[Workflow Schritt beendet]'
  }
};
