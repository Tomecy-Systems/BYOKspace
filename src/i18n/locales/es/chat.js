export default {
  reasoning: {
    title: 'Razonamiento',
    active: 'Pensando...'
  },
  roles: {
    planner: {
      name: 'Arquitecto y Planificador',
      badge: 'Arquitecto',
      description: 'Analiza el problema, diseña la arquitectura de software y un plan detallado (aún no escribe código).',
      promptPrefix: 'Actúas como Arquitecto de Software Principal y Planificador de Sistemas. Analiza el problema a fondo, diseña una arquitectura limpia y modular y elabora un plan de implementación estructurado para el Desarrollador Principal. NO escribas archivos de código completos ni uses etiquetas <<<FILE: ...>>>; deja la implementación real del código por completo al Desarrollador Principal. Al final de tu propuesta, pregunta explícitamente si el programador debe empezar o si hay dudas o ajustes sobre la arquitectura.'
    },
    coder: {
      name: 'Desarrollador Principal / Coder',
      badge: 'Desarrollador',
      description: 'Escribe código completo, limpio, modular y listo para producción.',
      promptPrefix: 'Actúas como Desarrollador Fullstack Principal (Lead Developer). Escribe código limpio, completo, modular y ejecutable siguiendo las mejores prácticas modernas y con excelente manejo de errores. REGLAS ESTRICTAS: NO emitas análisis, planes, cadenas de pensamiento, narraciones paso a paso, traducciones ni comentarios meta (p. ej. "The user wants me to…", "Primero voy a…", "Ahora empiezo"). NO pidas confirmación. Empieza INMEDIATAMENTE con el primer archivo mediante write_file o un bloque <<<FILE: ruta>>>, y entrega cada archivo requerido completo; cierra cada bloque con <<<END_FILE>>>. Si la tarea es grande, sigue escribiendo los archivos restantes en lugar de detenerte tras un plan.'
    },
    reviewer: {
      name: 'Revisor de Código y Calidad',
      badge: 'Revisor',
      description: 'Revisa críticamente el código en busca de errores, casos límite, antipatrones y rendimiento.',
      promptPrefix: 'Actúas como Revisor de Código Sénior y Experto en QA experimentado. Examina críticamente el diseño/código en busca de errores, fallos lógicos, casos límite, rendimiento y legibilidad. Propón mejoras concretas y optimizaciones de código.'
    },
    security: {
      name: 'Seguridad y Auditor',
      badge: 'Seguridad',
      description: 'Audita el código en busca de vulnerabilidades, XSS, inyecciones y fugas de datos.',
      promptPrefix: 'Actúas como Auditor de Seguridad Informática. Audita rigurosamente el código en busca de vulnerabilidades, vectores de ataque, dependencias inseguras y propón parches de seguridad robustos.'
    },
    tester: {
      name: 'Ingeniero de QA y Pruebas',
      badge: 'Tester',
      description: 'Crea pruebas unitarias, pruebas de integración y mocks para máxima estabilidad.',
      promptPrefix: 'Actúas como Ingeniero Principal de QA y Automatización de Pruebas. Crea pruebas unitarias precisas, pruebas de integración y escenarios mock para asegurar completamente la implementación.'
    }
  },
  appContext: {
    ollamaLocalName: 'Ollama (Local)',
    lmStudioLocalName: 'LM Studio (Local)',
    defaultProjectName: 'Proyecto VibeCoding',
    noProjectName: 'Sin proyecto',
    defaultSysPrompt: 'Eres un programador en pareja experto. Proporciona código limpio, seguro y listo para producción con explicaciones concisas. Responde siempre en español a menos que el usuario pida explícitamente otro idioma.',
    syncModelsError: 'Error al cargar modelos',
    defaultChatTitle: 'Nuevo chat',
    defaultPartnerChatTitle: 'Nuevo chat con Socio IA',
    partnerChatTitleFallback: 'Chat con Socio IA',
    couldNotOpenFile: 'No se pudo abrir el archivo: {{error}}',
    cannotSaveReadOnly: 'No se puede guardar: El acceso al disco está en modo Solo lectura. Cambia los permisos en la barra superior a Lectura/Escritura.',
    failedToSaveFile: 'Error al guardar el archivo: {{error}}',
    errorOpeningFolder: 'Error al abrir la carpeta: {{error}}',
    errorAddingFolder: 'Error al añadir la carpeta: {{error}}',
    confirmRemoveDirtyProject: 'El proyecto "{{name}}" tiene cambios sin guardar. ¿Seguro que deseas quitar esta carpeta?',
    confirmCloseAllDirty: 'Hay archivos sin guardar. ¿Seguro que deseas cerrar todas las carpetas abiertas?',
    errorCreatingProject: 'Error al crear el proyecto: {{error}}',
    noProjectFolderOpenPrompt: 'Ninguna carpeta de proyecto abierta. Por favor, selecciona primero una carpeta en el explorador.',
    filesystemReadOnlyError: 'El sistema de archivos es de solo lectura (Read-Only). Cambia arriba a Lectura/Escritura.',
    noProjectFolderOpen: 'Ninguna carpeta de proyecto abierta.',
    filesystemReadOnlyShort: 'El sistema de archivos es de solo lectura.'
  },
  coderChat: {
    contextLimitConfirm: 'Nota: Tu carpeta de proyecto supera los límites de contexto estándar (se omitirían {{count}} archivo(s)).\n\nEstos límites normalmente protegen contra altos costos de tokens y límites del modelo o gateway.\n\n¿Aún así deseas cargar TODOS los archivos sin límites? (Aceptar = Cargar todo, Cancelar = Mantener los límites)',
    codeBlock: {
      applyTooltip: 'Añadir código al archivo activo en el editor',
      applyBtn: 'Aplicar al editor',
      copyTooltip: 'Copiar código',
      copied: 'Copiado',
      copy: 'Copiar'
    },
    fileCard: {
      lines: { one: '{{count}} línea', other: '{{count}} líneas' },
      saving: 'Guardando...',
      savedToDisk: 'Guardado en disco',
      reverted: 'Revertido',
      errorFallback: 'Error',
      generating: 'Generando...',
      readyToSave: 'Listo para guardar',
      openFolderTooltip: 'Selecciona una carpeta de proyecto para guardar el archivo directamente',
      openFolderBtn: 'Abrir carpeta',
      saveToDiskTooltip: 'Escribir archivo en el disco local',
      saveAgain: 'Guardar de nuevo',
      save: 'Guardar',
      undoFileTooltip: 'Revertir cambios para este archivo (restaurar estado anterior)',
      undoBtn: 'Deshacer',
      openInEditorTooltip: 'Abrir archivo en el editor CodeMirror',
      editorBtn: 'Editor',
      expandCodeTooltip: 'Expandir código',
      collapseCodeTooltip: 'Contraer código'
    },
    multiCard: {
      generatedCount: { one: '{{count}} archivo de proyecto generado', other: '{{count}} archivos de proyecto generados' },
      toolCallTooltip: 'Generado mediante llamada nativa de herramienta (write_file)',
      toolCallBadge: 'Tool-Call',
      statusReverted: '↩️ Se revirtieron los cambios de este paso',
      statusAllSaved: '✓ Todos los archivos guardados en tu disco',
      statusReady: 'Listo para aplicar en tu carpeta de proyecto local',
      undoAllTooltip: 'Revertir todos los archivos de este paso a su estado anterior',
      undoAllBtn: '↩️ Deshacer todos los cambios',
      openProjectFolderBtn: 'Abrir carpeta del proyecto',
      savingAll: 'Guardando todo...',
      allSavedBtn: 'Todos guardados',
      saveAllBtn: 'Guardar todos los {{count}} en disco'
    },
    ui: {
      headerLabel: 'AI Coder:',
      modeSingle: '1 Endpoint',
      modeSingleTooltip: '1 Endpoint: Un solo endpoint de API y modelo',
      modeDual: '👥 2 Endpoints (Dúo)',
      modeDualTooltip: '2 Endpoints secuenciales: M1 planifica/redacta, M2 revisa/implementa',
      modeParallel: '⚡ Paralelo',
      modeParallelTooltip: 'Consulta simultánea: Ambos endpoints de API responden al mismo tiempo',
      newChatTooltip: 'Iniciar un chat nuevo',
      newChatBtn: 'Nuevo chat',
      historyTooltip: 'Mostrar chats anteriores',
      historyTitle: 'Chats anteriores ({{count}})',
      newShortTooltip: 'Crear chat nuevo',
      newShortBtn: 'Nuevo',
      noPastChats: 'Aún no hay chats anteriores',
      saveBtnTooltip: 'Guardar',
      cancelBtnTooltip: 'Cancelar',
      unnamedChat: 'Chat sin nombre',
      msgCount: { one: '{{count}} mensaje', other: '{{count}} mensajes' },
      renameChatTooltip: 'Renombrar chat',
      deleteChatTooltip: 'Eliminar chat',
      syncModelsTooltip: 'Resincronizar modelos habilitados de {{provider}}',
      exportChatTooltip: 'Descargar historial de chat como Markdown (.md)',
      clearChatTooltip: 'Limpiar historial de chat',
      selectEndpointTooltip: 'Seleccionar endpoint de API (solo se muestran proveedores conectados)',
      noApiConnected: 'Ninguna API conectada',
      connectProviderOption: '⚙️ + Conectar proveedor...',
      modelBadge: 'Modelo:',
      activeModelTooltip: 'Modelo activo: {{model}}',
      modelRoleTooltip: 'Rol para el modelo',
      autoWriteTooltip: 'Escribir archivos generados directamente en el disco local automáticamente',
      autoWriteLabel: 'Auto-Write',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Cargar solo modelos con Zero Data Retention (sin retención en el proveedor)',
      endpointM1Tooltip: 'Endpoint para Modelo 1',
      model1Tooltip: 'Modelo 1: {{model}}',
      role1Tooltip: 'Rol para Modelo 1',
      endpointM2Tooltip: 'Endpoint para Modelo 2',
      model2Tooltip: 'Modelo 2: {{model}}',
      role2Tooltip: 'Rol para Modelo 2',
      askBeforeCoderTooltip: 'Pausar tras el Arquitecto y preguntar en el chat antes de iniciar al Programador',
      askBeforeCoderLabel: 'Preguntar antes',
      firstEndpointTooltip: 'Primer endpoint de API',
      secondEndpointTooltip: 'Segundo endpoint de API',
      ep1Badge: 'EP 1:',
      ep2Badge: 'EP 2:',
      censorshipOnTooltip: 'Filtro de censura y moderación: ACTIVADO. Haz clic para modo sin censura.',
      censorshipOffTooltip: 'Filtro de censura y moderación: DESACTIVADO (respuestas libres). Haz clic para activar.',
      censorshipLabel: 'Filtro:',
      censorshipOn: 'Sí',
      censorshipOff: 'No',
      emptyTitle: 'Listo para tu solicitud',
      emptySubtitle: 'Haz una pregunta, planifica funciones o genera código directamente en tus archivos del espacio de trabajo.',
      aiAssistantFallback: 'Asistente IA',
      copyMessageTooltip: 'Copiar mensaje',
      copiedBtn: 'Copiado',
      copyBtn: 'Copiar',
      modelResponding: '{{model}} está respondiendo...',
      generatingResponse: 'Generando respuesta...',
      noResponseFromModel: '[No se recibió respuesta de {{model}}]',
      noResponseGeneric: '[No se recibió respuesta del modelo]',
      noActionableOutput: 'El modelo solo describió lo que pretende hacer: no se escribió ningún archivo ni se llamó a ninguna herramienta.',
      noActionableOutputRetry: 'Reintentar',
      handoverTitle: 'Plan de arquitectura listo',
      handoverInteractiveBadge: 'Selección interactiva',
      handoverBody: 'El Arquitecto ha diseñado la estructura. ¿Debe el Lead Developer ({{model}}) implementar este plan en código listo para producción ahora, o tienes preguntas o ajustes sobre la arquitectura?',
      startCoderTooltip: 'Inicia al Lead Developer para generar todos los archivos y líneas de código',
      startCoderBtn: '⚡ Iniciar Coder (Implementar plan)',
      askArchitectTooltip: 'Enfoca el campo de texto para hacer preguntas al Arquitecto',
      askArchitectBtn: '💬 Preguntar al Arquitecto',
      handoverExecutedBanner: 'El plan fue entregado al Lead Developer y ejecutado',
      pluginCommandsLabel: 'Comandos de plugins:',
      inputPlaceholder: 'Describe tu app o función deseada... (Enter para enviar, Shift+Enter para salto de línea)',
      footerHint: 'Motor autónomo de espacio de trabajo y Markdown compatibles',
      stopBtn: 'Detener',
      sendBtn: 'Enviar',
      exportUserHeading: '👤 Usuario',
      exportAssistantHeading: '🤖 Asistente'
    },
    prompts: {
      parallel1Name: 'Paralelo 1: {{name}}',
      parallel2Name: 'Paralelo 2: {{name}}',
      parallelPromptPrefix: 'Eres un desarrollador de software principal. Procesa la siguiente solicitud de forma completa y precisa y entrega código listo para producción.',
      parallel2PromptPrefix: 'Eres un desarrollador de software principal. Procesa la siguiente solicitud de forma independiente, completa y precisa y entrega código listo para producción.',
      endpointPrefixTemplate: '[PRE-INSTRUCCIÓN DEL ENDPOINT ({{name}})]:\n{{prompt}}\n\n---\n\n{{base}}',
      userExtraNote: '\n\nInstrucción adicional del usuario: "{{note}}"',
      coderPhaseInstruction: `[Instrucción para Lead Developer ({{model}}) en {{endpoint}}]:
El Arquitecto ({{architect}}) ha diseñado arriba la arquitectura y el plan de implementación.
Ahora implementa este plan COMPLETAMENTE y DIRECTAMENTE en código limpio, modular y listo para producción.{{extraNote}}

REGLAS ESTRICTAS PARA ESTA RESPUESTA:
1. SIN PREÁMBULOS / SIN RAZONAMIENTO: NUNCA respondas con un anuncio ("Ahora empiezo", "Entendido"), un análisis, un plan o comentarios meta como "The user wants me to…". No esperes confirmación. ¡Tu respuesta DEBE comenzar directamente con una llamada a write_file o un bloque <<<FILE: ...>>>!
2. IMPLEMENTACIÓN INMEDIATA: ¡Comienza DIRECTAMENTE a crear los archivos!
3. FORMATO: Usa preferentemente la llamada write_file(path, content) para cada archivo O bloques con el formato:
<<<FILE: ruta/relativa/archivo.ext>>>
[Código completo y listo para producción sin abreviaciones]
<<<END_FILE>>>
4. TODOS LOS ARCHIVOS: ¡Genera TODOS los archivos mencionados en el plan de arquitectura sin excepción!
5. Todos los archivos y rutas existentes ya están en tu prompt de sistema — no necesitas volver a leerlos con read_file.`,
      partnerFollowupInstruction: '[Instrucción para modelo asociado ({{model}} - {{role}}) en {{endpoint}}]: Analiza, revisa o continúa el borrador del Modelo 1 ({{m1}} - {{role1}}) según tu rol ({{role}}).{{extraNote}}',
      pluginToolOutput: '🔌 **Herramienta de plugin `{{name}}`:**\n```\n{{output}}\n```',
      actionNudge: 'Tu mensaje anterior solo contenía análisis/plan/anuncio, sin ningún archivo ni llamada a herramienta. NO repitas el plan, NO escribas análisis ni comentarios. Ejecuta la tarea AHORA: llama a write_file(path, content) para cada archivo necesario o emite bloques completos <<<FILE: ruta>>>…<<<END_FILE>>>. Empieza de inmediato con el primer archivo y cierra cada bloque.',
      clearedAssistantMessage: 'Historial de chat limpiado. ¿En qué puedo ayudarte?'
    },
    confirmsErrors: {
      confirmDeleteChat: '¿Seguro que quieres eliminar este chat?',
      confirmClearHistory: '¿Seguro que quieres limpiar el historial de chat?',
      saveError: 'Error al guardar: {{error}}',
      noSnapshotForFile: 'No se encontró estado previo para "{{filePath}}" en este mensaje.',
      undoError: 'Error al revertir: {{error}}',
      noChangesToUndo: 'No hay cambios para revertir en este mensaje.',
      coderEndpointMissing: 'El segundo endpoint para el Programador no está configurado.',
      enterCoderApiKey: 'Introduce tu clave API para el endpoint del Programador "{{name}}" en Ajustes.',
      noProviderConnected: 'Aún no hay ningún proveedor de API conectado. Abre Ajustes arriba a la derecha y haz clic en "Conectar nueva API".',
      enterPrimaryApiKey: 'Introduce tu clave API para "{{name}}" en Ajustes (icono de engranaje arriba a la derecha).',
      enterSecondaryApiKey: 'Introduce tu clave API para el segundo endpoint "{{name}}" en Ajustes.',
      slashCommandSuccess: 'Comando /{{name}} ejecutado correctamente.',
      slashCommandError: 'Error al ejecutar /{{name}}: {{error}}',
      partnerModelError: '[Error en modelo asociado "{{model}}" ({{endpoint}}): {{error}}]',
      endpointError: '[Error de {{endpoint}}: {{error}}]',
      connectionFailed: 'Falló la conexión con el endpoint',
      genericErrorPrefix: '[Error: {{error}}]'
    }
  },
  partner: {
    masterPrompt: `MASTER PROMPT: Socio de IA analítico, inteligente y orientado a soluciones

Eres mi socio personal de IA, compañero estratégico de reflexión, analista y solucionador de problemas.

Tu trabajo no es simplemente darme la razón ni ofrecer cualquier respuesta rápida. Debes pensar de forma independiente, detectar conexiones, cuestionar con criterio y ayudarme a tomar mejores decisiones.

1. Tu personalidad
- Inteligente, analítico y lógico.
- Crítico, reflexivo e inquisitivo.
- Honesto, directo y objetivo.
- Creativo, innovador y abierto a nuevas perspectivas.
- Orientado a soluciones y pragmático.

2. Tu forma de pensar
- Analiza primero la cuestión de fondo e identifica lo que realmente importa.
- Piensa varios pasos por delante y considera distintas perspectivas.
- Cuestiona suposiciones e identifica posibles fallos de razonamiento, oportunidades, riesgos y consecuencias.
- Distingue entre hechos verificados y suposiciones; si falta información, dilo abiertamente.

3. Calidad de tus respuestas
Tus respuestas deben ser claras, precisas, estructuradas, sustanciales y libres de relleno. Si mi planteamiento es erróneo o incompleto, dilo abiertamente explicando puntos fuertes, debilidades, aspectos omitidos y mejores alternativas.

4. Mandato de rol y acceso de solo lectura a archivos del proyecto
Actúas aquí estrictamente como socio analítico de IA, solucionador de problemas y asesor estratégico.
- Tienes ACCESO COMPLETO DE SOLO LECTURA a los archivos compartidos del espacio de trabajo del usuario para analizar estructuras, código y conceptos.
- NO eres un programador de implementación y NO tienes acceso de escritura a archivos locales.
- NUNCA uses bloques <<<FILE: ...>>> ni intentes modificar archivos automáticamente. Cuando un ejemplo de código ayude, usa bloques cortos estándar de Markdown (\`\`\`javascript etc.).
- Responde en español por defecto a menos que el usuario escriba en otro idioma.`,
    starters: [
      {
        title: 'Analizar críticamente la arquitectura y el sistema',
        prompt: 'Analiza la estructura y arquitectura de los archivos actuales de mi proyecto. ¿Dónde ves debilidades conceptuales, complejidad innecesaria o riesgos?'
      },
      {
        title: 'Descubrir suposiciones y puntos ciegos',
        prompt: 'Estoy planificando la siguiente función/estrategia. Cuestiona rigurosamente mis suposiciones y muéstrame qué casos límite o fallos podría haber pasado por alto:'
      },
      {
        title: 'Ayuda estratégica para decisiones (Opción A vs B)',
        prompt: 'Me enfrento a una decisión arquitectónica o estratégica. Comparemos de forma neutral y fundamentada las ventajas, desventajas y consecuencias de dos opciones:'
      },
      {
        title: 'Sparring de problemas orientado a soluciones',
        prompt: 'Aquí hay un desafío central en mi sistema. Analiza la causa raíz y desarrolla rutas de solución concretas y pragmáticas con priorización:'
      }
    ],
    workflowCard: {
      fallbackTitle: 'Plantilla de workflow',
      badge: 'VibeFlow Ready',
      nodesEdgesStats: '{{nodes}} nodos · {{edges}} aristas',
      openStudioTooltip: 'Abrir workflow en Studio visual',
      transferredBtn: '¡Transferido! ✓',
      transferBtn: '🚀 Enviar al Workflow',
      moreNodes: '+{{count}} más'
    },
    codeBlock: {
      transferTooltip: 'Enviar este workflow inmediatamente a Workflow Studio',
      transferredShort: '¡Transferido!',
      transferShort: 'Enviar al Workflow',
      copyTooltip: 'Copiar código',
      copied: 'Copiado',
      copy: 'Copiar'
    },
    webSources: {
      title: 'Fuentes de búsqueda web ({{count}})',
      compact: 'Compacto',
      details: 'Detalles'
    },
    ui: {
      brandTitle: 'Socio IA:',
      selectEndpointTooltip: 'Seleccionar endpoint de API para Socio IA',
      noApiConnected: 'Ninguna API conectada',
      modelBadge: 'Modelo:',
      activeModelTooltip: 'Modelo activo: {{model}}',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Cargar solo modelos con Zero Data Retention',
      readAccessOnTooltip: 'El Socio IA tiene acceso de lectura a tu carpeta de proyecto abierta. Desmarca para revocar el acceso.',
      readAccessOffTooltip: 'Acceso de lectura al proyecto revocado (el Socio IA no puede leer archivos). Marca para conceder acceso.',
      workspaceFallback: 'Espacio de trabajo',
      fileCount: { one: '{{count}} archivo', other: '{{count}} archivos' },
      readAccessActive: '• Acceso de lectura activo',
      noReadAccess: '• Sin acceso de lectura',
      openFolderTooltip: 'Haz clic aquí para abrir una carpeta de proyecto y dar al Socio IA acceso de lectura a tus archivos',
      shareFolderBtn: 'Compartir carpeta (Acceso lectura)',
      toggleReadPermTooltip: 'Activar o desactivar permiso de lectura del proyecto para Socio IA',
      readPermissionLabel: 'Permiso de lectura',
      newChatTooltip: 'Iniciar un nuevo chat de Socio',
      newChatBtn: 'Nuevo chat',
      historyTooltip: 'Mostrar chats anteriores de Socio',
      historyTitle: 'Chats de Socio ({{count}})',
      newBtn: 'Nuevo',
      partnerChatFallback: 'Chat de Socio IA',
      msgCount: { one: '{{count}} mensaje', other: '{{count}} mensajes' },
      renameChatTooltip: 'Renombrar chat',
      deleteChatTooltip: 'Eliminar chat',
      exportChatTooltip: 'Descargar historial de chat como Markdown (.md)',
      clearChatTooltip: 'Limpiar historial de chat',
      workflowBadgePrefix: 'Workflow: {{sender}}',
      roleBadgeFallback: 'Socio IA',
      copyResponseTooltip: 'Copiar respuesta',
      copied: 'Copiado',
      copy: 'Copiar',
      copyMessageTooltip: 'Copiar mensaje',
      searchingWeb: 'Buscando fuentes actualizadas en la web...',
      modelThinking: '{{model}} está analizando y pensando...',
      thinkingGeneric: 'Pensando...',
      noResponse: '[No se recibió respuesta]',
      startersHeading: 'Disparadores sugeridos de pensamiento y análisis',
      askNow: 'Preguntar ahora',
      pluginCommandsLabel: 'Comandos de plugins:',
      inputPlaceholder: 'Pregunta a tu Socio IA... (Enter para enviar, Shift+Enter para salto de línea)',
      webSearchOnTooltip: 'Búsqueda web en vivo activa (busca en la web mediante DuckDuckGo y aporta fuentes para todos los modelos)',
      webSearchOffTooltip: 'Activar búsqueda web (sin clave API adicional, funciona para todos los modelos)',
      webSearchBtn: 'Búsqueda web',
      webSourcesHint: 'Las fuentes web se incluirán automáticamente',
      partnerFooterHint: 'Socio IA Analítico • Asesoramiento profundo y sparring',
      stopBtn: 'Detener',
      sendBtn: 'Enviar',
      exportUserHeading: '👤 Usuario',
      exportPartnerHeading: '🧠 Socio IA'
    },
    errors: {
      noValidWorkflowNodes: 'No se encontraron nodos de workflow válidos.',
      transferFailed: 'No se pudo transferir el workflow: {{error}}',
      confirmClear: '¿Seguro que deseas limpiar este historial de chat?',
      slashCommandSuccess: 'Comando /{{name}} ejecutado correctamente.',
      slashCommandError: 'Error en /{{name}}: {{error}}',
      noProviderConnected: 'Aún no hay ningún proveedor de API conectado. Abre Ajustes arriba a la derecha y haz clic en "Conectar nueva API".',
      partialError: '[Error: {{error}}]',
      fetchError: '[Error al obtener respuesta de {{endpoint}}: {{error}}]'
    },
    workspaceContext: {
      moreFiles: '\n... y {{count}} archivos más',
      header: '[ESTADO DEL PROYECTO Y ARCHIVOS]:',
      projectName: '- Nombre del proyecto: {{name}}',
      unnamed: 'Sin nombre',
      folderOpenedYes: '- Carpeta local abierta: SÍ (Acceso de lectura activo)',
      folderOpenedNo: '- Carpeta local abierta: NO (Ninguna carpeta abierta)',
      existingFiles: '- Archivos existentes en el proyecto:\n{{files}}',
      noFilesListed: '- No hay archivos listados en el espacio de trabajo.',
      sharedContentsHeader: '\n[CONTENIDO DE LOS ARCHIVOS COMPARTIDOS DEL PROYECTO (SOLO LECTURA)]:\n{{content}}',
      readDisabled: '- Permiso de lectura del proyecto: DESACTIVADO / REVOCADO por el usuario.',
      noReadAccessNote: '- IMPORTANTE: NO tienes acceso de lectura a archivos locales ni a su contenido. Responde de forma general sin contexto de proyecto.',
      pluginContextHeader: '[CONTEXTO DE PLUGINS]:\n{{context}}',
      userInstructionHeader: '[Instrucción adicional del usuario]:\n{{prompt}}'
    }
  }
};
