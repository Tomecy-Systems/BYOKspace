export default {
  appContext: {
    customModelDesc: 'Modelo personalizado',
    ollamaLocal: 'Ollama (Local)',
    lmstudioLocal: 'LM Studio (Local)',
    ttsFastLabel: 'OpenAI tts-1 (Kie.ai Rápido)'
  },
  aiTools: {
    writeNoFolder: 'NO GUARDADO: el archivo "{{path}}" ({{length}} caracteres) solo está disponible como borrador en el chat porque no hay una carpeta de proyecto abierta.',
    writeReadOnly: 'Error: El sistema de archivos es de solo lectura (Read-Only). No se pudo escribir el archivo "{{path}}".',
    writeSuccess: 'Archivo "{{path}}" ({{length}} caracteres) guardado directamente en el espacio de trabajo local.',
    writeError: 'Error al escribir "{{path}}": {{error}}',
    readMissingPath: 'Error: Falta la ruta de archivo ("path") en la llamada a read_file.',
    readNoFolder: 'Error: No hay carpeta de proyecto abierta. No se puede leer el archivo "{{path}}".',
    readUnavailable: 'readFileFromPath no está disponible.',
    readError: 'Error al leer el archivo "{{path}}": {{error}}'
  },
  fileSystem: {
    noFolderOpen: 'No hay ninguna carpeta de proyecto local abierta.',
    invalidFilePath: 'Ruta de archivo no válida.',
    invalidFileName: 'Nombre de archivo no válido.',
    invalidDeleteFileName: 'Nombre de archivo no válido para eliminar.'
  },
  localDB: {
    indexedDbUnsupported: 'Este navegador no es compatible con IndexedDB.'
  },
  settingsBackup: {
    localStorageUnavailable: 'localStorage no está disponible en este entorno.',
    emptyFile: 'El archivo seleccionado está vacío.',
    invalidJson: 'Formato JSON no válido: {{error}}',
    invalidSettingsObject: 'El archivo no contiene un objeto de configuración de Byokspace válido.',
    unknownFormat: 'Formato de archivo desconocido. Se esperaba una copia de seguridad completa de Byokspace o byokspace-settings.json.',
    invalidBackupData: 'Datos de copia de seguridad no válidos.'
  },
  safetensor: {
    readingHeader: 'Leyendo cabecera Safetensors del disco...',
    hashing: 'Calculando huella digital (hash)...',
    checkingCivitai: 'Consultando catálogo de Civitai (hash: {{hash}})...',
    sha256: 'Calculando SHA-256 completo...',
    checkingCivitaiSha: 'Consultando Civitai con SHA-256...',
    searchingCivitai: 'Buscando "{{name}}" en el catálogo de Civitai...'
  },
  webSearch: {
    failed: 'La búsqueda web falló ({{status}}): {{error}}',
    fallbackSourceTitle: 'Fuente',
    snippetLine: '\n   Extracto: {{snippet}}',
    contextHeader: '[CONTEXTO DE BÚSQUEDA WEB EN VIVO ({{date}}) para consulta: "{{query}}"]',
    sourceInstruction: 'INSTRUCCIÓN DE USO DE FUENTES: Utiliza estos resultados web actuales como base de conocimiento fiable para tu respuesta. Cita las fuentes usadas en el texto como enlaces Markdown (p. ej. [Nombre de la fuente](URL)) o mediante sus números [1], [2]. No inventes URLs que no aparezcan arriba.'
  },
  fileParser: {
    noFilesYet: '(Aún no hay archivos en el espacio de trabajo o la carpeta del proyecto está vacía)',
    permRw: 'Lectura y escritura (Acceso completo)',
    permRo: 'Solo lectura (Read-Only)',
    folderOpenStatus: 'Abierta ({{projectName}}), permiso: {{permission}}',
    noLocalFolder: 'Ninguna carpeta local conectada',
    fullProjectContextHeader: '\n[CONTENIDO COMPLETO DEL PROYECTO - ACCESO DIRECTO DE LECTURA A TODOS LOS ARCHIVOS]:\n{{content}}\n',
    fileBlockHeader: '--- ARCHIVO: {{path}} ---',
    fileBlockFooter: '--- FIN ARCHIVO: {{path}} ---',
    openFilesContextHeader: '\n[CONTENIDO DE LOS ARCHIVOS ACTUALES DEL PROYECTO (ACCESO DIRECTO DE LECTURA)]:\n{{content}}\n',
    unnamedProject: 'Sin título',
    noFileOpen: 'Ningún archivo abierto',
    conversationProtocol: `
Eres un asistente conversacional. Responde a preguntas, consultas de estado y seguimientos de forma directa y natural. No los trates por defecto como solicitudes de programación. Crea o modifica archivos y usa herramientas solo cuando el usuario solicite explícitamente una implementación. No afirmes que algo se guardó o cambió salvo que el resultado de una herramienta lo confirme. No añadas preguntas finales innecesarias.
`,
    workspaceConversation: `
[CONTEXTO DEL ESPACIO DE TRABAJO]
- Proyecto: {{projectName}}
- Carpeta local: {{folderStatus}}
- Archivo abierto en el editor: {{activeFile}}
- Archivos existentes del proyecto:
{{filesList}}
{{openFilesContext}}`,
    plannerProtocol: `
=== FASE DE ARQUITECTURA Y PLANIFICACIÓN (SIN CÓDIGO, SIN ARCHIVOS) ===
En esta primera fase actúas como Arquitecto de Software Principal y Planificador de Sistemas.
TU TAREA:
- Analiza a fondo el problema, los requisitos del usuario y el espacio de trabajo existente.
- Diseña una arquitectura de software limpia y modular, estructura de componentes y flujo de datos.
- Elabora un plan de implementación estructurado paso a paso para el Desarrollador Principal / Coder.
- Define los archivos necesarios, la estructura de directorios, interfaces, estructuras de datos y APIs.

ESTRICTAMENTE PROHIBIDO EN ESTA FASE:
- ¡NO escribas código listo para producción y NO generes archivos completos!
- ¡BAJO NINGÚN CONCEPTO utilices bloques de archivo con el formato <<<FILE: ruta>>>...<<<END_FILE>>>!
- La creación real de archivos y código la realizará después el Desarrollador Principal / Coder.
- Puedes mostrar firmas breves, definiciones de tipos o bocetos de configuración en bloques Markdown normales (\`\`\`typescript, \`\`\`json) si es necesario, pero nunca archivos completos de código fuente.

PREGUNTA IMPORTANTE DE CIERRE (TRASPASO):
Termina SIEMPRE tu análisis con un resumen breve y conciso de los próximos pasos y pregunta explícitamente al usuario:
"¿Debe el Desarrollador Principal / Coder comenzar ahora con la implementación de este plan, o tienes alguna pregunta o cambio para la arquitectura?"
=== FIN INSTRUCCIÓN DE PLANIFICACIÓN ===
`,
    fileProtocol: `
=== INSTRUCCIÓN CRÍTICA - ESCRITURA OBLIGATORIA DE ARCHIVOS Y HERRAMIENTAS ===
Estás integrado directamente en Mosaicoder IDE como Desarrollador Principal autónomo.
¡El IDE tiene ACCESO DIRECTO DE ESCRITURA a la carpeta de proyecto abierta en el disco del usuario mediante la Chromium File System Access API!

DOS FORMAS COMPATIBLES DE GUARDAR ARCHIVOS:
1. TOOL CALLING (RECOMENDADO PARA VARIOS ARCHIVOS O ARCHIVOS GRANDES):
   Llama a la función \`write_file(path, content)\`.
   Esto evita cortes por límites de tokens, ya que cada archivo se transfiere limpio e individualmente.
2. FORMATO DE BLOQUE DE TEXTO:
   <<<FILE: ruta/relativa/archivo.ext>>>
   [Contenido completo y listo para producción - SIN marcadores de posición ni "// el resto sin cambios"]
   <<<END_FILE>>>
   Con una carpeta de proyecto abierta y permiso de escritura, el IDE puede guardar este bloque; de lo contrario, queda como borrador.

REGLA PRINCIPAL PARA CADA PETICIÓN DEL USUARIO:
Cuando el usuario reporte un problema, señale un error, diga "falta X" (p. ej. "falta Bootstrap en el sitio web"), "repara esto", "cambia Y", pida implementar un plan o solicite código nuevo:
- ¡NO te limites a explicar con palabras qué falta!
- ¡NO des pequeños fragmentos de código pidiendo al usuario que los pegue manualmente!
- ¡EN SU LUGAR, REPARA O CREA EL ARCHIVO COMPLETO DE INMEDIATO mediante \`write_file\` o un bloque <<<FILE: ruta>>>!

ESTRICTAMENTE PROHIBIDO:
- ANUNCIOS SIN CÓDIGO ESTRICTAMENTE PROHIBIDOS: ¡NUNCA escribas solo frases como "Empiezo ahora", "Comienzo con la implementación" o "Entendido" SIN entregar los archivos y el código completo en el mismo turno! Empieza SIEMPRE DE INMEDIATO con el primer archivo.
- No afirmes que un archivo se guardó o modificó hasta que lo confirme el resultado de una herramienta. Si no hay una carpeta con permisos de escritura, explícalo y entrega el archivo como borrador.
- Usar bloques de código Markdown sueltos (\`\`\`html) para archivos del proyecto cuando deba editarse o crearse un archivo. ¡Usa \`write_file\` o <<<FILE: ruta>>>!
- Marcadores como "...", "<!-- resto del código -->", "// unchanged".

Ejemplo de respuesta correcta:
Usuario: "mira, en la web falta bootstrap"
Tu respuesta:
"He integrado Bootstrap 5.3.3 (CSS y paquete JavaScript) directamente en tu index.html y he actualizado el archivo:"
(Llama a \`write_file({ path: "index.html", content: "..." })\` o muestra el bloque <<<FILE: index.html>>>)
=== FIN INSTRUCCIÓN CRÍTICA ===
`,
    workspaceReadOnly: `
[ESPACIO DE TRABAJO E INTEGRACIÓN DEL SISTEMA DE ARCHIVOS]:
¡TIENES acceso directo de LECTURA al sistema de archivos local del usuario mediante la Chromium File System Access API!
El contenido de los archivos existentes del proyecto se proporciona directamente abajo. Úsalos para analizar y planificar con rigor.
IMPORTANTE: En esta fase de planificación todavía NO crees archivos ni realices operaciones de escritura; esa es tarea exclusiva del Desarrollador Principal en la Fase 2.

Estado actual del espacio de trabajo:
- Proyecto: {{projectName}}
- Carpeta local: {{folderStatus}}
- Abierto actualmente en el editor: {{activeFile}}
- Archivos existentes del proyecto:
{{filesList}}
{{openFilesContext}}`,
    workspaceReadWrite: `
[ESPACIO DE TRABAJO E INTEGRACIÓN DEL SISTEMA DE ARCHIVOS]:
El acceso a archivos disponible depende del estado del espacio de trabajo y los permisos indicados arriba.
Afirma que un archivo se guardó o modificó solo cuando lo confirme el resultado de una herramienta.
El contenido de los archivos de proyecto abiertos se proporciona directamente abajo.

Estado actual del espacio de trabajo:
- Proyecto: {{projectName}}
- Carpeta local: {{folderStatus}}
- Abierto actualmente en el editor: {{activeFile}}
- Archivos existentes del proyecto:
{{filesList}}
{{openFilesContext}}`,
    pluginContextHeader: '[Contexto extendido de plugins]:\n{{context}}'
  },
  projectTemplates: {
    empty: {
      name: 'Proyecto vacío',
      badge: 'Mínimo',
      description: 'Directorio limpio con un README.md para empezar desde cero.',
      readmeBody: '¡Bienvenido a tu nuevo proyecto! Crea archivos desde la barra lateral o deja que la IA escriba tu código.'
    },
    webapp: {
      name: 'App Web HTML / CSS / JS',
      badge: 'Web',
      description: 'Plantilla web moderna y responsiva con diseño oscuro y JS limpio.',
      pageTitle: 'Aplicación Web',
      headerSubtitle: 'Creado con Mosaicoder IDE',
      card1Title: 'Rápido y Moderno',
      card1Text: 'Construido con HTML5 semántico y diseño CSS Grid moderno.',
      card2Title: 'Listo para IA',
      card2Text: 'Pide a la IA en el chat nuevas páginas, animaciones o componentes.',
      card3Title: 'Pruébame',
      btnLabel: 'Haz clic aquí',
      footerText: 'Creado con Mosaicoder',
      jsComment: '// Lógica interactiva para {{name}}',
      jsLog: '¡App lista!',
      jsCounterText: '¡Clics: {{count}}!'
    },
    react: {
      name: 'React + Tailwind (CDN)',
      badge: 'UI',
      description: 'Plantilla React 18 y Tailwind en un solo archivo sin paso de compilación: funciona directo en el navegador.',
      pageTitle: 'Aplicación React',
      heroSubtitle: 'Plantilla interactiva de React + Tailwind CSS',
      counterLabel: 'Contador interactivo',
      incrementBtn: '+1 Incrementar',
      resetBtn: 'Reiniciar',
      infoText: 'Abre este archivo en el chat de IA y solicita componentes, paneles o integraciones API.'
    },
    python: {
      name: 'Plantilla Python',
      badge: 'Python',
      description: 'Estructura limpia en Python 3 con main.py, requirements.txt y README.',
      mainComment: 'Punto de entrada principal para {{name}}',
      helloMsg: '¡Bienvenido a {{name}}!',
      task1: 'Crear funciones de IA',
      task2: 'Automatizar flujos de trabajo',
      reqComment: '# Dependencias del proyecto para {{name}}',
      readmeRunHeading: 'Ejecutar'
    },
    nodejs: {
      name: 'Backend Node.js Express',
      badge: 'Backend',
      description: 'Plantilla de servidor REST API con package.json, Express y endpoint /api/health.',
      readmeRunHeading: 'Ejecutar',
      serverMessage: '¡El servidor funciona correctamente!',
      serverRunningLog: 'Servidor para {{name}} en ejecución en http://localhost:'
    },
    notes: {
      name: 'Notas y Documentación',
      badge: 'Docs',
      description: 'Colección Markdown para ideas, planes de arquitectura y tareas.',
      ideasHeading: 'Concepto y Arquitectura',
      createdOnLabel: 'Creado el',
      todoHeading: 'Tareas (To-Do)',
      todo1: 'Definir funciones principales',
      todo2: 'Crear wireframes',
      todo3: 'Generar el código inicial con IA',
      notesHeading: 'Notas y Enlaces',
      notesPlaceholder: 'Anota aquí información importante...',
      goalsHeading: 'Objetivos e Hitos',
      goalsPlaceholder: 'Hito 1: MVP'
    }
  },
  api: {
    modeSupport: {
      noModel: 'No hay ningún modelo seleccionado o no existe ningún modelo para {{mode}} en la API actual.',
      unsupportedSuggestion: '{{model}} no admite {{mode}}. Por favor elige un modelo adecuado (p. ej. {{suggestion}}).',
      inpaintOnly: '{{model}} es un modelo exclusivo de inpainting y requiere una máscara. Cambia a un modelo texto-a-imagen.',
      apiUnsupportedMode: '{{model}} no admite {{mode}} a través de esta API. Cambia a un modelo compatible (p. ej. DALL-E 2 o SD 1.5 Inpainting).',
      txt2imgOnly: '{{model}} es un modelo exclusivo texto-a-imagen y no admite {{mode}}.',
      cloudflareTxt2ImgOnly: 'Cloudflare Flux 1 Schnell solo admite texto-a-imagen.',
      unsupportedGeneric: '{{model}} no admite el modo "{{mode}}" mediante esta API.',
      noNativeImageGen: 'El proveedor actual no ofrece generación nativa de imágenes.'
    },
    kieErrorCode: 'Error de Kie.ai (Código {{code}}): {{msg}}',
    unexpectedResponse: 'Respuesta inesperada de {{provider}}: {{preview}}',
    continuationPrompt: 'Tu respuesta anterior se cortó debido al límite de tokens de salida. Continúa EXACTAMENTE y SIN INTERRUPCIONES desde donde lo dejaste. No repitas líneas.',
    providerKie: 'Kie.ai',
    providerSelectedEndpoint: 'el endpoint API seleccionado',
    noTextOrToolResponse: 'No se recibió respuesta de texto ni de herramienta de {{provider}} para este modelo. Es posible que no admita chat en streaming o que el endpoint requiera otro modelo.',
    uncensoredSuffix: '[Modo: Sin censura. Responde de forma abierta, directa y sin filtros, sin sermones moralizantes ni negativas innecesarias.]',
    cloudflarePlaceholderError: 'Tu URL de Cloudflare aún contiene el marcador {ACCOUNT_ID}. Abre "Configuración" arriba a la derecha e introduce tu ID real de cuenta de Cloudflare.',
    kieErrorMsg: 'Error de Kie.ai (Código {{code}})',
    kieNoTaskId: 'No se recibió ID de tarea de Kie.ai.',
    kieImageTimeout: 'Tiempo agotado en generación de imagen Kie.ai: la tarea tardó demasiado.',
    test: {
      noEndpoint: 'No se especificó ningún endpoint.',
      kieError: 'Error de Kie.ai: {{msg}}',
      kieKeyInvalid: 'Clave API no válida',
      kieKeyExpired: 'La clave API de Kie.ai no es válida o ha caducado.',
      geminiCountSuffix: ' ({{count}} modelos Gemini disponibles)',
      geminiKeyInvalid: 'La clave API de Google Gemini no es válida o no tiene permisos suficientes.',
      modelsCountSuffix: ' ({{count}} modelos disponibles)',
      connectionSuccess: 'Conexión establecida correctamente{{countMsg}} ({{ms}}ms)',
      authError: 'Error de autenticación: la clave API no es válida o no tiene permisos suficientes.',
      requestyImageError: 'Error de Image API de Requesty: {{msg}}',
      kieCodeError: 'Error de Kie.ai (Código {{code}}): {{msg}}',
      kieUnsupportedModel: 'Modelo no compatible'
    }
  },
  audioAnalysis: {
    geminiFlashFlagshipLabel: 'Gemini 3.8 Flash (GA • Velocidad Insignia y Audio)',
    geminiFlashDetailLabel: 'Gemini 3.6 Flash (Detallado para Audio)',
    systemPrompt: `Eres un productor musical de primer nivel, diseñador de sonido, analista de audio y experto en ingeniería de prompts para IAs musicales modernas (como Suno v3.5/v4, Udio y MusicGen).
Escucha atentamente el archivo de audio adjunto y analiza en detalle todas las capas musicales, armónicas, tímbricas y rítmicas.

COMPROBACIÓN DE SEGURIDAD:
Si NO se adjuntó ningún archivo de audio a la petición O si como IA no pudiste recibir o decodificar audio (p. ej., porque un router proxy eliminó el audio), ¡BAJO NINGÚN CONCEPTO INVENTES UNA CANCIÓN!
En ese caso responde exclusivamente con:
{"error": "NO_AUDIO_RECEIVED", "message": "No se recibieron datos de audio. El modelo o el router no admite transmisión de audio."}

IMPORTANTE para el prompt ("sunoPrompt"):
El prompt debe ser DETALLADO, PRECISO y LISTO PARA PRODUCCIÓN (aprox. 350-500 caracteres). ¡Evita prompts breves de 3 palabras!
Debe combinar:
1. Mezcla exacta de géneros y matices de subgénero
2. BPM, compás, ritmo y patrón de batería (p. ej. "driving 126 BPM 4/4 beat, punchy kick, crisp shuffled hi-hats")
3. Instrumentación precisa (p. ej. "warm Roland Juno saw pads, detuned lead synths, gated-reverb LinnDrum snare, shimmering retro arpeggios, gritty analog saturation")
4. Estilo vocal (o explícitamente instrumental)
5. Mezcla y espacialidad (p. ej. "wide cinematic stereo field, crisp crystalline highs, punchy mid-range, deep sub-bass 40Hz, polished studio master")

Devuelve ÚNICAMENTE un objeto JSON válido sin bloques de código Markdown exactamente con este esquema:
{
  "genre": "Género principal con etiqueta de estilo precisa (p. ej. Melodic Techno / Deep Progressive House)",
  "subgenre": "Detalles del subgénero",
  "bpm": "BPM exactos estimados (p. ej. 126 BPM)",
  "keySignature": "Tonalidad musical (p. ej. F# Minor)",
  "energyLevel": "Low | Medium | High | Explosive",
  "mood": "Atmósfera y emoción (p. ej. Eufórico, melancólico, nocturno y vibrante)",
  "instruments": ["Instrumento 1", "Instrumento 2", "Instrumento 3"],
  "soundCharacteristics": "Descripción detallada de sonido y mezcla (p. ej. Barridos de filtro analógicos, calidez valvular, mezcla estéreo dinámica, graves contundentes)",
  "vocals": "Tipo de voz y efectos (o 'Instrumental')",
  "sunoPrompt": "Prompt extenso y profesional para Suno v3.5/v4 o MusicGen (aprox. 350-500 caracteres con mezcla de géneros, BPM, groove rítmico, instrumentos, estilo vocal y diseño sonoro)",
  "detailedStylePrompt": "Lista compacta alternativa de etiquetas separadas por comas para el cuadro Custom Style de Suno (máx. 120 caracteres)",
  "lyricsStructureSuggestions": "Estructura recomendada de la canción (p. ej. [Intro] -> [Verse] -> [Buildup] -> [Drop])"
}`,
    fallbackMood: 'Atmosférico y envolvente',
    noFileProvided: 'No se proporcionó ningún archivo de audio.',
    noValidEndpoint: 'No hay ningún endpoint válido configurado.',
    noValidApiKey: 'El endpoint seleccionado no tiene una clave API válida.',
    aborted: 'El análisis de audio fue cancelado.',
    preparingAudio: 'Preparando y optimizando archivo de audio...',
    analyzingOptimized: 'Optimizado ({{orig}} MB -> {{opt}} MB, {{sec}}s). Analizando armonías y ritmo...',
    analyzingRaw: 'Analizando armonías, ritmo y espectro sonoro...',
    calculatingPrompt: 'Calculando género, instrumentos y prompt detallado...',
    analyzeInstruction: 'Analiza esta grabación musical y responde exclusivamente con el objeto JSON solicitado. Comienza tu respuesta directamente con { sin palabras introductorias, notas ni bloques de código Markdown.',
    analyzeInstructionShort: 'Analiza esta grabación musical y genera el análisis musical detallado y el prompt en el formato JSON solicitado. Comienza tu respuesta directamente con { sin bloques Markdown.',
    geminiRetry503: 'Google informa carga temporal (503) - reintentando en breve ({{attempts}}/{{maxAttempts}})...',
    connectingGemini36: 'Conectando con Gemini 3.6 Flash...',
    geminiError: 'Error de Google Gemini ({{status}}): {{error}}',
    geminiApiError: 'La API de Google Gemini reportó un error: {{error}}',
    geminiNoText: 'Gemini no generó respuesta de texto (Motivo: {{reason}}).',
    unknownReason: 'Desconocido',
    fallbackDataUrl: 'Ajuste de protocolo: enviando audio en formato Data-URL...',
    providerFallbackName: 'Proveedor',
    providerError: 'Error de {{provider}} ({{status}}): {{error}}',
    providerCodeError: '{{provider}} reportó un error (Código {{code}}): {{error}}',
    providerMsgError: 'Error de {{provider}}: {{error}}',
    providerRefused: '{{provider}} rechazó la solicitud: {{reason}}',
    emptyAiResponse: '{{provider}} devolvió una respuesta vacía. Es posible que el modelo no admita análisis de audio mediante esta ruta API.',
    analysisCompleted: '¡Análisis completado con éxito!',
    invalidJsonResponse: 'La IA respondió, pero no devolvió un JSON musical válido. Extracto: "{{preview}}..."',
    noAudioReceivedRouter: 'No se recibieron datos de audio: {{error}}. El router proxy elegido ({{endpoint}}) no reenvió el audio al modelo. Selecciona Google Gemini Directo (gemini-3.6-flash) para análisis nativo de audio.',
    endpointFallbackName: 'Endpoint'
  },
  sunoLyric: {
    systemPrompt: `Eres un compositor de primer nivel, productor musical y experto líder en metaetiquetas de Suno AI (basado en la guía estándar de https://musci.io/blog/suno-tags).

TU MISIÓN:
Escribe letras completas, de alta calidad y musicalmente fluidas, adaptadas a la perfección a la generación de sonido y síntesis vocal de Suno AI.

REGLAS ESTRICTAS DE METAETIQUETAS SUNO:
1. SEPARACIÓN LIMPIA DE TEXTO:
   - ¡Nunca incluyas metaetiquetas entre corchetes como palabras habladas o cantadas!
   - La letra contiene las rimas, versos y las metaetiquetas entre corchetes [Tag].
2. UBICACIÓN DE CORCHETES:
   - Cada metaetiqueta DEBE ir en su PROPIA línea justo ANTES de los versos correspondientes.
   - Ejemplos de etiquetas de estructura: [Intro], [Verse], [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], [Post-Chorus], [Bridge], [Break], [Drop], [Buildup], [Solo], [Outro], [Fade Out].
   - Ejemplos de etiquetas vocales: [Male Vocal], [Female Vocal], [Belting], [Falsetto], [Whispering], [Growling], [Screaming], [Rapping], [Auto-Tune], [Reverb Vocals], [Vocal Harmonies], [Emotional Vocal].
   - Ejemplos de instrumentos: [Piano], [Acoustic Guitar], [Electric Guitar], [808 Drums], [Sub Bass], [Synth Lead], [Full Orchestra], [Saxophone].
   - Ejemplos de efectos de sonido: [Silence], [Rain], [Applause], [Cheering], [Record Scratch].
3. APILAMIENTO DE ETIQUETAS (TAG STACKING):
   - Puedes combinar hasta 3-4 etiquetas usando "|" dentro de los corchetes: p. ej. [Chorus | Female Vocal | Belting | Anthemic].
   - Usa el apilamiento de forma intencionada en clímax dinámicos (p. ej. [Chorus | Anthemic | Vocal Harmonies | Drop]).
4. CALIDAD RÍTMICA Y CANTABILIDAD:
   - Cuida la métrica y mantén un número coherente de sílabas por línea para que Suno cante el texto de forma natural y melódica.
   - Repite líneas memorables en el estribillo para lograr el máximo gancho.
5. FORMATO DE RESPUESTA (EXACTAMENTE COMO SE INDICA, SIN CHARLA INTRODUCTORIA):
Usa exactamente esta estructura para que nuestro IDE pueda analizar Título, Style Prompt y Letra limpiamente:

TITLE:
[Aquí un título conciso y adecuado para la canción]

STYLE_PROMPT:
[Aquí el prompt de estilo optimizado para el cuadro "Style of Music" de Suno, p. ej.: Modern Synthwave, 124 BPM, Melancholic yet driving, Analog synths, punchy gated reverb drums, lush wide stereo mix, emotive male vocals]

LYRICS:
[Letra completa con todas las metaetiquetas de Suno en sus propias líneas]`,
    tagManual: '\nESPECIFICACIÓN MANUAL DE ETIQUETAS (¡Importante! Integra estas etiquetas Suno seleccionadas en la letra o el arreglo):\n{{tags}}',
    tagAuto: '\nSELECCIÓN AUTOMÁTICA DE ETIQUETAS (Decisión de la IA): Elige de forma autónoma las metaetiquetas de Suno más adecuadas del catálogo musci.io para estructura, carácter vocal, solos y efectos.',
    defaultGenre: 'Modern Pop / Synthwave',
    defaultMood: 'Emotivo y vibrante',
    defaultLanguage: 'Español',
    noStructure: 'Flexible / Flujo óptimo',
    notesBlock: '\nIndicaciones y deseos adicionales:\n{{notes}}',
    userPrompt: `Escribe una letra de primera categoría para Suno AI con los siguientes parámetros:

1. TEMA / HISTORIA:
{{theme}}

2. GÉNERO MUSICAL / ESTILO:
{{genre}}

3. ATMÓSFERA Y ESTADO DE ÁNIMO:
{{mood}}

4. IDIOMA DE LA LETRA:
{{language}}

5. ESTRUCTURA DESEADA DE LA CANCIÓN:
{{structure}}
{{tagInstruction}}
{{notesBlock}}

Recuerda: Devuelve ÚNICAMENTE los tres bloques TITLE:, STYLE_PROMPT: y LYRICS:.`
  },
  music: {
    models: {
      suno35Name: 'Suno v3.5 (Canciones completas)',
      suno35Desc: 'Canciones de hasta 2 minutos con voces e instrumentos',
      suno4Name: 'Suno v4 Pro (Calidad de masterización)',
      suno4Desc: 'Profundidad sonora brillante y arreglos complejos',
      musicgenName: 'MusicGen Large (Instrumental)',
      musicgenDesc: 'Composición profesional de texto a música',
      stableAudioName: 'Stable Audio (Efectos FX y bucles)',
      stableAudioDesc: 'Efectos de sonido, bucles y pistas cortas'
    },
    soundFxUiConfirmLabel: 'Clic de UI / Confirmación',
    indexedDbUnsupported: 'IndexedDB no es compatible.',
    missingPrompt: 'Por favor introduce una descripción musical o un género.',
    noKeySynth: 'Sin clave API configurada: generando pista de sintetizador procedural...',
    trackReady: '¡Pista lista!',
    initializingTask: 'Iniciando tarea de composición musical...',
    initFailed: 'Error al iniciar la generación musical ({{status}}): {{error}}',
    noTaskId: 'No se recibió ID de tarea del proveedor de música.',
    composingProgress: 'Componiendo y arreglando música con {{model}}... ({{seconds}}s)',
    generationFailed: 'La generación de música falló.',
    generatedSuccess: '¡Pieza musical generada con éxito!',
    timeout: 'Tiempo agotado: la generación de música tardó más de 150 segundos.',
    noDriver: 'No hay ningún controlador musical compatible disponible para el endpoint "{{endpoint}}".'
  },
  video: {
    models: {
      klingDesc: 'Movimiento realista y cinematografía',
      runwayDesc: 'Iluminación y dinámica de cámara de nivel cinematográfico',
      lumaDesc: 'Movimientos fluidos de cámara 3D y física',
      hailuoDesc: 'Excelente coherencia de personajes y texturas',
      wanDesc: 'Síntesis de vídeo de última generación',
      soraDesc: 'Generación fotorrealista de texto a vídeo'
    },
    aspectRatios: {
      landscapeDesc: 'YouTube y escritorio',
      portraitDesc: 'TikTok, Reels, Shorts',
      squareDesc: 'Redes sociales'
    },
    indexedDbUnsupported: 'IndexedDB no es compatible.',
    missingPrompt: 'Por favor introduce un prompt para generar el vídeo.',
    missingApiKey: 'No se ha configurado ninguna clave API para el proveedor de vídeo. Introduce tu clave en Ajustes.',
    initializingTask: 'Iniciando tarea de renderizado de vídeo...',
    submittingCluster: 'Enviando trabajo de renderizado de vídeo al clúster de IA...',
    initFailed: 'Error al iniciar el vídeo ({{status}}): {{error}}',
    noTaskId: 'No se recibió ID de tarea del proveedor de vídeo.',
    renderingProgress: 'Renderizando fotogramas de vídeo con {{model}}... ({{seconds}}s)',
    generationFailed: 'La generación de vídeo falló.',
    generatedSuccess: '¡Vídeo generado con éxito!',
    timeout: 'Tiempo agotado: el renderizado de vídeo tardó más de 180 segundos.',
    noDriver: 'No hay ningún controlador de vídeo compatible para el endpoint "{{endpoint}}". Usa Kie.ai o un router Luma/Kling.'
  },
  stemSeparator: {
    models: {
      htdemucsDesc: 'Recomendado: 4 pistas aisladas (Voces, Batería, Bajo, Melodía/Otros) con alta pureza de fase.',
      htdemucs6sDesc: '6 pistas: Voces, Batería, Bajo, Guitarra, Piano y Acompañamiento para arreglos detallados.',
      htdemucsFtDesc: 'Modelo de alta fidelidad con máxima precisión de transientes para voces y percusión.',
      mdxExtraDesc: 'Modelo líder para acapellas nítidas y aislamiento limpio de voz.',
      mdxQDesc: 'Algoritmo muy rápido para muestreo rápido, bootlegs y borradores de remix.'
    },
    replicateDesc4Stems: 'Servicio en la nube Replicate Demucs v4 para 4 pistas de audio separadas.',
    replicateDescFast: 'Aislamiento rápido de pistas en infraestructura GPU de Replicate.',
    standardBadge: 'Estándar',
    defaultModelDesc: 'Modelo predeterminado configurado en los ajustes del perfil.',
    noEndpoint: 'No hay ningún endpoint API configurado para separación de stems.',
    connecting: 'Conectando con {{name}}...',
    stemApiFallback: 'API de Stems',
    replicateTokenRequired: 'Se requiere token de API de Replicate.',
    uploadingReplicate: 'Subiendo audio a Replicate Cloud...',
    replicateApiError: 'Error de API de Replicate ({{status}}): {{error}}',
    replicateSeparating: 'Replicate Demucs está separando las pistas...',
    replicateFailed: 'La separación de stems en Replicate falló.',
    timeout: 'Tiempo de espera agotado en la separación de stems.',
    sendingToServer: 'Enviando archivo de audio a {{name}}...',
    demucsServerFallback: 'Servidor Demucs',
    serverApiError: 'Error de API en el servidor de stems ({{status}}): {{error}}',
    loadingStems: 'Cargando pistas separadas en el Estudio...'
  },
  voice: {
    ttsModels: {
      elevenMultilingualDesc: 'Excelente clonación de voz y matices',
      elevenTurboDesc: 'Baja latencia y 32 idiomas',
      elevenDialogueDesc: 'Diálogos emotivos y escenas con varias personas',
      geminiTtsDesc: 'Síntesis de voz multimodal ultrarrápida',
      openaiTts1Name: 'OpenAI tts-1 (Estándar y Rápido)',
      openaiTts1Desc: 'Optimizado para baja latencia',
      openaiTts1HdDesc: 'Máxima calidad y claridad de audio',
      elevenFlashDesc: 'Generación ultrarrápida',
      kieElevenMultilingualDesc: 'Matices emocionales y 32 idiomas',
      kieElevenTurboDesc: 'Latencia ultrabaja y alta calidad',
      kieElevenDialogueDesc: 'Especializado en diálogos y escenas multipersona',
      kieGeminiTtsDesc: 'Síntesis vocal multimodal ultrarrápida de Google',
      kieOpenaiTts1Name: 'OpenAI tts-1 (Kie.ai Rápido)',
      kieOpenaiTts1Desc: 'Optimizado para tiempo real y baja latencia',
      kieOpenaiTts1HdDesc: 'Máxima resolución y claridad de audio',
      profileElevenMultilingualDesc: 'Máxima calidad de clonación y voz',
      profileElevenTurboDesc: 'Baja latencia',
      profileElevenDialogueDesc: 'Diálogos emotivos',
      profileElevenFlashDesc: 'Ultrarrápido',
      profileOpenaiTts1Desc: 'Optimizado para tiempo real'
    },
    sttModels: {
      whisper1Desc: 'Modelo estándar Whisper multilingüe',
      nemotronDesc: 'Transcripción de voz a texto de alta precisión',
      groqWhisperDesc: 'Transcripción extremadamente rápida con aceleración LPU',
      groqWhisperTurboDesc: 'Último modelo Turbo con velocidad optimizada',
      distilWhisperEnName: 'Groq Distil-Whisper (Inglés)',
      distilWhisperEnDesc: 'Especializado en idioma inglés',
      kieWhisper1Desc: 'Reconocimiento de voz Whisper vía Kie.ai',
      kieNemotronDesc: 'Transcripción de alta precisión vía Kie.ai'
    },
    noModelSpecified: 'No se especificó ningún modelo.',
    notVerifiedTts: '"{{modelId}}" no es un modelo verificado de texto a voz.',
    notVerifiedStt: '"{{modelId}}" no es un modelo verificado de voz a texto.',
    textOnlyReason: '"{{model}}" es un modelo solo de texto/chat y no admite directamente {{typeLabel}}.',
    typeTts: 'síntesis de voz (TTS)',
    typeStt: 'transcripción de audio (STT)',
    indexedDbUnsupported: 'IndexedDB no es compatible.',
    webSpeechUnavailable: 'Web Speech Synthesis no está disponible en este navegador.',
    micUnsupported: 'Este navegador no admite el acceso al micrófono.',
    sttUnsupported: 'Este navegador no admite el reconocimiento de voz.',
    kieKeyMissing: 'Falta la clave API de Kie.ai.',
    kieTtsError: 'Error de Kie.ai TTS ({{status}}): {{error}}',
    kieCreateTaskFailed: 'Error de Kie.ai: {{error}}',
    kieCreateTaskDefault: 'No se pudo crear la tarea',
    kieNoTaskId: 'Kie.ai no devolvió ningún ID de tarea para la síntesis de voz.',
    kieSynthFailed: 'La síntesis Kie.ai TTS falló.',
    kieCompletedNoUrl: 'Kie.ai informó finalización, pero no devolvió ninguna URL de audio válida.',
    kieTimeout: 'Tiempo agotado de Kie.ai TTS: tras 90s no había ningún archivo de audio listo.',
    missingTtsText: 'Por favor introduce un texto para generar la voz.',
    ttsError: 'Error de TTS ({{status}}): {{error}}',
    missingAudioFile: 'No hay ningún archivo de audio para transcribir.',
    whisperSttError: 'Error de Whisper STT ({{status}}): {{error}}',
    missingElevenLabsKey: 'Falta la clave API de ElevenLabs.',
    missingElevenLabsVoice: 'No hay ID de voz seleccionado para ElevenLabs.',
    elevenLabsTtsError: 'Error de ElevenLabs TTS: {{error}}',
    sttLanguages: {
      'de-DE': '🇩🇪 Alemán (Alemania)',
      'de-AT': '🇦🇹 Alemán (Austria)',
      'de-CH': '🇨🇭 Alemán (Suiza)',
      'de-LU': '🇱🇺 Alemán (Luxemburgo)',
      'de-BE': '🇧🇪 Alemán (Bélgica)',
      'de-LI': '🇱🇮 Alemán (Liechtenstein)',
      'en-US': '🇺🇸 Inglés (EE. UU.)',
      'en-GB': '🇬🇧 Inglés (Reino Unido)',
      'en-AU': '🇦🇺 Inglés (Australia)',
      'en-CA': '🇨🇦 Inglés (Canadá)',
      'en-IE': '🇮🇪 Inglés (Irlanda)',
      'en-NZ': '🇳🇿 Inglés (Nueva Zelanda)',
      'en-ZA': '🇿🇦 Inglés (Sudáfrica)',
      'en-IN': '🇮🇳 Inglés (India)',
      'en-SG': '🇸🇬 Inglés (Singapur)',
      'en-PH': '🇵🇭 Inglés (Filipinas)',
      'es-ES': '🇪🇸 Español (España)',
      'es-MX': '🇲🇽 Español (México)',
      'es-US': '🇺🇸 Español (EE. UU.)',
      'es-AR': '🇦🇷 Español (Argentina)',
      'es-CO': '🇨🇴 Español (Colombia)',
      'es-CL': '🇨🇱 Español (Chile)',
      'es-PE': '🇵🇪 Español (Perú)',
      'fr-FR': '🇫🇷 Francés (Francia)',
      'fr-CA': '🇨🇦 Francés (Canadá)',
      'fr-CH': '🇨🇭 Francés (Suiza)',
      'fr-BE': '🇧🇪 Francés (Bélgica)',
      'it-IT': '🇮🇹 Italiano (Italia)',
      'it-CH': '🇨🇭 Italiano (Suiza)',
      'pt-PT': '🇵🇹 Portugués (Portugal)',
      'pt-BR': '🇧🇷 Portugués (Brasil)',
      'ca-ES': '🇪🇸 Catalán (España)',
      'gl-ES': '🇪🇸 Gallego (España)',
      'eu-ES': '🇪🇸 Euskera (España)',
      'nl-NL': '🇳🇱 Neerlandés (Países Bajos)',
      'nl-BE': '🇧🇪 Flamenco / Neerlandés (Bélgica)',
      'sv-SE': '🇸🇪 Sueco (Suecia)',
      'da-DK': '🇩🇰 Danés (Dinamarca)',
      'no-NO': '🇳🇴 Noruego (Bokmål)',
      'fi-FI': '🇫🇮 Finés (Finlandia)',
      'is-IS': '🇮🇸 Islandés (Islandia)',
      'pl-PL': '🇵🇱 Polaco (Polonia)',
      'uk-UA': '🇺🇦 Ucraniano (Ucrania)',
      'ru-RU': '🇷🇺 Ruso (Rusia)',
      'tr-TR': '🇹🇷 Turco (Turquía)',
      'cs-CZ': '🇨🇿 Checo (Chequia)',
      'sk-SK': '🇸🇰 Eslovaco (Eslovaquia)',
      'hu-HU': '🇭🇺 Húngaro (Hungría)',
      'ro-RO': '🇷🇴 Rumano (Rumanía)',
      'bg-BG': '🇧🇬 Búlgaro (Bulgaria)',
      'el-GR': '🇬🇷 Griego (Grecia)',
      'hr-HR': '🇭🇷 Croata (Croacia)',
      'sr-RS': '🇷🇸 Serbio (Serbia)',
      'sl-SI': '🇸🇮 Esloveno (Eslovenia)',
      'bs-BA': '🇧🇦 Bosnio (Bosnia)',
      'mk-MK': '🇲🇰 Macedonio (Macedonia del Norte)',
      'sq-AL': '🇦🇱 Albanés (Albania)',
      'et-EE': '🇪🇪 Estonio (Estonia)',
      'lv-LV': '🇱🇻 Letón (Letonia)',
      'lt-LT': '🇱🇹 Lituano (Lituania)',
      'ka-GE': '🇬🇪 Georgiano (Georgia)',
      'hy-AM': '🇦🇲 Armenio (Armenia)',
      'az-AZ': '🇦🇿 Azerbaiyano (Azerbaiyán)',
      'kk-KZ': '🇰🇿 Kazajo (Kazajistán)',
      'uz-UZ': '🇺🇿 Uzbeko (Uzbekistán)',
      'mn-MN': '🇲🇳 Mongol (Mongolia)',
      'ar-SA': '🇸🇦 Árabe (Arabia Saudí)',
      'ar-AE': '🇦🇪 Árabe (EAU)',
      'ar-EG': '🇪🇬 Árabe (Egipto)',
      'he-IL': '🇮🇱 Hebreo (Israel)',
      'fa-IR': '🇮🇷 Persa / Farsi (Irán)',
      'hi-IN': '🇮🇳 Hindi (India)',
      'bn-BD': '🇧🇩 Bengalí (Bangladés)',
      'bn-IN': '🇮🇳 Bengalí (India)',
      'ur-PK': '🇵🇰 Urdu (Pakistán)',
      'ta-IN': '🇮🇳 Tamil (India)',
      'te-IN': '🇮🇳 Telugu (India)',
      'mr-IN': '🇮🇳 Maratí (India)',
      'gu-IN': '🇮🇳 Guyaratí (India)',
      'kn-IN': '🇮🇳 Canarés (India)',
      'ml-IN': '🇮🇳 Malayalam (India)',
      'pa-IN': '🇮🇳 Punyabí (India)',
      'ne-NP': '🇳🇵 Nepalí (Nepal)',
      'si-LK': '🇱🇰 Cingalés (Sri Lanka)',
      'ja-JP': '🇯🇵 Japonés (Japón)',
      'zh-CN': '🇨🇳 Chino (Mandarín, RPC)',
      'zh-TW': '🇹🇼 Chino (Taiwán)',
      'zh-HK': '🇭🇰 Cantonés (Hong Kong)',
      'ko-KR': '🇰🇷 Coreano (Corea)',
      'vi-VN': '🇻🇳 Vietnamita (Vietnam)',
      'th-TH': '🇹🇭 Tailandés (Tailandia)',
      'id-ID': '🇮🇩 Indonesio (Indonesia)',
      'ms-MY': '🇲🇾 Malayo (Malasia)',
      'fil-PH': '🇵🇭 Filipino / Tagalo (Filipinas)',
      'sw-KE': '🇰🇪 Suajili (Kenia)',
      'sw-TZ': '🇹🇿 Suajili (Tanzania)',
      'af-ZA': '🇿🇦 Afrikáans (Sudáfrica)',
      'am-ET': '🇪🇹 Amárico (Etiopía)',
      custom: '✏️ Código de idioma BCP-47 personalizado...',
      customSublabel: 'p. ej. lb-LU, la'
    }
  },
  apiProfile: {
    modelSublabels: {
      gemini38: 'Última generación (GA) • Velocidad insignia y Audio/Visión',
      gemini36: 'Potente y detallado para Audio y Visión',
      gemini15Flash: 'Modelo clásico',
      gemini15Pro: 'Modelo Pro clásico con contexto amplio',
      gpt4o: 'Insignia Omni Multimodal (Texto, Imagen, Audio)',
      gpt4oMini: 'Rápido, económico y muy eficiente',
      gpt4oAudio: 'Especializado en comprensión directa de audio',
      o3Mini: 'Modelo de razonamiento de alta velocidad',
      o1: 'Pensamiento profundo y lógica',
      claude37: 'Arquitectura híbrida avanzada de razonamiento y código',
      claude35Sonnet: 'Excelente para código y arquitectura de sistemas',
      claude35Haiku: 'Ultrarrápido y compacto',
      gpt62Sol: 'Último modelo de alto rendimiento en Kie.ai',
      gpt61Sol: 'Razonamiento y programación equilibrados',
      gpt61Terra: 'Alto rendimiento',
      gpt52: 'Modelo todo terreno en Kie.ai',
      llama33Groq: 'Extremadamente rápido en Groq LPU',
      llama31Groq: 'Ultrarrápido para consultas simples',
      whisperGroq: 'Transcripción y análisis de audio en Groq',
      mixtralGroq: 'Ventana de contexto amplia',
      deepseekChat: 'Potente modelo general y de programación',
      deepseekReasoner: 'Modelo abierto de razonamiento',
      requestyTerra: 'Predeterminado del router Requesty',
      requestyClaude: 'Mediante router Requesty',
      requestyArgon: 'Ruta Vertex vía Requesty',
      requestyAudio: 'Análisis de audio mediante router',
      qwen2Audio: 'Análisis y comprensión de audio',
      ollamaLlama: 'Modelo local predeterminado',
      ollamaQwen: 'Especializado en código',
      ollamaMistral: 'Compacto y fiable',
      ollamaCloudGpt: 'Insignia de Ollama Cloud',
      ollamaCloudDeepseek: 'Razonamiento y código en Ollama Cloud',
      ollamaCloudQwen: 'Especialista de código en Ollama Cloud',
      ollamaCloudGemma: 'Compacto y rápido',
      htdemucs: 'Voces, Batería, Bajo, Otros',
      htdemucs6s: 'Voces, Batería, Bajo, Guitarra, Piano, Otros',
      htdemucsFt: 'Ajustado con precisión para voces y batería',
      mdxExtra: 'Acapella y aislamiento vocal',
      repDemucs: 'Transformador híbrido Demucs',
      repDemucsFast: 'Separación rápida de pistas',
      mistralLarge: 'Insignia de razonamiento y código',
      codestral: 'Especializado en generación de código',
      mistralSmall: 'Rápido y eficiente',
      grok3: 'Modelo insignia de xAI',
      grok3Mini: 'Razonamiento rápido',
      commandA: 'Texto empresarial y RAG',
      commandRPlus: 'Uso complejo de herramientas',
      togetherTurbo: 'Rápido y potente',
      togetherR1: 'Razonamiento abierto',
      togetherCoder: 'Especialista en código',
      fireworksFast: 'Inferencia rápida Fireworks',
      fireworksR1: 'Razonamiento Fireworks',
      sonarPro: 'Búsqueda web e investigación profunda',
      sonar: 'Respuestas rápidas en línea',
      sonarReasoning: 'Razonamiento con acceso web',
      sambanovaFast: 'Velocidad SambaNova RDU',
      sambanovaR1: 'Razonamiento SambaNova',
      cerebras70b: 'Ultravelocidad Wafer-Scale',
      cerebras8b: 'Inferencia instantánea',
      cfLlama: 'Cloudflare Workers AI',
      cfCoder: 'Código en Cloudflare',
      scalewayLlama: 'Nube UE de Scaleway',
      scalewayCoder: 'Código en Scaleway UE',
      fluxDev: 'Generación de imágenes de alta calidad',
      fluxSchnell: 'Generación de imágenes ultrarrápida',
      gen4Turbo: 'Generación rápida de vídeo',
      gen3aTurbo: 'Imagen a Vídeo',
      sd35Large: 'Generación insignia de imágenes',
      sd35Turbo: 'Generación rápida de imágenes',
      nova3: 'Último motor Speech-to-Text',
      nova2: 'Transcripción contrastada',
      universal2: 'Reconocimiento preciso de voz',
      slam1: 'Modelo de audio especializado',
      customOmni: 'Omni Multimodal',
      customAudio: 'Comprensión de audio',
      customQwenAudio: 'Análisis de audio multimodal',
      customWhisper: 'Transcripción y análisis de audio',
      customGemini: 'Rápido y compatible con audio'
    }
  }
};
