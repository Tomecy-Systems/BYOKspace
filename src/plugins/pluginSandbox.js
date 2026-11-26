/**
 * Byokspace Isolated Plugin Sandbox Runtime
 * Führt nicht-verifizierte Drittanbieter-Plugins in einem <iframe sandbox="allow-scripts">
 * ohne allow-same-origin aus (kein Zugriff auf Parent-DOM, localStorage, API-Keys oder IndexedDB).
 */

import { validatePlugin } from './pluginTypes.js';
import { pluginBus } from './pluginBus.js';
import { PluginStorage } from './pluginStorage.js';
import { t as i18nT, tData as i18nTData } from '../i18n/index.js';

function getSandboxLabels() {
  return i18nTData('plugins.runtime.sandbox') || {};
}

/**
 * Entfernt potenziell gefährliche HTML-Konstrukte aus Plugin-Render-Snapshots,
 * bevor sie in das Host-DOM eingefügt werden.
 */
export function sanitizePluginHtml(html = '') {
  if (typeof html !== 'string' || !html) return '';

  const isDangerousUrl = (rawVal = '') => {
    // Strip control characters, spaces, and decode basic percent entities
    const clean = rawVal.replace(/[\x00-\x20\s]+/g, '').toLowerCase();
    if (clean.startsWith('javascript:') || clean.startsWith('vbscript:') || clean.startsWith('file:')) {
      return true;
    }
    // Block data: URIs except safe image formats
    if (clean.startsWith('data:') && !clean.startsWith('data:image/')) {
      return true;
    }
    return false;
  };

  if (typeof DOMParser === 'undefined') {
    return html
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
      .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
      .replace(/<embed[\s\S]*?>[\s\S]*?<\/embed>/gi, '')
      .replace(/<form[\s\S]*?>[\s\S]*?<\/form>/gi, '')
      .replace(/<base[\s\S]*?>/gi, '')
      .replace(/\son[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src|action|formaction|xlink:href)\s*=\s*(['"])\s*(?:javascript|vbscript|data(?!\s*:\s*image)):/gi, '$1=$2blocked:')
      .replace(/javascript:/gi, 'blocked:');
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');

  // Remove dangerous executable / embedding tags
  const DANGEROUS_TAGS = [
    'script', 'iframe', 'object', 'embed', 'link', 'base', 'meta', 'applet',
    'form', 'frame', 'frameset', 'foreignobject', 'animate', 'set'
  ];
  doc.querySelectorAll(DANGEROUS_TAGS.join(', ')).forEach(el => el.remove());

  const allElements = doc.body.querySelectorAll('*');
  for (const el of allElements) {
    const tagName = el.tagName.toLowerCase();
    if (DANGEROUS_TAGS.includes(tagName)) {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = String(attr.value || '').trim();

      // Remove inline event handlers (onclick, onload, onerror, etc.)
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }

      // Remove form / interaction hijacking attributes
      if (name === 'formaction' || name === 'autofocus' || name === 'srcdoc' || name === 'ping') {
        el.removeAttribute(attr.name);
        continue;
      }

      // Check URL-like attributes
      if (
        name === 'href' ||
        name === 'src' ||
        name === 'action' ||
        name === 'data' ||
        name === 'poster' ||
        name === 'xlink:href'
      ) {
        if (isDangerousUrl(val)) {
          el.removeAttribute(attr.name);
        }
      }
    }
  }

  return doc.body.innerHTML;
}

function buildSandboxSrcDoc(token, mode = 'inspect', labels = getSandboxLabels()) {
  const safeToken = JSON.stringify(token);
  const safeMode = JSON.stringify(mode);
  const safeLabels = JSON.stringify(labels || {});

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body>
<script>
(function() {
  const TOKEN = ${safeToken};
  const MODE = ${safeMode};
  const LABELS = ${safeLabels};

  function post(type, payload) {
    window.parent.postMessage({ __byokspaceSandbox: true, __mosaicoderSandbox: true, token: TOKEN, type, payload }, '*');
  }

  async function evaluatePlugin(rawCode) {
    const trimmed = String(rawCode || '').trim();
    if (!trimmed) throw new Error(LABELS.noSource || 'No source code provided.');
    let instance = null;
    const errors = [];

    if (trimmed.includes('export default') || trimmed.includes('export const') || trimmed.includes('export function')) {
      let blobUrl = null;
      try {
        const blob = new Blob([trimmed], { type: 'application/javascript;charset=utf-8' });
        blobUrl = URL.createObjectURL(blob);
        const mod = await import(blobUrl);
        instance = mod.default || mod;
      } catch (e) {
        errors.push((LABELS.esmErrorPrefix || 'ESM error: ') + e.message);
      } finally {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      }
    }

    if (!instance) {
      try {
        const wrapped = 'const module = { exports: {} }; const exports = module.exports;\\n' +
          trimmed +
          '\\nreturn module.exports && Object.keys(module.exports).length > 0 ? (module.exports.default || module.exports) : (typeof plugin !== "undefined" ? plugin : null);';
        instance = (new Function(wrapped))();
      } catch (e) {
        errors.push((LABELS.evalErrorPrefix || 'Evaluation error: ') + e.message);
      }
    }

    if (!instance) {
      try {
        instance = (new Function('return (' + trimmed + ');'))();
      } catch (e) {
        errors.push((LABELS.objectParseErrorPrefix || 'Object parse error: ') + e.message);
      }
    }

    if (!instance || typeof instance !== 'object') {
      const tpl = LABELS.loadFailed || 'Plugin could not be loaded: {{errors}}';
      throw new Error(tpl.replace('{{errors}}', errors.join(' | ')));
    }
    return instance;
  }

  let pluginInstance = null;
  let hostState = {
    activeFile: null,
    selection: null,
    workspaceFiles: [],
    imageHistory: [],
    activeImageItem: null,
    imagePresets: [],
    storage: {}
  };

  let rpcSeq = 0;
  const pendingRpcs = new Map();
  const streamCallbacks = new Map();
  const actionHandlers = new Map();
  const slashHandlers = new Map();
  const promptContextHandlers = new Map();
  const webSearchHandlers = new Map();
  const aiToolHandlers = new Map();
  const eventHandlers = new Map();
  const slotContainers = new Map();
  let nextNodeId = 1;

  function rpcCall(method, args) {
    return new Promise((resolve, reject) => {
      const rpcId = 'rpc_' + (++rpcSeq);
      pendingRpcs.set(rpcId, { resolve, reject });
      post('rpc:request', { rpcId, method, args });
    });
  }

  function tagAndSerialize(rootEl) {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_ELEMENT);
    let node = walker.nextNode();
    while (node) {
      if (!node.getAttribute('data-m-id')) {
        node.setAttribute('data-m-id', String(nextNodeId++));
      }
      if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA') {
        if (node.type === 'checkbox' || node.type === 'radio') {
          if (node.checked) node.setAttribute('checked', 'checked');
          else node.removeAttribute('checked');
        } else {
          node.setAttribute('value', node.value || '');
        }
      }
      node = walker.nextNode();
    }
    return rootEl.innerHTML;
  }

  function mountSlotRender(slotId, renderFn, extraArg) {
    const rootEl = document.createElement('div');
    document.body.appendChild(rootEl);
    let observer = null;
    let cleanup = null;

    const pushSnapshot = () => {
      post('ui:slotRender', { slotId, html: tagAndSerialize(rootEl) });
    };

    observer = new MutationObserver(() => pushSnapshot());
    observer.observe(rootEl, { childList: true, subtree: true, attributes: true, characterData: true });

    slotContainers.set(slotId, {
      rootEl,
      cleanup: () => {
        observer.disconnect();
        if (typeof cleanup === 'function') cleanup();
        rootEl.remove();
      }
    });

    try {
      cleanup = renderFn(rootEl, extraArg);
      pushSnapshot();
    } catch (err) {
      rootEl.innerHTML = '<div style="padding:12px;color:#f87171;font-size:12px;">Plugin-Renderfehler: ' + err.message + '</div>';
      pushSnapshot();
    }
  }

  function unmountSlot(slotId) {
    const slot = slotContainers.get(slotId);
    if (slot) {
      try { slot.cleanup(); } catch {}
      slotContainers.delete(slotId);
    }
  }

  function buildSandboxedApi(manifest) {
    let cbSeq = 0;
    return {
      pluginId: manifest.id,
      manifest,
      ui: {
        registerSidebarTab: (cfg) => {
          const slotId = 'sidebar:' + (++cbSeq);
          post('ui:registerSidebarTab', { slotId, id: cfg.id, title: cfg.title, icon: cfg.icon });
          slotContainers.set(slotId + ':def', { render: cfg.render });
          return () => {
            unmountSlot(slotId);
            post('ui:unregisterSlot', { kind: 'sidebar', slotId });
          };
        },
        registerStageTab: (cfg) => {
          const slotId = 'stage:' + (++cbSeq);
          post('ui:registerStageTab', { slotId, id: cfg.id, title: cfg.title, icon: cfg.icon });
          slotContainers.set(slotId + ':def', { render: cfg.render });
          return () => {
            unmountSlot(slotId);
            post('ui:unregisterSlot', { kind: 'stage', slotId });
          };
        },
        registerSettingsPanel: (cfg) => {
          const slotId = 'settings:' + (++cbSeq);
          post('ui:registerSettingsPanel', { slotId, id: cfg.id, title: cfg.title, description: cfg.description || '', icon: cfg.icon });
          slotContainers.set(slotId + ':def', { render: cfg.render });
          return () => {
            unmountSlot(slotId);
            post('ui:unregisterSlot', { kind: 'settings', slotId });
          };
        },
        registerHeaderAction: (cfg) => {
          const actionId = 'hdr_' + (++cbSeq);
          actionHandlers.set(actionId, cfg.onClick);
          post('ui:registerHeaderAction', { actionId, id: cfg.id, title: cfg.title, icon: cfg.icon });
          return () => {
            actionHandlers.delete(actionId);
            post('ui:unregisterHeaderAction', { actionId });
          };
        },
        showToast: (message, type = 'info') => {
          post('ui:showToast', { message, type });
        },
        openModal: (cfg) => {
          const slotId = 'modal:' + (++cbSeq);
          slotContainers.set(slotId + ':def', {
            render: cfg.render || ((c) => { c.textContent = typeof cfg.content === 'string' ? cfg.content : ''; })
          });
          post('ui:openModal', { slotId, title: cfg.title || LABELS.dialogFallbackTitle || 'Plugin Dialog' });
        }
      },
      editor: {
        getActiveFile: () => {
          return rpcCallSyncGuard('editor:read', hostState.activeFile);
        },
        getSelection: () => {
          return rpcCallSyncGuard('editor:read', hostState.selection);
        },
        insertText: (text) => post('editor:insertText', { text }),
        replaceSelection: (text) => post('editor:replaceSelection', { text }),
        replaceContent: (text) => post('editor:replaceContent', { text })
      },
      chat: {
        registerSlashCommand: (cfg) => {
          const handlerId = 'cmd_' + (++cbSeq);
          slashHandlers.set(handlerId, cfg.execute);
          post('chat:registerSlashCommand', { handlerId, name: cfg.name, description: cfg.description || '' });
          return () => {
            slashHandlers.delete(handlerId);
            post('chat:unregisterSlashCommand', { handlerId, name: cfg.name });
          };
        },
        injectPromptContext: (fn) => {
          const handlerId = 'ctx_' + (++cbSeq);
          promptContextHandlers.set(handlerId, fn);
          post('chat:registerPromptContext', { handlerId });
          return () => {
            promptContextHandlers.delete(handlerId);
            post('chat:unregisterPromptContext', { handlerId });
          };
        },
        registerWebSearchProvider: (cfg) => {
          const handlerId = 'ws_' + (++cbSeq);
          webSearchHandlers.set(handlerId, cfg.search);
          post('chat:registerWebSearchProvider', { handlerId, id: cfg.id, name: cfg.name, description: cfg.description || '' });
          return () => {
            webSearchHandlers.delete(handlerId);
            post('chat:unregisterWebSearchProvider', { handlerId });
          };
        }
      },
      workspace: {
        getFiles: () => rpcCallSyncGuard('workspace:read', hostState.workspaceFiles || []),
        readFile: (path) => rpcCall('workspace.readFile', { path }),
        writeFile: (path, content) => rpcCall('workspace.writeFile', { path, content })
      },
      storage: {
        get: (key, defaultValue = null) => {
          if (!hasPerm('storage')) return defaultValue;
          return Object.prototype.hasOwnProperty.call(hostState.storage, key) ? hostState.storage[key] : defaultValue;
        },
        set: (key, value) => {
          if (!hasPerm('storage')) return;
          hostState.storage[key] = value;
          post('storage:set', { key, value });
        },
        remove: (key) => {
          if (!hasPerm('storage')) return;
          delete hostState.storage[key];
          post('storage:remove', { key });
        }
      },
      events: {
        on: (event, handler) => {
          const handlerId = 'ev_' + (++cbSeq);
          eventHandlers.set(handlerId, handler);
          post('events:on', { handlerId, event });
          return () => {
            eventHandlers.delete(handlerId);
            post('events:off', { handlerId, event });
          };
        },
        emit: (event, data) => post('events:emit', { event, data })
      },
      ai: {
        complete: (options = {}) => rpcCall('ai.complete', options),
        stream: (options = {}) => {
          const streamId = 'str_' + (++cbSeq);
          if (typeof options.onDelta === 'function') {
            streamCallbacks.set(streamId, options.onDelta);
          }
          const cleanOpts = { ...options };
          delete cleanOpts.onDelta;
          delete cleanOpts.signal;
          return rpcCall('ai.stream', { ...cleanOpts, streamId }).finally(() => {
            streamCallbacks.delete(streamId);
          });
        },
        registerTool: (cfg) => {
          const handlerId = 'tool_' + (++cbSeq);
          aiToolHandlers.set(handlerId, cfg.execute);
          post('ai:registerTool', {
            handlerId,
            name: cfg.name,
            description: cfg.description || '',
            parameters: cfg.parameters || { type: 'object', properties: {} }
          });
          return () => {
            aiToolHandlers.delete(handlerId);
            post('ai:unregisterTool', { handlerId, name: cfg.name });
          };
        }
      },
      image: {
        getHistory: () => rpcCallSyncGuard('image:read', hostState.imageHistory || []),
        getActiveItem: () => rpcCallSyncGuard('image:read', hostState.activeImageItem || null),
        getPresets: () => rpcCallSyncGuard('image:read', hostState.imagePresets || []),
        registerPresetPack: (cfg) => {
          const packId = 'pack_' + (++cbSeq);
          post('image:registerPresetPack', { packId, id: cfg.id, name: cfg.name, presets: cfg.presets || [] });
          return () => post('image:unregisterPresetPack', { packId });
        },
        generate: (options = {}) => rpcCall('image.generate', options)
      },
      license: {
        getStatus: () => hostState.storage['__byokspace_license'] || hostState.storage['__mosaicoder_license'] || { valid: false, status: 'unlicensed' },
        clear: () => {
          delete hostState.storage['__byokspace_license'];
          delete hostState.storage['__mosaicoder_license'];
          post('storage:remove', { key: '__byokspace_license' });
          post('storage:remove', { key: '__mosaicoder_license' });
        },
        verify: async (options = {}) => {
          const res = await rpcCall('license.verify', options);
          if (res && res.valid) {
            hostState.storage['__byokspace_license'] = res;
          }
          return res;
        }
      }
    };

    function hasPerm(perm) {
      return Array.isArray(manifest.permissions) && manifest.permissions.includes(perm);
    }
    function rpcCallSyncGuard(perm, value) {
      if (!hasPerm(perm)) {
        post('ui:missingPermission', { perm });
        return Array.isArray(value) ? [] : null;
      }
      return value;
    }
  }

  window.addEventListener('message', async (ev) => {
    const msg = ev.data;
    if (!msg || (!msg.__byokspaceHost && !msg.__mosaicoderHost) || msg.token !== TOKEN) return;

    if (msg.type === 'inspect') {
      try {
        const inst = await evaluatePlugin(msg.payload.rawCode);
        post('inspect:result', {
          ok: true,
          manifest: {
            id: inst.id,
            name: inst.name,
            version: inst.version || '1.0.0',
            author: inst.author || LABELS.unknownAuthor || 'Unknown',
            description: inst.description || '',
            icon: inst.icon || 'Puzzle',
            permissions: inst.permissions || [],
            homepage: inst.homepage || '',
            updateUrl: inst.updateUrl || '',
            minAppVersion: inst.minAppVersion || '',
            pricing: inst.pricing || 'free',
            tags: Array.isArray(inst.tags) ? inst.tags : [],
            hasActivate: typeof inst.activate === 'function'
          }
        });
      } catch (err) {
        post('inspect:result', { ok: false, error: err.message });
      }
      return;
    }

    if (msg.type === 'boot') {
      try {
        if (msg.payload.state) hostState = { ...hostState, ...msg.payload.state };
        pluginInstance = await evaluatePlugin(msg.payload.rawCode);
        const manifest = {
          id: pluginInstance.id,
          name: pluginInstance.name,
          version: pluginInstance.version || '1.0.0',
          author: pluginInstance.author || LABELS.unknownAuthor || 'Unknown',
          description: pluginInstance.description || '',
          permissions: pluginInstance.permissions || []
        };
        const api = buildSandboxedApi(manifest);
        await pluginInstance.activate(api);
        post('boot:ready', { ok: true });
      } catch (err) {
        post('boot:ready', { ok: false, error: err.message || LABELS.activationError || 'Activation error' });
      }
      return;
    }

    if (msg.type === 'syncState') {
      hostState = { ...hostState, ...msg.payload };
      return;
    }

    if (msg.type === 'rpc:response') {
      const pending = pendingRpcs.get(msg.payload.rpcId);
      if (pending) {
        pendingRpcs.delete(msg.payload.rpcId);
        if (msg.payload.error) pending.reject(new Error(msg.payload.error));
        else pending.resolve(msg.payload.result);
      }
      return;
    }

    if (msg.type === 'ai:streamDelta') {
      const cb = streamCallbacks.get(msg.payload.streamId);
      if (cb) cb(msg.payload.text);
      return;
    }

    if (msg.type === 'ui:mountSlot') {
      const def = slotContainers.get(msg.payload.slotId + ':def');
      if (def && typeof def.render === 'function') {
        mountSlotRender(msg.payload.slotId, def.render, () => post('ui:closeModal', { slotId: msg.payload.slotId }));
      }
      return;
    }

    if (msg.type === 'ui:unmountSlot') {
      unmountSlot(msg.payload.slotId);
      return;
    }

    if (msg.type === 'ui:domEvent') {
      const slot = slotContainers.get(msg.payload.slotId);
      if (!slot) return;
      const target = slot.rootEl.querySelector('[data-m-id="' + msg.payload.mId + '"]');
      if (!target) return;
      if (msg.payload.value !== undefined) target.value = msg.payload.value;
      if (msg.payload.checked !== undefined) target.checked = msg.payload.checked;
      target.dispatchEvent(new Event(msg.payload.eventType || 'click', { bubbles: true }));
      return;
    }

    if (msg.type === 'ui:invokeHeaderAction') {
      const fn = actionHandlers.get(msg.payload.actionId);
      if (fn) fn();
      return;
    }

    if (msg.type === 'events:dispatch') {
      const fn = eventHandlers.get(msg.payload.handlerId);
      if (fn) fn(msg.payload.data);
      return;
    }

    if (msg.type === 'callback:invoke') {
      const { reqId, kind, handlerId, args } = msg.payload;
      try {
        let fn = null;
        if (kind === 'slash') fn = slashHandlers.get(handlerId);
        else if (kind === 'promptContext') fn = promptContextHandlers.get(handlerId);
        else if (kind === 'webSearch') fn = webSearchHandlers.get(handlerId);
        else if (kind === 'aiTool') fn = aiToolHandlers.get(handlerId);

        const res = fn ? await fn(...(args || [])) : null;
        post('callback:result', { reqId, result: res });
      } catch (err) {
        post('callback:result', { reqId, error: err.message });
      }
      return;
    }

    if (msg.type === 'deactivate') {
      for (const slotId of Array.from(slotContainers.keys())) {
        if (!slotId.endsWith(':def')) unmountSlot(slotId);
      }
      if (pluginInstance && typeof pluginInstance.deactivate === 'function') {
        try { await pluginInstance.deactivate(); } catch {}
      }
    }
  });

  post('iframe:loaded', {});
})();
</script>
</body>
</html>`;
}

/**
 * Inspiziert ein Plugin-Script sicher in einem wegwerfbaren sandboxed Iframe.
 */
export function inspectPluginInSandbox(rawCode, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const token = `insp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      clearTimeout(timer);
      iframe.remove();
    };

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error(i18nT('plugins.runtime.sandbox.inspectTimeout')));
      }
    }, timeoutMs);

    const onMessage = (ev) => {
      if (ev.source !== iframe.contentWindow) return;
      const msg = ev.data;
      if (!msg || (!msg.__byokspaceSandbox && !msg.__mosaicoderSandbox) || msg.token !== token) return;

      if (msg.type === 'iframe:loaded') {
        iframe.contentWindow.postMessage(
          { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'inspect', payload: { rawCode } },
          '*'
        );
      } else if (msg.type === 'inspect:result') {
        settled = true;
        cleanup();
        if (!msg.payload.ok) {
          reject(new Error(msg.payload.error || i18nT('plugins.runtime.sandbox.inspectFailed')));
          return;
        }
        const m = msg.payload.manifest;
        const validation = validatePlugin({
          ...m,
          activate: m.hasActivate ? () => {} : null
        });
        if (!validation.valid) {
          reject(new Error(i18nT('plugins.runtime.sandbox.invalidDefinition', { errors: validation.errors.join(', ') })));
          return;
        }
        resolve(m);
      }
    };

    window.addEventListener('message', onMessage);
    iframe.srcdoc = buildSandboxSrcDoc(token, 'inspect');
    document.body.appendChild(iframe);
  });
}

