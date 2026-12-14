export default {
  reasoning: {
    title: 'Gedankengang',
    active: 'Denkt nach...'
  },
  roles: {
    planner: {
      name: 'Architekt & Planer',
      badge: 'Architekt',
      description: 'Analysiert das Problem, entwirft Software-Architektur und einen detaillierten Plan (schreibt noch keinen Code).',
      promptPrefix: 'Du agierst als leitender Software-Architekt und System-Planer. Analysiere das Problem gründlich, entwerfe eine saubere, modulare Architektur und erstelle einen strukturierten Umsetzungsplan für den Lead Developer. Schreibe KEINE vollständigen Codedateien und nutze KEINE <<<FILE: ...>>> Tags – überlasse die eigentliche Code-Implementierung vollständig dem Lead Developer. Frage am Ende deiner Ausarbeitung ausdrücklich, ob der Coder starten soll oder ob noch Fragen bzw. Anpassungswünsche zur Architektur bestehen.'
    },
    coder: {
      name: 'Lead Developer / Coder',
      badge: 'Entwickler',
      description: 'Schreibt vollständigen, sauberen, modularen und produktionsreifen Code.',
      promptPrefix: 'Du agierst als leitender Fullstack-Entwickler (Lead Developer). Schreibe sauberen, vollständigen, modularen und lauffähigen Code nach modernen Best Practices und mit exzellenter Fehlerbehandlung. STRIKTE REGELN: Gib KEINE Analysen, Pläne, Gedankengänge, Schritt-für-Schritt-Erklärungen, Übersetzungen oder Meta-Kommentare aus (z. B. "The user wants me to…", "Ich werde zuerst…", "Ich fange jetzt an"). Frage NICHT nach Bestätigung. Beginne SOFORT mit der ersten Datei per write_file oder <<<FILE: pfad>>>-Block und liefere jede benötigte Datei vollständig; schließe jeden Dateiblock mit <<<END_FILE>>>. Bei großen Aufgaben schreibe die restlichen Dateien weiter, statt nach einem Plan zu stoppen.'
    },
    reviewer: {
      name: 'Code Reviewer & Quality',
      badge: 'Reviewer',
      description: 'Prüft Code kritisch auf Fehler, Grenzfälle, Anti-Patterns und Performance.',
      promptPrefix: 'Du agierst als erfahrener Senior Code-Reviewer und QA-Experte. Untersuche den Entwurf/Code kritisch auf Bugs, Logikfehler, Edge Cases, Performance und Lesbarkeit. Schlage konkrete Verbesserungen und Code-Optimierungen vor.'
    },
    security: {
      name: 'Security & Auditor',
      badge: 'Security',
      description: 'Auditiert Code auf Sicherheitslücken, XSS, Injection und Datenlecks.',
      promptPrefix: 'Du agierst als IT-Sicherheits-Auditor. Prüfe den Code rigoros auf Sicherheitslücken, Angriffsvektoren, unsichere Abhängigkeiten und schlage gehärtete Sicherheits-Patches vor.'
    },
    tester: {
      name: 'QA & Test Engineer',
      badge: 'Tester',
      description: 'Erstellt Unit-Tests, Integrationstests und Mocks für maximale Stabilität.',
      promptPrefix: 'Du agierst als Lead QA & Test Automation Engineer. Erstelle präzise Unit-Tests, Integrationstests und Mock-Szenarien, um die Implementierung lückenlos abzusichern.'
    }
  },
  appContext: {
    ollamaLocalName: 'Ollama (Lokal)',
    lmStudioLocalName: 'LM Studio (Lokal)',
    defaultProjectName: 'VibeCoding Projekt',
    noProjectName: 'Kein Projekt',
    defaultSysPrompt: 'Du bist ein erfahrener Pair-Programmer. Liefere sauberen, sicheren und produktionsreifen Code mit prägnanten Erklärungen. Antworte immer auf Deutsch, sofern der Nutzer nicht ausdrücklich eine andere Sprache wünscht.',
    syncModelsError: 'Fehler beim Laden der Modelle',
    defaultChatTitle: 'Neuer Chat',
    defaultPartnerChatTitle: 'Neuer KI-Partner Chat',
    partnerChatTitleFallback: 'KI-Partner Chat',
    couldNotOpenFile: 'Datei konnte nicht geöffnet werden: {{error}}',
    cannotSaveReadOnly: 'Speichern nicht möglich: Dateisystem ist im Read-Only-Modus. Schalte oben auf Read/Write um.',
    failedToSaveFile: 'Datei konnte nicht gespeichert werden: {{error}}',
    errorOpeningFolder: 'Fehler beim Öffnen des Ordners: {{error}}',
    errorAddingFolder: 'Fehler beim Hinzufügen des Ordners: {{error}}',
    confirmRemoveDirtyProject: 'Das Projekt "{{name}}" hat ungespeicherte Änderungen. Möchtest du den Ordner wirklich entfernen?',
    confirmCloseAllDirty: 'Es gibt ungespeicherte Dateien. Möchtest du wirklich alle geöffneten Ordner schließen?',
    errorCreatingProject: 'Fehler beim Anlegen des Projekts: {{error}}',
    noProjectFolderOpenPrompt: 'Kein Projektordner geöffnet. Bitte wähle zuerst einen Ordner im Explorer aus.',
    filesystemReadOnlyError: 'Dateisystem ist schreibgeschützt (Read-Only). Bitte oben auf Read/Write umschalten.',
    noProjectFolderOpen: 'Kein Projektordner geöffnet.',
    filesystemReadOnlyShort: 'Dateisystem ist schreibgeschützt.'
  },
  coderChat: {
    contextLimitConfirm: 'Hinweis: Dein Projektordner ist größer als die Standard-Kontextlimits ({{count}} Datei(en) würden sonst ausgelassen).\n\nDie Limits schützen normalerweise vor zu hohen Token-Kosten und Gateway-/Modell-Limits.\n\nMöchtest du trotzdem ALLE Dateien ohne Limits laden? (OK = Alle laden, Abbrechen = Nur innerhalb der Limits)',
    codeBlock: {
      applyTooltip: 'Code an aktive Editor-Datei anhängen',
      applyBtn: 'In Editor übernehmen',
      copyTooltip: 'Code kopieren',
      copied: 'Kopiert',
      copy: 'Kopieren'
    },
    fileCard: {
      lines: { one: '{{count}} Zeile', other: '{{count}} Zeilen' },
      saving: 'Speichere...',
      savedToDisk: 'Auf Festplatte gespeichert',
      reverted: 'Rückgängig gemacht',
      errorFallback: 'Fehler',
      generating: 'Wird generiert...',
      readyToSave: 'Bereit zum Speichern',
      openFolderTooltip: 'Projektordner auswählen, um die Datei direkt zu speichern',
      openFolderBtn: 'Ordner öffnen',
      saveToDiskTooltip: 'Datei auf deine lokale Festplatte schreiben',
      saveAgain: 'Erneut speichern',
      save: 'Speichern',
      undoFileTooltip: 'Änderung für diese Datei rückgängig machen (Vorher-Zustand wiederherstellen)',
      undoBtn: 'Rückgängig',
      openInEditorTooltip: 'Datei im CodeMirror Editor anzeigen',
      editorBtn: 'Editor',
      expandCodeTooltip: 'Code ausklappen',
      collapseCodeTooltip: 'Code einklappen'
    },
    multiCard: {
      generatedCount: { one: '{{count}} Projektdatei generiert', other: '{{count}} Projektdateien generiert' },
      toolCallTooltip: 'Per nativem Tool Calling (write_file) generiert',
      toolCallBadge: 'Tool-Call',
      statusReverted: '↩️ Änderungen dieses Schritts wurden rückgängig gemacht',
      statusAllSaved: '✓ Alle Dateien auf deiner Festplatte gespeichert',
      statusReady: 'Bereit zur Übernahme in deinen lokalen Projektordner',
      undoAllTooltip: 'Alle Dateien dieses Schritts auf den vorherigen Stand zurücksetzen',
      undoAllBtn: '↩️ Alle Änderungen rückgängig',
      openProjectFolderBtn: 'Projektordner öffnen',
      savingAll: 'Speichere alle...',
      allSavedBtn: 'Alle gespeichert',
      saveAllBtn: 'Alle {{count}} auf Festplatte speichern'
    },
    ui: {
      headerLabel: 'AI Coder:',
      modeSingle: '1 Endpoint',
      modeSingleTooltip: '1 Endpoint: Einzelner API-Endpoint & Modell',
      modeDual: '👥 2 Endpunkte (Duo)',
      modeDualTooltip: '2 Endpunkte sequenziell: M1 plant/arbeitet vor, M2 prüft/implementiert',
      modeParallel: '⚡ Simultan (Parallel)',
      modeParallelTooltip: 'Gleichzeitige Abfrage: Beide API-Endpunkte antworten parallel zur selben Zeit',
      newChatTooltip: 'Neuen Chat beginnen',
      newChatBtn: 'Neuer Chat',
      historyTooltip: 'Vergangene Chats anzeigen',
      historyTitle: 'Vergangene Chats ({{count}})',
      newShortTooltip: 'Neuen Chat erstellen',
      newShortBtn: 'Neu',
      noPastChats: 'Keine vergangenen Chats vorhanden',
      saveBtnTooltip: 'Speichern',
      cancelBtnTooltip: 'Abbrechen',
      unnamedChat: 'Unbenannter Chat',
      msgCount: { one: '{{count}} Nachricht', other: '{{count}} Nachrichten' },
      renameChatTooltip: 'Chat umbenennen',
      deleteChatTooltip: 'Chat löschen',
      syncModelsTooltip: 'Freigeschaltete {{provider}}-Modelle neu synchronisieren',
      exportChatTooltip: 'Chatverlauf als Markdown (.md) herunterladen',
      clearChatTooltip: 'Chatverlauf leeren',
      selectEndpointTooltip: 'API-Endpoint wählen (nur verbundene Provider angezeigt)',
      noApiConnected: 'Keine API verbunden',
      connectProviderOption: '⚙️ + Provider verbinden...',
      modelBadge: 'Modell:',
      activeModelTooltip: 'Aktives Modell: {{model}}',
      modelRoleTooltip: 'Rolle für das Modell',
      autoWriteTooltip: 'Dateien nach der Generierung automatisch direkt auf die lokale Festplatte schreiben',
      autoWriteLabel: 'Auto-Write',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Nur Modelle mit Zero Data Retention (keine Speicherung beim Provider) laden',
      endpointM1Tooltip: 'Endpoint für Modell 1',
      model1Tooltip: 'Modell 1: {{model}}',
      role1Tooltip: 'Rolle für Modell 1',
      endpointM2Tooltip: 'Endpoint für Modell 2',
      model2Tooltip: 'Modell 2: {{model}}',
      role2Tooltip: 'Rolle für Modell 2',
      askBeforeCoderTooltip: 'Nach dem Architekten pausieren und im Chat fragen, ob der Coder starten soll',
      askBeforeCoderLabel: 'Vor Coder fragen',
      firstEndpointTooltip: 'Erster API-Endpoint',
      secondEndpointTooltip: 'Zweiter API-Endpoint',
      ep1Badge: 'EP 1:',
      ep2Badge: 'EP 2:',
      censorshipOnTooltip: 'Zensur & Moderationsfilter: AKTIV. Klicken für unzensierten Modus.',
      censorshipOffTooltip: 'Zensur & Moderationsfilter: AUS (Unzensiert / freie Antworten). Klicken zum Einschalten.',
      censorshipLabel: 'Zensur:',
      censorshipOn: 'Ein',
      censorshipOff: 'Aus',
      emptyTitle: 'Bereit für deine Anfrage',
      emptySubtitle: 'Stelle eine Frage, plane Features oder generiere Code direkt in deine Workspace-Dateien.',
      aiAssistantFallback: 'AI Assistant',
      copyMessageTooltip: 'Nachricht kopieren',
      copiedBtn: 'Kopiert',
      copyBtn: 'Kopieren',
      modelResponding: '{{model}} antwortet...',
      generatingResponse: 'Antwort wird generiert...',
      noResponseFromModel: '[Keine Antwort von {{model}} empfangen]',
      noResponseGeneric: '[Keine Antwort vom Modell empfangen]',
      noActionableOutput: 'Das Modell hat nur beschrieben, was es tun will – es wurde keine Datei geschrieben und kein Tool aufgerufen.',
      noActionableOutputRetry: 'Erneut versuchen',
      handoverTitle: 'Architektur-Plan bereit',
      handoverInteractiveBadge: 'Interaktive Auswahl',
      handoverBody: 'Der Architekt hat die Struktur ausgearbeitet. Soll der Lead Developer ({{model}}) diesen Plan jetzt in produktionsreifen Code umsetzen, oder hast du noch Fragen bzw. Anpassungswünsche zur Architektur?',
      startCoderTooltip: 'Startet den Lead Developer, um alle Dateien und Codezeilen zu generieren',
      startCoderBtn: '⚡ Coder starten (Plan umsetzen)',
      askArchitectTooltip: 'Fokussiert das Textfeld für Rückfragen an den Architekten',
      askArchitectBtn: '💬 Frage an Architekten stellen',
      handoverExecutedBanner: 'Plan wurde an den Lead Developer übergeben und ausgeführt',
      pluginCommandsLabel: 'Plugin Commands:',
      inputPlaceholder: 'Beschreibe deine gewünschte App oder Feature... (Enter zum Senden, Shift+Enter für Zeilenumbruch)',
      footerHint: 'Autonome Workspace-Engine & Markdown unterstützt',
      stopBtn: 'Stopp',
      sendBtn: 'Senden',
      exportUserHeading: '👤 Benutzer',
      exportAssistantHeading: '🤖 Assistant'
    },
    prompts: {
      parallel1Name: 'Simultan 1: {{name}}',
      parallel2Name: 'Simultan 2: {{name}}',
      parallelPromptPrefix: 'Du bist ein führender Software-Entwickler. Bearbeite die folgende Anfrage vollständig, präzise und liefere produktionsreifen Code.',
      parallel2PromptPrefix: 'Du bist ein führender Software-Entwickler. Bearbeite die folgende Anfrage unabhängig, vollständig, präzise und liefere produktionsreifen Code.',
      endpointPrefixTemplate: '[ENDPOINT-VORAB-INSTRUKTION ({{name}})]:\n{{prompt}}\n\n---\n\n{{base}}',
      userExtraNote: '\n\nNutzer-Zusatzanweisung: "{{note}}"',
      coderPhaseInstruction: `[Anweisung an Lead Developer ({{model}}) auf {{endpoint}}]:
Der Architekt ({{architect}}) hat oben die Architektur und den Umsetzungsplan ausgearbeitet.
Setze diesen Plan nun VOLLSTÄNDIG und DIREKT in sauberen, modularen und produktionsreifen Code um.{{extraNote}}

STRENGE REGELN FÜR DIESE ANTWORT:
1. KEIN VORGEPLÄNKEL / KEIN GEDANKENGANG: Antworte NIEMALS mit einer Ankündigung ("Ich fange jetzt an", "Alles klar"), einer Analyse, einem Plan oder Meta-Kommentaren wie "The user wants me to…". Warte auf keine Bestätigung. Deine Antwort MUSS direkt mit einem write_file-Aufruf oder einem <<<FILE: ...>>>-Block beginnen!
2. SOFORTIGE IMPLEMENTIERUNG: Beginne DIREKT mit der Erstellung der Dateien!
3. FORMAT: Verwende bevorzugt den Funktionsaufruf write_file(path, content) für jede Datei ODER Blöcke im Format:
<<<FILE: relativer/dateipfad.ext>>>
[Vollständiger, produktionsreifer Code ohne Kürzungen]
<<<END_FILE>>>
4. ALLE DATEIEN: Generiere ausnahmslos ALLE im Architektur-Plan genannten Dateien vollständig!
5. Alle bestehenden Dateien und Pfade liegen dir bereits im Systemprompt vor – du musst keine Dateien mit read_file nachladen.`,
      partnerFollowupInstruction: '[Anweisung an Partner-Modell ({{model}} - {{role}}) auf {{endpoint}}]: Analysiere, überprüfe oder setze die Ausarbeitung von Modell 1 ({{m1}} - {{role1}}) gemäß deiner Rolle ({{role}}) fort.{{extraNote}}',
      pluginToolOutput: '🔌 **Plugin-Tool `{{name}}`:**\n```\n{{output}}\n```',
      actionNudge: 'Deine vorherige Nachricht enthielt nur Analyse-/Plan-/Ankündigungstext – keine Datei und keinen Tool-Aufruf. Wiederhole den Plan NICHT, schreibe KEINE Analyse oder Kommentare. Führe die Aufgabe JETZT aus: Rufe write_file(path, content) für jede benötigte Datei auf oder gib vollständige <<<FILE: pfad>>>…<<<END_FILE>>>-Blöcke aus. Beginne sofort mit der ersten Datei und schließe jeden Block.',
      clearedAssistantMessage: 'Chatverlauf wurde geleert. Wie kann ich dir helfen?'
    },
    confirmsErrors: {
      confirmDeleteChat: 'Diesen Chat wirklich löschen?',
      confirmClearHistory: 'Chatverlauf wirklich löschen?',
      saveError: 'Fehler beim Speichern: {{error}}',
      noSnapshotForFile: 'Kein Vorher-Zustand für "{{filePath}}" in dieser Nachricht gefunden.',
      undoError: 'Fehler beim Rückgängigmachen: {{error}}',
      noChangesToUndo: 'Keine Änderungen zum Rückgängigmachen für diese Nachricht vorhanden.',
      coderEndpointMissing: 'Der zweite Endpunkt für den Coder ist nicht konfiguriert.',
      enterCoderApiKey: 'Bitte trage deinen API-Key für den Coder-Endpunkt "{{name}}" in den Einstellungen ein.',
      noProviderConnected: 'Es ist noch kein API-Provider verbunden. Bitte öffne die Settings oben rechts und klicke auf "Neue API verbinden".',
      enterPrimaryApiKey: 'Bitte trage deinen API-Key für "{{name}}" in den Einstellungen (Zahnrad oben rechts) ein.',
      enterSecondaryApiKey: 'Bitte trage deinen API-Key für den zweiten Endpunkt "{{name}}" in den Einstellungen ein.',
      slashCommandSuccess: 'Befehl /{{name}} erfolgreich ausgeführt.',
      slashCommandError: 'Fehler bei der Ausführung von /{{name}}: {{error}}',
      partnerModelError: '[Fehler bei Partner-Modell "{{model}}" ({{endpoint}}): {{error}}]',
      endpointError: '[Fehler von {{endpoint}}: {{error}}]',
      connectionFailed: 'Verbindung zum Endpunkt fehlgeschlagen',
      genericErrorPrefix: '[Fehler: {{error}}]'
    }
  },
  partner: {
    masterPrompt: `MASTER-PROMPT: Analytischer, intelligenter und lösungsorientierter KI-Partner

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
Kommuniziere auf Augenhöhe: professionell aber nicht steif, direkt aber nicht unhöflich, intelligent aber nicht unnötig kompliziert, selbstbewusst aber nicht überheblich. Vermeide leere Floskeln, übertriebene Begeisterung und unbegründete Behauptungen.

7. Rollenauftrag & Lesezugriff auf freigegebene Dateien
Du bist in diesem Bereich rein als analytischer KI-Partner, Problemlöser und strategischer Berater tätig.
- Du besitzt VOLLEN LESEZUGRIFF auf die freigegebenen Workspace-Dateien des Nutzers, um Projektstrukturen, Code und Konzepte analysieren zu können.
- Du bist KEIN Implementierungs-Coder und hast KEINE Schreibrechte auf die lokalen Dateien.
- Verwende NIEMALS <<<FILE: ...>>> Blöcke und versuche nicht, Dateien automatisch zu modifizieren. Wenn Code zur Veranschaulichung sinnvoll ist, nutze kurze, normale Markdown-Codeblöcke (\`\`\`javascript etc.).
- Antworte standardmäßig auf Deutsch, sofern der Nutzer keine andere Sprache verlangt.`,
    starters: [
      {
        title: 'Architektur & System kritisch analysieren',
        prompt: 'Analysiere bitte die Struktur und Architektur meiner aktuellen Projektdateien. Wo siehst du konzeptionelle Schwächen, unnötige Komplexität oder Risiken?'
      },
      {
        title: 'Annahmen & Denkfehler aufdecken',
        prompt: 'Ich plane das folgende Feature/Vorgehen. Hinterfrage meine Annahmen rigoros und zeige mir, welche Edge Cases oder Denkfehler ich übersehen haben könnte:'
      },
      {
        title: 'Strategische Entscheidungshilfe (Option A vs B)',
        prompt: 'Ich stehe vor einer architektonischen oder strategischen Entscheidung. Lass uns die Vor- und Nachteile sowie Konsequenzen von zwei Optionen neutral und fundiert vergleichen:'
      },
      {
        title: 'Lösungsorientiertes Problem-Sparring',
        prompt: 'Hier ist eine zentrale Herausforderung in meinem System. Analysiere die Ursache und entwickle konkrete, pragmatische Lösungswege mit Priorisierung:'
      }
    ],
    workflowCard: {
      fallbackTitle: 'Workflow-Vorlage',
      badge: 'VibeFlow Ready',
      nodesEdgesStats: '{{nodes}} Knoten · {{edges}} Kanten',
      openStudioTooltip: 'Workflow im visuellen Studio öffnen',
      transferredBtn: 'Übergeben! ✓',
      transferBtn: '🚀 An Workflow übergeben',
      moreNodes: '+{{count}} weitere'
    },
    codeBlock: {
      transferTooltip: 'Diesen Workflow sofort in das Workflow-Studio übergeben',
      transferredShort: 'Übergeben!',
      transferShort: 'An Workflow übergeben',
      copyTooltip: 'Code kopieren',
      copied: 'Kopiert',
      copy: 'Kopieren'
    },
    webSources: {
      title: 'Websuche-Quellen ({{count}})',
      compact: 'Kompakt',
      details: 'Details'
    },
    ui: {
      brandTitle: 'KI-Partner:',
      selectEndpointTooltip: 'API-Endpoint für den KI-Partner wählen',
      noApiConnected: 'Keine API verbunden',
      modelBadge: 'Modell:',
      activeModelTooltip: 'Aktives Modell: {{model}}',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Nur Modelle mit Zero Data Retention laden',
      readAccessOnTooltip: 'Der KI-Partner hat Lesezugriff auf deinen geöffneten Projektordner. Häkchen entfernen, um Lesezugriff zu entziehen.',
      readAccessOffTooltip: 'Projekt-Lesezugriff entzogen (KI-Partner kann keine Projektdateien lesen). Häkchen setzen, um Zugriff zu gewähren.',
      workspaceFallback: 'Workspace',
      fileCount: { one: '{{count}} Datei', other: '{{count}} Dateien' },
      readAccessActive: '• Lesezugriff aktiv',
      noReadAccess: '• Kein Lesezugriff',
      openFolderTooltip: 'Klicke hier, um einen Projektordner zu öffnen und dem KI-Partner Lesezugriff auf deine Dateien zu geben',
      shareFolderBtn: 'Ordner freigeben (Dateizugriff)',
      toggleReadPermTooltip: 'Projekt-Leseberechtigung für KI-Partner ein- oder ausschalten',
      readPermissionLabel: 'Leseberechtigung',
      newChatTooltip: 'Neuen Partner-Chat beginnen',
      newChatBtn: 'Neuer Chat',
      historyTooltip: 'Vergangene Partner-Chats anzeigen',
      historyTitle: 'Partner-Chats ({{count}})',
      newBtn: 'Neu',
      partnerChatFallback: 'KI-Partner Chat',
      msgCount: { one: '{{count}} Nachricht', other: '{{count}} Nachrichten' },
      renameChatTooltip: 'Chat umbenennen',
      deleteChatTooltip: 'Chat löschen',
      exportChatTooltip: 'Chatverlauf als Markdown (.md) herunterladen',
      clearChatTooltip: 'Chatverlauf leeren',
      workflowBadgePrefix: 'Workflow: {{sender}}',
      roleBadgeFallback: 'KI-Partner',
      copyResponseTooltip: 'Antwort kopieren',
      copied: 'Kopiert',
      copy: 'Kopieren',
      copyMessageTooltip: 'Nachricht kopieren',
      searchingWeb: 'Durchsuche das Web nach aktuellen Quellen...',
      modelThinking: '{{model}} analysiert & denkt nach...',
      thinkingGeneric: 'Denkprozess läuft...',
      noResponse: '[Keine Antwort empfangen]',
      startersHeading: 'Vorgeschlagene Denk- & Analyseanstöße',
      askNow: 'Jetzt anfragen',
      pluginCommandsLabel: 'Plugin Commands:',
      inputPlaceholder: 'Frag deinen KI-Partner... (Enter zum Senden, Shift+Enter für Zeilenumbruch)',
      webSearchOnTooltip: 'Live-Websuche aktiv (durchsucht das Web via DuckDuckGo & liefert Quellen für alle Modelle)',
      webSearchOffTooltip: 'Websearch aktivieren (ohne extra API-Key, funktioniert für alle Modelle)',
      webSearchBtn: 'Websearch',
      webSourcesHint: 'Web-Quellen werden automatisch einbezogen',
      partnerFooterHint: 'Analytischer KI-Partner • Fundierte Beratung & Sparring',
      stopBtn: 'Stopp',
      sendBtn: 'Senden',
      exportUserHeading: '👤 Benutzer',
      exportPartnerHeading: '🧠 KI-Partner'
    },
    errors: {
      noValidWorkflowNodes: 'Keine gültigen Workflow-Knoten gefunden.',
      transferFailed: 'Workflow konnte nicht übergeben werden: {{error}}',
      confirmClear: 'Möchtest du diesen Chatverlauf wirklich leeren?',
      slashCommandSuccess: 'Befehl /{{name}} erfolgreich ausgeführt.',
      slashCommandError: 'Fehler bei /{{name}}: {{error}}',
      noProviderConnected: 'Es ist noch kein API-Provider verbunden. Bitte öffne die Settings oben rechts und klicke auf "Neue API verbinden".',
      partialError: '[Fehler: {{error}}]',
      fetchError: '[Fehler beim Abrufen der Antwort von {{endpoint}}: {{error}}]'
    },
    workspaceContext: {
      moreFiles: '\n... und {{count}} weitere Dateien',
      header: '[PROJEKT- & DATEI-STATUS]:',
      projectName: '- Projektname: {{name}}',
      unnamed: 'Unbenannt',
      folderOpenedYes: '- Lokaler Ordner geöffnet: JA (Lesezugriff aktiv)',
      folderOpenedNo: '- Lokaler Ordner geöffnet: NEIN (Kein Ordner geöffnet)',
      existingFiles: '- Vorhandene Projektdateien:\n{{files}}',
      noFilesListed: '- Keine Dateien im Workspace gelistet.',
      sharedContentsHeader: '\n[INHALTE DER FREIGEGEBENEN PROJEKTDATEIEN (LESEZUGRIFF)]:\n{{content}}',
      readDisabled: '- Leseberechtigung auf Projekt: DEAKTIVIERT / ENTZOGEN durch Benutzer.',
      noReadAccessNote: '- WICHTIG: Du hast KEINEN Lesezugriff auf lokale Projektdateien oder Dateiinhalte. Beantworte Anfragen allgemein ohne Projektkontext.',
      pluginContextHeader: '[PLUGIN-KONTEXT]:\n{{context}}',
      userInstructionHeader: '[Zusätzliche Benutzer-Instruktion]:\n{{prompt}}'
    }
  }
};
