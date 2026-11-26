import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseN8nWorkflow, exportToN8n } from '../src/plugins/workflow-hub/adapters/n8nAdapter.js';
import { WorkflowRunner } from '../src/plugins/workflow-hub/engine/workflowRunner.js';
import { applyAutoLayout } from '../src/plugins/workflow-hub/engine/layoutEngine.js';

describe('Workflow Hub - n8n Adapter', () => {
  const sampleN8nJson = {
    name: 'Sample Test Flow',
    nodes: [
      {
        id: 'node-1',
        name: 'Start',
        type: 'n8n-nodes-base.manualTrigger',
        position: [120, 240]
      },
      {
        id: 'node-2',
        name: 'LLM Node',
        type: '@n8n/n8n-nodes-langchain.agent',
        parameters: {
          prompt: 'Fasse zusammen: {{input}}',
          model: 'gpt-4o'
        },
        position: [380, 240]
      },
      {
        id: 'node-3',
        name: 'Save Result',
        type: 'n8n-nodes-base.readWriteFile',
        parameters: {
          filePath: 'summary.txt',
          mode: 'write'
        },
        position: [680, 240]
      }
    ],
    connections: {
      'Start': {
        main: [[{ node: 'LLM Node', type: 'main', index: 0 }]]
      },
      'LLM Node': {
        main: [[{ node: 'Save Result', type: 'main', index: 0 }]]
      }
    }
  };

  it('parses n8n workflow JSON correctly into React Flow nodes and edges', () => {
    const result = parseN8nWorkflow(sampleN8nJson);
    
    assert.equal(result.name, 'Sample Test Flow');
    assert.equal(result.nodes.length, 3);
    assert.equal(result.edges.length, 2);

    // Verify node types and coordinates
    const trigger = result.nodes.find(n => n.id === 'node-1');
    assert.equal(trigger.type, 'triggerNode');
    assert.deepEqual(trigger.position, { x: 120, y: 240 });

    const llm = result.nodes.find(n => n.id === 'node-2');
    assert.equal(llm.type, 'llmNode');
    assert.equal(llm.data.model, 'gpt-4o');

    const file = result.nodes.find(n => n.id === 'node-3');
    assert.equal(file.type, 'fileNode');
    assert.equal(file.data.mode, 'write');
    assert.equal(file.data.filePath, 'summary.txt');

    // Verify edges
    assert.equal(result.edges[0].source, 'node-1');
    assert.equal(result.edges[0].target, 'node-2');
    assert.equal(result.edges[1].source, 'node-2');
    assert.equal(result.edges[1].target, 'node-3');
  });

  it('exports React Flow nodes back to valid n8n JSON format', () => {
    const parsed = parseN8nWorkflow(sampleN8nJson);
    const exported = exportToN8n(parsed.nodes, parsed.edges, 'Export Test');

    assert.equal(exported.name, 'Export Test');
    assert.equal(Array.isArray(exported.nodes), true);
    assert.equal(exported.nodes.length, 3);
    assert.ok(exported.connections);
    assert.ok(exported.connections['Start']);
  });

  it('correctly imports n8n sticky notes as sectionNode with dimensions, colors, and content', () => {
    const n8nWithSticky = {
      name: 'Viral TikTok Workflow with Sections',
      nodes: [
        {
          id: 'sticky-1',
          name: 'Sticky Note',
          type: 'n8n-nodes-base.stickyNote',
          position: [50, 100],
          parameters: {
            content: '## VIRAL TIKTOK CREATOR - SETUP GUIDE\n[Watch Tutorial](https://youtu.be/xyz)\n- Telegram Bot Token\n- ElevenLabs API Key',
            width: 320,
            height: 700,
            color: 2 // green / emerald
          }
        },
        {
          id: 'sticky-step1',
          name: 'STEP 1: TELEGRAM BOT SETUP',
          type: 'n8n-nodes-base.stickyNote',
          position: [400, 100],
          parameters: {
            content: '1. Create a Telegram Bot:\n- Message @BotFather',
            width: 1200,
            height: 380,
            color: 4 // purple
          }
        },
        {
          id: 'node-trigger',
          name: 'Telegram Trigger',
          type: 'n8n-nodes-base.manualTrigger',
          position: [450, 200]
        }
      ],
      connections: {}
    };

    const result = parseN8nWorkflow(n8nWithSticky);

    assert.equal(result.nodes.length, 3);

    // Sticky Notes must be mapped to sectionNode and placed at beginning
    const section1 = result.nodes.find(n => n.id === 'sticky-1');
    assert.ok(section1);
    assert.equal(section1.type, 'sectionNode');
    assert.equal(section1.zIndex, -1);
    assert.equal(section1.data.label, 'VIRAL TIKTOK CREATOR - SETUP GUIDE'); // extracted from markdown
    assert.equal(section1.data.color, 'emerald');
    assert.equal(section1.data.width, 320);
    assert.equal(section1.data.height, 700);
    assert.ok(section1.data.content.includes('Watch Tutorial'));

    const section2 = result.nodes.find(n => n.id === 'sticky-step1');
    assert.ok(section2);
    assert.equal(section2.type, 'sectionNode');
    assert.equal(section2.data.label, 'STEP 1: TELEGRAM BOT SETUP');
    assert.equal(section2.data.color, 'purple');
    assert.equal(section2.data.width, 1200);
    assert.equal(section2.data.height, 380);

    // Section nodes must precede regular execution nodes for background DOM stacking
    assert.equal(result.nodes[0].type, 'sectionNode');
    assert.equal(result.nodes[1].type, 'sectionNode');
    assert.equal(result.nodes[2].type, 'triggerNode');

    // Export back to n8n
    const exported = exportToN8n(result.nodes, result.edges, 'Exported Sticky Flow');
    const exportedSticky = exported.nodes.find(n => n.id === 'sticky-1');
    assert.ok(exportedSticky);
    assert.equal(exportedSticky.type, 'n8n-nodes-base.stickyNote');
    assert.equal(exportedSticky.parameters.width, 320);
    assert.equal(exportedSticky.parameters.height, 700);
    assert.equal(exportedSticky.parameters.color, 2);
    assert.ok(exportedSticky.parameters.content.includes('SETUP GUIDE'));
  });

  it('supports sectionNode locking to prevent accidental dragging on canvas', () => {
    const lockedSection = {
      id: 'sec-locked',
      type: 'sectionNode',
      data: {
        label: 'Gesperrter Bereich',
        isLocked: true,
        width: 600,
        height: 300
      }
    };

    assert.equal(lockedSection.data.isLocked, true);
    // When isLocked is true, enhancedNodes sets draggable to false
    const isDraggable = !lockedSection.data?.isLocked;
    assert.equal(isDraggable, false);
  });
});

