import test from 'node:test';
import assert from 'node:assert/strict';

import { executeNode } from '../src/plugins/workflow-hub/engine/nodeExecutors.js';
import { WorkflowRunner } from '../src/plugins/workflow-hub/engine/workflowRunner.js';
import { CURATED_WORKFLOW_TEMPLATES } from '../src/plugins/workflow-hub/workflowTemplates.js';
import { pluginBus } from '../src/plugins/pluginBus.js';

test('Workflow Cross-Area Integration: Chat, Code & Images', async (t) => {

  await t.test('chatNode executor emits chat:incomingMessage with rendered text', async () => {
    let capturedEvent = null;
    const unsub = pluginBus.on('chat:incomingMessage', (data) => {
      capturedEvent = data;
    });

    const node = {
      type: 'chatNode',
      data: {
        mode: 'send',
        sender: 'IntegrationBot',
        template: 'Test-Update: {{input}}'
      }
    };

    const result = await executeNode(node, { text: 'Ergebnis aus Vorstufe' }, { workflowTitle: 'Test Workflow' });
    unsub();

    assert.equal(result.chatSent, true);
    assert.equal(result.sender, 'IntegrationBot');
    assert.equal(result.message, 'Test-Update: Ergebnis aus Vorstufe');
    assert.ok(capturedEvent);
    assert.equal(capturedEvent.text, 'Test-Update: Ergebnis aus Vorstufe');
    assert.equal(capturedEvent.sender, 'IntegrationBot');
  });

  await t.test('fileNode executor reads from active editor context', async () => {
    const node = {
      type: 'fileNode',
      data: {
        mode: 'read',
        useActiveEditor: true,
        filePath: '__active__'
      }
    };

    const mockContext = {
      activeFile: {
        path: 'src/components/MyEditor.jsx',
        name: 'MyEditor.jsx',
        content: 'export default function MyEditor() { return null; }'
      }
    };

    const result = await executeNode(node, {}, mockContext);
    assert.equal(result.source, 'activeEditor');
    assert.equal(result.path, 'src/components/MyEditor.jsx');
    assert.ok(result.content.includes('MyEditor'));
  });

  await t.test('fileNode executor writes directly to active editor context', async () => {
    let updatedPath = null;
    let updatedContent = null;

    const node = {
      type: 'fileNode',
      data: {
        mode: 'write',
        writeToActiveEditor: true,
        content: '/* GENERATED */\n{{input}}'
      }
    };

    const mockContext = {
      activeFilePath: 'src/App.jsx',
      updateFileContent: (path, content) => {
        updatedPath = path;
        updatedContent = content;
      }
    };

    const result = await executeNode(node, 'const a = 42;', mockContext);
    assert.equal(result.target, 'activeEditor');
    assert.equal(updatedPath, 'src/App.jsx');
    assert.equal(updatedContent, '/* GENERATED */\nconst a = 42;');
  });

  await t.test('studioNode executor generates image asset and notifies ImageStudio', async () => {
    let capturedImage = null;
    const unsub = pluginBus.on('image:generated', (img) => {
      capturedImage = img;
    });

    const node = {
      type: 'studioNode',
      data: {
        studioType: 'image',
        prompt: 'Futuristic Cyberpunk Skyline'
      }
    };

    const savedImages = [];
    const mockContext = {
      saveGeneratedImage: (img) => savedImages.push(img)
    };

    const result = await executeNode(node, {}, mockContext);
    unsub();

    assert.equal(result.studio, 'image');
    assert.equal(result.status, 'success');
    assert.ok(result.imageUrl.startsWith('data:image/') || result.imageUrl.startsWith('http'));
    assert.ok(capturedImage);
    assert.equal(capturedImage.prompt, 'Futuristic Cyberpunk Skyline');
    assert.equal(savedImages.length, 1);
  });

  await t.test('studioNode executor respects custom model and endpoint overrides', async () => {
    const node = {
      type: 'studioNode',
      data: {
        studioType: 'image',
        model: 'flux-kontext',
        endpointId: 'custom-ep-1',
        prompt: 'Neon Robot {{input}}'
      }
    };

    const savedImages = [];
    const mockContext = {
      endpoints: [
        { id: 'custom-ep-1', name: 'Custom AI', defaultImgModel: 'flux-kontext' }
      ],
      saveGeneratedImage: (img) => savedImages.push(img)
    };

    const result = await executeNode(node, { text: 'Portrait' }, mockContext);
    assert.equal(result.studio, 'image');
    assert.equal(result.model, 'flux-kontext');
    assert.equal(result.prompt, 'Neon Robot Portrait');
    assert.equal(savedImages.length, 1);
    assert.equal(savedImages[0].model, 'flux-kontext');
  });

  await t.test('llmNode executor respects selected model from card and endpoint overrides', async () => {
    const node = {
      type: 'llmNode',
      data: {
        model: 'claude-3-5-sonnet',
        endpointId: 'custom-chat-ep',
        prompt: 'Schreibe einen Testbericht: {{input}}'
      }
    };

    const mockContext = {
      endpoints: [
        { id: 'custom-chat-ep', name: 'Anthropic Hub', defaultModel: 'claude-3-5-sonnet' }
      ]
    };

    const result = await executeNode(node, 'System OK', mockContext);
    assert.ok(result.text.includes('claude-3-5-sonnet') || result.model.includes('claude-3-5-sonnet'));
  });

  await t.test('WorkflowRunner executes an end-to-end pipeline connecting Code, Studio & Chat', async () => {
    let chatMessageReceived = null;
    const unsub = pluginBus.on('chat:incomingMessage', (data) => {
      chatMessageReceived = data;
    });

    const nodes = [
      {
        id: 'n-trigger',
        type: 'triggerNode',
        data: { triggerType: 'manual' }
      },
      {
        id: 'n-code',
        type: 'fileNode',
        data: { mode: 'read', useActiveEditor: true, filePath: '__active__' }
      },
      {
        id: 'n-transform',
        type: 'codeNode',
        data: { code: 'return `Audited ${input.name || "File"}: Clean!`;' }
      },
      {
        id: 'n-chat',
        type: 'chatNode',
        data: { mode: 'send', sender: 'CI Bot', template: 'Status: {{input}}' }
      }
    ];

    const edges = [
      { id: 'e1', source: 'n-trigger', target: 'n-code' },
      { id: 'e2', source: 'n-code', target: 'n-transform' },
      { id: 'e3', source: 'n-transform', target: 'n-chat' }
    ];

    const runner = new WorkflowRunner({
      nodes,
      edges,
      context: {
        workflowTitle: 'CI Pipeline',
        activeFile: {
          name: 'App.jsx',
          path: 'src/App.jsx',
          content: 'export default function App() {}'
        }
      }
    });

    const outcome = await runner.run();
    unsub();

    assert.equal(outcome.success, true);
    assert.ok(chatMessageReceived);
    assert.equal(chatMessageReceived.text, 'Status: Audited App.jsx: Clean!');
    assert.equal(chatMessageReceived.sender, 'CI Bot');
  });

  await t.test('all CURATED_WORKFLOW_TEMPLATES include cross-area templates and valid connections', async () => {
    assert.ok(CURATED_WORKFLOW_TEMPLATES.length >= 7);
    const chatCode = CURATED_WORKFLOW_TEMPLATES.find(t => t.id === 'chat-code-sync');
    const imageChat = CURATED_WORKFLOW_TEMPLATES.find(t => t.id === 'image-studio-chat');

    assert.ok(chatCode, 'chat-code-sync template exists');
    assert.ok(imageChat, 'image-studio-chat template exists');

    assert.ok(chatCode.workflow.nodes.some(n => n.type === 'chatNode'));
    assert.ok(imageChat.workflow.nodes.some(n => n.type === 'studioNode'));
  });
});
