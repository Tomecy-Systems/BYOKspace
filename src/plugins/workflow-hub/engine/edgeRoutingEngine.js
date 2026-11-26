// edgeRoutingEngine.js
// Intelligentes, sauberes Routing für Workflow-Verbindungslinien:
// 1. Standard: Original n8n Bezier-Kurven direkt zwischen Handles
// 2. Option: Intelligente Hindernis-Umgehung um blockierende Cards
// 3. Parallele Spuren nebeneinander (Multi-Lane Offsets)
// 4. Farberkennung für Start- und Ziel-Card

import { getBezierPath } from '@xyflow/react';

// Standardfarben je nach Knotentyp
export const NODE_TYPE_COLORS = {
  triggerNode: '#f59e0b',    // Amber / Orange
  llmNode: '#a855f7',        // Purple
  fileNode: '#3b82f6',       // Blue
  httpNode: '#06b6d4',       // Cyan
  logicNode: '#6366f1',      // Indigo
  codeNode: '#eab308',       // Yellow
  studioNode: '#ec4899',     // Pink
  chatNode: '#8b5cf6',       // Purple / Violet (Chat)
  n8nGenericNode: '#10b981', // Emerald
  sectionNode: '#64748b',    // Slate
  default: '#64748b'         // Slate
};

// Rollenspezifische Farben für LLM-Nodes
export const LLM_ROLE_COLORS = {
  planner: '#3b82f6',   // Architekt - Blue
  coder: '#10b981',     // Lead Coder - Emerald
  reviewer: '#f59e0b',  // Reviewer - Amber
  security: '#f43f5e',  // Security - Rose
  tester: '#a855f7',    // Tester - Purple
  fast: '#06b6d4'       // Router - Cyan
};

/**
 * Ermittelt die Primärfarbe einer Card anhand ihres Typs, ihrer Rolle oder ihrer Konfiguration.
 */
export function getNodeCardColor(node) {
  if (!node) return NODE_TYPE_COLORS.default;

  if (node.type === 'sectionNode') {
    const colorKey = node.data?.color || 'slate';
    const THEME_ACCENTS = {
      slate: '#64748b',
      blue: '#3b82f6',
      emerald: '#10b981',
      purple: '#a855f7',
      amber: '#f59e0b',
      rose: '#f43f5e'
    };
    return THEME_ACCENTS[colorKey] || '#64748b';
  }

  if (node.data?.customColor) return node.data.customColor;
  if (node.data?.color) return node.data.color;

  if (node.type === 'llmNode' && node.data?.role && LLM_ROLE_COLORS[node.data.role]) {
    return LLM_ROLE_COLORS[node.data.role];
  }

  return NODE_TYPE_COLORS[node.type] || NODE_TYPE_COLORS.default;
}

/**
 * Ermittelt die Bounding Box eines Knotens.
 */
export function getNodeBoundingBox(node, padding = 12) {
  const x = node.position?.x ?? 0;
  const y = node.position?.y ?? 0;
  const width = node.measured?.width || node.width || 220;
  const height = node.measured?.height || node.height || 120;

  return {
    x: x - padding,
    y: y - padding,
    width: width + padding * 2,
    height: height + padding * 2,
    left: x - padding,
    right: x + width + padding,
    top: y - padding,
    bottom: y + height + padding
  };
}

/**
 * Berechnet einen Punkt auf einer kubischen Bezier-Kurve für Parameter t in [0, 1].
 */
function getBezierPoint(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y
  };
}

/**
 * Prüft, ob ein Punkt innerhalb einer Bounding Box liegt.
 */
function isPointInBox(pt, box) {
  return pt.x >= box.left && pt.x <= box.right && pt.y >= box.top && pt.y <= box.bottom;
}

/**
 * Prüft, ob die natürliche Standard-Bezier-Kurve tatsächlich durch andere Knoten schneidet.
 */
