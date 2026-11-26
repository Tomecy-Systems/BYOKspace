import React, { useState, useEffect } from 'react';
import {
  X,
  BrainCircuit,
  Check,
  Plus,
  Trash2,
  Sparkles,
  RotateCcw,
  Star,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useTranslation } from '../../../context/I18nContext';
import { t as i18nT } from '../../../i18n/index.js';
import ModelSelect from '../../../components/ModelSelect';

export const DEFAULT_WORKFLOW_ROLE = {
  id: 'default',
  name: i18nT('workflows.rolesModal.defaultRoleName'),
  isDefault: true,
  endpointId: '',
  model: 'gpt-4o-mini',
  prompt: '',
  negativePrompt: ''
};

const STORAGE_KEY_V2 = 'mosaicoder_workflow_roles_v2';
const LEGACY_STORAGE_KEY_V1 = 'mosaicoder_workflow_roles_v1';

export function getStoredWorkflowRoles() {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hasDefault = parsed.some(r => r.id === 'default');
        if (hasDefault) {
          return parsed;
        }
        return [DEFAULT_WORKFLOW_ROLE, ...parsed];
      }
    }

    // Migration von v1 falls vorhanden
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      const entries = Object.entries(parsedV1);
      if (entries.length > 0) {
        const customRoles = [];
        let defaultModel = 'gpt-4o-mini';
        let defaultEp = '';

        entries.forEach(([key, val]) => {
          if (key === 'default' || key === 'fast' || key === 'planner') {
            if (val.model) defaultModel = val.model;
            if (val.endpointId) defaultEp = val.endpointId;
          }
          if (key !== 'default' && val.name) {
            customRoles.push({
              id: key,
              name: val.name,
              isDefault: false,
              endpointId: val.endpointId || '',
              model: val.model || 'gpt-4o-mini',
              prompt: val.prompt || val.promptPrefix || '',
              negativePrompt: val.negativePrompt || ''
            });
          }
        });

        return [
          {
            ...DEFAULT_WORKFLOW_ROLE,
            model: defaultModel,
            endpointId: defaultEp
          },
          ...customRoles
        ];
      }
    }
  } catch {}

  return [DEFAULT_WORKFLOW_ROLE];
}

export function saveStoredWorkflowRoles(rolesArray) {
  try {
    const sanitized = Array.isArray(rolesArray) && rolesArray.length > 0 
      ? rolesArray 
      : [DEFAULT_WORKFLOW_ROLE];
      
    // In V2 als Array speichern
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(sanitized));

    // Abwärtskompatibles V1 Map-Format für bestehende Runner / Tests
    const map = {};
    sanitized.forEach(r => {
      map[r.id] = {
        name: r.name,
        model: r.model,
        endpointId: r.endpointId,
        prompt: r.prompt || '',
        promptPrefix: r.prompt || '',
        negativePrompt: r.negativePrompt || ''
      };
    });
    localStorage.setItem(LEGACY_STORAGE_KEY_V1, JSON.stringify(map));
  } catch {}
}