/**
 * Startet ein Plugin isoliert in einem persistenten sandboxed Iframe.
 */
export function createSandboxedPluginRuntime(record, bridge, initialState = {}) {
  const token = `sbx_${record.id}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.style.display = 'none';

  const storage = new PluginStorage(record.id);
  const permissions = new Set(record.permissions || []);
  const slotRenderTargets = new Map(); // slotId -> { containerEl, lastHtml, closeModal }
  const slotUnregisterMap = new Map(); // slotId -> unregisterFn
  const pendingCallbacks = new Map();
  let cbSeq = 0;

  const hasPerm = (perm, action) => {
    if (!permissions.has(perm)) {
      bridge.showToast?.(i18nT('plugins.runtime.sandbox.missingPermissionToast', { name: record.name, perm }), 'warning');
      console.warn(`[Sandbox:${record.id}] Fehlende Berechtigung "${perm}" für: ${action}`);
      return false;
    }
    return true;
  };

  const invokeSandboxCallback = (kind, handlerId, args = [], timeoutMs = 15000) => {
    return new Promise((resolve, reject) => {
      const reqId = `cb_${++cbSeq}`;
      const timer = setTimeout(() => {
        pendingCallbacks.delete(reqId);
        reject(new Error(i18nT('plugins.runtime.sandbox.callbackTimeout')));
      }, timeoutMs);
      pendingCallbacks.set(reqId, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });
      iframe.contentWindow?.postMessage(
        { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'callback:invoke', payload: { reqId, kind, handlerId, args } },
        '*'
      );
    });
  };

  const renderSlotIntoHost = (slotId, containerEl, closeModal) => {
    const existing = slotRenderTargets.get(slotId);
    slotRenderTargets.set(slotId, {
      containerEl,
      lastHtml: existing?.lastHtml || '',
      closeModal
    });
    if (existing?.lastHtml) {
      containerEl.innerHTML = sanitizePluginHtml(existing.lastHtml);
    }

    const forwardDomEvent = (eventType) => (e) => {
      const target = e.target?.closest?.('[data-m-id]');
      if (!target) return;
      const mId = target.getAttribute('data-m-id');
      iframe.contentWindow?.postMessage(
        {
          __byokspaceHost: true,
          __mosaicoderHost: true,
          token,
          type: 'ui:domEvent',
          payload: {
            slotId,
            mId,
            eventType,
            value: 'value' in target ? target.value : undefined,
            checked: 'checked' in target ? Boolean(target.checked) : undefined
          }
        },
        '*'
      );
    };

    const onClick = forwardDomEvent('click');
    const onInput = forwardDomEvent('input');
    const onChange = forwardDomEvent('change');
    containerEl.addEventListener('click', onClick);
    containerEl.addEventListener('input', onInput);
    containerEl.addEventListener('change', onChange);

    iframe.contentWindow?.postMessage(
      { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'ui:mountSlot', payload: { slotId } },
      '*'
    );

    return () => {
      containerEl.removeEventListener('click', onClick);
      containerEl.removeEventListener('input', onInput);
      containerEl.removeEventListener('change', onChange);
      slotRenderTargets.delete(slotId);
      iframe.contentWindow?.postMessage(
        { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'ui:unmountSlot', payload: { slotId } },
        '*'
      );
    };
  };

  let bootResolve;
  let bootReject;
  const bootPromise = new Promise((res, rej) => {
    bootResolve = res;
    bootReject = rej;
  });

  const onMessage = async (ev) => {
    if (ev.source !== iframe.contentWindow) return;
    const msg = ev.data;
    if (!msg || (!msg.__byokspaceSandbox && !msg.__mosaicoderSandbox) || msg.token !== token) return;
    const p = msg.payload || {};

    switch (msg.type) {
      case 'iframe:loaded': {
        iframe.contentWindow?.postMessage(
          {
            __byokspaceHost: true,
            __mosaicoderHost: true,
            token,
            type: 'boot',
            payload: {
              rawCode: record.rawCode,
              state: {
                ...initialState,
                storage: storage.getAll()
              }
            }
          },
          '*'
        );
        break;
      }

      case 'boot:ready': {
        if (p.ok) bootResolve();
        else bootReject(new Error(p.error || i18nT('plugins.runtime.sandbox.sandboxStartFailed')));
        break;
      }

      case 'ui:missingPermission': {
        bridge.showToast?.(i18nT('plugins.runtime.sandbox.missingPermissionToast', { name: record.name, perm: p.perm }), 'warning');
        break;
      }

      case 'ui:showToast': {
        bridge.showToast?.(p.message, p.type);
        break;
      }

      case 'ui:slotRender': {
        const entry = slotRenderTargets.get(p.slotId);
        if (entry) {
          entry.lastHtml = p.html;
          if (entry.containerEl) {
            entry.containerEl.innerHTML = sanitizePluginHtml(p.html);
          }
        }
        break;
      }

      case 'ui:closeModal': {
        const entry = slotRenderTargets.get(p.slotId);
        entry?.closeModal?.();
        break;
      }

      case 'ui:registerSidebarTab': {
        if (!hasPerm('ui:sidebar', 'registerSidebarTab')) break;
        const unreg = bridge.registerSidebarTab?.(record.id, {
          id: p.id,
          title: p.title,
          icon: p.icon,
          render: (container) => renderSlotIntoHost(p.slotId, container)
        });
        if (unreg) slotUnregisterMap.set(p.slotId, unreg);
        break;
      }

      case 'ui:registerStageTab': {
        if (!hasPerm('ui:stage', 'registerStageTab')) break;
        const unreg = bridge.registerStageTab?.(record.id, {
          id: p.id,
          title: p.title,
          icon: p.icon,
          render: (container) => renderSlotIntoHost(p.slotId, container)
        });
        if (unreg) slotUnregisterMap.set(p.slotId, unreg);
        break;
      }

      case 'ui:registerSettingsPanel': {
        if (!hasPerm('ui:settings', 'registerSettingsPanel')) break;
        const unreg = bridge.registerSettingsPanel?.(record.id, {
          id: p.id,
          title: p.title,
          description: p.description,
          icon: p.icon,
          render: (container) => renderSlotIntoHost(p.slotId, container)
        });
        if (unreg) slotUnregisterMap.set(p.slotId, unreg);
        break;
      }

      case 'ui:openModal': {
        if (!hasPerm('ui:modal', 'openModal')) break;
        bridge.openCustomModal?.(record.id, {
          title: p.title,
          render: (container, closeModal) => renderSlotIntoHost(p.slotId, container, closeModal)
        });
        break;
      }

      case 'ui:registerHeaderAction': {
        if (!hasPerm('ui:header', 'registerHeaderAction')) break;
        const unreg = bridge.registerHeaderAction?.(record.id, {
          id: p.id,
          title: p.title,
          icon: p.icon,
          onClick: () =>
            iframe.contentWindow?.postMessage(
              { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'ui:invokeHeaderAction', payload: { actionId: p.actionId } },
              '*'
            )
        });
        if (unreg) slotUnregisterMap.set(p.actionId, unreg);
        break;
      }

      case 'ui:unregisterSlot':
      case 'ui:unregisterHeaderAction': {
        const key = p.slotId || p.actionId;
        const unreg = slotUnregisterMap.get(key);
        if (unreg) {
          unreg();
          slotUnregisterMap.delete(key);
        }
        break;
      }

      case 'editor:insertText':
        if (hasPerm('editor:write', 'insertText')) bridge.insertEditorText?.(p.text);
        break;
      case 'editor:replaceSelection':
        if (hasPerm('editor:write', 'replaceSelection')) bridge.replaceEditorSelection?.(p.text);
        break;
      case 'editor:replaceContent':
        if (hasPerm('editor:write', 'replaceContent')) bridge.replaceEditorContent?.(p.text);
        break;

      case 'chat:registerSlashCommand': {
        if (!hasPerm('chat:commands', 'registerSlashCommand')) break;
        const unreg = bridge.registerSlashCommand?.(record.id, {
          name: p.name,
          description: p.description,
          execute: (args, ctx) => invokeSandboxCallback('slash', p.handlerId, [args, ctx])
        });
        if (unreg) slotUnregisterMap.set(p.handlerId, unreg);
        break;
      }

      case 'chat:registerPromptContext': {
        if (!hasPerm('chat:context', 'injectPromptContext')) break;
        const unreg = bridge.registerPromptContext?.(record.id, (ctx) =>
          invokeSandboxCallback('promptContext', p.handlerId, [ctx])
        );
        if (unreg) slotUnregisterMap.set(p.handlerId, unreg);
        break;
      }

      case 'chat:registerWebSearchProvider': {
        if (!hasPerm('chat:websearch', 'registerWebSearchProvider')) break;
        const unreg = bridge.registerWebSearchProvider?.(record.id, {
          id: p.id,
          name: p.name,
          description: p.description,
          search: (query, opts) => invokeSandboxCallback('webSearch', p.handlerId, [query, { maxResults: opts?.maxResults }])
        });
        if (unreg) slotUnregisterMap.set(p.handlerId, unreg);
        break;
      }

      case 'ai:registerTool': {
        if (!hasPerm('ai:tools', 'registerTool')) break;
        const unreg = bridge.registerAiTool?.(record.id, {
          name: p.name,
          description: p.description,
          parameters: p.parameters,
          execute: (args, ctx) => invokeSandboxCallback('aiTool', p.handlerId, [args, ctx])
        });
        if (unreg) slotUnregisterMap.set(p.handlerId, unreg);
        break;
      }

      case 'image:registerPresetPack': {
        if (!hasPerm('image:generate', 'registerPresetPack')) break;
        const unreg = bridge.registerImagePresetPack?.(record.id, {
          id: p.id,
          name: p.name,
          presets: p.presets
        });
        if (unreg) slotUnregisterMap.set(p.packId, unreg);
        break;
      }

      case 'storage:set':
        if (hasPerm('storage', 'storage.set')) storage.set(p.key, p.value);
        break;
      case 'storage:remove':
        if (hasPerm('storage', 'storage.remove')) storage.remove(p.key);
        break;

      case 'events:on': {
        if (!hasPerm('events:listen', `on(${p.event})`)) break;
        const unreg = pluginBus.on(
          p.event,
          (data) =>
            iframe.contentWindow?.postMessage(
              { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'events:dispatch', payload: { handlerId: p.handlerId, data } },
              '*'
            ),
          record.id
        );
        slotUnregisterMap.set(p.handlerId, unreg);
        break;
      }

      case 'events:off': {
        const unreg = slotUnregisterMap.get(p.handlerId);
        if (unreg) {
          unreg();
          slotUnregisterMap.delete(p.handlerId);
        }
        break;
      }

      case 'events:emit':
        if (hasPerm('events:emit', `emit(${p.event})`)) pluginBus.emit(p.event, p.data);
        break;

      case 'callback:result': {
        const pending = pendingCallbacks.get(p.reqId);
        if (pending) {
          pendingCallbacks.delete(p.reqId);
          if (p.error) pending.reject(new Error(p.error));
          else pending.resolve(p.result);
        }
        break;
      }

      case 'rpc:request': {
        const { rpcId, method, args } = p;
        try {
          let result = null;
          if (method === 'workspace.readFile') {
            if (!hasPerm('workspace:read', 'readFile')) throw new Error(i18nT('plugins.runtime.sandbox.missingPermission', { perm: 'workspace:read' }));
            result = await bridge.readWorkspaceFile?.(args?.path);
          } else if (method === 'workspace.writeFile') {
            if (!hasPerm('workspace:write', 'writeFile')) throw new Error(i18nT('plugins.runtime.sandbox.missingPermission', { perm: 'workspace:write' }));
            result = await bridge.writeWorkspaceFile?.(args?.path, args?.content, record.name);
          } else if (method === 'ai.complete') {
            if (!hasPerm('ai:invoke', 'ai.complete')) throw new Error(i18nT('plugins.runtime.sandbox.missingPermission', { perm: 'ai:invoke' }));
            result = await bridge.invokeAiComplete?.(record.id, args);
          } else if (method === 'ai.stream') {
            if (!hasPerm('ai:invoke', 'ai.stream')) throw new Error(i18nT('plugins.runtime.sandbox.missingPermission', { perm: 'ai:invoke' }));
            result = await bridge.invokeAiStream?.(record.id, {
              ...args,
              onDelta: (text) =>
                iframe.contentWindow?.postMessage(
                  { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'ai:streamDelta', payload: { streamId: args.streamId, text } },
                  '*'
                )
            });
          } else if (method === 'image.generate') {
            if (!hasPerm('image:generate', 'image.generate')) throw new Error(i18nT('plugins.runtime.sandbox.missingPermission', { perm: 'image:generate' }));
            const items = await bridge.invokeImageGenerate?.(record.id, args);
            result = (items || []).map(({ blob: _b, ...rest }) => rest);
          } else if (method === 'license.verify') {
            const cleanKey = String(args?.licenseKey || '').trim();
            if (!cleanKey) {
              result = { valid: false, status: 'invalid', error: i18nT('plugins.runtime.sandbox.missingLicenseKey') };
            } else {
              const res = await fetch('/api/verify-license', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  licenseKey: cleanKey,
                  provider: args?.provider || 'lemonsqueezy',
                  productId: args?.productId || '',
                  instanceName: args?.instanceName || 'Byokspace Browser'
                })
              });
              const data = await res.json().catch(() => ({ valid: false, error: i18nT('plugins.runtime.sandbox.invalidServerResponse') }));
              result = {
                valid: Boolean(data?.valid),
                provider: args?.provider || 'lemonsqueezy',
                status: data?.status || (data?.valid ? 'active' : 'invalid'),
                expiresAt: data?.expiresAt || null,
                verifiedAt: new Date().toISOString(),
                keyPreview: cleanKey.length > 8 ? `${cleanKey.slice(0, 4)}...${cleanKey.slice(-4)}` : '****',
                error: data?.error || null
              };
              if (result.valid) {
                storage.set('__byokspace_license', result);
                storage.set('__mosaicoder_license', result);
              }
            }
          } else {
            throw new Error(i18nT('plugins.runtime.sandbox.unknownRpcMethod', { method }));
          }

          iframe.contentWindow?.postMessage(
            { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'rpc:response', payload: { rpcId, result } },
            '*'
          );
        } catch (err) {
          iframe.contentWindow?.postMessage(
            { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'rpc:response', payload: { rpcId, error: err.message } },
            '*'
          );
        }
        break;
      }
    }
  };

  window.addEventListener('message', onMessage);
  iframe.srcdoc = buildSandboxSrcDoc(token, 'runtime');
  document.body.appendChild(iframe);

  return {
    ready: bootPromise,
    syncState: (nextState) => {
      iframe.contentWindow?.postMessage(
        { __byokspaceHost: true, __mosaicoderHost: true, token, type: 'syncState', payload: nextState },
        '*'
      );
    },
    destroy: () => {
      try {
        iframe.contentWindow?.postMessage({ __byokspaceHost: true, __mosaicoderHost: true, token, type: 'deactivate' }, '*');
      } catch {}
      window.removeEventListener('message', onMessage);
      for (const unreg of slotUnregisterMap.values()) {
        try { unreg(); } catch {}
      }
      slotUnregisterMap.clear();
      slotRenderTargets.clear();
      pendingCallbacks.clear();
      iframe.remove();
    }
  };
}