export function findCollidingObstacles(p0, p3, nodes, sourceNodeId, targetNodeId) {
  const dx = Math.abs(p3.x - p0.x);
  const curvature = 0.5;
  const offset = Math.max(dx * curvature, 30);

  const p1 = { x: p0.x + offset, y: p0.y };
  const p2 = { x: p3.x - offset, y: p3.y };

  // Filtere andere reguläre Knoten heraus (weder Quelle noch Ziel, Sektionen ignorieren)
  const candidateNodes = nodes.filter(
    n => n.id !== sourceNodeId && n.id !== targetNodeId && n.type !== 'sectionNode'
  );
  if (candidateNodes.length === 0) return [];

  const candidateBoxes = candidateNodes.map(n => ({
    node: n,
    box: getNodeBoundingBox(n, 12)
  }));

  const collidingNodes = [];

  // Taste Punkte entlang der Kurve ab (0.1 bis 0.9)
  for (let step = 1; step <= 15; step++) {
    const t = step / 16;
    const pt = getBezierPoint(p0, p1, p2, p3, t);

    for (const item of candidateBoxes) {
      if (!collidingNodes.includes(item.node) && isPointInBox(pt, item.box)) {
        collidingNodes.push(item.node);
      }
    }
  }

  return collidingNodes;
}

/**
 * Erzeugt einen sauberen, weichen Spline-Bogen lokal um das Hindernis herum.
 */
export function buildCleanDetourPath(pStart, pEnd, detourY, startCurveX, endCurveX) {
  let d = `M ${pStart.x} ${pStart.y}`;

  // Schritt 1: Vom Startpunkt sanft zur Umweg-Höhe
  const dx1 = startCurveX - pStart.x;
  const c1x1 = pStart.x + dx1 * 0.5;
  const c1y1 = pStart.y;
  const c1x2 = pStart.x + dx1 * 0.5;
  const c1y2 = detourY;
  d += ` C ${c1x1} ${c1y1}, ${c1x2} ${c1y2}, ${startCurveX} ${detourY}`;

  // Schritt 2: Saubere horizontale Passage über/unter dem Hindernis
  d += ` L ${endCurveX} ${detourY}`;

  // Schritt 3: Von der Umweg-Höhe sanft zum Zielpunkt
  const dx2 = pEnd.x - endCurveX;
  const c2x1 = endCurveX + dx2 * 0.5;
  const c2y1 = detourY;
  const c2x2 = endCurveX + dx2 * 0.5;
  const c2y2 = pEnd.y;
  d += ` C ${c2x1} ${c2y1}, ${c2x2} ${c2y2}, ${pEnd.x} ${pEnd.y}`;

  return d;
}

/**
 * Erzeugt eine geschmeidige Rückwärts-Schleife für Feedback-Loops.
 */
export function buildBackwardLoopPath(pStart, pEnd, detourY, minX, maxX) {
  const exitOffset = 30;
  const entryOffset = 30;

  const rightTurnX = Math.max(pStart.x + exitOffset, maxX + 25);
  const leftTurnX = Math.min(pEnd.x - entryOffset, minX - 25);

  let d = `M ${pStart.x} ${pStart.y}`;
  d += ` C ${pStart.x + exitOffset} ${pStart.y}, ${rightTurnX} ${pStart.y}, ${rightTurnX} ${detourY}`;
  d += ` L ${leftTurnX} ${detourY}`;
  d += ` C ${leftTurnX} ${pEnd.y}, ${pEnd.x - entryOffset} ${pEnd.y}, ${pEnd.x} ${pEnd.y}`;

  return d;
}

/**
 * Berechnet das Routing für eine Verbindungskante.
 * Standardmäßig 'n8n': Direkte, originale n8n Bezier-Kurve!
 * Optional 'smart': Intelligente Hindernis-Umgehung.
 */
