/**
 * routes.js - Zentrales URL-Routing-System für Mosaicoder
 * 
 * Definiert kanonische Pfade, Slugs, Aliase sowie Parser- und URL-Builder-Funktionen
 * für alle Bereiche (Code, Chat, Images, Workflows, Voice, Video, Music, Settings)
 * und deren Tabs (z. B. /Music/Music-Archive).
 */

export const ROUTE_AREAS = {
  CODE: 'code',
  CHAT: 'chat',
  IMAGES: 'images',
  WORKFLOWS: 'workflows',
  VOICE: 'voice',
  VIDEO: 'video',
  MUSIC: 'music',
  SETTINGS: 'settings'
};

/**
 * Konfiguration aller Hauptbereiche und ihrer Tabs.
 * Enthält kanonische URLs (Case-Preserved wie /Music/Music-Archive),
 * Aliase (für flexible Eingaben) und Standard-Tabs.
 */
export const AREA_ROUTE_CONFIG = {
  code: {
    id: 'code',
    canonicalPath: '/Code',
    aliases: ['code', 'editor', 'workspace'],
    defaultTab: 'files',
    tabs: {
      files: { canonical: 'Files', aliases: ['files', 'dateien', 'explorer'] },
      chats: { canonical: 'Chats', aliases: ['chats', 'history', 'chathistory'] },
      workflows: { canonical: 'Workflows', aliases: ['workflows', 'templates'] }
    }
  },
  music: {
    id: 'music',
    canonicalPath: '/Music',
    aliases: ['music', 'musik', 'music-studio'],
    defaultTab: 'text-to-music',
    tabs: {
      'text-to-music': { canonical: 'Text-to-Music', aliases: ['text-to-music', 'text2music', 'songs', 'beats', 'generator'] },
      'lyrics': { canonical: 'Lyrics', aliases: ['lyrics', 'lyric-generator', 'songtexte', 'suno', 'suno-tags'] },
      'audio-to-prompt': { canonical: 'Audio-to-Prompt', aliases: ['audio-to-prompt', 'audio2prompt', 'analyse', 'analysis'] },
      'sfx': { canonical: 'Sound-FX', aliases: ['sound-fx', 'soundfx', 'sfx', 'jingles', 'effects'] },
      'stems': { canonical: 'Stems', aliases: ['stems', 'stems-remix', 'splitter', 'stem-splitter', 'remix'] },
      'metadata': { canonical: 'Metadata-Editor', aliases: ['metadata', 'meta-editor', 'metadata-editor', 'tags', 'id3', 'tag-editor'] },
      'history': { canonical: 'Music-Archive', aliases: ['music-archive', 'history', 'archiv', 'archive', 'tracks'] }
    }
  },
  voice: {
    id: 'voice',
    canonicalPath: '/Voice',
    aliases: ['voice', 'audio', 'stimme', 'voice-studio'],
    defaultTab: 'tts',
    tabs: {
      'tts': { canonical: 'Text-to-Speech', aliases: ['tts', 'text-to-speech', 'text2speech', 'synthese', 'speak'] },
      'stt': { canonical: 'Speech-to-Text', aliases: ['stt', 'speech-to-text', 'speech2text', 'transkription', 'transcribe'] },
      'history': { canonical: 'Voice-Archive', aliases: ['voice-archive', 'history', 'archiv', 'archive', 'recordings'] }
    }
  },
  video: {
    id: 'video',
    canonicalPath: '/Video',
    aliases: ['video', 'videos', 'video-studio'],
    defaultTab: 'text-to-video',
    tabs: {
      'text-to-video': { canonical: 'Text-to-Video', aliases: ['text-to-video', 'text2video', 'txt2vid'] },
      'image-to-video': { canonical: 'Image-to-Video', aliases: ['image-to-video', 'image2video', 'img2vid'] },
      'history': { canonical: 'Video-Archive', aliases: ['video-archive', 'history', 'archiv', 'archive', 'clips'] }
    }
  },
  images: {
    id: 'images',
    canonicalPath: '/Images',
    aliases: ['images', 'image', 'bilder', 'image-studio'],
    defaultTab: 'txt2img',
    tabs: {
      'txt2img': { canonical: 'Text-to-Image', aliases: ['text-to-image', 'text2image', 'txt2img'] },
      'img2img': { canonical: 'Image-to-Image', aliases: ['image-to-image', 'image2image', 'img2img'] },
      'clothes': { canonical: 'Clothes-Swap', aliases: ['clothes-swap', 'clothes', 'kleider-wechseln', 'swap'] }
    }
  },
  settings: {
    id: 'settings',
    canonicalPath: '/Settings',
    aliases: ['settings', 'einstellungen', 'config', 'preferences'],
    defaultTab: 'api',
    tabs: {
      'api': { canonical: 'API', aliases: ['api', 'endpoints', 'keys', 'models'] },
      'plugins': { canonical: 'Plugins', aliases: ['plugins', 'erweiterungen', 'catalog'] },
      'permissions': { canonical: 'Permissions', aliases: ['permissions', 'rechte', 'access'] },
      'language': { canonical: 'Language', aliases: ['language', 'sprache', 'lang', 'idiomas', 'jezyk'] }
    }
  },
  workflows: {
    id: 'workflows',
    canonicalPath: '/Workflows',
    aliases: ['workflows', 'workflow', 'flow', 'vibeflow', 'workflow-hub'],
    defaultTab: null,
    tabs: {}
  },
  chat: {
    id: 'chat',
    canonicalPath: '/Chat',
    aliases: ['chat', 'partner', 'ki-partner', 'assistant'],
    defaultTab: null,
    tabs: {}
  }
};

