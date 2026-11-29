import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  useNodesState,
  useEdgesState,
  addEdge
} from '@xyflow/react';
import {
  Play,
  Square,
  Upload,
  Download,
  Trash2,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  BrainCircuit,
  Undo2,
  Redo2,
  X,
  Layout,
  Save
} from 'lucide-react';

import { useApp } from '../../../context/AppContext';
import { useTranslation } from '../../../context/I18nContext';
import { t as i18nT } from '../../../i18n/index.js';
import WorkflowCanvas from './WorkflowCanvas';
import NodePalette from './NodePalette';
import NodeConfigDrawer from './NodeConfigDrawer';
import ImportModal from './ImportModal';
import WorkflowModelRolesModal from './WorkflowModelRolesModal';
import WorkflowTemplateModal from '../../../components/Modals/WorkflowTemplateModal';
import LayoutDropdown from './LayoutDropdown';
import EdgeStyleDropdown from './EdgeStyleDropdown';
import { applyAutoLayout } from '../engine/layoutEngine';
import { WorkflowRunner } from '../engine/workflowRunner';
import { exportToN8n } from '../adapters/n8nAdapter';
import { CURATED_WORKFLOW_TEMPLATES } from '../workflowTemplates';
import { saveWorkflow, getActiveWorkflowId, setActiveWorkflowId } from '../workflowStorage';
import { pluginBus } from '../../pluginBus';

function getInitialNodes(translate = i18nT) {
  return [
    {
      id: 'trigger-1',
      type: 'triggerNode',
      position: { x: 80, y: 180 },
      data: {
        label: translate('workflows.studio.initialNodes.manualStart'),
        triggerType: 'manual',
        status: 'idle'
      }
    },
    {
      id: 'llm-1',
      type: 'llmNode',
      position: { x: 380, y: 180 },
      data: {
        label: translate('workflows.studio.initialNodes.ideaGenerator'),
        model: 'gpt-4o-mini',
        prompt: translate('workflows.studio.initialNodes.ideaPrompt'),
        status: 'idle'
      }
    },
    {
      id: 'file-1',
      type: 'fileNode',
      position: { x: 680, y: 180 },
      data: {
        label: translate('workflows.studio.initialNodes.saveResult'),
        mode: 'write',
        filePath: 'ideas.md',
        content: translate('workflows.studio.initialNodes.ideaContent'),
        status: 'idle'
      }
    }
  ];
}

const INITIAL_EDGES = [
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
    target: 'file-1',
    type: 'deletable',
    animated: false,
    style: { strokeWidth: 2 }
  }
];

