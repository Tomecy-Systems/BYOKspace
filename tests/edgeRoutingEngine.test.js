import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getNodeCardColor,
  getNodeBoundingBox,
  findCollidingObstacles,
  calculateSmartEdgeRouting,
  NODE_TYPE_COLORS,
  LLM_ROLE_COLORS
} from '../src/plugins/workflow-hub/engine/edgeRoutingEngine.js';

describe('Workflow Hub - Edge Routing Engine', () => {
  it('correctly determines node card color from type, role, and custom overrides', () => {
    // 1. Standard by type
    assert.equal(getNodeCardColor({ type: 'triggerNode' }), NODE_TYPE_COLORS.triggerNode);
    assert.equal(getNodeCardColor({ type: 'fileNode' }), NODE_TYPE_COLORS.fileNode);
    assert.equal(getNodeCardColor({ type: 'httpNode' }), NODE_TYPE_COLORS.httpNode);
    assert.equal(getNodeCardColor({ type: 'sectionNode' }), '#64748b');
    assert.equal(getNodeCardColor({ type: 'sectionNode', data: { color: 'emerald' } }), '#10b981');
    assert.equal(getNodeCardColor({ type: 'sectionNode', data: { color: 'blue' } }), '#3b82f6');

    // 2. LLM Node with role
    assert.equal(
      getNodeCardColor({ type: 'llmNode', data: { role: 'coder' } }),
      LLM_ROLE_COLORS.coder
    );
    assert.equal(
      getNodeCardColor({ type: 'llmNode', data: { role: 'planner' } }),
      LLM_ROLE_COLORS.planner
    );

    // 3. Custom color override
    assert.equal(
      getNodeCardColor({ type: 'llmNode', data: { customColor: '#ff0055' } }),
      '#ff0055'
    );
  });

  it('calculates bounding boxes and detects true obstacle collisions on curves', () => {
    const obstacleNode = {
      id: 'node-mid',
      position: { x: 300, y: 150 },
      measured: { width: 160, height: 100 }
    };

    const box = getNodeBoundingBox(obstacleNode, 10);
    assert.equal(box.left, 290);
    assert.equal(box.top, 140);
    assert.equal(box.right, 470);
    assert.equal(box.bottom, 260);

    // Curve passing directly through y=200 between x=150 and x=600
    const p0 = { x: 150, y: 200 };
    const p3 = { x: 600, y: 200 };
    const colliding = findCollidingObstacles(p0, p3, [obstacleNode], 'node-start', 'node-end');
    assert.equal(colliding.length, 1);
    assert.equal(colliding[0].id, 'node-mid');

    // Section nodes are ignored as obstacles
    const sectionNode = {
      id: 'sec-1',
      type: 'sectionNode',
      position: { x: 250, y: 100 },
      measured: { width: 300, height: 200 }
    };
    const notCollidingSection = findCollidingObstacles(p0, p3, [sectionNode], 'node-start', 'node-end');
    assert.equal(notCollidingSection.length, 0);
  });

  it('default mode "n8n" delivers original direct n8n bezier curves', () => {
    const nodes = [
      { id: 'node-1', position: { x: 0, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-obstacle', position: { x: 300, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-2', position: { x: 600, y: 150 }, measured: { width: 150, height: 100 } }
    ];

    // Standardmodus n8n erzeugt immer saubere direkte Bezierkurven
    const routing = calculateSmartEdgeRouting({
      edgeId: 'e1',
      sourceX: 150,
      sourceY: 200,
      targetX: 600,
      targetY: 200,
      sourcePosition: 'right',
      targetPosition: 'left',
      sourceNodeId: 'node-1',
      targetNodeId: 'node-2',
      nodes,
      mode: 'n8n'
    });

    assert.equal(routing.isDetour, false);
    assert.ok(routing.path.startsWith('M'));
  });

  it('optional mode "smart" calculates clean local detour routing when obstacles exist', () => {
    const nodes = [
      { id: 'node-1', position: { x: 0, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-obstacle', position: { x: 300, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-2', position: { x: 600, y: 150 }, measured: { width: 150, height: 100 } }
    ];

    const routing = calculateSmartEdgeRouting({
      edgeId: 'e-detour',
      sourceX: 150,
      sourceY: 200,
      targetX: 600,
      targetY: 200,
      sourcePosition: 'right',
      targetPosition: 'left',
      sourceNodeId: 'node-1',
      targetNodeId: 'node-2',
      nodes,
      mode: 'smart'
    });

    assert.equal(routing.isDetour, true);
    assert.ok(routing.path.includes('C'));
    assert.ok(typeof routing.labelX === 'number');
    assert.ok(typeof routing.labelY === 'number');
  });

  it('assigns parallel lanes nebeneinander for two detouring edges in smart mode', () => {
    const nodes = [
      { id: 'node-1', position: { x: 0, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-obstacle', position: { x: 300, y: 150 }, measured: { width: 150, height: 100 } },
      { id: 'node-2', position: { x: 600, y: 150 }, measured: { width: 150, height: 100 } }
    ];

    const edges = [
      { id: 'edge-a', source: 'node-1', target: 'node-2' },
      { id: 'edge-b', source: 'node-1', target: 'node-2' }
    ];

    const routingA = calculateSmartEdgeRouting({
      edgeId: 'edge-a',
      sourceX: 150,
      sourceY: 200,
      targetX: 600,
      targetY: 200,
      sourceNodeId: 'node-1',
      targetNodeId: 'node-2',
      nodes,
      edges,
      mode: 'smart'
    });

    const routingB = calculateSmartEdgeRouting({
      edgeId: 'edge-b',
      sourceX: 150,
      sourceY: 200,
      targetX: 600,
      targetY: 200,
      sourceNodeId: 'node-1',
      targetNodeId: 'node-2',
      nodes,
      edges,
      mode: 'smart'
    });

    assert.equal(routingA.isDetour, true);
    assert.equal(routingB.isDetour, true);
    assert.notEqual(routingA.laneIndex, routingB.laneIndex);
    assert.notEqual(routingA.detourY, routingB.detourY);
    assert.equal(Math.abs(routingA.detourY - routingB.detourY), 16);
  });
});
