/**
 * Node Executors for Mosaicoder Workflow Hub
 * 
 * Führt die einzelnen Knoten-Typen clientseitig im Browser aus.
 */

import { readFileFromPath, saveFileToPath } from '../../../utils/fileSystem.js';
import { streamChatCompletion, generateImageRequest } from '../../../utils/api.js';
import { pluginBus } from '../../pluginBus.js';
import { t as i18nT } from '../../../i18n/index.js';

export async function executeNode(node, inputPayload = {}, context = {}) {
  const { type, data } = node;

  switch (type) {
    case 'triggerNode':
      return executeTriggerNode(data, inputPayload, context);

    case 'llmNode':
      return executeLlmNode(data, inputPayload, context);

    case 'fileNode':
      return executeFileNode(data, inputPayload, context);

    case 'chatNode':
      return executeChatNode(data, inputPayload, context);

    case 'httpNode':
      return executeHttpNode(data, inputPayload, context);

    case 'logicNode':
      return executeLogicNode(data, inputPayload, context);

    case 'codeNode':
      return executeCodeNode(data, inputPayload, context);

    case 'studioNode':
      return executeStudioNode(data, inputPayload, context);

    case 'n8nGenericNode':
    default:
      return executeGenericNode(data, inputPayload, context);
  }
}

/**
 * 1. Trigger Node Executor
 */
async function executeTriggerNode(data, inputPayload = {}) {
  return {
    triggeredAt: new Date().toISOString(),
    triggerType: data.triggerType || 'manual',
    ...(typeof inputPayload === 'object' ? inputPayload : {}),
    data: inputPayload?.data !== undefined ? inputPayload.data : inputPayload
  };
}

/**
 * 2. LLM Node Executor (Ruft konfiguriertes KI-Modell auf)
 */
async function executeLlmNode(data, inputPayload, context) {
  let promptTemplate = data.prompt || i18nT('workflows.executors.defaultPromptTemplate');
  let sysPrompt = data.systemPrompt || i18nT('workflows.executors.defaultSystemPrompt');
  let model = data.model || context.model || 'gpt-4o-mini';
  let targetEndpointId = data.endpointId;

  // Rollen-Konfiguration auflösen (falls eine Rolle wie 'default' oder eine eigene Rolle gewählt wurde)
  try {
    let matchedRole = null;
    const storedRolesV2 = localStorage.getItem('mosaicoder_workflow_roles_v2');
    if (storedRolesV2) {
      const parsedList = JSON.parse(storedRolesV2);
      if (Array.isArray(parsedList)) {
        if (data.role) {
          matchedRole = parsedList.find(r => r.id === data.role || r.name === data.role);
        } else if (!data.model) {
          matchedRole = parsedList.find(r => r.id === 'default' || r.isDefault);
        }
      }
    }

    if (!matchedRole) {
      const storedRolesRaw = localStorage.getItem('mosaicoder_workflow_roles_v1');
      if (storedRolesRaw) {
        const storedRoles = JSON.parse(storedRolesRaw);
        if (data.role && storedRoles[data.role]) {
          matchedRole = storedRoles[data.role];
        } else if (!data.model && storedRoles['default']) {
          matchedRole = storedRoles['default'];
        }
      }
    }

    if (matchedRole) {
      if (matchedRole.model) model = matchedRole.model;
      if (matchedRole.endpointId) targetEndpointId = matchedRole.endpointId;
      if (matchedRole.prompt || matchedRole.promptPrefix) {
        sysPrompt = `${matchedRole.prompt || matchedRole.promptPrefix}\n\n${sysPrompt}`;
      }
      if (matchedRole.negativePrompt) {
        sysPrompt = `${sysPrompt}\n\n${i18nT('workflows.executors.constraintsHeader')}\n${matchedRole.negativePrompt}`;
      }
    }
  } catch {}
  
  // Platzhalter im Prompt ersetzen
  let inputStr = '';
  if (typeof inputPayload === 'string') {
    inputStr = inputPayload;
  } else if (inputPayload && typeof inputPayload === 'object') {
    inputStr = inputPayload.text || inputPayload.content || JSON.stringify(inputPayload.data || inputPayload, null, 2);
  }

  const renderedPrompt = promptTemplate
    .replace(/\{\{input\}\}/g, inputStr)
    .replace(/\{\$input\}/g, inputStr)
    .replace(/\{\$json\}/g, JSON.stringify(inputPayload));

  // Endpoints und Keys aus context oder LocalStorage ermitteln
  let endpoint = context.endpoint;
  let apiKey = context.apiKey;

  if (!endpoint || !apiKey) {
    try {
      let endpoints = [];
      try {
        if (typeof localStorage !== 'undefined') {
          endpoints = JSON.parse(localStorage.getItem('vibe_endpoints_v3') || '[]');
        }
      } catch {}
      if ((!endpoints || endpoints.length === 0) && Array.isArray(context.endpoints)) {
        endpoints = context.endpoints;
      }

      const activeEp = targetEndpointId 
        ? endpoints.find(e => e.id === targetEndpointId)
        : (endpoints.find(e => e.id === (typeof localStorage !== 'undefined' ? localStorage.getItem('vibe_primary_endpoint_id') : null)) || endpoints[0]);

      if (activeEp) {
        endpoint = activeEp.endpoint || activeEp.url;
        apiKey = activeEp.key || activeEp.apiKey || (typeof localStorage !== 'undefined' ? localStorage.getItem('vibe_key_chat') : null);
        if (!data.model && !data.role && activeEp.defaultModel) {
          model = activeEp.defaultModel;
        }
      }
    } catch {}
  }

  // Fallback, falls noch kein API-Key hinterlegt ist
  if (!apiKey || !endpoint) {
    return {
      text: i18nT('workflows.executors.mockLlmText', { model }),
      model: i18nT('workflows.executors.simulatedTag', { model }),
      tokens: 42
    };
  }

  let fullResponse = '';
  await streamChatCompletion({
    messages: [
      { role: 'user', content: renderedPrompt }
    ],
    endpoint,
    apiKey,
    model,
    sysPrompt,
    onDelta: (chunk) => {
      fullResponse += chunk;
      if (typeof context.onNodeProgress === 'function') {
        context.onNodeProgress(chunk);
      }
    }
  });

  return {
    text: fullResponse.trim(),
    model,
    prompt: renderedPrompt
  };
}

