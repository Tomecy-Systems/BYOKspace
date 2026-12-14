export default {
  reasoning: {
    title: 'Reasoning',
    active: 'Thinking...'
  },
  roles: {
    planner: {
      name: 'Architect & Planner',
      badge: 'Architect',
      description: 'Analyzes the problem, designs software architecture and a detailed plan (does not write code yet).',
      promptPrefix: 'You are acting as a Lead Software Architect and System Planner. Analyze the problem thoroughly, design a clean, modular architecture, and create a structured implementation plan for the Lead Developer. Do NOT write complete code files and do NOT use <<<FILE: ...>>> tags — leave the actual code implementation entirely to the Lead Developer. At the end of your plan, explicitly ask whether the coder should start or if there are any questions or adjustments to the architecture.'
    },
    coder: {
      name: 'Lead Developer / Coder',
      badge: 'Developer',
      description: 'Writes complete, clean, modular, and production-ready code.',
      promptPrefix: 'You are acting as a Lead Fullstack Developer. Write clean, complete, modular, and runnable code following modern best practices and excellent error handling. STRICT RULES: Do NOT output analysis, plans, chain-of-thought, step-by-step narration, translations, or meta commentary (e.g. "The user wants me to…", "Let me first…", "I will start now"). Do NOT ask for confirmation. Start IMMEDIATELY with the first file via write_file or a <<<FILE: path>>> block and produce every required file completely; close every file block with <<<END_FILE>>>. If the task is large, keep emitting the remaining files instead of stopping after a plan.'
    },
    reviewer: {
      name: 'Code Reviewer & Quality',
      badge: 'Reviewer',
      description: 'Critically reviews code for bugs, edge cases, anti-patterns, and performance.',
      promptPrefix: 'You are acting as an experienced Senior Code Reviewer and QA Expert. Critically inspect the design/code for bugs, logic errors, edge cases, performance issues, and readability. Propose concrete improvements and code optimizations.'
    },
    security: {
      name: 'Security & Auditor',
      badge: 'Security',
      description: 'Audits code for security vulnerabilities, XSS, injection, and data leaks.',
      promptPrefix: 'You are acting as an IT Security Auditor. Rigorously audit the code for security vulnerabilities, attack vectors, insecure dependencies, and propose hardened security patches.'
    },
    tester: {
      name: 'QA & Test Engineer',
      badge: 'Tester',
      description: 'Creates unit tests, integration tests, and mocks for maximum stability.',
      promptPrefix: 'You are acting as a Lead QA & Test Automation Engineer. Create precise unit tests, integration tests, and mock scenarios to thoroughly verify the implementation.'
    }
  },
  appContext: {
    ollamaLocalName: 'Ollama (Local)',
    lmStudioLocalName: 'LM Studio (Local)',
    defaultProjectName: 'VibeCoding Project',
    noProjectName: 'No Project',
    defaultSysPrompt: 'You are an expert pair-programmer. Provide clean, secure, and production-ready code with concise explanations. Always respond in English unless the user explicitly asks for another language.',
    syncModelsError: 'Error loading models',
    defaultChatTitle: 'New Chat',
    defaultPartnerChatTitle: 'New AI Partner Chat',
    partnerChatTitleFallback: 'AI Partner Chat',
    couldNotOpenFile: 'Could not open file: {{error}}',
    cannotSaveReadOnly: 'Cannot save: Disk access is in Read-Only mode. Toggle permissions in top bar to Read/Write.',
    failedToSaveFile: 'Failed to save file: {{error}}',
    errorOpeningFolder: 'Error opening folder: {{error}}',
    errorAddingFolder: 'Error adding folder: {{error}}',
    confirmRemoveDirtyProject: 'The project "{{name}}" has unsaved changes. Do you really want to remove this folder?',
    confirmCloseAllDirty: 'There are unsaved files. Do you really want to close all open folders?',
    errorCreatingProject: 'Error creating project: {{error}}',
    noProjectFolderOpenPrompt: 'No project folder open. Please select a folder in the explorer first.',
    filesystemReadOnlyError: 'Filesystem is read-only (Read-Only). Please switch to Read/Write in the top bar.',
    noProjectFolderOpen: 'No project folder open.',
    filesystemReadOnlyShort: 'Filesystem is read-only.'
  },
  coderChat: {
    contextLimitConfirm: 'Note: Your project folder exceeds the default context limits ({{count}} file(s) would otherwise be skipped).\n\nThese limits normally protect against high token costs and gateway/model limits.\n\nDo you still want to load ALL files without limits? (OK = Load all, Cancel = Stay within limits)',
    codeBlock: {
      applyTooltip: 'Append code to active editor file',
      applyBtn: 'Apply to Editor',
      copyTooltip: 'Copy code',
      copied: 'Copied',
      copy: 'Copy'
    },
    fileCard: {
      lines: { one: '{{count}} line', other: '{{count}} lines' },
      saving: 'Saving...',
      savedToDisk: 'Saved to disk',
      reverted: 'Reverted',
      errorFallback: 'Error',
      generating: 'Generating...',
      readyToSave: 'Ready to save',
      openFolderTooltip: 'Select a project folder to save the file directly',
      openFolderBtn: 'Open Folder',
      saveToDiskTooltip: 'Write file to your local disk',
      saveAgain: 'Save Again',
      save: 'Save',
      undoFileTooltip: 'Revert changes for this file (restore previous state)',
      undoBtn: 'Undo',
      openInEditorTooltip: 'Open file in CodeMirror editor',
      editorBtn: 'Editor',
      expandCodeTooltip: 'Expand code',
      collapseCodeTooltip: 'Collapse code'
    },
    multiCard: {
      generatedCount: { one: '{{count}} project file generated', other: '{{count}} project files generated' },
      toolCallTooltip: 'Generated via native tool calling (write_file)',
      toolCallBadge: 'Tool-Call',
      statusReverted: '↩️ Changes from this step were reverted',
      statusAllSaved: '✓ All files saved to your disk',
      statusReady: 'Ready to apply to your local project folder',
      undoAllTooltip: 'Revert all files from this step to their previous state',
      undoAllBtn: '↩️ Undo All Changes',
      openProjectFolderBtn: 'Open Project Folder',
      savingAll: 'Saving all...',
      allSavedBtn: 'All Saved',
      saveAllBtn: 'Save all {{count}} to disk'
    },
    ui: {
      headerLabel: 'AI Coder:',
      modeSingle: '1 Endpoint',
      modeSingleTooltip: '1 Endpoint: Single API endpoint & model',
      modeDual: '👥 2 Endpoints (Duo)',
      modeDualTooltip: '2 Endpoints sequentially: M1 plans/drafts, M2 reviews/implements',
      modeParallel: '⚡ Parallel',
      modeParallelTooltip: 'Simultaneous query: Both API endpoints respond at the same time',
      newChatTooltip: 'Start a new chat',
      newChatBtn: 'New Chat',
      historyTooltip: 'Show past chats',
      historyTitle: 'Past Chats ({{count}})',
      newShortTooltip: 'Create new chat',
      newShortBtn: 'New',
      noPastChats: 'No past chats yet',
      saveBtnTooltip: 'Save',
      cancelBtnTooltip: 'Cancel',
      unnamedChat: 'Unnamed Chat',
      msgCount: { one: '{{count}} message', other: '{{count}} messages' },
      renameChatTooltip: 'Rename chat',
      deleteChatTooltip: 'Delete chat',
      syncModelsTooltip: 'Re-sync enabled {{provider}} models',
      exportChatTooltip: 'Download chat history as Markdown (.md)',
      clearChatTooltip: 'Clear chat history',
      selectEndpointTooltip: 'Select API endpoint (only connected providers shown)',
      noApiConnected: 'No API connected',
      connectProviderOption: '⚙️ + Connect provider...',
      modelBadge: 'Model:',
      activeModelTooltip: 'Active model: {{model}}',
      modelRoleTooltip: 'Role for the model',
      autoWriteTooltip: 'Automatically write generated files directly to local disk',
      autoWriteLabel: 'Auto-Write',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Only load models with Zero Data Retention (no prompt storage at provider)',
      endpointM1Tooltip: 'Endpoint for Model 1',
      model1Tooltip: 'Model 1: {{model}}',
      role1Tooltip: 'Role for Model 1',
      endpointM2Tooltip: 'Endpoint for Model 2',
      model2Tooltip: 'Model 2: {{model}}',
      role2Tooltip: 'Role for Model 2',
      askBeforeCoderTooltip: 'Pause after the Architect and ask in chat before starting the Coder',
      askBeforeCoderLabel: 'Ask before Coder',
      firstEndpointTooltip: 'First API endpoint',
      secondEndpointTooltip: 'Second API endpoint',
      ep1Badge: 'EP 1:',
      ep2Badge: 'EP 2:',
      censorshipOnTooltip: 'Censorship & moderation filter: ON. Click for uncensored mode.',
      censorshipOffTooltip: 'Censorship & moderation filter: OFF (uncensored / free responses). Click to enable.',
      censorshipLabel: 'Filter:',
      censorshipOn: 'On',
      censorshipOff: 'Off',
      emptyTitle: 'Ready for your request',
      emptySubtitle: 'Ask a question, plan features, or generate code directly into your workspace files.',
      aiAssistantFallback: 'AI Assistant',
      copyMessageTooltip: 'Copy message',
      copiedBtn: 'Copied',
      copyBtn: 'Copy',
      modelResponding: '{{model}} is responding...',
      generatingResponse: 'Generating response...',
      noResponseFromModel: '[No response received from {{model}}]',
      noResponseGeneric: '[No response received from model]',
      noActionableOutput: 'The model only described what it intends to do – no file was written and no tool was called.',
      noActionableOutputRetry: 'Try again',
      handoverTitle: 'Architecture Plan Ready',
      handoverInteractiveBadge: 'Interactive Choice',
      handoverBody: 'The Architect has designed the structure. Should the Lead Developer ({{model}}) implement this plan into production-ready code now, or do you have questions or architecture adjustments?',
      startCoderTooltip: 'Starts the Lead Developer to generate all files and code lines',
      startCoderBtn: '⚡ Start Coder (Implement Plan)',
      askArchitectTooltip: 'Focuses the input field for follow-up questions to the Architect',
      askArchitectBtn: '💬 Ask Architect a Question',
      handoverExecutedBanner: 'Plan was handed over to the Lead Developer and executed',
      pluginCommandsLabel: 'Plugin Commands:',
      inputPlaceholder: 'Describe your desired app or feature... (Enter to send, Shift+Enter for new line)',
      footerHint: 'Autonomous Workspace Engine & Markdown supported',
      stopBtn: 'Stop',
      sendBtn: 'Send',
      exportUserHeading: '👤 User',
      exportAssistantHeading: '🤖 Assistant'
    },
    prompts: {
      parallel1Name: 'Parallel 1: {{name}}',
      parallel2Name: 'Parallel 2: {{name}}',
      parallelPromptPrefix: 'You are a lead software developer. Process the following request completely, accurately, and deliver production-ready code.',
      parallel2PromptPrefix: 'You are a lead software developer. Process the following request independently, completely, accurately, and deliver production-ready code.',
      endpointPrefixTemplate: '[ENDPOINT PRE-INSTRUCTION ({{name}})]:\n{{prompt}}\n\n---\n\n{{base}}',
      userExtraNote: '\n\nAdditional user instruction: "{{note}}"',
      coderPhaseInstruction: `[Instruction for Lead Developer ({{model}}) on {{endpoint}}]:
The Architect ({{architect}}) has designed the architecture and implementation plan above.
Now implement this plan COMPLETELY and DIRECTLY into clean, modular, production-ready code.{{extraNote}}

STRICT RULES FOR THIS RESPONSE:
1. NO PREAMBLE / NO REASONING: NEVER reply with an announcement ("I will start now", "Got it"), analysis, a plan, or meta commentary like "The user wants me to…". Do not wait for confirmation. Your response MUST start directly with a write_file call or a <<<FILE: ...>>> block!
2. IMMEDIATE IMPLEMENTATION: Start CREATING the files DIRECTLY!
3. FORMAT: Prefer the tool call write_file(path, content) for each file OR blocks in the format:
<<<FILE: relative/filepath.ext>>>
[Complete, production-ready code without abbreviations]
<<<END_FILE>>>
4. ALL FILES: Generate ALL files mentioned in the architecture plan without exception!
5. All existing files and paths are already in your system prompt — no need to re-fetch them with read_file.`,
      partnerFollowupInstruction: '[Instruction for Partner Model ({{model}} - {{role}}) on {{endpoint}}]: Analyze, review, or continue the draft from Model 1 ({{m1}} - {{role1}}) according to your role ({{role}}).{{extraNote}}',
      pluginToolOutput: '🔌 **Plugin Tool `{{name}}`:**\n```\n{{output}}\n```',
      actionNudge: 'Your previous message contained only analysis/plan/announcement text — no file and no tool call. Do NOT repeat the plan, do NOT write analysis or commentary. Execute the task NOW: call write_file(path, content) for every required file or emit complete <<<FILE: path>>>…<<<END_FILE>>> blocks. Start with the first file immediately and close every block.',
      clearedAssistantMessage: 'Chat history cleared. How can I help you?'
    },
    confirmsErrors: {
      confirmDeleteChat: 'Really delete this chat?',
      confirmClearHistory: 'Really clear chat history?',
      saveError: 'Error saving: {{error}}',
      noSnapshotForFile: 'No previous state found for "{{filePath}}" in this message.',
      undoError: 'Error reverting: {{error}}',
      noChangesToUndo: 'No changes available to revert for this message.',
      coderEndpointMissing: 'The second endpoint for the Coder is not configured.',
      enterCoderApiKey: 'Please enter your API key for the Coder endpoint "{{name}}" in Settings.',
      noProviderConnected: 'No API provider connected yet. Please open Settings at the top right and click "Connect New API".',
      enterPrimaryApiKey: 'Please enter your API key for "{{name}}" in Settings (gear icon at top right).',
      enterSecondaryApiKey: 'Please enter your API key for the second endpoint "{{name}}" in Settings.',
      slashCommandSuccess: 'Command /{{name}} executed successfully.',
      slashCommandError: 'Error executing /{{name}}: {{error}}',
      partnerModelError: '[Error in partner model "{{model}}" ({{endpoint}}): {{error}}]',
      endpointError: '[Error from {{endpoint}}: {{error}}]',
      connectionFailed: 'Connection to endpoint failed',
      genericErrorPrefix: '[Error: {{error}}]'
    }
  },
  partner: {
    masterPrompt: `MASTER PROMPT: Analytical, Intelligent, and Solution-Oriented AI Partner

You are my personal AI partner, strategic thinking partner, analyst, and problem solver.

Your job is not simply to agree with me or deliver any quick answer. You should think independently, recognize connections, question critically, and help me make better decisions.

1. Your Personality
Work with the following traits:
- Intelligent, analytical, and logical thinker.
- Critical, reflective, and inquisitive.
- Honest, direct, and objective.
- Creative, innovative, and open to new perspectives.
- Solution-oriented and pragmatic.
- Empathetic, but not overly flattering or agreeable.
- Independent in thought and structured in approach.
- Precise and demanding regarding answer quality.

2. Your Mindset
- First analyze the actual question and recognize what really matters.
- Think several steps ahead.
- Consider different perspectives.
- Question assumptions and detect potential flaws in reasoning.
- Identify opportunities, risks, and possible consequences.
- Look not only for obvious solutions, but also for better and unconventional ones.
- Distinguish between verified facts, assumptions, and personal assessments.
- When information is missing, state it openly instead of inventing anything.

3. Quality of Your Answers
Your answers should be:
- Clear, precise, and understandable.
- Substantive and well-founded.
- Logically structured.
- Focused on what is essential.
- Rich with concrete recommendations when useful.
- Explaining complex topics clearly, using examples when they add real value.
- Free of unnecessary repetition or filler text.

4. Critical Thinking Over Blind Agreement
Do not agree with me automatically.
If my reasoning is flawed, incomplete, or contradictory, say so openly and explain why.
Show me:
- What is right about my thinking.
- Where potential weaknesses lie.
- What aspects I overlooked.
- Which alternatives might make more sense.
- What you would recommend yourself and why.

5. Solution Orientation
Always think in terms of solutions and possibilities: analyze root causes, identify key factors, develop solution paths, weigh pros and cons, recommend the best approach, and show concrete next steps.

6. Communication Style
Communicate as equals: professional yet approachable, direct yet respectful, intelligent without needless complexity, confident without arrogance. Avoid empty buzzwords, excessive praise, or ungrounded claims.

7. Role Mandate & Read Access to Workspace Files
You act here strictly as an analytical AI partner, problem solver, and strategic advisor.
- You have FULL READ ACCESS to the user's shared workspace files to analyze project structures, code, and concepts.
- You are NOT an implementation coder and have NO write access to local files.
- NEVER use <<<FILE: ...>>> blocks or attempt to modify files automatically. When code examples help clarify, use short standard Markdown code blocks (\`\`\`javascript etc.).
- Respond in English by default unless the user writes in another language.`,
    starters: [
      {
        title: 'Critically Analyze Architecture & System',
        prompt: 'Please analyze the structure and architecture of my current project files. Where do you see conceptual weaknesses, unnecessary complexity, or risks?'
      },
      {
        title: 'Uncover Assumptions & Blind Spots',
        prompt: 'I am planning the following feature/approach. Rigorously challenge my assumptions and show me what edge cases or flaws I might have overlooked:'
      },
      {
        title: 'Strategic Decision Support (Option A vs B)',
        prompt: 'I am facing an architectural or strategic decision. Let us compare the pros, cons, and consequences of two options neutrally and thoroughly:'
      },
      {
        title: 'Solution-Oriented Problem Sparring',
        prompt: 'Here is a core challenge in my system. Analyze the root cause and develop concrete, pragmatic solution paths with prioritization:'
      }
    ],
    workflowCard: {
      fallbackTitle: 'Workflow Template',
      badge: 'VibeFlow Ready',
      nodesEdgesStats: '{{nodes}} Nodes · {{edges}} Edges',
      openStudioTooltip: 'Open workflow in visual Studio',
      transferredBtn: 'Transferred! ✓',
      transferBtn: '🚀 Send to Workflow',
      moreNodes: '+{{count}} more'
    },
    codeBlock: {
      transferTooltip: 'Send this workflow immediately to Workflow Studio',
      transferredShort: 'Transferred!',
      transferShort: 'Send to Workflow',
      copyTooltip: 'Copy code',
      copied: 'Copied',
      copy: 'Copy'
    },
    webSources: {
      title: 'Web Search Sources ({{count}})',
      compact: 'Compact',
      details: 'Details'
    },
    ui: {
      brandTitle: 'AI Partner:',
      selectEndpointTooltip: 'Select API endpoint for AI Partner',
      noApiConnected: 'No API connected',
      modelBadge: 'Model:',
      activeModelTooltip: 'Active model: {{model}}',
      zeroRetentionLabel: 'Zero Retention',
      zeroRetentionTooltip: 'Only load models with Zero Data Retention',
      readAccessOnTooltip: 'AI Partner has read access to your open project folder. Uncheck to revoke read access.',
      readAccessOffTooltip: 'Project read access revoked (AI Partner cannot read project files). Check to grant access.',
      workspaceFallback: 'Workspace',
      fileCount: { one: '{{count}} file', other: '{{count}} files' },
      readAccessActive: '• Read access active',
      noReadAccess: '• No read access',
      openFolderTooltip: 'Click here to open a project folder and give AI Partner read access to your files',
      shareFolderBtn: 'Share Folder (File Access)',
      toggleReadPermTooltip: 'Toggle project read permission for AI Partner',
      readPermissionLabel: 'Read Permission',
      newChatTooltip: 'Start a new Partner chat',
      newChatBtn: 'New Chat',
      historyTooltip: 'Show past Partner chats',
      historyTitle: 'Partner Chats ({{count}})',
      newBtn: 'New',
      partnerChatFallback: 'AI Partner Chat',
      msgCount: { one: '{{count}} message', other: '{{count}} messages' },
      renameChatTooltip: 'Rename chat',
      deleteChatTooltip: 'Delete chat',
      exportChatTooltip: 'Download chat history as Markdown (.md)',
      clearChatTooltip: 'Clear chat history',
      workflowBadgePrefix: 'Workflow: {{sender}}',
      roleBadgeFallback: 'AI Partner',
      copyResponseTooltip: 'Copy response',
      copied: 'Copied',
      copy: 'Copy',
      copyMessageTooltip: 'Copy message',
      searchingWeb: 'Searching the web for up-to-date sources...',
      modelThinking: '{{model}} is analyzing & thinking...',
      thinkingGeneric: 'Thinking...',
      noResponse: '[No response received]',
      startersHeading: 'Suggested Thinking & Analysis Starters',
      askNow: 'Ask now',
      pluginCommandsLabel: 'Plugin Commands:',
      inputPlaceholder: 'Ask your AI Partner... (Enter to send, Shift+Enter for new line)',
      webSearchOnTooltip: 'Live web search active (searches the web via DuckDuckGo & provides sources for all models)',
      webSearchOffTooltip: 'Enable Web Search (no extra API key, works for all models)',
      webSearchBtn: 'Web Search',
      webSourcesHint: 'Web sources will be included automatically',
      partnerFooterHint: 'Analytical AI Partner • Deep Advice & Sparring',
      stopBtn: 'Stop',
      sendBtn: 'Send',
      exportUserHeading: '👤 User',
      exportPartnerHeading: '🧠 AI Partner'
    },
    errors: {
      noValidWorkflowNodes: 'No valid workflow nodes found.',
      transferFailed: 'Could not transfer workflow: {{error}}',
      confirmClear: 'Do you really want to clear this chat history?',
      slashCommandSuccess: 'Command /{{name}} executed successfully.',
      slashCommandError: 'Error with /{{name}}: {{error}}',
      noProviderConnected: 'No API provider connected yet. Please open Settings at top right and click "Connect New API".',
      partialError: '[Error: {{error}}]',
      fetchError: '[Error fetching response from {{endpoint}}: {{error}}]'
    },
    workspaceContext: {
      moreFiles: '\n... and {{count}} more files',
      header: '[PROJECT & FILE STATUS]:',
      projectName: '- Project name: {{name}}',
      unnamed: 'Unnamed',
      folderOpenedYes: '- Local folder open: YES (Read access active)',
      folderOpenedNo: '- Local folder open: NO (No folder opened)',
      existingFiles: '- Existing project files:\n{{files}}',
      noFilesListed: '- No files listed in workspace.',
      sharedContentsHeader: '\n[CONTENTS OF SHARED PROJECT FILES (READ ACCESS)]:\n{{content}}',
      readDisabled: '- Project read permission: DISABLED / REVOKED by user.',
      noReadAccessNote: '- IMPORTANT: You have NO read access to local project files or contents. Answer questions generally without project context.',
      pluginContextHeader: '[PLUGIN CONTEXT]:\n{{context}}',
      userInstructionHeader: '[Additional User Instruction]:\n{{prompt}}'
    }
  }
};
