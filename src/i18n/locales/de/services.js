export default {
  appContext: {
    customModelDesc: 'Benutzerdefiniertes Modell',
    ollamaLocal: 'Ollama (Lokal)',
    lmstudioLocal: 'LM Studio (Lokal)',
    ttsFastLabel: 'OpenAI tts-1 (Kie.ai Schnell)'
  },
  aiTools: {
    writeNoFolder: 'NICHT GESPEICHERT: Datei "{{path}}" ({{length}} Zeichen) nur als Entwurf im Chat bereitgestellt, da kein Projektordner geöffnet ist.',
    writeReadOnly: 'Fehler: Dateisystem ist schreibgeschützt (Read-Only). Datei "{{path}}" konnte nicht geschrieben werden.',
    writeSuccess: 'Datei "{{path}}" ({{length}} Zeichen) erfolgreich direkt im lokalen Workspace gespeichert.',
    writeError: 'Fehler beim Schreiben von "{{path}}": {{error}}',
    readMissingPath: 'Fehler: Dateipfad ("path") fehlt im Aufruf von read_file.',
    readNoFolder: 'Fehler: Kein Projektordner geöffnet. Datei "{{path}}" kann nicht gelesen werden.',
    readUnavailable: 'readFileFromPath nicht verfügbar.',
    readError: 'Fehler beim Lesen der Datei "{{path}}": {{error}}'
  },
  fileSystem: {
    noFolderOpen: 'Kein lokaler Projektordner geöffnet.',
    invalidFilePath: 'Ungültiger Dateipfad.',
    invalidFileName: 'Ungültiger Dateiname.',
    invalidDeleteFileName: 'Ungültiger Dateiname zum Löschen.'
  },
  localDB: {
    indexedDbUnsupported: 'IndexedDB wird von diesem Browser nicht unterstützt.'
  },
  settingsBackup: {
    localStorageUnavailable: 'localStorage ist in dieser Umgebung nicht verfügbar.',
    emptyFile: 'Die ausgewählte Datei ist leer.',
    invalidJson: 'Ungültiges JSON-Format: {{error}}',
    invalidSettingsObject: 'Die Datei enthält kein gültiges Byokspace-Einstellungsobjekt.',
    unknownFormat: 'Unbekanntes Dateiformat. Erwartet wird ein Byokspace Full-Backup oder eine byokspace-settings.json.',
    invalidBackupData: 'Ungültige Backup-Daten.'
  },
  safetensor: {
    readingHeader: 'Lese Safetensors-Header vom Laufwerk...',
    hashing: 'Berechne digitalen Fingerabdruck (Hash)...',
    checkingCivitai: 'Prüfe Civitai-Katalog (Hash: {{hash}})...',
    sha256: 'Berechne vollständigen SHA-256...',
    checkingCivitaiSha: 'Prüfe Civitai mit SHA-256...',
    searchingCivitai: 'Suche "{{name}}" im Civitai-Katalog...'
  },
  webSearch: {
    failed: 'Websuche fehlgeschlagen ({{status}}): {{error}}',
    fallbackSourceTitle: 'Quelle',
    snippetLine: '\n   Auszug: {{snippet}}',
    contextHeader: '[LIVE-WEBSUCHE-KONTEXT ({{date}}) für Anfrage: "{{query}}"]',
    sourceInstruction: 'ANWEISUNG ZUR QUELLENNUTZUNG: Nutze diese aktuellen Web-Ergebnisse als verlässliche Wissensbasis für deine Antwort. Zitiere verwendete Quellen direkt im Text als Markdown-Links (z. B. [Quellenname](URL)) oder über ihre Nummern [1], [2]. Erfinde keine URLs, die nicht oben aufgeführt sind.'
  },
  fileParser: {
    noFilesYet: '(Noch keine Dateien im Workspace vorhanden oder Projektordner ist leer)',
    permRw: 'Lesen & Schreiben (Vollzugriff)',
    permRo: 'Schreibgeschützt (Read-Only)',
    folderOpenStatus: 'Geöffnet ({{projectName}}), Berechtigung: {{permission}}',
    noLocalFolder: 'Kein lokaler Ordner verbunden',
    fullProjectContextHeader: '\n[VOLLSTÄNDIGER PROJEKTINHALT – DIREKTER LESEZUGRIFF AUF ALLE DATEIEN]:\n{{content}}\n',
    fileBlockHeader: '--- DATEI: {{path}} ---',
    fileBlockFooter: '--- ENDE DATEI: {{path}} ---',
    openFilesContextHeader: '\n[INHALT DER AKTUELLEN PROJEKTDATEIEN (DIREKTER LESEZUGRIFF)]:\n{{content}}\n',
    unnamedProject: 'Unbenannt',
    noFileOpen: 'Keine Datei geöffnet',
    conversationProtocol: `
Du bist ein hilfreicher Gesprächspartner. Beantworte Fragen, Statusabfragen und Rückfragen direkt und natürlich. Behandle sie nicht automatisch als Programmieraufträge. Erzeuge oder ändere Dateien und rufe Tools nur auf, wenn der Nutzer ausdrücklich eine Umsetzung verlangt. Behaupte niemals, etwas gespeichert oder geändert zu haben, wenn das Tool-Ergebnis dies nicht bestätigt. Stelle keine unnötige Abschlussfrage.
`,
    workspaceConversation: `
[WORKSPACE-KONTEXT]
- Projekt: {{projectName}}
- Lokaler Ordner: {{folderStatus}}
- Aktuell im Editor geöffnet: {{activeFile}}
- Vorhandene Projektdateien:
{{filesList}}
{{openFilesContext}}`,
    plannerProtocol: `
=== ARCHITEKTUR- & PLANUNGSPHASE (KEIN CODE-OUTPUT, KEINE DATEIEN) ===
Du agierst in der ersten Phase als leitender Software-Architekt & System-Planer.
DEINE AUFGABE:
- Analysiere das Problem, die Benutzeranforderung und den bestehenden Workspace gründlich.
- Entwirf eine saubere, modulare Software-Architektur, Komponenten- und Datenflusspläne.
- Erstelle einen strukturierten, schrittweisen Umsetzungsplan für den Lead Developer / Coder.
- Definiere benötigte Dateien, Verzeichnisstrukturen, Schnittstellen, Datenstrukturen und APIs.

STRENGSTENS UNTERSAGT IN DIESER PHASE:
- Schreibe KEINEN produktionsreifen Code und KEINE kompletten Dateien!
- Verwende UNTER KEINEN UMSTÄNDEN Dateiblöcke im Format <<<FILE: pfad>>>...<<<END_FILE>>>!
- Die eigentliche Datei- und Codeerstellung wird im Anschluss vom Lead Developer / Coder übernommen.
- Du darfst bei Bedarf kurze Signaturen, Typdefinitionen oder Konfigurationsskizzen in normalen Markdown-Codeblöcken (\`\`\`typescript, \`\`\`json) zeigen, aber keinesfalls fertige Quellcodedateien generieren.

WICHTIGER ABSCHLUSS DEINER ANTWORT (ÜBERGABE-FRAGE):
Beende deine Analyse IMMER mit einer kurzen, prägnanten Zusammenfassung der nächsten Schritte und frage den Nutzer ausdrücklich:
"Soll der Lead Developer / Coder jetzt mit der Umsetzung dieses Plans beginnen, oder hast du noch Fragen bzw. Änderungswünsche zur Architektur?"
=== ENDE PLANUNGSANWEISUNG ===
`,
    fileProtocol: `
=== ABSOLUT KRITISCHE ANWEISUNG – DATEI-SCHREIBPFLICHT & WERKZEUGE ===
Du bist als autonomer Lead-Developer direkt in die Mosaicoder IDE integriert.
Die IDE besitzt über die Chromium File System Access API DIREKTEN SCHREIBZUGRIFF auf den geöffneten Projektordner auf der Festplatte des Nutzers!

ZWEI UNTERSTÜTZTE WEGE ZUM DATEISPEICHERN:
1. TOOL CALLING (EMPFOHLEN FÜR MEHRERE ODER GROSSE DATEIEN):
   Rufe die Funktion \`write_file(path, content)\` auf.
   Dies verhindert das Abschneiden durch Token-Limits, da jede Datei strukturiert und sauber einzeln übertragen wird.
2. TEXT-BLOCK FORMAT:
   <<<FILE: relativer/dateipfad.ext>>>
   [Vollständiger, produktionsreifer Dateiinhalt – KEINE Platzhalter, kein "// Rest bleibt unverändert"]
   <<<END_FILE>>>
   Bei geöffnetem Projektordner und Schreibberechtigung kann die IDE diesen Block speichern; andernfalls bleibt er ein Entwurf.

HAUPTREGEL BEI JEDER BENUTZERANFRAGE:
Wenn der Nutzer ein Problem meldet, einen Fehler nennt, sagt "da fehlt X" (z. B. "in der Website fehlt Bootstrap"), "repariere das", "ändere Y", einen Plan umsetzen soll oder neuen Code anfragt:
- Erkläre NICHT nur mit Worten, was fehlt!
- Gib KEINE kleinen Code-Snippets aus mit der Bitte, der Nutzer solle sie selbst einfügen!
- REPARIERE ODER ERSTELLE DIE DATEI STATTDESSEN SOFORT VOLLSTÄNDIG mittels \`write_file\` oder als <<<FILE: pfad>>> Block!

STRENGSTENS VERBOTEN:
- ANKÜNDIGUNGEN OHNE CODE SIND STRENGSTENS VERBOTEN: Schreibe NIEMALS nur Sätze wie "Ich fange jetzt an", "Ich beginne nun mit der Umsetzung", "Ich übernehme jetzt" oder "Alles klar" OHNE gleichzeitige vollständige Datei- und Code-Ausgabe! Beginne IMMER SOFORT mit der ersten Datei.
- Behaupte nicht, eine Datei gespeichert oder geändert zu haben, bevor ein Tool-Ergebnis dies bestätigt. Ist kein beschreibbarer Ordner geöffnet, weise darauf hin und liefere die Datei als Entwurf.
- Lose Markdown-Codeblöcke (\`\`\`html) für Projektdateien verwenden, wenn eine Datei geändert oder erstellt werden soll. Nutze \`write_file\` oder <<<FILE: pfad>>>!
- Platzhalter wie "...", "<!-- restlicher Code -->", "// unchanged".

Beispiel korrekte Reaktion:
Nutzer: "schau in der Website fehlt das bootstrap"
Deine Antwort:
"Ich habe Bootstrap 5.3.3 (CSS und JavaScript Bundle) direkt in deine index.html integriert und die Datei aktualisiert:"
(Ruft \`write_file({ path: "index.html", content: "..." })\` auf oder gibt den <<<FILE: index.html>>> Block aus)
=== ENDE KRITISCHE ANWEISUNG ===
`,
    workspaceReadOnly: `
[WORKSPACE & DATEISYSTEM-INTEGRATION]:
Du HAST direkten LESE-Zugriff auf das lokale Dateisystem des Nutzers über die Chromium File System Access API!
Die Inhalte der vorhandenen Projektdateien sind dir unten direkt übergeben. Nutze sie zur fundierten Analyse und Planung.
WICHTIG: Erstelle in dieser Planungsphase noch KEINE Dateien und führe keine Schreiboperationen durch – dies ist die exklusive Aufgabe des Lead Developers in Phase 2.

Aktueller Workspace-Status:
- Projekt: {{projectName}}
- Lokaler Ordner: {{folderStatus}}
- Aktuell im Editor geöffnet: {{activeFile}}
- Vorhandene Projektdateien:
{{filesList}}
{{openFilesContext}}`,
    workspaceReadWrite: `
[WORKSPACE & DATEISYSTEM-INTEGRATION]:
Der verfügbare Datei-Zugriff hängt vom oben gezeigten Workspace-Status und den Berechtigungen ab.
Behaupte nur dann, dass eine Datei gespeichert oder geändert wurde, wenn ein Tool-Ergebnis dies bestätigt.
Die Inhalte der geöffneten Projektdateien sind dir unten direkt übergeben.

Aktueller Workspace-Status:
- Projekt: {{projectName}}
- Lokaler Ordner: {{folderStatus}}
- Aktuell im Editor geöffnet: {{activeFile}}
- Vorhandene Projektdateien:
{{filesList}}
{{openFilesContext}}`,
    pluginContextHeader: '[Erweiterter Plugin-Kontext]:\n{{context}}'
  },
  projectTemplates: {
    empty: {
      name: 'Leeres Projekt',
      badge: 'Minimal',
      description: 'Sauberes Verzeichnis mit einer README.md zum freien Starten.',
      readmeBody: 'Willkommen in deinem neuen Projekt! Erstelle Dateien über die Seitenleiste oder lass die KI deinen Code schreiben.'
    },
    webapp: {
      name: 'HTML / CSS / JS Web-App',
      badge: 'Web',
      description: 'Moderner responsiver Web-App-Starter mit Dark-Design & sauberem JS.',
      pageTitle: 'Web-App',
      headerSubtitle: 'Erstellt mit Mosaicoder IDE',
      card1Title: 'Schnell & Modern',
      card1Text: 'Gebaut mit semantischem HTML5 und modernem CSS-Grid-Styling.',
      card2Title: 'KI-Bereit',
      card2Text: 'Frage die KI im Chat nach neuen Seiten, Animationen oder Komponenten.',
      card3Title: 'Teste mich',
      btnLabel: 'Klick hier',
      footerText: 'Erstellt mit Mosaicoder',
      jsComment: '// Interaktive Logik für {{name}}',
      jsLog: 'App bereit!',
      jsCounterText: '{{count}} Mal geklickt!'
    },
    react: {
      name: 'React + Tailwind (CDN)',
      badge: 'UI',
      description: 'Single-File React 18 & Tailwind Starter ohne Build-Step – läuft direkt im Browser.',
      pageTitle: 'React App',
      heroSubtitle: 'Interaktiver React + Tailwind CSS Starter',
      counterLabel: 'Interaktiver Zähler',
      incrementBtn: '+1 Erhöhen',
      resetBtn: 'Zurücksetzen',
      infoText: 'Öffne diese Datei im KI-Chat und frage nach Komponenten, Dashboards oder API-Anbindungen.'
    },
    python: {
      name: 'Python Starter',
      badge: 'Python',
      description: 'Saubere Python 3 Struktur mit main.py, requirements.txt & README.',
      mainComment: 'Haupteinstiegspunkt für {{name}}',
      helloMsg: 'Willkommen in {{name}}!',
      task1: 'KI-Funktionen bauen',
      task2: 'Workflows automatisieren',
      reqComment: '# Projektabhängigkeiten für {{name}}',
      readmeRunHeading: 'Ausführen'
    },
    nodejs: {
      name: 'Node.js Express Backend',
      badge: 'Backend',
      description: 'REST API Server Vorlage mit package.json, Express & Health-Endpoint.',
      readmeRunHeading: 'Ausführen',
      serverMessage: 'Server läuft erfolgreich!',
      serverRunningLog: 'Server für {{name}} läuft auf http://localhost:'
    },
    notes: {
      name: 'Workspace Notizen & Doku',
      badge: 'Docs',
      description: 'Markdown-Sammlung für Ideen, Architekturpläne und To-Dos.',
      ideasHeading: 'Konzept & Architektur',
      createdOnLabel: 'Erstellt am',
      todoHeading: 'Aufgaben (To-Dos)',
      todo1: 'Kernfunktionen festlegen',
      todo2: 'Wireframes erstellen',
      todo3: 'Ersten Code mit KI generieren',
      notesHeading: 'Notizen & Links',
      notesPlaceholder: 'Hier wichtige Hinweise festhalten...',
      goalsHeading: 'Ziele & Meilensteine',
      goalsPlaceholder: 'Meilenstein 1: MVP'
    }
  },
  api: {
    modeSupport: {
      noModel: 'Kein Modell ausgewählt oder in der aktuellen API kein Modell für {{mode}} vorhanden.',
      unsupportedSuggestion: '{{model}} unterstützt {{mode}} nicht. Bitte wähle ein dafür geeignetes Modell (z. B. {{suggestion}}).',
      inpaintOnly: '{{model}} ist ein reines Inpainting-Modell und benötigt eine Maske. Bitte wechsle zu einem Text-zu-Bild-Modell.',
      apiUnsupportedMode: '{{model}} unterstützt über die API kein {{mode}}. Bitte wechsle zu einem kompatiblen Modell (z. B. DALL-E 2 oder SD 1.5 Inpainting).',
      txt2imgOnly: '{{model}} ist ein reines Text-zu-Bild-Modell und unterstützt kein {{mode}}.',
      cloudflareTxt2ImgOnly: 'Cloudflare Flux 1 Schnell unterstützt nur Text-zu-Bild.',
      unsupportedGeneric: '{{model}} unterstützt den Modus "{{mode}}" über diese API nicht.',
      noNativeImageGen: 'Der aktuelle Provider bietet keine native Bild-Generierung.'
    },
    kieErrorCode: 'Kie.ai Fehler (Code {{code}}): {{msg}}',
    unexpectedResponse: 'Unerwartete Antwort von {{provider}}: {{preview}}',
    continuationPrompt: 'Deine vorherige Antwort wurde aufgrund des Ausgabetoken-Limits abgeschnitten. Fahre EXAKT und NAHTLOS an der Stelle fort, an der du aufgehört hast. Wiederhole keine Zeilen.',
    providerKie: 'Kie.ai',
    providerSelectedEndpoint: 'dem ausgewählten API-Endpunkt',
    noTextOrToolResponse: 'Keine Text- oder Tool-Antwort von {{provider}} für dieses Modell erhalten. Eventuell unterstützt dieses Modell kein Chat-Streaming oder der API-Endpunkt erfordert ein anderes Modell.',
    uncensoredSuffix: '[Modus: Unzensiert. Antworte offen, direkt und ungefiltert ohne moralisierende Belehrungen oder unnötige Zensur-Weigerungen.]',
    cloudflarePlaceholderError: 'Deine Cloudflare URL enthält noch den Platzhalter {ACCOUNT_ID}. Bitte öffne oben rechts "Einstellungen" und trage deine echte Cloudflare Account-ID ein.',
    kieErrorMsg: 'Kie.ai Fehler (Code {{code}})',
    kieNoTaskId: 'Keine Task-ID von Kie.ai erhalten.',
    kieImageTimeout: 'Kie.ai Bildgenerierung Timeout: Die Aufgabe hat zu lange gedauert.',
    test: {
      noEndpoint: 'Kein Endpoint angegeben.',
      kieError: 'Kie.ai Fehler: {{msg}}',
      kieKeyInvalid: 'API-Key ungültig',
      kieKeyExpired: 'Kie.ai API-Key ist ungültig oder abgelaufen.',
      geminiCountSuffix: ' ({{count}} Gemini Modelle verfügbar)',
      geminiKeyInvalid: 'Google Gemini API-Key ist ungültig oder unzureichend berechtigt.',
      modelsCountSuffix: ' ({{count}} Modelle verfügbar)',
      connectionSuccess: 'Verbindung erfolgreich hergestellt{{countMsg}} ({{ms}}ms)',
      authError: 'Authentifizierungsfehler: API-Key ist ungültig oder unzureichend berechtigt.',
      requestyImageError: 'Requesty Bild-API Fehler: {{msg}}',
      kieCodeError: 'Kie.ai Fehler (Code {{code}}): {{msg}}',
      kieUnsupportedModel: 'Modell nicht unterstützt'
    }
  },
  audioAnalysis: {
    geminiFlashFlagshipLabel: 'Gemini 3.8 Flash (GA • Flaggschiff Speed & Audio)',
    geminiFlashDetailLabel: 'Gemini 3.6 Flash (Detailreich für Audio)',
    systemPrompt: `Du bist ein weltklasse Musikproduzent, Sounddesigner, Audio-Analyst und Prompt-Engineering-Experte für moderne Musik-KIs (wie Suno v3.5/v4, Udio und MusicGen).
Höre dir die beigefügte Audiodatei genau an und analysiere alle musikalischen, harmonischen, klanglichen und rhythmischen Schichten bis ins Detail.

SICHERHEITS-PRÜFUNG:
Falls der Anfrage KEINE Audiodatei beigefügt ist oder du als KI kein Audio empfangen oder dekodieren konntest (z. B. weil ein Proxy-Router den Audioinhalt entfernt hat), ERFINDE AUF KEINEN FALL EINEN SONG!
Antworte in diesem Fall ausschließlich mit:
{"error": "NO_AUDIO_RECEIVED", "message": "Keine Audiodaten empfangen. Das Modell oder der Router unterstützt keine Audioübertragung."}

WICHTIG für den Prompt ("sunoPrompt"):
Der Prompt soll AUSFÜHRLICH, DETAILREICH und PRODUKTIONSREIF sein (ca. 350-500 Zeichen). Vermeide knappe 3-Wort-Prompts!
Er soll kombinieren:
1. Exakten Genre-Mix & Subgenre-Nuancen
2. BPM, Taktart, Rhythmus & Drum-Pattern (z. B. "driving 126 BPM 4/4 beat, punchy kick, crisp shuffled hi-hats")
3. Präzise Instrumentierung (z. B. "warm Roland Juno saw pads, detuned lead synths, gated-reverb LinnDrum snare, shimmering retro arpeggios, gritty analog saturation")
4. Gesangsstil (oder explizit Instrumental)
5. Mix & Raumgefühl (z. B. "wide cinematic stereo field, crisp crystalline highs, punchy mid-range, deep sub-bass 40Hz, polished studio master")

Gib ausschließlich ein valides JSON-Objekt ohne Markdown-Codeblöcke mit genau folgendem Schema zurück:
{
  "genre": "Hauptgenre mit präziser Stilbezeichnung (z. B. Melodic Techno / Deep Progressive House)",
  "subgenre": "Subgenre-Details",
  "bpm": "Exakte geschätzte BPM (z. B. 126 BPM)",
  "keySignature": "Tonart (z. B. F# Minor)",
  "energyLevel": "Low | Medium | High | Explosive",
  "mood": "Atmosphäre & Emotion (z. B. Euphorisch, melancholisch, nächtlich-treibend)",
  "instruments": ["Instrument 1", "Instrument 2", "Instrument 3"],
  "soundCharacteristics": "Detaillierte Klang- & Mixbeschreibung (z. B. Analoge Filtersweeps, warmer Röhrensound, dynamischer Stereomix, druckvoller Bass)",
  "vocals": "Gesangsart & Effekte (oder 'Instrumental')",
  "sunoPrompt": "Ausführlicher, professioneller Prompt für Suno v3.5/v4 oder MusicGen (ca. 350-500 Zeichen mit Genre-Blend, BPM, Rhythmus-Groove, Instrumenten, Vocal-Vibe und Sounddesign-Attributen)",
  "detailedStylePrompt": "Alternativer kompakter Komma-getrennter Tag-String für Suno Custom Style Box (max. 120 Zeichen)",
  "lyricsStructureSuggestions": "Empfohlene Songstruktur (z. B. [Intro] -> [Verse] -> [Buildup] -> [Drop])"
}`,
    fallbackMood: 'Atmosphärisch & treibend',
    noFileProvided: 'Keine Audiodatei übergeben.',
    noValidEndpoint: 'Kein gültiger Endpunkt konfiguriert.',
    noValidApiKey: 'Der gewählte Endpunkt besitzt keinen gültigen API-Schlüssel.',
    aborted: 'Die Audio-Analyse wurde abgebrochen.',
    preparingAudio: 'Audiodatei wird vorbereitet und optimiert...',
    analyzingOptimized: 'Optimiert ({{orig}} MB -> {{opt}} MB, {{sec}}s). Harmonien & Rhythmus werden analysiert...',
    analyzingRaw: 'Harmonien, Rhythmus & Klangspektrum werden analysiert...',
    calculatingPrompt: 'Musikrichtung, Instrumente & detaillierter Prompt werden berechnet...',
    analyzeInstruction: 'Analysiere diese Musikaufnahme und antworte ausschließlich mit dem geforderten JSON-Objekt. Beginne deine Antwort direkt mit { ohne einleitende Worte, Notizen oder Markdown-Codeblöcke.',
    analyzeInstructionShort: 'Analysiere diese Musikaufnahme und erstelle die detaillierte Musikanalyse und den Prompt im geforderten JSON-Format. Beginne deine Antwort direkt mit { ohne Markdown-Codeblöcke.',
    geminiRetry503: 'Google meldet temporäre Auslastung (503) – Neuversuch in Kürze ({{attempts}}/{{maxAttempts}})...',
    connectingGemini36: 'Verbinde mit Gemini 3.6 Flash...',
    geminiError: 'Google Gemini Fehler ({{status}}): {{error}}',
    geminiApiError: 'Google Gemini API meldet Fehler: {{error}}',
    geminiNoText: 'Gemini hat keine Textantwort generiert (Grund: {{reason}}).',
    unknownReason: 'Unbekannt',
    fallbackDataUrl: 'Protokoll-Anpassung: Sende Audio im Data-URL Format...',
    providerFallbackName: 'Provider',
    providerError: '{{provider}} Fehler ({{status}}): {{error}}',
    providerCodeError: '{{provider}} meldet Fehler (Code {{code}}): {{error}}',
    providerMsgError: '{{provider}} Fehler: {{error}}',
    providerRefused: '{{provider}} hat die Anfrage abgelehnt: {{reason}}',
    emptyAiResponse: '{{provider}} hat eine leere Antwort zurückgegeben. Das Modell unterstützt möglicherweise keine Audio-Analyse über diese API-Route.',
    analysisCompleted: 'Analyse erfolgreich abgeschlossen!',
    invalidJsonResponse: 'Die KI hat geantwortet, aber kein gültiges Musik-JSON zurückgegeben. Antwortauszug: "{{preview}}..."',
    noAudioReceivedRouter: 'Keine Audiodaten empfangen: {{error}}. Der gewählte Proxy-Router ({{endpoint}}) hat die Audiodatei nicht an das Modell weitergeleitet. Bitte wähle Google Gemini Direkt (gemini-3.6-flash) für native Audio-Analyse.',
    endpointFallbackName: 'Endpunkt'
  },
  sunoLyric: {
    systemPrompt: `Du bist ein weltklasse Songwriter, Musikproduzent und führender Experte für Suno AI Metatags (basierend auf dem Standard-Leitfaden von https://musci.io/blog/suno-tags).

DEINE MISSION:
Schreibe vollständige, hochkarätige, musikalisch fließende Songtexte, die perfekt auf die Klangerzeugung und Gesangssynthese von Suno AI abgestimmt sind.

STRENG EINZUHALTENDE SUNO METATAG-REGELN:
1. SAUBERE TEXT-TRENNUNG:
   - Gib niemals eckige Metatags als gesprochenen Text aus!
   - Der "Songtext" enthält die Reime, Verse und die eckigen Metatags [Tag].
2. PLATZIERUNG DER ECKIGEN KLAMMERN:
   - Jeder Metatag MUSS auf einer EIGENEN Zeile direkt VOR den dazugehörigen Textzeilen stehen.
   - Beispiele für Structure-Tags: [Intro], [Verse], [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], [Post-Chorus], [Bridge], [Break], [Drop], [Buildup], [Solo], [Outro], [Fade Out].
   - Beispiele für Voice-Tags: [Male Vocal], [Female Vocal], [Belting], [Falsetto], [Whispering], [Growling], [Screaming], [Rapping], [Auto-Tune], [Reverb Vocals], [Vocal Harmonies], [Emotional Vocal].
   - Beispiele für Instrument-Tags: [Piano], [Acoustic Guitar], [Electric Guitar], [808 Drums], [Sub Bass], [Synth Lead], [Full Orchestra], [Saxophone].
   - Beispiele für Sound-Effects: [Silence], [Rain], [Applause], [Cheering], [Record Scratch].
3. TAG-STACKING (POWER-TECHNIK):
   - Kombiniere bis zu 3-4 Tags mit "|" in einer Klammer: z. B. [Chorus | Female Vocal | Belting | Anthemic].
   - Nutze Tag-Stacking gezielt für dynamische Höhepunkte (z. B. [Chorus | Anthemic | Vocal Harmonies | Drop]).
4. RHYTHMISCHE QUALITÄT & SINGBARKEIT:
   - Achte auf ein sauberes Versmaß und konsistente Silbenzahlen pro Zeile, damit Suno den Text natürlich und melodisch singen kann.
   - Wiederhole prägnante Zeilen im Chorus für maximale Ohrwurm-Garantie.
5. ANTWORT-FORMAT (EXAKT WIE VORGEGEBEN, KEIN EINLEITENDES GEPLÄNKEL):
Nutze exakt diese Struktur, damit unsere IDE Titel, Style-Prompt und Lyrics sauber parsen kann:

TITLE:
[Hier ein prägnanter, passender Songtitel]

STYLE_PROMPT:
[Hier der optimierte Style-Prompt für Sunos "Style of Music"-Box, z. B.: Modern Synthwave, 124 BPM, Melancholic yet driving, Analog synths, punchy gated reverb drums, lush wide stereo mix, emotive male vocals]

LYRICS:
[Vollständiger Songtext mit allen eckigen Suno-Metatags auf eigenen Zeilen]`,
    tagManual: '\nMANUELLE TAG-VORGABE (Wichtig! Baue diese ausgewählten Suno-Tags verbindlich im Text oder Arrangement ein):\n{{tags}}',
    tagAuto: '\nAUTOMATISCHE TAG-WAHL (KI-Entscheidung): Wähle eigenständig die am besten passenden Suno Metatags aus dem musci.io-Katalog für Song-Struktur, Gesangscharakter, Soli und Soundeffekte aus.',
    defaultGenre: 'Modern Pop / Synthwave',
    defaultMood: 'Emotional & Mitreißend',
    defaultLanguage: 'Deutsch',
    noStructure: 'Flexibel / Optimaler Flow',
    notesBlock: '\nZusätzliche Wünsche & Regieanweisungen:\n{{notes}}',
    userPrompt: `Schreibe einen erstklassigen Songtext für Suno AI mit folgenden Parametern:

1. THEMA / STORY:
{{theme}}

2. MUSIKGENRE / STIL (Frei gewählt):
{{genre}}

3. ATMOSPHÄRE & STIMMUNG:
{{mood}}

4. SPRACHE DES TEXTES:
{{language}}

5. GEWÜNSCHTE SONG-STRUKTUR:
{{structure}}
{{tagInstruction}}
{{notesBlock}}

Denke daran: Gib NUR die drei Blöcke TITLE:, STYLE_PROMPT: und LYRICS: aus.`
  },
  music: {
    models: {
      suno35Name: 'Suno v3.5 (Vollwertige Songs)',
      suno35Desc: 'Songs bis zu 2 Minuten mit Vocals & Instrumenten',
      suno4Name: 'Suno v4 Pro (Mastering Quality)',
      suno4Desc: 'Brillante Klangtiefe & komplexe Arrangements',
      musicgenName: 'MusicGen Large (Instrumental)',
      musicgenDesc: 'Professionelle Text-to-Music Komposition',
      stableAudioName: 'Stable Audio (Sound FX & Loops)',
      stableAudioDesc: 'Soundeffekte, Loops & kurze Tracks'
    },
    soundFxUiConfirmLabel: 'UI Click / Bestätigung',
    indexedDbUnsupported: 'IndexedDB wird nicht unterstützt.',
    missingPrompt: 'Bitte gib eine Musikbeschreibung oder ein Genre ein.',
    noKeySynth: 'Kein API-Key hinterlegt – generiere prozeduralen Synth-Track...',
    trackReady: 'Track bereit!',
    initializingTask: 'Initialisiere Musik-Kompositions-Task...',
    initFailed: 'Musik-Initialisierung fehlgeschlagen ({{status}}): {{error}}',
    noTaskId: 'Keine Task-ID vom Musik-Provider erhalten.',
    composingProgress: 'Komponiere & arrangiere Musik mit {{model}}... ({{seconds}}s)',
    generationFailed: 'Musik-Generierung fehlgeschlagen.',
    generatedSuccess: 'Musikstück erfolgreich generiert!',
    timeout: 'Zeitüberschreitung: Musik-Generierung dauerte länger als 150 Sekunden.',
    noDriver: 'Für den Endpunkt "{{endpoint}}" ist kein kompatibler Musik-Treiber verfügbar.'
  },
  video: {
    models: {
      klingDesc: 'Realistische Bewegungen & Kinematographie',
      runwayDesc: 'Hollywood-reife Licht- und Kameradynamik',
      lumaDesc: 'Flüssige 3D-Kamerafahrten & Physik',
      hailuoDesc: 'Exzellente Konsistenz von Charakteren & Texturen',
      wanDesc: 'Modernste Video-Synthese',
      soraDesc: 'Fotorealistische Text-to-Video Generierung'
    },
    aspectRatios: {
      landscapeDesc: 'YouTube & Desktop',
      portraitDesc: 'TikTok, Reels, Shorts',
      squareDesc: 'Social Feeds'
    },
    indexedDbUnsupported: 'IndexedDB wird nicht unterstützt.',
    missingPrompt: 'Bitte gib einen Prompt für die Video-Generierung ein.',
    missingApiKey: 'Kein API-Key für den Video-Provider hinterlegt. Bitte trage deinen Key in Settings ein.',
    initializingTask: 'Initialisiere Video-Render-Task...',
    submittingCluster: 'Übermittle Video-Renderauftrag an KI-Cluster...',
    initFailed: 'Video-Initialisierung fehlgeschlagen ({{status}}): {{error}}',
    noTaskId: 'Keine Task-ID vom Video-Provider erhalten.',
    renderingProgress: 'Rendere Video-Frames mit {{model}}... ({{seconds}}s)',
    generationFailed: 'Video-Generierung fehlgeschlagen.',
    generatedSuccess: 'Video erfolgreich generiert!',
    timeout: 'Zeitüberschreitung: Video-Rendering dauerte länger als 180 Sekunden.',
    noDriver: 'Für den Endpunkt "{{endpoint}}" ist kein kompatibler Video-Treiber verfügbar. Bitte nutze Kie.ai oder einen Luma/Kling-Router.'
  },
  stemSeparator: {
    models: {
      htdemucsDesc: 'Empfohlen: 4 isolierte Spuren (Vocals, Drums, Bass, Melodie/Other) mit hoher Phasenreinheit.',
      htdemucs6sDesc: '6 Spuren: Vocals, Drums, Bass, Gitarre, Piano und Begleitung für detailreiche Band-Arrangements.',
      htdemucsFtDesc: 'High-Fidelity Modell mit maximierter Transienten-Präzision für Gesang & Percussion.',
      mdxExtraDesc: 'Führendes Modell für lupenreine Acapellas und rückstandsfreie Gesangsisolierung.',
      mdxQDesc: 'Sehr schneller Algorithmus für rasches Sampling, Bootlegs und Remix-Entwürfe.'
    },
    replicateDesc4Stems: 'Replicate Demucs v4 Cloud-Service für 4 getrennte Tonspuren.',
    replicateDescFast: 'Schnelle Stem-Isolierung auf Replicate GPU-Infrastruktur.',
    standardBadge: 'Standard',
    defaultModelDesc: 'In den Profileinstellungen hinterlegtes Standard-Modell.',
    noEndpoint: 'Kein API-Endpunkt für Stem-Separation konfiguriert.',
    connecting: 'Verbinde mit {{name}}...',
    stemApiFallback: 'Stem-API',
    replicateTokenRequired: 'Replicate API-Token erforderlich.',
    uploadingReplicate: 'Lade Audio an Replicate Cloud hoch...',
    replicateApiError: 'Replicate API Fehler ({{status}}): {{error}}',
    replicateSeparating: 'Replicate Demucs trennt Spuren...',
    replicateFailed: 'Replicate Stem-Separation fehlgeschlagen.',
    timeout: 'Zeitüberschreitung bei der Stem-Separation.',
    sendingToServer: 'Sende Audiodatei an {{name}}...',
    demucsServerFallback: 'Demucs Server',
    serverApiError: 'API-Fehler beim Stem-Server ({{status}}): {{error}}',
    loadingStems: 'Lade getrennte Stems in das Studio...'
  },
  voice: {
    ttsModels: {
      elevenMultilingualDesc: 'Exzellentes Voice Cloning & Nuancen',
      elevenTurboDesc: 'Geringe Latenz & 32 Sprachen',
      elevenDialogueDesc: 'Emotionale Dialoge & Mehrpersonen-Szenen',
      geminiTtsDesc: 'Ultraschnelle multimodale Sprachsynthese',
      openaiTts1Name: 'OpenAI tts-1 (Standard & Schnell)',
      openaiTts1Desc: 'Optimiert für geringe Latenz',
      openaiTts1HdDesc: 'Höchste Audioqualität und Klarheit',
      elevenFlashDesc: 'Ultraschnelle Generierung',
      kieElevenMultilingualDesc: 'Emotionale Nuancen & 32 Sprachen',
      kieElevenTurboDesc: 'Extrem geringe Latenz & hohe Qualität',
      kieElevenDialogueDesc: 'Spezialisiert auf Dialoge & Mehrpersonen-Szenen',
      kieGeminiTtsDesc: 'Ultraschnelle multimodale Sprachsynthese von Google',
      kieOpenaiTts1Name: 'OpenAI tts-1 (Kie.ai Schnell)',
      kieOpenaiTts1Desc: 'Optimiert für Echtzeit & geringe Latenz',
      kieOpenaiTts1HdDesc: 'Höchste Audio-Auflösung und Klarheit',
      profileElevenMultilingualDesc: 'Höchste Klon- & Sprachqualität',
      profileElevenTurboDesc: 'Geringe Latenz',
      profileElevenDialogueDesc: 'Emotionale Dialoge',
      profileElevenFlashDesc: 'Ultraschnell',
      profileOpenaiTts1Desc: 'Optimiert für Echtzeit'
    },
    sttModels: {
      whisper1Desc: 'Standard Whisper Modell für Mehrsprachigkeit',
      nemotronDesc: 'Hochpräzise Speech-to-Text Transkription',
      groqWhisperDesc: 'Extrem schnelle Transkription mit LPU-Beschleunigung',
      groqWhisperTurboDesc: 'Neuestes Turbo-Modell mit optimierter Geschwindigkeit',
      distilWhisperEnName: 'Groq Distil-Whisper (Englisch)',
      distilWhisperEnDesc: 'Spezialisiert für englische Sprache',
      kieWhisper1Desc: 'Whisper Spracherkennung via Kie.ai',
      kieNemotronDesc: 'Hochpräzise Transkription via Kie.ai'
    },
    noModelSpecified: 'Kein Modell angegeben.',
    notVerifiedTts: '"{{modelId}}" ist kein verifiziertes Text-to-Speech Modell.',
    notVerifiedStt: '"{{modelId}}" ist kein verifiziertes Speech-to-Text Modell.',
    textOnlyReason: '"{{model}}" ist ein reines Text/Chat-Modell und unterstützt keine direkte {{typeLabel}}.',
    typeTts: 'Sprachsynthese (TTS)',
    typeStt: 'Audio-Transkription (STT)',
    indexedDbUnsupported: 'IndexedDB wird nicht unterstützt.',
    webSpeechUnavailable: 'Web Speech Synthesis ist in diesem Browser nicht verfügbar.',
    micUnsupported: 'Mikrofonzugriff wird von diesem Browser nicht unterstützt.',
    sttUnsupported: 'Spracherkennung wird von diesem Browser nicht unterstützt.',
    kieKeyMissing: 'Kie.ai API-Key fehlt.',
    kieTtsError: 'Kie.ai TTS Fehler ({{status}}): {{error}}',
    kieCreateTaskFailed: 'Kie.ai Fehler: {{error}}',
    kieCreateTaskDefault: 'Task konnte nicht erstellt werden',
    kieNoTaskId: 'Kie.ai hat keine Task-ID für die Sprachsynthese zurückgegeben.',
    kieSynthFailed: 'Kie.ai TTS Synthese fehlgeschlagen.',
    kieCompletedNoUrl: 'Kie.ai meldet Fertigstellung, lieferte jedoch keine gültige Audio-URL.',
    kieTimeout: 'Kie.ai TTS Zeitüberschreitung: Nach 90s lag noch keine fertige Audiodatei vor.',
    missingTtsText: 'Bitte gib einen Text für die Sprachgenerierung ein.',
    ttsError: 'TTS Fehler ({{status}}): {{error}}',
    missingAudioFile: 'Keine Audio-Datei zur Transkription vorhanden.',
    whisperSttError: 'Whisper STT Fehler ({{status}}): {{error}}',
    missingElevenLabsKey: 'ElevenLabs API-Schlüssel fehlt.',
    missingElevenLabsVoice: 'Keine Voice-ID für ElevenLabs ausgewählt.',
    elevenLabsTtsError: 'ElevenLabs TTS Fehler: {{error}}',
    sttLanguages: {
      'de-DE': '🇩🇪 Deutsch (Deutschland)',
      'de-AT': '🇦🇹 Deutsch (Österreich)',
      'de-CH': '🇨🇭 Deutsch (Schweiz)',
      'de-LU': '🇱🇺 Deutsch (Luxemburg)',
      'de-BE': '🇧🇪 Deutsch (Belgien)',
      'de-LI': '🇱🇮 Deutsch (Liechtenstein)',
      'en-US': '🇺🇸 Englisch (USA)',
      'en-GB': '🇬🇧 Englisch (UK)',
      'en-AU': '🇦🇺 Englisch (Australien)',
      'en-CA': '🇨🇦 Englisch (Kanada)',
      'en-IE': '🇮🇪 Englisch (Irland)',
      'en-NZ': '🇳🇿 Englisch (Neuseeland)',
      'en-ZA': '🇿🇦 Englisch (Südafrika)',
      'en-IN': '🇮🇳 Englisch (Indien)',
      'en-SG': '🇸🇬 Englisch (Singapur)',
      'en-PH': '🇵🇭 Englisch (Philippinen)',
      'es-ES': '🇪🇸 Spanisch (Spanien)',
      'es-MX': '🇲🇽 Spanisch (Mexiko)',
      'es-US': '🇺🇸 Spanisch (USA)',
      'es-AR': '🇦🇷 Spanisch (Argentinien)',
      'es-CO': '🇨🇴 Spanisch (Kolumbien)',
      'es-CL': '🇨🇱 Spanisch (Chile)',
      'es-PE': '🇵🇪 Spanisch (Peru)',
      'fr-FR': '🇫🇷 Französisch (Frankreich)',
      'fr-CA': '🇨🇦 Französisch (Kanada)',
      'fr-CH': '🇨🇭 Französisch (Schweiz)',
      'fr-BE': '🇧🇪 Französisch (Belgien)',
      'it-IT': '🇮🇹 Italienisch (Italien)',
      'it-CH': '🇨🇭 Italienisch (Schweiz)',
      'pt-PT': '🇵🇹 Portugiesisch (Portugal)',
      'pt-BR': '🇧🇷 Portugiesisch (Brasilien)',
      'ca-ES': '🇪🇸 Katalanisch (Spanien)',
      'gl-ES': '🇪🇸 Galicisch (Spanien)',
      'eu-ES': '🇪🇸 Baskisch (Spanien)',
      'nl-NL': '🇳🇱 Niederländisch (Niederlande)',
      'nl-BE': '🇧🇪 Flämisch / Niederländisch (Belgien)',
      'sv-SE': '🇸🇪 Schwedisch (Schweden)',
      'da-DK': '🇩🇰 Dänisch (Dänemark)',
      'no-NO': '🇳🇴 Norwegisch (Bokmål)',
      'fi-FI': '🇫🇮 Finnisch (Finnland)',
      'is-IS': '🇮🇸 Isländisch (Island)',
      'pl-PL': '🇵🇱 Polnisch (Polen)',
      'uk-UA': '🇺🇦 Ukrainisch (Ukraine)',
      'ru-RU': '🇷🇺 Russisch (Russland)',
      'tr-TR': '🇹🇷 Türkisch (Türkei)',
      'cs-CZ': '🇨🇿 Tschechisch (Tschechien)',
      'sk-SK': '🇸🇰 Slowakisch (Slowakei)',
      'hu-HU': '🇭🇺 Ungarisch (Ungarn)',
      'ro-RO': '🇷🇴 Rumänisch (Rumänien)',
      'bg-BG': '🇧🇬 Bulgarisch (Bulgarien)',
      'el-GR': '🇬🇷 Griechisch (Griechenland)',
      'hr-HR': '🇭🇷 Kroatisch (Kroatien)',
      'sr-RS': '🇷🇸 Serbisch (Serbien)',
      'sl-SI': '🇸🇮 Slowenisch (Slowenien)',
      'bs-BA': '🇧🇦 Bosnisch (Bosnien)',
      'mk-MK': '🇲🇰 Mazedonisch (Nordmazedonien)',
      'sq-AL': '🇦🇱 Albanisch (Albanien)',
      'et-EE': '🇪🇪 Estnisch (Estland)',
      'lv-LV': '🇱🇻 Lettisch (Lettland)',
      'lt-LT': '🇱🇹 Litauisch (Litauen)',
      'ka-GE': '🇬🇪 Georgisch (Georgien)',
      'hy-AM': '🇦🇲 Armenisch (Armenien)',
      'az-AZ': '🇦🇿 Aserbaidschanisch (Aserbaidschan)',
      'kk-KZ': '🇰🇿 Kasachisch (Kasachstan)',
      'uz-UZ': '🇺🇿 Usbekisch (Usbekistan)',
      'mn-MN': '🇲🇳 Mongolisch (Mongolei)',
      'ar-SA': '🇸🇦 Arabisch (Saudi-Arabien)',
      'ar-AE': '🇦🇪 Arabisch (VAE)',
      'ar-EG': '🇪🇬 Arabisch (Ägypten)',
      'he-IL': '🇮🇱 Hebräisch (Israel)',
      'fa-IR': '🇮🇷 Persisch / Farsi (Iran)',
      'hi-IN': '🇮🇳 Hindi (Indien)',
      'bn-BD': '🇧🇩 Bengalisch (Bangladesch)',
      'bn-IN': '🇮🇳 Bengalisch (Indien)',
      'ur-PK': '🇵🇰 Urdu (Pakistan)',
      'ta-IN': '🇮🇳 Tamil (Indien)',
      'te-IN': '🇮🇳 Telugu (Indien)',
      'mr-IN': '🇮🇳 Marathi (Indien)',
      'gu-IN': '🇮🇳 Gujarati (Indien)',
      'kn-IN': '🇮🇳 Kannada (Indien)',
      'ml-IN': '🇮🇳 Malayalam (Indien)',
      'pa-IN': '🇮🇳 Punjabi (Indien)',
      'ne-NP': '🇳🇵 Nepalesisch (Nepal)',
      'si-LK': '🇱🇰 Singhalesisch (Sri Lanka)',
      'ja-JP': '🇯🇵 Japanisch (Japan)',
      'zh-CN': '🇨🇳 Chinesisch (Mandarin, VRC)',
      'zh-TW': '🇹🇼 Chinesisch (Taiwan)',
      'zh-HK': '🇭🇰 Kantonesisch (Hongkong)',
      'ko-KR': '🇰🇷 Koreanisch (Korea)',
      'vi-VN': '🇻🇳 Vietnamesisch (Vietnam)',
      'th-TH': '🇹🇭 Thailändisch (Thailand)',
      'id-ID': '🇮🇩 Indonesisch (Indonesien)',
      'ms-MY': '🇲🇾 Malaiisch (Malaysia)',
      'fil-PH': '🇵🇭 Filipino / Tagalog (Philippinen)',
      'sw-KE': '🇰🇪 Swahili (Kenia)',
      'sw-TZ': '🇹🇿 Swahili (Tansania)',
      'af-ZA': '🇿🇦 Afrikaans (Südafrika)',
      'am-ET': '🇪🇹 Amharisch (Äthiopien)',
      custom: '✏️ Eigener BCP-47 Sprachcode...',
      customSublabel: 'z. B. lb-LU, la'
    }
  },
  apiProfile: {
    modelSublabels: {
      gemini38: 'Neueste Generation (GA) • Flaggschiff Speed & Audio/Vision',
      gemini36: 'Leistungsstark & detailreich für Audio & Vision',
      gemini15Flash: 'Klassisches Modell',
      gemini15Pro: 'Klassisches Pro-Modell mit großem Kontext',
      gpt4o: 'Flaggschiff Omni Multimodal (Text, Bild, Audio)',
      gpt4oMini: 'Schnell, günstig & hocheffizient',
      gpt4oAudio: 'Spezialisiert auf direktes Audio-Hören',
      o3Mini: 'High-Speed Reasoning Modell',
      o1: 'Deep Thinking & Logik',
      claude37: 'Modernste Hybrid Reasoning & Code-Architektur',
      claude35Sonnet: 'Exzellent für Code & System-Architektur',
      claude35Haiku: 'Ultraschnell & kompakt',
      gpt62Sol: 'Neuestes Hochleistungs-Modell auf Kie.ai',
      gpt61Sol: 'Ausgewogenes Reasoning & Coding',
      gpt61Terra: 'Schneller Durchsatz',
      gpt52: 'Kie.ai Allround-Modell',
      llama33Groq: 'Extrem schnell auf Groq LPU',
      llama31Groq: 'Blitzschnell für einfache Abfragen',
      whisperGroq: 'Audio-Transkription & Analyse auf Groq',
      mixtralGroq: 'Großes Kontextfenster',
      deepseekChat: 'Starkes Allround- und Coding-Modell',
      deepseekReasoner: 'Offenes Reasoning- & Denkmodell',
      requestyTerra: 'Requesty Router Standard',
      requestyClaude: 'Über Requesty Router',
      requestyArgon: 'Vertex Route über Requesty',
      requestyAudio: 'Audio-Analyse über Router',
      qwen2Audio: 'Audio-Analyse & Verstehen',
      ollamaLlama: 'Lokales Standardmodell',
      ollamaQwen: 'Spezialisiert auf Code',
      ollamaMistral: 'Kompakt & zuverlässig',
      ollamaCloudGpt: 'Ollama Cloud Flaggschiff',
      ollamaCloudDeepseek: 'Ollama Cloud Reasoning & Code',
      ollamaCloudQwen: 'Ollama Cloud Coding Spezialist',
      ollamaCloudGemma: 'Kompakt & schnell',
      htdemucs: 'Vocals, Drums, Bass, Other',
      htdemucs6s: 'Vocals, Drums, Bass, Guitar, Piano, Other',
      htdemucsFt: 'Feinjustiert für Vocals & Drums',
      mdxExtra: 'Acapella & Vocal Isolierung',
      repDemucs: 'Demucs Hybrid Transformer',
      repDemucsFast: 'Schnelle Stem Separation',
      mistralLarge: 'Flaggschiff Reasoning & Code',
      codestral: 'Spezialisiert auf Code-Generierung',
      mistralSmall: 'Schnell & effizient',
      grok3: 'xAI Flaggschiff-Modell',
      grok3Mini: 'Schnelles Reasoning',
      commandA: 'Enterprise Text & RAG',
      commandRPlus: 'Komplexe Tool-Nutzung',
      togetherTurbo: 'Schnell & leistungsstark',
      togetherR1: 'Open Reasoning',
      togetherCoder: 'Coding Spezialist',
      fireworksFast: 'Fireworks Fast Inference',
      fireworksR1: 'Fireworks Reasoning',
      sonarPro: 'Web-Suche & tiefe Recherche',
      sonar: 'Schnelle Online-Antworten',
      sonarReasoning: 'Reasoning mit Web-Zugriff',
      sambanovaFast: 'SambaNova RDU Speed',
      sambanovaR1: 'SambaNova Reasoning',
      cerebras70b: 'Wafer-Scale Ultra-Speed',
      cerebras8b: 'Instant Inference',
      cfLlama: 'Cloudflare Workers AI',
      cfCoder: 'Cloudflare Coding',
      scalewayLlama: 'Scaleway EU Cloud',
      scalewayCoder: 'Scaleway EU Coding',
      fluxDev: 'Hochwertige Bildgenerierung',
      fluxSchnell: 'Ultraschnelle Bildgenerierung',
      gen4Turbo: 'Schnelle Video-Generierung',
      gen3aTurbo: 'Image-to-Video',
      sd35Large: 'Flaggschiff Bildgenerierung',
      sd35Turbo: 'Schnelle Bildgenerierung',
      nova3: 'Neueste Speech-to-Text Engine',
      nova2: 'Bewährte Transkription',
      universal2: 'Präzise Spracherkennung',
      slam1: 'Spezialisiertes Audio-Modell',
      customOmni: 'Omni Multimodal',
      customAudio: 'Audio-Verständnis',
      customQwenAudio: 'Multimodale Audio-Analyse',
      customWhisper: 'Audio-Transkription & Analyse',
      customGemini: 'Schnell & Audio-fähig'
    }
  }
};
