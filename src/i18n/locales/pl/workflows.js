export default {
  curatedTemplates: {
    'ki-code-review': {
      title: 'Przegląd kodu AI i auto-dokumentacja',
      category: 'AI i programowanie',
      description: 'Odczytuje plik projektu, analizuje i dokumentuje kod przez LLM oraz zapisuje wynik w DOCS.md.'
    },
    'multi-agent-refactor': {
      title: 'Architektura Multi-Agent i refaktoryzacja',
      category: 'Wieloagentowe',
      description: 'Dwuetapowy pipeline: architekt planuje modułową strukturę, a koder generuje zoptymalizowany kod po refaktoryzacji.'
    },
    'webhook-api-relay': {
      title: 'Pipeline danych Webhook i przekierowanie API',
      category: 'Automatyzacja i Webhooki',
      description: 'Odbiera ładunki webhooka, weryfikuje warunki przez bramkę logiczną i przekazuje je żądaniem HTTP POST do zdalnego API.'
    },
    'multimodal-content-studio': {
      title: 'Multimodalny pipeline treści',
      category: 'Media generatywne',
      description: 'Łączy generowanie tekstu, syntezę promptów oraz generowanie obrazów lub muzyki w Studio.'
    },
    'bug-audit-pipeline': {
      title: 'Zautomatyzowany audyt błędów i poprawki',
      category: 'Jakość i testy',
      description: 'Odczytuje konfigurację oraz zależności, wykrywa problemy bezpieczeństwa lub składni i zapisuje raport z audytu.'
    },
    'chat-code-sync': {
      title: 'Synchronizacja Czat-do-Kodu i Edytora',
      category: 'Czat i kod',
      description: 'Odbiera wytyczne z czatu, generuje zoptymalizowany kod, zapisuje go bezpośrednio w aktywnym edytorze i powiadamia czat.'
    },
    'image-studio-chat': {
      title: 'Image Studio i wizualizacje w czacie',
      category: 'Obrazy i czat',
      description: 'Generuje z pomocą AI szczegółowy prompt obrazu, renderuje obraz w Image Studio i wysyła wynik na czat.'
    }
  },
  templateModal: {
    title: 'Szablony workflow i generator AI',
    studioBadge: 'VibeFlow Studio',
    subtitle: 'Wybierz gotowe automatyzacje lub twórz nowe przepływy bezpośrednio przy użyciu AI.',
    closeTooltip: 'Zamknij (Esc)',
    tabTemplates: 'Biblioteka szablonów ({{count}})',
    tabGenerator: 'Generator workflow AI',
    tabJson: 'Własny JSON / n8n',
    nodesEdgesStats: '{{nodes}} węzłów · {{edges}} połączeń',
    copyJsonTooltip: 'Kopiuj JSON workflow',
    copiedBtn: 'Skopiowano',
    jsonBtn: 'JSON',
    insertToChatTooltip: 'Wstaw do czatu jako wiadomość / prompt',
    inChatBtn: 'Do czatu',
    openInStudioTooltip: 'Natychmiast otwiera Workflow Studio i ładuje szablon na płótno',
    openWorkflowBtn: 'Otwórz workflow w Studio',
    modelBarLabel: 'Model architekta AI:',
    selectEndpointTooltip: 'Wybierz punkt końcowy AI',
    modelSelectBadge: 'Model:',
    modelSelectTooltip: 'Wybrany model: {{model}}',
    promptLabel: 'Opisz pożądaną automatyzację / pipeline:',
    promptPlaceholder: "np. 'Odczytaj plik źródłowy, przeanalizuj luki bezpieczeństwa przez AI i zapisz raport Markdown' lub 'Webhook odbiera dane, AI tłumaczy tekst i przekazuje do API'...",
    suggestionsLabel: 'Sugestie:',
    suggestions: [
      'Pipeline przeglądu kodu i auto-dokumentacji',
      'Transformator Webhook do REST API',
      'Przepływ treści social media i Image Studio',
      'Analiza błędów i powiadomienie na czacie'
    ],
    fallbackAlternativeBtn: 'Wygeneruj szablon offline jako alternatywę →',
    streamingBanner: '⚡ AI generuje węzły VibeFlow...',
    architectFooter: 'Architekt: {{model}}',
    selectModelPrompt: 'Wybierz model',
    cancelBtn: 'Anuluj',
    generateAiBtn: 'Wygeneruj workflow za pomocą AI',
    generatedNodesEdges: '{{nodes}} węzłów · {{edges}} krawędzi',
    copyClipboardTooltip: 'Kopiuj JSON do schowka',
    customJsonLabel: 'Wklej tutaj definicje workflow n8n JSON lub VibeFlow:',
    customJsonPlaceholder: '{ "name": "Mój Workflow", "nodes": [...], "connections": {...} }',
    validateBtn: 'Sprawdź składnię i węzły',
    loadIntoStudioBtn: 'Załaduj workflow do Studio',
    validWorkflowSummary: 'Wykryto prawidłowy workflow: {{name}} z {{nodes}} węzłami i {{edges}} połączeniami.',
    validationErrorPrefix: 'Błąd walidacji: {{error}}',
    emptyPromptError: 'Wpisz opis pożądanego przepływu pracy.',
    missingEndpointError: 'Brak skonfigurowanego prawidłowego punktu końcowego AI. Sprawdź ustawienia punktów końcowych.',
    userPromptTemplate: 'Utwórz workflow VibeFlow dla następującego wymagania:\n\n"{{prompt}}"\n\nZwróć wyłącznie prawidłowy kod JSON VibeFlow.',
    noNodesError: 'Odpowiedź AI nie zawierała żadnych prawidłowych węzłów workflow.',
    abortedError: 'Generowanie anulowane.',
    aiGenerationError: 'Błąd generowania AI: {{error}}',
    unknownError: 'Nieznany błąd',
    fallbackError: 'Błąd trybu zapasowego: {{error}}',
    fallbackNodes: {
      inboundWebhook: 'Przychodzący Webhook',
      manualStart: 'Start ręczny',
      readSourceFile: 'Odczytaj plik źródłowy',
      httpApiCall: 'Wywołanie HTTP API',
      aiProcessingAgent: 'Agent przetwarzania AI',
      saveResult: 'Zapisz wynik',
      promptInputTemplate: '{{prompt}}\n\nWejście: {{input}}',
      outputContentTemplate: '# 🚀 Wynik Workflow\n\n{{input}}',
      workflowNamePrefix: 'Workflow: {{name}}'
    },
    generatorSystemPrompt: `Jesteś wyspecjalizowanym architektem workflow AI dla Mosaicoder / VibeFlow Hub.
Twoim zadaniem jest wygenerowanie kompletnego, prawidłowego i gotowego do uruchomienia przepływu pracy w formacie JSON na podstawie opisu w języku naturalnym.

ODPOWIEDZ WYŁĄCZNIE OBIEKTEM JSON (ujętym w blok kodu \`\`\`json ... \`\`\` lub jako czysty JSON). Żadnych wyjaśnień wstępnych ani końcowych poza JSON-em.

JSON musi mieć dokładnie tę strukturę VibeFlow:
{
  "name": "Zwięzła nazwa przepływu pracy",
  "description": "Krótkie wyjaśnienie przebiegu i węzłów",
  "nodes": [
    {
      "id": "node-1",
      "type": "triggerNode",
      "position": { "x": 80, "y": 180 },
      "data": {
        "label": "Start / Wyzwalacz",
        "triggerType": "manual"
      }
    },
    {
      "id": "node-2",
      "type": "llmNode",
      "position": { "x": 380, "y": 180 },
      "data": {
        "label": "Analiza i transformacja AI",
        "prompt": "Instrukcja dla AI...",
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

Dostępne typy węzłów (wybierz najlepiej pasujące):
1. "triggerNode": Węzeł startowy (triggerType: "manual" | "webhook" | "schedule"). Każdy workflow MUSI zaczynać się od triggerNode!
2. "llmNode": Prompt AI / generowanie LLM (data: label, prompt, model, role, temperature).
3. "fileNode": Odczyt lub zapis pliku (data: label, mode: "read" | "write" | "append", filePath, content).
4. "chatNode": Wysłanie wiadomości na czat lub pobranie danych z czatu (data: label, message, sender).
5. "studioNode": Generowanie obrazu, dźwięku lub wideo (data: label, studioType: "image" | "music" | "video", prompt, model).
6. "httpNode": Wywołanie REST API / wysłanie webhooka (data: label, method: "GET" | "POST" | "PUT", url, headers, body).
7. "logicNode": Rozgałęzienie / warunek / filtr (data: label, condition, operator, value).
8. "codeNode": Transformacja JavaScript (data: label, code: "return items.map(...)").

Ważne zasady formatowania i układu:
- Workflow musi mieć co najmniej 2 węzły i co najmniej 1 połączenie (edge).
- Pierwszy węzeł musi być typu triggerNode (np. id: "node-1", position { x: 80, y: 180 }).
- Kolejne węzły należy rozmieszczać poziomo wzdłuż osi X (np. węzeł 2: x: 380, węzeł 3: x: 680, węzeł 4: x: 980, y: 180), aby uzyskać czysty układ poziomy.
- Każda krawędź (edge) musi mieć prawidłowe pola "source" (ID węzła źródłowego) i "target" (ID węzła docelowego).
- Wszystkie nazwy węzłów (label), nazwa, opis i prompty powinny być sformułowane po polsku i dopasowane do kontekstu zapytania użytkownika.`
  },
  edgeStyle: {
    adjustTooltip: 'Dostosuj styl połączeń',
    behaviorHeading: 'Zachowanie połączeń',
    modes: {
      n8n: {
        title: 'Standard n8n',
        desc: 'Płynne, bezpośrednie krzywe Beziera (jak w oryginale n8n)',
        badge: 'Zalecane'
      },
      smart: {
        title: 'Inteligentne omijanie',
        desc: 'Omija blokujące karty w zewnętrznym korytarzu'
      }
    }
  },
  layout: {
    arrangeTooltip: 'Automatycznie rozmieść węzły',
    arrangeBtn: 'Rozmieść',
    modeHeading: 'Tryb sortowania i układu',
    modes: {
      LR: {
        title: 'Wyrównaj poziomo',
        desc: 'Lewo ➔ Prawo (standard Make.com i n8n)'
      },
      TB: {
        title: 'Wyrównaj pionowo',
        desc: 'Góra ➔ Dół (klasyczne drzewo decyzyjne)'
      },
      TIERED: {
        title: 'Według faz / kolumn',
        desc: 'Wyzwalacze, logika, AI i wyjście wyraźnie oddzielone'
      },
      GRID: {
        title: 'Kompaktowa siatka',
        desc: 'Uporządkowanie macierzowe wszystkich węzłów'
      }
    }
  },
  importModal: {
    parseError: 'Błąd podczas parsowania przepływu pracy.',
    readError: 'Nie udało się odczytać pliku.',
    title: 'Importuj przepływ pracy (n8n i VibeFlow)',
    subtitle: 'Obsługuje natywne przepływy pracy n8n (.json) oraz potoki Mosaicoder',
    tabPaste: 'Wklej JSON (Kopiuj-Wklej)',
    tabFile: 'Prześlij plik (.json)',
    tabTemplates: 'Szablony',
    pasteLabel: 'Wklej tutaj kod JSON swojego przepływu pracy n8n:',
    dropTitle: 'Przeciągnij swój plik n8n .json tutaj',
    dropSubtitle: 'lub wybierz plik z dysku twardego',
    selectFileBtn: 'Wybierz plik',
    templatesSubtitle: 'Wybierz gotowy do użycia szablon:',
    loadBtn: 'Wczytaj',
    cancelBtn: 'Anuluj',
    importBtn: 'Importuj',
    samples: {
      review: {
        name: 'Przegląd kodu AI i auto-dokumentacja',
        desc: 'Odczytuje plik projektu, zleca LLM napisanie dokumentacji i zapisuje ją jako DOCS.md',
        workflowName: 'Przegląd kodu AI',
        startNode: 'Start',
        readNode: 'Odczytaj komponent',
        aiNode: 'Dokumentacja AI',
        writeNode: 'Zapisz DOCS.md',
        prompt: 'Napisz krótką dokumentację Markdown dla tego komponentu:\n\n{{input}}'
      },
      webhook: {
        name: 'Przekaźnik Webhook do HTTP',
        desc: 'Odbiera dane przez webhook, filtruje według statusu i przekazuje do zewnętrznego REST API',
        workflowName: 'Przekaźnik filtra Webhook',
        webhookNode: 'Przychodzący Webhook',
        checkNode: 'Walidacja',
        forwardNode: 'Przekazanie do zdalnego API'
      }
    }
  },
  palette: {
    title: 'Bloki (Węzły)',
    hint: 'Klik / Przeciągnij',
    addTooltip: 'Kliknij, aby dodać lub przeciągnij na płótno',
    categories: {
      trigger: 'Wyzwalacze i Start',
      chat: '💬 Czat i dialog',
      code: '💻 Kod i system plików',
      ai: 'AI i modele',
      studio: '🎨 Studio obrazów i media',
      logic: 'Logika i transformacja',
      layout: 'Sekcje i układ'
    },
    items: {
      manualTrigger: { label: 'Wyzwalacz ręczny', nodeLabel: 'Wyzwalacz startu' },
      webhookTrigger: { label: 'Wyzwalacz Webhook', nodeLabel: 'Przychodzący Webhook' },
      chatSend: {
        label: 'Wyślij wiadomość na czat',
        nodeLabel: 'Wyślij na czat',
        sender: 'Bot przepływu pracy',
        template: '⚡ Wynik przepływu pracy:\n\n{{input}}'
      },
      chatInput: {
        label: 'Poproś o dane z czatu',
        nodeLabel: 'Wejście czatu',
        sender: 'Użytkownik',
        prompt: 'Podaj dane wejściowe'
      },
      readActiveEditor: { label: 'Odczytaj aktywny plik edytora', nodeLabel: 'Odczytaj z edytora' },
      writeActiveEditor: { label: 'Zapisz w edytorze', nodeLabel: 'Wstaw do edytora' },
      readFile: { label: 'Odczytaj plik (Obszar roboczy)', nodeLabel: 'Odczytaj plik' },
      writeFile: { label: 'Zapisz plik (Obszar roboczy)', nodeLabel: 'Zapisz plik' },
      llmText: {
        label: 'Utwórz tekst (Czat / AI)',
        nodeLabel: 'Utwórz tekst (Czat)',
        prompt: 'Przetwórz następujące dane wejściowe: {{input}}'
      },
      studioImage: { label: 'Utwórz obraz (Image Studio)', nodeLabel: 'Utwórz obraz' },
      studioVoice: { label: 'Voice Studio (Tekst na mowę)', nodeLabel: 'Voice Studio' },
      studioMusic: { label: 'Music Studio (Pętla audio)', nodeLabel: 'Music Studio' },
      logicCondition: { label: 'Warunek If / Else', nodeLabel: 'Warunek' },
      codeSandbox: { label: 'Piaskownica JavaScript', nodeLabel: 'Transformacja JS' },
      httpRequest: { label: 'Żądanie HTTP', nodeLabel: 'Żądanie HTTP' },
      section: { label: 'Sekcja tła', nodeLabel: 'Krok: Sekcja' }
    }
  },
  rolesModal: {
    defaultRoleName: 'Rola domyślna (Model globalny)',
    newRoleDefaultName: 'Nowa rola',
    confirmReset: 'Czy chcesz usunąć wszystkie niestandardowe role i przywrócić rolę domyślną?',
    title: 'Role AI i przypisanie modeli',
    subtitle: 'Wybierz globalny model domyślny lub utwórz własne role z umiejętnościami (prompt) i zakazami (prompt negatywny).',
    newRoleTooltip: 'Utwórz nową rolę AI',
    newRoleBtn: 'Nowa rola',
    resetTooltip: 'Przywróć domyślne',
    defaultBadge: 'Domyślna',
    defaultDesc: 'Używana dla wszystkich węzłów AI, które nie mają przypisanej specjalnej roli.',
    roleNamePlaceholder: 'Nazwa roli (np. Tłumacz, Optymalizator SQL)',
    customBadge: 'Niestandardowa',
    deleteRoleTooltip: 'Usuń rolę',
    endpointLabel: 'Dostawca / Endpoint',
    defaultEndpointOption: 'Domyślny endpoint',
    assignedModelLabel: 'Przypisany model',
    approvedCount: '({{count}} zatwierdzonych)',
    searchModelPlaceholder: 'Szukaj modelu...',
    positivePromptLabel: 'Umiejętności i zadania (Prompt) – co rola powinna robić',
    positivePromptPlaceholder: 'Opisz zadania, ton, formatowanie i umiejętności tej roli...',
    negativePromptLabel: 'Ograniczenia i zakazy (Prompt negatywny) – czego rola NIE może robić',
    negativePromptPlaceholder: "Czego należy bezwzględnie unikać (np. 'Nie pisz wstępu', 'Nigdy nie generuj kodu bez typów', 'Nie zakładaj zewnętrznych API')...",
    savedSuccess: '✓ Role zapisane pomyślnie!',
    cancelBtn: 'Anuluj',
    saveBtn: 'Zapisz',
    saveAndApplyBtn: 'Zapisz i zastosuj'
  },
  drawer: {
    title: 'Ustawienia węzła',
    labelField: 'Nazwa wyświetlana (Etykieta)',
    triggerType: 'Typ wyzwalacza',
    triggerOptions: {
      manual: 'Ręczny (Przycisk Uruchom)',
      webhook: 'Webhook HTTP',
      schedule: 'Harmonogram / Cron',
      chat: 'Polecenie czatu (/flow)'
    },
    httpMethod: 'Metoda HTTP',
    webhookPath: 'Ścieżka Webhook',
    cronExpression: 'Wyrażenie Cron',
    assignedRole: 'Przypisana rola AI',
    customRoleOption: '🛠️ Niestandardowa / Ręczna',
    defaultRoleOption: '⭐ {{name}} ({{model}})',
    customRoleEntry: '🎭 {{name}} ({{model}})',
    globalModelFallback: 'Globalny',
    noModelFallback: 'Brak modelu',
    modelLabel: 'Model',
    assignedTag: '(przypisany)',
    approvedCount: '({{count}} zatwierdzonych)',
    searchModelPlaceholder: 'Szukaj modelu...',
    systemPrompt: 'Prompt systemowy',
    systemPromptPlaceholder: 'Instrukcje roli...',
    userPromptLabel: 'Prompt użytkownika (z symbolem zastępczym {{input}})',
    userPromptPlaceholder: 'Przeanalizuj następujące dane wejściowe: {{input}}',
    modeLabel: 'Tryb',
    readBtn: 'Odczyt',
    writeBtn: 'Zapis',
    useActiveEditor: '💻 Użyj aktywnego pliku edytora (Na żywo)',
    filePathLabel: 'Ścieżka pliku w projekcie',
    filePathPlaceholder: 'np. src/components/MyComponent.jsx',
    sendMessageBtn: 'Wyślij wiadomość',
    requestInputBtn: 'Poproś o dane',
    senderName: 'Nazwa nadawcy',
    senderPlaceholder: 'Bot przepływu pracy',
    messageTemplateLabel: 'Szablon wiadomości (z {{input}})',
    messageTemplatePlaceholder: '⚡ Wynik przepływu pracy:\n\n{{input}}',
    httpMethodLabel: 'Metoda',
    urlLabel: 'URL',
    urlPlaceholder: 'https://api.example.com/v1',
    logicExprLabel: 'Warunek JavaScript (zwraca true/false)',
    logicExprPlaceholder: 'Boolean(input.data)',
    jsFunctionLabel: 'Funkcja JavaScript',
    jsFunctionPlaceholder: 'return { processed: true, ...input };',
    studioTypeLabel: 'Typ studia',
    studioOptions: {
      image: '🎨 Image Studio (Tekst na obraz)',
      voice: '🎙️ Voice Studio (Tekst na mowę)',
      music: '🎵 Music Studio (Generator pętli)',
      video: '🎬 Video Studio'
    },
    apiEndpointLabel: 'Endpoint API',
    defaultImageApi: 'Domyślny (Image Studio API)',
    imageModelLabel: 'Model obrazu',
    imageModelPlaceholder: 'Wybierz model obrazu...',
    resolutionLabel: 'Rozdzielczość / Proporcje',
    sizes: {
      square: '1:1 Kwadrat (1024x1024)',
      landscape: '16:9 Poziomo (1280x720)',
      portrait: '9:16 Pionowo (720x1280)'
    },
    studioPromptLabel: 'Prompt studia (z {{input}})',
    studioPromptPlaceholder: 'Prompt dla studia (np. {{input}})...',
    sectionLocked: 'Sekcja zablokowana',
    sectionMovable: 'Sekcja ruchoma',
    sectionLockedDesc: 'Nie można przesuwać ani zmieniać rozmiaru',
    sectionMovableDesc: 'Swobodnie przesuwana na płótnie',
    unlockSectionTooltip: 'Odblokuj sekcję',
    lockSectionTooltip: 'Zablokuj sekcję',
    colorThemeLabel: 'Kolor / Motyw',
    colors: {
      slate: 'Łupkowy szary',
      blue: 'Błękit oceanu',
      emerald: 'Szmaragdowa zieleń',
      purple: 'Fiolet',
      amber: 'Bursztyn',
      rose: 'Rubinowa czerwień'
    },
    widthPx: 'Szerokość (px)',
    heightPx: 'Wysokość (px)',
    notesLabel: 'Notatki i instrukcje (Markdown)',
    notesPlaceholder: '## Wpisz tutaj instrukcje kroków lub notatki (Markdown)...',
    deleteBtn: 'Usuń'
  },
  edges: {
    adjustColorTooltip: 'Dostosuj kolor połączenia',
    colorHeading: 'Kolor połączenia',
    presets: {
      emerald: 'Szmaragdowy',
      cyan: 'Cyjan',
      indigo: 'Indygo',
      purple: 'Fioletowy',
      amber: 'Bursztynowy',
      rose: 'Różany',
      blue: 'Niebieski',
      slate: 'Łupkowy'
    },
    customColor: 'Własny',
    resetColorTooltip: 'Przywróć gradient 50/50 źródło-cel',
    autoResetBtn: '50/50 Auto',
    deleteEdgeTooltip: 'Usuń linię połączenia'
  },
  nodes: {
    chat: {
      sendTitle: 'Wiadomość na czat',
      inputTitle: 'Wejście czatu',
      sendSubtitle: 'Wyjście czatu',
      inputSubtitle: 'Wejście czatu',
      defaultSender: 'Bot przepływu pracy'
    },
    code: {
      defaultTitle: 'Kod JavaScript',
      subtitle: 'Piaskownica transformacji'
    },
    file: {
      activePath: '💻 Aktywny plik edytora',
      writeEditorTitle: 'Zapisz w edytorze',
      readEditorTitle: 'Odczytaj z edytora',
      writeFileTitle: 'Zapisz plik',
      readFileTitle: 'Odczytaj plik',
      editorLiveSubtitle: 'Edytor kodu na żywo',
      workspaceWriteSubtitle: 'Zapis w obszarze roboczym',
      workspaceReadSubtitle: 'Odczyt z obszaru roboczego'
    },
    http: {
      defaultTitle: 'Żądanie HTTP',
      subtitle: 'REST API / Webhook'
    },
    llm: {
      roleTitlePrefix: 'AI: {{name}}',
      defaultTitle: 'Utwórz tekst (Czat)',
      roleBadgePrefix: 'Rola: {{name}}',
      chatModelLabel: 'Model czatu:',
      customEndpointTooltip: 'Własny endpoint: {{name}}',
      customApiFallback: 'Własne API',
      chatApiLabel: 'Chat API',
      selectModelTooltip: 'Wybierz model do generowania tekstu',
      defaultPromptPreview: 'Przeanalizuj {{input}}',
      roles: {
        planner: 'Architekt',
        coder: 'Główny programista',
        reviewer: 'Recenzent',
        security: 'Bezpieczeństwo',
        tester: 'Tester',
        fast: 'Router'
      }
    },
    logic: {
      trueLabel: 'Prawda',
      falseLabel: 'Fałsz',
      defaultTitle: 'Warunek (If/Else)',
      subtitle: 'Rozgałęzienie warunkowe'
    },
    n8nGeneric: {
      paramsSaved: 'Parametry zapisane'
    },
    section: {
      expandTooltip: 'Rozwiń sekcję',
      collapseTooltip: 'Zwiń sekcję',
      editTitleTooltip: 'Kliknij, aby edytować tytuł',
      nodesHidden_one: 'Ukryto {{count}} węzeł',
      nodesHidden_other: 'Ukryto {{count}} węzłów',
      lockedBadge: 'Zablokowana',
      lockedTooltip: 'Sekcja jest zablokowana i nie można jej przesuwać',
      unlockTooltip: 'Odblokuj sekcję (pozwól na przesuwanie)',
      lockTooltip: 'Zablokuj sekcję (zablokuj przesuwanie)',
      adjustColorTooltip: 'Dostosuj kolor sekcji',
      deleteTooltip: 'Usuń sekcję',
      emptyDropHint: 'Sekcja: Przeciągnij karty tutaj, aby zgrupować',
      sectionPrefix: 'Sekcja: {{title}}',
      themes: {
        slate: 'Łupkowy szary',
        blue: 'Błękit oceanu',
        emerald: 'Szmaragdowa zieleń',
        purple: 'Królewski fiolet',
        amber: 'Bursztynowy / Ciepły',
        rose: 'Rubinowa czerwień'
      }
    },
    studio: {
      imageModelLabel: 'Model obrazu:',
      customEndpointTooltip: 'Własny endpoint: {{name}}',
      customApiFallback: 'Własne API',
      imageApiLabel: 'Image Studio API',
      selectModelTooltip: 'Wybierz model do generowania obrazów',
      promptPrefix: 'Prompt: {{prompt}}',
      defaultPrompt: 'Utwórz prompt z danych wejściowych ({{input}})',
      configs: {
        image: { title: 'Image Studio', subtitle: 'Tekst na obraz / Płótno' },
        chat: { title: 'Chat Studio', subtitle: 'Mostek PartnerChat' },
        voice: { title: 'Voice Studio', subtitle: 'Tekst na mowę (TTS)' },
        music: { title: 'Music Studio', subtitle: 'Generator pętli i audio' },
        video: { title: 'Video Studio', subtitle: 'Generator tekstu na wideo' }
      }
    },
    trigger: {
      defaultTitle: 'Wyzwalacz',
      eventSuffix: 'Zdarzenie {{type}}',
      subtitles: {
        manual: 'Uruchamia się po kliknięciu Uruchom',
        chat: 'Polecenie /flow na czacie'
      }
    }
  },
  studio: {
    initialNodes: {
      manualStart: 'Start ręczny',
      ideaGenerator: 'Generator pomysłów AI',
      ideaPrompt: 'Wygeneruj 3 kreatywne funkcje dla tej aplikacji webowej. Wejście: {{input}}',
      saveResult: 'Zapisz wynik',
      ideaContent: '# 💡 Wygenerowane pomysły\n\n{{input}}'
    },
    layoutLabels: {
      LR: 'Poziomo',
      TB: 'Pionowo',
      TIERED: 'Kolumny faz',
      GRID: 'Kompaktowa siatka'
    },
    defaultTitle: 'Mój pierwszy przepływ pracy',
    untitled: 'Bez nazwy',
    myWorkflow: 'Mój przepływ pracy',
    newWorkflow: 'Nowy przepływ pracy',
    generatedWorkflow: 'Wygenerowany przepływ pracy',
    stats: '({{nodes}} węzłów, {{edges}} krawędzi)',
    runBtn: 'Uruchom',
    stopBtn: 'Zatrzymaj',
    saveBtn: 'Zapisz',
    saveTooltip: 'Zapisz ten przepływ pracy (Ctrl+S)',
    templatesBtn: 'Szablony i generator AI',
    templatesTooltip: 'Przeglądaj szablony przepływów lub wygeneruj nowy przez AI na żywo',
    rolesBtn: 'Role AI i modele',
    rolesTooltip: 'Określ, który model AI odpowiada za daną rolę w przepływie',
    importBtn: 'Import n8n',
    importTooltip: 'Importuj przepływy n8n lub szablony',
    exportBtn: 'Eksport (n8n)',
    exportTooltip: 'Eksportuj jako JSON zgodny z n8n',
    addSectionBtn: '+ Sekcja',
    addSectionTooltip: 'Utwórz nową sekcję tła',
    undoTooltip: 'Cofnij (Ctrl + Z)',
    redoTooltip: 'Ponów (Ctrl + Y)',
    resetTooltip: 'Resetuj przepływ pracy',
    removedBanner: 'usunięto.',
    restoreBtn: 'Przywróć',
    consoleTitle: 'Dziennik wykonania na żywo ({{count}})',
    statusRunning: 'Działa...',
    statusSuccess: 'Zakończono',
    statusError: 'Błąd',
    emptyConsole: 'Nie rozpoczęto jeszcze żadnego wykonania. Kliknij „Uruchom” powyżej.',
    logs: {
      undo: '↩️ Cofnięto: {{desc}}',
      redo: '↪️ Ponowiono: {{desc}}',
      actionFallback: 'Akcja',
      rolesApplied: '✨ Role AI pomyślnie zastosowane do węzłów!',
      nodeAdded: 'Dodano węzeł "{{label}}"',
      nodeDeletedSnapshot: 'Usunięto węzeł "{{name}}"',
      nodeDeletedLabel: 'Węzeł "{{name}}"',
      nodeDeleted: '🗑️ Usunięto węzeł "{{name}}" (przywróć przez Ctrl+Z)',
      edgeDeletedSnapshot: 'Usunięto linię połączenia',
      edgeDeletedLabel: 'Linia połączenia',
      edgeDeleted: '✂️ Usunięto linię połączenia (przywróć przez Ctrl+Z)',
      edgeColorSnapshot: 'Zmieniono kolor połączenia',
      edgeColorChanged: '🎨 Zaktualizowano kolor połączenia ({{color}})',
      edgeColorReset: '🎨 Przywrócono gradient 50/50 kolorów połączenia',
      edgeStyleChanged: '⚡ Zmieniono styl połączeń na "{{mode}}"',
      sectionAddedSnapshot: 'Dodano sekcję tła',
      sectionDefaultLabel: 'Krok {{count}}: Sekcja tła',
      sectionCreated: '📁 Utworzono nową sekcję tła',
      sectionLocked: '🔒 Sekcja zablokowana (pozycja stała)',
      sectionUnlocked: '🔓 Sekcja odblokowana (ponownie ruchoma)',
      nodesDeletedSnapshot: 'Usunięto węzły ({{names}})',
      nodesDeletedLabel: 'Węzły ({{names}})',
      nodesDeleted: '🗑️ Usunięto węzły ({{names}}) (przywróć przez Ctrl+Z)',
      edgesDeletedSnapshot: 'Usunięto {{count}} połączeń',
      edgesDeletedLabel: '{{count}} połączeń',
      edgesDeleted: '✂️ Usunięto {{count}} połączeń (przywróć przez Ctrl+Z)',
      autoSorted: '📐 Przepływ uporządkowany automatycznie ({{mode}})',
      started: '🚀 Uruchamianie przepływu "{{title}}"...',
      nodeStarted: '▶ Rozpoczęto wykonywanie: {{label}}',
      nodeCompleted: '✓ Ukończono: {{label}}',
      nodeError: '✗ Błąd w węźle {{nodeId}}: {{error}}',
      completedSuccess: '🎉 Przepływ "{{title}}" zakończony pomyślnie!',
      completedError: '❌ Przepływ przerwany z błędami: {{error}}',
      stoppedByUser: 'Przepływ pracy zatrzymany przez użytkownika.',
      resetSnapshot: 'Zresetowano przepływ pracy',
      resetDone: 'Przywrócono domyślny szablon przepływu (przywróć przez Ctrl+Z)',
      importSnapshot: 'Zaimportowano nowy przepływ pracy',
      imported: '📥 Przepływ "{{name}}" wczytany pomyślnie ({{count}} węzłów).',
      saved: '💾 Przepływ "{{name}}" zapisany pomyślnie!',
      fromChat: '⚡ Przepływ "{{name}}" przejęty z czatu!',
      opened: '📂 Otwarto przepływ "{{name}}"!',
      newInitialized: '✨ Zainicjowano nowy przepływ pracy.',
      readCodeLabel: 'Odczytaj kod ({{file}})',
      fileLoaded: '⚡ Wczytano plik "{{filePath}}" do przepływu "{{name}}"!',
      exported: '💾 Wyeksportowano przepływ jako "{{filename}}" (zgodny z n8n)',
      loadedFromModal: '✨ Przepływ "{{name}}" pomyślnie załadowany do studia!',
      edgeCreatedSnapshot: 'Utworzono linię połączenia',
      sectionToggleSnapshot: 'Sekcja rozwinięta/zwinięta',
      sectionLockSnapshot: 'Sekcja zablokowana/odblokowana',
      autoLayoutSnapshot: 'Auto-układ: {{mode}}'
    },
    confirmReset: 'Czy chcesz przywrócić bieżący przepływ pracy do szablonu domyślnego?',
    exportError: 'Błąd eksportu: {{error}}'
  },
  storage: {
    defaultWorkflowName: 'Mój pierwszy przepływ pracy',
    startTriggerLabel: 'Wyzwalacz startu',
    aiAssistantLabel: 'Asystent AI',
    aiAssistantPrompt: 'Podsumuj zwięźle następujące dane wejściowe:\n\n{{input}}',
    sendToChatLabel: 'Wynik na czat',
    defaultSender: 'Bot przepływu pracy',
    defaultChatTemplate: '⚡ Wynik przepływu pracy:\n\n{{input}}',
    untitledWorkflow: 'Przepływ bez nazwy',
    newWorkflow: 'Nowy przepływ pracy'
  },
  runner: {
    abortedByUser: 'Przepływ pracy przerwany przez użytkownika.'
  },
  adapter: {
    invalidJson: 'Nieprawidłowy format JSON: {{error}}',
    invalidObject: 'Nie przekazano prawidłowego obiektu przepływu pracy.',
    importedName: 'Zaimportowany przepływ n8n',
    noNodesFound: 'W przekazanym JSON nie znaleziono żadnych węzłów.',
    manualDesc: 'Ręczne uruchomienie kliknięciem',
    webhookDesc: 'Webhook ({{method}})',
    scheduleDesc: 'Wyzwalacz czasowy',
    defaultPromptText: 'Przeanalizuj dane wejściowe i wygeneruj wynik.',
    defaultSystemPrompt: 'Jesteś pomocnym asystentem AI.',
    logicDesc: 'Rozgałęzienie (Prawda / Fałsz)',
    defaultJsComment: '// Zwrot danych dla kolejnych węzłów',
    chatDefaultLabel: 'Wiadomość na czat',
    defaultSender: 'Bot przepływu pracy',
    importedNodeDesc: 'Zaimportowany węzeł n8n ({{type}})',
    defaultExportName: 'Wyeksportowany przepływ Mosaicoder'
  },
  executors: {
    defaultPromptTemplate: 'Podsumuj następujące dane wejściowe: {{input}}',
    defaultSystemPrompt: 'Jesteś inteligentnym asystentem przepływu pracy.',
    constraintsHeader: '[WAŻNE OGRANICZENIA / ZAKAZY - CZEGO NIE WOLNO ROBIĆ]:',
    mockLlmText: '[Workflow Mock LLM] Wygenerowana odpowiedź dla wejścia ({{model}}):\nAnaliza zakończona. (Uwaga: Podaj klucz API w Ustawieniach dla prawdziwego AI na żywo).',
    simulatedTag: '{{model}} (Symulacja)',
    demoFileContent: '[Zawartość demo dla {{filePath}}]\nFolder projektu nie jest jeszcze otwarty w obszarze roboczym.',
    fileNotFound: 'Nie znaleziono pliku: {{filePath}}',
    codeNodeError: 'Błąd w węźle kodu JavaScript: {{error}}',
    workflowImageTitle: '🎨 Obraz przepływu pracy',
    defaultSender: 'Bot przepływu pracy',
    workflowStepDone: '[Krok przepływu ukończony]'
  }
};