export default function WorkflowStudioView() {
  const { t } = useTranslation();
  const {
    rootHandle,
    refreshFileTree,
    activeFile,
    activeFilePath,
    updateFileContent,
    openFileByPath,
    saveGeneratedImage,
    endpoints,
    primaryEndpointId
  } = useApp();

  const [currentWorkflowId, setCurrentWorkflowId] = useState(() => getActiveWorkflowId() || 'wf_default_1');
  const [workflowTitle, setWorkflowTitle] = useState(() => t('workflows.studio.defaultTitle'));
  const [nodes, setNodes, onNodesChange] = useNodesState(() => getInitialNodes(t));
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState(null);

  // Verbinder-Modus: 'n8n' (Standard wie im n8n-Original) oder 'smart' (Intelligente Umgehung)
  const [edgeRoutingMode, setEdgeRoutingMode] = useState(() => {
    try {
      return localStorage.getItem('workflow_edge_routing_mode') || 'n8n';
    } catch {
      return 'n8n';
    }
  });

  const sectionDragStartRef = useRef(null);

  const [isRunning, setIsRunning] = useState(false);
  const [runnerState, setRunnerState] = useState('idle'); // 'idle' | 'running' | 'success' | 'error'
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateModalInitialPrompt, setTemplateModalInitialPrompt] = useState('');
  const [showConsole, setShowConsole] = useState(true);
  const [logs, setLogs] = useState([]);

  // Undo / Redo History
  const historyRef = useRef({ past: [], future: [] });
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [lastDeletedNotification, setLastDeletedNotification] = useState(null);

  const runnerRef = useRef(null);

  const addLog = useCallback((message, type = 'info') => {
    setLogs(prev => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        time: new Date().toLocaleTimeString(),
        message,
        type
      }
    ]);
  }, []);

  // Snapshot vor Änderungen erfassen
  const pushSnapshot = useCallback((description = '') => {
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        historyRef.current.past.push({
          nodes: JSON.parse(JSON.stringify(currentNodes)),
          edges: JSON.parse(JSON.stringify(currentEdges)),
          description
        });
        if (historyRef.current.past.length > 50) {
          historyRef.current.past.shift();
        }
        historyRef.current.future = [];
        setCanUndo(true);
        setCanRedo(false);
        return currentEdges;
      });
      return currentNodes;
    });
  }, [setNodes, setEdges]);

  // Rückgängig (Undo)
  const handleUndo = useCallback(() => {
    if (historyRef.current.past.length === 0) return;
    const prev = historyRef.current.past.pop();
    
    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        historyRef.current.future.push({
          nodes: JSON.parse(JSON.stringify(currentNodes)),
          edges: JSON.parse(JSON.stringify(currentEdges)),
          description: prev.description
        });
        setCanRedo(true);
        setCanUndo(historyRef.current.past.length > 0);
        return prev.edges;
      });
      return prev.nodes;
    });

    setSelectedNodeId(null);
    setLastDeletedNotification(null);
    addLog(t('workflows.studio.logs.undo', { desc: prev.description || t('workflows.studio.logs.actionFallback') }), 'info');
  }, [setNodes, setEdges, addLog, t]);

  // Wiederholen (Redo)
  const handleRedo = useCallback(() => {
    if (historyRef.current.future.length === 0) return;
    const next = historyRef.current.future.pop();

    setNodes((currentNodes) => {
      setEdges((currentEdges) => {
        historyRef.current.past.push({
          nodes: JSON.parse(JSON.stringify(currentNodes)),
          edges: JSON.parse(JSON.stringify(currentEdges)),
          description: next.description
        });
        setCanUndo(true);
        setCanRedo(historyRef.current.future.length > 0);
        return next.edges;
      });
      return next.nodes;
    });

    setSelectedNodeId(null);
    addLog(t('workflows.studio.logs.redo', { desc: next.description || t('workflows.studio.logs.actionFallback') }), 'info');
  }, [setNodes, setEdges, addLog, t]);

  // Tastaturkürzel (Strg+Z / Strg+Y)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Auto-Dismiss Notification
  useEffect(() => {
    if (lastDeletedNotification) {
      const timer = setTimeout(() => {
        setLastDeletedNotification(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [lastDeletedNotification]);

  const handleApplyRolesToNodes = useCallback((roles) => {
    pushSnapshot(t('workflows.studio.logs.rolesApplied'));
    const roleMap = new Map();
    roles.forEach(r => roleMap.set(r.id, r));

    setNodes((nds) =>
      nds.map((n) => {
        if (n.type === 'llmNode' && n.data?.role) {
          const matched = roleMap.get(n.data.role);
          if (matched) {
            return {
              ...n,
              data: {
                ...n.data,
                model: matched.model || n.data.model,
                systemPrompt: matched.prompt || matched.promptPrefix || n.data.systemPrompt,
                endpointId: matched.endpointId || n.data.endpointId
              }
            };
          }
        }
        return n;
      })
    );
    addLog(t('workflows.studio.logs.rolesApplied'), 'success');
  }, [pushSnapshot, setNodes, addLog, t]);

  const onConnect = useCallback(
    (connection) => {
      pushSnapshot(t('workflows.studio.logs.edgeCreatedSnapshot'));
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'deletable',
            animated: false,
            style: { strokeWidth: 2 }
          },
          eds
        )
      );
    },
    [pushSnapshot, setEdges, t]
  );

  const onNodeClick = useCallback((event, node) => {
    setSelectedNodeId(node.id);
  }, []);

  const handleAddNodeAtPosition = useCallback((item, position) => {
    pushSnapshot(t('workflows.studio.logs.nodeAdded', { label: item.label || item.type }));
    const newId = `node_${Date.now()}`;
    const newNode = {
      id: newId,
      type: item.type,
      position: position || { x: 300, y: 200 },
      data: {
        ...item.data,
        status: 'idle'
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newId);
  }, [pushSnapshot, setNodes, t]);

  const handleAddNodeFromPalette = useCallback((item) => {
    handleAddNodeAtPosition(item, {
      x: 200 + Math.random() * 200,
      y: 150 + Math.random() * 150
    });
  }, [handleAddNodeAtPosition]);

  const handleUpdateNodeData = useCallback((nodeId, newData) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return { ...node, data: newData };
        }
        return node;
      })
    );
  }, [setNodes]);

  const handleDeleteNode = useCallback((nodeId) => {
    const node = nodes.find(n => n.id === nodeId);
    const nodeName = node?.data?.label || nodeId;
    pushSnapshot(t('workflows.studio.logs.nodeDeletedSnapshot', { name: nodeName }));
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedNodeId(null);
    setLastDeletedNotification({
      label: t('workflows.studio.logs.nodeDeletedLabel', { name: nodeName }),
      type: 'node'
    });
    addLog(t('workflows.studio.logs.nodeDeleted', { name: nodeName }), 'info');
  }, [nodes, pushSnapshot, setNodes, setEdges, addLog, t]);

  const handleDeleteEdge = useCallback((edgeId) => {
    pushSnapshot(t('workflows.studio.logs.edgeDeletedSnapshot'));
    setEdges((eds) => eds.filter((e) => e.id !== edgeId));
    setLastDeletedNotification({
      label: t('workflows.studio.logs.edgeDeletedLabel'),
      type: 'edge'
    });
    addLog(t('workflows.studio.logs.edgeDeleted'), 'info');
  }, [pushSnapshot, setEdges, addLog, t]);

  const handleUpdateEdgeColor = useCallback((edgeId, newColor) => {
    pushSnapshot(t('workflows.studio.logs.edgeColorSnapshot'));
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id === edgeId) {
          return {
            ...e,
            data: {
              ...e.data,
              customColor: newColor
            }
          };
        }
        return e;
      })
    );
    if (newColor) {
      addLog(t('workflows.studio.logs.edgeColorChanged', { color: newColor }), 'info');
    } else {
      addLog(t('workflows.studio.logs.edgeColorReset'), 'info');
    }
  }, [pushSnapshot, setEdges, addLog, t]);

  const handleSelectEdgeRoutingMode = useCallback((mode) => {
    setEdgeRoutingMode(mode);
    try {
      localStorage.setItem('workflow_edge_routing_mode', mode);
    } catch {}
    addLog(
      t('workflows.studio.logs.edgeStyleChanged', {
        mode: t(`workflows.edgeStyle.modes.${mode}.title`)
      }),
      'info'
    );
  }, [addLog, t]);

  // Hintergrund-Bereiche (Sections) Verwaltung
  const handleAddSection = useCallback(() => {
    pushSnapshot(t('workflows.studio.logs.sectionAddedSnapshot'));
    const newId = `section_${Date.now()}`;
    const count = nodes.filter(n => n.type === 'sectionNode').length + 1;
    const newSection = {
      id: newId,
      type: 'sectionNode',
      position: { x: 100 + count * 40, y: 100 + count * 40 },
      zIndex: -1,
      data: {
        label: t('workflows.studio.logs.sectionDefaultLabel', { count }),
        color: 'slate',
        isCollapsed: false,
        width: 620,
        height: 360,
        collapsedChildIds: []
      }
    };
    setNodes((nds) => [newSection, ...nds]);
    addLog(t('workflows.studio.logs.sectionCreated'), 'success');
  }, [nodes, pushSnapshot, setNodes, addLog, t]);

  const handleToggleSectionCollapse = useCallback((sectionId) => {
    pushSnapshot(t('workflows.studio.logs.sectionToggleSnapshot'));
    setNodes((nds) => {
      const section = nds.find(n => n.id === sectionId);
      if (!section) return nds;

      const willCollapse = !section.data?.isCollapsed;
      const secX = section.position.x;
      const secY = section.position.y;
      const secW = section.data?.width || 620;
      const secH = section.data?.height || 360;

      if (willCollapse) {
        // Finde alle Nodes, die sich innerhalb des Bereichs befinden
        const childIds = nds
          .filter(n => {
            if (n.id === sectionId || n.type === 'sectionNode') return false;
            const nx = n.position.x;
            const ny = n.position.y;
            return nx >= secX - 20 && nx <= secX + secW && ny >= secY - 20 && ny <= secY + secH;
          })
          .map(n => n.id);

        return nds.map(n => {
          if (n.id === sectionId) {
            return {
              ...n,
              data: {
                ...n.data,
                isCollapsed: true,
                collapsedChildIds: childIds
              }
            };
          }
          if (childIds.includes(n.id)) {
            return { ...n, hidden: true };
          }
          return n;
        });
      } else {
        // Ausklappen: Enthaltene Knoten wieder einblenden
        const childIds = section.data?.collapsedChildIds || [];
        return nds.map(n => {
          if (n.id === sectionId) {
            return {
              ...n,
              data: {
                ...n.data,
                isCollapsed: false,
                collapsedChildIds: []
              }
            };
          }
          if (childIds.includes(n.id)) {
            return { ...n, hidden: false };
          }
          return n;
        });
      }
    });
  }, [pushSnapshot, setNodes]);

  const handleChangeSectionTheme = useCallback((sectionId, colorKey) => {
    setNodes(nds => nds.map(n => n.id === sectionId ? { ...n, data: { ...n.data, color: colorKey } } : n));
  }, [setNodes]);

  const handleChangeSectionTitle = useCallback((sectionId, newTitle) => {
    setNodes(nds => nds.map(n => n.id === sectionId ? { ...n, data: { ...n.data, label: newTitle } } : n));
  }, [setNodes]);

  const handleResizeSection = useCallback((sectionId, width, height) => {
    setNodes(nds => nds.map(n => n.id === sectionId ? { ...n, data: { ...n.data, width, height } } : n));
  }, [setNodes]);

  const handleToggleSectionLock = useCallback((sectionId) => {
    pushSnapshot(t('workflows.studio.logs.sectionLockSnapshot'));
    setNodes(nds => {
      const target = nds.find(n => n.id === sectionId);
      const willLock = !target?.data?.isLocked;
      addLog(willLock ? t('workflows.studio.logs.sectionLocked') : t('workflows.studio.logs.sectionUnlocked'), 'info');
      return nds.map(n => n.id === sectionId ? { ...n, data: { ...n.data, isLocked: willLock } } : n);
    });
  }, [pushSnapshot, setNodes, addLog, t]);

  // Verschieben einer Sektion bewegt alle darin liegenden Cards mit
  const handleNodeDrag = useCallback((event, node) => {
    if (node.type === 'sectionNode') {
      if (node.data?.isLocked) return;
      if (!sectionDragStartRef.current || sectionDragStartRef.current.sectionId !== node.id) {
        const secX = node.position.x;
        const secY = node.position.y;
        const secW = node.data?.width || 620;
        const secH = node.data?.height || 360;

        const insideNodes = nodes.filter(n => {
          if (n.id === node.id || n.type === 'sectionNode' || n.hidden) return false;
          return (
            n.position.x >= secX &&
            n.position.x <= secX + secW &&
            n.position.y >= secY &&
            n.position.y <= secY + secH
          );
        });

        sectionDragStartRef.current = {
          sectionId: node.id,
          lastPos: { x: node.position.x, y: node.position.y },
          childNodeIds: insideNodes.map(n => n.id)
        };
      } else {
        const { lastPos, childNodeIds } = sectionDragStartRef.current;
        const dx = node.position.x - lastPos.x;
        const dy = node.position.y - lastPos.y;

        if (dx !== 0 || dy !== 0) {
          sectionDragStartRef.current.lastPos = { x: node.position.x, y: node.position.y };
          setNodes(nds =>
            nds.map(n => {
              if (childNodeIds.includes(n.id)) {
                return {
                  ...n,
                  position: {
                    x: n.position.x + dx,
                    y: n.position.y + dy
                  }
                };
              }
              return n;
            })
          );
        }
      }
    }
  }, [nodes, setNodes]);

  const handleNodeDragStop = useCallback(() => {
    sectionDragStartRef.current = null;
  }, []);

  const onNodesDelete = useCallback((deletedNodes) => {
    if (!deletedNodes || deletedNodes.length === 0) return;
    const names = deletedNodes.map(n => n.data?.label || n.id).join(', ');
    pushSnapshot(t('workflows.studio.logs.nodesDeletedSnapshot', { names }));
    setLastDeletedNotification({
      label: t('workflows.studio.logs.nodesDeletedLabel', { names }),
      type: 'node'
    });
    addLog(t('workflows.studio.logs.nodesDeleted', { names }), 'info');
  }, [pushSnapshot, addLog, t]);

  const onEdgesDelete = useCallback((deletedEdges) => {
    if (!deletedEdges || deletedEdges.length === 0) return;
    const count = deletedEdges.length;
    pushSnapshot(t('workflows.studio.logs.edgesDeletedSnapshot', { count }));
    setLastDeletedNotification({
      label: t('workflows.studio.logs.edgesDeletedLabel', { count }),
      type: 'edge'
    });
    addLog(t('workflows.studio.logs.edgesDeleted', { count }), 'info');
  }, [pushSnapshot, addLog, t]);

  // Automatische Sortierung / Auto-Layout
  const handleApplyLayout = useCallback((mode) => {
    if (nodes.length === 0) return;
    const label = t(`workflows.studio.layoutLabels.${mode}`, { defaultValue: mode });
    pushSnapshot(t('workflows.studio.logs.autoLayoutSnapshot', { mode: label }));
    const organizedNodes = applyAutoLayout(nodes, edges, mode);
    setNodes(organizedNodes);
    addLog(t('workflows.studio.logs.autoSorted', { mode: label }), 'success');
  }, [nodes, edges, pushSnapshot, setNodes, addLog, t]);

  // Workflow Execution
  const handleRunWorkflow = async () => {
    if (isRunning) return;

    setIsRunning(true);
    setRunnerState('running');
    setLogs([]);
    addLog(t('workflows.studio.logs.started', { title: workflowTitle }), 'info');

    // Reset node status
    setNodes((nds) =>
      nds.map((n) => ({ ...n, data: { ...n.data, status: 'idle' } }))
    );

    const runner = new WorkflowRunner({
      nodes,
      edges,
      context: {
        rootHandle,
        activeFile,
        activeFilePath,
        updateFileContent,
        openFileByPath,
        saveGeneratedImage,
        endpoints,
        primaryEndpointId,
        workflowTitle,
        onNodeProgress: (chunk) => {
          // LLM stream progress optional
        }
      },
      callbacks: {
        onNodeStart: (nodeId) => {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId
                ? { ...n, data: { ...n.data, status: 'running' } }
                : n
            )
          );
          const activeNode = nodes.find((n) => n.id === nodeId);
          addLog(t('workflows.studio.logs.nodeStarted', { label: activeNode?.data?.label || nodeId }), 'info');
        },
        onNodeFinish: (nodeId, result) => {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId
                ? { ...n, data: { ...n.data, status: 'success' } }
                : n
            )
          );
          const activeNode = nodes.find((n) => n.id === nodeId);
          addLog(t('workflows.studio.logs.nodeCompleted', { label: activeNode?.data?.label || nodeId }), 'success');
        },
        onNodeError: (nodeId, err) => {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === nodeId
                ? { ...n, data: { ...n.data, status: 'error' } }
                : n
            )
          );
          addLog(t('workflows.studio.logs.nodeError', { nodeId, error: err.message }), 'error');
        },
        onFinish: ({ success, error }) => {
          setIsRunning(false);
          setRunnerState(success ? 'success' : 'error');
          if (success) {
            addLog(t('workflows.studio.logs.completedSuccess', { title: workflowTitle }), 'success');
            if (rootHandle && refreshFileTree) {
              refreshFileTree(rootHandle);
            }
          } else {
            addLog(t('workflows.studio.logs.completedError', { error }), 'error');
          }
        }
      }
    });

    runnerRef.current = runner;

    try {
      await runner.run();
    } catch (err) {
      console.warn('[Workflow] Run abgefangen:', err);
    }
  };

  const handleStopWorkflow = () => {
    if (runnerRef.current) {
      runnerRef.current.stop();
      addLog(t('workflows.studio.logs.stoppedByUser'), 'error');
    }
    setIsRunning(false);
    setRunnerState('idle');
  };

  const handleResetWorkflow = () => {
    if (confirm(t('workflows.studio.confirmReset'))) {
      pushSnapshot(t('workflows.studio.logs.resetSnapshot'));
      setNodes(getInitialNodes(t));
      setEdges(INITIAL_EDGES);
      setSelectedNodeId(null);
      setLogs([]);
      setRunnerState('idle');
      addLog(t('workflows.studio.logs.resetDone'), 'info');
    }
  };

  // Import / Export
  const handleImportWorkflow = useCallback((importedData) => {
    pushSnapshot(t('workflows.studio.logs.importSnapshot'));
    if (importedData.name) {
      setWorkflowTitle(importedData.name);
    }
    if (importedData.id) {
      setCurrentWorkflowId(importedData.id);
      setActiveWorkflowId(importedData.id);
    }
    setNodes(importedData.nodes || []);
    setEdges(importedData.edges || []);
    setSelectedNodeId(null);
    setLogs([]);
    setRunnerState('idle');
    addLog(
      t('workflows.studio.logs.imported', {
        name: importedData.name || t('workflows.studio.untitled'),
        count: (importedData.nodes || []).length
      }),
      'success'
    );
  }, [pushSnapshot, addLog, setNodes, setEdges, t]);

  // Speichern des aktuellen Workflows in den LocalStorage / Workspace
  const handleSaveCurrentWorkflow = useCallback(() => {
    const saved = saveWorkflow({
      id: currentWorkflowId,
      name: workflowTitle.trim() || t('workflows.studio.myWorkflow'),
      nodes,
      edges
    });
    if (saved?.id) {
      setCurrentWorkflowId(saved.id);
      setActiveWorkflowId(saved.id);
    }
    addLog(t('workflows.studio.logs.saved', { name: saved.name }), 'success');
    return saved;
  }, [currentWorkflowId, workflowTitle, nodes, edges, addLog, t]);

  // Globaler Shortcut Strg+S zum Speichern
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveCurrentWorkflow();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveCurrentWorkflow]);

  // Live Import aus Chat oder anderen Modulen (via pluginBus & localStorage)
  useEffect(() => {
    // 1. Prüfen ob ein Workflow aus dem Chat vorgemerkt wurde
    try {
      const pendingJson = localStorage.getItem('vibe_pending_workflow');
      if (pendingJson) {
        localStorage.removeItem('vibe_pending_workflow');
        const parsed = JSON.parse(pendingJson);
        if (parsed && (parsed.nodes || parsed.connections || parsed.edges)) {
          handleImportWorkflow(parsed);
          addLog(
            t('workflows.studio.logs.fromChat', {
              name: parsed.name || t('workflows.studio.newWorkflow')
            }),
            'success'
          );
        }
      }
    } catch (err) {
      console.warn('[WorkflowStudio] Fehler beim Laden des übergebenen Workflows:', err);
    }

    // 2. Live-Event via PluginEventBus empfangen (Import & Chat Bridge)
    const unsubscribe = pluginBus.on('workflow:import', (importedData) => {
      if (importedData) {
        handleImportWorkflow(importedData);
        addLog(
          t('workflows.studio.logs.fromChat', {
            name: importedData.name || t('workflows.studio.newWorkflow')
          }),
          'success'
        );
      }
    });

    // 3. Workflow aus der Seitenleiste öffnen
    const unsubLoad = pluginBus.on('workflow:load', (wf) => {
      if (wf && (wf.nodes || wf.connections || wf.edges)) {
        handleImportWorkflow(wf);
        addLog(
          t('workflows.studio.logs.opened', {
            name: wf.name || t('workflows.studio.untitled')
          }),
          'info'
        );
      }
    });

    // 4. Speichern aus der Seitenleiste anfordern
    const unsubReqSave = pluginBus.on('workflow:requestCurrentSave', () => {
      handleSaveCurrentWorkflow();
    });

    // 5. Neuen leeren Workflow anlegen
    const unsubNew = pluginBus.on('workflow:new', () => {
      const newId = `wf_${Date.now()}`;
      setCurrentWorkflowId(newId);
      setActiveWorkflowId(newId);
      setWorkflowTitle(t('workflows.studio.newWorkflow'));
      setNodes([
        {
          id: 'start-trigger',
          type: 'triggerNode',
          position: { x: 120, y: 180 },
          data: {
            label: t('workflows.storage.startTriggerLabel'),
            triggerType: 'manual',
            status: 'idle'
          }
        }
      ]);
      setEdges([]);
      addLog(t('workflows.studio.logs.newInitialized'), 'info');
    });

    // 6. Datei aus dem Code Editor übernehmen & Workflow starten
    const unsubRunWithFile = pluginBus.on('workflow:runWithFile', (fileData) => {
      if (fileData?.filePath) {
        const targetTemplateId = fileData.templateId || 'ki-code-review';
        const template = CURATED_WORKFLOW_TEMPLATES.find(t => t.id === targetTemplateId) || CURATED_WORKFLOW_TEMPLATES[0];
        if (template) {
          const wf = JSON.parse(JSON.stringify(template.workflow));
          wf.nodes = wf.nodes.map(n => {
            if (n.type === 'fileNode' && n.data?.mode === 'read') {
              return {
                ...n,
                data: {
                  ...n.data,
                  filePath: fileData.filePath,
                  label: t('workflows.studio.logs.readCodeLabel', {
                    file: fileData.filePath.split('/').pop()
                  })
                }
              };
            }
            return n;
          });
          handleImportWorkflow(wf);
          addLog(
            t('workflows.studio.logs.fileLoaded', {
              filePath: fileData.filePath,
              name: wf.name
            }),
            'success'
          );
        }
      }
    });

    // 7. Workflow Vorlagen & KI-Generator öffnen
    const unsubOpenCreator = pluginBus.on('workflow:openCreator', (data) => {
      setTemplateModalInitialPrompt(data?.prompt || '');
      setIsTemplateModalOpen(true);
    });

    return () => {
      unsubscribe?.();
      unsubLoad?.();
      unsubReqSave?.();
      unsubNew?.();
      unsubRunWithFile?.();
      unsubOpenCreator?.();
    };
  }, [handleImportWorkflow, handleSaveCurrentWorkflow, addLog, t]);

  const handleExportN8n = () => {
    try {
      const n8nJson = exportToN8n(nodes, edges, workflowTitle);
      const blob = new Blob([JSON.stringify(n8nJson, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${workflowTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}_n8n.json`;
      a.click();
      URL.revokeObjectURL(url);
      addLog(t('workflows.studio.logs.exported', { filename: a.download }), 'success');
    } catch (err) {
      alert(t('workflows.studio.exportError', { error: err.message }));
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="w-full h-full flex flex-col bg-[#0b0c10] select-none overflow-hidden font-sans">
      {/* 1. Header Toolbar */}
      <div className="h-12 bg-[#12131c] border-b border-[#1e2029] flex items-center justify-between px-3 z-10">
        {/* Title */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-900/30">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <input
            type="text"
            value={workflowTitle}
            onChange={(e) => setWorkflowTitle(e.target.value)}
            className="bg-transparent border-b border-transparent hover:border-gray-700 focus:border-emerald-500 text-sm font-semibold text-white px-1 py-0.5 focus:outline-none transition-colors"
          />
          <span className="text-[11px] text-gray-500 font-mono hidden md:inline">
            {t('workflows.studio.stats', { nodes: nodes.length, edges: edges.length })}
          </span>
        </div>

        {/* Center / Actions */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-[60vw] sm:max-w-none flex-nowrap shrink-0">
          {!isRunning ? (
            <button
              type="button"
              onClick={handleRunWorkflow}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-900/30 transition-all active:scale-95 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{t('workflows.studio.runBtn')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopWorkflow}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-900/30 transition-all active:scale-95 animate-pulse cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t('workflows.studio.stopBtn')}</span>
            </button>
          )}

          {/* Speichern Button */}
          <button
            type="button"
            onClick={handleSaveCurrentWorkflow}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181a28] hover:bg-[#222538] text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-semibold shadow-sm transition-all active:scale-95 cursor-pointer"
            title={t('workflows.studio.saveTooltip')}
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('workflows.studio.saveBtn')}</span>
          </button>

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Vorlagen & KI-Generator Modal Trigger */}
          <button
            type="button"
            onClick={() => {
              setTemplateModalInitialPrompt('');
              setIsTemplateModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-950/60 to-teal-950/60 hover:from-emerald-900/80 hover:to-teal-900/80 text-emerald-300 hover:text-white border border-emerald-500/40 hover:border-emerald-500/70 text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title={t('workflows.studio.templatesTooltip')}
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('workflows.studio.templatesBtn')}</span>
          </button>

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Model Roles Modal Trigger */}
          <button
            type="button"
            onClick={() => setIsRolesModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#222438] text-purple-300 hover:text-white border border-purple-500/30 hover:border-purple-500/50 text-xs font-semibold shadow-sm transition-all"
            title={t('workflows.studio.rolesTooltip')}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-purple-400" />
            <span>{t('workflows.studio.rolesBtn')}</span>
          </button>

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Import Button */}
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#202233] text-gray-300 hover:text-white border border-[#232530] text-xs font-medium transition-all"
            title={t('workflows.studio.importTooltip')}
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('workflows.studio.importBtn')}</span>
          </button>

          {/* Export Button */}
          <button
            type="button"
            onClick={handleExportN8n}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#202233] text-gray-300 hover:text-white border border-[#232530] text-xs font-medium transition-all"
            title={t('workflows.studio.exportTooltip')}
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            <span>{t('workflows.studio.exportBtn')}</span>
          </button>

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Edge Style Dropdown (n8n Standard vs Smart Avoidance) */}
          <EdgeStyleDropdown
            currentMode={edgeRoutingMode}
            onSelectMode={handleSelectEdgeRoutingMode}
          />

          {/* Bereich erstellen Button */}
          <button
            type="button"
            onClick={handleAddSection}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#202233] text-gray-300 hover:text-white border border-[#232530] text-xs font-medium transition-all"
            title={t('workflows.studio.addSectionTooltip')}
          >
            <Layout className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t('workflows.studio.addSectionBtn')}</span>
          </button>

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Auto-Layout Dropdown */}
          <LayoutDropdown
            onSelectMode={handleApplyLayout}
            disabled={isRunning}
          />

          <div className="h-5 w-px bg-[#232530] mx-1" />

          {/* Undo Button */}
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center justify-center"
            title={t('workflows.studio.undoTooltip')}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          {/* Redo Button */}
          <button
            type="button"
            disabled={!canRedo}
            onClick={handleRedo}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center justify-center"
            title={t('workflows.studio.redoTooltip')}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleResetWorkflow}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            title={t('workflows.studio.resetTooltip')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Main Workspace (Palette + Canvas + Drawer) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left: Bausteine Palette */}
        <NodePalette onAddNode={handleAddNodeFromPalette} />

        {/* Center: Graph Canvas */}
        <div className="flex-1 h-full relative overflow-hidden">
          <WorkflowCanvas
            nodes={nodes}
            edges={edges}
            edgeRoutingMode={edgeRoutingMode}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onAddNodeAtPosition={handleAddNodeAtPosition}
            onDeleteEdge={handleDeleteEdge}
            onUpdateEdgeColor={handleUpdateEdgeColor}
            onNodesDelete={onNodesDelete}
            onEdgesDelete={onEdgesDelete}
            onToggleSectionCollapse={handleToggleSectionCollapse}
            onChangeSectionTheme={handleChangeSectionTheme}
            onChangeSectionTitle={handleChangeSectionTitle}
            onResizeSection={handleResizeSection}
            onToggleSectionLock={handleToggleSectionLock}
            onDeleteNode={handleDeleteNode}
            onUpdateNodeData={handleUpdateNodeData}
            onNodeDrag={handleNodeDrag}
            onNodeDragStop={handleNodeDragStop}
          />

          {/* Toast / Snackbar for restoring deleted elements */}
          {lastDeletedNotification && (
            <div className="absolute bottom-16 right-4 bg-[#161726]/95 border border-purple-500/40 rounded-xl px-4 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-3 z-30 animate-in fade-in slide-in-from-bottom-2">
              <span className="text-xs text-gray-200">
                <span className="font-semibold text-white">{lastDeletedNotification.label}</span> {t('workflows.studio.removedBanner')}
              </span>
              <button
                type="button"
                onClick={handleUndo}
                className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md flex items-center gap-1 transition-all"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>{t('workflows.studio.restoreBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setLastDeletedNotification(null)}
                className="text-gray-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Bottom Floating Console / Logs */}
          <div
            className={`absolute bottom-3 left-4 right-4 bg-[#111218]/95 backdrop-blur-md border border-[#232530] rounded-xl shadow-2xl transition-all duration-300 z-10 overflow-hidden ${
              showConsole ? 'max-h-48' : 'max-h-8'
            }`}
          >
            <div
              className="p-2 px-3 bg-[#161722] border-b border-[#232530] flex items-center justify-between cursor-pointer"
              onClick={() => setShowConsole(!showConsole)}
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-semibold text-gray-300 uppercase tracking-wider">
                  {t('workflows.studio.consoleTitle', { count: logs.length })}
                </span>
                {runnerState === 'running' && (
                  <span className="flex items-center gap-1 text-[10px] text-amber-300 bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                    {t('workflows.studio.statusRunning')}
                  </span>
                )}
                {runnerState === 'success' && (
                  <span className="text-[10px] text-emerald-300 bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-800/40 flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    {t('workflows.studio.statusSuccess')}
                  </span>
                )}
                {runnerState === 'error' && (
                  <span className="text-[10px] text-red-300 bg-red-950/40 px-1.5 py-0.5 rounded border border-red-800/40 flex items-center gap-1">
                    <AlertTriangle className="w-2.5 h-2.5" />
                    {t('workflows.studio.statusError')}
                  </span>
                )}
              </div>
              <button type="button" className="text-gray-400 hover:text-white">
                {showConsole ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>

            {showConsole && (
              <div className="p-2 max-h-36 overflow-y-auto space-y-1 font-mono text-[11px]">
                {logs.length === 0 ? (
                  <div className="text-gray-500 italic p-1">
                    {t('workflows.studio.emptyConsole')}
                  </div>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className={`flex items-start gap-2 ${
                        log.type === 'error'
                          ? 'text-rose-400 bg-rose-950/20 px-1.5 py-0.5 rounded'
                          : log.type === 'success'
                          ? 'text-emerald-300'
                          : 'text-gray-300'
                      }`}
                    >
                      <span className="text-gray-500 shrink-0">[{log.time}]</span>
                      <span>{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Node Config Drawer */}
        {selectedNode && (
          <NodeConfigDrawer
            selectedNode={selectedNode}
            onUpdateNodeData={handleUpdateNodeData}
            onDeleteNode={handleDeleteNode}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>

      {/* 3. n8n Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportWorkflow={handleImportWorkflow}
      />

      {/* 4. AI Roles & Model Assignment Modal */}
      <WorkflowModelRolesModal
        isOpen={isRolesModalOpen}
        onClose={() => setIsRolesModalOpen(false)}
        onApplyToWorkflowNodes={handleApplyRolesToNodes}
      />

      {/* 5. Workflow Template & AI Generator Modal */}
      <WorkflowTemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onTransferToWorkflow={(wf) => {
          handleImportWorkflow(wf);
          handleSaveCurrentWorkflow();
          setIsTemplateModalOpen(false);
          addLog(
            t('workflows.studio.logs.loadedFromModal', {
              name: wf.name || t('workflows.studio.generatedWorkflow')
            }),
            'success'
          );
        }}
        initialPrompt={templateModalInitialPrompt}
      />
    </div>
  );
}
