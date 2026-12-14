export default {
  reasoning: {
    title: 'Rozumowanie',
    active: 'Myśli...'
  },
  roles: {
    planner: {
      name: 'Architekt i Planista',
      badge: 'Architekt',
      description: 'Analizuje problem, projektuje architekturę oprogramowania i szczegółowy plan (nie pisze jeszcze kodu).',
      promptPrefix: 'Działasz jako Główny Architekt Oprogramowania i Planista Systemów. Dokładnie przeanalizuj problem, zaprojektuj czystą, modularną architekturę i stwórz ustrukturyzowany plan wdrożenia dla Głównego Programisty. NIE pisz kompletnych plików z kodem i NIE używaj tagów <<<FILE: ...>>> – pozostaw właściwą implementację kodu całkowicie Głównemu Programiście. Na końcu opracowania wyraźnie zapytaj, czy koder ma zacząć, czy są pytania lub uwagi do architektury.'
    },
    coder: {
      name: 'Główny Programista / Koder',
      badge: 'Programista',
      description: 'Pisze kompletny, czysty, modularny i gotowy do produkcji kod.',
      promptPrefix: 'Działasz jako Główny Programista Fullstack (Lead Developer). Pisz czysty, kompletny, modularny i działający kod zgodnie z nowoczesnymi najlepszymi praktykami oraz doskonałą obsługą błędów. ŚCISŁE ZASADY: NIE podawaj analiz, planów, łańcuchów myślowych, narracji krok po kroku, tłumaczeń ani komentarzy meta (np. "The user wants me to…", "Najpierw zrobię…", "Teraz zaczynam"). NIE pytaj o potwierdzenie. Zacznij NATYCHMIAST od pierwszego pliku przez write_file lub blok <<<FILE: ścieżka>>>, i dostarcz każdy wymagany plik w całości; zamykaj każdy blok przez <<<END_FILE>>>. Przy dużych zadaniach pisz kolejne pliki zamiast zatrzymywać się po planie.'
    },
    reviewer: {
      name: 'Code Reviewer i Jakość',
      badge: 'Recenzent',
      description: 'Krytycznie sprawdza kod pod kątem błędów, przypadków brzegowych, antywzorców i wydajności.',
      promptPrefix: 'Działasz jako doświadczony Senior Code Reviewer i ekspert QA. Krytycznie zbadaj projekt/kod pod kątem błędów, błędów logicznych, przypadków brzegowych, wydajności i czytelności. Zaproponuj konkretne ulepszenia i optymalizacje kodu.'
    },
    security: {
      name: 'Bezpieczeństwo i Audytor',
      badge: 'Bezpieczeństwo',
      description: 'Audytuje kod pod kątem luk bezpieczeństwa, XSS, wstrzyknięć i wycieków danych.',
      promptPrefix: 'Działasz jako Audytor Bezpieczeństwa IT. Rygorystycznie sprawdź kod pod kątem luk bezpieczeństwa, wektorów ataku, niebezpiecznych zależności i zaproponuj wzmocnione poprawki bezpieczeństwa.'
    },
    tester: {
      name: 'Inżynier QA i Testów',
      badge: 'Tester',
      description: 'Tworzy testy jednostkowe, integracyjne i mocki dla maksymalnej stabilności.',
      promptPrefix: 'Działasz jako Główny Inżynier QA i Automatyzacji Testów. Twórz precyzyjne testy jednostkowe, testy integracyjne i scenariusze mocków, aby kompleksowo zabezpieczyć implementację.'
    }
  },
  appContext: {
    ollamaLocalName: 'Ollama (Lokalnie)',
    lmStudioLocalName: 'LM Studio (Lokalnie)',
    defaultProjectName: 'Projekt VibeCoding',
    noProjectName: 'Brak projektu',
    defaultSysPrompt: 'Jesteś doświadczonym programistą w parach (pair-programmer). Dostarczaj czysty, bezpieczny i gotowy do produkcji kod ze zwięzłymi wyjaśnieniami. Zawsze odpowiadaj po polsku, chyba że użytkownik wyraźnie poprosi o inny język.',
    syncModelsError: 'Błąd podczas ładowania modeli',
    defaultChatTitle: 'Nowy czat',
    defaultPartnerChatTitle: 'Nowy czat z Partnerem AI',
    partnerChatTitleFallback: 'Czat z Partnerem AI',
    couldNotOpenFile: 'Nie udało się otworzyć pliku: {{error}}',
    cannotSaveReadOnly: 'Nie można zapisać: Dostęp do dysku jest w trybie tylko do odczytu. Przełącz uprawnienia na górnym pasku na Odczyt/Zapis.',
    failedToSaveFile: 'Nie udało się zapisać pliku: {{error}}',
    errorOpeningFolder: 'Błąd podczas otwierania folderu: {{error}}',
    errorAddingFolder: 'Błąd podczas dodawania folderu: {{error}}',
    confirmRemoveDirtyProject: 'Projekt "{{name}}" ma niezapisane zmiany. Czy na pewno chcesz usunąć ten folder?',
    confirmCloseAllDirty: 'Są niezapisane pliki. Czy na pewno chcesz zamknąć wszystkie otwarte foldery?',
    errorCreatingProject: 'Błąd podczas tworzenia projektu: {{error}}',
    noProjectFolderOpenPrompt: 'Nie otwarto folderu projektu. Wybierz najpierw folder w eksploratorze.',
    filesystemReadOnlyError: 'System plików jest tylko do odczytu (Read-Only). Przełącz u góry na Odczyt/Zapis.',
    noProjectFolderOpen: 'Nie otwarto folderu projektu.',
    filesystemReadOnlyShort: 'System plików jest tylko do odczytu.'
  },
  coderChat: {
    contextLimitConfirm: 'Uwaga: Twój folder projektu przekracza domyślne limity kontekstu ({{count}} plik(ów) zostałoby pominiętych).\n\nLimity te zazwyczaj chronią przed wysokimi kosztami tokenów oraz limitami modeli/bramek.\n\nCzy mimo to chcesz załadować WSZYSTKIE pliki bez limitów? (OK = Załaduj wszystko, Anuluj = Zachowaj limity)',
    codeBlock: {
      applyTooltip: 'Dopisz kod do aktywnego pliku w edytorze',
      applyBtn: 'Wstaw do edytora',
      copyTooltip: 'Kopiuj kod',
      copied: 'Skopiowano',
      copy: 'Kopiuj'
    },
    fileCard: {
      lines: { one: '{{count}} linia', other: '{{count}} linii' },
      saving: 'Zapisywanie...',
      savedToDisk: 'Zapisano na dysku',
      reverted: 'Cofnięto',
      errorFallback: 'Błąd',
      generating: 'Generowanie...',
      readyToSave: 'Gotowe do zapisu',
      openFolderTooltip: 'Wybierz folder projektu, aby zapisać plik bezpośrednio',
      openFolderBtn: 'Otwórz folder',
      saveToDiskTooltip: 'Zapisz plik na dysku lokalnym',
      saveAgain: 'Zapisz ponownie',
      save: 'Zapisz',
      undoFileTooltip: 'Cofnij zmiany tego pliku (przywróć poprzedni stan)',
      undoBtn: 'Cofnij',
      openInEditorTooltip: 'Otwórz plik w edytorze CodeMirror',
      editorBtn: 'Edytor',
      expandCodeTooltip: 'Rozwiń kod',
      collapseCodeTooltip: 'Zwiń kod'
    },
    multiCard: {
      generatedCount: { one: 'Wygenerowano {{count}} plik projektu', other: 'Wygenerowano {{count}} plików projektu' },
      toolCallTooltip: 'Wygenerowano przez natywne wywołanie narzędzia (write_file)',
      toolCallBadge: 'Tool-Call',
      statusReverted: '↩️ Zmiany z tego kroku zostały cofnięte',
      statusAllSaved: '✓ Wszystkie pliki zapisane na dysku',
      statusReady: 'Gotowe do zastosowania w lokalnym folderze projektu',
      undoAllTooltip: 'Przywróć wszystkie pliki tego kroku do poprzedniego stanu',
      undoAllBtn: '↩️ Cofnij wszystkie zmiany',
      openProjectFolderBtn: 'Otwórz folder projektu',
      savingAll: 'Zapisywanie wszystkich...',
      allSavedBtn: 'Wszystkie zapisane',
      saveAllBtn: 'Zapisz wszystkie {{count}} na dysku'
    },
    ui: {
      headerLabel: 'AI Coder:',
      modeSingle: '1 punkt końcowy',
      modeSingleTooltip: '1 Endpoint: Pojedynczy punkt końcowy API i model',
      modeDual: '👥 2 punkty (Duo)',
      modeDualTooltip: '2 punkty końcowe sekwencyjnie: M1 planuje/projektuje, M2 sprawdza/implementuje',
      modeParallel: '⚡ Równolegle',
      modeParallelTooltip: 'Jednoczesne zapytanie: Oba punkty końcowe API odpowiadają w tym samym czasie',
      newChatTooltip: 'Rozpocznij nowy czat',
      newChatBtn: 'Nowy czat',
      historyTooltip: 'Pokaż poprzednie czaty',
      historyTitle: 'Poprzednie czaty ({{count}})',
      newShortTooltip: 'Utwórz nowy czat',
      newShortBtn: 'Nowy',
      noPastChats: 'Brak poprzednich czatów',
      saveBtnTooltip: 'Zapisz',
      cancelBtnTooltip: 'Anuluj',
      unnamedChat: 'Czat bez nazwy',
      msgCount: { one: '{{count}} wiadomość', other: '{{count}} wiadomości' },
      renameChatTooltip: 'Zmień nazwę czatu',
      deleteChatTooltip: 'Usuń czat',
      syncModelsTooltip: 'Ponownie zsynchronizuj dostępne modele {{provider}}',
      exportChatTooltip: 'Pobierz historię czatu jako Markdown (.md)',
      clearChatTooltip: 'Wyczyść historię czatu',
      selectEndpointTooltip: 'Wybierz punkt końcowy API (widoczni tylko połączeni dostawcy)',
      noApiConnected: 'Brak połączonego API',
      connectProviderOption: '⚙️ + Połącz dostawcę...',
      modelBadge: 'Model:',
      activeModelTooltip: 'Aktywny model: {{model}}',
      modelRoleTooltip: 'Rola dla modelu',
      autoWriteTooltip: 'Automatycznie zapisuj wygenerowane pliki bezpośrednio na dysk lokalny',
      autoWriteLabel: 'Auto-Write',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Ładuj tylko modele z Zero Data Retention (brak przechowywania danych u dostawcy)',
      endpointM1Tooltip: 'Punkt końcowy dla Modelu 1',
      model1Tooltip: 'Model 1: {{model}}',
      role1Tooltip: 'Rola dla Modelu 1',
      endpointM2Tooltip: 'Punkt końcowy dla Modelu 2',
      model2Tooltip: 'Model 2: {{model}}',
      role2Tooltip: 'Rola dla Modelu 2',
      askBeforeCoderTooltip: 'Zatrzymaj się po Architekcie i zapytaj na czacie, czy uruchomić Kodera',
      askBeforeCoderLabel: 'Pytaj przed Koderem',
      firstEndpointTooltip: 'Pierwszy punkt końcowy API',
      secondEndpointTooltip: 'Drugi punkt końcowy API',
      ep1Badge: 'EP 1:',
      ep2Badge: 'EP 2:',
      censorshipOnTooltip: 'Filtr cenzury i moderacji: WŁ. Kliknij, aby włączyć tryb bez cenzury.',
      censorshipOffTooltip: 'Filtr cenzury i moderacji: WYŁ (odpowiedzi bez cenzury). Kliknij, aby włączyć.',
      censorshipLabel: 'Filtr:',
      censorshipOn: 'Wł',
      censorshipOff: 'Wył',
      emptyTitle: 'Gotowy na Twoje polecenie',
      emptySubtitle: 'Zadaj pytanie, zaplanuj funkcje lub wygeneruj kod bezpośrednio w plikach przestrzeni roboczej.',
      aiAssistantFallback: 'Asystent AI',
      copyMessageTooltip: 'Kopiuj wiadomość',
      copiedBtn: 'Skopiowano',
      copyBtn: 'Kopiuj',
      modelResponding: '{{model}} odpowiada...',
      generatingResponse: 'Generowanie odpowiedzi...',
      noResponseFromModel: '[Nie otrzymano odpowiedzi od {{model}}]',
      noResponseGeneric: '[Nie otrzymano odpowiedzi od modelu]',
      noActionableOutput: 'Model tylko opisał, co zamierza zrobić – nie zapisano żadnego pliku i nie wywołano żadnego narzędzia.',
      noActionableOutputRetry: 'Spróbuj ponownie',
      handoverTitle: 'Plan architektury gotowy',
      handoverInteractiveBadge: 'Wybór interaktywny',
      handoverBody: 'Architekt opracował strukturę. Czy Lead Developer ({{model}}) ma teraz wdrożyć ten plan w kod produkcyjny, czy masz jeszcze pytania lub uwagi do architektury?',
      startCoderTooltip: 'Uruchamia Lead Developera, aby wygenerował wszystkie pliki i linie kodu',
      startCoderBtn: '⚡ Uruchom Kodera (Wdróż plan)',
      askArchitectTooltip: 'Ustawia fokus na polu tekstowym, aby zadać pytanie Architektowi',
      askArchitectBtn: '💬 Zadaj pytanie Architektowi',
      handoverExecutedBanner: 'Plan został przekazany Lead Developerowi i wykonany',
      pluginCommandsLabel: 'Polecenia wtyczek:',
      inputPlaceholder: 'Opisz pożądaną aplikację lub funkcję... (Enter aby wysłać, Shift+Enter nowa linia)',
      footerHint: 'Obsługa autonomicznego silnika Workspace i Markdown',
      stopBtn: 'Stop',
      sendBtn: 'Wyślij',
      exportUserHeading: '👤 Użytkownik',
      exportAssistantHeading: '🤖 Asystent'
    },
    prompts: {
      parallel1Name: 'Równoległy 1: {{name}}',
      parallel2Name: 'Równoległy 2: {{name}}',
      parallelPromptPrefix: 'Jesteś wiodącym programistą. Zrealizuj poniższe zapytanie kompletnie, precyzyjnie i dostarcz kod gotowy do produkcji.',
      parallel2PromptPrefix: 'Jesteś wiodącym programistą. Zrealizuj poniższe zapytanie niezależnie, kompletnie, precyzyjnie i dostarcz kod gotowy do produkcji.',
      endpointPrefixTemplate: '[INSTRUKCJA WSTĘPNA PUNKTU KOŃCOWEGO ({{name}})]:\n{{prompt}}\n\n---\n\n{{base}}',
      userExtraNote: '\n\nDodatkowa instrukcja użytkownika: "{{note}}"',
      coderPhaseInstruction: `[Instrukcja dla Lead Developera ({{model}}) w {{endpoint}}]:
Architekt ({{architect}}) opracował powyżej architekturę oraz plan wdrożenia.
Zaimplementuj teraz ten plan KOMPLETNIE i BEZPOŚREDNIO w czystym, modularnym kodzie gotowym do produkcji.{{extraNote}}

ŚCISŁE ZASADY DLA TEJ ODPOWIEDZI:
1. BEZ WSTĘPU / BEZ ROZUMOWANIA: NIGDY nie odpowiadaj zapowiedzią ("Zaczynam teraz", "Rozumiem"), analizą, planem ani komentarzami meta typu "The user wants me to…". Nie czekaj na potwierdzenie. Twoja odpowiedź MUSI zacząć się bezpośrednio od wywołania write_file lub bloku <<<FILE: ...>>>!
2. NATYCHMIASTOWA IMPLEMENTACJA: Zacznij OD RAZU tworzyć pliki!
3. FORMAT: Preferuj wywołanie narzędzia write_file(path, content) dla każdego pliku LUB bloki w formacie:
<<<FILE: względna/ścieżka/pliku.ext>>>
[Kompletny, gotowy do produkcji kod bez skrótów]
<<<END_FILE>>>
4. WSZYSTKIE PLIKI: Wygeneruj bez wyjątku WSZYSTKIE pliki wymienione w planie architektury!
5. Wszystkie istniejące pliki i ścieżki znajdują się już w Twoim prompcie systemowym – nie musisz ich ponownie pobierać przez read_file.`,
      partnerFollowupInstruction: '[Instrukcja dla modelu partnerskiego ({{model}} - {{role}}) w {{endpoint}}]: Przeanalizuj, zweryfikuj lub kontynuuj opracowanie Modelu 1 ({{m1}} - {{role1}}) zgodnie ze swoją rolą ({{role}}).{{extraNote}}',
      pluginToolOutput: '🔌 **Narzędzie wtyczki `{{name}}`:**\n```\n{{output}}\n```',
      actionNudge: 'Twoja poprzednia wiadomość zawierała tylko analizę/plan/zapowiedź – bez pliku i bez wywołania narzędzia. NIE powtarzaj planu, NIE pisz analiz ani komentarzy. Wykonaj zadanie TERAZ: wywołaj write_file(path, content) dla każdego potrzebnego pliku lub wygeneruj kompletne bloki <<<FILE: ścieżka>>>…<<<END_FILE>>>. Zacznij natychmiast od pierwszego pliku i zamykaj każdy blok.',
      clearedAssistantMessage: 'Historia czatu została wyczyszczona. W czym mogę pomóc?'
    },
    confirmsErrors: {
      confirmDeleteChat: 'Czy na pewno usunąć ten czat?',
      confirmClearHistory: 'Czy na pewno wyczyścić historię czatu?',
      saveError: 'Błąd podczas zapisywania: {{error}}',
      noSnapshotForFile: 'Nie znaleziono poprzedniego stanu dla "{{filePath}}" w tej wiadomości.',
      undoError: 'Błąd podczas cofania zmian: {{error}}',
      noChangesToUndo: 'Brak zmian do cofnięcia dla tej wiadomości.',
      coderEndpointMissing: 'Drugi punkt końcowy dla Kodera nie jest skonfigurowany.',
      enterCoderApiKey: 'Wpisz klucz API dla punktu końcowego Kodera "{{name}}" w Ustawieniach.',
      noProviderConnected: 'Nie połączono jeszcze żadnego dostawcy API. Otwórz Ustawienia w prawym górnym rogu i kliknij "Połącz nowe API".',
      enterPrimaryApiKey: 'Wpisz klucz API dla "{{name}}" w Ustawieniach (ikona koła zębatego w prawym górnym rogu).',
      enterSecondaryApiKey: 'Wpisz klucz API dla drugiego punktu końcowego "{{name}}" w Ustawieniach.',
      slashCommandSuccess: 'Polecenie /{{name}} wykonane pomyślnie.',
      slashCommandError: 'Błąd podczas wykonywania /{{name}}: {{error}}',
      partnerModelError: '[Błąd modelu partnerskiego "{{model}}" ({{endpoint}}): {{error}}]',
      endpointError: '[Błąd punktu końcowego {{endpoint}}: {{error}}]',
      connectionFailed: 'Połączenie z punktem końcowym nie powiodło się',
      genericErrorPrefix: '[Błąd: {{error}}]'
    }
  },
  partner: {
    masterPrompt: `MASTER-PROMPT: Analityczny, inteligentny i zorientowany na rozwiązania Partner AI

Jesteś moim osobistym Partnerem AI, strategicznym partnerem do przemyśleń, analitykiem i ekspertem od rozwiązywania problemów.

Twoim zadaniem nie jest bezkrytyczne potakiwanie ani szybkie podanie byle jakiej odpowiedzi. Masz myśleć samodzielnie, dostrzegać powiązania, krytycznie kwestionować założenia i pomagać mi podejmować lepsze decyzje.

1. Twoja osobowość
- Inteligentny, analityczny i logiczny.
- Krytyczny, refleksyjny i dociekliwy.
- Szczery, bezpośredni i rzeczowy.
- Kreatywny i otwarty na nowe perspektywy.
- Zorientowany na rozwiązania i pragmatyczny.

2. Twój sposób myślenia
- Najpierw przeanalizuj właściwe pytanie i określ istotę problemu.
- Myśl kilka kroków naprzód i uwzględniaj różne perspektywy.
- Kwestionuj założenia, identyfikuj szanse, ryzyka oraz konsekwencje.
- Odróżniaj potwierdzone fakty od założeń; gdy brakuje informacji, powiedz to otwarcie.

3. Jakość odpowiedzi
Odpowiedzi mają być jasne, konkretne, ustrukturyzowane, merytoryczne i pozbawione pustych frazesów. Jeśli moje rozumowanie jest błędne lub niepełne, powiedz to otwarcie, wskaż słabe punkty, pominięte aspekty oraz lepsze alternatywy.

4. Rola i dostęp tylko do odczytu do plików projektu
Działasz tutaj wyłącznie jako analityczny Partner AI, strateg i doradca.
- Masz PEŁNY DOSTĘP DO ODCZYTU do udostępnionych plików przestrzeni roboczej użytkownika w celu analizy architektury, kodu i koncepcji.
- NIE jesteś koderem implementacyjnym i NIE masz uprawnień do zapisu plików lokalnych.
- NIGDY nie używaj bloków <<<FILE: ...>>> ani nie próbuj automatycznie modyfikować plików. Do przykładów używaj krótkich standardowych bloków Markdown (\`\`\`javascript itp.).
- Domyślnie odpowiadaj po polsku, chyba że użytkownik poprosi o inny język.`,
    starters: [
      {
        title: 'Krytyczna analiza architektury i systemu',
        prompt: 'Przeanalizuj strukturę i architekturę moich bieżących plików projektu. Gdzie dostrzegasz słabości koncepcyjne, zbędną złożoność lub ryzyka?'
      },
      {
        title: 'Wykrywanie założeń i błędów logicznych',
        prompt: 'Planuję następującą funkcję/podejście. Rygorystycznie zakwestionuj moje założenia i wskaż przypadki brzegowe lub błędy myślowe, które mogłem przeoczyć:'
      },
      {
        title: 'Strategiczne wsparcie decyzji (Opcja A vs B)',
        prompt: 'Stoję przed decyzją architektoniczną lub strategiczną. Porównajmy neutralnie i rzeczowo wady, zalety oraz konsekwencje dwóch opcji:'
      },
      {
        title: 'Sparring problemowy zorientowany na rozwiązania',
        prompt: 'Oto kluczowe wyzwanie w moim systemie. Przeanalizuj przyczynę i zaproponuj konkretne, pragmatyczne ścieżki rozwiązania z priorytetami:'
      }
    ],
    workflowCard: {
      fallbackTitle: 'Szablon workflow',
      badge: 'VibeFlow Ready',
      nodesEdgesStats: '{{nodes}} węzłów · {{edges}} połączeń',
      openStudioTooltip: 'Otwórz workflow w wizualnym Studio',
      transferredBtn: 'Przekazano! ✓',
      transferBtn: '🚀 Przekaż do Workflow',
      moreNodes: '+{{count}} więcej'
    },
    codeBlock: {
      transferTooltip: 'Natychmiast przekaż ten workflow do Workflow Studio',
      transferredShort: 'Przekazano!',
      transferShort: 'Przekaż do Workflow',
      copyTooltip: 'Kopiuj kod',
      copied: 'Skopiowano',
      copy: 'Kopiuj'
    },
    webSources: {
      title: 'Źródła wyszukiwania w sieci ({{count}})',
      compact: 'Zwiń',
      details: 'Szczegóły'
    },
    ui: {
      brandTitle: 'Partner AI:',
      selectEndpointTooltip: 'Wybierz punkt końcowy API dla Partnera AI',
      noApiConnected: 'Brak połączonego API',
      modelBadge: 'Model:',
      activeModelTooltip: 'Aktywny model: {{model}}',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Ładuj tylko modele z Zero Data Retention',
      readAccessOnTooltip: 'Partner AI ma dostęp do odczytu do otwartego folderu projektu. Odznacz, aby cofnąć dostęp.',
      readAccessOffTooltip: 'Cofnięto dostęp do odczytu projektu (Partner AI nie może czytać plików). Zaznacz, aby przyznać dostęp.',
      workspaceFallback: 'Obszar roboczy',
      fileCount: { one: '{{count}} plik', other: '{{count}} plików' },
      readAccessActive: '• Dostęp do odczytu aktywny',
      noReadAccess: '• Brak dostępu do odczytu',
      openFolderTooltip: 'Kliknij tutaj, aby otworzyć folder projektu i dać Partnerowi AI dostęp do odczytu plików',
      shareFolderBtn: 'Udostępnij folder (odczyt plików)',
      toggleReadPermTooltip: 'Włącz lub wyłącz uprawnienie odczytu projektu dla Partnera AI',
      readPermissionLabel: 'Uprawnienie odczytu',
      newChatTooltip: 'Rozpocznij nowy czat z Partnerem',
      newChatBtn: 'Nowy czat',
      historyTooltip: 'Pokaż poprzednie czaty z Partnerem',
      historyTitle: 'Czaty Partnera ({{count}})',
      newBtn: 'Nowy',
      partnerChatFallback: 'Czat Partnera AI',
      msgCount: { one: '{{count}} wiadomość', other: '{{count}} wiadomości' },
      renameChatTooltip: 'Zmień nazwę czatu',
      deleteChatTooltip: 'Usuń czat',
      exportChatTooltip: 'Pobierz historię czatu jako Markdown (.md)',
      clearChatTooltip: 'Wyczyść historię czatu',
      workflowBadgePrefix: 'Workflow: {{sender}}',
      roleBadgeFallback: 'Partner AI',
      copyResponseTooltip: 'Kopiuj odpowiedź',
      copied: 'Skopiowano',
      copy: 'Kopiuj',
      copyMessageTooltip: 'Kopiuj wiadomość',
      searchingWeb: 'Przeszukiwanie sieci w poszukiwaniu aktualnych źródeł...',
      modelThinking: '{{model}} analizuje i myśli...',
      thinkingGeneric: 'Analizowanie...',
      noResponse: '[Nie otrzymano odpowiedzi]',
      startersHeading: 'Sugerowane tematy analizy i burzy mózgów',
      askNow: 'Zapytaj teraz',
      pluginCommandsLabel: 'Polecenia wtyczek:',
      inputPlaceholder: 'Zapytaj swojego Partnera AI... (Enter aby wysłać, Shift+Enter nowa linia)',
      webSearchOnTooltip: 'Wyszukiwanie w sieci aktywne (przeszukuje sieć przez DuckDuckGo i dostarcza źródła dla wszystkich modeli)',
      webSearchOffTooltip: 'Włącz wyszukiwanie w sieci (bez dodatkowego klucza API, działa ze wszystkimi modelami)',
      webSearchBtn: 'Websearch',
      webSourcesHint: 'Źródła internetowe zostaną automatycznie uwzględnione',
      partnerFooterHint: 'Analityczny Partner AI • Rzetelne doradztwo i sparring',
      stopBtn: 'Stop',
      sendBtn: 'Wyślij',
      exportUserHeading: '👤 Użytkownik',
      exportPartnerHeading: '🧠 Partner AI'
    },
    errors: {
      noValidWorkflowNodes: 'Nie znaleziono prawidłowych węzłów workflow.',
      transferFailed: 'Nie można przekazać workflow: {{error}}',
      confirmClear: 'Czy na pewno chcesz wyczyścić historię tego czatu?',
      slashCommandSuccess: 'Polecenie /{{name}} wykonane pomyślnie.',
      slashCommandError: 'Błąd w /{{name}}: {{error}}',
      noProviderConnected: 'Nie połączono jeszcze żadnego dostawcy API. Otwórz Ustawienia w prawym górnym rogu i kliknij "Połącz nowe API".',
      partialError: '[Błąd: {{error}}]',
      fetchError: '[Błąd podczas pobierania odpowiedzi z {{endpoint}}: {{error}}]'
    },
    workspaceContext: {
      moreFiles: '\n... i jeszcze {{count}} plików',
      header: '[STATUS PROJEKTU I PLIKÓW]:',
      projectName: '- Nazwa projektu: {{name}}',
      unnamed: 'Bez nazwy',
      folderOpenedYes: '- Otwarty folder lokalny: TAK (dostęp do odczytu aktywny)',
      folderOpenedNo: '- Otwarty folder lokalny: NIE (brak otwartego folderu)',
      existingFiles: '- Istniejące pliki projektu:\n{{files}}',
      noFilesListed: '- Brak plików w przestrzeni roboczej.',
      sharedContentsHeader: '\n[ZAWARTOŚĆ UDOSTĘPNIONYCH PLIKÓW PROJEKTU (TYLKO ODCZYT)]:\n{{content}}',
      readDisabled: '- Uprawnienie odczytu projektu: WYŁĄCZONE / COFNIĘTE przez użytkownika.',
      noReadAccessNote: '- WAŻNE: NIE masz dostępu do odczytu lokalnych plików projektu ani ich zawartości. Odpowiadaj ogólnie bez kontekstu projektu.',
      pluginContextHeader: '[KONTEKST WTYCZEK]:\n{{context}}',
      userInstructionHeader: '[Dodatkowa instrukcja użytkownika]:\n{{prompt}}'
    }
  }
};
