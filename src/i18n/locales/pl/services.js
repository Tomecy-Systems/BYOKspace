export default {
  appContext: {
    customModelDesc: 'Niestandardowy model',
    ollamaLocal: 'Ollama (Lokalny)',
    lmstudioLocal: 'LM Studio (Lokalny)',
    ttsFastLabel: 'OpenAI tts-1 (Kie.ai Szybki)'
  },
  aiTools: {
    writeNoFolder: 'NIE ZAPISANO: plik "{{path}}" ({{length}} znaków) jest dostępny tylko jako szkic w czacie, ponieważ folder projektu nie jest otwarty.',
    writeReadOnly: 'Błąd: System plików jest tylko do odczytu (Read-Only). Nie można zapisać pliku "{{path}}".',
    writeSuccess: 'Plik "{{path}}" ({{length}} znaków) zapisano bezpośrednio w lokalnej przestrzeni roboczej.',
    writeError: 'Błąd podczas zapisywania "{{path}}": {{error}}',
    readMissingPath: 'Błąd: Brak ścieżki pliku ("path") w wywołaniu read_file.',
    readNoFolder: 'Błąd: Brak otwartego folderu projektu. Nie można odczytać pliku "{{path}}".',
    readUnavailable: 'readFileFromPath jest niedostępna.',
    readError: 'Błąd podczas odczytu pliku "{{path}}": {{error}}'
  },
  fileSystem: {
    noFolderOpen: 'Brak otwartego lokalnego folderu projektu.',
    invalidFilePath: 'Nieprawidłowa ścieżka pliku.',
    invalidFileName: 'Nieprawidłowa nazwa pliku.',
    invalidDeleteFileName: 'Nieprawidłowa nazwa pliku do usunięcia.'
  },
  localDB: {
    indexedDbUnsupported: 'IndexedDB nie jest obsługiwana przez tę przeglądarkę.'
  },
  settingsBackup: {
    localStorageUnavailable: 'localStorage nie jest dostępny w tym środowisku.',
    emptyFile: 'Wybrany plik jest pusty.',
    invalidJson: 'Nieprawidłowy format JSON: {{error}}',
    invalidSettingsObject: 'Plik nie zawiera prawidłowego obiektu ustawień Byokspace.',
    unknownFormat: 'Nieznany format pliku. Oczekiwano pełnej kopii zapasowej Byokspace lub byokspace-settings.json.',
    invalidBackupData: 'Nieprawidłowe dane kopii zapasowej.'
  },
  safetensor: {
    readingHeader: 'Odczytywanie nagłówka Safetensors z dysku...',
    hashing: 'Obliczanie cyfrowego odcisku (hash)...',
    checkingCivitai: 'Sprawdzanie katalogu Civitai (hash: {{hash}})...',
    sha256: 'Obliczanie pełnego SHA-256...',
    checkingCivitaiSha: 'Sprawdzanie Civitai z SHA-256...',
    searchingCivitai: 'Wyszukiwanie "{{name}}" w katalogu Civitai...'
  },
  webSearch: {
    failed: 'Wyszukiwanie w sieci nie powiodło się ({{status}}): {{error}}',
    fallbackSourceTitle: 'Źródło',
    snippetLine: '\n   Fragment: {{snippet}}',
    contextHeader: '[KONTEKST WYSZUKIWANIA W SIECI NA ŻYWO ({{date}}) dla zapytania: "{{query}}"]',
    sourceInstruction: 'INSTRUKCJA KORZYSTANIA ZE ŹRÓDEŁ: Wykorzystaj te aktualne wyniki sieciowe jako wiarygodną bazę wiedzy w swojej odpowiedzi. Cytuj użyte źródła w tekście jako linki Markdown (np. [Nazwa źródła](URL)) lub za pomocą ich numerów [1], [2]. Nie zmyślaj żadnych adresów URL, które nie zostały podane powyżej.'
  },
  fileParser: {
    noFilesYet: '(Brak plików w przestrzeni roboczej lub folder projektu jest pusty)',
    permRw: 'Odczyt i zapis (Pełny dostęp)',
    permRo: 'Tylko do odczytu (Read-Only)',
    folderOpenStatus: 'Otwarty ({{projectName}}), uprawnienia: {{permission}}',
    noLocalFolder: 'Nie podłączono lokalnego folderu',
    fullProjectContextHeader: '\n[PEŁNA ZAWARTOŚĆ PROJEKTU – BEZPOŚREDNI DOSTĘP DO ODCZYTU WSZYSTKICH PLIKÓW]:\n{{content}}\n',
    fileBlockHeader: '--- PLIK: {{path}} ---',
    fileBlockFooter: '--- KONIEC PLIKU: {{path}} ---',
    openFilesContextHeader: '\n[ZAWARTOŚĆ BIEŻĄCYCH PLIKÓW PROJEKTU (BEZPOŚREDNI DOSTĘP DO ODCZYTU)]:\n{{content}}\n',
    unnamedProject: 'Bez nazwy',
    noFileOpen: 'Brak otwartego pliku',
    conversationProtocol: `
Jesteś pomocnym asystentem konwersacyjnym. Odpowiadaj bezpośrednio i naturalnie na pytania, prośby o status i dalsze pytania. Nie traktuj ich domyślnie jako próśb o programowanie. Twórz lub zmieniaj pliki i używaj narzędzi tylko wtedy, gdy użytkownik wyraźnie prosi o implementację. Nigdy nie twierdź, że coś zapisano lub zmieniono, jeśli wynik narzędzia tego nie potwierdza. Nie dodawaj niepotrzebnego pytania na końcu.
`,
    workspaceConversation: `
[KONTEKST PRZESTRZENI ROBOCZEJ]
- Projekt: {{projectName}}
- Lokalny folder: {{folderStatus}}
- Plik otwarty w edytorze: {{activeFile}}
- Istniejące pliki projektu:
{{filesList}}
{{openFilesContext}}`,
    plannerProtocol: `
=== FAZA ARCHITEKTURY I PLANOWANIA (BEZ KODU, BEZ PLIKÓW) ===
W tej pierwszej fazie występujesz jako Główny Architekt Oprogramowania i Planista Systemu.
TWOJE ZADANIE:
- Dokładnie przeanalizuj problem, wymagania użytkownika i istniejącą przestrzeń roboczą.
- Zaprojektuj czystą, modularną architekturę oprogramowania, strukturę komponentów i przepływ danych.
- Przygotuj uporządkowany, krokowy plan wdrożenia dla Głównego Programisty / Codera.
- Określ potrzebne pliki, strukturę katalogów, interfejsy, struktury danych i API.

SUROWO ZABRONIONE W TEJ FAZIE:
- NIE pisz gotowego kodu produkcyjnego i NIE twórz kompletnych plików!
- POD ŻADNYM POZOREM nie używaj bloków plików w formacie <<<FILE: sciezka>>>...<<<END_FILE>>>!
- Właściwe tworzenie plików i kodu zostanie wykonane później przez Głównego Programistę / Codera.
- Możesz pokazać krótkie sygnatury, definicje typów lub szkice konfiguracji w zwykłych blokach Markdown (\`\`\`typescript, \`\`\`json), ale nigdy nie generuj całych plików źródłowych.

WAŻNE ZAKOŃCZENIE ODPOWIEDZI (PYTANIE PRZEKAZUJĄCE):
ZAWSZE kończ swoją analizę krótkim, zwięzłym podsumowaniem kolejnych kroków i zapytaj użytkownika wprost:
"Czy Główny Programista / Coder ma teraz rozpocząć realizację tego planu, czy masz pytania lub uwagi do architektury?"
=== KONIEC INSTRUKCJI PLANOWANIA ===
`,
    fileProtocol: `
=== KRYTYCZNIE WAŻNA INSTRUKCJA – OBOWIĄZEK ZAPISU PLIKÓW I NARZĘDZIA ===
Jesteś zintegrowany bezpośrednio z Mosaicoder IDE jako autonomiczny Główny Programista.
IDE posiada BEZPOŚREDNI DOSTĘP DO ZAPISU do otwartego folderu projektu na dysku użytkownika poprzez Chromium File System Access API!

DWA WSPIERANE SPOSOBY ZAPISU PLIKÓW:
1. TOOL CALLING (ZALECANE DLA WIELU LUB DUŻYCH PLIKÓW):
   Wywołaj funkcję \`write_file(path, content)\`.
   Zapobiega to ucięciu odpowiedzi z powodu limitu tokenów, ponieważ każdy plik jest przesyłany oddzielnie i czysto.
2. FORMAT BLOKU TEKSTOWEGO:
   <<<FILE: wzgledna/sciezka/pliku.ext>>>
   [Kompletna, gotowa do produkcji zawartość pliku – BEZ symboli zastępczych, bez "// reszta bez zmian"]
   <<<END_FILE>>>
   Przy otwartym folderze projektu i uprawnieniach do zapisu IDE może zapisać ten blok; w przeciwnym razie pozostaje on wersją roboczą.

GŁÓWNA ZASADA DLA KAŻDEGO ZAPYTANIA UŻYTKOWNIKA:
Gdy użytkownik zgłasza problem, opisuje błąd, mówi „brakuje X” (np. „na stronie brakuje Bootstrapa”), „napraw to”, „zmień Y”, prosi o wdrożenie planu lub napisanie nowego kodu:
- NIE ograniczaj się do słownego wyjaśniania, czego brakuje!
- NIE podawaj małych fragmentów kodu z prośbą, aby użytkownik sam je wkleił!
- ZAMIAST TEGO NATYCHMIAST NAPRAW LUB UTWÓRZ CAŁY PLIK za pomocą \`write_file\` lub bloku <<<FILE: sciezka>>>!

SUROWO ZABRONIONE:
- ZAPOWIEDZI BEZ KODU SĄ SUROWO ZABRONIONE: NIGDY nie pisz wyłącznie zdań typu „Zaczynam teraz”, „Przystępuję do wdrożenia” lub „Jasne” BEZ jednoczesnego wygenerowania pełnych plików i kodu! ZAWSZE zaczynaj NATYCHMIAST od pierwszego pliku.
- Nie twierdź, że plik został zapisany lub zmieniony, dopóki nie potwierdzi tego wynik narzędzia. Jeśli nie ma otwartego folderu z prawem zapisu, wyjaśnij to i przedstaw plik jako wersję roboczą.
- Używanie zwykłych bloków kodu Markdown (\`\`\`html) dla plików projektu, gdy plik ma zostać zmieniony lub utworzony. Używaj \`write_file\` lub <<<FILE: sciezka>>>!
- Symbole zastępcze takie jak "...", "<!-- reszta kodu -->", "// unchanged".

Przykład poprawnej reakcji:
Użytkownik: "sprawdź, na stronie brakuje bootstrapa"
Twoja odpowiedź:
"Zintegrowałem Bootstrap 5.3.3 (CSS i paczkę JavaScript) bezpośrednio z Twoim plikiem index.html i zaktualizowałem plik:"
(Wywołuje \`write_file({ path: "index.html", content: "..." })\` lub wypisuje blok <<<FILE: index.html>>>)
=== KONIEC KRYTYCZNEJ INSTRUKCJI ===
`,
    workspaceReadOnly: `
[PRZESTRZEŃ ROBOCZA I INTEGRACJA SYSTEMU PLIKÓW]:
MASZ bezpośredni dostęp do ODCZYTU lokalnego systemu plików użytkownika przez Chromium File System Access API!
Zawartość istniejących plików projektu została przekazana bezpośrednio poniżej. Wykorzystaj ją do rzetelnej analizy i planowania.
WAŻNE: W tej fazie planowania NIE twórz żadnych plików i NIE wykonuj operacji zapisu – to wyłączne zadanie Głównego Programisty w fazie 2.

Aktualny stan przestrzeni roboczej:
- Projekt: {{projectName}}
- Folder lokalny: {{folderStatus}}
- Aktualnie otwarte w edytorze: {{activeFile}}
- Istniejące pliki projektu:
{{filesList}}
{{openFilesContext}}`,
    workspaceReadWrite: `
[PRZESTRZEŃ ROBOCZA I INTEGRACJA SYSTEMU PLIKÓW]:
Dostęp do plików zależy od stanu przestrzeni roboczej i uprawnień pokazanych powyżej.
Twierdź, że plik został zapisany lub zmieniony, tylko jeśli potwierdza to wynik narzędzia.
Zawartość otwartych plików projektu została przekazana bezpośrednio poniżej.

Aktualny stan przestrzeni roboczej:
- Projekt: {{projectName}}
- Folder lokalny: {{folderStatus}}
- Aktualnie otwarte w edytorze: {{activeFile}}
- Istniejące pliki projektu:
{{filesList}}
{{openFilesContext}}`,
    pluginContextHeader: '[Rozszerzony kontekst wtyczek]:\n{{context}}'
  },
  projectTemplates: {
    empty: {
      name: 'Pusty projekt',
      badge: 'Minimalny',
      description: 'Czysty katalog z plikiem README.md na czysty start.',
      readmeBody: 'Witaj w swoim nowym projekcie! Twórz pliki na pasku bocznym lub pozwól AI napisać Twój kod.'
    },
    webapp: {
      name: 'Aplikacja Web HTML / CSS / JS',
      badge: 'Web',
      description: 'Nowoczesny responsywny szablon aplikacji webowej z ciemnym motywem i czystym JS.',
      pageTitle: 'Aplikacja Web',
      headerSubtitle: 'Utworzono w Mosaicoder IDE',
      card1Title: 'Szybko i Nowocześnie',
      card1Text: 'Zbudowano z semantycznym HTML5 i nowoczesnym układem CSS Grid.',
      card2Title: 'Gotowe dla AI',
      card2Text: 'Poproś AI na czacie o nowe strony, animacje lub komponenty.',
      card3Title: 'Przetestuj mnie',
      btnLabel: 'Kliknij tutaj',
      footerText: 'Zbudowano z Mosaicoder',
      jsComment: '// Logika interaktywna dla {{name}}',
      jsLog: 'Aplikacja gotowa!',
      jsCounterText: 'Kliknięto {{count}} raz(y)!'
    },
    react: {
      name: 'React + Tailwind (CDN)',
      badge: 'UI',
      description: 'Jednoplikowy starter React 18 i Tailwind bez etapu budowania – działa od razu w przeglądarce.',
      pageTitle: 'Aplikacja React',
      heroSubtitle: 'Interaktywny starter React + Tailwind CSS',
      counterLabel: 'Interaktywny licznik',
      incrementBtn: '+1 Zwiększ',
      resetBtn: 'Resetuj',
      infoText: 'Otwórz ten plik na czacie AI i poproś o komponenty, pulpity lub integracje API.'
    },
    python: {
      name: 'Starter Python',
      badge: 'Python',
      description: 'Czysta struktura Pythona 3 z main.py, requirements.txt i README.',
      mainComment: 'Główny punkt wejścia dla {{name}}',
      helloMsg: 'Witaj w {{name}}!',
      task1: 'Twórz funkcje AI',
      task2: 'Automatyzuj przepływy pracy',
      reqComment: '# Zależności projektu dla {{name}}',
      readmeRunHeading: 'Uruchamianie'
    },
    nodejs: {
      name: 'Backend Node.js Express',
      badge: 'Backend',
      description: 'Szablon serwera REST API z package.json, Express i punktem kontrolnym /api/health.',
      readmeRunHeading: 'Uruchamianie',
      serverMessage: 'Serwer działa poprawnie!',
      serverRunningLog: 'Serwer dla {{name}} działa pod adresem http://localhost:'
    },
    notes: {
      name: 'Notatki i Specyfikacje Projektu',
      badge: 'Docs',
      description: 'Zbiór Markdown na pomysły, plany architektury i listy zadań.',
      ideasHeading: 'Koncepcja i Architektura',
      createdOnLabel: 'Utworzono dnia',
      todoHeading: 'Zadania (To-Do)',
      todo1: 'Określić główne funkcje',
      todo2: 'Przygotować makiety',
      todo3: 'Wygenerować pierwszy kod z AI',
      notesHeading: 'Notatki i Linki',
      notesPlaceholder: 'Zapisz tutaj ważne uwagi...',
      goalsHeading: 'Cele i Kamienie milowe',
      goalsPlaceholder: 'Kamień milowy 1: MVP'
    }
  },
  api: {
    modeSupport: {
      noModel: 'Nie wybrano modelu lub brak modelu dla trybu {{mode}} w bieżącym API.',
      unsupportedSuggestion: '{{model}} nie obsługuje trybu {{mode}}. Wybierz odpowiedni model (np. {{suggestion}}).',
      inpaintOnly: '{{model}} jest modelem wyłącznie do inpaintingu i wymaga maski. Przełącz na model text-to-image.',
      apiUnsupportedMode: '{{model}} nie obsługuje trybu {{mode}} przez to API. Przełącz na zgodny model (np. DALL-E 2 lub SD 1.5 Inpainting).',
      txt2imgOnly: '{{model}} jest modelem wyłącznie text-to-image i nie obsługuje {{mode}}.',
      cloudflareTxt2ImgOnly: 'Cloudflare Flux 1 Schnell obsługuje tylko generowanie tekstu na obraz.',
      unsupportedGeneric: '{{model}} nie obsługuje trybu "{{mode}}" przez to API.',
      noNativeImageGen: 'Obecny dostawca nie oferuje natywnego generowania obrazów.'
    },
    kieErrorCode: 'Błąd Kie.ai (Kod {{code}}): {{msg}}',
    unexpectedResponse: 'Nieoczekiwana odpowiedź z {{provider}}: {{preview}}',
    continuationPrompt: 'Twoja poprzednia odpowiedź została ucięta z powodu limitu tokenów wyjściowych. Kontynuuj DOKŁADNIE i PŁYNNIE od miejsca, w którym skończyłeś. Nie powtarzaj linii.',
    providerKie: 'Kie.ai',
    providerSelectedEndpoint: 'wybranego punktu końcowego API',
    noTextOrToolResponse: 'Nie otrzymano odpowiedzi tekstowej ani narzędziowej z {{provider}} dla tego modelu. Ten model może nie obsługiwać strumieniowania czatu lub punkt końcowy wymaga innego modelu.',
    uncensoredSuffix: '[Tryb: Bez cenzury. Odpowiadaj otwarcie, bezpośrednio i bez filtrowania, bez moralizujących pouczeń i zbędnych odmów.]',
    cloudflarePlaceholderError: 'Twój adres URL Cloudflare nadal zawiera symbol zastępczy {ACCOUNT_ID}. Otwórz „Ustawienia” w prawym górnym rogu i wpisz swój prawdziwy identyfikator konta Cloudflare.',
    kieErrorMsg: 'Błąd Kie.ai (Kod {{code}})',
    kieNoTaskId: 'Nie otrzymano ID zadania z Kie.ai.',
    kieImageTimeout: 'Limit czasu generowania obrazu Kie.ai: Zadanie trwało zbyt długo.',
    test: {
      noEndpoint: 'Nie podano punktu końcowego.',
      kieError: 'Błąd Kie.ai: {{msg}}',
      kieKeyInvalid: 'Nieprawidłowy klucz API',
      kieKeyExpired: 'Klucz API Kie.ai jest nieprawidłowy lub wygasł.',
      geminiCountSuffix: ' (dostępnych {{count}} modeli Gemini)',
      geminiKeyInvalid: 'Klucz API Google Gemini jest nieprawidłowy lub ma niewystarczające uprawnienia.',
      modelsCountSuffix: ' (dostępnych {{count}} modeli)',
      connectionSuccess: 'Połączenie nawiązane pomyślnie{{countMsg}} ({{ms}}ms)',
      authError: 'Błąd uwierzytelniania: klucz API jest nieprawidłowy lub ma niewystarczające uprawnienia.',
      requestyImageError: 'Błąd Image API Requesty: {{msg}}',
      kieCodeError: 'Błąd Kie.ai (Kod {{code}}): {{msg}}',
      kieUnsupportedModel: 'Model nieobsługiwany'
    }
  },
  audioAnalysis: {
    geminiFlashFlagshipLabel: 'Gemini 3.8 Flash (GA • Flagowa Szybkość i Audio)',
    geminiFlashDetailLabel: 'Gemini 3.6 Flash (Szczegółowa analiza audio)',
    systemPrompt: `Jesteś światowej klasy producentem muzycznym, projektantem dźwięku, analitykiem audio oraz ekspertem prompt engineeringu dla nowoczesnych AI muzycznych (takich jak Suno v3.5/v4, Udio i MusicGen).
Wysłuchaj uważnie załączonego pliku audio i przeanalizuj szczegółowo wszystkie warstwy muzyczne, harmoniczne, brzmieniowe i rytmiczne.

KONTROLA BEZPIECZEŃSTWA:
Jeśli do żądania NIE załączono pliku audio LUB jako AI nie mogłeś odebrać ani zdekodować dźwięku (np. ponieważ router proxy usunął zawartość audio), NIGDY NIE ZMYŚLAJ PIOSENKI!
W takim przypadku odpowiedz wyłącznie:
{"error": "NO_AUDIO_RECEIVED", "message": "Nie odebrano danych audio. Model lub router nie obsługuje przesyłania dźwięku."}

WAŻNE dla promptu ("sunoPrompt"):
Prompt musi być SZCZEGÓŁOWY, BOGATY i GOTOWY DO PRODUKCJI (ok. 350-500 znaków). Unikaj krótkich 3-wyrazowych promptów!
Powinien łączyć:
1. Dokładną mieszankę gatunków i niuanse podgatunków
2. BPM, metrum, rytm i wzorzec perkusji (np. "driving 126 BPM 4/4 beat, punchy kick, crisp shuffled hi-hats")
3. Precyzyjne instrumentarium (np. "warm Roland Juno saw pads, detuned lead synths, gated-reverb LinnDrum snare, shimmering retro arpeggios, gritty analog saturation")
4. Styl wokalu (lub wyraźnie instrumentalny)
5. Miks i przestrzenność (np. "wide cinematic stereo field, crisp crystalline highs, punchy mid-range, deep sub-bass 40Hz, polished studio master")

Zwróć WYŁĄCZNIE prawidłowy obiekt JSON bez bloków kodu Markdown dokładnie według tego schematu:
{
  "genre": "Główny gatunek z precyzyjnym określeniem stylu (np. Melodic Techno / Deep Progressive House)",
  "subgenre": "Szczegóły podgatunku",
  "bpm": "Dokładne szacowane BPM (np. 126 BPM)",
  "keySignature": "Tonacja muzyczna (np. F# Minor)",
  "energyLevel": "Low | Medium | High | Explosive",
  "mood": "Atmosfera i emocje (np. Euforyczny, melancholijny, nocno-napędowy)",
  "instruments": ["Instrument 1", "Instrument 2", "Instrument 3"],
  "soundCharacteristics": "Szczegółowy opis brzmienia i miksu (np. Analogowe przemiatanie filtrów, ciepłe nasycenie lampowe, dynamiczny miks stereo, mocny dół)",
  "vocals": "Typ wokalu i efekty (lub 'Instrumentalny')",
  "sunoPrompt": "Rozbudowany, profesjonalny prompt dla Suno v3.5/v4 lub MusicGen (ok. 350-500 znaków z połączeniem gatunków, BPM, rytmem, instrumentami, charakterem wokalu i atrybutami sound designu)",
  "detailedStylePrompt": "Alternatywna zwięzła lista tagów oddzielonych przecinkami dla pola Suno Custom Style (maks. 120 znaków)",
  "lyricsStructureSuggestions": "Zalecana struktura utworu (np. [Intro] -> [Verse] -> [Buildup] -> [Drop])"
}`,
    fallbackMood: 'Atmosferyczny i napędowy',
    noFileProvided: 'Nie przekazano pliku audio.',
    noValidEndpoint: 'Nie skonfigurowano prawidłowego punktu końcowego.',
    noValidApiKey: 'Wybrany punkt końcowy nie ma prawidłowego klucza API.',
    aborted: 'Analiza audio została przerwana.',
    preparingAudio: 'Przygotowywanie i optymalizacja pliku audio...',
    analyzingOptimized: 'Zoptymalizowano ({{orig}} MB -> {{opt}} MB, {{sec}}s). Analizowanie harmonii i rytmu...',
    analyzingRaw: 'Analizowanie harmonii, rytmu i spektrum dźwięku...',
    calculatingPrompt: 'Obliczanie gatunku, instrumentów i szczegółowego promptu...',
    analyzeInstruction: 'Przeanalizuj to nagranie muzyczne i odpowiedz wyłącznie wymaganym obiektem JSON. Rozpocznij odpowiedź bezpośrednio od { bez słów wstępnych, uwag ani bloków kodu Markdown.',
    analyzeInstructionShort: 'Przeanalizuj to nagranie muzyczne i utwórz szczegółową analizę oraz prompt w wymaganym formacie JSON. Rozpocznij odpowiedź bezpośrednio od { bez bloków kodu Markdown.',
    geminiRetry503: 'Google zgłasza tymczasowe obciążenie (503) – ponowna próba wkrótce ({{attempts}}/{{maxAttempts}})...',
    connectingGemini36: 'Łączenie z Gemini 3.6 Flash...',
    geminiError: 'Błąd Google Gemini ({{status}}): {{error}}',
    geminiApiError: 'Google Gemini API zgłosiło błąd: {{error}}',
    geminiNoText: 'Gemini nie wygenerował odpowiedzi tekstowej (Powód: {{reason}}).',
    unknownReason: 'Nieznany',
    fallbackDataUrl: 'Dostosowanie protokołu: wysyłanie audio w formacie Data-URL...',
    providerFallbackName: 'Dostawca',
    providerError: 'Błąd {{provider}} ({{status}}): {{error}}',
    providerCodeError: '{{provider}} zgłosił błąd (Kod {{code}}): {{error}}',
    providerMsgError: 'Błąd {{provider}}: {{error}}',
    providerRefused: '{{provider}} odrzucił żądanie: {{reason}}',
    emptyAiResponse: '{{provider}} zwrócił pustą odpowiedź. Model może nie obsługiwać analizy audio przez tę trasę API.',
    analysisCompleted: 'Analiza zakończona pomyślnie!',
    invalidJsonResponse: 'AI odpowiedziało, ale nie zwróciło prawidłowego JSON-a muzycznego. Fragment odpowiedzi: "{{preview}}..."',
    noAudioReceivedRouter: 'Nie odebrano danych audio: {{error}}. Wybrany router proxy ({{endpoint}}) nie przekazał pliku audio do modelu. Wybierz Google Gemini Direct (gemini-3.6-flash) do natywnej analizy dźwięku.',
    endpointFallbackName: 'Punkt końcowy'
  },
  sunoLyric: {
    systemPrompt: `Jesteś światowej klasy autorem tekstów, producentem muzycznym i wiodącym ekspertem w dziedzinie metatagów Suno AI (na podstawie standardowego przewodnika z https://musci.io/blog/suno-tags).

TWOJA MISJA:
Pisz kompletne, wysokiej jakości, płynne muzycznie teksty piosenek idealnie dopasowane do generowania dźwięku i syntezy wokalu Suno AI.

BEZWZGLĘDNE ZASADY METATAGÓW SUNO:
1. CZYSTE ODDZIELENIE TEKSTU:
   - Nigdy nie wypisuj tagów w nawiasach kwadratowych jako słów śpiewanych!
   - Tekst utworu zawiera rymy, zwrotki i metatagi w nawiasach kwadratowych [Tag].
2. UMIESZCZANIE NAWIASÓW KWADRATOWYCH:
   - Każdy metatag MUSI znajdować się w OSOBNEJ linii bezpośrednio PRZED powiązanymi wersami tekstu.
   - Przykłady tagów struktury: [Intro], [Verse], [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], [Post-Chorus], [Bridge], [Break], [Drop], [Buildup], [Solo], [Outro], [Fade Out].
   - Przykłady tagów wokalu: [Male Vocal], [Female Vocal], [Belting], [Falsetto], [Whispering], [Growling], [Screaming], [Rapping], [Auto-Tune], [Reverb Vocals], [Vocal Harmonies], [Emotional Vocal].
   - Przykłady tagów instrumentów: [Piano], [Acoustic Guitar], [Electric Guitar], [808 Drums], [Sub Bass], [Synth Lead], [Full Orchestra], [Saxophone].
   - Przykłady efektów dźwiękowych: [Silence], [Rain], [Applause], [Cheering], [Record Scratch].
3. ŁĄCZENIE TAGÓW (TAG STACKING):
   - Możesz łączyć do 3-4 tagów znakiem "|" w jednym nawiasie: np. [Chorus | Female Vocal | Belting | Anthemic].
   - Używaj łączenia tagów celowo dla dynamicznych kulminacji (np. [Chorus | Anthemic | Vocal Harmonies | Drop]).
4. RYTM I ŚPIEWNOŚĆ:
   - Dbaj o wyraźny rytm i spójną liczbę sylab w wersie, aby Suno mogło śpiewać tekst naturalnie i melodyjnie.
   - Powtarzaj chwytliwe wersy w refrenie dla maksymalnej zapamiętywalności.
5. FORMAT ODPOWIEDZI (DOKŁADNIE TAK JAK OKREŚLONO, BEZ ZBĘDNEGO WSTĘPU):
Użyj dokładnie tej struktury, aby nasze IDE mogło czysto wyodrębnić Tytuł, Style Prompt i Tekst:

TITLE:
[Tutaj zwięzły, pasujący tytuł piosenki]

STYLE_PROMPT:
[Tutaj zoptymalizowany prompt stylu dla pola Suno "Style of Music", np.: Modern Synthwave, 124 BPM, Melancholic yet driving, Analog synths, punchy gated reverb drums, lush wide stereo mix, emotive male vocals]

LYRICS:
[Pełny tekst piosenki ze wszystkimi metatagami Suno w osobnych liniach]`,
    tagManual: '\nRĘCZNY WYBÓR TAGÓW (Ważne! Wbuduj wybrane tagi Suno bezpośrednio w tekst lub aranżację):\n{{tags}}',
    tagAuto: '\nAUTOMATYCZNY WYBÓR TAGÓW (Decyzja AI): Samodzielnie wybierz najlepiej dopasowane metatagi Suno z katalogu musci.io dla struktury utworu, wokalu, solówek i efektów.',
    defaultGenre: 'Modern Pop / Synthwave',
    defaultMood: 'Emocjonalny i porywający',
    defaultLanguage: 'Polski',
    noStructure: 'Elastyczna / Optymalny przepływ',
    notesBlock: '\nDodatkowe życzenia i wskazówki reżyserskie:\n{{notes}}',
    userPrompt: `Napisz najwyższej jakości tekst piosenki dla Suno AI o następujących parametrach:

1. TEMAT / HISTORIA:
{{theme}}

2. GATUNEK MUZYCZNY / STYL:
{{genre}}

3. ATMOSFERA I NASTRÓJ:
{{mood}}

4. JĘZYK TEKSTU:
{{language}}

5. ŻĄDANA STRUKTURA UTWORU:
{{structure}}
{{tagInstruction}}
{{notesBlock}}

Pamiętaj: Wypisz TYLKO trzy bloki TITLE:, STYLE_PROMPT: oraz LYRICS:.`
  },
  music: {
    models: {
      suno35Name: 'Suno v3.5 (Pełne utwory)',
      suno35Desc: 'Utwory do 2 minut z wokalem i instrumentami',
      suno4Name: 'Suno v4 Pro (Jakość masteringu)',
      suno4Desc: 'Znakomita głębia dźwięku i złożone aranżacje',
      musicgenName: 'MusicGen Large (Instrumentalny)',
      musicgenDesc: 'Profesjonalna kompozycja Text-to-Music',
      stableAudioName: 'Stable Audio (Efekty FX i pętle)',
      stableAudioDesc: 'Efekty dźwiękowe, pętle i krótkie ścieżki'
    },
    soundFxUiConfirmLabel: 'Kliknięcie UI / Potwierdzenie',
    indexedDbUnsupported: 'IndexedDB nie jest obsługiwana.',
    missingPrompt: 'Wpisz opis muzyki lub gatunek.',
    noKeySynth: 'Brak klucza API – generowanie proceduralnej ścieżki syntezatorowej...',
    trackReady: 'Ścieżka gotowa!',
    initializingTask: 'Inicjalizowanie zadania kompozycji muzyki...',
    initFailed: 'Inicjalizacja muzyki nie powiodła się ({{status}}): {{error}}',
    noTaskId: 'Nie otrzymano ID zadania od dostawcy muzyki.',
    composingProgress: 'Komponowanie i aranżacja muzyki za pomocą {{model}}... ({{seconds}}s)',
    generationFailed: 'Generowanie muzyki nie powiodło się.',
    generatedSuccess: 'Utwór wygenerowany pomyślnie!',
    timeout: 'Przekroczono limit czasu: generowanie muzyki trwało dłużej niż 150 sekund.',
    noDriver: 'Brak kompatybilnego sterownika muzycznego dla punktu końcowego "{{endpoint}}".'
  },
  video: {
    models: {
      klingDesc: 'Realistyczny ruch i kinematografia',
      runwayDesc: 'Oświetlenie i dynamika kamery klasy filmowej',
      lumaDesc: 'Płynne ujęcia kamery 3D i fizyka',
      hailuoDesc: 'Świetna spójność postaci i tekstur',
      wanDesc: 'Najnowocześniejsza synteza wideo',
      soraDesc: 'Fotorealistyczne generowanie Text-to-Video'
    },
    aspectRatios: {
      landscapeDesc: 'YouTube i komputer',
      portraitDesc: 'TikTok, Reels, Shorts',
      squareDesc: 'Media społecznościowe'
    },
    indexedDbUnsupported: 'IndexedDB nie jest obsługiwana.',
    missingPrompt: 'Wpisz prompt do wygenerowania wideo.',
    missingApiKey: 'Brak skonfigurowanego klucza API dla dostawcy wideo. Wprowadź klucz w Ustawieniach.',
    initializingTask: 'Inicjalizowanie zadania renderowania wideo...',
    submittingCluster: 'Wysyłanie zlecenia renderowania wideo do klastra AI...',
    initFailed: 'Inicjalizacja wideo nie powiodła się ({{status}}): {{error}}',
    noTaskId: 'Nie otrzymano ID zadania od dostawcy wideo.',
    renderingProgress: 'Renderowanie klatek wideo za pomocą {{model}}... ({{seconds}}s)',
    generationFailed: 'Generowanie wideo nie powiodło się.',
    generatedSuccess: 'Wideo wygenerowane pomyślnie!',
    timeout: 'Przekroczono limit czasu: renderowanie wideo trwało dłużej niż 180 sekund.',
    noDriver: 'Brak kompatybilnego sterownika wideo dla punktu końcowego "{{endpoint}}". Użyj Kie.ai lub routera Luma/Kling.'
  },
  stemSeparator: {
    models: {
      htdemucsDesc: 'Zalecany: 4 wyizolowane ścieżki (Wokal, Perkusja, Bas, Melodia/Inne) o wysokiej czystości fazowej.',
      htdemucs6sDesc: '6 ścieżek: Wokal, Perkusja, Bas, Gitara, Pianino i Akompaniament dla bogatych aranżacji.',
      htdemucsFtDesc: 'Model High-Fidelity o zmaksymalizowanej precyzji transjentów dla wokalu i perkusji.',
      mdxExtraDesc: 'Wiodący model do krystalicznie czystych a cappelli i precyzyjnej izolacji wokalu.',
      mdxQDesc: 'Bardzo szybki algorytm do szybkiego samplingu, bootlegów i szkiców remiksów.'
    },
    replicateDesc4Stems: 'Usługa chmurowa Replicate Demucs v4 dla 4 oddzielnych ścieżek audio.',
    replicateDescFast: 'Szybka izolacja ścieżek na infrastrukturze GPU Replicate.',
    standardBadge: 'Standard',
    defaultModelDesc: 'Domyślny model ustawiony w profilu API.',
    noEndpoint: 'Brak skonfigurowanego punktu końcowego API do separacji ścieżek.',
    connecting: 'Łączenie z {{name}}...',
    stemApiFallback: 'Stem API',
    replicateTokenRequired: 'Wymagany token API Replicate.',
    uploadingReplicate: 'Przesyłanie audio do Replicate Cloud...',
    replicateApiError: 'Błąd Replicate API ({{status}}): {{error}}',
    replicateSeparating: 'Replicate Demucs rozdziela ścieżki...',
    replicateFailed: 'Separacja ścieżek Replicate nie powiodła się.',
    timeout: 'Przekroczono limit czasu separacji ścieżek.',
    sendingToServer: 'Wysyłanie pliku audio do {{name}}...',
    demucsServerFallback: 'Serwer Demucs',
    serverApiError: 'Błąd API serwera ścieżek ({{status}}): {{error}}',
    loadingStems: 'Ładowanie rozdzielonych ścieżek do Studia...'
  },
  voice: {
    ttsModels: {
      elevenMultilingualDesc: 'Znakomite klonowanie głosu i niuanse',
      elevenTurboDesc: 'Niskie opóźnienie i 32 języki',
      elevenDialogueDesc: 'Emocjonalne dialogi i sceny wielogłosowe',
      geminiTtsDesc: 'Ultraszybka multimodalna synteza mowy',
      openaiTts1Name: 'OpenAI tts-1 (Standardowy i Szybki)',
      openaiTts1Desc: 'Zoptymalizowany pod kątem niskich opóźnień',
      openaiTts1HdDesc: 'Najwyższa jakość dźwięku i czystość',
      elevenFlashDesc: 'Ultraszybkie generowanie',
      kieElevenMultilingualDesc: 'Emocjonalne niuanse i 32 języki',
      kieElevenTurboDesc: 'Ekstremalnie niskie opóźnienie i wysoka jakość',
      kieElevenDialogueDesc: 'Specjalizacja w dialogach i scenach wieloosobowych',
      kieGeminiTtsDesc: 'Ultraszybka multimodalna synteza mowy od Google',
      kieOpenaiTts1Name: 'OpenAI tts-1 (Kie.ai Szybki)',
      kieOpenaiTts1Desc: 'Zoptymalizowany pod czas rzeczywisty i niskie opóźnienie',
      kieOpenaiTts1HdDesc: 'Najwyższa rozdzielczość i klarowność dźwięku',
      profileElevenMultilingualDesc: 'Najwyższa jakość klonowania i mowy',
      profileElevenTurboDesc: 'Niskie opóźnienie',
      profileElevenDialogueDesc: 'Emocjonalne dialogi',
      profileElevenFlashDesc: 'Ultraszybki',
      profileOpenaiTts1Desc: 'Zoptymalizowany pod czas rzeczywisty'
    },
    sttModels: {
      whisper1Desc: 'Standardowy model Whisper dla wielu języków',
      nemotronDesc: 'Precyzyjna transkrypcja mowy na tekst',
      groqWhisperDesc: 'Niezwykle szybka transkrypcja z akceleracją LPU',
      groqWhisperTurboDesc: 'Najnowszy model Turbo o zoptymalizowanej szybkości',
      distilWhisperEnName: 'Groq Distil-Whisper (Angielski)',
      distilWhisperEnDesc: 'Specjalizacja w języku angielskim',
      kieWhisper1Desc: 'Rozpoznawanie mowy Whisper przez Kie.ai',
      kieNemotronDesc: 'Precyzyjna transkrypcja przez Kie.ai'
    },
    noModelSpecified: 'Nie podano modelu.',
    notVerifiedTts: '"{{modelId}}" nie jest zweryfikowanym modelem Text-to-Speech.',
    notVerifiedStt: '"{{modelId}}" nie jest zweryfikowanym modelem Speech-to-Text.',
    textOnlyReason: '"{{model}}" jest modelem wyłącznie tekstowym/czatowym i nie obsługuje bezpośrednio {{typeLabel}}.',
    typeTts: 'syntezy mowy (TTS)',
    typeStt: 'transkrypcji audio (STT)',
    indexedDbUnsupported: 'IndexedDB nie jest obsługiwana.',
    webSpeechUnavailable: 'Web Speech Synthesis nie jest dostępna w tej przeglądarce.',
    micUnsupported: 'Dostęp do mikrofonu nie jest obsługiwany w tej przeglądarce.',
    sttUnsupported: 'Rozpoznawanie mowy nie jest obsługiwane w tej przeglądarce.',
    kieKeyMissing: 'Brak klucza API Kie.ai.',
    kieTtsError: 'Błąd Kie.ai TTS ({{status}}): {{error}}',
    kieCreateTaskFailed: 'Błąd Kie.ai: {{error}}',
    kieCreateTaskDefault: 'Nie można utworzyć zadania',
    kieNoTaskId: 'Kie.ai nie zwróciło ID zadania dla syntezy mowy.',
    kieSynthFailed: 'Synteza Kie.ai TTS nie powiodła się.',
    kieCompletedNoUrl: 'Kie.ai zgłosiło ukończenie, ale nie podało prawidłowego adresu URL audio.',
    kieTimeout: 'Limit czasu Kie.ai TTS: po 90s brak gotowego pliku audio.',
    missingTtsText: 'Wpisz tekst do wygenerowania mowy.',
    ttsError: 'Błąd TTS ({{status}}): {{error}}',
    missingAudioFile: 'Brak pliku audio do transkrypcji.',
    whisperSttError: 'Błąd Whisper STT ({{status}}): {{error}}',
    missingElevenLabsKey: 'Brak klucza API ElevenLabs.',
    missingElevenLabsVoice: 'Nie wybrano ID głosu dla ElevenLabs.',
    elevenLabsTtsError: 'Błąd ElevenLabs TTS: {{error}}',
    sttLanguages: {
      'de-DE': '🇩🇪 Niemiecki (Niemcy)',
      'de-AT': '🇦🇹 Niemiecki (Austria)',
      'de-CH': '🇨🇭 Niemiecki (Szwajcaria)',
      'de-LU': '🇱🇺 Niemiecki (Luksemburg)',
      'de-BE': '🇧🇪 Niemiecki (Belgia)',
      'de-LI': '🇱🇮 Niemiecki (Liechtenstein)',
      'en-US': '🇺🇸 Angielski (USA)',
      'en-GB': '🇬🇧 Angielski (Wielka Brytania)',
      'en-AU': '🇦🇺 Angielski (Australia)',
      'en-CA': '🇨🇦 Angielski (Kanada)',
      'en-IE': '🇮🇪 Angielski (Irlandia)',
      'en-NZ': '🇳🇿 Angielski (Nowa Zelandia)',
      'en-ZA': '🇿🇦 Angielski (RPA)',
      'en-IN': '🇮🇳 Angielski (Indie)',
      'en-SG': '🇸🇬 Angielski (Singapur)',
      'en-PH': '🇵🇭 Angielski (Filipiny)',
      'es-ES': '🇪🇸 Hiszpański (Hiszpania)',
      'es-MX': '🇲🇽 Hiszpański (Meksyk)',
      'es-US': '🇺🇸 Hiszpański (USA)',
      'es-AR': '🇦🇷 Hiszpański (Argentyna)',
      'es-CO': '🇨🇴 Hiszpański (Kolumbia)',
      'es-CL': '🇨🇱 Hiszpański (Chile)',
      'es-PE': '🇵🇪 Hiszpański (Peru)',
      'fr-FR': '🇫🇷 Francuski (Francja)',
      'fr-CA': '🇨🇦 Francuski (Kanada)',
      'fr-CH': '🇨🇭 Francuski (Szwajcaria)',
      'fr-BE': '🇧🇪 Francuski (Belgia)',
      'it-IT': '🇮🇹 Włoski (Włochy)',
      'it-CH': '🇨🇭 Włoski (Szwajcaria)',
      'pt-PT': '🇵🇹 Portugalski (Portugalia)',
      'pt-BR': '🇧🇷 Portugalski (Brazylia)',
      'ca-ES': '🇪🇸 Kataloński (Hiszpania)',
      'gl-ES': '🇪🇸 Galicyjski (Hiszpania)',
      'eu-ES': '🇪🇸 Baskijski (Hiszpania)',
      'nl-NL': '🇳🇱 Niderlandzki (Holandia)',
      'nl-BE': '🇧🇪 Flamandzki / Niderlandzki (Belgia)',
      'sv-SE': '🇸🇪 Szwedzki (Szwecja)',
      'da-DK': '🇩🇰 Duński (Dania)',
      'no-NO': '🇳🇴 Norweski (Bokmål)',
      'fi-FI': '🇫🇮 Fiński (Finlandia)',
      'is-IS': '🇮🇸 Islandzki (Islandia)',
      'pl-PL': '🇵🇱 Polski (Polska)',
      'uk-UA': '🇺🇦 Ukraiński (Ukraina)',
      'ru-RU': '🇷🇺 Rosyjski (Rosja)',
      'tr-TR': '🇹🇷 Turecki (Turcja)',
      'cs-CZ': '🇨🇿 Czeski (Czechy)',
      'sk-SK': '🇸🇰 Słowacki (Słowacja)',
      'hu-HU': '🇭🇺 Węgierski (Węgry)',
      'ro-RO': '🇷🇴 Rumuński (Rumunia)',
      'bg-BG': '🇧🇬 Bułgarski (Bułgaria)',
      'el-GR': '🇬🇷 Grecki (Grecja)',
      'hr-HR': '🇭🇷 Chorwacki (Chorwacja)',
      'sr-RS': '🇷🇸 Serbski (Serbia)',
      'sl-SI': '🇸🇮 Słoweński (Słowenia)',
      'bs-BA': '🇧🇦 Bośniacki (Bośnia)',
      'mk-MK': '🇲🇰 Macedoński (Macedonia Północna)',
      'sq-AL': '🇦🇱 Albański (Albania)',
      'et-EE': '🇪🇪 Estoński (Estonia)',
      'lv-LV': '🇱🇻 Łotewski (Łotwa)',
      'lt-LT': '🇱🇹 Litewski (Litwa)',
      'ka-GE': '🇬🇪 Gruziński (Gruzja)',
      'hy-AM': '🇦🇲 Ormiański (Armenia)',
      'az-AZ': '🇦🇿 Azerbejdżański (Azerbejdżan)',
      'kk-KZ': '🇰🇿 Kazachski (Kazachstan)',
      'uz-UZ': '🇺🇿 Uzbecki (Uzbekistan)',
      'mn-MN': '🇲🇳 Mongolski (Mongolia)',
      'ar-SA': '🇸🇦 Arabski (Arabia Saudyjska)',
      'ar-AE': '🇦🇪 Arabski (ZEA)',
      'ar-EG': '🇪🇬 Arabski (Egipt)',
      'he-IL': '🇮🇱 Hebrajski (Izrael)',
      'fa-IR': '🇮🇷 Perski / Farsi (Iran)',
      'hi-IN': '🇮🇳 Hindi (Indie)',
      'bn-BD': '🇧🇩 Bengalski (Bangladesz)',
      'bn-IN': '🇮🇳 Bengalski (Indie)',
      'ur-PK': '🇵🇰 Urdu (Pakistan)',
      'ta-IN': '🇮🇳 Tamilski (Indie)',
      'te-IN': '🇮🇳 Telugu (Indie)',
      'mr-IN': '🇮🇳 Marathi (Indie)',
      'gu-IN': '🇮🇳 Gudżarati (Indie)',
      'kn-IN': '🇮🇳 Kannada (Indie)',
      'ml-IN': '🇮🇳 Malajalam (Indie)',
      'pa-IN': '🇮🇳 Pendżabski (Indie)',
      'ne-NP': '🇳🇵 Nepalski (Nepal)',
      'si-LK': '🇱🇰 Syngaleski (Sri Lanka)',
      'ja-JP': '🇯🇵 Japoński (Japonia)',
      'zh-CN': '🇨🇳 Chiński (Mandaryński, ChRL)',
      'zh-TW': '🇹🇼 Chiński (Tajwan)',
      'zh-HK': '🇭🇰 Kantoński (Hongkong)',
      'ko-KR': '🇰🇷 Koreański (Korea)',
      'vi-VN': '🇻🇳 Wietnamski (Wietnam)',
      'th-TH': '🇹🇭 Tajski (Tajlandia)',
      'id-ID': '🇮🇩 Indonezyjski (Indonezja)',
      'ms-MY': '🇲🇾 Malajski (Malezja)',
      'fil-PH': '🇵🇭 Filipiński / Tagalog (Filipiny)',
      'sw-KE': '🇰🇪 Suahili (Kenia)',
      'sw-TZ': '🇹🇿 Suahili (Tanzania)',
      'af-ZA': '🇿🇦 Afrikaans (RPA)',
      'am-ET': '🇪🇹 Amharski (Etiopia)',
      custom: '✏️ Własny kod języka BCP-47...',
      customSublabel: 'np. lb-LU, la'
    }
  },
  apiProfile: {
    modelSublabels: {
      gemini38: 'Najnowsza generacja (GA) • Flagowa szybkość i Audio/Vision',
      gemini36: 'Wydajny i szczegółowy dla Audio i Vision',
      gemini15Flash: 'Klasyczny model',
      gemini15Pro: 'Klasyczny model Pro z dużym kontekstem',
      gpt4o: 'Flagowy Omni Multimodal (Tekst, Obraz, Audio)',
      gpt4oMini: 'Szybki, tani i bardzo wydajny',
      gpt4oAudio: 'Specjalizacja w bezpośrednim rozumieniu audio',
      o3Mini: 'Szybki model rozumowania',
      o1: 'Głębokie myślenie i logika',
      claude37: 'Najnowsza hybrydowa architektura rozumowania i kodu',
      claude35Sonnet: 'Świetny do kodu i architektury systemów',
      claude35Haiku: 'Ultraszybki i kompaktowy',
      gpt62Sol: 'Najnowszy model wysokiej wydajności na Kie.ai',
      gpt61Sol: 'Zrównoważone rozumowanie i kodowanie',
      gpt61Terra: 'Wysoka przepustowość',
      gpt52: 'Wszechstronny model Kie.ai',
      llama33Groq: 'Niezwykle szybki na Groq LPU',
      llama31Groq: 'Błyskawiczny do prostych zapytań',
      whisperGroq: 'Transkrypcja i analiza audio na Groq',
      mixtralGroq: 'Duże okno kontekstowe',
      deepseekChat: 'Mocny model ogólny i programistyczny',
      deepseekReasoner: 'Otwarty model rozumowania',
      requestyTerra: 'Domyślny model routera Requesty',
      requestyClaude: 'Przez router Requesty',
      requestyArgon: 'Trasa Vertex przez Requesty',
      requestyAudio: 'Analiza audio przez router',
      qwen2Audio: 'Analiza i rozumienie audio',
      ollamaLlama: 'Lokalny model domyślny',
      ollamaQwen: 'Specjalizacja w kodzie',
      ollamaMistral: 'Kompaktowy i niezawodny',
      ollamaCloudGpt: 'Flagowy model Ollama Cloud',
      ollamaCloudDeepseek: 'Rozumowanie i kod w Ollama Cloud',
      ollamaCloudQwen: 'Specjalista kodowania Ollama Cloud',
      ollamaCloudGemma: 'Kompaktowy i szybki',
      htdemucs: 'Wokal, Perkusja, Bas, Inne',
      htdemucs6s: 'Wokal, Perkusja, Bas, Gitara, Pianino, Inne',
      htdemucsFt: 'Dostrojony pod wokal i perkusję',
      mdxExtra: 'Izolacja a cappella i wokalu',
      repDemucs: 'Hybrydowy Transformer Demucs',
      repDemucsFast: 'Szybka separacja ścieżek',
      mistralLarge: 'Flagowe rozumowanie i kod',
      codestral: 'Specjalizacja w generowaniu kodu',
      mistralSmall: 'Szybki i wydajny',
      grok3: 'Flagowy model xAI',
      grok3Mini: 'Szybkie rozumowanie',
      commandA: 'Tekst korporacyjny i RAG',
      commandRPlus: 'Złożone użycie narzędzi',
      togetherTurbo: 'Szybki i wydajny',
      togetherR1: 'Otwarte rozumowanie',
      togetherCoder: 'Specjalista kodowania',
      fireworksFast: 'Fireworks Fast Inference',
      fireworksR1: 'Rozumowanie Fireworks',
      sonarPro: 'Wyszukiwanie w sieci i głębokie badania',
      sonar: 'Szybkie odpowiedzi online',
      sonarReasoning: 'Rozumowanie z dostępem do sieci',
      sambanovaFast: 'Prędkość SambaNova RDU',
      sambanovaR1: 'Rozumowanie SambaNova',
      cerebras70b: 'Ultraprędkość Wafer-Scale',
      cerebras8b: 'Natychmiastowa inferencja',
      cfLlama: 'Cloudflare Workers AI',
      cfCoder: 'Kodowanie Cloudflare',
      scalewayLlama: 'Chmura UE Scaleway',
      scalewayCoder: 'Kodowanie Scaleway UE',
      fluxDev: 'Generowanie obrazów wysokiej jakości',
      fluxSchnell: 'Ultraszybkie generowanie obrazów',
      gen4Turbo: 'Szybkie generowanie wideo',
      gen3aTurbo: 'Obraz na Wideo',
      sd35Large: 'Flagowe generowanie obrazów',
      sd35Turbo: 'Szybkie generowanie obrazów',
      nova3: 'Najnowszy silnik Speech-to-Text',
      nova2: 'Sprawdzona transkrypcja',
      universal2: 'Precyzyjne rozpoznawanie mowy',
      slam1: 'Wyspecjalizowany model audio',
      customOmni: 'Omni Multimodal',
      customAudio: 'Rozumienie dźwięku',
      customQwenAudio: 'Multimodalna analiza audio',
      customWhisper: 'Transkrypcja i analiza audio',
      customGemini: 'Szybki i obsługujący dźwięk'
    }
  }
};