/**
 * 3. File Node Executor (Lokales Dateisystem & Aktiver Code Editor)
 */
async function executeFileNode(data, inputPayload, context) {
  const rootHandle = context.rootHandle;
  const filePath = data.filePath || 'output.txt';
  const mode = data.mode || 'read';
  const isUseActiveEditor = data.useActiveEditor || mode === 'activeEditor' || mode === 'readActiveEditor' || filePath === '__active__';
  const isWriteActiveEditor = data.writeToActiveEditor || mode === 'writeActiveEditor';

  // A. Integration: Aus aktivem Code-Editor lesen
  if (isUseActiveEditor) {
    if (context.activeFile) {
      return {
        path: context.activeFile.path || context.activeFilePath || 'src/App.jsx',
        name: context.activeFile.name || 'ActiveFile',
        content: context.activeFile.content || '',
        size: (context.activeFile.content || '').length,
        source: 'activeEditor'
      };
    }
  }

  // B. Integration: Direkt in den aktiven Code-Editor schreiben
  if (isWriteActiveEditor) {
    let contentToWrite = data.content;
    const incoming = typeof inputPayload === 'string' 
      ? inputPayload 
      : (inputPayload.text || inputPayload.content || JSON.stringify(inputPayload, null, 2));
    contentToWrite = (contentToWrite || '{{input}}').replace(/\{\{input\}\}/g, incoming);

    if (context.updateFileContent && context.activeFilePath) {
      context.updateFileContent(context.activeFilePath, contentToWrite);
      pluginBus.emit('editor:change', { path: context.activeFilePath, content: contentToWrite });
    }

    return {
      path: context.activeFilePath || 'Aktiver Editor',
      written: true,
      size: contentToWrite.length,
      target: 'activeEditor'
    };
  }

  // C. Workspace Dateisystem (Read / Write)
  if (!rootHandle) {
    // Wenn kein Projektordner geöffnet ist, lokaler Memory/Mock-Modus
    if (mode === 'read') {
      // Falls aktiver Editor vorhanden, diesen als Fallback nutzen
      if (context.activeFile) {
        return {
          path: context.activeFile.path,
          content: context.activeFile.content,
          size: (context.activeFile.content || '').length
        };
      }
      return {
        path: filePath,
        content: i18nT('workflows.executors.demoFileContent', { filePath })
      };
    } else {
      return {
        path: filePath,
        written: true,
        virtual: true,
        contentLength: (inputPayload.text || '').length
      };
    }
  }

  if (mode === 'read') {
    const content = await readFileFromPath(rootHandle, filePath);
    if (content === null) {
      throw new Error(i18nT('workflows.executors.fileNotFound', { filePath }));
    }
    return {
      path: filePath,
      content,
      size: content.length
    };
  } else {
    // Write Mode
    let contentToWrite = data.content;
    if (!contentToWrite || contentToWrite.includes('{{input}}')) {
      const incoming = typeof inputPayload === 'string' 
        ? inputPayload 
        : (inputPayload.text || inputPayload.content || JSON.stringify(inputPayload, null, 2));
      contentToWrite = (contentToWrite || '{{input}}').replace(/\{\{input\}\}/g, incoming);
    }

    const saved = await saveFileToPath(rootHandle, filePath, contentToWrite);
    return {
      path: saved.path,
      written: true,
      size: contentToWrite.length
    };
  }
}

