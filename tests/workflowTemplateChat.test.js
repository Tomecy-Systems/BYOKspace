import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isWorkflowJson, parseN8nWorkflow } from '../src/plugins/workflow-hub/adapters/n8nAdapter.js';
import { CURATED_WORKFLOW_TEMPLATES } from '../src/plugins/workflow-hub/workflowTemplates.js';
import { pluginBus } from '../src/plugins/pluginBus.js';

describe('Workflow Template & Chat Integration', () => {
  const nativeWorkflow = {
    name: 'Native VibeFlow Test',
    nodes: [
      {
        id: 'trig-1',
        type: 'triggerNode',
        position: { x: 50, y: 150 },
        data: { label: 'Start Trigger', triggerType: 'manual' }
      },
      {
        id: 'llm-1',
        type: 'llmNode',
        position: { x: 350, y: 150 },
        data: { label: 'KI Agent', model: 'gpt-4o-mini', prompt: 'Verarbeite: {{input}}' }
      },
      {
        id: 'file-1',
        type: 'fileNode',
        position: { x: 650, y: 150 },
        data: { label: 'Ergebnis', mode: 'write', filePath: 'out.txt' }
      }
    ],
    edges: [
      { id: 'e1', source: 'trig-1', target: 'llm-1' },
      { id: 'e2', source: 'llm-1', target: 'file-1' }
    ]
  };

  const n8nWorkflowJson = JSON.stringify({
    name: 'n8n Style Pipeline',
    nodes: [
      { id: 'n1', name: 'Start', type: 'n8n-nodes-base.manualTrigger', position: [100, 200] },
      { id: 'n2', name: 'OpenAI', type: '@n8n/n8n-nodes-langchain.agent', position: [400, 200] }
    ],
    connections: {
      'Start': { main: [[{ node: 'OpenAI', type: 'main', index: 0 }]] }
    }
  });

  describe('isWorkflowJson detector', () => {
    it('detects native VibeFlow workflow object and json string', () => {
      assert.equal(isWorkflowJson(nativeWorkflow), true);
      assert.equal(isWorkflowJson(JSON.stringify(nativeWorkflow)), true);
    });

    it('detects n8n workflow json string', () => {
      assert.equal(isWorkflowJson(n8nWorkflowJson), true);
    });

    it('detects workflow inside markdown code block fence', () => {
      const fenced = '```json\n' + JSON.stringify(nativeWorkflow) + '\n```';
      assert.equal(isWorkflowJson(fenced), true);
    });

    it('rejects non-workflow strings and non-workflow objects', () => {
      assert.equal(isWorkflowJson('const x = 42;'), false);
      assert.equal(isWorkflowJson('{ "foo": "bar", "count": 10 }'), false);
      assert.equal(isWorkflowJson(''), false);
      assert.equal(isWorkflowJson(null), false);
      assert.equal(isWorkflowJson(undefined), false);
    });
  });

  describe('parseN8nWorkflow enhancement for native and fenced workflows', () => {
    it('parses native workflow preserving native node types and edges', () => {
      const result = parseN8nWorkflow(nativeWorkflow);
      assert.equal(result.name, 'Native VibeFlow Test');
      assert.equal(result.nodes.length, 3);
      assert.equal(result.edges.length, 2);

      const trigger = result.nodes.find(n => n.id === 'trig-1');
      assert.equal(trigger.type, 'triggerNode');
      assert.equal(trigger.data.label, 'Start Trigger');

      const llm = result.nodes.find(n => n.id === 'llm-1');
      assert.equal(llm.type, 'llmNode');
      assert.equal(llm.data.model, 'gpt-4o-mini');

      const file = result.nodes.find(n => n.id === 'file-1');
      assert.equal(file.type, 'fileNode');
      assert.equal(file.data.filePath, 'out.txt');

      assert.equal(result.edges[0].source, 'trig-1');
      assert.equal(result.edges[0].target, 'llm-1');
    });

    it('parses fenced markdown workflow string smoothly', () => {
      const fenced = '```json\n' + n8nWorkflowJson + '\n```';
      const result = parseN8nWorkflow(fenced);
      assert.equal(result.name, 'n8n Style Pipeline');
      assert.equal(result.nodes.length, 2);
      assert.equal(result.edges.length, 1);
    });
  });

  describe('CURATED_WORKFLOW_TEMPLATES validation', () => {
    it('provides all 5 curated templates with valid nodes and connected edges', () => {
      assert.ok(CURATED_WORKFLOW_TEMPLATES.length >= 5);

      for (const tpl of CURATED_WORKFLOW_TEMPLATES) {
        assert.ok(tpl.id, 'Template must have an id');
        assert.ok(tpl.title, 'Template must have a title');
        assert.ok(tpl.description, 'Template must have a description');
        assert.ok(tpl.workflow, 'Template must contain a workflow');

        const wf = tpl.workflow;
        assert.ok(Array.isArray(wf.nodes) && wf.nodes.length >= 2, `${tpl.id} should have at least 2 nodes`);
        assert.ok(Array.isArray(wf.edges) && wf.edges.length >= 1, `${tpl.id} should have at least 1 edge`);

        const nodeIds = new Set(wf.nodes.map(n => n.id));
        assert.equal(nodeIds.size, wf.nodes.length, `${tpl.id} has duplicate node ids`);

        for (const edge of wf.edges) {
          assert.ok(nodeIds.has(edge.source), `${tpl.id}: edge source ${edge.source} not in nodes`);
          assert.ok(nodeIds.has(edge.target), `${tpl.id}: edge target ${edge.target} not in nodes`);
        }
      }
    });
  });

  describe('PluginEventBus workflow communication bridge', () => {
    it('successfully delivers workflow:import event', (t, done) => {
      const testData = { name: 'Bus Test Flow', nodes: [{ id: '1' }], edges: [] };

      const unsub = pluginBus.on('workflow:import', (received) => {
        assert.equal(received.name, 'Bus Test Flow');
        unsub();
        done();
      });

      pluginBus.emit('workflow:import', testData);
    });

    it('successfully delivers workflow:openCreator event', (t, done) => {
      const unsub = pluginBus.on('workflow:openCreator', (payload) => {
        assert.equal(payload.prompt, 'Refactoring Pipeline');
        unsub();
        done();
      });

      pluginBus.emit('workflow:openCreator', { prompt: 'Refactoring Pipeline' });
    });
  });
});
