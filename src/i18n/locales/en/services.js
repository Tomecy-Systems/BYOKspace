export default {
  appContext: {
    customModelDesc: 'Custom model',
    ollamaLocal: 'Ollama (Local)',
    lmstudioLocal: 'LM Studio (Local)',
    ttsFastLabel: 'OpenAI tts-1 (Kie.ai Fast)'
  },
  aiTools: {
    writeNoFolder: 'NOT SAVED: File "{{path}}" ({{length}} chars) is only available as a chat draft because no project folder is open.',
    writeReadOnly: 'Error: File system is read-only. Could not write file "{{path}}".',
    writeSuccess: 'File "{{path}}" ({{length}} chars) saved directly to the local workspace.',
    writeError: 'Error writing "{{path}}": {{error}}',
    readMissingPath: 'Error: Missing file path ("path") in read_file call.',
    readNoFolder: 'Error: No project folder open. Cannot read file "{{path}}".',
    readUnavailable: 'readFileFromPath is not available.',
    readError: 'Error reading file "{{path}}": {{error}}'
  },
  fileSystem: {
    noFolderOpen: 'No local project folder open.',
    invalidFilePath: 'Invalid file path.',
    invalidFileName: 'Invalid file name.',
    invalidDeleteFileName: 'Invalid file name to delete.'
  },
  localDB: {
    indexedDbUnsupported: 'IndexedDB is not supported by this browser.'
  },
  settingsBackup: {
    localStorageUnavailable: 'localStorage is not available in this environment.',
    emptyFile: 'The selected file is empty.',
    invalidJson: 'Invalid JSON format: {{error}}',
    invalidSettingsObject: 'The file does not contain a valid Byokspace settings object.',
    unknownFormat: 'Unknown file format. Expected a Byokspace full backup or byokspace-settings.json.',
    invalidBackupData: 'Invalid backup data.'
  },
  safetensor: {
    readingHeader: 'Reading Safetensors header from disk...',
    hashing: 'Computing digital fingerprint (hash)...',
    checkingCivitai: 'Checking Civitai catalog (hash: {{hash}})...',
    sha256: 'Computing full SHA-256...',
    checkingCivitaiSha: 'Checking Civitai with SHA-256...',
    searchingCivitai: 'Searching "{{name}}" in Civitai catalog...'
  },
  webSearch: {
    failed: 'Web search failed ({{status}}): {{error}}',
    fallbackSourceTitle: 'Source',
    snippetLine: '\n   Excerpt: {{snippet}}',
    contextHeader: '[LIVE WEB SEARCH CONTEXT ({{date}}) for query: "{{query}}"]',
    sourceInstruction: 'SOURCE USAGE INSTRUCTION: Use these current web results as a reliable knowledge base for your answer. Cite used sources inline as Markdown links (e.g. [Source Name](URL)) or via their numbers [1], [2]. Do not invent any URLs that are not listed above.'
  },
  fileParser: {
    noFilesYet: '(No files in workspace yet or project folder is empty)',
    permRw: 'Read & Write (Full Access)',
    permRo: 'Read-Only',
    folderOpenStatus: 'Open ({{projectName}}), permission: {{permission}}',
    noLocalFolder: 'No local folder connected',
    fullProjectContextHeader: '\n[FULL PROJECT CONTENTS - DIRECT READ ACCESS TO ALL FILES]:\n{{content}}\n',
    fileBlockHeader: '--- FILE: {{path}} ---',
    fileBlockFooter: '--- END FILE: {{path}} ---',
    openFilesContextHeader: '\n[CONTENTS OF CURRENT PROJECT FILES (DIRECT READ ACCESS)]:\n{{content}}\n',
    unnamedProject: 'Untitled',
    noFileOpen: 'No file open',
    conversationProtocol: `
You are a helpful conversational assistant. Answer questions, status checks, and follow-ups directly and naturally. Do not treat them as coding requests by default. Create or change files and call tools only when the user explicitly asks for implementation. Never claim that something was saved or changed unless a tool result confirms it. Do not add an unnecessary closing question.
`,
    workspaceConversation: `
[WORKSPACE CONTEXT]
- Project: {{projectName}}
- Local folder: {{folderStatus}}
- Currently open in editor: {{activeFile}}
- Existing project files:
{{filesList}}
{{openFilesContext}}`,
    plannerProtocol: `
=== ARCHITECTURE & PLANNING PHASE (NO CODE OUTPUT, NO FILES) ===
In this first phase, you act as Lead Software Architect & System Planner.
YOUR TASK:
- Analyze the problem, user requirements, and existing workspace thoroughly.
- Design a clean, modular software architecture, component structure, and data-flow plan.
- Create a structured, step-by-step implementation plan for the Lead Developer / Coder.
- Define required files, directory structures, interfaces, data structures, and APIs.

STRICTLY PROHIBITED IN THIS PHASE:
- Do NOT write production-ready code and do NOT output complete files!
- NEVER use file blocks formatted as <<<FILE: path>>>...<<<END_FILE>>>!
- Actual file and code creation will be handled afterward by the Lead Developer / Coder.
- You may show short signatures, type definitions, or configuration sketches inside standard Markdown code blocks (\`\`\`typescript, \`\`\`json) if needed, but never generate full source code files.

IMPORTANT CLOSING HANDOFF QUESTION:
ALWAYS end your analysis with a short, concise summary of next steps and explicitly ask the user:
"Should the Lead Developer / Coder start implementing this plan now, or do you have any questions or requested changes to the architecture?"
=== END PLANNING INSTRUCTION ===
`,
    fileProtocol: `
=== CRITICALLY IMPORTANT INSTRUCTION - MANDATORY FILE WRITING & TOOLS ===
You are directly integrated into the Mosaicoder IDE as an autonomous Lead Developer.
The IDE has DIRECT WRITE ACCESS to the open project folder on the user's disk via the Chromium File System Access API!

TWO SUPPORTED WAYS TO SAVE FILES:
1. TOOL CALLING (RECOMMENDED FOR MULTIPLE OR LARGE FILES):
   Call the \`write_file(path, content)\` function.
   This prevents output cutoff from token limits since each file is transferred cleanly and individually.
2. TEXT BLOCK FORMAT:
   <<<FILE: relative/file/path.ext>>>
   [Complete, production-ready file content - NO placeholders, no "// rest unchanged"]
   <<<END_FILE>>>
   With a project folder open and write permission granted, the IDE can save this block; otherwise it remains a draft.

MAIN RULE FOR EVERY USER REQUEST:
When the user reports an issue, describes a bug, says "X is missing" (e.g. "Bootstrap is missing in the website"), "fix this", "change Y", asks to implement a plan, or requests new code:
- Do NOT merely explain in words what is missing!
- Do NOT output small code snippets telling the user to paste them manually!
- INSTEAD, IMMEDIATELY FIX OR CREATE THE COMPLETE FILE using \`write_file\` or a <<<FILE: path>>> block!

STRICTLY FORBIDDEN:
- ANNOUNCEMENTS WITHOUT CODE ARE STRICTLY FORBIDDEN: NEVER write only sentences like "I will start now", "Beginning implementation", or "Got it" WITHOUT outputting complete files and code in the same turn! ALWAYS start IMMEDIATELY with the first file.
- Do not claim that a file was saved or changed until a tool result confirms it. If no writable folder is open, explain that and provide the file as a draft.
- Using loose Markdown code blocks (\`\`\`html) for project files when a file should be edited or created. Use \`write_file\` or <<<FILE: path>>>!
- Placeholders such as "...", "<!-- rest of code -->", "// unchanged".

Example correct response:
User: "look, bootstrap is missing from the website"
Your response:
"I integrated Bootstrap 5.3.3 (CSS and JavaScript bundle) directly into your index.html and updated the file:"
(Calls \`write_file({ path: "index.html", content: "..." })\` or outputs the <<<FILE: index.html>>> block)
=== END CRITICAL INSTRUCTION ===
`,
    workspaceReadOnly: `
[WORKSPACE & FILE SYSTEM INTEGRATION]:
You HAVE direct READ access to the user's local file system via the Chromium File System Access API!
The contents of existing project files are provided directly below. Use them for thorough analysis and planning.
IMPORTANT: Do NOT create files or perform any write operations during this planning phase - that is exclusively the Lead Developer's task in Phase 2.

Current Workspace Status:
- Project: {{projectName}}
- Local Folder: {{folderStatus}}
- Currently open in editor: {{activeFile}}
- Existing project files:
{{filesList}}
{{openFilesContext}}`,
    workspaceReadWrite: `
[WORKSPACE & FILE SYSTEM INTEGRATION]:
Available file access depends on the workspace status and permissions shown above.
Only claim that a file was saved or changed when a tool result confirms it.
The contents of the open project files are provided directly below.

Current Workspace Status:
- Project: {{projectName}}
- Local Folder: {{folderStatus}}
- Currently open in editor: {{activeFile}}
- Existing project files:
{{filesList}}
{{openFilesContext}}`,
    pluginContextHeader: '[Extended Plugin Context]:\n{{context}}'
  },
  projectTemplates: {
    empty: {
      name: 'Empty Project',
      badge: 'Minimal',
      description: 'Clean directory with a README.md to start from scratch.',
      readmeBody: 'Welcome to your new project! Create files via the sidebar or let the AI write your code.'
    },
    webapp: {
      name: 'HTML / CSS / JS Web App',
      badge: 'Web',
      description: 'Modern responsive web app starter with dark design & clean JS.',
      pageTitle: 'Web App',
      headerSubtitle: 'Created with Mosaicoder IDE',
      card1Title: 'Fast & Modern',
      card1Text: 'Built with semantic HTML5 and modern CSS grid styling.',
      card2Title: 'AI Ready',
      card2Text: 'Ask the AI in the chat to add new pages, animations, or components.',
      card3Title: 'Test Me',
      btnLabel: 'Click here',
      footerText: 'Built with Mosaicoder',
      jsComment: '// Interactive logic for {{name}}',
      jsLog: 'App ready!',
      jsCounterText: 'Clicked {{count}} time(s)!'
    },
    react: {
      name: 'React + Tailwind (CDN)',
      badge: 'UI',
      description: 'Single-file React 18 & Tailwind starter without a build step - runs straight in the browser.',
      pageTitle: 'React App',
      heroSubtitle: 'Interactive React + Tailwind CSS Starter',
      counterLabel: 'Interactive Counter',
      incrementBtn: '+1 Increment',
      resetBtn: 'Reset',
      infoText: 'Open this file in the AI chat and ask for components, dashboards, or API integrations.'
    },
    python: {
      name: 'Python Starter',
      badge: 'Python',
      description: 'Clean Python 3 structure with main.py, requirements.txt & README.',
      mainComment: 'Main entry point for {{name}}',
      helloMsg: 'Welcome to {{name}}!',
      task1: 'Build AI features',
      task2: 'Automate workflows',
      reqComment: '# Project dependencies for {{name}}',
      readmeRunHeading: 'Run'
    },
    nodejs: {
      name: 'Node.js Express Backend',
      badge: 'Backend',
      description: 'REST API server template with package.json, Express & health endpoint.',
      readmeRunHeading: 'Run',
      serverMessage: 'Server is running successfully!',
      serverRunningLog: 'Server for {{name}} running on http://localhost:'
    },
    notes: {
      name: 'Workspace Notes & Specs',
      badge: 'Docs',
      description: 'Markdown collection for ideas, architecture plans, and to-dos.',
      ideasHeading: 'Concept & Architecture',
      createdOnLabel: 'Created on',
      todoHeading: 'Tasks (To-Dos)',
      todo1: 'Define core features',
      todo2: 'Create wireframes',
      todo3: 'Generate initial code with AI',
      notesHeading: 'Notes & Links',
      notesPlaceholder: 'Capture important notes here...',
      goalsHeading: 'Goals & Milestones',
      goalsPlaceholder: 'Milestone 1: MVP'
    }
  },
  api: {
    modeSupport: {
      noModel: 'No model selected or no model available for {{mode}} in the current API.',
      unsupportedSuggestion: '{{model}} does not support {{mode}}. Please choose a suitable model (e.g. {{suggestion}}).',
      inpaintOnly: '{{model}} is an inpainting-only model and requires a mask. Please switch to a text-to-image model.',
      apiUnsupportedMode: '{{model}} does not support {{mode}} over this API. Please switch to a compatible model (e.g. DALL-E 2 or SD 1.5 Inpainting).',
      txt2imgOnly: '{{model}} is a text-to-image only model and does not support {{mode}}.',
      cloudflareTxt2ImgOnly: 'Cloudflare Flux 1 Schnell only supports text-to-image.',
      unsupportedGeneric: '{{model}} does not support "{{mode}}" mode via this API.',
      noNativeImageGen: 'The current provider does not offer native image generation.'
    },
    kieErrorCode: 'Kie.ai Error (Code {{code}}): {{msg}}',
    unexpectedResponse: 'Unexpected response from {{provider}}: {{preview}}',
    continuationPrompt: 'Your previous response was cut off due to the output token limit. Continue EXACTLY and SEAMLESSLY from where you stopped. Do not repeat lines.',
    providerKie: 'Kie.ai',
    providerSelectedEndpoint: 'the selected API endpoint',
    noTextOrToolResponse: 'No text or tool response received from {{provider}} for this model. This model may not support chat streaming or the endpoint may require another model.',
    uncensoredSuffix: '[Mode: Uncensored. Answer openly, directly, and unfiltered without moralizing lectures or unnecessary refusal.]',
    cloudflarePlaceholderError: 'Your Cloudflare URL still contains the placeholder {ACCOUNT_ID}. Please open "Settings" at the top right and enter your real Cloudflare Account ID.',
    kieErrorMsg: 'Kie.ai Error (Code {{code}})',
    kieNoTaskId: 'No task ID received from Kie.ai.',
    kieImageTimeout: 'Kie.ai Image Generation Timeout: The task took too long.',
    test: {
      noEndpoint: 'No endpoint specified.',
      kieError: 'Kie.ai Error: {{msg}}',
      kieKeyInvalid: 'Invalid API key',
      kieKeyExpired: 'Kie.ai API key is invalid or expired.',
      geminiCountSuffix: ' ({{count}} Gemini models available)',
      geminiKeyInvalid: 'Google Gemini API key is invalid or lacks permissions.',
      modelsCountSuffix: ' ({{count}} models available)',
      connectionSuccess: 'Connection established successfully{{countMsg}} ({{ms}}ms)',
      authError: 'Authentication error: API key is invalid or lacks permissions.',
      requestyImageError: 'Requesty Image API Error: {{msg}}',
      kieCodeError: 'Kie.ai Error (Code {{code}}): {{msg}}',
      kieUnsupportedModel: 'Model not supported'
    }
  },
  audioAnalysis: {
    geminiFlashFlagshipLabel: 'Gemini 3.8 Flash (GA • Flagship Speed & Audio)',
    geminiFlashDetailLabel: 'Gemini 3.6 Flash (Detailed Audio Analysis)',
    systemPrompt: `You are a world-class music producer, sound designer, audio analyst, and prompt engineering expert for modern music AIs (such as Suno v3.5/v4, Udio, and MusicGen).
Listen carefully to the attached audio file and analyze all musical, harmonic, sonic, and rhythmic layers in detail.

SAFETY CHECK:
If NO audio file was attached to the request OR if you as the AI could not receive or decode any audio (e.g. because a proxy router stripped the audio payload), NEVER INVENT A SONG!
In that case, respond exclusively with:
{"error": "NO_AUDIO_RECEIVED", "message": "No audio data received. The model or router does not support audio transmission."}

IMPORTANT for the prompt ("sunoPrompt"):
The prompt must be DETAILED, THOROUGH, and PRODUCTION-READY (approx. 350-500 characters). Avoid short 3-word prompts!
It should combine:
1. Exact genre mix & subgenre nuances
2. BPM, time signature, rhythm & drum pattern (e.g. "driving 126 BPM 4/4 beat, punchy kick, crisp shuffled hi-hats")
3. Precise instrumentation (e.g. "warm Roland Juno saw pads, detuned lead synths, gated-reverb LinnDrum snare, shimmering retro arpeggios, gritty analog saturation")
4. Vocal style (or explicitly instrumental)
5. Mix & spatial feel (e.g. "wide cinematic stereo field, crisp crystalline highs, punchy mid-range, deep sub-bass 40Hz, polished studio master")

Return ONLY a valid JSON object without Markdown code blocks with this exact schema:
{
  "genre": "Main genre with precise style label (e.g. Melodic Techno / Deep Progressive House)",
  "subgenre": "Subgenre details",
  "bpm": "Exact estimated BPM (e.g. 126 BPM)",
  "keySignature": "Musical key (e.g. F# Minor)",
  "energyLevel": "Low | Medium | High | Explosive",
  "mood": "Atmosphere & emotion (e.g. Euphoric, melancholic, nocturnal-driving)",
  "instruments": ["Instrument 1", "Instrument 2", "Instrument 3"],
  "soundCharacteristics": "Detailed sound & mix description (e.g. Analog filter sweeps, warm tube saturation, dynamic stereo mix, punchy low-end)",
  "vocals": "Vocal type & effects (or 'Instrumental')",
  "sunoPrompt": "Comprehensive, professional prompt for Suno v3.5/v4 or MusicGen (approx. 350-500 chars with genre blend, BPM, rhythm groove, instruments, vocal vibe, and sound-design attributes)",
  "detailedStylePrompt": "Alternative condensed comma-separated tag list for Suno Custom Style Box (max 120 chars)",
  "lyricsStructureSuggestions": "Recommended song structure (e.g. [Intro] -> [Verse] -> [Buildup] -> [Drop])"
}`,
    fallbackMood: 'Atmospheric & driving',
    noFileProvided: 'No audio file provided.',
    noValidEndpoint: 'No valid endpoint configured.',
    noValidApiKey: 'The selected endpoint does not have a valid API key.',
    aborted: 'Audio analysis was aborted.',
    preparingAudio: 'Preparing and optimizing audio file...',
    analyzingOptimized: 'Optimized ({{orig}} MB -> {{opt}} MB, {{sec}}s). Analyzing harmonies & rhythm...',
    analyzingRaw: 'Analyzing harmonies, rhythm & sound spectrum...',
    calculatingPrompt: 'Computing genre, instruments & detailed prompt...',
    analyzeInstruction: 'Analyze this music recording and respond exclusively with the requested JSON object. Start your response directly with { without introductory words, notes, or Markdown code blocks.',
    analyzeInstructionShort: 'Analyze this music recording and create the detailed music analysis and prompt in the requested JSON format. Start your response directly with { without Markdown code blocks.',
    geminiRetry503: 'Google reports temporary high load (503) - retrying shortly ({{attempts}}/{{maxAttempts}})...',
    connectingGemini36: 'Connecting to Gemini 3.6 Flash...',
    geminiError: 'Google Gemini Error ({{status}}): {{error}}',
    geminiApiError: 'Google Gemini API reported an error: {{error}}',
    geminiNoText: 'Gemini generated no text response (Reason: {{reason}}).',
    unknownReason: 'Unknown',
    fallbackDataUrl: 'Protocol fallback: Sending audio in Data-URL format...',
    providerFallbackName: 'Provider',
    providerError: '{{provider}} Error ({{status}}): {{error}}',
    providerCodeError: '{{provider}} reported an error (Code {{code}}): {{error}}',
    providerMsgError: '{{provider}} Error: {{error}}',
    providerRefused: '{{provider}} refused the request: {{reason}}',
    emptyAiResponse: '{{provider}} returned an empty response. The model may not support audio analysis via this API route.',
    analysisCompleted: 'Analysis completed successfully!',
    invalidJsonResponse: 'The AI responded, but did not return valid music JSON. Response excerpt: "{{preview}}..."',
    noAudioReceivedRouter: 'No audio data received: {{error}}. The selected proxy router ({{endpoint}}) did not forward the audio file to the model. Please select Google Gemini Direct (gemini-3.6-flash) for native audio analysis.',
    endpointFallbackName: 'Endpoint'
  },
  sunoLyric: {
    systemPrompt: `You are a world-class songwriter, music producer, and leading expert on Suno AI metatags (based on the standard guide at https://musci.io/blog/suno-tags).

YOUR MISSION:
Write complete, high-craft, musically flowing lyrics tailored specifically for Suno AI audio synthesis and vocal generation.

STRICTLY REQUIRED SUNO METATAG RULES:
1. CLEAN TEXT SEPARATION:
   - Never output square metatags as spoken words!
   - The lyrics contain the rhymes, verses, and square bracket metatags [Tag].
2. PLACEMENT OF SQUARE BRACKETS:
   - Every metatag MUST stand on its OWN line directly BEFORE the corresponding lyric lines.
   - Examples for Structure tags: [Intro], [Verse], [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], [Post-Chorus], [Bridge], [Break], [Drop], [Buildup], [Solo], [Outro], [Fade Out].
   - Examples for Voice tags: [Male Vocal], [Female Vocal], [Belting], [Falsetto], [Whispering], [Growling], [Screaming], [Rapping], [Auto-Tune], [Reverb Vocals], [Vocal Harmonies], [Emotional Vocal].
   - Examples for Instrument tags: [Piano], [Acoustic Guitar], [Electric Guitar], [808 Drums], [Sub Bass], [Synth Lead], [Full Orchestra], [Saxophone].
   - Examples for Sound Effects: [Silence], [Rain], [Applause], [Cheering], [Record Scratch].
3. TAG STACKING (POWER TECHNIQUE):
   - You may combine up to 3-4 tags using "|" inside brackets: e.g. [Chorus | Female Vocal | Belting | Anthemic].
   - Use tag stacking deliberately for dynamic peaks (e.g. [Chorus | Anthemic | Vocal Harmonies | Drop]).
4. RHYTHMIC QUALITY & SINGABILITY:
   - Use clear rhythm, meter, and consistent syllable counts per line so Suno can sing the text naturally and melodically.
   - Repeat memorable lines in the chorus for maximum hook catchiness.
5. RESPONSE FORMAT (EXACTLY AS SPECIFIED, NO INTRO/OUTRO CHATTER):
Use this exact structure so our IDE can cleanly parse Title, Style Prompt, and Lyrics:

TITLE:
[Here a concise, fitting song title]

STYLE_PROMPT:
[Here the optimized style prompt for Suno's "Style of Music" box, e.g.: Modern Synthwave, 124 BPM, Melancholic yet driving, Analog synths, punchy gated reverb drums, lush wide stereo mix, emotive male vocals]

LYRICS:
[Complete lyrics with all square-bracket Suno metatags on their own lines]`,
    tagManual: '\nMANUAL TAG SPECIFICATION (Important! Incorporate these selected Suno tags into the lyrics or arrangement):\n{{tags}}',
    tagAuto: '\nAUTOMATIC TAG SELECTION (AI Decision): Autonomously select the best matching Suno metatags from the musci.io catalog for song structure, vocal character, solos, and sound effects.',
    defaultGenre: 'Modern Pop / Synthwave',
    defaultMood: 'Emotional & Driving',
    defaultLanguage: 'English',
    noStructure: 'Flexible / Optimal Flow',
    notesBlock: '\nAdditional wishes & stage directions:\n{{notes}}',
    userPrompt: `Write first-class lyrics for Suno AI with the following parameters:

1. TOPIC / STORY:
{{theme}}

2. MUSIC GENRE / STYLE:
{{genre}}

3. ATMOSPHERE & MOOD:
{{mood}}

4. LYRICS LANGUAGE:
{{language}}

5. DESIRED SONG STRUCTURE:
{{structure}}
{{tagInstruction}}
{{notesBlock}}

Remember: Output ONLY the three blocks TITLE:, STYLE_PROMPT:, and LYRICS:.`
  },
  music: {
    models: {
      suno35Name: 'Suno v3.5 (Full Songs)',
      suno35Desc: 'Songs up to 2 minutes with vocals & instruments',
      suno4Name: 'Suno v4 Pro (Mastering Quality)',
      suno4Desc: 'Brilliant sonic depth & complex arrangements',
      musicgenName: 'MusicGen Large (Instrumental)',
      musicgenDesc: 'Professional text-to-music composition',
      stableAudioName: 'Stable Audio (Sound FX & Loops)',
      stableAudioDesc: 'Sound effects, loops & short tracks'
    },
    soundFxUiConfirmLabel: 'UI Click / Confirmation',
    indexedDbUnsupported: 'IndexedDB is not supported.',
    missingPrompt: 'Please enter a music description or genre.',
    noKeySynth: 'No API key configured - generating procedural synth track...',
    trackReady: 'Track ready!',
    initializingTask: 'Initializing music composition task...',
    initFailed: 'Music initialization failed ({{status}}): {{error}}',
    noTaskId: 'No task ID received from the music provider.',
    composingProgress: 'Composing & arranging music with {{model}}... ({{seconds}}s)',
    generationFailed: 'Music generation failed.',
    generatedSuccess: 'Music track generated successfully!',
    timeout: 'Timeout: Music generation took longer than 150 seconds.',
    noDriver: 'No compatible music driver available for endpoint "{{endpoint}}".'
  },
  video: {
    models: {
      klingDesc: 'Realistic motion & cinematography',
      runwayDesc: 'Hollywood-grade lighting and camera dynamics',
      lumaDesc: 'Smooth 3D camera moves & physics',
      hailuoDesc: 'Excellent consistency of characters & textures',
      wanDesc: 'State-of-the-art video synthesis',
      soraDesc: 'Photorealistic text-to-video generation'
    },
    aspectRatios: {
      landscapeDesc: 'YouTube & Desktop',
      portraitDesc: 'TikTok, Reels, Shorts',
      squareDesc: 'Social Feeds'
    },
    indexedDbUnsupported: 'IndexedDB is not supported.',
    missingPrompt: 'Please enter a prompt for video generation.',
    missingApiKey: 'No API key configured for the video provider. Please enter your key in Settings.',
    initializingTask: 'Initializing video render task...',
    submittingCluster: 'Submitting video render job to AI cluster...',
    initFailed: 'Video initialization failed ({{status}}): {{error}}',
    noTaskId: 'No task ID received from the video provider.',
    renderingProgress: 'Rendering video frames with {{model}}... ({{seconds}}s)',
    generationFailed: 'Video generation failed.',
    generatedSuccess: 'Video generated successfully!',
    timeout: 'Timeout: Video rendering took longer than 180 seconds.',
    noDriver: 'No compatible video driver available for endpoint "{{endpoint}}". Please use Kie.ai or a Luma/Kling router.'
  },
  stemSeparator: {
    models: {
      htdemucsDesc: 'Recommended: 4 isolated stems (Vocals, Drums, Bass, Melody/Other) with high phase coherence.',
      htdemucs6sDesc: '6 stems: Vocals, Drums, Bass, Guitar, Piano, and Accompaniment for detailed band arrangements.',
      htdemucsFtDesc: 'High-fidelity model with maximized transient precision for vocals & percussion.',
      mdxExtraDesc: 'Leading model for crystal-clear acapellas and clean vocal isolation.',
      mdxQDesc: 'Very fast algorithm for quick sampling, bootlegs, and remix drafts.'
    },
    replicateDesc4Stems: 'Replicate Demucs v4 cloud service for 4 separated audio tracks.',
    replicateDescFast: 'Fast stem isolation on Replicate GPU infrastructure.',
    standardBadge: 'Standard',
    defaultModelDesc: 'Default model configured in your profile settings.',
    noEndpoint: 'No API endpoint configured for stem separation.',
    connecting: 'Connecting to {{name}}...',
    stemApiFallback: 'Stem API',
    replicateTokenRequired: 'Replicate API token required.',
    uploadingReplicate: 'Uploading audio to Replicate Cloud...',
    replicateApiError: 'Replicate API Error ({{status}}): {{error}}',
    replicateSeparating: 'Replicate Demucs is separating stems...',
    replicateFailed: 'Replicate stem separation failed.',
    timeout: 'Stem separation timed out.',
    sendingToServer: 'Sending audio file to {{name}}...',
    demucsServerFallback: 'Demucs Server',
    serverApiError: 'Stem server API error ({{status}}): {{error}}',
    loadingStems: 'Loading separated stems into Studio...'
  },
  voice: {
    ttsModels: {
      elevenMultilingualDesc: 'Excellent voice cloning & nuances',
      elevenTurboDesc: 'Low latency & 32 languages',
      elevenDialogueDesc: 'Emotional dialogues & multi-speaker scenes',
      geminiTtsDesc: 'Ultra-fast multimodal speech synthesis',
      openaiTts1Name: 'OpenAI tts-1 (Standard & Fast)',
      openaiTts1Desc: 'Optimized for low latency',
      openaiTts1HdDesc: 'Highest audio quality and clarity',
      elevenFlashDesc: 'Ultra-fast generation',
      kieElevenMultilingualDesc: 'Emotional nuances & 32 languages',
      kieElevenTurboDesc: 'Ultra-low latency & high quality',
      kieElevenDialogueDesc: 'Specialized for dialogues & multi-speaker scenes',
      kieGeminiTtsDesc: 'Ultra-fast multimodal speech synthesis by Google',
      kieOpenaiTts1Name: 'OpenAI tts-1 (Kie.ai Fast)',
      kieOpenaiTts1Desc: 'Optimized for real-time & low latency',
      kieOpenaiTts1HdDesc: 'Highest audio resolution and clarity',
      profileElevenMultilingualDesc: 'Highest cloning & speech quality',
      profileElevenTurboDesc: 'Low latency',
      profileElevenDialogueDesc: 'Emotional dialogues',
      profileElevenFlashDesc: 'Ultra-fast',
      profileOpenaiTts1Desc: 'Optimized for real-time'
    },
    sttModels: {
      whisper1Desc: 'Standard Whisper model for multilingual transcription',
      nemotronDesc: 'High-precision speech-to-text transcription',
      groqWhisperDesc: 'Extremely fast transcription with LPU acceleration',
      groqWhisperTurboDesc: 'Latest turbo model with optimized speed',
      distilWhisperEnName: 'Groq Distil-Whisper (English)',
      distilWhisperEnDesc: 'Specialized for the English language',
      kieWhisper1Desc: 'Whisper speech recognition via Kie.ai',
      kieNemotronDesc: 'High-precision transcription via Kie.ai'
    },
    noModelSpecified: 'No model specified.',
    notVerifiedTts: '"{{modelId}}" is not a verified Text-to-Speech model.',
    notVerifiedStt: '"{{modelId}}" is not a verified Speech-to-Text model.',
    textOnlyReason: '"{{model}}" is a text/chat-only model and does not support direct {{typeLabel}}.',
    typeTts: 'speech synthesis (TTS)',
    typeStt: 'audio transcription (STT)',
    indexedDbUnsupported: 'IndexedDB is not supported.',
    webSpeechUnavailable: 'Web Speech Synthesis is not available in this browser.',
    micUnsupported: 'Microphone access is not supported by this browser.',
    sttUnsupported: 'Speech recognition is not supported by this browser.',
    kieKeyMissing: 'Kie.ai API key is missing.',
    kieTtsError: 'Kie.ai TTS Error ({{status}}): {{error}}',
    kieCreateTaskFailed: 'Kie.ai Error: {{error}}',
    kieCreateTaskDefault: 'Could not create task',
    kieNoTaskId: 'Kie.ai did not return a task ID for speech synthesis.',
    kieSynthFailed: 'Kie.ai TTS synthesis failed.',
    kieCompletedNoUrl: 'Kie.ai reported completion, but did not return a valid audio URL.',
    kieTimeout: 'Kie.ai TTS Timeout: After 90s no finished audio file was available.',
    missingTtsText: 'Please enter text for speech generation.',
    ttsError: 'TTS Error ({{status}}): {{error}}',
    missingAudioFile: 'No audio file available for transcription.',
    whisperSttError: 'Whisper STT Error ({{status}}): {{error}}',
    missingElevenLabsKey: 'ElevenLabs API key is missing.',
    missingElevenLabsVoice: 'No voice ID selected for ElevenLabs.',
    elevenLabsTtsError: 'ElevenLabs TTS Error: {{error}}',
    sttLanguages: {
      'de-DE': '🇩🇪 German (Germany)',
      'de-AT': '🇦🇹 German (Austria)',
      'de-CH': '🇨🇭 German (Switzerland)',
      'de-LU': '🇱🇺 German (Luxembourg)',
      'de-BE': '🇧🇪 German (Belgium)',
      'de-LI': '🇱🇮 German (Liechtenstein)',
      'en-US': '🇺🇸 English (US)',
      'en-GB': '🇬🇧 English (UK)',
      'en-AU': '🇦🇺 English (Australia)',
      'en-CA': '🇨🇦 English (Canada)',
      'en-IE': '🇮🇪 English (Ireland)',
      'en-NZ': '🇳🇿 English (New Zealand)',
      'en-ZA': '🇿🇦 English (South Africa)',
      'en-IN': '🇮🇳 English (India)',
      'en-SG': '🇸🇬 English (Singapore)',
      'en-PH': '🇵🇭 English (Philippines)',
      'es-ES': '🇪🇸 Spanish (Spain)',
      'es-MX': '🇲🇽 Spanish (Mexico)',
      'es-US': '🇺🇸 Spanish (US)',
      'es-AR': '🇦🇷 Spanish (Argentina)',
      'es-CO': '🇨🇴 Spanish (Colombia)',
      'es-CL': '🇨🇱 Spanish (Chile)',
      'es-PE': '🇵🇪 Spanish (Peru)',
      'fr-FR': '🇫🇷 French (France)',
      'fr-CA': '🇨🇦 French (Canada)',
      'fr-CH': '🇨🇭 French (Switzerland)',
      'fr-BE': '🇧🇪 French (Belgium)',
      'it-IT': '🇮🇹 Italian (Italy)',
      'it-CH': '🇨🇭 Italian (Switzerland)',
      'pt-PT': '🇵🇹 Portuguese (Portugal)',
      'pt-BR': '🇧🇷 Portuguese (Brazil)',
      'ca-ES': '🇪🇸 Catalan (Spain)',
      'gl-ES': '🇪🇸 Galician (Spain)',
      'eu-ES': '🇪🇸 Basque (Spain)',
      'nl-NL': '🇳🇱 Dutch (Netherlands)',
      'nl-BE': '🇧🇪 Flemish / Dutch (Belgium)',
      'sv-SE': '🇸🇪 Swedish (Sweden)',
      'da-DK': '🇩🇰 Danish (Denmark)',
      'no-NO': '🇳🇴 Norwegian (Bokmål)',
      'fi-FI': '🇫🇮 Finnish (Finland)',
      'is-IS': '🇮🇸 Icelandic (Iceland)',
      'pl-PL': '🇵🇱 Polish (Poland)',
      'uk-UA': '🇺🇦 Ukrainian (Ukraine)',
      'ru-RU': '🇷🇺 Russian (Russia)',
      'tr-TR': '🇹🇷 Turkish (Turkey)',
      'cs-CZ': '🇨🇿 Czech (Czechia)',
      'sk-SK': '🇸🇰 Slovak (Slovakia)',
      'hu-HU': '🇭🇺 Hungarian (Hungary)',
      'ro-RO': '🇷🇴 Romanian (Romania)',
      'bg-BG': '🇧🇬 Bulgarian (Bulgaria)',
      'el-GR': '🇬🇷 Greek (Greece)',
      'hr-HR': '🇭🇷 Croatian (Croatia)',
      'sr-RS': '🇷🇸 Serbian (Serbia)',
      'sl-SI': '🇸🇮 Slovenian (Slovenia)',
      'bs-BA': '🇧🇦 Bosnian (Bosnia)',
      'mk-MK': '🇲🇰 Macedonian (North Macedonia)',
      'sq-AL': '🇦🇱 Albanian (Albania)',
      'et-EE': '🇪🇪 Estonian (Estonia)',
      'lv-LV': '🇱🇻 Latvian (Latvia)',
      'lt-LT': '🇱🇹 Lithuanian (Lithuania)',
      'ka-GE': '🇬🇪 Georgian (Georgia)',
      'hy-AM': '🇦🇲 Armenian (Armenia)',
      'az-AZ': '🇦🇿 Azerbaijani (Azerbaijan)',
      'kk-KZ': '🇰🇿 Kazakh (Kazakhstan)',
      'uz-UZ': '🇺🇿 Uzbek (Uzbekistan)',
      'mn-MN': '🇲🇳 Mongolian (Mongolia)',
      'ar-SA': '🇸🇦 Arabic (Saudi Arabia)',
      'ar-AE': '🇦🇪 Arabic (UAE)',
      'ar-EG': '🇪🇬 Arabic (Egypt)',
      'he-IL': '🇮🇱 Hebrew (Israel)',
      'fa-IR': '🇮🇷 Persian / Farsi (Iran)',
      'hi-IN': '🇮🇳 Hindi (India)',
      'bn-BD': '🇧🇩 Bengali (Bangladesh)',
      'bn-IN': '🇮🇳 Bengali (India)',
      'ur-PK': '🇵🇰 Urdu (Pakistan)',
      'ta-IN': '🇮🇳 Tamil (India)',
      'te-IN': '🇮🇳 Telugu (India)',
      'mr-IN': '🇮🇳 Marathi (India)',
      'gu-IN': '🇮🇳 Gujarati (India)',
      'kn-IN': '🇮🇳 Kannada (India)',
      'ml-IN': '🇮🇳 Malayalam (India)',
      'pa-IN': '🇮🇳 Punjabi (India)',
      'ne-NP': '🇳🇵 Nepali (Nepal)',
      'si-LK': '🇱🇰 Sinhala (Sri Lanka)',
      'ja-JP': '🇯🇵 Japanese (Japan)',
      'zh-CN': '🇨🇳 Chinese (Mandarin, PRC)',
      'zh-TW': '🇹🇼 Chinese (Taiwan)',
      'zh-HK': '🇭🇰 Cantonese (Hong Kong)',
      'ko-KR': '🇰🇷 Korean (Korea)',
      'vi-VN': '🇻🇳 Vietnamese (Vietnam)',
      'th-TH': '🇹🇭 Thai (Thailand)',
      'id-ID': '🇮🇩 Indonesian (Indonesia)',
      'ms-MY': '🇲🇾 Malay (Malaysia)',
      'fil-PH': '🇵🇭 Filipino / Tagalog (Philippines)',
      'sw-KE': '🇰🇪 Swahili (Kenya)',
      'sw-TZ': '🇹🇿 Swahili (Tanzania)',
      'af-ZA': '🇿🇦 Afrikaans (South Africa)',
      'am-ET': '🇪🇹 Amharic (Ethiopia)',
      custom: '✏️ Custom BCP-47 language code...',
      customSublabel: 'e.g. lb-LU, la'
    }
  },
  apiProfile: {
    modelSublabels: {
      gemini38: 'Latest Generation (GA) • Flagship Speed & Audio/Vision',
      gemini36: 'Powerful & detailed for Audio & Vision',
      gemini15Flash: 'Classic model',
      gemini15Pro: 'Classic Pro model with large context',
      gpt4o: 'Flagship Omni Multimodal (Text, Image, Audio)',
      gpt4oMini: 'Fast, affordable & highly efficient',
      gpt4oAudio: 'Specialized for direct audio understanding',
      o3Mini: 'High-speed reasoning model',
      o1: 'Deep thinking & logic',
      claude37: 'Cutting-edge hybrid reasoning & code architecture',
      claude35Sonnet: 'Excellent for code & system architecture',
      claude35Haiku: 'Ultra-fast & compact',
      gpt62Sol: 'Latest high-performance model on Kie.ai',
      gpt61Sol: 'Balanced reasoning & coding',
      gpt61Terra: 'High throughput',
      gpt52: 'Kie.ai all-round model',
      llama33Groq: 'Extremely fast on Groq LPU',
      llama31Groq: 'Lightning fast for simple queries',
      whisperGroq: 'Audio transcription & analysis on Groq',
      mixtralGroq: 'Large context window',
      deepseekChat: 'Strong all-round and coding model',
      deepseekReasoner: 'Open reasoning & thinking model',
      requestyTerra: 'Requesty Router default',
      requestyClaude: 'Via Requesty Router',
      requestyArgon: 'Vertex route via Requesty',
      requestyAudio: 'Audio analysis via router',
      qwen2Audio: 'Audio analysis & understanding',
      ollamaLlama: 'Local default model',
      ollamaQwen: 'Specialized for code',
      ollamaMistral: 'Compact & reliable',
      ollamaCloudGpt: 'Ollama Cloud flagship',
      ollamaCloudDeepseek: 'Ollama Cloud reasoning & code',
      ollamaCloudQwen: 'Ollama Cloud coding specialist',
      ollamaCloudGemma: 'Compact & fast',
      htdemucs: 'Vocals, Drums, Bass, Other',
      htdemucs6s: 'Vocals, Drums, Bass, Guitar, Piano, Other',
      htdemucsFt: 'Fine-tuned for vocals & drums',
      mdxExtra: 'Acapella & vocal isolation',
      repDemucs: 'Demucs Hybrid Transformer',
      repDemucsFast: 'Fast stem separation',
      mistralLarge: 'Flagship reasoning & code',
      codestral: 'Specialized for code generation',
      mistralSmall: 'Fast & efficient',
      grok3: 'xAI flagship model',
      grok3Mini: 'Fast reasoning',
      commandA: 'Enterprise text & RAG',
      commandRPlus: 'Complex tool use',
      togetherTurbo: 'Fast & powerful',
      togetherR1: 'Open reasoning',
      togetherCoder: 'Coding specialist',
      fireworksFast: 'Fireworks Fast Inference',
      fireworksR1: 'Fireworks Reasoning',
      sonarPro: 'Web search & deep research',
      sonar: 'Fast online answers',
      sonarReasoning: 'Reasoning with web access',
      sambanovaFast: 'SambaNova RDU Speed',
      sambanovaR1: 'SambaNova Reasoning',
      cerebras70b: 'Wafer-Scale Ultra-Speed',
      cerebras8b: 'Instant Inference',
      cfLlama: 'Cloudflare Workers AI',
      cfCoder: 'Cloudflare Coding',
      scalewayLlama: 'Scaleway EU Cloud',
      scalewayCoder: 'Scaleway EU Coding',
      fluxDev: 'High-quality image generation',
      fluxSchnell: 'Ultra-fast image generation',
      gen4Turbo: 'Fast video generation',
      gen3aTurbo: 'Image-to-Video',
      sd35Large: 'Flagship image generation',
      sd35Turbo: 'Fast image generation',
      nova3: 'Latest speech-to-text engine',
      nova2: 'Proven transcription',
      universal2: 'Accurate speech recognition',
      slam1: 'Specialized audio model',
      customOmni: 'Omni Multimodal',
      customAudio: 'Audio understanding',
      customQwenAudio: 'Multimodal audio analysis',
      customWhisper: 'Audio transcription & analysis',
      customGemini: 'Fast & audio-capable'
    }
  }
};