/**
 * Normalisiert einen String (entfernt Leerzeichen/Unterstriche, Lowercase).
 */
export function normalizeSlug(str) {
  if (!str) return '';
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-');
}

/**
 * Findet die Area anhand eines Pfad-Segments (z. B. "Music" -> "music", "einstellungen" -> "settings").
 */
export function matchArea(segment) {
  if (!segment) return null;

  // Falls es sich um eine Plugin-ID wie "com.mosaicoder.music-studio:music" handelt, Suffix hinter dem Doppelpunkt nutzen
  let cleanSegment = segment;
  if (cleanSegment.includes(':')) {
    cleanSegment = cleanSegment.split(':').pop();
  }
  const normalized = normalizeSlug(cleanSegment);

  for (const [areaKey, config] of Object.entries(AREA_ROUTE_CONFIG)) {
    if (normalizeSlug(config.id) === normalized) return areaKey;
    if (normalizeSlug(config.canonicalPath.replace('/', '')) === normalized) return areaKey;
    if (config.aliases.some(alias => normalizeSlug(alias) === normalized)) return areaKey;
  }

  // Exakter Abgleich auf dem Roh-Segment
  const rawNormalized = normalizeSlug(segment);
  for (const [areaKey, config] of Object.entries(AREA_ROUTE_CONFIG)) {
    if (config.aliases.some(alias => normalizeSlug(alias) === rawNormalized)) return areaKey;
  }

  return null;
}

/**
 * Findet den internen Tab-Identifier anhand eines Pfad-Segments für eine bestimmte Area.
 * (z. B. matchTab('music', 'Music-Archive') -> 'history')
 */
export function matchTab(areaKey, tabSegment) {
  if (!areaKey || !tabSegment) return null;
  const config = AREA_ROUTE_CONFIG[areaKey];
  if (!config || !config.tabs) return null;

  const normalized = normalizeSlug(tabSegment);

  for (const [tabKey, tabMeta] of Object.entries(config.tabs)) {
    if (normalizeSlug(tabKey) === normalized) return tabKey;
    if (normalizeSlug(tabMeta.canonical) === normalized) return tabKey;
    if (tabMeta.aliases.some(alias => normalizeSlug(alias) === normalized)) return tabKey;
  }

  // Für Settings: Dynamische Plugin-Panels können direkt als ID gematcht werden
  if (areaKey === 'settings') {
    return tabSegment;
  }

  return null;
}

/**
 * Baut die kanonische URL für eine gegebene Area und optionalen Tab.
 * Beispiel: buildUrl('music', 'history') => '/Music/Music-Archive'
 */
export function buildUrl(areaKey, tabKey = null) {
  const config = AREA_ROUTE_CONFIG[areaKey];
  if (!config) {
    if (areaKey) return `/${encodeURIComponent(areaKey)}`;
    return '/';
  }

  const base = config.canonicalPath;

  // Code bleibt standardmäßig bei /Code
  if (areaKey === 'code' && (!tabKey || tabKey === 'files')) {
    return base;
  }

  // Wenn kein Tab übergeben wurde, kanonischen Bereichs-Pfad zurückgeben
  if (!tabKey) {
    return base;
  }

  if (!config.tabs || !config.tabs[tabKey]) {
    if (areaKey === 'settings' && tabKey && !['api', 'plugins', 'permissions'].includes(tabKey)) {
      return `${base}/${encodeURIComponent(tabKey)}`;
    }
    return base;
  }

  const tabMeta = config.tabs[tabKey];
  return `${base}/${tabMeta.canonical}`;
}

/**
 * Parst einen Pfad (z. B. "/Music/Music-Archive" oder "music/lyrics") in Struktur.
 */
export function parsePathname(pathname = '') {
  let clean = pathname || '';

  // Hash-Support (z. B. /#/Music/Music-Archive)
  if (clean.includes('#/')) {
    clean = clean.split('#/')[1] || '';
  } else if (clean.startsWith('#')) {
    clean = clean.slice(1);
  }

  // Query-Parameter entfernen
  if (clean.includes('?')) {
    clean = clean.split('?')[0];
  }

  // Slashes trimmen und Segmente extrahieren
  clean = clean.replace(/^\/+|\/+$/g, '');
  const segments = clean ? clean.split('/').filter(Boolean) : [];

  if (segments.length === 0) {
    return {
      area: ROUTE_AREAS.CODE,
      tab: 'files',
      canonicalUrl: '/Code',
      isRoot: true,
      isValid: true
    };
  }

  const firstSeg = segments[0];
  const secondSeg = segments[1] || null;

  const matchedArea = matchArea(firstSeg);

  if (matchedArea) {
    const areaConfig = AREA_ROUTE_CONFIG[matchedArea];
    const resolvedTab = secondSeg ? matchTab(matchedArea, secondSeg) : null;
    const effectiveTab = resolvedTab || null;
    const canonical = resolvedTab
      ? buildUrl(matchedArea, resolvedTab)
      : areaConfig.canonicalPath;

    return {
      area: matchedArea,
      tab: effectiveTab || areaConfig.defaultTab || null,
      hasExplicitTab: Boolean(resolvedTab),
      canonicalUrl: canonical,
      isRoot: false,
      isValid: true,
      rawArea: firstSeg,
      rawTab: secondSeg
    };
  }

  // Falls es sich um einen Plugin-Stage-Tab handelt (z. B. "/custom-plugin")
  return {
    area: firstSeg,
    tab: secondSeg || null,
    canonicalUrl: `/${firstSeg}${secondSeg ? `/${secondSeg}` : ''}`,
    isRoot: false,
    isValid: false,
    rawArea: firstSeg,
    rawTab: secondSeg
  };
}
