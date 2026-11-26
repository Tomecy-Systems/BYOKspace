export default {
  curatedTemplates: {
    'ki-code-review': {
      title: 'AI Code Review & Auto-Documentation',
      category: 'AI & Development',
      description: 'Reads a project file, lets an LLM analyze and document the code, and saves the result to DOCS.md.'
    },
    'multi-agent-refactor': {
      title: 'Multi-Agent Architecture & Refactoring',
      category: 'Multi-Agent',
      description: 'Two-stage pipeline: architect plans a modular structure, coder generates optimized refactored code.'
    },
    'webhook-api-relay': {
      title: 'Webhook Data Pipeline & API Relay',
      category: 'Automation & Webhooks',
      description: 'Receives webhook payloads, validates conditions via a logic gate, and forwards them to a remote API via HTTP POST.'
    },
    'multimodal-content-studio': {
      title: 'Multimodal Content Pipeline',
      category: 'Generative Media',
      description: 'Combines text generation, prompt synthesis, and Studio generation for images or music.'
    },
    'bug-audit-pipeline': {
      title: 'Automated Bug Audit & Patch',
      category: 'Quality & Testing',
      description: 'Reads configuration and dependencies, identifies security or syntax issues, and writes an audit report.'
    },
    'chat-code-sync': {
      title: 'Chat-to-Code & Editor Sync',
      category: 'Chat & Code',
      description: 'Receives instructions from chat, generates optimized code, writes it directly into the active editor, and notifies chat.'
    },
    'image-studio-chat': {
      title: 'Image Studio & Chat Visuals',
      category: 'Images & Chat',
      description: 'Uses AI to generate a detailed image prompt, renders the image in Image Studio, and sends the result to chat.'
    }
  },
  templateModal: {
    title: 'Workflow Templates & AI Generator',
    studioBadge: 'VibeFlow Studio',
    subtitle: 'Choose ready-made automations or create new workflows directly with live AI.',
    closeTooltip: 'Close (Esc)',
    tabTemplates: 'Template Library ({{count}})',
    tabGenerator: 'AI Workflow Generator',
    tabJson: 'Custom JSON / n8n',
    nodesEdgesStats: '{{nodes}} Nodes · {{edges}} Edges',
    copyJsonTooltip: 'Copy workflow JSON',
    copiedBtn: 'Copied',
    jsonBtn: 'JSON',
    insertToChatTooltip: 'Insert into chat as a message / prompt',
    inChatBtn: 'To Chat',
    openInStudioTooltip: 'Immediately opens Workflow Studio and loads the template onto the canvas',
    openWorkflowBtn: 'Open Workflow in Studio',
    modelBarLabel: 'AI Architect Model:',
    selectEndpointTooltip: 'Select AI endpoint',
    modelSelectBadge: 'Model:',
    modelSelectTooltip: 'Selected model: {{model}}',
    promptLabel: 'Describe your desired automation / pipeline:',
    promptPlaceholder: "e.g. 'Read a source file, analyze security vulnerabilities with AI, and save a Markdown report' or 'Webhook receives data, AI translates text and forwards it to an API'...",
    suggestionsLabel: 'Suggestions:',
    suggestions: [
      'Code review & auto-doc pipeline',
      'Webhook to REST API transformer',
      'Social media content & Image Studio flow',
      'Error analysis & chat notification'
    ],
    fallbackAlternativeBtn: 'Generate offline template instead →',
    streamingBanner: '⚡ AI is generating VibeFlow nodes...',
    architectFooter: 'Architect: {{model}}',
    selectModelPrompt: 'Select model',
    cancelBtn: 'Cancel',
    generateAiBtn: 'Generate Workflow with AI',
    generatedNodesEdges: '{{nodes}} Nodes · {{edges}} Edges',
    copyClipboardTooltip: 'Copy JSON to clipboard',
    customJsonLabel: 'Paste n8n JSON or VibeFlow workflow definitions here:',
    customJsonPlaceholder: '{ "name": "My Workflow", "nodes": [...], "connections": {...} }',
    validateBtn: 'Check Syntax & Nodes',
    loadIntoStudioBtn: 'Load Workflow into Studio',
    validWorkflowSummary: 'Valid workflow detected: {{name}} with {{nodes}} nodes and {{edges}} connections.',
    validationErrorPrefix: 'Validation error: {{error}}',
    emptyPromptError: 'Please enter a description for your desired workflow.',
    missingEndpointError: 'No valid AI endpoint configured. Please check your endpoint settings.',
    userPromptTemplate: 'Create a VibeFlow workflow for the following requirement:\n\n"{{prompt}}"\n\nOutput only valid VibeFlow JSON.',
    noNodesError: 'The AI response did not contain any valid workflow nodes.',
    abortedError: 'Generation cancelled.',
    aiGenerationError: 'AI generation error: {{error}}',
    unknownError: 'Unknown error',
    fallbackError: 'Fallback error: {{error}}',
    fallbackNodes: {
      inboundWebhook: 'Inbound Webhook',
      manualStart: 'Manual Start',
      readSourceFile: 'Read Source File',
      httpApiCall: 'HTTP API Call',
      aiProcessingAgent: 'AI Processing Agent',
      saveResult: 'Save Result',
      promptInputTemplate: '{{prompt}}\n\nInput: {{input}}',
      outputContentTemplate: '# 🚀 Workflow Result\n\n{{input}}',
      workflowNamePrefix: 'Workflow: {{name}}'
    },
    generatorSystemPrompt: `You are a specialized AI workflow architect for Mosaicoder / VibeFlow Hub.
Your task is to generate a complete, valid, and runnable workflow in JSON format from a natural-language user request.

REPLY EXCLUSIVELY WITH THE JSON OBJECT (wrapped in a \`\`\`json ... \`\`\` code block or as raw JSON). No introductory or concluding explanations outside the JSON.

The JSON must follow this exact VibeFlow structure:
{
  "name": "Concise workflow name",
  "description": "Brief explanation of the flow and nodes",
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
        "label": "AI Analysis & Transformation",
        "prompt": "Instruction for the AI...",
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

Available node types (choose the best matching ones):
1. "triggerNode": Start node (triggerType: "manual" | "webhook" | "schedule"). Every workflow MUST start with a triggerNode!
2. "llmNode": AI prompt / LLM generation (data: label, prompt, model, role, temperature).
3. "fileNode": File read or write access (data: label, mode: "read" | "write" | "append", filePath, content).
4. "chatNode": Send message to chat or request chat input (data: label, message, sender).
5. "studioNode": Image, audio, or video generation (data: label, studioType: "image" | "music" | "video", prompt, model).
6. "httpNode": REST API call / send webhook (data: label, method: "GET" | "POST" | "PUT", url, headers, body).
7. "logicNode": Branch / condition / filter (data: label, condition, operator, value).
8. "codeNode": JavaScript transformation (data: label, code: "return items.map(...)").

Important formatting & layout rules:
- The workflow must have at least 2 nodes and at least 1 connection (edge).
- The first node must be a triggerNode (e.g. id: "node-1", position { x: 80, y: 180 }).
- Subsequent nodes should be staggered horizontally along the X axis (e.g. node 2: x: 380, node 3: x: 680, node 4: x: 980, y: 180) for a clean horizontal layout.
- Every edge must have a valid "source" (source node ID) and "target" (target node ID).
- All node labels (label), workflow name, description, and prompts should be written in English matching the user's request.`
  },
  edgeStyle: {
    adjustTooltip: 'Adjust connector style',
    behaviorHeading: 'Connector behavior',
    modes: {
      n8n: {
        title: 'n8n Standard',
        desc: 'Smooth, direct Bezier curves (like classic n8n)',
        badge: 'Recommended'
      },
      smart: {
        title: 'Smart Avoidance',
        desc: 'Routes around blocking cards in the outer corridor'
      }
    }
  },
  layout: {
    arrangeTooltip: 'Auto-arrange nodes',
    arrangeBtn: 'Arrange',
    modeHeading: 'Sorting & Layout Mode',
    modes: {
      LR: {
        title: 'Align horizontally',
        desc: 'Left ➔ Right (Make.com & n8n standard)'
      },
      TB: {
        title: 'Align vertically',
        desc: 'Top ➔ Bottom (classic decision tree)'
      },
      TIERED: {
        title: 'By phases / columns',
        desc: 'Triggers, logic, AI & output cleanly separated'
      },
      GRID: {
        title: 'Compact grid',
        desc: 'Matrix clean-up for all nodes'
      }
    }
  },
  importModal: {
    parseError: 'Error parsing workflow.',
    readError: 'Could not read file.',
    title: 'Import Workflow (n8n & VibeFlow)',
    subtitle: 'Supports native n8n workflows (.json) as well as Mosaicoder pipelines',
    tabPaste: 'Paste JSON (Copy-Paste)',
    tabFile: 'File Upload (.json)',
    tabTemplates: 'Templates',
    pasteLabel: 'Paste the JSON code of your n8n workflow here:',
    dropTitle: 'Drop your n8n .json file here',
    dropSubtitle: 'or choose a file from your hard drive',
    selectFileBtn: 'Choose file',
    templatesSubtitle: 'Choose a ready-to-use template:',
    loadBtn: 'Load',
    cancelBtn: 'Cancel',
    importBtn: 'Import',
    samples: {
      review: {
        name: 'AI Code Review & Auto-Doc',
        desc: 'Reads a project file, lets an LLM write documentation, and saves it as DOCS.md',
        workflowName: 'AI Code Review',
        startNode: 'Start',
        readNode: 'Read component',
        aiNode: 'AI documentation',
        writeNode: 'Save DOCS.md',
        prompt: 'Write a short Markdown documentation for this component:\n\n{{input}}'
      },
      webhook: {
        name: 'Webhook to HTTP Relay',
        desc: 'Receives data via webhook, filters by status, and forwards it to an external REST API',
        workflowName: 'Webhook Filter Relay',
        webhookNode: 'Inbound Webhook',
        checkNode: 'Validation Check',
        forwardNode: 'Remote API Forward'
      }
    }
  },
  palette: {
    title: 'Blocks (Nodes)',
    hint: 'Click / Drag',
    addTooltip: 'Click to add or drag onto canvas',
    categories: {
      trigger: 'Triggers & Start',
      chat: '💬 Chat & Dialog',
      code: '💻 Code & Filesystem',
      ai: 'AI & Models',
      studio: '🎨 Image Studio & Media',
      logic: 'Logic & Transformation',
      layout: 'Sections & Layout'
    },
    items: {
      manualTrigger: { label: 'Manual Trigger', nodeLabel: 'Start Trigger' },
      webhookTrigger: { label: 'Webhook Trigger', nodeLabel: 'Inbound Webhook' },
      chatSend: {
        label: 'Send message to chat',
        nodeLabel: 'Send to Chat',
        sender: 'Workflow Bot',
        template: '⚡ Workflow result:\n\n{{input}}'
      },
      chatInput: {
        label: 'Request chat input',
        nodeLabel: 'Chat Input',
        sender: 'User',
        prompt: 'Please provide input'
      },
      readActiveEditor: { label: 'Read active editor file', nodeLabel: 'Read from Editor' },
      writeActiveEditor: { label: 'Write to editor', nodeLabel: 'Insert into Editor' },
      readFile: { label: 'Read file (Workspace)', nodeLabel: 'Read File' },
      writeFile: { label: 'Save file (Workspace)', nodeLabel: 'Save File' },
      llmText: {
        label: 'Generate text (Chat / AI)',
        nodeLabel: 'Generate Text (Chat)',
        prompt: 'Process the following input: {{input}}'
      },
      studioImage: { label: 'Create image (Image Studio)', nodeLabel: 'Create Image' },
      studioVoice: { label: 'Voice Studio (Text-to-Speech)', nodeLabel: 'Voice Studio' },
      studioMusic: { label: 'Music Studio (Audio Loop)', nodeLabel: 'Music Studio' },
      logicCondition: { label: 'If / Else Condition', nodeLabel: 'Condition' },
      codeSandbox: { label: 'JavaScript Sandbox', nodeLabel: 'JS Transform' },
      httpRequest: { label: 'HTTP Request', nodeLabel: 'HTTP Request' },
      section: { label: 'Background Section', nodeLabel: 'Step: Section' }
    }
  },
  rolesModal: {
    defaultRoleName: 'Default Role (Global Model)',
    newRoleDefaultName: 'New Role',
    confirmReset: 'Do you want to remove all custom roles and reset to the default role?',
    title: 'AI Roles & Model Assignment',
    subtitle: 'Choose a global default model or create custom roles with capabilities (prompt) & restrictions (negative prompt).',
    newRoleTooltip: 'Create new AI role',
    newRoleBtn: 'New Role',
    resetTooltip: 'Reset to default',
    defaultBadge: 'Default',
    defaultDesc: 'Used for all AI nodes that do not have a dedicated role assigned.',
    roleNamePlaceholder: 'Role name (e.g. Translator, SQL Optimizer)',
    customBadge: 'Custom',
    deleteRoleTooltip: 'Delete role',
    endpointLabel: 'Provider / Endpoint',
    defaultEndpointOption: 'Default Endpoint',
    assignedModelLabel: 'Assigned Model',
    approvedCount: '({{count}} approved)',
    searchModelPlaceholder: 'Search model...',
    positivePromptLabel: 'Capabilities & Tasks (Prompt) - What the role should do',
    positivePromptPlaceholder: 'Describe the tasks, tone, formatting, and capabilities of this role...',
    negativePromptLabel: 'Restrictions & Prohibitions (Negative Prompt) - What the role must NOT do',
    negativePromptPlaceholder: "What must be strictly avoided (e.g. 'Do not write intro text', 'Never generate untyped code', 'Do not assume external APIs')...",
    savedSuccess: '✓ Roles saved successfully!',
    cancelBtn: 'Cancel',
    saveBtn: 'Save',
    saveAndApplyBtn: 'Save & Apply'
  },
  drawer: {
    title: 'Node Settings',
    labelField: 'Display Name (Label)',
    triggerType: 'Trigger Type',
    triggerOptions: {
      manual: 'Manual (Run Button)',
      webhook: 'Webhook HTTP',
      schedule: 'Schedule / Cron',
      chat: 'Chat Command (/flow)'
    },
    httpMethod: 'HTTP Method',
    webhookPath: 'Webhook Path',
    cronExpression: 'Cron Expression',
    assignedRole: 'Assigned AI Role',
    customRoleOption: '🛠️ Custom / Manual',
    defaultRoleOption: '⭐ {{name}} ({{model}})',
    customRoleEntry: '🎭 {{name}} ({{model}})',
    globalModelFallback: 'Global',
    noModelFallback: 'No model',
    modelLabel: 'Model',
    assignedTag: '(assigned)',
    approvedCount: '({{count}} approved)',
    searchModelPlaceholder: 'Search model...',
    systemPrompt: 'System Prompt',
    systemPromptPlaceholder: 'Role instructions...',
    userPromptLabel: 'User Prompt (with {{input}} placeholder)',
    userPromptPlaceholder: 'Analyze the following input: {{input}}',
    modeLabel: 'Mode',
    readBtn: 'Read',
    writeBtn: 'Write',
    useActiveEditor: '💻 Use active editor file (Live)',
    filePathLabel: 'File path in project',
    filePathPlaceholder: 'e.g. src/components/MyComponent.jsx',
    sendMessageBtn: 'Send message',
    requestInputBtn: 'Request input',
    senderName: 'Sender Name',
    senderPlaceholder: 'Workflow Bot',
    messageTemplateLabel: 'Message template (with {{input}})',
    messageTemplatePlaceholder: '⚡ Workflow Result:\n\n{{input}}',
    httpMethodLabel: 'Method',
    urlLabel: 'URL',
    urlPlaceholder: 'https://api.example.com/v1',
    logicExprLabel: 'JavaScript Condition (evaluates to true/false)',
    logicExprPlaceholder: 'Boolean(input.data)',
    jsFunctionLabel: 'JavaScript Function',
    jsFunctionPlaceholder: 'return { processed: true, ...input };',
    studioTypeLabel: 'Studio Type',
    studioOptions: {
      image: '🎨 Image Studio (Text-to-Image)',
      voice: '🎙️ Voice Studio (Text-to-Speech)',
      music: '🎵 Music Studio (Loop Generator)',
      video: '🎬 Video Studio'
    },
    apiEndpointLabel: 'API Endpoint',
    defaultImageApi: 'Default (Image Studio API)',
    imageModelLabel: 'Image Model',
    imageModelPlaceholder: 'Select image model...',
    resolutionLabel: 'Resolution / Aspect Ratio',
    sizes: {
      square: '1:1 Square (1024x1024)',
      landscape: '16:9 Landscape (1280x720)',
      portrait: '9:16 Portrait (720x1280)'
    },
    studioPromptLabel: 'Studio Prompt (with {{input}})',
    studioPromptPlaceholder: 'Prompt for the studio (e.g. {{input}})...',
    sectionLocked: 'Section fixed (locked)',
    sectionMovable: 'Section movable',
    sectionLockedDesc: 'Cannot be moved or resized',
    sectionMovableDesc: 'Freely movable on the canvas',
    unlockSectionTooltip: 'Unlock section',
    lockSectionTooltip: 'Lock section',
    colorThemeLabel: 'Color / Theme',
    colors: {
      slate: 'Slate Gray',
      blue: 'Ocean Blue',
      emerald: 'Emerald Green',
      purple: 'Purple',
      amber: 'Amber',
      rose: 'Ruby Red'
    },
    widthPx: 'Width (px)',
    heightPx: 'Height (px)',
    notesLabel: 'Notes & Guide (Markdown)',
    notesPlaceholder: '## Enter step instructions or notes here (Markdown)...',
    deleteBtn: 'Delete'
  },
  edges: {
    adjustColorTooltip: 'Customize connector color',
    colorHeading: 'Connector color',
    presets: {
      emerald: 'Emerald',
      cyan: 'Cyan',
      indigo: 'Indigo',
      purple: 'Purple',
      amber: 'Amber',
      rose: 'Rose',
      blue: 'Blue',
      slate: 'Slate'
    },
    customColor: 'Custom',
    resetColorTooltip: 'Reset to 50/50 start-target gradient',
    autoResetBtn: '50/50 Auto',
    deleteEdgeTooltip: 'Remove connection line'
  },
  nodes: {
    chat: {
      sendTitle: 'Message to Chat',
      inputTitle: 'Chat Input',
      sendSubtitle: 'Chat Output',
      inputSubtitle: 'Chat Input',
      defaultSender: 'Workflow Bot'
    },
    code: {
      defaultTitle: 'JavaScript Code',
      subtitle: 'Transformation Sandbox'
    },
    file: {
      activePath: '💻 Active editor file',
      writeEditorTitle: 'Write to Editor',
      readEditorTitle: 'Read from Editor',
      writeFileTitle: 'Write File',
      readFileTitle: 'Read File',
      editorLiveSubtitle: 'Code Editor Live',
      workspaceWriteSubtitle: 'Workspace Write',
      workspaceReadSubtitle: 'Workspace Read'
    },
    http: {
      defaultTitle: 'HTTP Request',
      subtitle: 'REST API / Webhook'
    },
    llm: {
      roleTitlePrefix: 'AI: {{name}}',
      defaultTitle: 'Generate Text (Chat)',
      roleBadgePrefix: 'Role: {{name}}',
      chatModelLabel: 'Chat Model:',
      customEndpointTooltip: 'Custom endpoint: {{name}}',
      customApiFallback: 'Custom API',
      chatApiLabel: 'Chat API',
      selectModelTooltip: 'Select model for text generation',
      defaultPromptPreview: 'Analyze {{input}}',
      roles: {
        planner: 'Architect',
        coder: 'Lead Coder',
        reviewer: 'Reviewer',
        security: 'Security',
        tester: 'Tester',
        fast: 'Router'
      }
    },
    logic: {
      trueLabel: 'True',
      falseLabel: 'False',
      defaultTitle: 'Condition (If/Else)',
      subtitle: 'Conditional Branching'
    },
    n8nGeneric: {
      paramsSaved: 'Parameters saved'
    },
    section: {
      expandTooltip: 'Expand section',
      collapseTooltip: 'Collapse section',
      editTitleTooltip: 'Click to edit title',
      nodesHidden_one: '{{count}} node hidden',
      nodesHidden_other: '{{count}} nodes hidden',
      lockedBadge: 'Locked',
      lockedTooltip: 'Section is locked and cannot be moved',
      unlockTooltip: 'Unlock section (allow moving)',
      lockTooltip: 'Lock section (prevent moving)',
      adjustColorTooltip: 'Customize section color',
      deleteTooltip: 'Remove section',
      emptyDropHint: 'Section: Drag cards in to group',
      sectionPrefix: 'Section: {{title}}',
      themes: {
        slate: 'Slate Gray',
        blue: 'Ocean Blue',
        emerald: 'Emerald Green',
        purple: 'Royal Purple',
        amber: 'Amber / Warm',
        rose: 'Ruby Red'
      }
    },
    studio: {
      imageModelLabel: 'Image Model:',
      customEndpointTooltip: 'Custom endpoint: {{name}}',
      customApiFallback: 'Custom API',
      imageApiLabel: 'Image Studio API',
      selectModelTooltip: 'Select model for image generation',
      promptPrefix: 'Prompt: {{prompt}}',
      defaultPrompt: 'Generate prompt from input ({{input}})',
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
        manual: 'Starts when clicking Run',
        chat: '/flow command in chat'
      }
    }
  },
  studio: {
    initialNodes: {
      manualStart: 'Manual Start',
      ideaGenerator: 'AI Idea Generator',
      ideaPrompt: 'Generate 3 creative features for this web app. Input: {{input}}',
      saveResult: 'Save Result',
      ideaContent: '# 💡 Generated Ideas\n\n{{input}}'
    },
    layoutLabels: {
      LR: 'Horizontal',
      TB: 'Vertical',
      TIERED: 'Phase Columns',
      GRID: 'Compact Grid'
    },
    defaultTitle: 'My First Workflow',
    untitled: 'Untitled',
    myWorkflow: 'My Workflow',
    newWorkflow: 'New Workflow',
    generatedWorkflow: 'Generated Workflow',
    stats: '({{nodes}} nodes, {{edges}} edges)',
    runBtn: 'Run',
    stopBtn: 'Stop',
    saveBtn: 'Save',
    saveTooltip: 'Save this workflow (Ctrl+S)',
    templatesBtn: 'Templates & AI Generator',
    templatesTooltip: 'Browse workflow templates or generate one with live AI',
    rolesBtn: 'AI Roles & Models',
    rolesTooltip: 'Configure which AI model handles each role in the workflow',
    importBtn: 'n8n Import',
    importTooltip: 'Import n8n workflows or templates',
    exportBtn: 'Export (n8n)',
    exportTooltip: 'Export as n8n-compatible JSON',
    addSectionBtn: '+ Section',
    addSectionTooltip: 'Create new background section',
    undoTooltip: 'Undo (Ctrl + Z)',
    redoTooltip: 'Redo (Ctrl + Y)',
    resetTooltip: 'Reset workflow',
    removedBanner: 'removed.',
    restoreBtn: 'Restore',
    consoleTitle: 'Live Execution Log ({{count}})',
    statusRunning: 'Running...',
    statusSuccess: 'Successful',
    statusError: 'Error',
    emptyConsole: 'No run started yet. Click "Run" above.',
    logs: {
      undo: '↩️ Undone: {{desc}}',
      redo: '↪️ Redone: {{desc}}',
      actionFallback: 'Action',
      rolesApplied: '✨ AI roles successfully applied to workflow nodes!',
      nodeAdded: 'Node "{{label}}" added',
      nodeDeletedSnapshot: 'Node "{{name}}" deleted',
      nodeDeletedLabel: 'Node "{{name}}"',
      nodeDeleted: '🗑️ Node "{{name}}" deleted (restore with Ctrl+Z)',
      edgeDeletedSnapshot: 'Connection line deleted',
      edgeDeletedLabel: 'Connection line',
      edgeDeleted: '✂️ Connection line removed (restore with Ctrl+Z)',
      edgeColorSnapshot: 'Connection color changed',
      edgeColorChanged: '🎨 Connection color updated ({{color}})',
      edgeColorReset: '🎨 Connection color reset to 50/50 start-target gradient',
      edgeStyleChanged: '⚡ Connector style switched to "{{mode}}"',
      sectionAddedSnapshot: 'Background section added',
      sectionDefaultLabel: 'Step {{count}}: Background Section',
      sectionCreated: '📁 New background section created',
      sectionLocked: '🔒 Section locked (position fixed)',
      sectionUnlocked: '🔓 Section unlocked (movable again)',
      nodesDeletedSnapshot: 'Nodes ({{names}}) deleted',
      nodesDeletedLabel: 'Nodes ({{names}})',
      nodesDeleted: '🗑️ Nodes ({{names}}) deleted (restore with Ctrl+Z)',
      edgesDeletedSnapshot: '{{count}} connection(s) deleted',
      edgesDeletedLabel: '{{count}} connection(s)',
      edgesDeleted: '✂️ {{count}} connection(s) deleted (restore with Ctrl+Z)',
      autoSorted: '📐 Workflow auto-arranged ({{mode}})',
      started: '🚀 Starting workflow "{{title}}"...',
      nodeStarted: '▶ Execution started: {{label}}',
      nodeCompleted: '✓ Completed: {{label}}',
      nodeError: '✗ Error at node {{nodeId}}: {{error}}',
      completedSuccess: '🎉 Workflow "{{title}}" finished successfully!',
      completedError: '❌ Workflow aborted with errors: {{error}}',
      stoppedByUser: 'Workflow stopped by user.',
      resetSnapshot: 'Workflow reset',
      resetDone: 'Workflow reset to default template (restore with Ctrl+Z)',
      importSnapshot: 'New workflow imported',
      imported: '📥 Workflow "{{name}}" loaded successfully ({{count}} nodes).',
      saved: '💾 Workflow "{{name}}" saved successfully!',
      fromChat: '⚡ Workflow "{{name}}" imported from chat!',
      opened: '📂 Workflow "{{name}}" opened!',
      newInitialized: '✨ New workflow initialized.',
      readCodeLabel: 'Read code ({{file}})',
      fileLoaded: '⚡ File "{{filePath}}" loaded into workflow "{{name}}"!',
      exported: '💾 Workflow exported as "{{filename}}" (n8n-compatible)',
      loadedFromModal: '✨ Workflow "{{name}}" successfully loaded into Studio!',
      edgeCreatedSnapshot: 'Connection line created',
      sectionToggleSnapshot: 'Section expanded/collapsed',
      sectionLockSnapshot: 'Section locked/unlocked',
      autoLayoutSnapshot: 'Auto-Layout: {{mode}}'
    },
    confirmReset: 'Do you want to reset the current workflow to the default template?',
    exportError: 'Export error: {{error}}'
  },
  storage: {
    defaultWorkflowName: 'My First Workflow',
    startTriggerLabel: 'Start Trigger',
    aiAssistantLabel: 'AI Assistant',
    aiAssistantPrompt: 'Summarize the following input concisely:\n\n{{input}}',
    sendToChatLabel: 'Result to Chat',
    defaultSender: 'Workflow Bot',
    defaultChatTemplate: '⚡ Workflow Result:\n\n{{input}}',
    untitledWorkflow: 'Untitled Workflow',
    newWorkflow: 'New Workflow'
  },
  runner: {
    abortedByUser: 'Workflow aborted by user.'
  },
  adapter: {
    invalidJson: 'Invalid JSON format: {{error}}',
    invalidObject: 'No valid workflow object provided.',
    importedName: 'Imported n8n Workflow',
    noNodesFound: 'No nodes were found in the provided JSON.',
    manualDesc: 'Manual start on click',
    webhookDesc: 'Webhook ({{method}})',
    scheduleDesc: 'Scheduled trigger',
    defaultPromptText: 'Analyze the input and generate the result.',
    defaultSystemPrompt: 'You are a helpful AI assistant.',
    logicDesc: 'Branching (True / False)',
    defaultJsComment: '// Return data for subsequent nodes',
    chatDefaultLabel: 'Message to Chat',
    defaultSender: 'Workflow Bot',
    importedNodeDesc: 'Imported n8n node ({{type}})',
    defaultExportName: 'Exported Mosaicoder Workflow'
  },
  executors: {
    defaultPromptTemplate: 'Summarize the following input: {{input}}',
    defaultSystemPrompt: 'You are an intelligent workflow assistant.',
    constraintsHeader: '[IMPORTANT RESTRICTIONS / NEGATIVE RULES - WHAT MUST NOT BE DONE]:',
    mockLlmText: '[Workflow Mock LLM] Generated response for input ({{model}}):\nEvaluation complete. (Note: Configure an API key in Settings for live AI).',
    simulatedTag: '{{model}} (Simulated)',
    demoFileContent: '[Demo content for {{filePath}}]\nProject folder is not open in workspace yet.',
    fileNotFound: 'File not found: {{filePath}}',
    codeNodeError: 'Error in JavaScript code node: {{error}}',
    workflowImageTitle: '🎨 Workflow Image',
    defaultSender: 'Workflow Bot',
    workflowStepDone: '[Workflow step completed]'
  }
};
