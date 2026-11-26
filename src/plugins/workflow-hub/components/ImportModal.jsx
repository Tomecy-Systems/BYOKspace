import React, { useState, useMemo } from 'react';
import { X, Upload, Sparkles, Check, AlertTriangle, Layers } from 'lucide-react';
import { parseN8nWorkflow } from '../adapters/n8nAdapter.js';
import { useTranslation } from '../../../context/I18nContext';

export default function ImportModal({ isOpen, onClose, onImportWorkflow }) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('paste'); // 'paste' | 'file' | 'templates'
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState(null);

  const sampleTemplates = useMemo(() => {
    const revStart = t('workflows.importModal.samples.review.startNode');
    const revRead = t('workflows.importModal.samples.review.readNode');
    const revAi = t('workflows.importModal.samples.review.aiNode');
    const revWrite = t('workflows.importModal.samples.review.writeNode');
    const whIn = t('workflows.importModal.samples.webhook.webhookNode');
    const whCheck = t('workflows.importModal.samples.webhook.checkNode');
    const whFwd = t('workflows.importModal.samples.webhook.forwardNode');
    return [
      {
        name: t('workflows.importModal.samples.review.name'),
        desc: t('workflows.importModal.samples.review.desc'),
        json: JSON.stringify({
          name: t('workflows.importModal.samples.review.workflowName'),
          nodes: [
            {
              id: 'node-start',
              name: revStart,
              type: 'n8n-nodes-base.manualTrigger',
              position: [100, 200]
            },
            {
              id: 'node-read',
              name: revRead,
              type: 'n8n-nodes-base.readWriteFile',
              parameters: { filePath: 'src/App.jsx', mode: 'read' },
              position: [350, 200]
            },
            {
              id: 'node-ai',
              name: revAi,
              type: '@n8n/n8n-nodes-langchain.agent',
              parameters: {
                model: 'gpt-4o-mini',
                prompt: t('workflows.importModal.samples.review.prompt')
              },
              position: [620, 200]
            },
            {
              id: 'node-write',
              name: revWrite,
              type: 'n8n-nodes-base.readWriteFile',
              parameters: { filePath: 'DOCS.md', mode: 'write' },
              position: [900, 200]
            }
          ],
          connections: {
            [revStart]: { main: [[{ node: revRead, type: 'main', index: 0 }]] },
            [revRead]: { main: [[{ node: revAi, type: 'main', index: 0 }]] },
            [revAi]: { main: [[{ node: revWrite, type: 'main', index: 0 }]] }
          }
        }, null, 2)
      },
      {
        name: t('workflows.importModal.samples.webhook.name'),
        desc: t('workflows.importModal.samples.webhook.desc'),
        json: JSON.stringify({
          name: t('workflows.importModal.samples.webhook.workflowName'),
          nodes: [
            {
              id: 'n-webhook',
              name: whIn,
              type: 'n8n-nodes-base.webhook',
              parameters: { httpMethod: 'POST', path: '/api/incoming' },
              position: [100, 200]
            },
            {
              id: 'n-if',
              name: whCheck,
              type: 'n8n-nodes-base.if',
              parameters: {},
              position: [380, 200]
            },
            {
              id: 'n-http',
              name: whFwd,
              type: 'n8n-nodes-base.httpRequest',
              parameters: { url: 'https://jsonplaceholder.typicode.com/posts', method: 'POST' },
              position: [660, 150]
            }
          ],
          connections: {
            [whIn]: { main: [[{ node: whCheck, type: 'main', index: 0 }]] },
            [whCheck]: { main: [[{ node: whFwd, type: 'main', index: 0 }]] }
          }
        }, null, 2)
      }
    ];
  }, [t]);

  if (!isOpen) return null;

  const handleImportJson = (textToImport) => {
    setError(null);
    try {
      const result = parseN8nWorkflow(textToImport || jsonText);
      onImportWorkflow(result);
      onClose();
    } catch (err) {
      setError(err.message || t('workflows.importModal.parseError'));
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        handleImportJson(content);
      }
    };
    reader.onerror = () => {
      setError(t('workflows.importModal.readError'));
    };
    reader.readAsText(file);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#13141f] border border-[#2a2d3d] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="p-4 border-b border-[#232530] flex items-center justify-between bg-[#181926]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-900/30">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {t('workflows.importModal.title')}
              </h3>
              <p className="text-[11px] text-gray-400">
                {t('workflows.importModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#232530] bg-[#141522] px-4 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('paste')}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-all ${
              activeTab === 'paste'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {t('workflows.importModal.tabPaste')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-all ${
              activeTab === 'file'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {t('workflows.importModal.tabFile')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition-all ${
              activeTab === 'templates'
                ? 'border-emerald-400 text-emerald-300'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            {t('workflows.importModal.tabTemplates')}
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex-1 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/40 flex items-center gap-2.5 text-xs text-red-200">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'paste' && (
            <div className="space-y-3">
              <label className="block text-xs text-gray-300">
                {t('workflows.importModal.pasteLabel')}
              </label>
              <textarea
                rows={12}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder='{ "nodes": [ ... ], "connections": { ... } }'
                className="w-full p-3 bg-[#0b0c10] border border-[#232530] rounded-xl text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}

          {activeTab === 'file' && (
            <div className="p-8 border-2 border-dashed border-[#2a2d3d] rounded-2xl flex flex-col items-center justify-center text-center bg-[#0d0e15] hover:border-emerald-500/50 transition-colors">
              <Upload className="w-10 h-10 text-emerald-400 mb-3" />
              <p className="text-sm font-semibold text-white mb-1">
                {t('workflows.importModal.dropTitle')}
              </p>
              <p className="text-xs text-gray-400 mb-4">
                {t('workflows.importModal.dropSubtitle')}
              </p>
              <label className="cursor-pointer px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow-lg transition-all">
                {t('workflows.importModal.selectFileBtn')}
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-400">
                {t('workflows.importModal.templatesSubtitle')}
              </p>
              {sampleTemplates.map((tpl, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-[#161722] border border-[#232530] hover:border-emerald-500/40 flex items-center justify-between gap-4 transition-all"
                >
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      {tpl.name}
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {tpl.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleImportJson(tpl.json)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-semibold shrink-0 transition-all"
                  >
                    {t('workflows.importModal.loadBtn')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {activeTab === 'paste' && (
          <div className="p-4 border-t border-[#232530] bg-[#181926] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              {t('workflows.importModal.cancelBtn')}
            </button>
            <button
              type="button"
              onClick={() => handleImportJson()}
              disabled={!jsonText.trim()}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-lg shadow-emerald-900/30 transition-all flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t('workflows.importModal.importBtn')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
