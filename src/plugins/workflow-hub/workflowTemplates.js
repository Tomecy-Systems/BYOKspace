/**
 * Curated Workflow Templates for Mosaicoder Workflow Hub & Chat Bridge
 */

export const CURATED_WORKFLOW_TEMPLATES = [
  {
    id: 'ki-code-review',
    title: 'KI Code-Review & Auto-Dokumentation',
    category: 'KI & Entwicklung',
    iconName: 'Bot',
    badgeColor: 'border-purple-500/40 text-purple-300 bg-purple-500/10',
    description: 'Liest eine Projektdatei ein, lässt ein LLM den Code analysieren sowie dokumentieren und speichert das Ergebnis in DOCS.md.',
    workflow: {
      name: 'KI Code Review & Docs',
      nodes: [
        {
          id: 'trigger-1',
          type: 'triggerNode',
          position: { x: 80, y: 160 },
          data: {
            label: 'Manueller Start',
            triggerType: 'manual',
            status: 'idle'
          }
        },
        {
          id: 'file-read-1',
          type: 'fileNode',
          position: { x: 360, y: 160 },
          data: {
            label: 'Quellcode lesen',
            mode: 'read',
            filePath: 'src/App.jsx',
            status: 'idle'
          }
        },
        {
          id: 'llm-review-1',
          type: 'llmNode',
          position: { x: 640, y: 160 },
          data: {
            label: 'KI Architekt & Review',
            model: 'gpt-4o-mini',
            prompt: 'Analysiere folgenden Code auf Architektur, Clean Code und Best Practices. Schreibe eine strukturierte Dokumentation:\n\n{{input}}',
            status: 'idle'
          }
        },
        {
          id: 'file-write-1',
          type: 'fileNode',
          position: { x: 920, y: 160 },
          data: {
            label: 'DOCS.md speichern',
            mode: 'write',
            filePath: 'DOCS.md',
            content: '# 📚 Projekt-Dokumentation\n\n{{input}}',
            status: 'idle'
          }
        }
      ],
      edges: [
        { id: 'e1', source: 'trigger-1', target: 'file-read-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e2', source: 'file-read-1', target: 'llm-review-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e3', source: 'llm-review-1', target: 'file-write-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'multi-agent-refactor',
    title: 'Multi-Agent Architektur & Refactoring',
    category: 'Multi-Agenten',
    iconName: 'Sparkles',
    badgeColor: 'border-blue-500/40 text-blue-300 bg-blue-500/10',
    description: 'Zweistufige Pipeline: Architekt plant modulare Struktur, Coder erzeugt optimierten Refactoring-Code.',
    workflow: {
      name: 'Multi-Agent Refactoring',
      nodes: [
        {
          id: 'trigger-start',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: { label: 'Start Trigger', triggerType: 'manual', status: 'idle' }
        },
        {
          id: 'llm-architect',
          type: 'llmNode',
          position: { x: 380, y: 180 },
          data: {
            label: '1. Architekt (Planer)',
            model: 'gpt-4o',
            prompt: 'Plane ein vollständiges Refactoring für Modul X:\n1. Architektur-Ziele\n2. Komponenten-Schnittstellen\n3. Schritt-für-Schritt Plan\n\nInput: {{input}}',
            status: 'idle'
          }
        },
        {
          id: 'llm-coder',
          type: 'llmNode',
          position: { x: 680, y: 180 },
          data: {
            label: '2. Lead Coder (Umsetzung)',
            model: 'gpt-4o-mini',
            prompt: 'Setze den Architekturplan des Architekten in produktionsreifen Code um:\n\n{{input}}',
            status: 'idle'
          }
        },
        {
          id: 'file-save',
          type: 'fileNode',
          position: { x: 980, y: 180 },
          data: {
            label: 'Refactored Output speichern',
            mode: 'write',
            filePath: 'src/refactored.js',
            content: '{{input}}',
            status: 'idle'
          }
        }
      ],
      edges: [
        { id: 'e-ma-1', source: 'trigger-start', target: 'llm-architect', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-ma-2', source: 'llm-architect', target: 'llm-coder', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-ma-3', source: 'llm-coder', target: 'file-save', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'webhook-api-relay',
    title: 'Webhook Daten-Pipeline & API Relay',
    category: 'Automatisierung & Webhooks',
    iconName: 'Webhook',
    badgeColor: 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10',
    description: 'Empfängt Webhook-Payloads, validiert Bedingungen via Logic-Gate und leitet sie per HTTP POST an eine Remote-API weiter.',
    workflow: {
      name: 'Webhook Event Relay',
      nodes: [
        {
          id: 'node-webhook',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: {
            label: 'Inbound Webhook',
            triggerType: 'webhook',
            path: '/api/events',
            httpMethod: 'POST',
            status: 'idle'
          }
        },
        {
          id: 'node-logic',
          type: 'logicNode',
          position: { x: 380, y: 180 },
          data: {
            label: 'Filter & Validierung',
            conditionType: 'expression',
            expression: 'Boolean(input && (input.id || input.event))',
            status: 'idle'
          }
        },
        {
          id: 'node-http',
          type: 'httpNode',
          position: { x: 680, y: 180 },
          data: {
            label: 'Remote API Dispatch',
            url: 'https://httpbin.org/post',
            method: 'POST',
            body: '{{input}}',
            status: 'idle'
          }
        }
      ],
      edges: [
        { id: 'e-wh-1', source: 'node-webhook', target: 'node-logic', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-wh-2', source: 'node-logic', target: 'node-http', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'multimodal-content-studio',
    title: 'Multimodale Content-Pipeline',
    category: 'Generative Medien',
    iconName: 'Palette',
    badgeColor: 'border-pink-500/40 text-pink-300 bg-pink-500/10',
    description: 'Kombiniert Text-Generierung, Prompt-Synthese und Studio-Generierung für Bilder oder Musik.',
    workflow: {
      name: 'Content & Studio Pipeline',
      nodes: [
        {
          id: 'trigger-content',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: { label: 'Start Prompt', triggerType: 'manual', status: 'idle' }
        },
        {
          id: 'llm-writer',
          type: 'llmNode',
          position: { x: 380, y: 180 },
          data: {
            label: 'KI Prompt Enhancer',
            model: 'gpt-4o-mini',
            prompt: 'Optimiere die folgende Bildidee für ein High-End Kunstwerk:\n\n{{input}}',
            status: 'idle'
          }
        },
        {
          id: 'studio-image',
          type: 'studioNode',
          position: { x: 680, y: 180 },
          data: {
            label: 'Image Studio Generator',
            studioType: 'image',
            model: 'flux-schnell',
            prompt: '{{input}}',
            status: 'idle'
          }
        },
        {
          id: 'file-save-asset',
          type: 'fileNode',
          position: { x: 980, y: 180 },
          data: {
            label: 'Asset Log speichern',
            mode: 'write',
            filePath: 'public/generated-media.json',
            content: '{\n  "timestamp": "{{timestamp}}",\n  "result": "{{input}}"\n}',
            status: 'idle'
          }
        }
      ],
      edges: [
        { id: 'e-med-1', source: 'trigger-content', target: 'llm-writer', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-med-2', source: 'llm-writer', target: 'studio-image', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-med-3', source: 'studio-image', target: 'file-save-asset', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'bug-audit-pipeline',
    title: 'Automatisierter Bug-Audit & Patch',
    category: 'Qualität & Testing',
    iconName: 'ShieldCheck',
    badgeColor: 'border-teal-500/40 text-teal-300 bg-teal-500/10',
    description: 'Liest Konfiguration und Abhängigkeiten, identifiziert Sicherheits- oder Syntaxprobleme und schreibt einen Audit-Report.',
    workflow: {
      name: 'Security & Bug Audit',
      nodes: [
        {
          id: 'start-audit',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: { label: 'Audit Starten', triggerType: 'manual', status: 'idle' }
        },
        {
          id: 'read-package',
          type: 'fileNode',
          position: { x: 360, y: 180 },
          data: { label: 'package.json lesen', mode: 'read', filePath: 'package.json', status: 'idle' }
        },
        {
          id: 'llm-audit',
          type: 'llmNode',
          position: { x: 640, y: 180 },
          data: {
            label: 'KI Sicherheits-Audit',
            model: 'gpt-4o-mini',
            prompt: 'Analysiere diese package.json und erstelle einen Sicherheits- und Upgrade-Report:\n\n{{input}}',
            status: 'idle'
          }
        },
        {
          id: 'write-audit',
          type: 'fileNode',
          position: { x: 920, y: 180 },
          data: {
            label: 'AUDIT_REPORT.md sichern',
            mode: 'write',
            filePath: 'AUDIT_REPORT.md',
            content: '# 🛡️ Sicherheits- & Dependency-Report\n\n{{input}}',
            status: 'idle'
          }
        }
      ],
      edges: [
        { id: 'e-aud-1', source: 'start-audit', target: 'read-package', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-aud-2', source: 'read-package', target: 'llm-audit', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-aud-3', source: 'llm-audit', target: 'write-audit', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'chat-code-sync',
    title: 'Chat-zu-Code & Editor Sync',
    category: 'Chat & Code',
    iconName: 'MessageSquare',
    badgeColor: 'border-purple-500/40 text-purple-300 bg-purple-500/10',
    description: 'Empfängt Vorgaben aus dem Chat, generiert optimierten Code, schreibt ihn direkt in den aktiven Editor und benachrichtigt den Chat.',
    workflow: {
      name: 'Chat-zu-Code Pipeline',
      nodes: [
        {
          id: 'chat-in-1',
          type: 'chatNode',
          position: { x: 80, y: 180 },
          data: { label: 'Chat Anweisung', mode: 'input', prompt: 'Erstelle eine wiederverwendbare React-Komponente', status: 'idle' }
        },
        {
          id: 'llm-code-1',
          type: 'llmNode',
          position: { x: 380, y: 180 },
          data: { label: 'Code Generator LLM', model: 'gpt-4o-mini', prompt: 'Erstelle sauberen JSX-Code für folgende Anforderung:\n\n{{input}}', status: 'idle' }
        },
        {
          id: 'file-editor-1',
          type: 'fileNode',
          position: { x: 680, y: 180 },
          data: { label: 'In Editor einfügen', mode: 'write', writeToActiveEditor: true, content: '{{input}}', status: 'idle' }
        },
        {
          id: 'chat-out-1',
          type: 'chatNode',
          position: { x: 980, y: 180 },
          data: { label: 'Chat Bestätigung', mode: 'send', sender: 'Code Workflow', template: '✅ Code wurde erfolgreich generiert und in deinen Editor übertragen!', status: 'idle' }
        }
      ],
      edges: [
        { id: 'e-cc-1', source: 'chat-in-1', target: 'llm-code-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-cc-2', source: 'llm-code-1', target: 'file-editor-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-cc-3', source: 'file-editor-1', target: 'chat-out-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  },
  {
    id: 'image-studio-chat',
    title: 'Image Studio & Chat Visuals',
    category: 'Images & Chat',
    iconName: 'Image',
    badgeColor: 'border-pink-500/40 text-pink-300 bg-pink-500/10',
    description: 'Generiert mit KI einen detaillierten Bild-Prompt, rendert das Bild im Image Studio und sendet das Ergebnis an den Chat.',
    workflow: {
      name: 'Image Studio Pipeline',
      nodes: [
        {
          id: 'trig-img-1',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: { label: 'Start Trigger', triggerType: 'manual', status: 'idle' }
        },
        {
          id: 'llm-prompt-1',
          type: 'llmNode',
          position: { x: 380, y: 180 },
          data: { label: 'Prompt Enhancer', model: 'gpt-4o-mini', prompt: 'Erstelle einen hochdetaillierten Bild-Prompt im Cyberpunk/Sci-Fi Stil basierend auf: {{input}}', status: 'idle' }
        },
        {
          id: 'studio-img-1',
          type: 'studioNode',
          position: { x: 680, y: 180 },
          data: { label: 'Image Studio Render', studioType: 'image', size: '1024x1024', prompt: '{{input}}', status: 'idle' }
        },
        {
          id: 'chat-img-notify',
          type: 'chatNode',
          position: { x: 980, y: 180 },
          data: { label: 'An Chat melden', mode: 'send', sender: 'Image Studio Bot', template: '🎨 Dein neues Bild wurde im Image Studio gerendert!\n\nPrompt: {{input}}', status: 'idle' }
        }
      ],
      edges: [
        { id: 'e-img-1', source: 'trig-img-1', target: 'llm-prompt-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-img-2', source: 'llm-prompt-1', target: 'studio-img-1', type: 'deletable', animated: false, style: { strokeWidth: 2 } },
        { id: 'e-img-3', source: 'studio-img-1', target: 'chat-img-notify', type: 'deletable', animated: false, style: { strokeWidth: 2 } }
      ]
    }
  }
];