/**
 * 4. HTTP Node Executor (REST API Aufrufe)
 */
async function executeHttpNode(data, inputPayload) {
  const url = data.url || 'https://jsonplaceholder.typicode.com/todos/1';
  const method = (data.method || 'GET').toUpperCase();
  
  let headers = {
    'Content-Type': 'application/json',
    ...(data.headers || {})
  };

  let body = undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    if (data.body) {
      body = typeof data.body === 'string' ? data.body : JSON.stringify(data.body);
    } else if (inputPayload) {
      body = JSON.stringify(inputPayload);
    }
  }

  const response = await fetch(url, {
    method,
    headers,
    body
  });

  const contentType = response.headers.get('content-type') || '';
  let responseData;
  if (contentType.includes('application/json')) {
    responseData = await response.json().catch(() => ({}));
  } else {
    responseData = await response.text().catch(() => '');
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}: ${typeof responseData === 'string' ? responseData : JSON.stringify(responseData)}`);
  }

  return {
    status: response.status,
    statusText: response.statusText,
    data: responseData
  };
}

/**
 * 5. Logic Node Executor (Bedingte Verzweigungen)
 */
const RESTRICTED_GLOBALS = [
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'cookieStore',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'navigator',
  'location',
  'parent',
  'top',
  'opener',
  'globalThis',
  'process',
  'Function'
];

async function runSandboxedScript(code, inputPayload, timeoutMs = 3000) {
  // 1. Try Web Worker execution in browser environments (isolated thread, no DOM/Storage)
  if (typeof window !== 'undefined' && typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
    try {
      return await new Promise((resolve, reject) => {
        let timer;
        const workerSource = `
          self.onmessage = function(e) {
            'use strict';
            var _post = self.postMessage.bind(self);
            var input = e.data;
            var fetch = undefined, XMLHttpRequest = undefined, WebSocket = undefined, indexedDB = undefined;
            var self = undefined, postMessage = undefined, importScripts = undefined;
            try {
              var fn = new Function('input', ${JSON.stringify(code)});
              var res = fn(input);
              _post({ ok: true, result: res });
            } catch (err) {
              _post({ ok: false, error: err.message });
            }
          };
        `;
        const blob = new Blob([workerSource], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        const worker = new Worker(url);

        timer = setTimeout(() => {
          worker.terminate();
          URL.revokeObjectURL(url);
          reject(new Error('Execution timed out (exceeded ' + timeoutMs + 'ms)'));
        }, timeoutMs);

        worker.onmessage = (e) => {
          clearTimeout(timer);
          worker.terminate();
          URL.revokeObjectURL(url);
          if (e.data && e.data.ok) {
            resolve(e.data.result);
          } else {
            reject(new Error(e.data?.error || 'Worker execution error'));
          }
        };

        worker.onerror = (err) => {
          clearTimeout(timer);
          worker.terminate();
          URL.revokeObjectURL(url);
          reject(new Error(err.message || 'Worker syntax error'));
        };

        worker.postMessage(inputPayload);
      });
    } catch {
      // Fallback if Worker fails to initialize
    }
  }

  // 2. Strict scoped isolation fallback (Node.js test environment or Worker disabled)
  const undefinedArgs = new Array(RESTRICTED_GLOBALS.length).fill(undefined);
  const wrappedCode = `'use strict';\n${code}`;
  const fn = new Function('input', ...RESTRICTED_GLOBALS, wrappedCode);
  let safeInput = inputPayload;
  try {
    if (inputPayload !== undefined) {
      safeInput = JSON.parse(JSON.stringify(inputPayload));
    }
  } catch {}
  return fn(safeInput, ...undefinedArgs);
}

async function executeLogicNode(data, inputPayload) {
  const expression = data.expression || 'Boolean(input)';
  let isTrue = false;

  try {
    const wrappedCode = `return Boolean(${expression});`;
    isTrue = Boolean(await runSandboxedScript(wrappedCode, inputPayload, 1500));
  } catch (err) {
    console.warn('[Workflow Logic] Fehler bei Expression-Auswertung:', err);
    isTrue = false;
  }

  return {
    conditionMet: isTrue,
    branch: isTrue ? 'true' : 'false',
    data: inputPayload
  };
}

/**
 * 6. Code Node Executor (JavaScript Daten-Transformation)
 */
async function executeCodeNode(data, inputPayload) {
  const code = data.code || 'return input;';
  
  try {
    const result = await runSandboxedScript(code, inputPayload, 3000);
    return result !== undefined ? result : inputPayload;
  } catch (err) {
    throw new Error(i18nT('workflows.executors.codeNodeError', { error: err.message }));
  }
}

/**
 * 7. Studio Node Executor (Schnittstelle zu Image Studio, Voice Studio & Music Studio)
 */
async function executeStudioNode(data, inputPayload, context = {}) {
  const studioType = data.studioType || 'image';

  let incomingText = '';
  if (typeof inputPayload === 'string') {
    incomingText = inputPayload;
  } else if (inputPayload && typeof inputPayload === 'object') {
    incomingText = inputPayload.text || inputPayload.content || inputPayload.prompt || JSON.stringify(inputPayload.data || inputPayload, null, 2);
  }

  const promptTemplate = data.prompt || '{{input}}';
  const renderedPrompt = (promptTemplate.includes('{{input}}')
    ? promptTemplate.replace(/\{\{input\}\}/g, incomingText || 'Cyberpunk Neon City')
    : promptTemplate).trim();

  // A. Chat Studio Forwarding
  if (studioType === 'chat') {
    return executeChatNode(data, inputPayload, context);
  }

  // B. Image Studio Integration
  if (studioType === 'image') {
    let imageUrl = '';
    const imageSize = data.size || '1024x1024';
    let effectiveImageModel = data.model || '4o-image-api';

    // 1. Versuche echte Generierung falls API konfiguriert ist
    try {
      let endpoints = [];
      try {
        if (typeof localStorage !== 'undefined') {
          endpoints = JSON.parse(localStorage.getItem('vibe_endpoints_v3') || '[]');
        }
      } catch {}
      if ((!endpoints || endpoints.length === 0) && Array.isArray(context.endpoints)) {
        endpoints = context.endpoints;
      }

      // Ziel-Endpunkt ermitteln:
      // a) Explizit in der Node konfiguriert (data.endpointId)
      // b) Image Studio Endpunkt (vibe_image_endpoint_id)
      // c) Endpunkt mit 'image' capability
      // d) Primary Endpunkt
      const targetEpId = data.endpointId || (typeof localStorage !== 'undefined' ? localStorage.getItem('vibe_image_endpoint_id') : null) || context.imageEndpointId;
      const activeEp = targetEpId
        ? endpoints.find(e => e.id === targetEpId)
        : (endpoints.find(e => Array.isArray(e.capabilities) && e.capabilities.includes('image')) ||
           endpoints.find(e => e.id === (typeof localStorage !== 'undefined' ? localStorage.getItem('vibe_primary_endpoint_id') : null)) ||
           endpoints[0]);

      if (!data.model && activeEp?.defaultImgModel) {
        effectiveImageModel = activeEp.defaultImgModel;
      } else if (!data.model && typeof localStorage !== 'undefined' && localStorage.getItem('vibe_default_img_model')) {
        effectiveImageModel = localStorage.getItem('vibe_default_img_model');
      }

      const targetUrl = activeEp?.imgEndpoint || activeEp?.imageEndpoint || activeEp?.endpoint || activeEp?.url;
      const targetKey = activeEp?.key || activeEp?.apiKey || (typeof localStorage !== 'undefined' ? localStorage.getItem('vibe_key_image') : null);

      if (targetKey && targetUrl) {
        const genRes = await generateImageRequest({
          prompt: renderedPrompt,
          model: effectiveImageModel,
          size: imageSize,
          apiKey: targetKey,
          endpoint: targetUrl
        });

        const extractedUrl = genRes?.data?.[0]?.url ||
          (genRes?.data?.[0]?.b64_json ? `data:image/png;base64,${genRes.data[0].b64_json}` : '') ||
          genRes?.url ||
          '';

        if (extractedUrl) {
          imageUrl = extractedUrl;
        }
      }
    } catch (apiErr) {
      console.warn('[Workflow StudioNode] API Bildgenerierung nicht verfügbar oder fehlgeschlagen:', apiErr?.message);
    }

    // 2. Fallback SVG falls offline / kein Key hinterlegt
    if (!imageUrl) {
      const safePrompt = encodeURIComponent(renderedPrompt.slice(0, 32));
      imageUrl = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%239333ea"/><stop offset="100%" stop-color="%23db2777"/></linearGradient></defs><rect fill="url(%23bg)" width="512" height="512" rx="20"/><text x="256" y="240" fill="white" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">🎨 Workflow Image</text><text x="256" y="280" fill="%23f5d0fe" font-family="sans-serif" font-size="14" text-anchor="middle">${safePrompt}</text></svg>`;
    }

    const imageRecord = {
      id: `wf_img_${Date.now()}`,
      url: imageUrl,
      prompt: renderedPrompt,
      model: effectiveImageModel,
      size: imageSize,
      createdAt: new Date().toISOString(),
      source: 'workflow'
    };

    // Im AppContext speichern und Event emittieren (Image Studio Filmstrip / Canvas empfängt es)
    try {
      if (typeof context.saveGeneratedImage === 'function') {
        context.saveGeneratedImage(imageRecord);
      }
    } catch {}

    pluginBus.emit('image:generated', imageRecord);
    pluginBus.emit('image:import', imageRecord);

    return {
      studio: 'image',
      prompt: renderedPrompt,
      model: effectiveImageModel,
      imageUrl,
      assetUrl: imageUrl,
      status: 'success'
    };
  }

  // C. Voice Studio Integration
  if (studioType === 'voice') {
    pluginBus.emit('voice:speak', { text: renderedPrompt });
    return {
      studio: 'voice',
      prompt: renderedPrompt,
      status: 'queued'
    };
  }

  // D. Music Studio Integration
  if (studioType === 'music') {
    pluginBus.emit('music:generate', { prompt: renderedPrompt });
    return {
      studio: 'music',
      prompt: renderedPrompt,
      status: 'queued'
    };
  }

  return {
    studio: studioType,
    prompt: renderedPrompt,
    status: 'created',
    assetUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%239333ea" width="100" height="100"/><text x="50" y="55" fill="white" font-size="12" text-anchor="middle">Studio Asset</text></svg>'
  };
}

