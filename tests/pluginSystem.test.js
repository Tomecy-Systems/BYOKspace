import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Minimal in-memory localStorage mock for Node test environment
function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    }
  };
}

globalThis.localStorage = createMemoryStorage();

const { validatePlugin, PLUGIN_PERMISSIONS } = await import('../src/plugins/pluginTypes.js');
const { PluginEventBus } = await import('../src/plugins/pluginBus.js');
const { PluginStorage } = await import('../src/plugins/pluginStorage.js');
const { createPluginAPI } = await import('../src/plugins/pluginAPI.js');
const { loadPluginFromSource } = await import('../src/plugins/pluginLoader.js');
const { PluginManager } = await import('../src/plugins/pluginManager.js');
const { sanitizePluginHtml } = await import('../src/plugins/pluginSandbox.js');

describe('validatePlugin', () => {
  it('accepts a valid manifest with optional Phase 3 fields', () => {
    const res = validatePlugin({
      id: 'com.byokspace.sample',
      name: 'Sample Plugin',
      version: '1.2.0',
      pricing: 'pro',
      homepage: 'https://example.com',
      updateUrl: 'https://example.com/plugin.js',
      minAppVersion: '2.5.0',
      tags: ['Editor', 'Pro'],
      permissions: [PLUGIN_PERMISSIONS.EDITOR_READ],
      activate() {}
    });
    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, []);
  });

  it('rejects invalid id, pricing, updateUrl, and missing activate', () => {
    const res = validatePlugin({
      id: 'bad id!',
      name: '',
      pricing: 'enterprise',
      updateUrl: 'ftp://invalid',
      tags: 'not-an-array'
    });
    assert.equal(res.valid, false);
    assert.ok(res.errors.length >= 5);
  });
});

describe('PluginEventBus', () => {
  it('emits events, isolates handler errors, and clears by pluginId', () => {
    const bus = new PluginEventBus();
    const received = [];

    bus.on('file:save', () => { throw new Error('boom'); }, 'plugin.a');
    bus.on('file:save', (d) => received.push(['b', d.path]), 'plugin.b');

    bus.emit('file:save', { path: 'src/App.jsx' });
    assert.deepEqual(received, [['b', 'src/App.jsx']]);

    bus.clearForPlugin('plugin.b');
    bus.emit('file:save', { path: 'src/Other.jsx' });
    assert.equal(received.length, 1);
  });
});

describe('PluginStorage', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it('isolates data per pluginId and supports getAll + clear', () => {
    const s1 = new PluginStorage('plugin.one');
    const s2 = new PluginStorage('plugin.two');

    s1.set('token', { a: 1 });
    s2.set('token', { a: 2 });

    assert.deepEqual(s1.get('token'), { a: 1 });
    assert.deepEqual(s2.get('token'), { a: 2 });
    assert.deepEqual(s1.getAll(), { token: { a: 1 } });

    s1.clear();
    assert.equal(s1.get('token', null), null);
    assert.deepEqual(s2.get('token'), { a: 2 });
  });
});

