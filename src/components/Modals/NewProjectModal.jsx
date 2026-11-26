import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { PROJECT_TEMPLATES } from '../../utils/projectTemplates';
import {
  X,
  Sparkles,
  FolderPlus,
  Globe,
  Code2,
  Terminal,
  Server,
  FileText,
  Check,
  Layers
} from 'lucide-react';

const ICON_MAP = {
  FolderPlus,
  Globe,
  Code2,
  Terminal,
  Server,
  FileText
};

export default function NewProjectModal() {
  const { t } = useTranslation();
  const {
    isNewProjectModalOpen,
    setIsNewProjectModalOpen,
    handleCreateNewProject,
    projects
  } = useApp();

  const [projectName, setProjectName] = useState(() => t('settings.newProjectModal.defaultName'));
  const [selectedTemplate, setSelectedTemplate] = useState('webapp');
  const [asParallel, setAsParallel] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isNewProjectModalOpen) return null;

  const handleClose = () => {
    if (isCreating) return;
    setErrorMsg('');
    setIsNewProjectModalOpen(false);
  };

  const handleCreate = async (e) => {
    e?.preventDefault();
    setErrorMsg('');
    const name = projectName.trim();
    if (!name) {
      setErrorMsg(t('settings.newProjectModal.nameRequired'));
      return;
    }

    setIsCreating(true);
    try {
      const res = await handleCreateNewProject({
        name,
        templateId: selectedTemplate,
        asParallel: projects.length > 0 ? asParallel : false
      });

      if (res) {
        setIsNewProjectModalOpen(false);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setErrorMsg(err.message || t('settings.newProjectModal.createError'));
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl bg-[#13141f] border border-ide-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-ide-border bg-[#181926]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-purple-900/40 bg-purple-950/40 border border-purple-500/20">
              <img src="/byokspace_logo.png" alt="Byokspace Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t('settings.newProjectModal.title')}</h2>
              <p className="text-xs text-gray-400">
                {t('settings.newProjectModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
            title={t('settings.newProjectModal.closeTooltip')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Project Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              {t('settings.newProjectModal.nameLabel')}
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder={t('settings.newProjectModal.namePlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e0f17] border border-ide-border text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              autoFocus
            />
          </div>

          {/* Template Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              {t('settings.newProjectModal.templateLabel')}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROJECT_TEMPLATES.map((tmpl) => {
                const IconComp = ICON_MAP[tmpl.icon] || Sparkles;
                const isSelected = selectedTemplate === tmpl.id;
                const tmplName = tmpl.nameKey ? t(tmpl.nameKey) : tmpl.name;
                const tmplBadge = tmpl.badgeKey ? t(tmpl.badgeKey) : tmpl.badge;
                const tmplDesc = tmpl.descriptionKey ? t(tmpl.descriptionKey) : tmpl.description;
                return (
                  <div
                    key={tmpl.id}
                    onClick={() => setSelectedTemplate(tmpl.id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-purple-900/25 border-purple-500 shadow-md shadow-purple-900/30'
                        : 'bg-[#181926]/60 border-ide-border/80 hover:border-gray-500 hover:bg-[#181926]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                              isSelected
                                ? 'bg-purple-600 text-white'
                                : 'bg-ide-card text-purple-400'
                            }`}
                          >
                            <IconComp className="w-4 h-4" />
                          </div>
                          <span className="font-medium text-xs text-white">
                            {tmplName}
                          </span>
                        </div>
                        {tmplBadge && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-medium">
                            {tmplBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-400 line-clamp-2">
                        {tmplDesc}
                      </p>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-ide-border/40 flex items-center justify-between text-[10px] text-gray-400">
                      <span>{t('settings.newProjectModal.starterFileLabel')} <code className="text-purple-300 font-mono">{tmpl.primaryFile}</code></span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parallel workspace option if projects already loaded */}
          {projects.length > 0 && (
            <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-900/30">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={asParallel}
                  onChange={(e) => setAsParallel(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded text-purple-600 bg-[#0e0f17] border-ide-border focus:ring-purple-500 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-semibold text-purple-200 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-purple-400" />
                    {t('settings.newProjectModal.parallelTitle')}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {asParallel
                      ? t('settings.newProjectModal.parallelOnDesc', { count: projects.length })
                      : t('settings.newProjectModal.parallelOffDesc')}
                  </p>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 border-t border-ide-border bg-[#181926]">
          <button
            type="button"
            onClick={handleClose}
            disabled={isCreating}
            className="px-4 py-2 rounded-lg text-xs font-medium text-gray-300 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
          >
            {t('settings.newProjectModal.cancelBtn')}
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={isCreating}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-900/30 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isCreating ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{t('settings.newProjectModal.creatingBtn')}</span>
              </>
            ) : (
              <>
                <FolderPlus className="w-4 h-4" />
                <span>{t('settings.newProjectModal.createBtn')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