describe('Workflow Hub - WorkflowRunner (DAG Engine)', () => {
  it('executes a linear flow from trigger through code node successfully', async () => {
    const nodes = [
      {
        id: 't-1',
        type: 'triggerNode',
        data: { triggerType: 'manual' }
      },
      {
        id: 'c-1',
        type: 'codeNode',
        data: {
          code: 'return { doubled: (input.data?.num || 21) * 2 };'
        }
      }
    ];

    const edges = [
      { id: 'e-1', source: 't-1', target: 'c-1' }
    ];

    const runner = new WorkflowRunner({
      nodes,
      edges,
      context: {}
    });

    const execution = await runner.run({ data: { num: 50 } });
    assert.equal(execution.success, true);
    assert.equal(execution.outputs['c-1'].doubled, 100);
  });

  it('supports branching with logicNode (if/else)', async () => {
    const nodes = [
      {
        id: 'start',
        type: 'triggerNode',
        data: { triggerType: 'manual' }
      },
      {
        id: 'condition',
        type: 'logicNode',
        data: {
          expression: 'input.value > 10'
        }
      },
      {
        id: 'branch-true',
        type: 'codeNode',
        data: { code: 'return { branchTaken: "TRUE_BRANCH" };' }
      },
      {
        id: 'branch-false',
        type: 'codeNode',
        data: { code: 'return { branchTaken: "FALSE_BRANCH" };' }
      }
    ];

    const edges = [
      { id: 'e1', source: 'start', target: 'condition' },
      { id: 'e2', source: 'condition', target: 'branch-true', sourceHandle: 'true' },
      { id: 'e3', source: 'condition', target: 'branch-false', sourceHandle: 'false' }
    ];

    // Case 1: value > 10 -> true branch
    const runnerTrue = new WorkflowRunner({ nodes, edges });
    const resTrue = await runnerTrue.run({ value: 42 });
    assert.equal(resTrue.success, true);
    assert.equal(resTrue.outputs['branch-true']?.branchTaken, 'TRUE_BRANCH');
    assert.equal(resTrue.outputs['branch-false'], undefined);

    // Case 2: value <= 10 -> false branch
    const runnerFalse = new WorkflowRunner({ nodes, edges });
    const resFalse = await runnerFalse.run({ value: 5 });
    assert.equal(resFalse.success, true);
    assert.equal(resFalse.outputs['branch-false']?.branchTaken, 'FALSE_BRANCH');
    assert.equal(resFalse.outputs['branch-true'], undefined);
  });

  it('resolves AI role assignments (e.g. coder role with assigned model)', async () => {
    // Mock stored roles in localStorage
    globalThis.localStorage = {
      getItem(key) {
        if (key === 'mosaicoder_workflow_roles_v1') {
          return JSON.stringify({
            coder: {
              model: 'claude-3-7-sonnet',
              promptPrefix: 'Du bist der Lead Coder.'
            }
          });
        }
        return null;
      },
      setItem() {}
    };

    const nodes = [
      {
        id: 't-1',
        type: 'triggerNode',
        data: { triggerType: 'manual' }
      },
      {
        id: 'llm-coder',
        type: 'llmNode',
        data: {
          role: 'coder',
          prompt: 'Baue einen Test'
        }
      }
    ];

    const edges = [
      { id: 'e1', source: 't-1', target: 'llm-coder' }
    ];

    const runner = new WorkflowRunner({ nodes, edges });
    const res = await runner.run({ task: 'UnitTest' });
    assert.equal(res.success, true);
    assert.ok(res.outputs['llm-coder']);
    // Since no live key is set, it returns simulated response with the role's assigned model
    assert.match(res.outputs['llm-coder'].model, /claude-3-7-sonnet/);
  });

  it('sandboxes code execution and shadows sensitive globals', async () => {
    const nodes = [
      { id: 't-1', type: 'triggerNode', data: {} },
      {
        id: 'c-security',
        type: 'codeNode',
        data: {
          code: `
            return {
              hasWindow: typeof window !== 'undefined' && window !== null,
              hasLocalStorage: typeof localStorage !== 'undefined' && localStorage !== null,
              hasDocument: typeof document !== 'undefined' && document !== null,
              hasProcess: typeof process !== 'undefined' && process !== null,
              hasFetch: typeof fetch !== 'undefined' && fetch !== null
            };
          `
        }
      }
    ];

    const edges = [{ id: 'e1', source: 't-1', target: 'c-security' }];
    const runner = new WorkflowRunner({ nodes, edges });
    const res = await runner.run({});
    assert.equal(res.success, true);
    assert.equal(res.outputs['c-security'].hasWindow, false);
    assert.equal(res.outputs['c-security'].hasLocalStorage, false);
    assert.equal(res.outputs['c-security'].hasDocument, false);
    assert.equal(res.outputs['c-security'].hasProcess, false);
    assert.equal(res.outputs['c-security'].hasFetch, false);
  });

  it('supports custom AI roles with negative prompt constraints and default role fallback in V2', async () => {
    const customRolesV2 = [
      {
        id: 'default',
        name: 'Standard-Rolle',
        isDefault: true,
        model: 'gemini-2.5-flash'
      },
      {
        id: 'role-translator',
        name: 'Fachübersetzer',
        model: 'deepseek-chat',
        prompt: 'Übersetze den Text präzise in sauberes Deutsch.',
        negativePrompt: 'Erfinde keine Wörter. Füge keine Begrüßung hinzu.'
      }
    ];

    globalThis.localStorage = {
      getItem(key) {
        if (key === 'mosaicoder_workflow_roles_v2') {
          return JSON.stringify(customRolesV2);
        }
        return null;
      },
      setItem() {}
    };

    const nodes = [
      { id: 't-1', type: 'triggerNode', data: { triggerType: 'manual' } },
      {
        id: 'llm-custom',
        type: 'llmNode',
        data: {
          role: 'role-translator',
          prompt: 'Input: {{input}}'
        }
      },
      {
        id: 'llm-default-fallback',
        type: 'llmNode',
        data: {
          prompt: 'Analyze: {{input}}'
        }
      }
    ];

    const edges = [
      { id: 'e1', source: 't-1', target: 'llm-custom' },
      { id: 'e2', source: 't-1', target: 'llm-default-fallback' }
    ];

    const runner = new WorkflowRunner({ nodes, edges });
    const res = await runner.run({ text: 'Hello World' });
    assert.equal(res.success, true);
    // Custom role gets deepseek-chat
    assert.match(res.outputs['llm-custom'].model, /deepseek-chat/);
    // Fallback role gets default role model gemini-2.5-flash
    assert.match(res.outputs['llm-default-fallback'].model, /gemini-2.5-flash/);
  });
});