describe('createPluginAPI permission enforcement', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it('blocks unauthorized calls and forwards authorized calls to bridge', async () => {
    const calls = [];
    const bridge = {
      showToast: (msg, type) => calls.push(['toast', msg, type]),
      getActiveFile: () => ({ name: 'a.js', path: 'a.js', content: 'x' }),
      getEditorSelection: () => ({ text: 'x', from: 0, to: 1, line: 1, col: 1 }),
      insertEditorText: (t) => calls.push(['insert', t]),
      registerStageTab: (id, cfg) => { calls.push(['stage', id, cfg.id]); return () => {}; },
      invokeAiComplete: async (id, opts) => ({ content: `ok:${opts.prompt}` }),
      invokeImageGenerate: async (id, opts) => [{ id: 1, prompt: opts.prompt }]
    };

    const restrictedApi = createPluginAPI({ id: 'p.restricted', name: 'Restricted', permissions: [] }, bridge);
    assert.equal(restrictedApi.editor.getActiveFile(), null);
    assert.equal(restrictedApi.editor.getSelection(), null);
    restrictedApi.editor.insertText('abc');
    restrictedApi.storage.set('k', 'v');
    assert.equal(restrictedApi.storage.get('k', 'fallback'), 'fallback');
    await assert.rejects(() => restrictedApi.ai.complete({ prompt: 'hi' }), /ai:invoke/);
    await assert.rejects(() => restrictedApi.image.generate({ prompt: 'cat' }), /image:generate/);
    assert.equal(calls.some(c => c[0] === 'insert' || c[0] === 'stage'), false);

    const grantedApi = createPluginAPI(
      {
        id: 'p.granted',
        name: 'Granted',
        permissions: [
          PLUGIN_PERMISSIONS.EDITOR_READ,
          PLUGIN_PERMISSIONS.EDITOR_WRITE,
          PLUGIN_PERMISSIONS.UI_STAGE,
          PLUGIN_PERMISSIONS.AI_INVOKE,
          PLUGIN_PERMISSIONS.IMAGE_GENERATE,
          PLUGIN_PERMISSIONS.STORAGE
        ]
      },
      bridge
    );

    assert.equal(grantedApi.editor.getActiveFile().name, 'a.js');
    assert.equal(grantedApi.editor.getSelection().text, 'x');
    grantedApi.editor.insertText('hello');
    grantedApi.ui.registerStageTab({ id: 'diff', title: 'Diff', render: () => {} });
    grantedApi.storage.set('k', 42);
    assert.equal(grantedApi.storage.get('k'), 42);
    const aiRes = await grantedApi.ai.complete({ prompt: 'test' });
    assert.equal(aiRes.content, 'ok:test');
    const imgRes = await grantedApi.image.generate({ prompt: 'tree' });
    assert.equal(imgRes[0].prompt, 'tree');
    assert.ok(calls.some(c => c[0] === 'insert' && c[1] === 'hello'));
    assert.ok(calls.some(c => c[0] === 'stage' && c[2] === 'diff'));
  });
});

