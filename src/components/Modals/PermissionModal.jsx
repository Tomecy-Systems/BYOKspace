import React from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { X, ShieldCheck, Lock, Unlock } from 'lucide-react';

export default function PermissionModal() {
  const { t } = useTranslation();
  const { isPermissionsOpen, setIsPermissionsOpen, permissions, setPermissions } = useApp();

  if (!isPermissionsOpen) return null;

  return (
    <div
      onClick={() => setIsPermissionsOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-ide-panel border border-ide-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-ide-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">{t('settings.permissionsModal.title')}</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsPermissionsOpen(false)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title={t('common.actions.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3 text-xs text-gray-300">
          <p className="text-gray-400">
            {t('settings.permissionsModal.subtitle')}
          </p>

          <div
            onClick={() => setPermissions('rw')}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
              permissions === 'rw'
                ? 'bg-emerald-950/30 border-emerald-500/80 text-white shadow-sm'
                : 'bg-ide-card border-ide-border text-gray-400 hover:bg-ide-subpanel'
            }`}
          >
            <Unlock className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-xs block text-white">{t('settings.permissionsModal.rwTitle')}</span>
              <span className="text-[11px] text-gray-400">
                {t('settings.permissionsModal.rwDesc')}
              </span>
            </div>
          </div>

          <div
            onClick={() => setPermissions('ro')}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
              permissions === 'ro'
                ? 'bg-amber-950/30 border-amber-500/80 text-white shadow-sm'
                : 'bg-ide-card border-ide-border text-gray-400 hover:bg-ide-subpanel'
            }`}
          >
            <Lock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-xs block text-white">{t('settings.permissionsModal.roTitle')}</span>
              <span className="text-[11px] text-gray-400">
                {t('settings.permissionsModal.roDesc')}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-ide-subpanel border-t border-ide-border flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsPermissionsOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors"
          >
            {t('settings.permissionsModal.doneBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
