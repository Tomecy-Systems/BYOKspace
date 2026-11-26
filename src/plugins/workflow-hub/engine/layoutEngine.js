/**
 * Layout Engine for Mosaicoder Workflow Hub
 * 
 * Berechnet deterministische, überschneidungsfreie Positionen für Knoten:
 * 1. 'LR': Horizontal (Links nach Rechts - n8n & Make.com Standard)
 * 2. 'TB': Vertikal (Oben nach Unten - Baum/Entscheidungsfluss)
 * 3. 'TIERED': Phasen-Spalten (Trigger -> Vorbereitung -> KI -> Output)
 * 4. 'GRID': Kompaktes aufgeräumtes Raster
 */

const NODE_WIDTH = 240;
const NODE_HEIGHT = 140;
const HORIZONTAL_GAP = 90;
const VERTICAL_GAP = 60;

export function applyAutoLayout(nodes = [], edges = [], mode = 'LR') {
  if (!Array.isArray(nodes) || nodes.length === 0) return nodes;

  const sectionNodes = nodes.filter(n => n.type === 'sectionNode');
  const normalNodes = nodes.filter(n => n.type !== 'sectionNode');

  let arranged;
  switch (mode) {
    case 'TB':
      arranged = layoutTopToBottom(normalNodes, edges);
      break;
    case 'TIERED':
      arranged = layoutTieredPhases(normalNodes, edges);
      break;
    case 'GRID':
      arranged = layoutGrid(normalNodes);
      break;
    case 'LR':
    default:
      arranged = layoutLeftToRight(normalNodes, edges);
      break;
  }

  return [...sectionNodes, ...arranged];
}

/**
 * Weist Knoten basierend auf dem Graphen Ränge / Layer zu
 */