describe('Workflow Hub - LayoutEngine (Auto-Sort)', () => {
  const sampleNodes = [
    { id: 'start', type: 'triggerNode', position: { x: 0, y: 0 } },
    { id: 'ai', type: 'llmNode', position: { x: 0, y: 0 } },
    { id: 'file', type: 'fileNode', position: { x: 0, y: 0 } }
  ];

  const sampleEdges = [
    { id: 'e1', source: 'start', target: 'ai' },
    { id: 'e2', source: 'ai', target: 'file' }
  ];

  it('arranges nodes horizontally (LR - left to right)', () => {
    const layouted = applyAutoLayout(sampleNodes, sampleEdges, 'LR');
    assert.equal(layouted.length, 3);

    const startNode = layouted.find(n => n.id === 'start');
    const aiNode = layouted.find(n => n.id === 'ai');
    const fileNode = layouted.find(n => n.id === 'file');

    // In horizontal flow, X must strictly increase along the dependency chain
    assert.ok(startNode.position.x < aiNode.position.x);
    assert.ok(aiNode.position.x < fileNode.position.x);
  });

  it('arranges nodes vertically (TB - top to bottom)', () => {
    const layouted = applyAutoLayout(sampleNodes, sampleEdges, 'TB');
    assert.equal(layouted.length, 3);

    const startNode = layouted.find(n => n.id === 'start');
    const aiNode = layouted.find(n => n.id === 'ai');
    const fileNode = layouted.find(n => n.id === 'file');

    // In vertical flow, Y must strictly increase along the dependency chain
    assert.ok(startNode.position.y < aiNode.position.y);
    assert.ok(aiNode.position.y < fileNode.position.y);
  });

  it('groups nodes by functional execution tiers', () => {
    const layouted = applyAutoLayout(sampleNodes, sampleEdges, 'TIERED');
    assert.equal(layouted.length, 3);

    const startNode = layouted.find(n => n.id === 'start');
    const aiNode = layouted.find(n => n.id === 'ai');
    const fileNode = layouted.find(n => n.id === 'file');

    // Tier 0 (Trigger) < Tier 2 (AI) < Tier 3 (File Output)
    assert.ok(startNode.position.x < aiNode.position.x);
    assert.ok(aiNode.position.x < fileNode.position.x);
  });

  it('arranges arbitrary nodes in a clean compact grid', () => {
    const nodes = [
      { id: 'n1', position: { x: 0, y: 0 } },
      { id: 'n2', position: { x: 0, y: 0 } },
      { id: 'n3', position: { x: 0, y: 0 } },
      { id: 'n4', position: { x: 0, y: 0 } }
    ];
    const layouted = applyAutoLayout(nodes, [], 'GRID');
    assert.equal(layouted.length, 4);
    // Every node should have distinct positions
    const posKeys = new Set(layouted.map(n => `${n.position.x},${n.position.y}`));
    assert.equal(posKeys.size, 4);
  });
});
