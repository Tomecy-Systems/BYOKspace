export default {
  curatedTemplates: {
    'ki-code-review': {
      title: 'Revisión de código con IA y autodocumentación',
      category: 'IA y desarrollo',
      description: 'Lee un archivo del proyecto, deja que un LLM analice y documente el código y guarda el resultado en DOCS.md.'
    },
    'multi-agent-refactor': {
      title: 'Arquitectura multiagente y refactorización',
      category: 'Multiagente',
      description: 'Pipeline en dos etapas: el arquitecto planifica una estructura modular y el programador genera código refactorizado y optimizado.'
    },
    'webhook-api-relay': {
      title: 'Pipeline de datos Webhook y API Relay',
      category: 'Automatización y Webhooks',
      description: 'Recibe cargas útiles de webhook, valida condiciones mediante una puerta lógica y las reenvía mediante HTTP POST a una API remota.'
    },
    'multimodal-content-studio': {
      title: 'Pipeline de contenido multimodal',
      category: 'Medios generativos',
      description: 'Combina generación de texto, síntesis de prompts y generación en Studio para imágenes o música.'
    },
    'bug-audit-pipeline': {
      title: 'Auditoría automatizada de errores y parches',
      category: 'Calidad y pruebas',
      description: 'Lee la configuración y dependencias, identifica problemas de seguridad o sintaxis y redacta un informe de auditoría.'
    },
    'chat-code-sync': {
      title: 'Sincronización de Chat a Código y Editor',
      category: 'Chat y código',
      description: 'Recibe instrucciones desde el chat, genera código optimizado, lo escribe directamente en el editor activo y notifica al chat.'
    },
    'image-studio-chat': {
      title: 'Image Studio y visuales de chat',
      category: 'Imágenes y chat',
      description: 'Genera con IA un prompt detallado de imagen, renderiza la imagen en Image Studio y envía el resultado al chat.'
    }
  },
  templateModal: {
    title: 'Plantillas de workflow y generador IA',
    studioBadge: 'VibeFlow Studio',
    subtitle: 'Elige automatizaciones predefinidas o crea nuevos flujos directamente con una IA real.',
    closeTooltip: 'Cerrar (Esc)',
    tabTemplates: 'Biblioteca de plantillas ({{count}})',
    tabGenerator: 'Generador de workflows IA',
    tabJson: 'JSON personalizado / n8n',
    nodesEdgesStats: '{{nodes}} nodos · {{edges}} conexiones',
    copyJsonTooltip: 'Copiar JSON del workflow',
    copiedBtn: 'Copiado',
    jsonBtn: 'JSON',
    insertToChatTooltip: 'Insertar en el chat como mensaje / prompt',
    inChatBtn: 'Al chat',
    openInStudioTooltip: 'Abre inmediatamente Workflow Studio y carga la plantilla en el lienzo',
    openWorkflowBtn: 'Abrir workflow en Studio',
    modelBarLabel: 'Modelo arquitecto IA:',
    selectEndpointTooltip: 'Seleccionar endpoint de IA',
    modelSelectBadge: 'Modelo:',
    modelSelectTooltip: 'Modelo seleccionado: {{model}}',
    promptLabel: 'Describe tu automatización / pipeline deseada:',
    promptPlaceholder: "p. ej., 'Lee un archivo fuente, analiza vulnerabilidades de seguridad con IA y guarda un informe en Markdown' o 'Webhook recibe datos, la IA traduce el texto y lo reenvía a una API'...",
    suggestionsLabel: 'Sugerencias:',
    suggestions: [
      'Pipeline de revisión de código y autodocumentación',
      'Transformador de Webhook a API REST',
      'Flujo de contenido para redes sociales e Image Studio',
      'Análisis de errores y notificación en el chat'
    ],
    fallbackAlternativeBtn: 'Generar plantilla sin conexión como alternativa →',
    streamingBanner: '⚡ La IA está generando nodos VibeFlow...',
    architectFooter: 'Arquitecto: {{model}}',
    selectModelPrompt: 'Seleccionar modelo',
    cancelBtn: 'Cancelar',
    generateAiBtn: 'Generar workflow con IA real',
    generatedNodesEdges: '{{nodes}} nodos · {{edges}} aristas',
    copyClipboardTooltip: 'Copiar JSON al portapapeles',
    customJsonLabel: 'Pega aquí definiciones de workflow en JSON de n8n o VibeFlow:',
    customJsonPlaceholder: '{ "name": "Mi Workflow", "nodes": [...], "connections": {...} }',
    validateBtn: 'Comprobar sintaxis y nodos',
    loadIntoStudioBtn: 'Cargar workflow en Studio',
    validWorkflowSummary: 'Workflow válido detectado: {{name}} con {{nodes}} nodos y {{edges}} conexiones.',
    validationErrorPrefix: 'Error de validación: {{error}}',
    emptyPromptError: 'Por favor, introduce una descripción para tu flujo de trabajo deseado.',
    missingEndpointError: 'No hay ningún endpoint de IA válido configurado. Revisa la configuración de tus endpoints.',
    userPromptTemplate: 'Crea un workflow VibeFlow para el siguiente requisito:\n\n"{{prompt}}"\n\nDevuelve únicamente el JSON válido de VibeFlow.',
    noNodesError: 'La respuesta de la IA no contenía nodos de workflow válidos.',
    abortedError: 'Generación cancelada.',
    aiGenerationError: 'Error de generación IA: {{error}}',
    unknownError: 'Error desconocido',
    fallbackError: 'Error alternativo: {{error}}',
    fallbackNodes: {
      inboundWebhook: 'Webhook entrante',
      manualStart: 'Inicio manual',
      readSourceFile: 'Leer archivo fuente',
      httpApiCall: 'Llamada HTTP API',
      aiProcessingAgent: 'Agente de procesamiento IA',
      saveResult: 'Guardar resultado',
      promptInputTemplate: '{{prompt}}\n\nEntrada: {{input}}',
      outputContentTemplate: '# 🚀 Resultado del Workflow\n\n{{input}}',
      workflowNamePrefix: 'Workflow: {{name}}'
    },
    generatorSystemPrompt: `Eres un arquitecto especializado en workflows de IA para Mosaicoder / VibeFlow Hub.
Tu tarea es generar un flujo de trabajo completo, válido y ejecutable en formato JSON a partir de una solicitud en lenguaje natural del usuario.

RESPONDE EXCLUSIVAMENTE CON EL OBJETO JSON (envuelto en un bloque de código \`\`\`json ... \`\`\` o como JSON puro). Sin explicaciones introductorias ni finales fuera del JSON.

El JSON debe tener exactamente esta estructura de VibeFlow:
{
  "name": "Nombre conciso del workflow",
  "description": "Breve explicación del flujo y los nodos",
  "nodes": [
    {
      "id": "node-1",
      "type": "triggerNode",
      "position": { "x": 80, "y": 180 },
      "data": {
        "label": "Inicio / Disparador",
        "triggerType": "manual"
      }
    },
    {
      "id": "node-2",
      "type": "llmNode",
      "position": { "x": 380, "y": 180 },
      "data": {
        "label": "Análisis y transformación IA",
        "prompt": "Instrucción para la IA...",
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

Tipos de nodos disponibles (usa los que mejor encajen):
1. "triggerNode": Nodo inicial (triggerType: "manual" | "webhook" | "schedule"). ¡Todo workflow DEBE empezar con un triggerNode!
2. "llmNode": Prompt IA / generación LLM (data: label, prompt, model, role, temperature).
3. "fileNode": Lectura o escritura de archivos (data: label, mode: "read" | "write" | "append", filePath, content).
4. "chatNode": Enviar mensaje al chat o solicitar entrada del chat (data: label, message, sender).
5. "studioNode": Generación de imagen, audio o vídeo (data: label, studioType: "image" | "music" | "video", prompt, model).
6. "httpNode": Llamada REST API / enviar webhook (data: label, method: "GET" | "POST" | "PUT", url, headers, body).
7. "logicNode": Bifurcación / condición / filtro (data: label, condition, operator, value).
8. "codeNode": Transformación JavaScript (data: label, code: "return items.map(...)").

Reglas importantes de formato y diseño:
- El workflow debe tener al menos 2 nodos y al menos 1 conexión (edge).
- El primer nodo debe ser un triggerNode (p. ej., id: "node-1", position { x: 80, y: 180 }).
- Los nodos siguientes deben escalonarse horizontalmente en el eje X (p. ej., nodo 2: x: 380, nodo 3: x: 680, nodo 4: x: 980, y: 180) para un diseño horizontal limpio.
- Cada arista (edge) debe tener un "source" (ID del nodo de origen) y un "target" (ID del nodo de destino) válidos.
- Todos los nombres de nodos (label), nombre, descripción y prompts deben estar en español y adaptados al contexto de la solicitud del usuario.`
  },
  edgeStyle: {
    adjustTooltip: 'Ajustar estilo de conector',
    behaviorHeading: 'Comportamiento del conector',
    modes: {
      n8n: {
        title: 'Estándar n8n',
        desc: 'Curvas Bézier suaves y directas (como en n8n original)',
        badge: 'Recomendado'
      },
      smart: {
        title: 'Evasión inteligente',
        desc: 'Esquiva las tarjetas que bloquean el paso por el corredor exterior'
      }
    }
  },
  layout: {
    arrangeTooltip: 'Organizar nodos automáticamente',
    arrangeBtn: 'Organizar',
    modeHeading: 'Modo de ordenación y diseño',
    modes: {
      LR: {
        title: 'Alinear horizontalmente',
        desc: 'Izquierda ➔ Derecha (estándar Make.com y n8n)'
      },
      TB: {
        title: 'Alinear verticalmente',
        desc: 'Arriba ➔ Abajo (árbol de decisión clásico)'
      },
      TIERED: {
        title: 'Por fases / columnas',
        desc: 'Disparadores, lógica, IA y salida separados limpiamente'
      },
      GRID: {
        title: 'Cuadrícula compacta',
        desc: 'Limpieza en matriz para todos los nodos'
      }
    }
  },
  importModal: {
    parseError: 'Error al analizar el flujo de trabajo.',
    readError: 'No se pudo leer el archivo.',
    title: 'Importar flujo de trabajo (n8n y VibeFlow)',
    subtitle: 'Compatible con flujos nativos de n8n (.json) y pipelines de Mosaicoder',
    tabPaste: 'Pegar JSON (Copiar y pegar)',
    tabFile: 'Subir archivo (.json)',
    tabTemplates: 'Plantillas',
    pasteLabel: 'Pega aquí el código JSON de tu flujo de trabajo n8n:',
    dropTitle: 'Arrastra aquí tu archivo .json de n8n',
    dropSubtitle: 'o selecciona un archivo desde tu disco duro',
    selectFileBtn: 'Seleccionar archivo',
    templatesSubtitle: 'Elige una plantilla lista para usar:',
    loadBtn: 'Cargar',
    cancelBtn: 'Cancelar',
    importBtn: 'Importar',
    samples: {
      review: {
        name: 'Revisión de código con IA y autodocumentación',
        desc: 'Lee un archivo del proyecto, deja que un LLM escriba la documentación y la guarda como DOCS.md',
        workflowName: 'Revisión de código IA',
        startNode: 'Inicio',
        readNode: 'Leer componente',
        aiNode: 'Documentación IA',
        writeNode: 'Guardar DOCS.md',
        prompt: 'Escribe una breve documentación en Markdown para este componente:\n\n{{input}}'
      },
      webhook: {
        name: 'Webhook a relé HTTP',
        desc: 'Recibe datos mediante webhook, filtra por estado y los reenvía a una REST API externa',
        workflowName: 'Relé con filtro Webhook',
        webhookNode: 'Webhook entrante',
        checkNode: 'Control de validación',
        forwardNode: 'Reenvío a API remota'
      }
    }
  },
  palette: {
    title: 'Bloques (Nodos)',
    hint: 'Clic / Arrastrar',
    addTooltip: 'Haz clic para añadir o arrastra al lienzo',
    categories: {
      trigger: 'Disparadores e inicio',
      chat: '💬 Chat y diálogo',
      code: '💻 Código y sistema de archivos',
      ai: 'IA y modelos',
      studio: '🎨 Image Studio y multimedia',
      logic: 'Lógica y transformación',
      layout: 'Secciones y diseño'
    },
    items: {
      manualTrigger: { label: 'Disparador manual', nodeLabel: 'Disparador de inicio' },
      webhookTrigger: { label: 'Disparador Webhook', nodeLabel: 'Webhook entrante' },
      chatSend: {
        label: 'Enviar mensaje al chat',
        nodeLabel: 'Enviar al chat',
        sender: 'Bot de flujo',
        template: '⚡ Resultado del flujo:\n\n{{input}}'
      },
      chatInput: {
        label: 'Solicitar entrada de chat',
        nodeLabel: 'Entrada de chat',
        sender: 'Usuario',
        prompt: 'Por favor proporciona una entrada'
      },
      readActiveEditor: { label: 'Leer archivo activo del editor', nodeLabel: 'Leer del editor' },
      writeActiveEditor: { label: 'Escribir en el editor', nodeLabel: 'Insertar en el editor' },
      readFile: { label: 'Leer archivo (Espacio de trabajo)', nodeLabel: 'Leer archivo' },
      writeFile: { label: 'Guardar archivo (Espacio de trabajo)', nodeLabel: 'Guardar archivo' },
      llmText: {
        label: 'Crear texto (Chat / IA)',
        nodeLabel: 'Crear texto (Chat)',
        prompt: 'Procesa la siguiente entrada: {{input}}'
      },
      studioImage: { label: 'Crear imagen (Image Studio)', nodeLabel: 'Crear imagen' },
      studioVoice: { label: 'Voice Studio (Texto a voz)', nodeLabel: 'Voice Studio' },
      studioMusic: { label: 'Music Studio (Bucle de audio)', nodeLabel: 'Music Studio' },
      logicCondition: { label: 'Condición If / Else', nodeLabel: 'Condición' },
      codeSandbox: { label: 'Sandbox de JavaScript', nodeLabel: 'Transformación JS' },
      httpRequest: { label: 'Solicitud HTTP', nodeLabel: 'Solicitud HTTP' },
      section: { label: 'Sección de fondo', nodeLabel: 'Paso: Sección' }
    }
  },
  rolesModal: {
    defaultRoleName: 'Rol predeterminado (Modelo global)',
    newRoleDefaultName: 'Nuevo rol',
    confirmReset: '¿Quieres eliminar todos los roles personalizados y restablecer el rol predeterminado?',
    title: 'Roles de IA y asignación de modelos',
    subtitle: 'Elige un modelo global predeterminado o crea roles personalizados con capacidades (prompt) y prohibiciones (prompt negativo).',
    newRoleTooltip: 'Crear nuevo rol de IA',
    newRoleBtn: 'Nuevo rol',
    resetTooltip: 'Restablecer valores predeterminados',
    defaultBadge: 'Predeterminado',
    defaultDesc: 'Se utiliza para todos los nodos de IA que no tengan un rol específico asignado.',
    roleNamePlaceholder: 'Nombre del rol (p. ej., Traductor, Optimizador SQL)',
    customBadge: 'Personalizado',
    deleteRoleTooltip: 'Eliminar rol',
    endpointLabel: 'Proveedor / Endpoint',
    defaultEndpointOption: 'Endpoint predeterminado',
    assignedModelLabel: 'Modelo asignado',
    approvedCount: '({{count}} aprobados)',
    searchModelPlaceholder: 'Buscar modelo...',
    positivePromptLabel: 'Capacidades y tareas (Prompt) - Qué debe hacer el rol',
    positivePromptPlaceholder: 'Describe las tareas, el tono, el formato y las capacidades de este rol...',
    negativePromptLabel: 'Restricciones y prohibiciones (Prompt negativo) - Qué NO debe hacer el rol',
    negativePromptPlaceholder: "Lo que debe evitarse estrictamente (p. ej., 'No escribir texto introductorio', 'Nunca generar código sin tipado', 'No asumir APIs externas')...",
    savedSuccess: '✓ ¡Roles guardados correctamente!',
    cancelBtn: 'Cancelar',
    saveBtn: 'Guardar',
    saveAndApplyBtn: 'Guardar y aplicar'
  },
  drawer: {
    title: 'Configuración del nodo',
    labelField: 'Nombre visible (Etiqueta)',
    triggerType: 'Tipo de disparador',
    triggerOptions: {
      manual: 'Manual (Botón Ejecutar)',
      webhook: 'Webhook HTTP',
      schedule: 'Programación / Cron',
      chat: 'Comando de chat (/flow)'
    },
    httpMethod: 'Método HTTP',
    webhookPath: 'Ruta del Webhook',
    cronExpression: 'Expresión Cron',
    assignedRole: 'Rol de IA asignado',
    customRoleOption: '🛠️ Personalizado / Manual',
    defaultRoleOption: '⭐ {{name}} ({{model}})',
    customRoleEntry: '🎭 {{name}} ({{model}})',
    globalModelFallback: 'Global',
    noModelFallback: 'Sin modelo',
    modelLabel: 'Modelo',
    assignedTag: '(asignado)',
    approvedCount: '({{count}} aprobados)',
    searchModelPlaceholder: 'Buscar modelo...',
    systemPrompt: 'System Prompt',
    systemPromptPlaceholder: 'Instrucciones del rol...',
    userPromptLabel: 'User Prompt (con marcador {{input}})',
    userPromptPlaceholder: 'Analiza la siguiente entrada: {{input}}',
    modeLabel: 'Modo',
    readBtn: 'Leer',
    writeBtn: 'Escribir',
    useActiveEditor: '💻 Usar archivo activo del editor (En vivo)',
    filePathLabel: 'Ruta del archivo en el proyecto',
    filePathPlaceholder: 'p. ej. src/components/MyComponent.jsx',
    sendMessageBtn: 'Enviar mensaje',
    requestInputBtn: 'Solicitar entrada',
    senderName: 'Nombre del remitente',
    senderPlaceholder: 'Bot de flujo',
    messageTemplateLabel: 'Plantilla de mensaje (con {{input}})',
    messageTemplatePlaceholder: '⚡ Resultado del flujo:\n\n{{input}}',
    httpMethodLabel: 'Método',
    urlLabel: 'URL',
    urlPlaceholder: 'https://api.example.com/v1',
    logicExprLabel: 'Condición JavaScript (evalúa a true/false)',
    logicExprPlaceholder: 'Boolean(input.data)',
    jsFunctionLabel: 'Función JavaScript',
    jsFunctionPlaceholder: 'return { processed: true, ...input };',
    studioTypeLabel: 'Tipo de Studio',
    studioOptions: {
      image: '🎨 Image Studio (Texto a imagen)',
      voice: '🎙️ Voice Studio (Texto a voz)',
      music: '🎵 Music Studio (Generador de bucles)',
      video: '🎬 Video Studio'
    },
    apiEndpointLabel: 'Endpoint de API',
    defaultImageApi: 'Predeterminado (Image Studio API)',
    imageModelLabel: 'Modelo de imagen',
    imageModelPlaceholder: 'Seleccionar modelo de imagen...',
    resolutionLabel: 'Resolución / Formato',
    sizes: {
      square: '1:1 Cuadrado (1024x1024)',
      landscape: '16:9 Horizontal (1280x720)',
      portrait: '9:16 Vertical (720x1280)'
    },
    studioPromptLabel: 'Prompt de Studio (con {{input}})',
    studioPromptPlaceholder: 'Prompt para el Studio (p. ej. {{input}})...',
    sectionLocked: 'Sección fijada (bloqueada)',
    sectionMovable: 'Sección móvil',
    sectionLockedDesc: 'No se puede mover ni redimensionar',
    sectionMovableDesc: 'Se puede mover libremente en el lienzo',
    unlockSectionTooltip: 'Desbloquear sección',
    lockSectionTooltip: 'Bloquear sección',
    colorThemeLabel: 'Color / Tema',
    colors: {
      slate: 'Gris pizarra',
      blue: 'Azul océano',
      emerald: 'Verde esmeralda',
      purple: 'Violeta',
      amber: 'Ámbar',
      rose: 'Rojo rubí'
    },
    widthPx: 'Ancho (px)',
    heightPx: 'Alto (px)',
    notesLabel: 'Notas e instrucciones (Markdown)',
    notesPlaceholder: '## Escribe aquí instrucciones paso a paso o notas (Markdown)...',
    deleteBtn: 'Eliminar'
  },
  edges: {
    adjustColorTooltip: 'Personalizar color del conector',
    colorHeading: 'Color del conector',
    presets: {
      emerald: 'Esmeralda',
      cyan: 'Cian',
      indigo: 'Índigo',
      purple: 'Púrpura',
      amber: 'Ámbar',
      rose: 'Rosa',
      blue: 'Azul',
      slate: 'Pizarra'
    },
    customColor: 'Propio',
    resetColorTooltip: 'Restablecer a degradado 50/50 origen-destino',
    autoResetBtn: '50/50 Auto',
    deleteEdgeTooltip: 'Eliminar línea de conexión'
  },
  nodes: {
    chat: {
      sendTitle: 'Mensaje al chat',
      inputTitle: 'Entrada de chat',
      sendSubtitle: 'Salida de chat',
      inputSubtitle: 'Entrada de chat',
      defaultSender: 'Bot de flujo'
    },
    code: {
      defaultTitle: 'Código JavaScript',
      subtitle: 'Sandbox de transformación'
    },
    file: {
      activePath: '💻 Archivo activo del editor',
      writeEditorTitle: 'Escribir en el editor',
      readEditorTitle: 'Leer del editor',
      writeFileTitle: 'Escribir archivo',
      readFileTitle: 'Leer archivo',
      editorLiveSubtitle: 'Editor de código en vivo',
      workspaceWriteSubtitle: 'Escritura en espacio de trabajo',
      workspaceReadSubtitle: 'Lectura en espacio de trabajo'
    },
    http: {
      defaultTitle: 'Solicitud HTTP',
      subtitle: 'API REST / Webhook'
    },
    llm: {
      roleTitlePrefix: 'IA: {{name}}',
      defaultTitle: 'Crear texto (Chat)',
      roleBadgePrefix: 'Rol: {{name}}',
      chatModelLabel: 'Modelo de chat:',
      customEndpointTooltip: 'Endpoint personalizado: {{name}}',
      customApiFallback: 'API personalizada',
      chatApiLabel: 'Chat API',
      selectModelTooltip: 'Seleccionar modelo para generación de texto',
      defaultPromptPreview: 'Analiza {{input}}',
      roles: {
        planner: 'Arquitecto',
        coder: 'Lead Coder',
        reviewer: 'Revisor',
        security: 'Seguridad',
        tester: 'Tester',
        fast: 'Router'
      }
    },
    logic: {
      trueLabel: 'Verdadero',
      falseLabel: 'Falso',
      defaultTitle: 'Condición (If/Else)',
      subtitle: 'Ramificación condicional'
    },
    n8nGeneric: {
      paramsSaved: 'Parámetros guardados'
    },
    section: {
      expandTooltip: 'Expandir sección',
      collapseTooltip: 'Contraer sección',
      editTitleTooltip: 'Haz clic para editar el título',
      nodesHidden_one: '{{count}} nodo oculto',
      nodesHidden_other: '{{count}} nodos ocultos',
      lockedBadge: 'Fijada',
      lockedTooltip: 'La sección está bloqueada y no se puede mover',
      unlockTooltip: 'Desbloquear sección (permitir movimiento)',
      lockTooltip: 'Bloquear sección (impedir movimiento)',
      adjustColorTooltip: 'Personalizar color de la sección',
      deleteTooltip: 'Eliminar sección',
      emptyDropHint: 'Sección: Arrastra tarjetas aquí para agruparlas',
      sectionPrefix: 'Sección: {{title}}',
      themes: {
        slate: 'Gris pizarra',
        blue: 'Azul océano',
        emerald: 'Verde esmeralda',
        purple: 'Púrpura real',
        amber: 'Ámbar / Cálido',
        rose: 'Rojo rubí'
      }
    },
    studio: {
      imageModelLabel: 'Modelo de imagen:',
      customEndpointTooltip: 'Endpoint personalizado: {{name}}',
      customApiFallback: 'API personalizada',
      imageApiLabel: 'Image Studio API',
      selectModelTooltip: 'Seleccionar modelo para generación de imágenes',
      promptPrefix: 'Prompt: {{prompt}}',
      defaultPrompt: 'Generar prompt desde la entrada ({{input}})',
      configs: {
        image: { title: 'Image Studio', subtitle: 'Texto a imagen / Lienzo' },
        chat: { title: 'Chat Studio', subtitle: 'Puente PartnerChat' },
        voice: { title: 'Voice Studio', subtitle: 'Texto a voz (TTS)' },
        music: { title: 'Music Studio', subtitle: 'Generador de bucles y audio' },
        video: { title: 'Video Studio', subtitle: 'Generador de texto a video' }
      }
    },
    trigger: {
      defaultTitle: 'Disparador',
      eventSuffix: 'Evento {{type}}',
      subtitles: {
        manual: 'Se inicia al pulsar Ejecutar',
        chat: 'Comando /flow en el chat'
      }
    }
  },
  studio: {
    initialNodes: {
      manualStart: 'Inicio manual',
      ideaGenerator: 'Generador de ideas IA',
      ideaPrompt: 'Genera 3 funciones creativas para esta aplicación web. Entrada: {{input}}',
      saveResult: 'Guardar resultado',
      ideaContent: '# 💡 Ideas generadas\n\n{{input}}'
    },
    layoutLabels: {
      LR: 'Horizontal',
      TB: 'Vertical',
      TIERED: 'Columnas de fases',
      GRID: 'Cuadrícula compacta'
    },
    defaultTitle: 'Mi primer flujo de trabajo',
    untitled: 'Sin título',
    myWorkflow: 'Mi flujo de trabajo',
    newWorkflow: 'Nuevo flujo de trabajo',
    generatedWorkflow: 'Flujo generado',
    stats: '({{nodes}} nodos, {{edges}} conexiones)',
    runBtn: 'Ejecutar',
    stopBtn: 'Detener',
    saveBtn: 'Guardar',
    saveTooltip: 'Guardar este flujo de trabajo (Ctrl+S)',
    templatesBtn: 'Plantillas y generador IA',
    templatesTooltip: 'Explora plantillas de flujos o genera una con IA en vivo',
    rolesBtn: 'Roles IA y modelos',
    rolesTooltip: 'Define qué modelo de IA se encarga de cada rol en el flujo',
    importBtn: 'Importar n8n',
    importTooltip: 'Importa flujos de trabajo n8n o plantillas',
    exportBtn: 'Exportar (n8n)',
    exportTooltip: 'Exportar como JSON compatible con n8n',
    addSectionBtn: '+ Sección',
    addSectionTooltip: 'Crear nueva sección de fondo',
    undoTooltip: 'Deshacer (Ctrl + Z)',
    redoTooltip: 'Rehacer (Ctrl + Y)',
    resetTooltip: 'Restablecer flujo de trabajo',
    removedBanner: 'eliminado.',
    restoreBtn: 'Restaurar',
    consoleTitle: 'Registro de ejecución en vivo ({{count}})',
    statusRunning: 'Ejecutando...',
    statusSuccess: 'Completado',
    statusError: 'Error',
    emptyConsole: 'Aún no se ha iniciado ninguna ejecución. Haz clic en "Ejecutar" arriba.',
    logs: {
      undo: '↩️ Deshecho: {{desc}}',
      redo: '↪️ Rehecho: {{desc}}',
      actionFallback: 'Acción',
      rolesApplied: '✨ ¡Roles de IA aplicados correctamente a los nodos del flujo!',
      nodeAdded: 'Nodo "{{label}}" añadido',
      nodeDeletedSnapshot: 'Nodo "{{name}}" eliminado',
      nodeDeletedLabel: 'Nodo "{{name}}"',
      nodeDeleted: '🗑️ Nodo "{{name}}" eliminado (restaurar con Ctrl+Z)',
      edgeDeletedSnapshot: 'Línea de conexión eliminada',
      edgeDeletedLabel: 'Línea de conexión',
      edgeDeleted: '✂️ Línea de conexión eliminada (restaurar con Ctrl+Z)',
      edgeColorSnapshot: 'Color de conexión cambiado',
      edgeColorChanged: '🎨 Color de conexión actualizado ({{color}})',
      edgeColorReset: '🎨 Color de conexión restablecido a degradado 50/50',
      edgeStyleChanged: '⚡ Estilo de conector cambiado a "{{mode}}"',
      sectionAddedSnapshot: 'Sección de fondo añadida',
      sectionDefaultLabel: 'Paso {{count}}: Sección de fondo',
      sectionCreated: '📁 Nueva sección de fondo creada',
      sectionLocked: '🔒 Sección bloqueada (posición fijada)',
      sectionUnlocked: '🔓 Sección desbloqueada (móvil de nuevo)',
      nodesDeletedSnapshot: 'Nodos ({{names}}) eliminados',
      nodesDeletedLabel: 'Nodos ({{names}})',
      nodesDeleted: '🗑️ Nodos ({{names}}) eliminados (restaurar con Ctrl+Z)',
      edgesDeletedSnapshot: '{{count}} conexión(es) eliminadas',
      edgesDeletedLabel: '{{count}} conexión(es)',
      edgesDeleted: '✂️ {{count}} conexión(es) eliminadas (restaurar con Ctrl+Z)',
      autoSorted: '📐 Flujo ordenado automáticamente ({{mode}})',
      started: '🚀 Iniciando flujo "{{title}}"...',
      nodeStarted: '▶ Ejecución iniciada: {{label}}',
      nodeCompleted: '✓ Completado: {{label}}',
      nodeError: '✗ Error en nodo {{nodeId}}: {{error}}',
      completedSuccess: '🎉 ¡Flujo "{{title}}" finalizado con éxito!',
      completedError: '❌ Flujo cancelado con errores: {{error}}',
      stoppedByUser: 'Flujo detenido por el usuario.',
      resetSnapshot: 'Flujo restablecido',
      resetDone: 'Flujo restablecido a la plantilla predeterminada (restaurar con Ctrl+Z)',
      importSnapshot: 'Nuevo flujo importado',
      imported: '📥 Flujo "{{name}}" cargado correctamente ({{count}} nodos).',
      saved: '💾 ¡Flujo "{{name}}" guardado correctamente!',
      fromChat: '⚡ ¡Flujo "{{name}}" importado desde el chat!',
      opened: '📂 ¡Flujo "{{name}}" abierto!',
      newInitialized: '✨ Nuevo flujo inicializado.',
      readCodeLabel: 'Leer código ({{file}})',
      fileLoaded: '⚡ ¡Archivo "{{filePath}}" cargado en el flujo "{{name}}"!',
      exported: '💾 Flujo exportado como "{{filename}}" (compatible con n8n)',
      loadedFromModal: '✨ ¡Flujo "{{name}}" cargado correctamente en el estudio!',
      edgeCreatedSnapshot: 'Línea de conexión creada',
      sectionToggleSnapshot: 'Sección expandida/contraída',
      sectionLockSnapshot: 'Sección fijada/desbloqueada',
      autoLayoutSnapshot: 'Diseño automático: {{mode}}'
    },
    confirmReset: '¿Quieres restablecer el flujo de trabajo actual a la plantilla predeterminada?',
    exportError: 'Error al exportar: {{error}}'
  },
  storage: {
    defaultWorkflowName: 'Mi primer flujo de trabajo',
    startTriggerLabel: 'Disparador de inicio',
    aiAssistantLabel: 'Asistente IA',
    aiAssistantPrompt: 'Resume de forma concisa la siguiente entrada:\n\n{{input}}',
    sendToChatLabel: 'Resultado al chat',
    defaultSender: 'Bot de flujo',
    defaultChatTemplate: '⚡ Resultado del flujo:\n\n{{input}}',
    untitledWorkflow: 'Flujo sin título',
    newWorkflow: 'Nuevo flujo de trabajo'
  },
  runner: {
    abortedByUser: 'Flujo de trabajo cancelado por el usuario.'
  },
  adapter: {
    invalidJson: 'Formato JSON no válido: {{error}}',
    invalidObject: 'No se proporcionó un objeto de flujo de trabajo válido.',
    importedName: 'Flujo n8n importado',
    noNodesFound: 'No se encontraron nodos en el JSON proporcionado.',
    manualDesc: 'Inicio manual al hacer clic',
    webhookDesc: 'Webhook ({{method}})',
    scheduleDesc: 'Disparador programado',
    defaultPromptText: 'Analiza la entrada y genera el resultado.',
    defaultSystemPrompt: 'Eres un asistente de IA útil.',
    logicDesc: 'Ramificación (Verdadero / Falso)',
    defaultJsComment: '// Devolver datos para los nodos siguientes',
    chatDefaultLabel: 'Mensaje al chat',
    defaultSender: 'Bot de flujo',
    importedNodeDesc: 'Nodo n8n importado ({{type}})',
    defaultExportName: 'Flujo Mosaicoder exportado'
  },
  executors: {
    defaultPromptTemplate: 'Resume la siguiente entrada: {{input}}',
    defaultSystemPrompt: 'Eres un asistente inteligente de flujos de trabajo.',
    constraintsHeader: '[RESTRICCIONES IMPORTANTES / REGLAS NEGATIVAS - LO QUE NO SE DEBE HACER]:',
    mockLlmText: '[Workflow Mock LLM] Respuesta generada para la entrada ({{model}}):\nEvaluación completada. (Nota: Configura una clave API en Ajustes para usar IA en vivo real).',
    simulatedTag: '{{model}} (Simulado)',
    demoFileContent: '[Contenido demo para {{filePath}}]\nLa carpeta del proyecto aún no está abierta en el espacio de trabajo.',
    fileNotFound: 'Archivo no encontrado: {{filePath}}',
    codeNodeError: 'Error en el nodo de código JavaScript: {{error}}',
    workflowImageTitle: '🎨 Imagen del flujo',
    defaultSender: 'Bot de flujo',
    workflowStepDone: '[Paso del flujo completado]'
  }
};
