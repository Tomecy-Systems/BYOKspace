/**
 * Workflow Runner (DAG Engine) for Mosaicoder Workflow Hub
 * 
 * Führt den Graphen topologisch und eventbasiert aus, unterstützt Abort,
 * Live-Statusanzeige und Verzweigungen (If/Else).
 */

import { executeNode } from './nodeExecutors.js';
import { t as i18nT } from '../../../i18n/index.js';

export class WorkflowRunner {
  constructor({ nodes = [], edges = [], context = {}, callbacks = {} }) {
    this.nodes = (nodes || []).filter(n => n.type !== 'sectionNode');
    this.edges = edges;
    this.context = context;
    this.callbacks = callbacks;
    this.abortController = new AbortController();
    this.outputs = new Map();
    this.isRunning = false;
  }

  stop() {
    this.abortController.abort();
    this.isRunning = false;
  }

  async run(initialPayload = {}) {
    this.isRunning = true;
    const { onNodeStart, onNodeFinish, onNodeError, onFinish } = this.callbacks;

    // Node-Lookup Maps
    const nodeMap = new Map();
    this.nodes.forEach(n => nodeMap.set(n.id, n));

    // Adjazenzlisten erstellen
    const outgoingEdges = new Map(); // sourceId -> Array<Edge>
    const incomingEdges = new Map(); // targetId -> Array<Edge>

    this.nodes.forEach(n => {
      outgoingEdges.set(n.id, []);
      incomingEdges.set(n.id, []);
    });

    this.edges.forEach(edge => {
      if (outgoingEdges.has(edge.source)) {
        outgoingEdges.get(edge.source).push(edge);
      }
      if (incomingEdges.has(edge.target)) {
        incomingEdges.get(edge.target).push(edge);
      }
    });

    // Start-Knoten ermitteln (Trigger-Nodes oder Knoten ohne eingehende Kanten)
    let startNodes = this.nodes.filter(n => n.type === 'triggerNode');
    if (startNodes.length === 0) {
      startNodes = this.nodes.filter(n => (incomingEdges.get(n.id) || []).length === 0);
    }
    if (startNodes.length === 0 && this.nodes.length > 0) {
      startNodes = [this.nodes[0]];
    }

    const executed = new Set();
    const queue = [...startNodes];

    try {
      while (queue.length > 0) {
        if (this.abortController.signal.aborted) {
          throw new Error(i18nT('workflows.runner.abortedByUser'));
        }

        const currentNode = queue.shift();
        if (executed.has(currentNode.id)) continue;

        // Eingangsdaten sammeln
        const incoming = incomingEdges.get(currentNode.id) || [];
        let nodeInput = initialPayload;

        if (incoming.length > 0) {
          const parentOutputs = incoming
            .map(e => this.outputs.get(e.source))
            .filter(Boolean);

          if (parentOutputs.length === 1) {
            nodeInput = parentOutputs[0];
          } else if (parentOutputs.length > 1) {
            nodeInput = {
              combined: true,
              inputs: parentOutputs
            };
          }
        }

        // 1. Start-Event senden
        onNodeStart?.(currentNode.id);

        let result;
        try {
          // 2. Node ausführen
          result = await executeNode(currentNode, nodeInput, {
            ...this.context,
            signal: this.abortController.signal
          });
          
          this.outputs.set(currentNode.id, result);
          executed.add(currentNode.id);
          onNodeFinish?.(currentNode.id, result);
        } catch (nodeErr) {
          onNodeError?.(currentNode.id, nodeErr);
          throw nodeErr;
        }

        // 3. Nachfolgende Knoten in die Queue stellen
        const outgoing = outgoingEdges.get(currentNode.id) || [];
        for (const edge of outgoing) {
          // Wenn es ein Logic-Node ist, nur den zutreffenden Zweig (true/false) weiterverfolgen
          if (currentNode.type === 'logicNode') {
            const branch = result.branch || 'true';
            if (edge.sourceHandle && edge.sourceHandle !== branch) {
              continue; // Nicht passender Zweig wird übersprungen
            }
          }

          const targetNode = nodeMap.get(edge.target);
          if (targetNode && !executed.has(targetNode.id)) {
            // Sicherstellen, dass alle nötigen Vorgänger bereit sind
            queue.push(targetNode);
          }
        }
      }

      this.isRunning = false;
      onFinish?.({ success: true, outputs: Object.fromEntries(this.outputs) });
      return { success: true, outputs: Object.fromEntries(this.outputs) };
    } catch (err) {
      this.isRunning = false;
      onFinish?.({ success: false, error: err.message });
      throw err;
    }
  }
}
