import React, { useState, useMemo } from 'react';
import {
  Play,
  Sparkles,
  FileText,
  Save,
  Globe,
  GitBranch,
  Code2,
  Image as ImageIcon,
  Mic,
  Music,
  MessageSquare,
  Send,
  ChevronDown,
  ChevronRight,
  Plus,
  Layout
} from 'lucide-react';
import { useTranslation } from '../../../context/I18nContext';

export default function NodePalette({ onAddNode }) {
  const { t } = useTranslation();
  const [openCategories, setOpenCategories] = useState({
    trigger: true,
    chat: true,
    code: true,
    ai: true,
    studio: true,
    logic: false,
    layout: false
  });

  const categories = useMemo(
    () => [
      {
        id: 'trigger',
        name: t('workflows.palette.categories.trigger'),
        items: [
          {
            key: 'manualTrigger',
            type: 'triggerNode',
            label: t('workflows.palette.items.manualTrigger.label'),
            icon: Play,
            color: 'from-amber-600 to-orange-600',
            data: { triggerType: 'manual', label: t('workflows.palette.items.manualTrigger.nodeLabel') }
          },
          {
            key: 'webhookTrigger',
            type: 'triggerNode',
            label: t('workflows.palette.items.webhookTrigger.label'),
            icon: Globe,
            color: 'from-amber-600 to-orange-600',
            data: {
              triggerType: 'webhook',
              httpMethod: 'POST',
              path: '/webhook',
              label: t('workflows.palette.items.webhookTrigger.nodeLabel')
            }
          }
        ]
      },
      {
        id: 'chat',
        name: t('workflows.palette.categories.chat'),
        items: [
          {
            key: 'chatSend',
            type: 'chatNode',
            label: t('workflows.palette.items.chatSend.label'),
            icon: Send,
            color: 'from-purple-600 to-indigo-600',
            data: {
              label: t('workflows.palette.items.chatSend.nodeLabel'),
              mode: 'send',
              sender: t('workflows.palette.items.chatSend.sender'),
              template: t('workflows.palette.items.chatSend.template')
            }
          },
          {
            key: 'chatInput',
            type: 'chatNode',
            label: t('workflows.palette.items.chatInput.label'),
            icon: MessageSquare,
            color: 'from-blue-600 to-indigo-600',
            data: {
              label: t('workflows.palette.items.chatInput.nodeLabel'),
              mode: 'input',
              sender: t('workflows.palette.items.chatInput.sender'),
              prompt: t('workflows.palette.items.chatInput.prompt')
            }
          }
        ]
      },
      {
        id: 'code',
        name: t('workflows.palette.categories.code'),
        items: [
          {
            key: 'readActiveEditor',
            type: 'fileNode',
            label: t('workflows.palette.items.readActiveEditor.label'),
            icon: Code2,
            color: 'from-amber-600 to-indigo-600',
            data: {
              label: t('workflows.palette.items.readActiveEditor.nodeLabel'),
              mode: 'read',
              useActiveEditor: true,
              filePath: '__active__'
            }
          },
          {
            key: 'writeActiveEditor',
            type: 'fileNode',
            label: t('workflows.palette.items.writeActiveEditor.label'),
            icon: Save,
            color: 'from-emerald-600 to-teal-600',
            data: {
              label: t('workflows.palette.items.writeActiveEditor.nodeLabel'),
              mode: 'write',
              writeToActiveEditor: true,
              content: '{{input}}'
            }
          },
          {
            key: 'readFile',
            type: 'fileNode',
            label: t('workflows.palette.items.readFile.label'),
            icon: FileText,
            color: 'from-blue-600 to-cyan-600',
            data: { label: t('workflows.palette.items.readFile.nodeLabel'), mode: 'read', filePath: 'src/App.jsx' }
          },
          {
            key: 'writeFile',
            type: 'fileNode',
            label: t('workflows.palette.items.writeFile.label'),
            icon: Save,
            color: 'from-emerald-600 to-teal-600',
            data: { label: t('workflows.palette.items.writeFile.nodeLabel'), mode: 'write', filePath: 'output.txt' }
          }
        ]
      },
      {
        id: 'ai',
        name: t('workflows.palette.categories.ai'),
        items: [
          {
            key: 'llmText',
            type: 'llmNode',
            label: t('workflows.palette.items.llmText.label'),
            icon: Sparkles,
            color: 'from-purple-600 to-indigo-600',
            data: {
              label: t('workflows.palette.items.llmText.nodeLabel'),
              prompt: t('workflows.palette.items.llmText.prompt')
            }
          }
        ]
      },
      {
        id: 'studio',
        name: t('workflows.palette.categories.studio'),
        items: [
          {
            key: 'studioImage',
            type: 'studioNode',
            label: t('workflows.palette.items.studioImage.label'),
            icon: ImageIcon,
            color: 'from-pink-600 to-rose-600',
            data: { label: t('workflows.palette.items.studioImage.nodeLabel'), studioType: 'image', prompt: '{{input}}' }
          },
          {
            key: 'studioVoice',
            type: 'studioNode',
            label: t('workflows.palette.items.studioVoice.label'),
            icon: Mic,
            color: 'from-blue-600 to-indigo-600',
            data: { label: t('workflows.palette.items.studioVoice.nodeLabel'), studioType: 'voice', prompt: '{{input}}' }
          },
          {
            key: 'studioMusic',
            type: 'studioNode',
            label: t('workflows.palette.items.studioMusic.label'),
            icon: Music,
            color: 'from-purple-600 to-violet-600',
            data: { label: t('workflows.palette.items.studioMusic.nodeLabel'), studioType: 'music', prompt: '{{input}}' }
          }
        ]
      },
      {
        id: 'logic',
        name: t('workflows.palette.categories.logic'),
        items: [
          {
            key: 'logicCondition',
            type: 'logicNode',
            label: t('workflows.palette.items.logicCondition.label'),
            icon: GitBranch,
            color: 'from-indigo-600 to-violet-700',
            data: { label: t('workflows.palette.items.logicCondition.nodeLabel'), expression: 'Boolean(input.data)' }
          },
          {
            key: 'codeSandbox',
            type: 'codeNode',
            label: t('workflows.palette.items.codeSandbox.label'),
            icon: Code2,
            color: 'from-yellow-600 to-amber-700',
            data: { label: t('workflows.palette.items.codeSandbox.nodeLabel'), code: 'return { processed: true, ...input };' }
          },
          {
            key: 'httpRequest',
            type: 'httpNode',
            label: t('workflows.palette.items.httpRequest.label'),
            icon: Globe,
            color: 'from-cyan-600 to-blue-700',
            data: {
              label: t('workflows.palette.items.httpRequest.nodeLabel'),
              url: 'https://jsonplaceholder.typicode.com/todos/1',
              method: 'GET'
            }
          }
        ]
      },
      {
        id: 'layout',
        name: t('workflows.palette.categories.layout'),
        items: [
          {
            key: 'section',
            type: 'sectionNode',
            label: t('workflows.palette.items.section.label'),
            icon: Layout,
            color: 'from-slate-600 to-indigo-700',
            data: {
              label: t('workflows.palette.items.section.nodeLabel'),
              color: 'slate',
              isCollapsed: false,
              width: 620,
              height: 360
            }
          }
        ]
      }
    ],
    [t]
  );

  const toggleCategory = (catId) => {
    setOpenCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleDragStart = (e, item) => {
    e.dataTransfer.setData('application/reactflow', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-64 h-full bg-[#111218] border-r border-[#1e2029] flex flex-col select-none overflow-hidden">
      <div className="p-3 border-b border-[#1e2029] flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {t('workflows.palette.title')}
        </span>
        <span className="text-[10px] text-gray-500 bg-[#161720] px-1.5 py-0.5 rounded border border-gray-800">
          {t('workflows.palette.hint')}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {categories.map(cat => {
          const isOpen = openCategories[cat.id];
          return (
            <div key={cat.id} className="border border-[#1e2029] rounded-lg overflow-hidden bg-[#161722]/50">
              <button
                type="button"
                onClick={() => toggleCategory(cat.id)}
                className="w-full px-2.5 py-2 flex items-center justify-between text-xs font-medium text-gray-300 hover:text-white bg-[#161722] hover:bg-[#1c1d2c] transition-colors"
              >
                <span>{cat.name}</span>
                {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {isOpen && (
                <div className="p-1.5 space-y-1">
                  {cat.items.map(item => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.key}
                        draggable
                        onDragStart={(e) => handleDragStart(e, item)}
                        onClick={() => onAddNode?.(item)}
                        className="group flex items-center justify-between p-2 rounded-md bg-[#12131c] hover:bg-[#1a1b28] border border-transparent hover:border-purple-500/40 cursor-grab active:cursor-grabbing transition-all text-xs text-gray-300 hover:text-white"
                        title={t('workflows.palette.addTooltip')}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-5 h-5 rounded bg-gradient-to-tr ${item.color} flex items-center justify-center shrink-0`}>
                            <Icon className="w-3 h-3 text-white" />
                          </div>
                          <span className="text-[11px] font-medium">{item.label}</span>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
