import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from './AppContext';
import { usePlugins } from './PluginContext';
import { pluginBus } from '../plugins/pluginBus';
import {
  ROUTE_AREAS,
  AREA_ROUTE_CONFIG,
  parsePathname,
  buildUrl,
  matchArea,
  matchTab
} from '../utils/routes';

const NavigationContext = createContext(null);

export function NavigationProvider({ children }) {
  const {
    appMode,
    setAppMode,
    studioMode,
    setStudioMode
  } = useApp();

  const {
    stageTabs,
    activeStageTabId,
    setActiveStageTabId
  } = usePlugins();

  // Aktuelle Referenzen auf States, um Closures stabil zu halten
  const appModeRef = useRef(appMode);
  appModeRef.current = appMode;

  const activeStageTabIdRef = useRef(activeStageTabId);
  activeStageTabIdRef.current = activeStageTabId;

  const stageTabsRef = useRef(stageTabs);
  stageTabsRef.current = stageTabs;

  const studioModeRef = useRef(studioMode);
  studioModeRef.current = studioMode;

  // Initiales Parsing beim ersten Aufruf
  const [currentRoute, setCurrentRoute] = useState(() => {
    const initialPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    return parsePathname(initialPath);
  });

  const currentRouteRef = useRef(currentRoute);
  currentRouteRef.current = currentRoute;

  // Gespeicherte Tabs pro Bereich (damit beim Wechsel der letzte Stand erhalten bleibt)
  const [areaTabs, setAreaTabs] = useState(() => {
    const init = currentRouteRef.current;
    const defaults = {
      code: 'files',
      music: 'text-to-music',
      voice: 'tts',
      video: 'text-to-video',
      images: 'txt2img',
      settings: 'api'
    };
    if (init && init.area && init.tab) {
      defaults[init.area] = init.tab;
    }
    return defaults;
  });

  const areaTabsRef = useRef(areaTabs);
  areaTabsRef.current = areaTabs;

  /**
   * Synchronisiert das App-Layout (appMode, stageTab, studioMode) mit einer Route.
   * Vollständig stabil und frei von Re-Triggering-Nebeneffekten.
   */
  const applyRouteToAppState = useCallback((route) => {
    if (!route || !route.area) return;

    if (route.area === ROUTE_AREAS.SETTINGS) {
      if (appModeRef.current !== 'settings') {
        setAppMode('settings');
      }
      if (activeStageTabIdRef.current !== null) {
        setActiveStageTabId(null);
      }
    } else if (route.area === ROUTE_AREAS.CODE) {
      if (appModeRef.current !== 'code') {
        setAppMode('code');
      }
      if (activeStageTabIdRef.current !== null) {
        setActiveStageTabId(null);
      }
    } else {
      // Chat, Images, Workflows, Voice, Video, Music oder dynamische Stage-Tabs
      if (appModeRef.current !== 'code') {
        setAppMode('code');
      }

      const availableTabs = stageTabsRef.current || [];
      const matchedStage = availableTabs.find(
        t => t.id === route.area || t.rawId === route.area || t.id?.endsWith(`:${route.area}`)
      );
      const targetStageId = matchedStage ? matchedStage.id : route.area;

      if (activeStageTabIdRef.current !== targetStageId) {
        setActiveStageTabId(targetStageId);
      }

      // Falls Image Studio: studioMode synchronisieren
      if (route.area === ROUTE_AREAS.IMAGES && route.tab && route.tab !== studioModeRef.current) {
        setStudioMode(route.tab);
      }
    }

    if (route.tab) {
      setAreaTabs(prev => ({
        ...prev,
        [route.area]: route.tab
      }));
    }
  }, [setAppMode, setActiveStageTabId, setStudioMode]);

  /**
   * Zentrale Navigationsfunktion: Setzt Bereich und optional Tab, aktualisiert die URL.
   */
  const navigateTo = useCallback((area, tab = null, options = {}) => {
    const { replace = false, force = false } = options;
    const resolvedArea = matchArea(area) || area || ROUTE_AREAS.CODE;
    const effectiveArea = resolvedArea;
    const resolvedTab = tab ? (matchTab(effectiveArea, tab) || tab) : null;

    // Für Studios den gespeicherten oder Standard-Tab nutzen; Code bleibt bei /Code
    const effectiveTab = resolvedTab || (effectiveArea !== ROUTE_AREAS.CODE ? (areaTabsRef.current[effectiveArea] || AREA_ROUTE_CONFIG[effectiveArea]?.defaultTab || null) : null);
    const targetUrl = buildUrl(effectiveArea, effectiveTab);

    const newRoute = {
      area: effectiveArea,
      tab: effectiveTab || AREA_ROUTE_CONFIG[effectiveArea]?.defaultTab || null,
      canonicalUrl: targetUrl,
      isValid: true
    };

    setCurrentRoute(newRoute);
    if (effectiveTab) {
      setAreaTabs(prev => ({ ...prev, [effectiveArea]: effectiveTab }));
    }

    applyRouteToAppState(newRoute);

    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (currentPath !== targetUrl || force) {
        if (replace) {
          window.history.replaceState({ area: effectiveArea, tab: effectiveTab }, '', targetUrl);
        } else {
          window.history.pushState({ area: effectiveArea, tab: effectiveTab }, '', targetUrl);
        }
      }
    }
  }, [applyRouteToAppState]);

  // Initialer Sync beim Mount (genau EINMAL)
  const isMountProcessedRef = useRef(false);
  useEffect(() => {
    if (isMountProcessedRef.current) return;
    isMountProcessedRef.current = true;

    if (typeof window === 'undefined') return;

    const path = window.location.pathname;
    const parsed = parsePathname(path);

    if (parsed && parsed.isValid) {
      // Nur wenn ein nicht-kanonischer spezifischer Pfad aufgerufen wurde normalisieren
      if (path !== '/' && path !== parsed.canonicalUrl && !path.includes('#')) {
        window.history.replaceState({ area: parsed.area, tab: parsed.tab }, '', parsed.canonicalUrl);
      }
      applyRouteToAppState(parsed);
      setCurrentRoute(parsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // popstate Listener für Browser Vor & Zurück Buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      const parsed = parsePathname(window.location.pathname);
      setCurrentRoute(parsed);
      applyRouteToAppState(parsed);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [applyRouteToAppState]);

  // Auf pluginBus 'stage:selectTab' lauschen
  useEffect(() => {
    const unsub = pluginBus.on('stage:selectTab', (targetTabId) => {
      if (targetTabId) {
        navigateTo(targetTabId);
      }
    });
    return unsub;
  }, [navigateTo]);

  // Wenn stageTabs asynchron initialisiert werden (z. B. nach Plugin-Manager-Init),
  // sicherstellen, dass die activeStageTabId synchron zum aktuellen Route-Bereich gesetzt ist!
  useEffect(() => {
    if (stageTabs.length === 0) return;
    const cur = currentRouteRef.current;
    if (cur?.area && cur.area !== ROUTE_AREAS.CODE && cur.area !== ROUTE_AREAS.SETTINGS) {
      const matched = stageTabs.find(
        t => t.id === cur.area || t.rawId === cur.area || t.id?.endsWith(`:${cur.area}`)
      );
      if (matched && activeStageTabIdRef.current !== matched.id) {
        setActiveStageTabId(matched.id);
      }
    }
  }, [stageTabs, setActiveStageTabId]);

  const value = {
    currentRoute,
    areaTabs,
    navigateTo,
    activeArea: currentRoute?.area || ROUTE_AREAS.CODE,
    activeTab: currentRoute?.tab || null
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

/**
 * Hook für den Zugriff auf den NavigationContext.
 */
export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return ctx;
}

/**
 * Spezialisierter Hook für Studios: Verwaltet den aktiven Tab des Bereichs synchron mit der URL.
 * Gibt [activeTab, setActiveTab] zurück, genau wie useState!
 */
export function useAreaTab(areaId, defaultTab) {
  const { currentRoute, areaTabs, navigateTo } = useNavigation();

  const isCurrentArea = currentRoute?.area === areaId;
  const activeTab = (isCurrentArea && currentRoute?.tab)
    ? currentRoute.tab
    : (areaTabs[areaId] || defaultTab);

  const setAreaTab = useCallback((newTab) => {
    navigateTo(areaId, newTab);
  }, [areaId, navigateTo]);

  return [activeTab, setAreaTab];
}
