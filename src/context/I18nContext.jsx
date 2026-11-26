import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguage,
  setLanguage as setGlobalLanguage,
  subscribeLanguage,
  t as translate,
  tData as translateData,
  getLocaleBcp47,
  formatRelativeTime as formatRelTime
} from '../i18n/index.js';

const I18nContext = createContext({
  language: DEFAULT_LANGUAGE,
  languages: SUPPORTED_LANGUAGES,
  setLanguage: () => {},
  t: (key, params) => translate(key, params, DEFAULT_LANGUAGE),
  tData: (key) => translateData(key, DEFAULT_LANGUAGE),
  localeBcp47: 'en-US',
  formatRelativeTime: (ts) => formatRelTime(ts, DEFAULT_LANGUAGE)
});

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(() => getLanguage());

  useEffect(() => {
    const unsubscribe = subscribeLanguage((nextLang) => {
      setLanguageState(nextLang);
    });
    return unsubscribe;
  }, []);

  const setLanguage = useCallback((nextLang) => {
    const applied = setGlobalLanguage(nextLang);
    setLanguageState(applied);
    return applied;
  }, []);

  const t = useCallback((key, params = {}) => {
    return translate(key, params, language);
  }, [language]);

  const tData = useCallback((key) => {
    return translateData(key, language);
  }, [language]);

  const formatRelativeTime = useCallback((timestamp) => {
    return formatRelTime(timestamp, language);
  }, [language]);

  const localeBcp47 = useMemo(() => getLocaleBcp47(language), [language]);

  const value = useMemo(() => ({
    language,
    languages: SUPPORTED_LANGUAGES,
    setLanguage,
    t,
    tData,
    localeBcp47,
    formatRelativeTime
  }), [language, setLanguage, t, tData, localeBcp47, formatRelativeTime]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  return useContext(I18nContext);
}