describe('loadPluginFromSource & PluginManager lifecycle', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it('loads CommonJS/object plugin code and manages install/toggle/uninstall', async () => {
    const registrations = [];
    const cleared = [];
    const bridge = {
      showToast: () => {},
      registerSidebarTab: (pluginId, cfg) => {
        registrations.push(`${pluginId}:${cfg.id}`);
        return () => cleared.push(`unreg:${pluginId}:${cfg.id}`);
      },
      clearPluginRegistrations: (pluginId) => cleared.push(`clear:${pluginId}`)
    };

    const code = `
      module.exports = {
        id: "com.test.demo",
        name: "Demo Plugin",
        version: "1.0.0",
        permissions: ["ui:sidebar", "storage"],
        activate(api) {
          api.storage.set("booted", true);
          api.ui.registerSidebarTab({ id: "panel", title: "Demo", render: () => {} });
        }
      };
    `;

    const loaded = await loadPluginFromSource(code);
    assert.equal(loaded.id, 'com.test.demo');

    const manager = new PluginManager(bridge);
    const record = await manager.install(code, 'catalog');

    assert.equal(record.status, 'active');
    assert.equal(record.verified, true);
    assert.equal(record.sandboxed, false);
    assert.deepEqual(registrations, ['com.test.demo:panel']);
    assert.equal(new PluginStorage('com.test.demo').get('booted'), true);

    await manager.toggle('com.test.demo');
    assert.equal(manager.plugins.get('com.test.demo').status, 'disabled');
    assert.ok(cleared.includes('clear:com.test.demo'));

    await manager.uninstall('com.test.demo', true);
    assert.equal(manager.plugins.has('com.test.demo'), false);
    assert.equal(new PluginStorage('com.test.demo').get('booted', null), null);
  });

  it('marks external non-byokspace plugins as sandboxed by default', async () => {
    const manager = new PluginManager({ showToast: () => {}, clearPluginRegistrations: () => {} });
    const extCode = `({ id: "thirdparty.tool", name: "3P", activate() {} })`;
    const record = await manager.install(extCode, 'url:https://example.com/tool.js');
    assert.equal(record.verified, false);
    assert.equal(record.sandboxed, true);
  });

  it('initializes core plugins, supports toggling and protects them from deletion', async () => {
    const stageRegistrations = [];
    const cleared = [];
    const bridge = {
      showToast: () => {},
      registerStageTab: (pluginId, cfg) => {
        stageRegistrations.push(`${pluginId}:${cfg.id}`);
        return () => {
          const idx = stageRegistrations.indexOf(`${pluginId}:${cfg.id}`);
          if (idx !== -1) stageRegistrations.splice(idx, 1);
        };
      },
      clearPluginRegistrations: (pluginId) => cleared.push(`clear:${pluginId}`)
    };

    const mockVideoPlugin = {
      id: 'com.byokspace.video-studio',
      name: 'Video Studio',
      version: '1.0.0',
      isCore: true,
      permissions: ['ui:stage', 'storage'],
      activate(api) {
        return api.ui.registerStageTab({
          id: 'video',
          title: 'Video',
          icon: 'Film'
        });
      }
    };

    const manager = new PluginManager(bridge);
    await manager.init([mockVideoPlugin]);

    const all = manager.getAll();
    const video = all.find(p => p.id === 'com.byokspace.video-studio');
    assert.ok(video);
    assert.equal(video.isCore, true);
    assert.equal(video.status, 'active');
    assert.equal(video.enabled, true);
    assert.deepEqual(stageRegistrations, ['com.byokspace.video-studio:video']);

    // Deaktivieren
    await manager.toggle('com.byokspace.video-studio');
    assert.equal(manager.plugins.get('com.byokspace.video-studio').status, 'disabled');
    assert.equal(manager.plugins.get('com.byokspace.video-studio').enabled, false);

    // Uninstall Versuch schützt Core-Plugin vor Löschung
    await manager.uninstall('com.byokspace.video-studio');
    assert.ok(manager.plugins.has('com.byokspace.video-studio'));
    assert.equal(manager.plugins.get('com.byokspace.video-studio').status, 'disabled');

    // Erneute Re-Aktivierung
    await manager.activatePlugin('com.byokspace.video-studio');
    assert.equal(manager.plugins.get('com.byokspace.video-studio').status, 'active');
    assert.equal(manager.plugins.get('com.byokspace.video-studio').enabled, true);
  });
});

describe('sanitizePluginHtml', () => {
  it('strips script tags, inline handlers, and javascript URLs while keeping data-m-id', () => {
    const dirty = `
      <div data-m-id="1" onclick="alert(1)">
        <script>fetch('https://evil.example')</script>
        <a href="javascript:alert(2)" data-m-id="2">Click</a>
        <button data-m-id="3" class="btn">OK</button>
      </div>
    `;
    const clean = sanitizePluginHtml(dirty);
    assert.equal(clean.includes('<script'), false);
    assert.equal(clean.includes('onclick'), false);
    assert.equal(clean.includes('javascript:'), false);
    assert.equal(clean.includes('data-m-id="3"'), true);
  });

  it('strips dangerous tags like form, embed, object, and non-image data URIs', () => {
    const dirty = `
      <form action="/login"><input name="user"/></form>
      <object data="evil.swf"></object>
      <embed src="evil.swf"></embed>
      <a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">Payload</a>
      <img src="data:image/png;base64,iVBORw0KGgo=" alt="Safe" />
    `;
    const clean = sanitizePluginHtml(dirty);
    assert.equal(clean.includes('<form'), false);
    assert.equal(clean.includes('<object'), false);
    assert.equal(clean.includes('<embed'), false);
    assert.equal(clean.includes('data:text/html'), false);
    assert.equal(clean.includes('data:image/png'), true);
  });
});