export default function WorkflowModelRolesModal({
  isOpen,
  onClose,
  onApplyToWorkflowNodes
}) {
  const { t } = useTranslation();
  const { endpoints, providerModelsCache, primaryEndpointId, getEndpointChatModels } = useApp();
  const [roles, setRoles] = useState(() => getStoredWorkflowRoles());
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRoles(getStoredWorkflowRoles());
      setSavedSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRoleChange = (roleId, field, value) => {
    setRoles(prev =>
      prev.map(r => (r.id === roleId ? { ...r, [field]: value } : r))
    );
  };

  const handleAddNewRole = () => {
    const newRole = {
      id: `role_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      name: t('workflows.rolesModal.newRoleDefaultName'),
      isDefault: false,
      endpointId: primaryEndpointId || endpoints?.[0]?.id || '',
      model: 'gpt-4o-mini',
      prompt: '',
      negativePrompt: ''
    };
    setRoles(prev => [...prev, newRole]);
  };

  const handleDeleteRole = (roleId) => {
    if (roleId === 'default') return;
    setRoles(prev => prev.filter(r => r.id !== roleId));
  };

  const handleSave = () => {
    saveStoredWorkflowRoles(roles);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleApplyToWorkflow = () => {
    saveStoredWorkflowRoles(roles);
    onApplyToWorkflowNodes?.(roles);
    onClose();
  };

  const handleResetToDefaults = () => {
    if (confirm(t('workflows.rolesModal.confirmReset'))) {
      const resetList = [{
        ...DEFAULT_WORKFLOW_ROLE,
        name: t('workflows.rolesModal.defaultRoleName')
      }];
      setRoles(resetList);
      saveStoredWorkflowRoles(resetList);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-[#13141f] border border-[#2a2d3d] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="p-4 border-b border-[#232530] flex items-center justify-between bg-[#181926]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-900/30">
              <BrainCircuit className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">
                {t('workflows.rolesModal.title')}
              </h2>
              <p className="text-[11px] text-gray-400">
                {t('workflows.rolesModal.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddNewRole}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition-colors shadow-sm"
              title={t('workflows.rolesModal.newRoleTooltip')}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('workflows.rolesModal.newRoleBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleResetToDefaults}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              title={t('workflows.rolesModal.resetTooltip')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Roles List */}
        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          {roles.map(role => {
            const isDefault = role.isDefault || role.id === 'default';
            const effectiveEndpointId = role.endpointId || primaryEndpointId || endpoints?.[0]?.id;
            const availableChatModels = typeof getEndpointChatModels === 'function'
              ? getEndpointChatModels(effectiveEndpointId)
              : (providerModelsCache?.[effectiveEndpointId]?.chatModels || []);

            return (
              <div
                key={role.id}
                className={`p-4 rounded-xl transition-all flex flex-col gap-3 ${
                  isDefault 
                    ? 'bg-[#151624] border border-purple-500/40 shadow-sm' 
                    : 'bg-[#161722] border border-[#232530] hover:border-purple-500/30'
                }`}
              >
                {/* Role Header */}
                <div className="flex items-center justify-between">
                  {isDefault ? (
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-md">
                        <Star className="w-3.5 h-3.5 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">
                            {t('workflows.rolesModal.defaultRoleName')}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded font-medium bg-purple-500/20 text-purple-300 border border-purple-500/40">
                            {t('workflows.rolesModal.defaultBadge')}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          {t('workflows.rolesModal.defaultDesc')}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 flex-1 mr-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center shadow-md shrink-0">
                        <BrainCircuit className="w-3.5 h-3.5 text-white" />
                      </div>
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={role.name || ''}
                          onChange={(e) => handleRoleChange(role.id, 'name', e.target.value)}
                          placeholder={t('workflows.rolesModal.roleNamePlaceholder')}
                          className="px-2.5 py-1 bg-[#0b0c10] border border-[#232530] focus:border-purple-500 rounded-lg text-xs font-bold text-white placeholder-gray-500 focus:outline-none min-w-[200px] max-w-sm"
                        />
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-blue-500/10 text-blue-300 border border-blue-500/30">
                          {t('workflows.rolesModal.customBadge')}
                        </span>
                      </div>
                    </div>
                  )}

                  {!isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(role.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title={t('workflows.rolesModal.deleteRoleTooltip')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Model & Endpoint Selector Grid (Symmetric 2-Column) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Endpoint Select */}
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 mb-1">
                      {t('workflows.rolesModal.endpointLabel')}
                    </label>
                    <select
                      value={role.endpointId || effectiveEndpointId || ''}
                      onChange={(e) => handleRoleChange(role.id, 'endpointId', e.target.value)}
                      className="w-full h-9 px-3 bg-[#0b0c10] border border-[#232530] rounded-lg text-xs font-medium text-white focus:outline-none focus:border-purple-500 transition-colors cursor-pointer"
                    >
                      {(endpoints || []).map(ep => (
                        <option key={ep.id} value={ep.id}>
                          {ep.name || ep.id}
                        </option>
                      ))}
                      {(!endpoints || endpoints.length === 0) && (
                        <option value="default">{t('workflows.rolesModal.defaultEndpointOption')}</option>
                      )}
                    </select>
                  </div>

                  {/* Model Select with Search & Approval Filtering */}
                  <div>
                    <label className="block text-[10px] font-medium text-gray-400 mb-1">
                      {t('workflows.rolesModal.assignedModelLabel')} <span className="text-purple-400 font-normal">{t('workflows.rolesModal.approvedCount', { count: availableChatModels.length })}</span>
                    </label>
                    <ModelSelect
                      value={role.model || (availableChatModels[0]?.id || 'gpt-4o-mini')}
                      onChange={(newModel) => handleRoleChange(role.id, 'model', newModel)}
                      models={availableChatModels}
                      placeholder={t('workflows.rolesModal.searchModelPlaceholder')}
                      className="w-full"
                      buttonClassName="w-full h-9 px-3 bg-[#0b0c10] hover:bg-[#12131d] border border-[#232530] hover:border-purple-500/50 rounded-lg text-xs font-medium text-white focus:outline-none transition-colors"
                      fontClassName="font-sans font-medium"
                      direction="auto"
                      align="right"
                      showPrice={true}
                    />
                  </div>
                </div>

                {/* Custom Role: Positiv-Prompt & Negativ-Prompt */}
                {!isDefault && (
                  <div className="space-y-2.5 pt-1 border-t border-[#1e2029]">
                    {/* Positiv Prompt */}
                    <div>
                      <label className="block text-[10px] font-medium text-emerald-400 mb-1 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t('workflows.rolesModal.positivePromptLabel')}</span>
                      </label>
                      <textarea
                        rows={2}
                        value={role.prompt || ''}
                        onChange={(e) => handleRoleChange(role.id, 'prompt', e.target.value)}
                        placeholder={t('workflows.rolesModal.positivePromptPlaceholder')}
                        className="w-full px-3 py-2 bg-[#0b0c10] border border-[#232530] focus:border-emerald-500/60 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none transition-colors"
                      />
                    </div>

                    {/* Negativ Prompt */}
                    <div>
                      <label className="block text-[10px] font-medium text-rose-400 mb-1 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>{t('workflows.rolesModal.negativePromptLabel')}</span>
                      </label>
                      <textarea
                        rows={2}
                        value={role.negativePrompt || ''}
                        onChange={(e) => handleRoleChange(role.id, 'negativePrompt', e.target.value)}
                        placeholder={t('workflows.rolesModal.negativePromptPlaceholder')}
                        className="w-full px-3 py-2 bg-[#0b0c10] border border-[#232530] focus:border-rose-500/60 rounded-lg text-xs text-gray-200 placeholder-gray-600 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#232530] bg-[#181926] flex items-center justify-between">
          <div className="text-xs text-emerald-400 font-medium">
            {savedSuccess && t('workflows.rolesModal.savedSuccess')}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-[#2a2d3d] text-gray-300 hover:text-white text-xs font-medium transition-colors"
            >
              {t('workflows.rolesModal.cancelBtn')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium transition-colors border border-gray-700 flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('workflows.rolesModal.saveBtn')}</span>
            </button>
            <button
              type="button"
              onClick={handleApplyToWorkflow}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold transition-all shadow-md flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('workflows.rolesModal.saveAndApplyBtn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
