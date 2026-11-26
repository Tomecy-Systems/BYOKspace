import React, { useCallback, useRef, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
  ReactFlowProvider
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import TriggerNode from './nodes/TriggerNode';
import LlmNode from './nodes/LlmNode';
import FileNode from './nodes/FileNode';
import HttpNode from './nodes/HttpNode';
import LogicNode from './nodes/LogicNode';
import CodeNode from './nodes/CodeNode';
import StudioNode from './nodes/StudioNode';
import ChatNode from './nodes/ChatNode';
import N8nGenericNode from './nodes/N8nGenericNode';
import SectionNode from './nodes/SectionNode';
import DeletableEdge from './edges/DeletableEdge';

const nodeTypes = {
  triggerNode: TriggerNode,
  llmNode: LlmNode,
  fileNode: FileNode,
  chatNode: ChatNode,
  httpNode: HttpNode,
  logicNode: LogicNode,
  codeNode: CodeNode,
  studioNode: StudioNode,
  n8nGenericNode: N8nGenericNode,
  sectionNode: SectionNode
};

const edgeTypes = {
  deletable: DeletableEdge
};

function CanvasInner({
  nodes,
  edges,
  edgeRoutingMode = 'n8n',
  onNodesChange,
  onEdgesChange,
  onConnect,
  onNodeClick,
  onAddNodeAtPosition,
  onDeleteEdge,
  onUpdateEdgeColor,
  onNodesDelete,
  onEdgesDelete,
  onToggleSectionCollapse,
  onChangeSectionTheme,
  onChangeSectionTitle,
  onResizeSection,
  onToggleSectionLock,
  onDeleteNode,
  onUpdateNodeData,
  onNodeDrag,
  onNodeDragStop
}) {
  const reactFlowWrapper = useRef(null);
  const { screenToFlowPosition } = useReactFlow();

  const handleDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault();

      const rawData = event.dataTransfer.getData('application/reactflow');
      if (!rawData) return;

      try {
        const item = JSON.parse(rawData);
        const position = screenToFlowPosition({
          x: event.clientX,
          y: event.clientY
        });

        onAddNodeAtPosition?.(item, position);
      } catch (err) {
        console.error('Fehler beim Droppen des Nodes:', err);
      }
    },
    [screenToFlowPosition, onAddNodeAtPosition]
  );

  // Knoten für Sektionen mit Hilfsfunktionen erweitern & zIndex steuern
  const enhancedNodes = useMemo(() => {
    return nodes.map((n) => {
      const baseData = {
        ...n.data,
        onUpdateNodeData
      };
      if (n.type === 'sectionNode') {
        const isLocked = Boolean(n.data?.isLocked);
        return {
          ...n,
          zIndex: -1,
          draggable: !isLocked,
          data: {
            ...baseData,
            onToggleCollapse: onToggleSectionCollapse,
            onChangeTheme: onChangeSectionTheme,
            onChangeTitle: onChangeSectionTitle,
            onResizeSection: onResizeSection,
            onDeleteSection: onDeleteNode,
            onToggleLock: onToggleSectionLock
          }
        };
      }
      return {
        ...n,
        data: baseData
      };
    });
  }, [
    nodes,
    onUpdateNodeData,
    onToggleSectionCollapse,
    onChangeSectionTheme,
    onChangeSectionTitle,
    onResizeSection,
    onDeleteNode,
    onToggleSectionLock
  ]);

  // Jeder Kante die Lösch- und Farb-Funktion sowie den aktuellen Modus im data-Objekt mitgeben.
  // Wenn ein Bereich eingeklappt ist, bleiben Verbindungen nach außen sichtbar
  const enhancedEdges = useMemo(() => {
    // Map aller eingeklappten Sektionen und ihrer verborgenen Kind-Knoten
    const collapsedSections = nodes.filter(n => n.type === 'sectionNode' && n.data?.isCollapsed);
    const childToSectionMap = new Map();
    collapsedSections.forEach(sec => {
      (sec.data?.collapsedChildIds || []).forEach(childId => {
        childToSectionMap.set(childId, sec.id);
      });
    });

    return edges.map((e) => {
      const sourceSecId = childToSectionMap.get(e.source);
      const targetSecId = childToSectionMap.get(e.target);

      // Kante komplett innerhalb derselben eingeklappten Sektion -> temporär verbergen
      if (sourceSecId && targetSecId && sourceSecId === targetSecId) {
        return {
          ...e,
          hidden: true
        };
      }

      // Falls Quell- oder Zielknoten in eingeklappter Sektion liegt:
      // An den Sektions-Header umleiten, damit die Verbindung sichtbar bleibt!
      const effectiveSource = sourceSecId || e.source;
      const effectiveTarget = targetSecId || e.target;
      const isRerouted = Boolean(sourceSecId || targetSecId);

      return {
        ...e,
        source: effectiveSource,
        target: effectiveTarget,
        sourceHandle: sourceSecId ? 'output' : e.sourceHandle,
        targetHandle: targetSecId ? 'input' : e.targetHandle,
        type: 'deletable',
        hidden: false,
        data: {
          ...e.data,
          edgeRoutingMode,
          isRerouted,
          originalSource: e.source,
          originalTarget: e.target,
          onDeleteEdge,
          onUpdateEdgeColor
        }
      };
    });
  }, [nodes, edges, edgeRoutingMode, onDeleteEdge, onUpdateEdgeColor]);

  const handleEdgeContextMenu = useCallback(
    (event, edge) => {
      event.preventDefault();
      onDeleteEdge?.(edge.id);
    },
    [onDeleteEdge]
  );

  return (
    <div className="w-full h-full bg-[#0a0a0f] relative" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={enhancedNodes}
        edges={enhancedEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onEdgeContextMenu={handleEdgeContextMenu}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        colorMode="dark"
        fitView
        snapToGrid
        snapGrid={[15, 15]}
        deleteKeyCode={['Backspace', 'Delete']}
        defaultEdgeOptions={{
          type: 'deletable',
          animated: false,
          style: { strokeWidth: 2 }
        }}
      >
        <Background color="#1f2333" gap={20} size={1} />
        <Controls
          className="!bg-[#161722] !border-[#2a2d3d] !rounded-xl !shadow-xl fill-white"
          showInteractive={false}
        />
        <MiniMap
          nodeColor={(node) => {
            switch (node.type) {
              case 'triggerNode': return '#f59e0b';
              case 'llmNode': return '#a855f7';
              case 'fileNode': return '#3b82f6';
              case 'httpNode': return '#06b6d4';
              case 'logicNode': return '#6366f1';
              case 'codeNode': return '#eab308';
              case 'studioNode': return '#ec4899';
              case 'sectionNode': return '#334155';
              default: return '#6b7280';
            }
          }}
          className="!bg-[#111218]/90 !border-[#2a2d3d] !rounded-xl overflow-hidden !shadow-xl"
          maskColor="rgba(10, 10, 15, 0.7)"
        />
      </ReactFlow>
    </div>
  );
}

export default function WorkflowCanvas(props) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
