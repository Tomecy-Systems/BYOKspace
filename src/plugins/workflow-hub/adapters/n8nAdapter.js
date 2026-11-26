/**
 * n8n Adapter & Transpiler for Mosaicoder Workflow Hub
 * 
 * Ermöglicht den nahtlosen Import und Export von n8n Workflows:
 * - Parst n8n Workflow JSON (.json oder Clipboard)
 * - Mappt n8n 2D Koordinaten [x, y] in React Flow { x, y }
 * - Übersetzt n8n Node-Typen und Parameter in native Mosaicoder VibeFlow Nodes
 * - Rekonstruiert n8n 'connections' in React Flow Edges
 */

import { t as i18nT } from '../../../i18n/index.js';

export function isWorkflowJson(content) {
  if (!content) return false;
  if (typeof content === 'object') {
    const hasNodes = Array.isArray(content.nodes) && content.nodes.length > 0;
    const hasEdgesOrConnections = Array.isArray(content.edges) || (content.connections && typeof content.connections === 'object');
    return Boolean(hasNodes && hasEdgesOrConnections);
  }
  if (typeof content !== 'string') return false;
  let text = content.trim();
  const fenceMatch = text.match(/```(?:json|workflow|n8n)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }
  if (!text.startsWith('{') && !text.startsWith('[')) return false;
  try {
    const parsed = JSON.parse(text);
    const nodes = Array.isArray(parsed) ? parsed : (parsed.nodes || parsed.data?.nodes);
    const hasConnections = parsed.connections || parsed.data?.connections || Array.isArray(parsed.edges);
    return Boolean(Array.isArray(nodes) && nodes.length > 0 && hasConnections);
  } catch {
    return false;
  }
}

export function parseN8nWorkflow(n8nJson) {
  let parsed = null;
  if (typeof n8nJson === 'string') {
    let cleanText = n8nJson.trim();
    const fenceMatch = cleanText.match(/```(?:json|workflow|n8n)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) {
      cleanText = fenceMatch[1].trim();
    }
    try {
      parsed = JSON.parse(cleanText);
    } catch (e) {
      throw new Error(i18nT('workflows.adapter.invalidJson', { error: e.message }));
    }
  } else if (typeof n8nJson === 'object' && n8nJson !== null) {
    parsed = n8nJson;
  } else {
    throw new Error(i18nT('workflows.adapter.invalidObject'));
  }

  // Fallback: Falls der Export ein Array ist oder verschachtelt in 'data'
  const rawNodes = Array.isArray(parsed) 
    ? parsed 
    : (parsed.nodes || parsed.data?.nodes || []);
  const rawConnections = parsed.connections || parsed.data?.connections || {};
  const workflowName = parsed.name || i18nT('workflows.adapter.importedName');

  if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
    throw new Error(i18nT('workflows.adapter.noNodesFound'));
  }

  // Name zu ID Map erstellen (da n8n Verbindungen oft per Node-Name herstellt)
  const nameToIdMap = new Map();
  const idToNodeMap = new Map();

  // 1. Nodes konvertieren
  const nodes = rawNodes.map((n, idx) => {
    const nodeId = String(n.id || `node_${idx}_${Date.now()}`);
    const nodeName = n.name || `Node ${idx + 1}`;
    nameToIdMap.set(nodeName, nodeId);
    nameToIdMap.set(nodeId, nodeId);

    // Position ermitteln
    let x = 100 + (idx * 220);
    let y = 150;
    if (Array.isArray(n.position) && n.position.length >= 2) {
      x = Number(n.position[0]) || 0;
      y = Number(n.position[1]) || 0;
    } else if (n.position && typeof n.position === 'object') {
      x = Number(n.position.x) || 0;
      y = Number(n.position.y) || 0;
    }

    // Node-Typ und Konfiguration ableiten
    const { nodeType, mappedData } = mapN8nNodeTypeAndData(n);
    const isSection = nodeType === 'sectionNode';

    const reactFlowNode = {
      id: nodeId,
      type: nodeType,
      position: { x, y },
      zIndex: isSection ? -1 : undefined,
      style: isSection ? { width: mappedData.width, height: mappedData.height } : undefined,
      data: {
        label: mappedData.label || nodeName,
        originalType: n.type || 'n8n.generic',
        originalParameters: n.parameters || {},
        ...mappedData
      }
    };

    idToNodeMap.set(nodeId, reactFlowNode);
    return reactFlowNode;
  });

  // 2. Connections konvertieren
  const edges = [];
  let edgeCounter = 1;

  if (Array.isArray(parsed.edges) && parsed.edges.length > 0 && Object.keys(rawConnections).length === 0) {
    parsed.edges.forEach((e) => {
      if (e && (e.source || e.from) && (e.target || e.to)) {
        const src = String(e.source || e.from);
        const tgt = String(e.target || e.to);
        const resolvedSrc = nameToIdMap.get(src) || src;
        const resolvedTgt = nameToIdMap.get(tgt) || tgt;
        edges.push({
          id: e.id || `e_${resolvedSrc}_${resolvedTgt}_${edgeCounter++}`,
          source: resolvedSrc,
          target: resolvedTgt,
          sourceHandle: e.sourceHandle || 'output',
          targetHandle: e.targetHandle || 'input',
          type: e.type || 'deletable',
          animated: Boolean(e.animated),
          style: e.style || { strokeWidth: 2 }
        });
      }
    });
  } else {
    for (const [sourceName, sourceConns] of Object.entries(rawConnections)) {
      const sourceId = nameToIdMap.get(sourceName);
      if (!sourceId) continue;

      // sourceConns ist meist { main: [ [ { node: 'TargetName', type: 'main', index: 0 } ] ] }
      const outputs = sourceConns.main || [];
      outputs.forEach((targetList, outputIndex) => {
        if (!Array.isArray(targetList)) return;

        targetList.forEach(conn => {
          if (!conn || !conn.node) return;
          const targetId = nameToIdMap.get(conn.node);
          if (!targetId) return;

          const edgeId = `e_${sourceId}_${targetId}_${edgeCounter++}`;
          const sourceHandle = outputIndex === 0 ? 'output' : (outputIndex === 1 ? 'false' : `out_${outputIndex}`);

          edges.push({
            id: edgeId,
            source: sourceId,
            target: targetId,
            sourceHandle: sourceHandle,
            type: 'deletable',
            animated: false,
            style: { strokeWidth: 2 }
          });
        });
      });
    }
  }

  // Sektionen/StickyNotes an den Anfang sortieren (Hintergrund-Ebene im DOM)
  const orderedNodes = [
    ...nodes.filter(n => n.type === 'sectionNode'),
    ...nodes.filter(n => n.type !== 'sectionNode')
  ];

  return {
    name: workflowName,
    nodes: orderedNodes,
    edges,
    source: 'n8n'
  };
}

