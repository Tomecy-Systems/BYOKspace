/**
 * Workflow Storage Service
 * Verwaltet das Speichern, Laden, Duplizieren und Löschen von Workflows im LocalStorage
 * und synchronisiert Änderungen über den PluginEventBus.
 */

import { pluginBus } from '../pluginBus.js';
import { CURATED_WORKFLOW_TEMPLATES } from './workflowTemplates.js';
import { t as i18nT } from '../../i18n/index.js';

const STORAGE_KEY = 'mosaicoder_saved_workflows';
const ACTIVE_ID_KEY = 'mosaicoder_active_workflow_id';

function buildDefaultWorkflow() {
  return {
    id: 'wf_default_1',
    name: i18nT('workflows.storage.defaultWorkflowName'),
    nodes: [
      {
        id: 'trigger-1',
        type: 'triggerNode',
        position: { x: 100, y: 180 },
        data: { label: i18nT('workflows.storage.startTriggerLabel'), triggerType: 'manual', status: 'idle' }
      },
      {
        id: 'llm-1',
        type: 'llmNode',
        position: { x: 400, y: 180 },
        data: {
          label: i18nT('workflows.storage.aiAssistantLabel'),
          model: 'gpt-4o-mini',
          prompt: i18nT('workflows.storage.aiAssistantPrompt'),
          status: 'idle'
        }
      },
      {
        id: 'chat-1',
        type: 'chatNode',
        position: { x: 700, y: 180 },
        data: {
          label: i18nT('workflows.storage.sendToChatLabel'),
          mode: 'send',
          sender: i18nT('workflows.storage.defaultSender'),
          template: i18nT('workflows.storage.defaultChatTemplate'),
          status: 'idle'
        }
      }
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'trigger-1',
        target: 'llm-1',
        type: 'deletable',
        animated: false,
        style: { strokeWidth: 2 }
      },
      {
        id: 'e2-3',
        source: 'llm-1',
        target: 'chat-1',
        type: 'deletable',
        animated: false,
        style: { strokeWidth: 2 }
      }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Liest alle gespeicherten Workflows aus
 */
export function getSavedWorkflows() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Beim ersten Aufruf mit dem Standard-Workflow initialisieren
      const initial = [buildDefaultWorkflow()];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    }
    return [buildDefaultWorkflow()];
  } catch (err) {
    console.warn('[WorkflowStorage] Fehler beim Laden der Workflows:', err);
    return [buildDefaultWorkflow()];
  }
}

/**
 * Holt einen einzelnen Workflow anhand seiner ID
 */
export function getWorkflowById(id) {
  if (!id) return null;
  const list = getSavedWorkflows();
  return list.find((w) => w.id === id) || null;
}

/**
 * Speichert oder aktualisiert einen Workflow
 */
export function saveWorkflow({ id, name, nodes = [], edges = [] }) {
  const list = getSavedWorkflows();
  const now = new Date().toISOString();
  const cleanNodes = (nodes || []).map((n) => ({
    ...n,
    data: { ...n.data, status: 'idle' }
  }));

  const existingIdx = id ? list.findIndex((w) => w.id === id) : -1;
  let savedItem;

  if (existingIdx >= 0) {
    savedItem = {
      ...list[existingIdx],
      name: name?.trim() || list[existingIdx].name || i18nT('workflows.storage.untitledWorkflow'),
      nodes: cleanNodes,
      edges,
      updatedAt: now,
      nodeCount: cleanNodes.length,
      edgeCount: edges.length
    };
    list[existingIdx] = savedItem;
  } else {
    savedItem = {
      id: id || `wf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name?.trim() || i18nT('workflows.storage.newWorkflow'),
      nodes: cleanNodes,
      edges,
      createdAt: now,
      updatedAt: now,
      nodeCount: cleanNodes.length,
      edgeCount: edges.length
    };
    list.unshift(savedItem);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    localStorage.setItem(ACTIVE_ID_KEY, savedItem.id);
  } catch (err) {
    console.error('[WorkflowStorage] Fehler beim Speichern im LocalStorage:', err);
  }

  pluginBus.emit('workflow:saved', savedItem);
  return savedItem;
}

/**
 * Löscht einen Workflow anhand seiner ID
 */
export function deleteWorkflow(id) {
  if (!id) return false;
  const list = getSavedWorkflows();
  const filtered = list.filter((w) => w.id !== id);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    if (getActiveWorkflowId() === id) {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch (err) {
    console.error('[WorkflowStorage] Fehler beim Löschen:', err);
  }

  pluginBus.emit('workflow:deleted', { id });
  return true;
}

/**
 * Dupliziert einen existierenden Workflow
 */
export function duplicateWorkflow(id) {
  const original = getWorkflowById(id);
  if (!original) return null;

  const now = new Date().toISOString();
  const cloned = {
    ...JSON.parse(JSON.stringify(original)),
    id: `wf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    name: `${original.name} (Kopie)`,
    createdAt: now,
    updatedAt: now
  };

  const list = getSavedWorkflows();
  list.unshift(cloned);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('[WorkflowStorage] Fehler beim Duplizieren:', err);
  }

  pluginBus.emit('workflow:saved', cloned);
  return cloned;
}

/**
 * Benennt einen Workflow um
 */
export function renameWorkflow(id, newName) {
  if (!id || !newName?.trim()) return null;
  const list = getSavedWorkflows();
  const target = list.find((w) => w.id === id);
  if (!target) return null;

  target.name = newName.trim();
  target.updatedAt = new Date().toISOString();

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('[WorkflowStorage] Fehler beim Umbenennen:', err);
  }

  pluginBus.emit('workflow:saved', target);
  return target;
}

/**
 * Erstellt einen Workflow aus einer kuratierten Vorlage
 */
export function createWorkflowFromTemplate(templateId) {
  const tpl = CURATED_WORKFLOW_TEMPLATES.find((t) => t.id === templateId) || CURATED_WORKFLOW_TEMPLATES[0];
  if (!tpl) return null;

  const wf = JSON.parse(JSON.stringify(tpl.workflow));
  return saveWorkflow({
    name: wf.name || tpl.title,
    nodes: wf.nodes,
    edges: wf.edges
  });
}

/**
 * Gibt die ID des aktuell aktiven/geladenen Workflows zurück
 */
export function getActiveWorkflowId() {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Setzt die aktive Workflow-ID
 */
export function setActiveWorkflowId(id) {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {}
}
