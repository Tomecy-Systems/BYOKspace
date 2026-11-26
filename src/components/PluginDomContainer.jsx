import React, { useEffect, useRef } from 'react';
import { t } from '../i18n';

/**
 * Shared DOM mounting wrapper for plugin-rendered views (Sidebar tabs, Modals, Stage tabs, Settings panels).
 */
export default function PluginDomContainer({ renderFn, extraArgs = [], className = '', label = 'Plugin' }) {
  const containerRef = useRef(null);
  const argsRef = useRef(extraArgs);
  argsRef.current = extraArgs;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof renderFn !== 'function') return;
    container.innerHTML = '';
    let cleanup = null;

    try {
      cleanup = renderFn(container, ...argsRef.current);
    } catch (err) {
      console.error(`[${label}] Render-Fehler:`, err);
      container.innerHTML = `<div style="padding: 12px; color: #f87171; font-size: 12px;">${t('common.pluginDom.renderError', { label })}<pre style="margin-top: 6px; font-size: 11px; white-space: pre-wrap;">${err.message}</pre></div>`;
    }

    return () => {
      if (typeof cleanup === 'function') {
        try {
          cleanup();
        } catch (e) {
          console.warn(`[${label}] Cleanup-Fehler:`, e);
        }
      }
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [renderFn, label]);

  return <div ref={containerRef} className={className} />;
}