/**
 * Mappt n8n Farbcodes (1-7, hex, namen) auf Mosaicoder SECTION_THEMES
 */
export function mapN8nColorToTheme(color) {
  if (color === undefined || color === null) return 'slate';
  const c = String(color).toLowerCase().trim();

  if (c === '1' || c.includes('yellow') || c.includes('amber')) return 'amber';
  if (c === '2' || c.includes('green') || c.includes('teal') || c.includes('emerald') || c.includes('mint')) return 'emerald';
  if (c === '3' || c.includes('blue') || c.includes('cyan') || c.includes('sky')) return 'blue';
  if (c === '4' || c.includes('purple') || c.includes('violet') || c.includes('indigo')) return 'purple';
  if (c === '5' || c.includes('pink') || c.includes('rose') || c.includes('magenta')) return 'rose';
  if (c === '6' || c.includes('red') || c.includes('coral') || c.includes('orange')) return 'amber';
  if (c === '7' || c.includes('gray') || c.includes('grey') || c.includes('slate')) return 'slate';

  if (c.startsWith('#')) {
    if (c.includes('10b981') || c.includes('green') || c.includes('00ff')) return 'emerald';
    if (c.includes('3b82f6') || c.includes('blue')) return 'blue';
    if (c.includes('a855f7') || c.includes('purple')) return 'purple';
    if (c.includes('f59e0b') || c.includes('yellow')) return 'amber';
    if (c.includes('f43f5e') || c.includes('red')) return 'rose';
  }

  return 'slate';
}

/**
 * Mappt Mosaicoder Theme-Farbe zurück auf n8n Farbindizes (1-7)
 */
export function mapThemeToN8nColor(theme) {
  switch (theme) {
    case 'amber': return 1;
    case 'emerald': return 2;
    case 'blue': return 3;
    case 'purple': return 4;
    case 'rose': return 5;
    case 'slate':
    default:
      return 7;
  }
}

/**
 * Mappt n8n Knoten-Typen auf native Mosaicoder Node-Typen
 */