export function calculateSmartEdgeRouting({
  edgeId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  sourceNodeId,
  targetNodeId,
  nodes = [],
  edges = [],
  mode = 'n8n'
}) {
  // 1. STANDARD N8N ROUTING: Sofort flüssige Bezier-Kurve
  if (mode === 'n8n') {
    const [path, lx, ly] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition
    });

    return {
      path,
      labelX: lx,
      labelY: ly,
      isDetour: false,
      laneIndex: 0
    };
  }

  // 2. OPTIONALE INTELLIGENTE HINDERNIS-UMGEHUNG
  const pStart = { x: sourceX, y: sourceY };
  const pEnd = { x: targetX, y: targetY };
  const isBackwards = targetX < sourceX - 40;

  const obstacleNodes = !isBackwards
    ? findCollidingObstacles(pStart, pEnd, nodes, sourceNodeId, targetNodeId)
    : [];

  const hasObstacles = obstacleNodes.length > 0;

  // Wenn keine Hindernisse im Weg: n8n Bezier verwenden
  if (!hasObstacles && !isBackwards) {
    const [path, lx, ly] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition
    });

    return {
      path,
      labelX: lx,
      labelY: ly,
      isDetour: false,
      laneIndex: 0
    };
  }

  // Multi-Lane Berechnung
  const sharingEdges = edges
    .filter(e => e.id)
    .map(e => e.id)
    .sort();

  const laneIndex = Math.max(0, sharingEdges.indexOf(edgeId) % 4);
  const LANE_GAP = 16;
  const BASE_CLEARANCE = 24;

  if (isBackwards) {
    const srcNode = nodes.find(n => n.id === sourceNodeId);
    const tgtNode = nodes.find(n => n.id === targetNodeId);
    const srcBox = srcNode ? getNodeBoundingBox(srcNode, 10) : { top: sourceY - 60, bottom: sourceY + 60, left: sourceX - 100, right: sourceX + 100 };
    const tgtBox = tgtNode ? getNodeBoundingBox(tgtNode, 10) : { top: targetY - 60, bottom: targetY + 60, left: targetX - 100, right: targetX + 100 };

    const minTop = Math.min(srcBox.top, tgtBox.top);
    const maxBottom = Math.max(srcBox.bottom, tgtBox.bottom);
    const minLeft = Math.min(srcBox.left, tgtBox.left);
    const maxRight = Math.max(srcBox.right, tgtBox.right);

    const routeTop = (sourceY + targetY) / 2 <= (minTop + maxBottom) / 2;
    const detourY = routeTop
      ? minTop - BASE_CLEARANCE - (laneIndex * LANE_GAP)
      : maxBottom + BASE_CLEARANCE + (laneIndex * LANE_GAP);

    const path = buildBackwardLoopPath(pStart, pEnd, detourY, minLeft, maxRight);
    const labelX = (sourceX + targetX) / 2;
    const labelY = detourY;

    return {
      path,
      labelX,
      labelY,
      isDetour: true,
      laneIndex,
      detourY
    };
  }

  // Lokale Umgehung um blockierende Cards
  let minTop = Infinity;
  let maxBottom = -Infinity;
  let minLeft = Infinity;
  let maxRight = -Infinity;

  obstacleNodes.forEach(n => {
    const box = getNodeBoundingBox(n, 14);
    if (box.top < minTop) minTop = box.top;
    if (box.bottom > maxBottom) maxBottom = box.bottom;
    if (box.left < minLeft) minLeft = box.left;
    if (box.right > maxRight) maxRight = box.right;
  });

  const midY = (sourceY + targetY) / 2;
  const obstacleMidY = (minTop + maxBottom) / 2;
  const routeTop = midY <= obstacleMidY;

  let detourY;
  if (routeTop) {
    detourY = minTop - BASE_CLEARANCE - (laneIndex * LANE_GAP);
  } else {
    detourY = maxBottom + BASE_CLEARANCE + (laneIndex * LANE_GAP);
  }

  const startCurveX = Math.min(sourceX + 40, minLeft - 10);
  const endCurveX = Math.max(targetX - 40, maxRight + 10);

  const path = buildCleanDetourPath(pStart, pEnd, detourY, startCurveX, endCurveX);
  const labelX = (startCurveX + endCurveX) / 2;
  const labelY = detourY;

  return {
    path,
    labelX,
    labelY,
    isDetour: true,
    laneIndex,
    detourY
  };
}
