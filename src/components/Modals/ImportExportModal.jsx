import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import {
  buildFullSettingsBackup,
  summarizeStorageAreas,
  inspectSettingsBackup,
  applySettingsBackup
} from '../../utils/settingsBackup';
import {
  X,
  ArrowUpDown,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  RefreshCw,
  FileJson
} from 'lucide-react';

export default function ImportExportModal() {
  const { t, localeBcp47 } = useTranslation();
  const { isImportExportOpen, setIsImportExportOpen } = useApp();
  const [summary, setSummary] = useState({ totalKeys: 0, endpoints: 0, plugins: 0, workflows: 0, studioAndApp: 0 });
  const [feedback, setFeedback] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [clearBeforeImport, setClearBeforeImport] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isImportExportOpen) return;
    setSummary(summarizeStorageAreas());
    setFeedback(null);
    setPendingImport(null);
    setImportDone(false);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsImportExportOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isImportExportOpen, setIsImportExportOpen]);

  if (!isImportExportOpen) return null;

  const handleExportAll = () => {
    try {
      const backup = buildFullSettingsBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mosaicoder-full-settings-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setFeedback({
        type: 'success',
        message: t('settings.importExportModal.exportSuccess', { count: backup.totalKeys })
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: t('settings.importExportModal.exportError', { error: err.message })
      });
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const inspection = inspectSettingsBackup(String(event.target?.result || ''));
      if (!inspection.valid) {
        setPendingImport(null);
        setFeedback({ type: 'error', message: inspection.error });
        return;
      }
      setPendingImport({ ...inspection, fileName: file.name });
      setFeedback(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImport = () => {
    if (!pendingImport?.data) return;
    try {
      const result = applySettingsBackup(pendingImport.data, { clearExisting: clearBeforeImport });
      setSummary(summarizeStorageAreas());
      setImportDone(true);
      setPendingImport(null);
      setFeedback({
        type: 'success',
        message: t('settings.importExportModal.importSuccess', {
          count: result.appliedKeysCount,
          mode: result.mode === 'full' ? t('settings.importExportModal.modeFull') : t('settings.importExportModal.modeLegacy')
        })
      });
      setTimeout(() => {
        window.location.reload();
      }, 900);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: t('settings.importExportModal.importError', { error: err.message })
      });
    }
  };

  return (
    <div
      onClick={() => setIsImportExportOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-ide-panel border border-ide-border rounded-2xl w-full max-w-xl max-h-[88vh] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-ide-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
              <ArrowUpDown className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{t('settings.importExportModal.title')}</h2>
              <p className="text-[11px] text-gray-400">
                {t('settings.importExportModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsImportExportOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title={t('settings.importExportModal.closeTooltip')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300'
                  : 'bg-red-950/40 border-red-700/60 text-red-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Export Card */}
          <div className="p-4 rounded-xl bg-ide-card/60 border border-ide-border space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Download className="w-4 h-4 text-purple-400" />
                <span>{t('settings.importExportModal.exportCardTitle')}</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {t('settings.importExportModal.storageEntriesCount', { count: summary.totalKeys })}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="text-gray-400">{t('settings.importExportModal.areaApiProfiles')}</div>
                <div className="font-semibold text-white font-mono">{summary.endpoints}</div>
              </div>
              <div className="p-2 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="text-gray-400">{t('settings.importExportModal.areaPlugins')}</div>
                <div className="font-semibold text-white font-mono">{summary.plugins}</div>
              </div>
              <div className="p-2 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="text-gray-400">{t('settings.importExportModal.areaWorkflows')}</div>
                <div className="font-semibold text-white font-mono">{summary.workflows}</div>
              </div>
              <div className="p-2 rounded-lg bg-ide-subpanel border border-ide-border">
                <div className="text-gray-400">{t('settings.importExportModal.areaStudiosUi')}</div>
                <div className="font-semibold text-white font-mono">{summary.studioAndApp}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportAll}
              className="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('settings.importExportModal.exportAllBtn')}</span>
            </button>
          </div>

          {/* Import Card */}
          <div className="p-4 rounded-xl bg-ide-card/60 border border-ide-border space-y-3">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>{t('settings.importExportModal.importCardTitle')}</span>
            </h3>
            <p className="text-[11px] text-gray-400">
              {t('settings.importExportModal.importDescPre')}<code className="text-gray-300">v3.0</code>{t('settings.importExportModal.importDescMid')}
              <code className="text-gray-300">mosaicoder-settings.json</code>{t('settings.importExportModal.importDescPost')}<code className="text-gray-300">v2.0</code>).
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importDone}
              className="w-full py-2 px-4 rounded-xl bg-ide-subpanel hover:bg-ide-card text-gray-200 border border-ide-border text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <FileJson className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('settings.importExportModal.selectFileBtn')}</span>
            </button>

            {pendingImport && (
              <div className="p-3 rounded-xl bg-ide-subpanel border border-emerald-700/50 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-white truncate">{pendingImport.fileName}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                    {pendingImport.isFullBackup ? t('settings.importExportModal.badgeFull') : t('settings.importExportModal.badgeLegacy')} v{pendingImport.version}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 space-y-0.5">
                  <div>{t('settings.importExportModal.containedKeys')} <strong className="text-gray-200">{pendingImport.totalKeys}</strong></div>
                  <div>{t('settings.importExportModal.detectedEndpoints')} <strong className="text-gray-200">{pendingImport.endpointsCount}</strong></div>
                  {pendingImport.exportedAt && (
                    <div>{t('settings.importExportModal.exportedAt')} <strong className="text-gray-200">{new Date(pendingImport.exportedAt).toLocaleString(localeBcp47)}</strong></div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={clearBeforeImport}
                    onChange={(e) => setClearBeforeImport(e.target.checked)}
                    className="rounded border-ide-border bg-ide-bg text-purple-600 focus:ring-purple-500"
                  />
                  <span>{t('settings.importExportModal.clearBeforeImport')}</span>
                </label>

                <button
                  type="button"
                  onClick={handleApplyImport}
                  className="w-full py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('settings.importExportModal.applyAndReloadBtn')}</span>
                </button>
              </div>
            )}
          </div>

          {/* Security Notice */}
          <div className="p-2.5 rounded-xl bg-amber-950/25 border border-amber-800/40 flex items-start gap-2 text-[11px] text-amber-200/90">
            <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <span>
              <strong>{t('settings.importExportModal.securityTitle')}</strong> {t('settings.importExportModal.securityDesc')}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-ide-subpanel border-t border-ide-border flex items-center justify-end flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsImportExportOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-ide-card hover:bg-ide-bg text-gray-200 border border-ide-border text-xs font-medium transition-colors"
          >
            {t('settings.importExportModal.closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