function mapN8nNodeTypeAndData(n) {
  // Falls bereits ein nativer VibeFlow-Knotentyp übergeben wurde
  const nativeTypes = [
    'triggerNode',
    'llmNode',
    'fileNode',
    'chatNode',
    'httpNode',
    'logicNode',
    'codeNode',
    'sectionNode',
    'studioNode'
  ];
  if (nativeTypes.includes(n.type)) {
    return {
      nodeType: n.type,
      mappedData: {
        ...(n.data || {}),
        label: n.data?.label || n.name || n.type
      }
    };
  }

  const typeStr = (n.type || '').toLowerCase();
  const params = n.parameters || {};

  // 0. Sticky Notes / Hintergrund-Bereiche
  if (typeStr.includes('stickynote')) {
    const rawContent = params.content || n.content || '';
    const headerMatch = rawContent.match(/^#{1,3}\s+(.+)$/m);
    let label = n.name || 'Notiz / Bereich';
    if ((!n.name || /^sticky\s*note/i.test(n.name)) && headerMatch) {
      label = headerMatch[1].trim();
    }

    const width = Math.round(Number(params.width || n.width) || 600);
    const height = Math.round(Number(params.height || n.height) || 360);
    const color = mapN8nColorToTheme(params.color ?? n.color);

    return {
      nodeType: 'sectionNode',
      mappedData: {
        label,
        content: rawContent,
        width,
        height,
        color,
        isCollapsed: false
      }
    };
  }

  // 1. Triggers
  if (
    typeStr.includes('manualtrigger') ||
    typeStr.includes('start') ||
    typeStr.includes('chattrigger')
  ) {
    return {
      nodeType: 'triggerNode',
      mappedData: {
        triggerType: 'manual',
        description: i18nT('workflows.adapter.manualDesc')
      }
    };
  }

  if (typeStr.includes('webhook')) {
    return {
      nodeType: 'triggerNode',
      mappedData: {
        triggerType: 'webhook',
        httpMethod: params.httpMethod || 'POST',
        path: params.path || '/webhook',
        description: i18nT('workflows.adapter.webhookDesc', { method: params.httpMethod || 'POST' })
      }
    };
  }

  if (typeStr.includes('schedule') || typeStr.includes('cron') || typeStr.includes('interval')) {
    return {
      nodeType: 'triggerNode',
      mappedData: {
        triggerType: 'schedule',
        cron: params.cronExpression || '0 * * * *',
        description: i18nT('workflows.adapter.scheduleDesc')
      }
    };
  }

  // 2. AI / LLM / LangChain Nodes
  if (
    typeStr.includes('openai') ||
    typeStr.includes('anthropic') ||
    typeStr.includes('agent') ||
    typeStr.includes('langchain') ||
    typeStr.includes('llm')
  ) {
    const promptText = params.prompt || params.text || params.messages?.messageValues?.[0]?.message || i18nT('workflows.adapter.defaultPromptText');
    return {
      nodeType: 'llmNode',
      mappedData: {
        model: params.model || 'gpt-4o-mini',
        prompt: promptText,
        systemPrompt: params.systemMessage || i18nT('workflows.adapter.defaultSystemPrompt'),
        temperature: params.temperature !== undefined ? params.temperature : 0.7
      }
    };
  }

  // 3. File Read / Write
  if (typeStr.includes('readwritefile') || typeStr.includes('file') || typeStr.includes('filesystem')) {
    const isWrite = params.operation === 'write' || params.mode === 'write';
    return {
      nodeType: 'fileNode',
      mappedData: {
        mode: isWrite ? 'write' : 'read',
        filePath: params.filePath || params.fileName || 'src/output.txt',
        content: params.fileContent || ''
      }
    };
  }

  // 4. HTTP Request
  if (typeStr.includes('httprequest') || typeStr.includes('fetch')) {
    return {
      nodeType: 'httpNode',
      mappedData: {
        url: params.url || 'https://api.example.com/data',
        method: params.method || params.requestMethod || 'GET',
        headers: params.headerParameters?.parameters || {},
        body: params.bodyParameters?.parameters || params.jsonBody || ''
      }
    };
  }

  // 5. Logic: If / Switch
  if (typeStr.includes('if') || typeStr.includes('switch') || typeStr.includes('filter')) {
    return {
      nodeType: 'logicNode',
      mappedData: {
        conditionType: 'expression',
        expression: 'Boolean(input.data)',
        description: i18nT('workflows.adapter.logicDesc')
      }
    };
  }

  // 6. Code / JavaScript Function
  if (typeStr.includes('code') || typeStr.includes('function')) {
    const jsCode = params.jsCode || params.functionCode || `${i18nT('workflows.adapter.defaultJsComment')}\nreturn { processed: true, ...input };`;
    return {
      nodeType: 'codeNode',
      mappedData: {
        code: jsCode
      }
    };
  }

  // 7. Chat / Messenger Nodes (Slack, Telegram, Discord, Chat)
  if (typeStr.includes('chat') || typeStr.includes('slack') || typeStr.includes('telegram') || typeStr.includes('discord')) {
    return {
      nodeType: 'chatNode',
      mappedData: {
        label: params.title || i18nT('workflows.adapter.chatDefaultLabel'),
        sender: params.sender || i18nT('workflows.adapter.defaultSender'),
        template: params.message || params.text || '{{input}}',
        mode: params.mode || 'send'
      }
    };
  }

  // Fallback: Generic n8n Node
  return {
    nodeType: 'n8nGenericNode',
    mappedData: {
      n8nType: n.type || 'Custom Node',
      parameters: params,
      description: i18nT('workflows.adapter.importedNodeDesc', { type: n.type?.split('.').pop() || 'Node' })
    }
  };
}

/**
 * Exportiert einen Mosaicoder Workflow in das n8n-kompatible JSON-Format
 */
export function exportToN8n(nodes = [], edges = [], name = i18nT('workflows.adapter.defaultExportName')) {
  const n8nNodes = nodes.map(node => {
    let n8nType = 'n8n-nodes-base.manualTrigger';
    let parameters = {};

    switch (node.type) {
      case 'triggerNode':
        n8nType = node.data?.triggerType === 'webhook' 
          ? 'n8n-nodes-base.webhook' 
          : 'n8n-nodes-base.manualTrigger';
        parameters = { ...node.data };
        break;
      case 'llmNode':
        n8nType = '@n8n/n8n-nodes-langchain.agent';
        parameters = {
          prompt: node.data?.prompt || '',
          model: node.data?.model || 'gpt-4o-mini'
        };
        break;
      case 'fileNode':
        n8nType = 'n8n-nodes-base.readWriteFile';
        parameters = {
          filePath: node.data?.filePath || '',
          operation: node.data?.mode || 'read'
        };
        break;
      case 'httpNode':
        n8nType = 'n8n-nodes-base.httpRequest';
        parameters = {
          url: node.data?.url || '',
          method: node.data?.method || 'GET'
        };
        break;
      case 'codeNode':
        n8nType = 'n8n-nodes-base.code';
        parameters = {
          jsCode: node.data?.code || ''
        };
        break;
      case 'chatNode':
        n8nType = 'n8n-nodes-base.chat';
        parameters = {
          message: node.data?.template || node.data?.prompt || '',
          sender: node.data?.sender || i18nT('workflows.adapter.defaultSender')
        };
        break;
      case 'sectionNode':
        n8nType = 'n8n-nodes-base.stickyNote';
        parameters = {
          content: node.data?.content || `## ${node.data?.label || i18nT('workflows.palette.items.section.nodeLabel')}`,
          width: node.data?.width || 620,
          height: node.data?.height || 360,
          color: mapThemeToN8nColor(node.data?.color)
        };
        break;
      default:
        n8nType = node.data?.originalType || 'n8n-nodes-base.noOp';
        parameters = node.data?.originalParameters || {};
        break;
    }

    return {
      id: node.id,
      name: node.data?.label || node.id,
      type: n8nType,
      typeVersion: 1,
      position: [Math.round(node.position.x), Math.round(node.position.y)],
      parameters
    };
  });

  // Connections aufbauen
  const connections = {};
  const nodeNameById = new Map();
  nodes.forEach(n => nodeNameById.set(n.id, n.data?.label || n.id));

  edges.forEach(edge => {
    const sourceName = nodeNameById.get(edge.source) || edge.source;
    const targetName = nodeNameById.get(edge.target) || edge.target;

    if (!connections[sourceName]) {
      connections[sourceName] = { main: [[]] };
    }

    const outputIdx = edge.sourceHandle === 'false' ? 1 : 0;
    while (connections[sourceName].main.length <= outputIdx) {
      connections[sourceName].main.push([]);
    }

    connections[sourceName].main[outputIdx].push({
      node: targetName,
      type: 'main',
      index: 0
    });
  });

  return {
    name,
    nodes: n8nNodes,
    connections,
    active: false,
    settings: {
      executionOrder: 'v1'
    }
  };
}
