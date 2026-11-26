import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage if in node environment without window
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) || null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
}

import {
  getSavedWorkflows,
  saveWorkflow,
  getWorkflowById,
  deleteWorkflow,
  duplicateWorkflow,
  renameWorkflow,
  createWorkflowFromTemplate,
  getActiveWorkflowId,
  setActiveWorkflowId
} from '../src/plugins/workflow-hub/workflowStorage.js';
import { pluginBus } from '../src/plugins/pluginBus.js';

test('Workflow Storage & Management', async (t) => {
  localStorage.clear();

  await t.test('initializes default workflow when empty', () => {
    const list = getSavedWorkflows();
    assert.ok(Array.isArray(list));
    assert.ok(list.length >= 1);
    assert.equal(list[0].name, 'My First Workflow');
    assert.ok(list[0].nodes.length > 0);
  });

  await t.test('saves new workflow and emits workflow:saved', () => {
    let captured = null;
    const unsub = pluginBus.on('workflow:saved', (data) => {
      captured = data;
    });

    const newWf = saveWorkflow({
      name: 'Custom Marketing Flow',
      nodes: [{ id: 'n1', type: 'triggerNode' }],
      edges: []
    });

    unsub();

    assert.ok(newWf.id);
    assert.equal(newWf.name, 'Custom Marketing Flow');
    assert.equal(newWf.nodeCount, 1);
    assert.ok(captured);
    assert.equal(captured.id, newWf.id);

    const lookup = getWorkflowById(newWf.id);
    assert.ok(lookup);
    assert.equal(lookup.name, 'Custom Marketing Flow');
  });

  await t.test('updates existing workflow on save with same ID', () => {
    const original = saveWorkflow({
      name: 'Original Flow',
      nodes: [{ id: 'n1', type: 'triggerNode' }],
      edges: []
    });

    const updated = saveWorkflow({
      id: original.id,
      name: 'Updated Flow Name',
      nodes: [
        { id: 'n1', type: 'triggerNode' },
        { id: 'n2', type: 'llmNode' }
      ],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }]
    });

    assert.equal(updated.id, original.id);
    assert.equal(updated.name, 'Updated Flow Name');
    assert.equal(updated.nodeCount, 2);
    assert.equal(updated.edgeCount, 1);
  });

  await t.test('duplicates workflow', () => {
    const base = saveWorkflow({
      name: 'Pipeline Alpha',
      nodes: [{ id: 't1', type: 'triggerNode' }],
      edges: []
    });

    const copy = duplicateWorkflow(base.id);
    assert.ok(copy);
    assert.notEqual(copy.id, base.id);
    assert.equal(copy.name, 'Pipeline Alpha (Kopie)');
    assert.equal(copy.nodes.length, 1);
  });

  await t.test('renames workflow', () => {
    const wf = saveWorkflow({ name: 'Before Rename' });
    const renamed = renameWorkflow(wf.id, 'After Rename');
    assert.equal(renamed.name, 'After Rename');
    assert.equal(getWorkflowById(wf.id).name, 'After Rename');
  });

  await t.test('deletes workflow and emits workflow:deleted', () => {
    const wf = saveWorkflow({ name: 'To be deleted' });
    let deletedId = null;
    const unsub = pluginBus.on('workflow:deleted', ({ id }) => {
      deletedId = id;
    });

    const success = deleteWorkflow(wf.id);
    unsub();

    assert.equal(success, true);
    assert.equal(deletedId, wf.id);
    assert.equal(getWorkflowById(wf.id), null);
  });

  await t.test('creates workflow from curated template', () => {
    const created = createWorkflowFromTemplate('ki-code-review');
    assert.ok(created);
    assert.ok(created.nodes.length >= 3);
    assert.ok(created.edges.length >= 2);
  });

  await t.test('manages active workflow id', () => {
    setActiveWorkflowId('wf_active_test');
    assert.equal(getActiveWorkflowId(), 'wf_active_test');
    setActiveWorkflowId(null);
    assert.equal(getActiveWorkflowId(), null);
  });
});