/**
 * 8. Chat Node Executor (Schnittstelle zu PartnerChat & Dialog)
 */
async function executeChatNode(data, inputPayload, context = {}) {
  const mode = data.mode || 'send';
  const sender = data.sender || 'Workflow Bot';
  const workflowTitle = context.workflowTitle || 'Workflow Hub';

  let incomingText = '';
  if (typeof inputPayload === 'string') {
    incomingText = inputPayload;
  } else if (inputPayload && typeof inputPayload === 'object') {
    incomingText = inputPayload.text || inputPayload.content || inputPayload.message || JSON.stringify(inputPayload.data || inputPayload, null, 2);
  }

  const template = data.template || data.prompt || '{{input}}';
  const renderedMessage = template
    .replace(/\{\{input\}\}/g, incomingText)
    .replace(/\{\$input\}/g, incomingText)
    .trim();

  // Nachricht an den Chat übergeben
  const messageData = {
    sender,
    text: renderedMessage || incomingText || '[Workflow Schritt beendet]',
    workflowTitle,
    timestamp: new Date().toISOString()
  };

  pluginBus.emit('chat:incomingMessage', messageData);

  return {
    chatSent: true,
    sender,
    message: messageData.text,
    workflowTitle,
    timestamp: messageData.timestamp
  };
}

/**
 * 9. Generic / n8n Proxy Node
 */
async function executeGenericNode(data, inputPayload) {
  return {
    note: `Node (${data.n8nType || 'Custom'}) weitergeleitet`,
    receivedData: inputPayload
  };
}