function computeNodeLayers(nodes, edges) {
  const nodeIds = new Set(nodes.map(n => n.id));
  const inDegree = new Map();
  const outgoing = new Map();

  nodes.forEach(n => {
    inDegree.set(n.id, 0);
    outgoing.set(n.id, []);
  });

  edges.forEach(e => {
    if (nodeIds.has(e.source) && nodeIds.has(e.target)) {
      outgoing.get(e.source).push(e.target);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  });

  // Start-Knoten (In-Degree = 0 oder triggerNode)
  const layerMap = new Map();
  let currentLayer = [];

  nodes.forEach(n => {
    if ((inDegree.get(n.id) || 0) === 0 || n.type === 'triggerNode') {
      layerMap.set(n.id, 0);
      currentLayer.push(n.id);
    }
  });

  // Falls alle Knoten in einem Zyklus hängen oder kein Trigger existiert
  if (currentLayer.length === 0 && nodes.length > 0) {
    layerMap.set(nodes[0].id, 0);
    currentLayer.push(nodes[0].id);
  }

  // BFS / Longest Path Layer Assignment
  const visited = new Set(currentLayer);
  while (currentLayer.length > 0) {
    const nextLayer = [];
    for (const sourceId of currentLayer) {
      const currentRank = layerMap.get(sourceId) || 0;
      const targets = outgoing.get(sourceId) || [];
      for (const targetId of targets) {
        const existingRank = layerMap.get(targetId) || 0;
        const newRank = Math.max(existingRank, currentRank + 1);
        layerMap.set(targetId, newRank);
        if (!visited.has(targetId)) {
          visited.add(targetId);
          nextLayer.push(targetId);
        }
      }
    }
    currentLayer = nextLayer;
  }

  // Unverbundene Knoten auf Layer 0 oder separate Ebene
  nodes.forEach(n => {
    if (!layerMap.has(n.id)) {
      layerMap.set(n.id, 0);
    }
  });

  // Gruppierung nach Ebenen-Index
  const layers = [];
  nodes.forEach(n => {
    const rank = layerMap.get(n.id) || 0;
    while (layers.length <= rank) {
      layers.push([]);
    }
    layers[rank].push(n);
  });

  return layers;
}

/**
 * 1. Horizontaler Fluss (Links nach Rechts - LR)
 */
function layoutLeftToRight(nodes, edges) {
  const layers = computeNodeLayers(nodes, edges);
  const positionMap = new Map();

  // Maximale Höhe ermitteln zur vertikalen Zentrierung
  const maxLayerSize = Math.max(...layers.map(l => l.length), 1);
  const totalMaxHeight = maxLayerSize * (NODE_HEIGHT + VERTICAL_GAP);

  layers.forEach((layerNodes, layerIndex) => {
    const layerHeight = layerNodes.length * (NODE_HEIGHT + VERTICAL_GAP);
    const startY = Math.max(60, (totalMaxHeight - layerHeight) / 2 + 60);
    const x = 80 + layerIndex * (NODE_WIDTH + HORIZONTAL_GAP);

    layerNodes.forEach((node, nodeIndex) => {
      const y = startY + nodeIndex * (NODE_HEIGHT + VERTICAL_GAP);
      positionMap.set(node.id, { x: Math.round(x), y: Math.round(y) });
    });
  });

  return nodes.map(n => ({
    ...n,
    position: positionMap.get(n.id) || n.position
  }));
}

/**
 * 2. Vertikaler Fluss (Oben nach Unten - TB)
 */
function layoutTopToBottom(nodes, edges) {
  const layers = computeNodeLayers(nodes, edges);
  const positionMap = new Map();

  // Maximale Breite ermitteln zur horizontalen Zentrierung
  const maxLayerSize = Math.max(...layers.map(l => l.length), 1);
  const totalMaxWidth = maxLayerSize * (NODE_WIDTH + HORIZONTAL_GAP);

  layers.forEach((layerNodes, layerIndex) => {
    const layerWidth = layerNodes.length * (NODE_WIDTH + HORIZONTAL_GAP);
    const startX = Math.max(80, (totalMaxWidth - layerWidth) / 2 + 80);
    const y = 60 + layerIndex * (NODE_HEIGHT + VERTICAL_GAP);

    layerNodes.forEach((node, nodeIndex) => {
      const x = startX + nodeIndex * (NODE_WIDTH + HORIZONTAL_GAP);
      positionMap.set(node.id, { x: Math.round(x), y: Math.round(y) });
    });
  });

  return nodes.map(n => ({
    ...n,
    position: positionMap.get(n.id) || n.position
  }));
}

/**
 * 3. Phasen-Spalten (Execution Tiers)
 * Teilt nach funktionalen Rollen auf:
 * Spalte 0: Trigger & Inputs
 * Spalte 1: Datenaufbereitung / Logic / HTTP
 * Spalte 2: KI & Studios
 * Spalte 3: Workspace Files & Outputs
 */
function layoutTieredPhases(nodes) {
  const tiers = [[], [], [], []];

  nodes.forEach(node => {
    switch (node.type) {
      case 'triggerNode':
        tiers[0].push(node);
        break;
      case 'logicNode':
      case 'codeNode':
      case 'httpNode':
        tiers[1].push(node);
        break;
      case 'llmNode':
      case 'studioNode':
        tiers[2].push(node);
        break;
      case 'fileNode':
      default:
        tiers[3].push(node);
        break;
    }
  });

  const positionMap = new Map();
  tiers.forEach((tierNodes, tierIdx) => {
    const x = 80 + tierIdx * (NODE_WIDTH + HORIZONTAL_GAP + 20);
    tierNodes.forEach((node, idx) => {
      const y = 80 + idx * (NODE_HEIGHT + VERTICAL_GAP);
      positionMap.set(node.id, { x: Math.round(x), y: Math.round(y) });
    });
  });

  return nodes.map(n => ({
    ...n,
    position: positionMap.get(n.id) || n.position
  }));
}

/**
 * 4. Kompaktes Raster (Grid Clean-Up)
 */
function layoutGrid(nodes) {
  const count = nodes.length;
  const cols = Math.max(1, Math.ceil(Math.sqrt(count * 1.5)));
  const positionMap = new Map();

  nodes.forEach((node, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = 80 + col * (NODE_WIDTH + 60);
    const y = 80 + row * (NODE_HEIGHT + 50);
    positionMap.set(node.id, { x: Math.round(x), y: Math.round(y) });
  });

  return nodes.map(n => ({
    ...n,
    position: positionMap.get(n.id) || n.position
  }));
}
