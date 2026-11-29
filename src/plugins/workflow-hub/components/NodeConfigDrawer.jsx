import React from 'react';
import { X, Trash2, Sliders, Play, Code2, Sparkles, FileText, Globe, GitBranch, BrainCircuit, Lock, Unlock } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useTranslation } from '../../../context/I18nContext';
import ModelSelect from '../../../components/ModelSelect';
import { getStoredWorkflowRoles } from './WorkflowModelRolesModal';

export default function NodeConfigDrawer({ selectedNode, onUpdateNodeData, onDeleteNode, onClose }) {
  const { t } = useTranslation();
  const {
    endpoints,
    primaryEndpointId,
    imageEndpointId,
    getEndpointChatModels,
    getEndpointImageModels,
    providerModelsCache
  } = useApp();

  if (!selectedNode) return null;

  const { id, type, data } = selectedNode;

  const effectiveEpId = data.endpointId || primaryEndpointId || endpoints?.[0]?.id;
  const availableChatModels = typeof getEndpointChatModels === 'function'
    ? getEndpointChatModels(effectiveEpId)
    : (providerModelsCache?.[effectiveEpId]?.chatModels || []);

  const effectiveImgEpId = data.endpointId || imageEndpointId || '';
  const availableImageModels = typeof getEndpointImageModels === 'function'
    ? getEndpointImageModels(effectiveImgEpId)
    : (providerModelsCache?.[effectiveImgEpId]?.imageModels || []);

  const handleChange = (field, value) => {
    onUpdateNodeData(id, {
      ...data,
      [field]: value
    });
  };

  return (
    <div className="w-full sm:w-80 absolute sm:relative inset-y-0 right-0 h-full bg-[#111218] border-l border-[#1e2029] flex flex-col select-none overflow-hidden shadow-2xl z-20">
      {/* Header */}
      <div className="p-3 border-b border-[#1e2029] flex items-center justify-between bg-[#161722]">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-purple-400" />
          <span className="text-xs font-semibold text-white tracking-wide">
            {t('workflows.drawer.title')}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Label Field */}
        <div>
          <label className="block text-[11px] font-medium text-gray-400 mb-1">
            {t('workflows.drawer.labelField')}
          </label>
          <input
            type="text"
            value={data.label || ''}
            onChange={(e) => handleChange('label', e.target.value)}
            className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* 1. Trigger Settings */}
        {type === 'triggerNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.triggerType')}
              </label>
              <select
                value={data.triggerType || 'manual'}
                onChange={(e) => handleChange('triggerType', e.target.value)}
                className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none focus:border-purple-500"
              >
                <option value="manual">{t('workflows.drawer.triggerOptions.manual')}</option>
                <option value="webhook">{t('workflows.drawer.triggerOptions.webhook')}</option>
                <option value="schedule">{t('workflows.drawer.triggerOptions.schedule')}</option>
                <option value="chat">{t('workflows.drawer.triggerOptions.chat')}</option>
              </select>
            </div>

            {data.triggerType === 'webhook' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.httpMethod')}</label>
                  <select
                    value={data.httpMethod || 'POST'}
                    onChange={(e) => handleChange('httpMethod', e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.webhookPath')}</label>
                  <input
                    type="text"
                    value={data.path || '/webhook'}
                    onChange={(e) => handleChange('path', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white"
                  />
                </div>
              </>
            )}

            {data.triggerType === 'schedule' && (
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.cronExpression')}</label>
                <input
                  type="text"
                  value={data.cron || '0 * * * *'}
                  onChange={(e) => handleChange('cron', e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono"
                />
              </div>
            )}
          </div>
        )}

        {/* 2. LLM Settings */}
        {type === 'llmNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            {/* Role Selector */}
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center gap-1.5">
                <BrainCircuit className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('workflows.drawer.assignedRole')}</span>
              </label>
              <select
                value={data.role || 'custom'}
                onChange={(e) => {
                  const roleId = e.target.value;
                  if (roleId === 'custom') {
                    handleChange('role', '');
                  } else {
                    const storedRoles = getStoredWorkflowRoles();
                    const matched = storedRoles.find(r => r.id === roleId);
                    if (matched) {
                      onUpdateNodeData(id, {
                        ...data,
                        role: roleId,
                        model: matched.model || data.model || 'gpt-4o-mini',
                        systemPrompt: matched.prompt || data.systemPrompt,
                        endpointId: matched.endpointId || data.endpointId
                      });
                    }
                  }
                }}
                className="w-full h-9 px-3 bg-[#0b0c10] border border-[#232530] rounded-lg text-white focus:outline-none focus:border-purple-500 text-xs font-medium cursor-pointer"
              >
                <option value="custom">{t('workflows.drawer.customRoleOption')}</option>
                {getStoredWorkflowRoles().map(r => (
                  <option key={r.id} value={r.id}>
                    {r.isDefault || r.id === 'default'
                      ? t('workflows.drawer.defaultRoleOption', {
                          name: t('workflows.rolesModal.defaultRoleName'),
                          model: r.model || t('workflows.drawer.globalModelFallback')
                        })
                      : t('workflows.drawer.customRoleEntry', {
                          name: r.name,
                          model: r.model || t('workflows.drawer.noModelFallback')
                        })}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                <span>{t('workflows.drawer.modelLabel')} {data.role && <span className="text-purple-400 font-normal">{t('workflows.drawer.assignedTag')}</span>}</span>
                <span className="text-[10px] text-gray-500 font-mono">{t('workflows.drawer.approvedCount', { count: availableChatModels.length })}</span>
              </label>
              <ModelSelect
                value={data.model || (availableChatModels[0]?.id || 'gpt-4o-mini')}
                onChange={(newModel) => handleChange('model', newModel)}
                models={availableChatModels}
                placeholder={t('workflows.drawer.searchModelPlaceholder')}
                className="w-full"
                buttonClassName="w-full h-9 px-3 bg-[#0b0c10] hover:bg-[#12131d] border border-[#232530] hover:border-purple-500/50 rounded-lg text-xs font-medium text-white focus:outline-none transition-colors"
                fontClassName="font-sans font-medium"
                direction="auto"
                showPrice={true}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.systemPrompt')}
              </label>
              <textarea
                rows={2}
                value={data.systemPrompt || ''}
                onChange={(e) => handleChange('systemPrompt', e.target.value)}
                placeholder={t('workflows.drawer.systemPromptPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.userPromptLabel')}
              </label>
              <textarea
                rows={5}
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder={t('workflows.drawer.userPromptPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none focus:border-purple-500 font-mono text-[11px]"
              />
            </div>
          </div>
        )}

        {/* 3. File Settings */}
        {type === 'fileNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.modeLabel')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('mode', 'read')}
                  className={`py-1.5 rounded text-center font-medium border ${
                    data.mode === 'read' || data.mode === 'activeEditor'
                      ? 'bg-blue-600/30 text-blue-300 border-blue-500'
                      : 'bg-[#0b0c10] text-gray-400 border-[#232530]'
                  }`}
                >
                  {t('workflows.drawer.readBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('mode', 'write')}
                  className={`py-1.5 rounded text-center font-medium border ${
                    data.mode === 'write' || data.mode === 'writeActiveEditor'
                      ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500'
                      : 'bg-[#0b0c10] text-gray-400 border-[#232530]'
                  }`}
                >
                  {t('workflows.drawer.writeBtn')}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2 bg-[#0b0c10] rounded border border-[#232530]">
              <input
                type="checkbox"
                id="useActiveEditorCheck"
                checked={Boolean(data.useActiveEditor || data.filePath === '__active__')}
                onChange={(e) => {
                  const checked = e.target.checked;
                  handleChange('useActiveEditor', checked);
                  if (checked) {
                    handleChange('filePath', '__active__');
                  } else if (data.filePath === '__active__') {
                    handleChange('filePath', 'src/App.jsx');
                  }
                }}
                className="rounded accent-amber-500 cursor-pointer"
              />
              <label htmlFor="useActiveEditorCheck" className="text-[11px] text-amber-300 font-medium cursor-pointer">
                {t('workflows.drawer.useActiveEditor')}
              </label>
            </div>

            {(!data.useActiveEditor && data.filePath !== '__active__') && (
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">
                  {t('workflows.drawer.filePathLabel')}
                </label>
                <input
                  type="text"
                  value={data.filePath || ''}
                  onChange={(e) => handleChange('filePath', e.target.value)}
                  placeholder={t('workflows.drawer.filePathPlaceholder')}
                  className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
            )}
          </div>
        )}

        {/* Chat Settings */}
        {type === 'chatNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.modeLabel')}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChange('mode', 'send')}
                  className={`py-1.5 rounded text-center font-medium border ${
                    (data.mode || 'send') === 'send'
                      ? 'bg-purple-600/30 text-purple-300 border-purple-500'
                      : 'bg-[#0b0c10] text-gray-400 border-[#232530]'
                  }`}
                >
                  {t('workflows.drawer.sendMessageBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => handleChange('mode', 'input')}
                  className={`py-1.5 rounded text-center font-medium border ${
                    data.mode === 'input'
                      ? 'bg-blue-600/30 text-blue-300 border-blue-500'
                      : 'bg-[#0b0c10] text-gray-400 border-[#232530]'
                  }`}
                >
                  {t('workflows.drawer.requestInputBtn')}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.senderName')}</label>
              <input
                type="text"
                value={data.sender || t('workflows.drawer.senderPlaceholder')}
                onChange={(e) => handleChange('sender', e.target.value)}
                placeholder={t('workflows.drawer.senderPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.messageTemplateLabel')}
              </label>
              <textarea
                rows={4}
                value={data.template || data.prompt || ''}
                onChange={(e) => {
                  handleChange('template', e.target.value);
                  handleChange('prompt', e.target.value);
                }}
                placeholder={t('workflows.drawer.messageTemplatePlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono text-[11px] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* 4. HTTP Settings */}
        {type === 'httpNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.httpMethodLabel')}</label>
              <select
                value={data.method || 'GET'}
                onChange={(e) => handleChange('method', e.target.value)}
                className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.urlLabel')}</label>
              <input
                type="text"
                value={data.url || ''}
                onChange={(e) => handleChange('url', e.target.value)}
                placeholder={t('workflows.drawer.urlPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* 5. Logic Settings */}
        {type === 'logicNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.logicExprLabel')}
              </label>
              <input
                type="text"
                value={data.expression || ''}
                onChange={(e) => handleChange('expression', e.target.value)}
                placeholder={t('workflows.drawer.logicExprPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* 6. Code Settings */}
        {type === 'codeNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.jsFunctionLabel')}
              </label>
              <textarea
                rows={6}
                value={data.code || ''}
                onChange={(e) => handleChange('code', e.target.value)}
                placeholder={t('workflows.drawer.jsFunctionPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono text-[11px] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* 7. Studio Settings */}
        {type === 'studioNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.studioTypeLabel')}</label>
              <select
                value={data.studioType || 'image'}
                onChange={(e) => handleChange('studioType', e.target.value)}
                className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
              >
                <option value="image">{t('workflows.drawer.studioOptions.image')}</option>
                <option value="voice">{t('workflows.drawer.studioOptions.voice')}</option>
                <option value="music">{t('workflows.drawer.studioOptions.music')}</option>
                <option value="video">{t('workflows.drawer.studioOptions.video')}</option>
              </select>
            </div>

            {data.studioType === 'image' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    {t('workflows.drawer.apiEndpointLabel')}
                  </label>
                  <select
                    value={data.endpointId || ''}
                    onChange={(e) => handleChange('endpointId', e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
                  >
                    <option value="">{t('workflows.drawer.defaultImageApi')}</option>
                    {endpoints?.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.name || ep.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    {t('workflows.drawer.imageModelLabel')}
                  </label>
                  <ModelSelect
                    value={data.model || (availableImageModels[0]?.id || '4o-image-api')}
                    onChange={(newModel) => handleChange('model', newModel)}
                    models={availableImageModels}
                    placeholder={t('workflows.drawer.imageModelPlaceholder')}
                    className="w-full"
                    showPrice={true}
                    direction="auto"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.resolutionLabel')}</label>
                  <select
                    value={data.size || '1024x1024'}
                    onChange={(e) => handleChange('size', e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white focus:outline-none"
                  >
                    <option value="1024x1024">{t('workflows.drawer.sizes.square')}</option>
                    <option value="1280x720">{t('workflows.drawer.sizes.landscape')}</option>
                    <option value="720x1280">{t('workflows.drawer.sizes.portrait')}</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.studioPromptLabel')}
              </label>
              <textarea
                rows={3}
                value={data.prompt || ''}
                onChange={(e) => handleChange('prompt', e.target.value)}
                placeholder={t('workflows.drawer.studioPromptPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono text-[11px]"
              />
            </div>
          </div>
        )}

        {/* 8. Section / Sticky Note Settings */}
        {type === 'sectionNode' && (
          <div className="space-y-3 pt-2 border-t border-[#1e2029]">
            {/* Bereich sperren / entsperren */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0b0c10] border border-[#232530]">
              <div className="flex items-center gap-2">
                {data.isLocked ? (
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Unlock className="w-4 h-4 text-gray-400 shrink-0" />
                )}
                <div>
                  <div className="text-[11px] font-medium text-white">
                    {data.isLocked ? t('workflows.drawer.sectionLocked') : t('workflows.drawer.sectionMovable')}
                  </div>
                  <div className="text-[10px] text-gray-500">
                    {data.isLocked ? t('workflows.drawer.sectionLockedDesc') : t('workflows.drawer.sectionMovableDesc')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleChange('isLocked', !data.isLocked)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  data.isLocked ? 'bg-amber-500' : 'bg-gray-700'
                }`}
                title={data.isLocked ? t('workflows.drawer.unlockSectionTooltip') : t('workflows.drawer.lockSectionTooltip')}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    data.isLocked ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.colorThemeLabel')}</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { key: 'slate', bg: 'bg-slate-700' },
                  { key: 'blue', bg: 'bg-blue-600' },
                  { key: 'emerald', bg: 'bg-emerald-600' },
                  { key: 'purple', bg: 'bg-purple-600' },
                  { key: 'amber', bg: 'bg-amber-600' },
                  { key: 'rose', bg: 'bg-rose-600' }
                ].map(theme => (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => handleChange('color', theme.key)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[10px] font-medium transition-all ${
                      (data.color || 'slate') === theme.key
                        ? 'border-white text-white bg-white/10 ring-1 ring-white/50'
                        : 'border-[#232530] text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${theme.bg}`} />
                    <span className="truncate">{t(`workflows.drawer.colors.${theme.key}`)}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.widthPx')}</label>
                <input
                  type="number"
                  min="280"
                  step="20"
                  value={data.width || 640}
                  onChange={(e) => handleChange('width', Number(e.target.value) || 280)}
                  className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1">{t('workflows.drawer.heightPx')}</label>
                <input
                  type="number"
                  min="140"
                  step="20"
                  value={data.height || 360}
                  onChange={(e) => handleChange('height', Number(e.target.value) || 140)}
                  className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white font-mono text-[11px] focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('workflows.drawer.notesLabel')}
              </label>
              <textarea
                rows={8}
                value={data.content || ''}
                onChange={(e) => handleChange('content', e.target.value)}
                placeholder={t('workflows.drawer.notesPlaceholder')}
                className="w-full px-2.5 py-1.5 bg-[#0b0c10] border border-[#232530] rounded-md text-white text-[11px] leading-relaxed focus:outline-none focus:border-purple-500 font-mono"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer / Delete */}
      <div className="p-3 border-t border-[#1e2029] bg-[#161722] flex items-center justify-between">
        <span className="text-[10px] text-gray-500 font-mono truncate max-w-[150px]">
          ID: {id}
        </span>
        <button
          type="button"
          onClick={() => onDeleteNode(id)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-xs font-medium transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t('workflows.drawer.deleteBtn')}</span>
        </button>
      </div>
    </div>
  );
}
